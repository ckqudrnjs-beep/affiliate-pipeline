/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 얼음! 인형가게: 화면·조작·연출. 규칙은 sim.js, 판 배치는 levels.js.
import * as THREE from '/duel-app/vendor/three.module.js';
import { CFG, newGame, step, kstDay, deliverPts, lit, starsFor } from './sim.js';
import { LEVELS, THEMES, TARGET } from './levels.js';
import * as Save from './save.js';
import * as Rank from './rank.js';
import { makeDoll, makeBearDoll, DOLL_LIST, makeCandy, makeOwner, makeOwnerRig, poseOwnerRig, loadOwnerAssets, makeRobo, makeRoboRig, makeCam, makeDuck, makeBlock, makeBlockAsset, loadShopAssets, furDoll, makeDoor, makeBox, canvasTex, mat, PHONE, candyColor, PEEP, SOFT, peep, ownerSkin, reachOwner, WEARS, markPile, GOLD, ghostOn } from './models.js';
import { S as Snd } from './audio.js';
import { buildRoom, preloadRoom, MOON } from './room.js';
import { ToyBatch, TOY_MATS, TOY_PEEP } from './toys.js';

const $ = id => document.getElementById(id), TAU = Math.PI * 2, DT = 1 / 60;
const DEBUG = /dsdebug/.test(location.hash);
if (PHONE) document.body.classList.add('touch');
// ---------- 저장 ----------
const LS = { get(k, d) { try { const v = localStorage.getItem('ds_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ds_' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 함 */ } } };
// 별·숙제·최고 기록은 save.js 가 프로필 꾸러미에 둠. 안내를 몇 번 봤는지 같은 것만 이 기기의 LS 에
Save.migrate(); let SV = Save.load(), STARS = Save.starsOf(SV);
const syncStars = () => { SV = Save.load(); STARS = Save.starsOf(SV); };
const saveUp = fn => { const v = Save.edit(fn); syncStars(); return v; };
// ---------- 그리기 기본 ----------
const canvas = $('c'), renderer = (() => { try { return new THREE.WebGLRenderer({ canvas, antialias: !PHONE, powerPreference: 'high-performance' }); } catch (e) { $('load').innerHTML = '이 브라우저에서는 3D 화면이 안 켜져요<br>다른 브라우저로 열어 주세요'; throw e; } })();
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#111837'); scene.fog = new THREE.Fog('#111837', 34, 70);
const cam = new THREE.PerspectiveCamera(40, 1, .1, 120);
let W = 1, H = 1, portrait = false;
let PRS = 1, pfT = 0, pfN = 0, pfBad = 0; // 느린 기기: 그림 해상도 배율(1 → .8 → .64 → .5)과 재는 값
const ADAPT = !navigator.webdriver || /[#&]adapt/.test(location.hash); // 자동 시험(화면 찍기)에서는 해상도를 낮추지 않음
function fit() { W = innerWidth; H = innerHeight; portrait = H > W; const cap = Math.sqrt(3.6e6 / (W * H)); renderer.setPixelRatio(Math.max(.6, Math.min(2, devicePixelRatio || 1, cap) * PRS)); renderer.setSize(W, H, false); cam.aspect = W / H; cam.fov = portrait ? 52 : 40; cam.updateProjectionMatrix(); }
addEventListener('resize', fit); fit();
// 밤: 푸른 달빛이 뒤 창문에서 들어오고(그림자가 앞으로 길게), 따뜻한 빛은 꼬마전구·나가는 문·손전등뿐
const hemi = new THREE.HemisphereLight('#8e9fe0', '#3b3346', .85); scene.add(hemi);
const moon = new THREE.DirectionalLight('#a9bcff', 1.25); moon.position.copy(MOON).multiplyScalar(-24); moon.castShadow = !PHONE; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -18, right: 18, top: 15, bottom: -15, near: 1, far: 52 }); moon.shadow.bias = -.0012; moon.shadow.normalBias = .02; scene.add(moon, moon.target);
const warm = new THREE.PointLight('#ffc890', 1.5, 6, 1.6); scene.add(warm); // 인형 뒤를 따라다니는 작은 밤 불빛(윤곽이 살아남)
const fill = new THREE.DirectionalLight('#ffe0c2', .7); fill.position.set(-7, 11, 13); scene.add(fill, fill.target); // 카메라 쪽에서 비추는 은은한 빛(달빛이 뒤에서 와서 인형·주인 앞모습이 까맣게 보이던 것을 막음)
const faceL = new THREE.PointLight('#ffd9b0', 0, 5.5, 1.5); scene.add(faceL); // 첫 화면에서만: 주인 얼굴 앞의 은은한 빛(달빛을 등져 얼굴이 까맣게 보이던 것을 막음)
const backL = PHONE ? [] : [0, 1].map(() => { const l = new THREE.PointLight('#ffb870', 9, 8.5, 1.7); scene.add(l); return l; }); // 꼬마전구가 뒤 벽·장난감 장에 비추는 빛(PC)

let world = new THREE.Group(); scene.add(world);
let G = null, V = null, mode = 'title', paused = false, lvN = 1, OWNA = null, SHOPA = null;
const DOLL_S = 1.32; // 곰인형 키 1.32 m (사람 주인의 절반 남짓: 화면에서 또렷하게)
// ---------- 빛 원뿔(눈에 보이는 손전등 줄기) ----------
const beamMat = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, a: { value: .13 } },
  vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 c;uniform float a;varying float v;void main(){gl_FragColor=vec4(c,a*1.5*smoothstep(.42,1.,v)*v);}' });
// 빛이 닿는 거리: (ox,oz)에서 (dx,dz) 쪽으로 키 큰 진열대·벽에 막히기까지. sim.js 의 lit() 과 같은 기준(높이 .9 넘는 것만 가림)
function rayDist(ox, oz, dx, dz, max) {
  let best = max;
  for (const b of G.blocks) {
    if (b.h <= .9) continue; let t0 = 0, t1 = best, ok = true;
    for (const [o, d, lo, hi] of [[ox, dx, b.x - b.w / 2, b.x + b.w / 2], [oz, dz, b.z - b.d / 2, b.z + b.d / 2]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
      let u = (lo - o) / d, v = (hi - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) { ok = false; break; }
    }
    if (ok) best = Math.min(best, t0);
  }
  // 방 벽(앞쪽은 벽이 없음)
  if (dx > 1e-9) best = Math.min(best, (G.x1 + .6 - ox) / dx); else if (dx < -1e-9) best = Math.min(best, (G.x0 - .6 - ox) / dx);
  if (dz < -1e-9) best = Math.min(best, (G.z0 - .6 - oz) / dz);
  return Math.max(0, best);
}
const RAYS = 22;
function makeBeam(L, color, shadow, y = 1.25) {
  const g = new THREE.Group(), sp = new THREE.SpotLight(color, shadow ? 60 : 34, L.range + 1.2, L.half * 1.05, .35, 1.2); sp.position.set(0, y, 0); sp.castShadow = shadow && (!PHONE || shadow === 2); if (sp.castShadow) { sp.shadow.mapSize.set(PHONE ? 512 : 1024, PHONE ? 512 : 1024); sp.shadow.bias = -.002; sp.shadow.camera.near = .3; }
  const tgt = new THREE.Object3D(); g.add(sp, tgt); sp.target = tgt;
  const r = Math.tan(L.half) * L.range, geo = new THREE.ConeGeometry(r, L.range, 24, 1, true); geo.translate(0, -L.range / 2, 0); geo.rotateX(-Math.PI / 2); // 꼭짓점이 0, +z 로 펼침
  const cm = beamMat(color); cm.stencilWrite = true; cm.stencilRef = 1; cm.stencilFunc = THREE.NotEqualStencilFunc; /* 인형 위에는 빛줄기를 덧칠하지 않음(곰이 뿌옇게 바램) */ const cone = new THREE.Mesh(geo, cm); cone.position.y = y; cone.rotation.x = Math.atan2(y - .05, L.range); g.add(cone);
  // 바닥 빛 자국: 실제로 들키는 범위와 똑같은 모양(진열대에 가리면 거기서 끊김). 매 프레임 aimBeam 이 꼭짓점을 다시 놓음
  const fan = new THREE.BufferGeometry(), fi = []; fan.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3)); for (let i = 0; i < RAYS; i++) fi.push(0, i + 1, i + 2); fan.setIndex(fi);
  const floor = new THREE.Mesh(fan, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .15, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); floor.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vApex;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvApex = length(position.xz);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vApex;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= smoothstep(.6, 3., vApex);'); }; floor.material.customProgramCacheKey = () => 'dsfan'; floor.position.y = .022; floor.frustumCulled = false; floor.renderOrder = 2; g.add(floor);
  // 가장자리 밝은 띠(어디까지가 빛인지 또렷하게): 양옆 두 줄 + 끝 둥근 줄
  const rim = new THREE.BufferGeometry(), ri = [], NR = RAYS + 3; rim.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NR * 2 * 3), 3)); for (let i = 0; i < NR - 1; i++) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } rim.setIndex(ri);
  const em = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .46, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // 주인 발밑에서는 두 줄이 한 점에 모여 흰 칼날처럼 보이므로, 손전등에서 멀어질수록 또렷해지게
  em.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vApex;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvApex = length(position.xz);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vApex;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= smoothstep(1.1, 4.4, vApex);'); }; em.customProgramCacheKey = () => 'dsrim';
  const edge = new THREE.Mesh(rim, em); edge.position.y = .026; edge.frustumCulled = false; edge.renderOrder = 3; g.add(edge);
  g.userData = { sp, tgt, cone, floor, edge, L, y, len: 1, r0: L.range, h0: L.half, i0: sp.intensity }; return g;
}
const v3b = new THREE.Vector3();
function aimBeam(b, L, dt = 1 / 60, lens) {
  const u = b.userData; u.Lc = L; b.position.set(L.x, 0, L.z); b.rotation.y = L.dir; u.tgt.position.set(0, 0, L.range * .9); b.visible = L.on; if (!L.on) return;
  const P = u.floor.geometry.attributes.position, E = u.edge.geometry.attributes.position, W = .07; let mid = 0, k = 0;
  P.setXYZ(0, 0, 0, 0);
  // 띠의 쌍(바깥 점, 안쪽 점): 0 = 꼭짓점(왼쪽 줄), 1 = 왼쪽 끝, 2..RAYS = 둥근 끝, RAYS+1 = 오른쪽 끝, RAYS+2 = 꼭짓점(오른쪽 줄)
  const pair = (n, x, z, ix, iz) => { E.setXYZ(n * 2, x, 0, z); E.setXYZ(n * 2 + 1, x + ix * W, 0, z + iz * W); };
  for (let i = 0; i <= RAYS; i++) {
    const f = -L.half + 2 * L.half * i / RAYS, a = L.dir + f, d = rayDist(L.x, L.z, Math.sin(a), Math.cos(a), L.range), sx = Math.sin(f), cz = Math.cos(f), x = sx * d, z = cz * d;
    P.setXYZ(i + 1, x, 0, z);
    if (i === 0) { pair(0, 0, 0, cz, -sx); pair(1, x, z, cz, -sx); } else if (i === RAYS) { pair(RAYS + 1, x, z, -cz, sx); pair(RAYS + 2, 0, 0, -cz, sx); } else pair(i + 1, x, z, -sx, -cz);
    if (Math.abs(i - RAYS / 2) <= 2) { mid += d; k++; }
  }
  P.needsUpdate = true; E.needsUpdate = true; u.edge.visible = mode !== 'title';
  // 눈에 보이는 빛줄기도 진열대에 막히면 거기까지만
  const want = Math.max(.2, Math.min(1, (mid / k + .3) / L.range)); u.len += (want - u.len) * Math.min(1, dt * 10);
  // 소리 난 쪽을 돌아볼 때는 빛이 길고 좁아진다(sim 의 L.range·L.half 그대로 따라감)
  // 빛줄기는 손전등 유리(lens)에서 나와 바닥 빛 자국의 끝으로 감. 유리가 없으면(카메라·로봇) 몸 가운데 높이 u.y 에서
  let ox = 0, oy = u.y, oz = 0; if (lens) { b.updateMatrixWorld(); lens.getWorldPosition(v3b); b.worldToLocal(v3b); ox = v3b.x; oy = v3b.y; oz = v3b.z; }
  const reach = L.range * u.len, dx = -ox, dy = .05 - oy, dz = reach - oz, kr = Math.tan(L.half) * reach / (Math.tan(u.h0) * u.r0);
  u.cone.position.set(ox, oy, oz); u.cone.rotation.set(Math.atan2(-dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ'); u.cone.scale.set(kr * .9, kr * .3, Math.hypot(dx, dy, dz) / u.r0); u.sp.position.set(ox, oy, oz + (lens ? .4 : 0)); /* 빛은 유리보다 조금 앞에서 시작: 든 사람 다리가 하얗게 타지 않게 */ u.sp.distance = L.range + 1.2; u.sp.angle = L.half * 1.05;
}

// ---------- 바닥 자국 그림(방 꾸밈은 room.js) ----------
const chalkTex = canvasTex(256, 256, (x) => { x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.setLineDash([16, 10]); x.lineCap = 'round'; x.beginPath(); x.ellipse(128, 150, 62, 70, 0, 0, TAU); x.stroke(); x.beginPath(); x.arc(128, 64, 44, 0, TAU); x.stroke(); x.setLineDash([]); x.lineWidth = 7; for (const s of [-1, 1]) { x.beginPath(); x.arc(128 + s * 38, 30, 16, 0, TAU); x.stroke(); } });
const glowTex = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffffff'); g.addColorStop(.4, '#ffffff66'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const FLG = new THREE.PlaneGeometry(1.3, 1.3);
function sprite(c, s) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.setScalar(s); return m; }

// ---------- 판 짓기 ----------
function build(n) {
  scene.remove(world); world.traverse(o => { if (o.geometry && !o.geometry.userData?.keep) o.geometry.dispose(); if (o.isLight && o.shadow) o.shadow.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); }); /* 손전등 그림자 지도·주인 뼈대 그림도 같이 버림(판을 다시 시작할 때마다 쌓였음) */ world = new THREE.Group(); scene.add(world); SOFT.value = 0;
  G = newGame(n); G.guards.forEach(g => { g.L.x = g.x + Math.sin(g.dir) * .25; g.L.z = g.z + Math.cos(g.dir) * .25; g.L.dir = g.dir; }); if (G.robo) { G.robo.L.x = G.robo.x; G.robo.L.z = G.robo.z; } /* 판이 움직이기 전(문·주인을 보여 주는 첫 3초)에도 빛이 주인 앞에 있게: 안 그러면 방 한가운데에 혼자 떠 있음 */ const lv = G.lv, th = lv.th, T = THEMES[th], w = G.x1 - G.x0, d = G.z1 - G.z0; let sd = Math.abs(n) * 101 + (n < 0 ? 57 : 7); const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  // 진열대(칸마다 장난감) + 방(바닥·벽·창문 달빛·벽장·깔개·꼬마전구)
  const toys = new ToyBatch();
  const blocks = G.blocks.map(b => { const m = makeBlockAsset(b, th, r, SHOPA, toys); world.add(m); return m; });
  const RM = buildRoom(world, G, th, SHOPA, r); if (n < 0) { /* 첫 화면: 벽 위가 새까맣게 끊기지 않게 천장과 들보 */ const w = G.x1 - G.x0 + 3, d0 = G.z1 - G.z0 + 3, cx = (G.x0 + G.x1) / 2, cz = (G.z0 + G.z1) / 2, cl = new THREE.Mesh(new THREE.PlaneGeometry(w, d0), new THREE.MeshBasicMaterial({ color: '#1c2140' })), bm = mat('#5a3b28', { r: .9 }); cl.rotation.x = Math.PI / 2; cl.position.set(cx, 3.75, cz); world.add(cl); for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.26, .34, d0), bm); b.position.set(cx + (i - 2) * w / 5, 3.55, cz); world.add(b); } const h = new THREE.Mesh(new THREE.BoxGeometry(w, .46, .2), bm); h.position.set(cx, 3.5, G.z0 - .7); world.add(h); } world.add(toys.build(false));
  moon.target.position.set(0, 0, G.z0 + d * .35); moon.position.copy(MOON).multiplyScalar(-24).add(moon.target.position);
  warm.position.set(lv.start[0] + 1.2, 1.6, lv.start[1] - .8);
  backL.forEach((l, i) => l.position.set(G.x0 + w * (i ? .72 : .28), 2.5, RM.zb + 1.5));
  // 문 / 상자
  let door = null, boxM = null; if (G.door) { door = makeDoor(G.door.z - RM.zb + .9); door.position.set(G.door.x, 0, RM.zb + .1); world.add(door); const ex = sprite('#ffd27a', 2.6); ex.position.set(G.door.x, 1.15, RM.zb + .45); world.add(ex); const mk = floorMark('나가는 곳', '#ffd91f'); mk.position.set(Math.min(G.x1 - 1.5, G.door.x), .03, G.door.z + .2); world.add(mk); const mk2 = floorMark(`사탕 ${G.need}개면 열려요`, '#f7f9f8'); mk2.position.copy(mk.position); world.add(mk2); Object.assign(door.userData, { ex, mk, mk2 }); door.userData.stars.forEach(s => { const gl = sprite('#ffc83c', 1.3); gl.material.opacity = 0; gl.position.set(0, 0, .14); s.add(gl); s.userData = { gl, k: 0, pop: 0, dk: 0, on: 0, y0: s.position.y }; }); }
  if (G.box) { boxM = makeBox(SHOPA); boxM.position.set(G.box.x - .95, 0, G.box.z - .1); boxM.rotation.y = .5; world.add(boxM); const mk = floorMark('여기에 담아요', '#ffd91f'); mk.position.set(G.box.x, .03, G.box.z + .9); world.add(mk); }
  const items = new Map(); const addItem = it => { const m = new THREE.Group(), a = makeCandy(it.id), b = makeCandy(it.id, true); b.visible = false; m.add(a, b); m.position.set(it.x, .35, it.z); const gl = sprite(candyColor(it.id), .82); m.add(gl); const fl = new THREE.Mesh(FLG, new THREE.MeshBasicMaterial({ map: glowTex, color: candyColor(it.id), transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending })); fl.rotation.x = -Math.PI / 2; fl.renderOrder = 2; m.add(fl); /* 바닥 빛은 바닥에 눕힘: 세운 빛은 바닥에 가로로 잘려 보임 */ const g2 = sprite(candyColor(it.id), .75); g2.material.depthFunc = THREE.GreaterDepth; g2.material.opacity = .4; /* 진열대에 가려졌을 때만 비쳐 보임 */ gl.visible = false; /* 번지는 빛은 금빛 사탕에만 */ g2.renderOrder = 8; m.add(g2); m.userData = { a, b, gl, fl, g2, gold: false }; world.add(m); items.set(it, m); }; // b = 금빛 모습(문이 열린 뒤)
  G.items.forEach(addItem);
  const ducks = G.sq.map(s => { const m = makeDuck(); m.position.set(s.x, 0, s.z); m.rotation.y = r() * TAU; world.add(m); return m; });
  const owners = G.guards.map((g, i) => { const m = OWNA ? makeOwnerRig(OWNA, i, SHOPA?.knit?.n) : makeOwner(i); world.add(m); const b = makeBeam(g.L, '#fff1c4', 2); world.add(b); const fs = [.3, .3, .62].map((R, q) => { const o = new THREE.Mesh(FOOTG, new THREE.MeshBasicMaterial({ map: footTex, color: '#05060f', transparent: true, opacity: q === 2 ? .5 : .75, depthWrite: false })); o.scale.setScalar(R); o.renderOrder = 1; world.add(o); return o; }); return { m, b, fs }; });
  const cams = G.cams.map(c => { const m = makeCam(); m.position.set(c.x, 0, c.z); world.add(m); const b = makeBeam(c.L, '#ffb0b0', 1, 2.3); world.add(b); return { m, b }; });
  let robo = null; if (G.robo) { const m = SHOPA?.robot ? makeRoboRig(SHOPA) : makeRobo(); world.add(m); const b = makeBeam(G.robo.L, '#d8ffb0', 1, .55); world.add(b); robo = { m, b }; }
  const doll = SHOPA?.bear ? makeBearDoll(curDoll(), SHOPA, wearId()) : makeDoll(curDoll()); if (!doll.userData.bear) furDoll(doll, SHOPA); doll.scale.setScalar(doll.userData.bear ? DOLL_S : .74); world.add(doll);
  const markM = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: chalkTex, transparent: true, depthWrite: false, opacity: 0 })); markM.rotation.x = -Math.PI / 2; markM.position.y = .025; world.add(markM);
  const shadowBlob = new THREE.Mesh(new THREE.CircleGeometry(.32, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .25, depthWrite: false })); shadowBlob.rotation.x = -Math.PI / 2; shadowBlob.position.y = .032; shadowBlob.renderOrder = 1.5; world.add(shadowBlob);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.36, .46, 32), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .55, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; ring.renderOrder = 1.5; /* 깔개보다 나중에 그림: 깔개 위에서 고리가 잘려 보였음 */ shadowBlob.add(ring); ring.position.set(0, 0, .005); ring.rotation.x = 0;
  { const gr = new THREE.Mesh(new THREE.RingGeometry(.53, .6, 40), new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, opacity: .9, depthWrite: false })); gr.position.set(0, 0, .006); gr.visible = false; gr.renderOrder = 1.5; shadowBlob.add(gr); } /* 금빛 사탕을 이면 발밑에 금빛 고리(둘부터 깜빡임): 덜 봐준다는 표시 */
  rings.length = 0; parts.length = 0; drops.length = 0;
  const stars = [0, 1, 2].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#ffffff', transparent: true, depthWrite: false })); sp.scale.setScalar(.21); sp.visible = false; (doll.userData.head || doll).add(sp); return sp; });
  blocks.forEach(b => b.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(peep); }));
  ghostOn(true); document.body.classList.remove('leave'); V = { blocks, door, boxM, items, addItem, ducks, owners, cams, robo, doll, markM, shadowBlob, pileN: 0, held: 0, camX: lv.start[0], camZ: lv.start[1], shake: 0, freezeT: 0, lastPat: 0, sweat: 0, doorK: G.open ? 1 : 0, slowT: 0, tut: 0, intro: null, stars, ds: doll.scale.x, bp: { l: 0, h: 0, z: doll.userData.armZ || 0 }, toy: 0, boing: 9, wt: 0, flash: 0, dropT: 0, T0: G.T, Tw: G.T };
  // 카메라 처음 자리
  camTo(true);
}
const MARKT = {};
// 바닥 안내: 가게에서 테이프로 붙여 둔 종이쪽지(다른 안내와 같은 종이·먹색). c = 종이 색
function floorMark(t, c) {
  const tex = MARKT[t] || (MARKT[t] = canvasTex(768, 128, (x, w, h) => { let fs = 78; x.font = fs + 'px Dohyeon5,sans-serif'; const f = Math.min(1, (w - 90) / x.measureText(t).width); fs = Math.floor(fs * f); x.font = fs + 'px Dohyeon5,sans-serif'; const tw = x.measureText(t).width + 56, l = (w - tw) / 2, r = l + tw;
    x.fillStyle = c; x.beginPath(); x.moveTo(l + 4, 12); x.lineTo(r - 2, 7); x.lineTo(r, h - 12); x.lineTo(l, h - 7); x.closePath(); x.fill(); x.fillStyle = '#d8cfae'; for (const [q, k] of [[l, -1], [r, 1]]) { x.save(); x.translate(q, k < 0 ? 16 : h - 18); x.rotate(-.7); x.fillRect(-24, -9, 48, 18); x.restore(); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1a2142'; x.fillText(t, w / 2, h / 2 + 3); }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: '#d9d4cc' })); m.rotation.x = -Math.PI / 2; m.rotation.z = .025; return m; }

// ---------- 카메라 ----------
let TL = null, TLn = 0; // 첫 화면에서 로고 윗변(화면 높이 대비)·단추 기둥 오른쪽 끝(화면 너비 대비)
function titleLayout() { const h1 = document.querySelector('#title h1'), col = document.querySelector('#title .tcol'); if (!h1 || !col || !W || !H) return null; const a = h1.getBoundingClientRect(), b = col.getBoundingClientRect(); return a.height ? { top: a.top / H, right: b.right / W } : null; }
function camTo(snap, dt = 1 / 60) {
  const kz = snap ? 1 : 1 - Math.exp(-dt * 3.2), p = G.p, LW = G.x1 - G.x0 + 1.5, LD = G.z1 - G.z0 + 1.5, title = mode === 'title';
  // 첫 화면: 곰인형을 크게, 눈높이에서. 로고·단추가 놓인 자리를 재서 곰이 늘 빈 곳(가로는 오른쪽, 세로는 로고 위)에 오게 맞춤. 숨 쉬듯 아주 천천히 흔들림
  if (title && G.n < 0) {
    if (!TL || TLn++ % 30 === 0) TL = titleLayout() || TL || { top: .31, right: .41 };
    const t = performance.now() / 1000, sw = Math.sin(t * .23) * .12, tf = Math.tan(cam.fov * Math.PI / 360);
    if (portrait) {
      const f = Math.max(.2, Math.min(.6, TL.top)), Tm = Math.max(2.4, 1.02 + .25 * p.carry), d = Math.max(6, Math.min(18, Tm / (2 * tf * Math.max(.12, f - .09)))), h = 1.2, // 세로 띠에 사탕 탑과 주인 얼굴(모자 챙 2.3 m)까지 들어오게
      c = Math.atan(h / d) + Math.atan((.5 - (f - .05)) * 2 * tf);
      const px = p.x + .217 * d + sw, pz = p.z + .976 * d, dh = Math.hypot(p.x - .3 - px, p.z - pz);
      cam.position.set(px, h, pz); cam.lookAt(p.x - .3, h - dh * Math.tan(c), p.z);
    } else {
      const xf = Math.min(.84, (TL.right + 1) / 2 + .06), px = p.x + .5 + sw, pz = p.z + 4.9, pt = Math.atan2(p.x - px, pz - p.z) - Math.atan((xf - .5) * 2 * tf * cam.aspect);
      cam.position.set(px, 1.4 + Math.sin(t * .31) * .04, pz); cam.lookAt(px + Math.sin(pt) * 5, .98, pz - Math.cos(pt) * 5);
    }
    return;
  }
  // 인형이 크게 보이게 가까이·조금 낮게. 처음 화면은 가게 전체가 보이게 멀리.
  const held = !title && p.held > 0, pitch = title ? (portrait ? 1.08 : 1.02) : held ? (portrait ? .7 : .62) : portrait ? .88 : .9;
  // 들킨 장면은 가까이 당겨서 크게, 눈높이에 가깝게 낮춰서(주인 얼굴이 모자에 가리지 않게)
  const heldK = held ? (portrait ? .55 : .56) : 1, tf = Math.tan(cam.fov * Math.PI / 360), dOf = sp => Math.min(30, Math.max(6, sp / (2 * tf * cam.aspect)));
  let want = title ? (portrait ? Math.min(11, LW) : Math.min(24, Math.max(17.5, LW, LD * cam.aspect * .95))) : (portrait ? Math.min(6.5, LW) : Math.min(16.5, LW)) * (1 - .1 * (V.frz || 0)) * heldK;
  // 가까이 있거나 이쪽을 비추는 주인은 곰과 함께 화면에 담는다: 주인 머리는 위쪽 표시줄 아래, 곰은 엄지 자리 위, 둘 다 좌우 끝에서 조금 안쪽. 자리가 모자라면 조금 물러나고, 그래도 안 되면 곰을 지키고 가장자리 표시(arrows)에 맡긴다
  let ow = null, owK = 0;
  if (mode === 'play' && !held && !V.intro) G.guards.forEach((g, i) => { const d = Math.hypot(g.x - p.x, g.z - p.z), R = portrait ? 12 : 14, k = (p.litBy >> i & 1) || (g.mode === 'look' && d < 13.5) ? 1 : Math.max(0, Math.min(portrait ? .7 : 1, (R - d) / (R * .2))); if (k > owK || (k === owK && k > 0 && ow && d < ow.d)) { owK = k; ow = { g, d }; } });
  V.owK = snap ? owK : (V.owK || 0) + (owK - (V.owK || 0)) * (owK > (V.owK || 0) ? Math.min(1, kz * 1.7) : kz * .5); if (ow) V.owG = ow.g;
  const pp0 = V.pitch || pitch, sP = Math.sin(pp0), cP = Math.cos(pp0), LIM = portrait ? { tO: .52, bO: -.84, tB: .56, bB: -.56, mO: .82, mB: .72 } : { tO: .78, bO: -.86, tB: H < 520 ? .62 : .8, bB: -.64, mO: .92, mB: .8 }, hT = Math.max(1.2, Math.min(3.6, 1.12 + .25 * p.carry)); /* hT = 머리 위 사탕 탑 꼭대기(열 개까지): 주인을 같이 담으려고 화면을 내릴 때 탑이 화면 위로 잘려 나가지 않게. 낮은 가로 화면은 위쪽 표시줄만큼 더 아래 */
  const qAt = (D, y, L) => (L * tf * (D - y * sP) - y * cP) / (L * tf * cP - sP); // 높이 y 인 점이 화면 세로 L(아래 -1 ~ 위 1)에 놓이는 앞뒤 거리(카메라가 보는 바닥 점에서 화면 아래쪽으로)
  const fitOw = (g, D, tx0, tz0) => { // 주인 g 와 곰이 함께 들어오는 카메라 자리(안 되면 곰이 화면에 남는 한도까지 주인 쪽으로). ok = 둘 다 들어옴
    const bl = p.z - qAt(D, .5, LIM.bB), bh = p.z - qAt(D, hT, LIM.tB), ol = g.z - qAt(D, 1.2, LIM.bO), oh = g.z - qAt(D, 2.5, LIM.tO), zl = Math.max(bl, ol), zh = Math.min(bh, oh);
    const tz = zl <= zh ? Math.max(zl, Math.min(zh, tz0)) : ol > bh ? bh : bl;
    const hO = Math.max(1, D - 1.75 * sP - (g.z - tz) * cP) * tf * cam.aspect * LIM.mO, hB = Math.max(1, D - .5 * sP - (p.z - tz) * cP) * tf * cam.aspect * LIM.mB, xl = Math.max(g.x - hO, p.x - hB), xh = Math.min(g.x + hO, p.x + hB);
    return { tx: xl <= xh ? Math.max(xl, Math.min(xh, tx0)) : g.x > p.x ? p.x + hB : p.x - hB, tz, ok: zl <= zh && xl <= xh };
  };
  const tz0 = p.z - (portrait ? 2.75 : 1.7);
  if (ow) { let zf = 1; for (const zM = portrait ? 1.75 : 1.24; zf < zM; zf += .05) if (fitOw(ow.g, dOf(want * zf), p.x, tz0).ok) break; want *= 1 + (zf - 1) * V.owK; }
  V.span = snap || !V.span ? want : V.span + (want - V.span) * (want > V.span && ow ? Math.min(1, kz * 2.2) : kz); V.pitch = snap || !V.pitch ? pitch : V.pitch + (pitch - V.pitch) * kz; // 주인을 담으려고 물러날 때는 빨리, 돌아올 때는 천천히
  const span = V.span, D = dOf(span);
  // 인형보다 조금 앞(가게 안쪽)을 봄: 주인이 더 자주 화면에 들어옴. 들켰을 때는 주인과 곰을 화면 가운데에 크게.
  let tx = p.x, tz = tz0;
  if (V.owG && V.owK > .01 && !held) { const f = fitOw(V.owG, D, tx, tz); tz += (f.tz - tz) * V.owK; tx += (f.tx - tx) * V.owK; }
  if (p.held > 0 && V.heldPos) { tx = V.heldPos.x - .25; tz = V.heldPos.z - (portrait ? 1.72 : 2); if (mode === 'res') { if (portrait) tz += H < 760 ? .85 : .35; else tx += H < 520 ? 1.5 : 1.7; } /* 결과 창이 뜨면 두 사람을 창이 없는 쪽으로(세로는 위, 가로는 왼쪽) */ }
  if (title) { tx = 0; tz = 0; } else if (V.intro) [tx, tz] = introTarget();
  // 화면 아래쪽은 가깝고 위쪽은 멀리까지 보임: 아래로 nearZ, 위로 farZ 만큼. 가게 밖이 너무 많이 보이지 않게 가둠.
  const pp = V.pitch, f = cam.fov * Math.PI / 360, nearZ = D * Math.cos(pp) - D * Math.sin(pp) / Math.tan(Math.min(1.5, pp + f)), farZ = D * Math.sin(pp) / Math.tan(Math.max(.15, pp - f)) - D * Math.cos(pp);
  const mx = Math.max(0, LW / 2 - span * .4 + .5); let zMax = LD / 2 - nearZ + (portrait ? .75 : 1.2), zMin = -LD / 2 + Math.min(farZ, 5) - 1 - (p.held > 0 ? 3 : 0) - (!portrait && H < 520 && !title ? 2.4 : 0); /* 낮은 가로 화면(휴대폰 가로)은 위쪽 표시줄이 화면의 4분의 1이라, 뒷벽·문 앞에서 곰이 그 밑으로 들어가지 않게 벽 쪽을 2.4 m 더 봄 */
  if (zMin > zMax) zMin = zMax = (zMin + zMax) / 2; // (들킨 장면은 벽 쪽에서도 주인이 화면 가운데에 오게 위쪽 한계를 3 m 풀어 둠)
  tx = Math.max(-mx, Math.min(mx, tx)); tz = Math.max(zMin, Math.min(zMax, tz));
  const k = snap ? 1 : 1 - Math.exp(-dt * 4.5); V.camX += (tx - V.camX) * k; V.camZ += (tz - V.camZ) * k;
  const sx = (Math.random() - .5) * V.shake, sz = (Math.random() - .5) * V.shake;
  let cx = V.camX, cz = V.camZ, cd = D, cp = V.pitch;
  if (V.peek) { // 문이 열린 순간: 규칙 시간을 잠깐 멈추고 뒤로 빠져 곰·주인·남은 금빛 사탕을 한 화면에 보여 준 뒤 돌아옴(휴대폰에서 걸 사탕이 화면 밖이라 위험을 못 쟀음)
    const K = V.peek, q = K.t / K.dur, a = Math.max(0, Math.min(1, q < .25 ? q / .25 : q > .8 ? (1 - q) / .2 : 1)), e = a * a * (3 - 2 * a), P = [[p.x, p.z]].concat(G.items.map(i => [i.x, i.z]), G.guards.map(g => [g.x, g.z - .8])), pk = 1.12, sn = Math.sin(pk), bar = portrait ? .74 : H < 520 ? .56 : .8; let x0, x1, z0, z1, d2;
    for (const Q of [P.concat([[G.door.x, G.door.z - .6]]), P]) { /* 나갈 문까지 한 화면에. 너무 멀어지면 문은 빼고 화면 끝 문 표시로 */ x0 = z0 = 1e9; x1 = z1 = -1e9; for (const [x, z] of Q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const dk = Math.max(((x1 - x0) / 2 + 1.1) / (tf * cam.aspect), ((z1 - z0) / 2 + 1.3) * sn / (tf * bar)) + (z1 - z0) / 2 * Math.cos(pk); d2 = Math.max(D, Math.min(42, dk)); if (dk <= 42) break; }
    cx += ((x0 + x1) / 2 - cx) * e; cz += ((z0 + z1) / 2 - cz) * e; cd += (d2 - cd) * e; cp += (pk - cp) * e; }
  cam.position.set(cx + sx, Math.sin(cp) * cd, cz + Math.cos(cp) * cd + sz); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); /* 표시·말풍선 자리가 한 장면 뒤처지지 않게 */
}
// 화면 밖 주인이 어느 쪽에 있는지 가장자리 화살표로 알려 줌(가까이 올수록 또렷)
const arws = [], OWNER_FACES = (() => { const hd = '<svg viewBox="0 0 28 28"><circle cx="6.6" cy="18" r="2" fill="#eab994"/><circle cx="21.4" cy="18" r="2" fill="#eab994"/><circle cx="14" cy="18" r="7.4" fill="#f4cfae"/>', hat = '<path d="M6.6 13.4C7.4 6.6 13.6 2.8 20.6 5.6l3.4 6-3.4.6.6 1.4z" fill="#7fa8e2"/><path d="M10.6 6.6l1.4 7M15.4 4.8l1.4 8.6" stroke="#f1f6ff" stroke-width="2" fill="none"/><circle cx="24" cy="12.6" r="2.5" fill="#d8453e"/><rect x="5.6" y="12.2" width="16.8" height="3.3" rx="1.6" fill="#d8453e"/>', eye = '<circle cx="11" cy="18.4" r="1" fill="#24182a"/><circle cx="17" cy="18.4" r="1" fill="#24182a"/><g fill="none" stroke="#8a6a2e" stroke-width="1"><circle cx="11" cy="18.4" r="2.5"/><circle cx="17" cy="18.4" r="2.5"/><path d="M13.4 18.1h1.2"/></g>', mus = '<path d="M7.6 23.4c1.6-2.4 4.2-2.7 6.4-.9 2.2-1.8 4.8-1.5 6.4.9-2 1.7-4.6 1.6-6.4.2-1.8 1.4-4.4 1.5-6.4-.2z" fill="#f4f0e8" stroke="#b3a893" stroke-width=".6"/>', nose = '<circle cx="14" cy="21.2" r="1.7" fill="#e59a80"/></svg>', dye = (a, t) => hat.replace('#7fa8e2', a).replaceAll('#d8453e', t); return [hd + hat + eye + mus + nose, hd + '<path d="M6.4 17.6C5.6 11 9.4 8.6 14 8.6s8.4 2.4 7.6 9c-1.6-3.4-4-4.6-7.6-4.6s-6 1.2-7.6 4.6z" fill="#7a6656"/><g transform="rotate(-38 6.8 11.6)"><rect x="4.2" y="9.7" width="5.2" height="3.8" rx="1.2" fill="#e0709a"/><path d="M6.8 9.7v3.8" stroke="#5a463a" stroke-width="1.1"/></g><g transform="rotate(-14 10.6 8.2)"><rect x="8.0" y="6.3" width="5.2" height="3.8" rx="1.2" fill="#e0709a"/><path d="M10.6 6.3v3.8" stroke="#5a463a" stroke-width="1.1"/></g><g transform="rotate(10 16.4 7.7)"><rect x="13.8" y="5.8" width="5.2" height="3.8" rx="1.2" fill="#e0709a"/><path d="M16.4 5.8v3.8" stroke="#5a463a" stroke-width="1.1"/></g><g transform="rotate(36 21 11)"><rect x="18.4" y="9.1" width="5.2" height="3.8" rx="1.2" fill="#e0709a"/><path d="M21 9.1v3.8" stroke="#5a463a" stroke-width="1.1"/></g>' + eye + '<path d="M12.2 23.6q1.8 1 3.6 0" stroke="#7a3b34" stroke-width="1" fill="none" stroke-linecap="round"/>' + nose, hd + dye('#79b978', '#8a62d8') + '<path d="M6.8 19.6c.6 5.6 3.4 7.8 7.2 7.8s6.6-2.2 7.2-7.8c-1.8 2.4-4.2 3-7.2 3s-5.4-.6-7.2-3z" fill="#f1ece1" stroke="#b3a893" stroke-width=".6"/><circle cx="11" cy="18.6" r="1.1" fill="#24182a"/><circle cx="17" cy="18.6" r="1.1" fill="#24182a"/><path d="M8.8 16.7l3.6.4M15.6 17.1l3.6-.4" stroke="#cfc6b4" stroke-width="1.5" stroke-linecap="round"/>' + nose]; })(); /* 주인 셋의 얼굴 표시: 파란 모자·헤어롤·초록 모자(models.js 주인 차림과 같은 순서) */
$('face').innerHTML = OWNER_FACES[0] + '<b></b>'; let faceI = 0; const faceTo = i => { i %= 3; if (i === faceI) return; faceI = i; $('face').firstElementChild.outerHTML = OWNER_FACES[i]; }; /* 의심 막대 얼굴도 가장자리 표시와 같은 주인 얼굴 */
let HR = [], hrN = 0; const hudR = () => { if (hrN-- <= 0) { hrN = 20; HR = ['tl', 'tr', 'susw', $('clks').className === 'gone' ? 'clkb' : 'clk'].map(k => $(k).getBoundingClientRect()).filter(r => r.width && r.top < 150).map(r => [r.left, r.top, r.right, r.bottom]); } return HR; }; // 위쪽 판 이름·목숨·의심 막대 자리(표시가 덮지 않게)
const cnds = [], risky = it => G.guards.some(g => Math.hypot(g.x - it.x, g.z - it.z) < 4); // 금빛 사탕 곁(4m)에 주인이 있음
function arrows(dt = 1 / 60) {
  const p = G.p, play = mode === 'play' && p.held <= 0, c = scr(p.x, .5, p.z), pad = 30, top = portrait ? 118 : 72; let n = 0;
  c.x = Math.max(pad, Math.min(W - pad, c.x)); c.y = Math.max(top, Math.min(H - pad - 8, c.y)); /* 카메라가 곰을 따라오는 짧은 동안(곰이 화면 밖)에도 표시가 화면 안에 놓이게 */
  if (play) for (let gi = 0; gi < G.guards.length; gi++) {
    const g = G.guards[gi], s = scr(g.x, 1.6, g.z), dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); if (d > 14 || (s.ok && s.x > 8 && s.x < W - 8 && s.y > 8 && s.y < H - 8)) continue;
    const ux = dx / d, uy = dz / d * Math.sin(V.pitch || 1), ul = Math.hypot(ux, uy) || 1, vx = ux / ul, vy = uy / ul;
    const tx = vx > 0 ? (W - pad - c.x) / vx : vx < 0 ? (pad - c.x) / vx : 1e9, ty = vy > 0 ? (H - pad - 8 - c.y) / vy : vy < 0 ? (top - c.y) / vy : 1e9, t = Math.max(0, Math.min(tx, ty));
    let el = arws[n]; if (!el) { el = arws[n] = document.createElement('div'); el.className = 'arw'; el._f = gi % 3; el.innerHTML = OWNER_FACES[gi % 3] + '<i></i><b>!</b>'; $('bubs').appendChild(el); } if (el._f !== gi % 3) { el._f = gi % 3; el.firstElementChild.outerHTML = OWNER_FACES[gi % 3]; }
    // 화면 밖 주인: 얼굴 그림 + 있는 쪽을 가리키는 뾰족이. 이쪽을 보거나 비추면 노랗게 뛰고 느낌표
    const toMe = g.mode === 'look' || (p.litBy >> gi & 1) || Math.sin(g.dir) * -ux + Math.cos(g.dir) * -(dz / d) > .75; el.style.display = 'grid'; el._x = c.x + vx * t; el._y = c.y + vy * t; for (const r of hudR()) if (el._x + 26 > r[0] && el._x - 26 < r[2] && el._y - 30 < r[3]) el._y = r[3] + 34; /* 판 이름표·목숨 칸을 가리지 않게 그 아래로 */ el._v = tx < ty; el._o = toMe ? 1 : Math.max(.62, 1 - d / 18); el.classList.toggle('hot', !!toMe); el.children[1].style.transform = `rotate(${Math.atan2(vx, -vy)}rad) translateY(-27px)`; n++;
  }
  for (let i = n; i < arws.length; i++) arws[i].style.display = 'none';
  // 문 표시(문 그림 + 별 3칸): 문이 화면 밖이거나, 문은 보여도 문 위 별 간판이 화면 밖으로 잘리면 띄움. 닫혀 있으면 남은 사탕 수, 열리면 노란 테두리. 별 칸은 문 위 간판과 똑같이 켜지고 꺼짐(12/28 기획자 목표 확인)
  /* 낮은 가로 화면(휴대폰 가로): 위 가운데 안내 글이 곰이나 머리 위 사탕 탑을 덮으면 아래로 내림. 문 표시는 안내 글을 피해 그 밑으로 */
  const low = !portrait && H < 520, under = (x, y, hh, hw = hh) => { if (low && x + hw > W - 256 && y < 106 + hh) y = 106 + hh; for (const r of hudR()) if (x + hw > r[0] && x - hw < r[2] && y - hh < r[3] + 4) y = r[3] + 4 + hh; return y; }; /* 낮은 가로 화면에서는 의심 막대가 오른쪽 둘째 줄이라, 그 밑으로 내림 */
  let tipR = null; { const te = $('tip'); if (low && play && te.classList.contains('on')) { const pl = V.doll.userData.pile, tc = pl && pl.children[pl.children.length - 1], f = scr(p.x, 0, p.z); let ty; if (tc) { tc.getWorldPosition(v3); ty = scr(v3.x, v3.y + .3, v3.z).y; } else ty = scr(p.x, 1.35, p.z).y; const dn = Math.abs(f.x - W / 2) < 200 && ty < 154 && f.y > 100 && f.y < H - 112; if (te._dn !== dn) { te._dn = dn; te.classList.toggle('dn', dn); } const r = te.getBoundingClientRect(); tipR = [r.left, r.top, r.right, r.bottom]; } else if (te._dn) { te._dn = false; te.classList.remove('dn'); } }
  const da = $('darw'); let show = false;
  if (play && G.door && !V.intro && !(G.n === 1 && !G.open && p.carry === 0 && G.t < 40)) { /* 1판은 첫 사탕을 집기 전까지 문 표시를 안 띄움(첫 사탕을 가렸음) */
    const dk = innerWidth >= 1600 && innerHeight >= 900 ? (innerWidth >= 2300 && innerHeight >= 1250 ? 1.7 : 1.3) : 1, s = scr(G.door.x, .9, G.door.z - .5), sg = V.door ? scr(G.door.x, 2.62, V.door.position.z + .2) : s, hw = 54 * dk + 8, hh = 23 * dk + 8; if (da._k !== dk) { da._k = dk; da.style.transform = dk > 1 ? 'scale(' + dk + ')' : ''; } // 큰 화면에서는 위쪽 표시줄(1.3배·1.7배)과 같이 키움
    const doorOn = s.ok && s.x > 8 && s.x < W - 8 && s.y > top - 20 && s.y < H - 8, signOn = sg.ok && sg.x > 34 && sg.x < W - 34 && sg.y > top + 14 && sg.y < H - 24;
    if (!(doorOn && (signOn || V.peek))) {
      let x, y;
      if (doorOn) { x = Math.max(hw, Math.min(W - hw, s.x)); y = Math.max(top + hh, Math.min(H - pad - 14, s.y - 41 - hh)); } // 문은 보임: 문 바로 위(화면 안)에 붙임
      else { const dx = G.door.x - p.x, dz = G.door.z - p.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uy = dz / d * Math.sin(V.pitch || 1), ul = Math.hypot(ux, uy) || 1, vx = ux / ul, vy = uy / ul;
        const tx = vx > 0 ? (W - hw - c.x) / vx : vx < 0 ? (hw - c.x) / vx : 1e9, ty = vy > 0 ? (H - pad - 14 - c.y) / vy : vy < 0 ? (top + hh - c.y) / vy : 1e9, t = Math.max(0, Math.min(tx, ty)); x = c.x + vx * t; y = c.y + vy * t; }
      // 인형과 머리 위 사탕 탑(다음에 얹힐 한 개 자리까지)은 가리지 않음: 겹치면 화면 끝을 따라 가장 조금 움직이는 쪽으로 비켜 감(방금 얹은 금빛 사탕이 문 표시에 가렸음)
      { const pl = V.doll.userData.pile, tc = pl && pl.children[pl.children.length - 1], f = scr(p.x, 0, p.z); let tp; if (tc) { tc.getWorldPosition(v3); tp = scr(v3.x, v3.y + .5, v3.z); } else tp = scr(p.x, 1.35, p.z);
        const px0 = Math.min(f.x, tp.x) - 36, px1 = Math.max(f.x, tp.x) + 36, py0 = tp.y - 6, py1 = f.y + 10, y0 = top + hh, y1 = H - pad - 14, ovl = (qx, qy) => Math.max(0, Math.min(qx + hw, px1) - Math.max(qx - hw, px0)) * Math.max(0, Math.min(qy + hh, py1) - Math.max(qy - hh, py0));
        if (ovl(x, y) > 0) { /* 위·아래·왼쪽·오른쪽 네 자리 가운데 (화면 안에서) 가장 덜 가리고 가장 조금 움직이는 자리. 방금 고른 쪽은 조금 더 쳐줘서 걷는 동안 이쪽저쪽 튀지 않게 */
          const cand = [[x, py0 - hh - 4], [x, py1 + hh + 4], [px0 - hw - 4, y], [px1 + hw + 4, y]]; let best = -1, bs = 1e12, bx = x, by = y;
          for (let i = 0; i < 4; i++) { const qx = Math.max(hw, Math.min(W - hw, cand[i][0])), qy = Math.max(y0, Math.min(y1, cand[i][1])), sc = ovl(qx, qy) * 10 + Math.abs(qx - x) + Math.abs(qy - y) - (i === da._side ? 70 : 0); if (sc < bs) { bs = sc; best = i; bx = qx; by = qy; } }
          da._side = best; x = bx; y = by; } else da._side = -1; }
      if (tipR && x + hw > tipR[0] && x - hw < tipR[2] && y + hh > tipR[1] && y - hh < tipR[3]) y = tipR[3] + hh + 4 <= H - pad - 14 ? tipR[3] + hh + 4 : tipR[1] - hh - 4;
      for (const b of bubs) if (b && b.t > 0 && b.el.style.display !== 'none') { const bx = parseFloat(b.el.style.left), by = parseFloat(b.el.style.top), bw = b.hw || 40; if (Math.abs(x - bx) < hw + bw && y + hh > by - 50 && y - hh < by + 6) { const dn = by + hh + 12; y = dn < H - pad - 14 ? dn : by - 56 - hh; } } /* 주인 머리 위 말풍선(? !)을 덮지 않게 그 밑으로 */
      if (V.peek) { /* 전체 보기에서는 사탕 핀과 주인을 덮지 않는 자리로 */ const Q = G.items.map(i => scr(i.x, .3, i.z)).concat(G.guards.map(g => scr(g.x, .9, g.z))), bad = yy => Q.some(q => Math.abs(q.x - Math.max(hw, Math.min(W - hw, x))) < hw + 24 && q.y > yy - hh - 14 && q.y < yy + hh + 58); for (const o of [0, -50, 50, -100, 100, -150, 150, -200, 200]) if (y + o > top + hh && y + o < H - pad - 14 && !bad(y + o)) { y += o; break; } }
      x = Math.max(hw, Math.min(W - hw, x)); y = under(x, y, hh, hw);
      { /* 사탕이나 주인 머리와 겹치면 자리는 그대로 두고 비쳐 보이게(자리가 곧 문 방향이라 옮기면 튀고 엉뚱한 쪽을 가리켰음). 풀리고 0.4초 뒤에 되돌림 */
        const hit = q => q.ok && Math.abs(q.x - x) < hw + 4 && q.y > y - hh - 16 && q.y < y + hh + 8, over = !V.peek && (G.items.some(it => hit(scr(it.x, .3, it.z))) || G.guards.some(g => hit(scr(g.x, 1.6, g.z))));
        da._f = over ? 1 : Math.max(0, (da._f || 0) - dt); da.classList.toggle('thin', da._f > 0); }
      /* 조금씩 움직일 때는 부드럽게 따라가고, 자리를 크게 옮길 때(위에서 아래로 등)는 인형 위를 지나가지 않게 바로 옮김 */
      if (da._on && Math.hypot(x - da._x, y - da._y) < 90) { const k = 1 - Math.pow(.7, Math.min(.1, dt) * 60); x = da._x += (x - da._x) * k; y = da._y += (y - da._y) * k; } else { da._x = x; da._y = y; }
      show = true; da.style.left = x + 'px'; da.style.top = y + 'px'; da.classList.toggle('on', G.open); const left = G.open ? '' : String(Math.max(0, G.need - p.carry)); if (da.lastElementChild.textContent !== left) da.lastElementChild.textContent = left;
      const th = [G.need, G.star2, G.total], ss = da.children[1].children; for (let i = 0; i < 3; i++) { const dead = leftNow() < th[i], k = dead ? 'dead' : G.open && p.carry >= th[i] ? 'on' : ''; if (ss[i].className !== k) ss[i].className = k; }
    }
  }
  da.style.display = show ? 'grid' : 'none'; da._on = show; if (V.door && show) V.door.userData.mk2.visible = false; /* 문 표시가 떠 있으면 바닥 글은 끔: 같은 말이 가구에 잘려 두 번 보임 */
  // 바닥 사탕이 화면에 하나도 안 보이면 가장 가까운 사탕 쪽 가장자리에 사탕 표시(판을 시작했을 때·마지막 사탕을 찾을 때 헤매지 않게). 문이 열린 뒤에는 금빛
  const ca = $('carw'); let cs = false;
  if (play && !V.intro && G.items.length) {
    let b = null, bd = 1e9, seen = false; const gold = !!G.door && G.open;
    for (const it of G.items) { const s = scr(it.x, .3, it.z); if (s.ok && s.x > 14 && s.x < W - 14 && s.y > top && s.y < H - 14) { if (gold) continue; seen = true; break; } const d = Math.hypot(it.x - p.x, it.z - p.z); if (d < bd) { bd = d; b = it; } }
    if (!seen && b) {
      const dx = b.x - p.x, dz = b.z - p.z, d = bd || 1, ux = dx / d, uy = dz / d * Math.sin(V.pitch || 1), ul = Math.hypot(ux, uy) || 1, vx = ux / ul, vy = uy / ul;
      const tx = vx > 0 ? (W - pad - c.x) / vx : vx < 0 ? (pad - c.x) / vx : 1e9, ty = vy > 0 ? (H - pad - 10 - c.y) / vy : vy < 0 ? (top + 4 - c.y) / vy : 1e9, t = Math.max(0, Math.min(tx, ty));
      let x = c.x + vx * t, y = c.y + vy * t; if (show) { const ax = parseFloat(da.style.left), ay = parseFloat(da.style.top), ddx = x - ax, ddy = y - ay, k = da._k || 1; if (Math.abs(ddx) < 54 * k + 26 && Math.abs(ddy) < 23 * k + 25) { /* 문 표시(알약 모양)와 겹치지 않게 비킴. 화면 밖으로 나가는 쪽은 고르지 않음(문 표시가 오른쪽 끝에 있으면 사탕 표시가 화면 밖으로 밀려났음) */
        const sy = (ddy >= 0 ? 1 : -1) * (23 * k + 27), sx = (ddx >= 0 ? 1 : -1) * (54 * k + 28), cv = [[x, ay + sy], [x, ay - sy]], ch = [[ax + sx, y], [ax - sx, y]], cd = Math.abs(vx) > Math.abs(vy) ? cv.concat(ch) : ch.concat(cv), q = cd.find(q => q[0] >= pad && q[0] <= W - pad && q[1] >= top + 4 && q[1] <= H - pad - 10) || cd[0]; x = Math.max(pad, Math.min(W - pad, q[0])); y = Math.max(top + 4, Math.min(H - pad - 10, q[1])); } }
      y = under(x, y, 22); { const te = $('tip'); if (te.classList.contains('on')) { const r = te.getBoundingClientRect(); if (x > r.left - 24 && x < r.right + 24 && y > r.top - 26 && y < r.bottom + 40) y = r.top > H / 2 ? r.top - 30 : r.bottom + 30; } } /* 안내 글을 덮지 않게 그 위로 */ { /* 말풍선·문 표시와 아직 겹치면 가장 가까운 빈자리로 */ const O = []; if (show) { const k = da._k || 1; O.push([parseFloat(da.style.left), parseFloat(da.style.top), 47 * k + 24, 19 * k + 24]); } for (const q of bubs) if (q && q.t > 0 && q.el.style.display !== 'none') O.push([parseFloat(q.el.style.left), parseFloat(q.el.style.top) - 24, (q.hw || 40) + 24, 50]);
        const bad = (X, Y) => O.some(o => Math.abs(X - o[0]) < o[2] && Math.abs(Y - o[1]) < o[3]) || Math.abs(under(X, Y, 22) - Y) > 1; if (O.some(o => Math.abs(x - o[0]) < o[2] && Math.abs(y - o[1]) < o[3])) { let bq = null; for (let r = 12; r <= 180 && !bq; r += 12) for (let i = 0; i < 16; i++) { const X = x + Math.cos(i * TAU / 16) * r, Y = y + Math.sin(i * TAU / 16) * r; if (X < pad || X > W - pad || Y < top + 4 || Y > H - pad - 10 || bad(X, Y)) continue; bq = [X, Y]; break; } if (bq) [x, y] = bq; } }
      cs = true; ca.style.left = x + 'px'; ca.style.top = y + 'px'; ca.classList.toggle('gold', gold); ca.classList.toggle('risk', gold && risky(b)); ca._b = b; ca.lastElementChild.style.transform = `rotate(${Math.atan2(vx, -vy)}rad) translateY(-25px)`;
    }
  }
  ca.style.display = cs ? 'grid' : 'none';
  // 문이 열린 뒤 화면 밖에 남은 다른 금빛 사탕(가까운 순으로 모두 3개까지)은 작은 표시로. 주인이 바로 곁이면 빨간 테두리. 한눈에 보여 주는 동안에는 사탕 바로 위에 핀으로
  const more = []; if (play && !V.intro && G.door && G.open) for (const it of G.items) { const s = scr(it.x, .3, it.z), in_ = s.ok && s.x > 14 && s.x < W - 14 && s.y > top && s.y < H - 14, d = Math.hypot(it.x - p.x, it.z - p.z); if (V.peek) { if (in_) more.push({ it, d, x: s.x, y: s.y - 30, pin: 1 }); } else if (!in_ && !(cs && it === ca._b)) { const ux = (it.x - p.x) / d, uy = (it.z - p.z) / d * Math.sin(V.pitch || 1), ul = Math.hypot(ux, uy) || 1, vx = ux / ul, vy = uy / ul, tx = vx > 0 ? (W - pad - c.x) / vx : vx < 0 ? (pad - c.x) / vx : 1e9, ty = vy > 0 ? (H - pad - 10 - c.y) / vy : vy < 0 ? (top + 4 - c.y) / vy : 1e9, t = Math.max(0, Math.min(tx, ty)); more.push({ it, d, x: c.x + vx * t, y: under(c.x + vx * t, c.y + vy * t, 22), vx, vy, v: tx < ty }); } }
  more.sort((a, b) => a.d - b.d); if (!V.peek) more.length = Math.min(more.length, cs ? 2 : 3); if (V.peek) { ca.style.display = 'none'; cs = false; }
  /* 가장자리 표시끼리, 그리고 곰과 겹치지 않게(휴대폰 38판에서 문·사탕·주인 얼굴 둘이 한자리에 쌓임). 문 표시 > 사탕 표시 > 주인 얼굴 순으로 자리를 지키고 주인 얼굴은 화면 끝을 따라 비켜 감. 곰 가까이(60px)에서는 흐리게 */
  { const fx = [], nearMe = (x, y) => Math.abs(x - c.x) < 82 && y > c.y - 130 && y < c.y + 80; if (show) fx.push([parseFloat(da.style.left), parseFloat(da.style.top), 54 * (da._k || 1) + 25, 23 * (da._k || 1) + 25]); if (cs) { const x = parseFloat(ca.style.left), y = parseFloat(ca.style.top); fx.push([x, y, 42, 44]); ca.style.opacity = nearMe(x, y) ? .35 : 1; }
    for (const r of hudR()) fx.push([(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2 + 28, (r[3] - r[1]) / 2 + 30]);
    if (low) fx.push([W - 128, 53, 128, 76]); /* 낮은 가로 화면의 오른쪽 위(목숨·단추·의심 막대) 자리 */
    const hit = (x, y) => fx.find(f => Math.abs(x - f[0]) < f[2] && Math.abs(y - f[1]) < f[3]), slide = (x, y, v, sg) => { for (let k = 0; k < 8; k++) { const h = hit(x, y); if (!h) return [x, y]; if (v) y = h[1] + sg * (h[3] + 4); else x = h[0] + sg * (h[2] + 4); if (x < pad || x > W - pad || y < top || y > H - pad - 8) return null; } return null; };
    for (const b of bubs) if (b && b.t > 0 && b.el.style.display !== 'none') fx.push([parseFloat(b.el.style.left), parseFloat(b.el.style.top) - 24, (b.hw || 40) + 14, 42]); if ($('tip').classList.contains('on')) { const r = $('tip').getBoundingClientRect(); fx.push([(r.left + r.right) / 2, (r.top + r.bottom) / 2, r.width / 2 + 17, r.height / 2 + 20]); } /* 말풍선·안내 글도 덮지 않음 */
    for (let i = 0; i < n; i++) { const el = arws[i]; let x = el._x, y = el._y;
      if (hit(x, y)) { /* 막혔으면 화면 끝을 따라 위·아래(또는 좌·우)로 빈 자리까지 미끄러져 가까운 쪽을 고름. 끝을 따라서는 자리가 없을 때만 안쪽으로 */
        let q = null, bd = 1e9; for (const [v, sg] of [[el._v, 1], [el._v, -1], [!el._v, 1], [!el._v, -1]]) { const r = slide(x, y, v, sg); if (r) { const d = Math.abs(r[0] - x) + Math.abs(r[1] - y) + (v === el._v ? 0 : 60); if (d < bd) { bd = d; q = r; } } } if (q) { x = q[0]; y = q[1]; } }
      fx.push([x, y, 46, 50]); el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.opacity = nearMe(x, y) ? Math.min(el._o, el.classList.contains('hot') ? .6 : .35) : el._o; }
    let mi = 0; for (const o of more) { let { x, y } = o; if (!o.pin) { if (hit(x, y)) { let q = null, bd = 1e9; for (const sg of [1, -1]) { const r = slide(x, y, o.v, sg); if (r) { const d = Math.abs(r[0] - x) + Math.abs(r[1] - y); if (d < bd) { bd = d; q = r; } } } if (!q || bd > 150) continue; x = q[0]; y = q[1]; } fx.push([x, y, 38, 40]); }
      let el = cnds[mi]; if (!el) { el = cnds[mi] = ca.cloneNode(true); el.removeAttribute('id'); el.className = 'arw cnd gold sm'; ca.parentNode.insertBefore(el, ca); } mi++;
      el.style.display = 'grid'; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.opacity = !o.pin && nearMe(x, y) ? .35 : 1; el.classList.toggle('risk', risky(o.it)); el.classList.toggle('pin', !!o.pin); el.lastElementChild.style.transform = o.pin ? 'rotate(180deg) translateY(-21px)' : `rotate(${Math.atan2(o.vx, -o.vy)}rad) translateY(-21px)`; }
    for (let i = mi; i < cnds.length; i++) cnds[i].style.display = 'none'; }
}

// ---------- 입력 ----------
const keys = {}; let joy = null;
// 멈추거나 새 판을 열 때는 누르던 것을 모두 놓은 것으로(떼는 신호가 빠지면 인형이 혼자 걸었음)
const dropInput = () => { for (const k in keys) keys[k] = false; joy = null; $('joy').style.display = 'none'; $('joy').classList.remove('run'); };
const skipPeek = () => { if (V.peek && V.peek.t >= .75) V.peek.t = Math.max(V.peek.t, V.peek.dur * .8); }; // 문이 열린 순간의 전체 보기: 다 빠진 화면이 잠깐은 남게(집고 손을 뗐다 바로 다시 누르는 버릇에 날아가지 않게)
addEventListener('keydown', e => { keys[e.code] = true; const fb = (mode !== 'play' || paused) && document.activeElement?.tagName === 'BUTTON'; /* 단추에 초점이 있으면 Enter·Space 는 그 단추 것 */ if (!(fb && e.code === 'Space') && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey) { if (mode === 'play' && !paused && V?.goal3 && !G.daily) $('clkr').click(); else if (mode === 'res' && performance.now() - resAt > 400) $('resp').querySelector('[data-a=again]')?.click(); } if (e.code === 'Escape' || e.code === 'KeyP') togglePause(); else if (mode === 'play' && V && (V.intro || V.peek) && !e.repeat) { V.intro = null; skipPeek(); } if ((e.code === 'Enter' || e.code === 'Space') && !fb && !e.repeat && mode === 'res' && performance.now() - resAt > 400) $('resp').querySelector('.go')?.click(); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { dropInput(); if (mode === 'play') togglePause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') togglePause(true); });
const hud = $('hud');
hud.addEventListener('pointerdown', e => { if (mode !== 'play' || e.target.closest('button')) return; Snd.init(); V.intro = null; /* 소개를 건너뛴 그 손가락으로 바로 걸을 수 있어야 함(예전에는 첫 손가락을 버려서, 누른 채 밀어도 안 움직였음) */ skipPeek(); if (joy) return; /* 두 번째 손가락은 무시(걷기가 끊기지 않게) */ joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; const j = $('joy'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.style.display = 'block'; j.firstElementChild.style.transform = ''; });
addEventListener('pointermove', e => { if (!joy || e.pointerId !== joy.id) return; const R = 58; let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const m = Math.hypot(dx, dy); joy.m = Math.min(1.35, m / R); if (m > R) { dx *= R / m; dy *= R / m; } joy.dx = dx / R; joy.dy = dy / R; $('joy').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; $('joy').classList.toggle('run', joy.m > 1.15); });
// 조작 안내 글은 두 번 걸어 보면 사라짐(다음에 와도 다시 안 뜸)
let joyN = +LS.get('joyn', 0) || 0; if (joyN >= 2) $('joyhint').classList.add('seen');
const endJoy = e => { if (joy && e.pointerId === joy.id) { if (joy.m > .3 && joyN < 2 && ++joyN >= 2) { $('joyhint').classList.add('seen'); LS.set('joyn', 2); } joy = null; $('joy').style.display = 'none'; $('joy').classList.remove('run'); } };
addEventListener('pointerup', endJoy); addEventListener('pointercancel', endJoy);
function input() {
  if (BOT.on) return BOT.cmd();
  let x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), z = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  let run = !!(keys.ShiftLeft || keys.ShiftRight || keys.Space);
  if (joy && (Math.abs(joy.dx) + Math.abs(joy.dy) > .18)) { x = joy.dx; z = joy.dy; run = joy.m > 1.15; }
  return { x, z, run };
}

// ---------- 화면 글자 ----------
let msgT = 0, tipKey = '';
function say(html, cls = '', dur = 1.1) { const m = $('msg'); m.className = ''; void m.offsetWidth; m.innerHTML = html; m.className = (dur > 1.25 ? 'hold ' : 'pop ') + cls; msgT = dur; }
function tip(html) { const t = $('tip'); if (!html) { t.classList.remove('on'); tipKey = ''; return; } if (tipKey === html) return; tipKey = html; t.innerHTML = html; t.classList.add('on'); }
const v3 = new THREE.Vector3();
function scr(x, y, z) { v3.set(x, y, z).project(cam); return { x: (v3.x * .5 + .5) * W, y: (-v3.y * .5 + .5) * H, ok: v3.z < 1 }; }
function plus(t, x, y, z, color, ox = 0, oy = 0) { const s = scr(x, y, z), el = document.createElement('div'); el.className = 'plus'; el.textContent = t; el.style.left = (ox ? Math.max(34, Math.min(innerWidth - 34, s.x + ox)) : s.x) + 'px'; el.style.top = (s.y + oy) + 'px'; /* ox, oy = 화면에서 옆으로·아래로 비켜 띄울 거리(px) */ if (color) el.style.color = color; document.body.appendChild(el); setTimeout(() => el.remove(), 950); return el; }
const bubs = [];
function bubble(i) { if (!bubs[i]) { const b = document.createElement('div'); b.className = 'bub'; $('bubs').appendChild(b); bubs[i] = { el: b, t: 0, txt: '' }; } return bubs[i]; }
function ownerSay(i, txt, cls, t = 1.6) { const b = bubble(i); b.txt = txt; b.t = t; b.el.className = 'bub ' + cls + (b.side ? ' side' + (b.sd > 0 ? ' rt' : '') : '') + (b.off ? ' off2' : ''); b.el.textContent = txt; b.el.style.display = 'block'; b.hw = b.el.offsetWidth / 2 + 8; }

// ---------- 파티클(반짝이) ----------
const parts = [];
function burst(x, y, z, c, n = 12, sp = 2.4, s = .35) { for (let i = 0; i < n; i++) { const m = sprite(c, s); m.position.set(x, y, z); const a = Math.random() * TAU, u = Math.random(); m.position.x += Math.cos(a) * s * 1.3; m.position.z += Math.sin(a) * s * 1.3; m.position.y += (u - .5) * s * 2; /* 한 점에 겹치면 인형 얼굴이 하얗게 날아감 */ m.userData = { v: new THREE.Vector3(Math.cos(a) * sp * (1 - u * .5), 1.5 + Math.random() * sp, Math.sin(a) * sp * (1 - u * .5)), t: 0, life: .55 + Math.random() * .35 }; world.add(m); parts.push(m); } }
const RINGG = new THREE.RingGeometry(.9, 1, 40); RINGG.userData.keep = true; const rings = [], drops = [];
const killCandy = m => m.traverse(o => { if (o.geometry) o.geometry.dispose(); });
function eatCandy(x, y, z, tx, ty, tz) { const m = makeCandy(0, true); m.scale.setScalar(1.05); m.position.set(x, y, z); m.userData = { t: 0, eat: { x, y, z, tx, ty, tz, T: .42, H: .3, tr: 0 } }; world.add(m); drops.push(m); } // 주인 입으로 날아가는 금빛 사탕: T초 날아가 입에 물리고 H초 보였다가 꿀꺽
function dropCandy(x, y, z, n) { const m = makeCandy(n + 3); m.scale.setScalar(.8); m.position.set(x, y, z); const a = Math.random() * TAU, sp = .7 + Math.random() * 1.5; m.userData = { v: new THREE.Vector3(Math.cos(a) * sp, 1.4 + Math.random() * 1.4, Math.sin(a) * sp), t: 0 }; world.add(m); drops.push(m); }
// 주인 발밑 그늘: 발마다 부드러운 원 하나, 몸 밑에 큰 원 하나(없으면 바닥에서 떠 보임)
const FOOTG = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), footTex = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
function footShade({ m, fs }) { const B = m.userData.bones; if (!B) return; ['DEF-footL', 'DEF-footR'].forEach((n, q) => { const b = B[n]; if (!b) return; b.getWorldPosition(v3); const y = Math.max(0, v3.y - .1), s = Math.sin(m.rotation.y), c = Math.cos(m.rotation.y); fs[q].position.set(v3.x + s * .1, .034, v3.z + c * .1); fs[q].material.opacity = .75 * Math.max(.15, 1 - y * 3.2); }); fs[2].position.set(m.position.x, .033, m.position.z); }
const puffTex = canvasTex(64, 64, (x) => { x.shadowBlur = 2; x.shadowColor = '#f4ede2'; for (const [a, b, c, s] of [[24, 40, 15, '#cfc4b4'], [42, 41, 14, '#cfc4b4'], [33, 30, 17, '#e9e0d2'], [20, 32, 12, '#e9e0d2'], [45, 31, 12, '#f4ede2'], [31, 24, 12, '#fffaf2'], [40, 38, 8, '#fffaf2']]) { x.fillStyle = s; x.beginPath(); x.arc(a, b, c, 0, TAU); x.fill(); } }); // 흔들려서 삐져나온 솜뭉치
const starTex = canvasTex(64, 64, (x) => { x.translate(32, 32); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 12 : 29; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); });
function ring(x, z, c = '#ffe9a8', grow = 3.2) { const m = new THREE.Mesh(RINGG, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .045, z); m.userData.t = 0; m.userData.g = grow; m.scale.setScalar(.3); world.add(m); rings.push(m); }
function stepParts(dt) {
  for (let i = rings.length - 1; i >= 0; i--) { const m = rings[i], t = m.userData.t += dt; m.scale.setScalar(.3 + t * m.userData.g); m.material.opacity = Math.max(0, .55 * (1 - t / .7)); if (t > .7) { world.remove(m); m.material.dispose(); rings.splice(i, 1); } }
  for (let i = drops.length - 1; i >= 0; i--) { const m = drops[i], u = m.userData; u.t += dt; if (u.eat) { const E = u.eat, k = Math.min(1, u.t / E.T), e = k * k * (3 - 2 * k), hk = Math.max(0, Math.min(1, (u.t - E.T) / E.H)); m.position.set(E.x + (E.tx - E.x) * e, E.y + (E.ty - E.y) * e + Math.sin(k * Math.PI) * .42, E.z + (E.tz - E.z) * e + hk * .05); if (k < 1) m.rotation.x += dt * 9; else m.rotation.set(0, 0, Math.sin(u.t * 34) * .1 * (1 - hk)); m.scale.setScalar(1.05 * (1 - .4 * k * k) * (1 - .18 * hk)); if (k < 1 && (E.tr -= dt) <= 0) { E.tr = .05; burst(m.position.x, m.position.y, m.position.z, '#ffe08a', 1, .3, .06); } if (hk >= 1) { world.remove(m); killCandy(m); drops.splice(i, 1); burst(E.tx, E.ty, E.tz, '#ffe08a', 7, 1.4, .22); plus('냠!', E.tx, E.ty, E.tz, GOLD, -Math.max(70, innerHeight * .1), 8).classList.add('yum'); Snd.eat(); st3Bite(); /* '냠!'은 얼굴 왼쪽 옆에(위로 띄우면 모자·말풍선과 겹침) */ const ow = V.owners && V.owners[V.holdI]; if (ow) ow.m.userData.chewT = .5; } continue; } u.v.y -= 9 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += dt * 7; m.rotation.z += dt * 5; if (m.position.y < .13 && u.v.y < 0) { m.position.y = .13; u.v.y *= -.38; u.v.x *= .6; u.v.z *= .6; } if (u.t > 1.5) m.scale.setScalar(Math.max(.01, .8 * (1 - (u.t - 1.5) / .4))); if (u.t > 1.9) { world.remove(m); killCandy(m); drops.splice(i, 1); } } for (let i = parts.length - 1; i >= 0; i--) { const m = parts[i], u = m.userData; u.t += dt; u.v.y -= 6 * dt; m.position.addScaledVector(u.v, dt); m.material.opacity = Math.max(0, 1 - u.t / u.life); if (u.t > u.life) { world.remove(m); m.material.dispose(); parts.splice(i, 1); } } }

// ---------- 그리기 갱신 ----------
// 들킴 장면 자리: 주인이 가구에 가리지 않는 빈 바닥으로 한두 발 나와서 인형을 들어 올린다(진열대에 가려 제일 웃긴 장면이 안 보임)
function holdSpot(g) {
  const clear = (x, z, r) => x > G.x0 + r && x < G.x1 - r && z > G.z0 + r && z < G.z1 - r && !G.blocks.some(b => Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);
  const open = (x, z) => !G.blocks.some(b => b.h > .9 && b.x + b.w / 2 > x - .5 && b.x - b.w / 2 < x + 1 && b.z - b.d / 2 > z - .2 && b.z - b.d / 2 < z + 1.5); // 카메라 쪽 1.5 m 안에 키 큰 가구가 없어야 얼굴과 인형이 보임
  const front = (x, z) => G.blocks.some(b => b.h > .9 && b.x + b.w / 2 > x - 1.6 && b.x - b.w / 2 < x + 2.1 && b.z - b.d / 2 >= z + 1.5 && b.z - b.d / 2 < z + 4.2); // 카메라 쪽 1.5~4.2 m 의 키 큰 가구: 가까이 당긴 화면에서 윗면이 아래쪽을 크게 덮고 '들켰다!' 글이 그 위에 얹힘. 되도록 없는 자리로
  let best = null, bs = 1e9;
  for (let dz = -1.2; dz <= 3.61; dz += .4) for (let dx = -2; dx <= 2.01; dx += .4) { const x = g.x + dx, z = g.z + dz; if (!clear(x, z, .42) || !clear(x + .5, z + .24, .4)) continue; const sc = Math.hypot(dx, dz) + (open(x, z) ? 0 : 3) + (front(x, z) ? 1.4 : 0); if (sc < bs) { bs = sc; best = { x, z }; } }
  return best || { x: g.x, z: g.z };
}
function pose(dt) {
  const p = G.p, d = V.doll, u = d.userData, S0 = V.ds;
  if (p.held > 0) { // 주인이 발을 잡아 거꾸로 들고 흔들어 본다: 이고 있던 사탕이 우수수 떨어지고 머리 둘레로 별이 빙글
    if (!u.grip) { /* 발목을 감싸 쥔 손 */ let lm = null; u.legR.traverse(o => { if (o.isMesh && !lm) lm = o; }); lm.geometry.computeBoundingBox(); const bb = lm.geometry.boundingBox, R = (bb.max.x - bb.min.x) / 2, hh = bb.max.y - bb.min.y, gm = ownerSkin(); u.grip = new THREE.Group(); u.grip.position.set((bb.max.x + bb.min.x) / 2, bb.min.y + hh * .36, (bb.max.z + bb.min.z) / 2); { /* 주인 쪽(+x)에서 와서 발목 앞을 감싼 손: 두툼한 손등 하나에 길이가 다른 손가락 넷. 손가락은 바짝 붙어 골만 보이고 끝은 둥글다 */ const add = (g, x, y, z, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, gm); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; u.grip.add(o); return o; }, ball = new THREE.SphereGeometry(1, 16, 12);
      add(ball, R * 1.02, 0, R * .1, .062, .105, .1); [[1.62, .031, .072], [1.86, .034, .024], [1.8, .034, -.026], [1.5, .029, -.073]].forEach(([len, t, y], q) => { const a0 = .1, r2 = R * (1 + (q % 3 ? .02 : 0)), f = add(new THREE.TorusGeometry(r2, t, 10, 20, len), 0, y, 0); f.rotation.set(Math.PI / 2, 0, a0); add(ball, Math.cos(a0 + len) * r2, y, Math.sin(a0 + len) * r2, t * 1.06); const na = a0 + len - .06, nl = add(ball, Math.cos(na) * (r2 + t * .82), y, Math.sin(na) * (r2 + t * .82), t * .28, t * .62, t * .72); nl.material = NAIL; nl.rotation.y = -na; nl.castShadow = false; }); u.wrist = new THREE.Object3D(); u.wrist.position.set(R * 1.02 + .05, 0, R * .1); u.grip.add(u.wrist); u.grip.scale.setScalar(.84); u.grip.position.x += R * .12; } lm.add(u.grip); } u.grip.visible = true;
    const g = G.guards[V.holdI] || G.guards[0], T = (V.heldT = (V.heldT || 0) + dt), ct = (V.clock = (V.clock || 0) + dt); V.shadowBlob.visible = false; /* 집혀 올라간 자리에 고리·그림자가 남지 않게(이 갈래는 아래에서 return 하므로 여기서 끔) */ V.held = Math.min(1, V.held + dt * 3); d.scale.setScalar(S0);
    if (g) {
      const o = V.hold || (V.hold = holdSpot(g)), e = V.held * V.held * (3 - 2 * V.held), hx = o.x + .6, hz = o.z + .24, sw = Math.sin(ct * 10) * .32 * e; V.heldPos = { x: hx, z: hz }; ghostOn(false); // 주인이 카메라 쪽으로 돌아서서 왼손으로 들어 올림
      d.position.set(d.position.x + (hx - d.position.x) * e, (.05 + [2.26, 2.06, 2.44][V.holdI % 3] * e) + Math.sin(V.held * Math.PI) * .45, d.position.z + (hz - d.position.z) * e);
      d.rotation.z = Math.PI * e + sw; d.rotation.x = -.42 * e; /* 거꾸로 매달린 얼굴이 위에서 보는 카메라에 보이게 */ d.rotation.y += Math.atan2(Math.sin(-d.rotation.y), Math.cos(-d.rotation.y)) * Math.min(1, dt * 8);
      u.armL.rotation.z = -(u.armZ + 2.2 * e) - sw * .6; u.armR.rotation.z = u.armZ + 2.2 * e - sw * .6; u.armL.rotation.x = u.armR.rotation.x = 0; u.legL.rotation.x = Math.sin(ct * 13) * .55; u.legR.rotation.x = 0; if (u.legY !== undefined) u.legL.position.y = u.legR.position.y = u.legY; if (u.head) { u.head.rotation.z = sw * .8; u.head.rotation.x = .5 * e; u.head.rotation.y = 0; } if (u.shock) u.shock(true); if (u.bear && u.scarf && u.scarf[1] && u.scarf[1].isGroup && !u.scarf[2]) { const t = u.scarf[1], ud = t.userData; if (ud.z0 === undefined) ud.z0 = t.rotation.z; V.tailZ = (V.tailZ || 0) + (sw - (V.tailZ || 0)) * Math.min(1, dt * 9); t.rotation.z = ud.z0 + (2.05 + V.tailZ * 1.4) * e; } /* 거꾸로 들리면 목도리 끝도 아래로 늘어지고 조금 늦게 따라 흔들림 */ u.hip.rotation.set(0, 0, 0); u.hip.position.y = 0;
      // 사탕이 하나씩 떨어짐
      if (T > .4 && u.pile.children.length && (V.dropT -= dt) <= 0) { const idx = u.pile.children.length - 1, eat = !!G.door && idx >= G.need, cm = u.pile.children[idx]; u.pile.remove(cm); killCandy(cm); u.head.getWorldPosition(v3); V.pileN = idx;
        if (eat) { V.dropT = idx > G.need ? Math.min(.3, 1 / Math.max(1, V.eatN || 1)) : .4; eatCandy(v3.x, Math.max(.5, v3.y - .3), v3.z, o.x + .03, 1.92, o.z + .3); } // 금빛(욕심) 사탕은 주인이 쏙 빼서 입으로
        else { V.dropT = .07; dropCandy(v3.x, Math.max(.4, v3.y - .3), v3.z, idx); Snd.drop(idx); } }
      V.stars.forEach((s, i) => { const a = ct * 5 + i * TAU / 3; s.visible = e > .6; s.position.set(Math.cos(a) * .34, .66 + Math.sin(a * 2) * .03, Math.sin(a) * .34); });
    }
    const fade = p.held < .3; d.visible = !fade || Math.floor(ct * 20) % 2; return;
  }
  if (V.held) { V.calm = .3; /* 풀려난 직후 남은 속도로 걷는 자세가 다시 잡히지 않게 잠깐 바로 섬 */ Object.assign(V.bp, { l: 0, h: 0, ul: 0, ur: 0, r: 0, f: 0, a: 0 }); /* 잡히던 순간의 걷는 자세가 남아 한 발을 든 채 서 있지 않게 */ const g = G.guards[V.holdI]; if (V.hold && g) V.holdBack = { i: V.holdI, x: V.hold.x - g.x, z: V.hold.z - g.z, t: 1 }; V.hold = null; ghostOn(true); d.rotation.x = 0; if (u.shock) u.shock(false); if (u.scarf && u.scarf[1] && u.scarf[1].userData.z0 !== undefined) u.scarf[1].rotation.z = u.scarf[1].userData.z0; if (u.grip) u.grip.visible = false; V.held = 0; V.heldT = 0; V.eatPend = 0; V.stars.forEach(s => { s.visible = false; }); if (u.head) u.head.rotation.z = 0; while (u.pile.children.length) { const cm = u.pile.children[u.pile.children.length - 1]; u.pile.remove(cm); killCandy(cm); } V.pileN = 0; }
  if (V.exit) { // 통과: 만세 하고 폴짝폴짝 문으로 뛰어가 쏙 나감
    const E = V.exit, T = (E.t += dt), a = Math.min(1, T / .55), e2 = a * a * (3 - 2 * a), x = E.fx + (E.x - E.fx) * e2, z = E.fz + (E.z - E.fz) * e2, out = Math.max(0, (T - .85) / .3); if (V.exitRes && T >= 1.3) { V.exitRes = false; clearTimeout(resT); resT = setTimeout(showResult, 0); }
    d.visible = out < 1; d.rotation.z = 0; d.position.set(x, Math.abs(Math.sin(T * 9.5)) * .34 * (1 - out), z - out * .5); d.rotation.y += (T < .55 ? Math.atan2(Math.sin(Math.PI - d.rotation.y), Math.cos(Math.PI - d.rotation.y)) * Math.min(1, dt * 12) : dt * 13);
    u.armL.rotation.z = -2.7; u.armR.rotation.z = 2.7; u.armL.rotation.x = u.armR.rotation.x = 0; u.legL.rotation.x = Math.sin(T * 19) * .5; u.legR.rotation.x = -Math.sin(T * 19) * .5; if (u.legY !== undefined) u.legL.position.y = u.legR.position.y = u.legY; u.hip.position.y = 0; u.hip.rotation.set(0, 0, 0); if (u.head) u.head.rotation.set(0, 0, 0);
    d.scale.setScalar(S0 * (1 - out * .75)); V.shadowBlob.position.set(x, .032, z); V.shadowBlob.visible = out < .5; return;
  }
  d.visible = true; d.rotation.z = 0; const demo = mode === 'title';
  d.position.set(p.x, 0, p.z); d.rotation.y += Math.atan2(Math.sin(p.face - d.rotation.y), Math.cos(p.face - d.rotation.y)) * Math.min(1, dt * 14);
  V.calm = Math.max(0, (V.calm || 0) - dt); const moving = p.v > .25 && !V.calm, ph = p.step * Math.PI, amp = Math.min(1, p.v / 3) * (p.run ? 1.1 : .8), bp = V.bp;
  // 걷는 동안의 자세를 적어 둠. 멈추면 그 자세 그대로 굳는다(웃긴 자세). 흔들림만 몸에 남는다.
  if (u.legY === undefined) { u.legY = u.legL.position.y; u.legL.updateWorldMatrix(true, false); u.legH = (u.legL.getWorldPosition(v3).y - d.position.y - bp.h * S0) / S0; } const LL = u.legH * S0; /* 다리 길이. 딛은 발은 몸이 나아가는 만큼 뒤로 밀려야 바닥에서 미끄러지지 않음: 한 걸음의 폭 = 1 / (2.3 * PI) */
  if (moving) { const w = Math.min(1, p.v / 1.1), A = Math.min(.85, .138 / LL) * w * (p.run ? 1.25 : 1), cs = Math.cos(ph), hop = p.run ? .05 : 0; bp.l = Math.sin(ph) * A; bp.up = (p.run ? .1 : .065) * w; bp.ul = Math.max(0, -cs) * bp.up; bp.ur = Math.max(0, cs) * bp.up; bp.h = -u.legH * (1 - Math.cos(bp.l)) + hop * Math.sin(ph) ** 2 * w; bp.r = cs * (p.run ? .06 : .1) * w; bp.f = (p.run ? .16 : .05) * w; bp.a = Math.sin(ph - .5) * (p.run ? .95 : .55) * w; bp.z = u.armZ + (p.carry ? u.armUp : 0); }
  else if (demo) { const tt = G.t * 6.2; bp.a = Math.sin(tt) * .3; bp.l = Math.sin(tt) * .3; bp.h = -(1 - Math.cos(bp.l)) * .3; /* 발이 깔개에서 떠 보이지 않게 */ bp.z = u.armZ + u.armUp; } // 첫 화면: 제자리에서 살금살금
  // 빛 속에서 멈추면 '진열대 인형인 척': 팔을 쭉 벌리고 고개를 갸웃, 몸이 통 하고 굳음(얼음이 눈에 보이게)
  const on = p.still && p.litBy ? 1 : 0; if (on && V.toy < .05) V.boing = 0; V.toy += (on - V.toy) * Math.min(1, dt * (on ? 18 : 8)); V.boing += dt;
  const SIDE = u.legL.position.x < 0 ? 1 : -1; /* 딛은 발 쪽으로 뒤뚱 기울고 머리는 반대로 버팀 */
  const k = V.toy, q = Math.sin(V.boing * 21) * Math.exp(-V.boing * 8) * .17, q2 = Math.sin(Math.max(0, V.boing - .04) * 17) * Math.exp(-V.boing * 6) * k /* 팔과 고개는 몸보다 살짝 늦게 따라와 두어 번 흔들리고 멈춤 */, az = bp.z + (1.2 - bp.z) * k + q2 * .5;
  u.legL.rotation.x = bp.l * (1 - k); u.legR.rotation.x = -bp.l * (1 - k); u.legL.position.y = u.legY + (bp.ul || 0) * (1 - k); u.legR.position.y = u.legY + (bp.ur || 0) * (1 - k); u.armL.rotation.x = -(bp.a || 0) * (1 - k); u.armR.rotation.x = (bp.a || 0) * (1 - k); u.hip.position.y = bp.h * (1 - k); u.armL.rotation.z = -az; u.armR.rotation.z = az; if (u.head) { u.head.rotation.z = .32 * k + q2 * .28 - (bp.r || 0) * SIDE * .8 * (1 - k); u.head.rotation.y = demo ? Math.sin(G.t * 1.25) * .55 * (1 - k) : Math.max(-.32, Math.min(.32, -.4 * Math.atan2(Math.sin(d.rotation.y), Math.cos(d.rotation.y)))); u.head.rotation.x = demo ? 0 : -.2; } /* 고개를 화면 쪽으로 조금 들어 얼굴이 보이게 */ if (u.seam) u.seam.visible = demo;
  d.scale.set(S0 * (1 - q * .5), S0 * (1 + q), S0 * (1 - q * .5));
  const c = Math.cos(-d.rotation.y), s = Math.sin(-d.rotation.y), lx = p.wx * c - p.wz * s, lz = p.wx * s + p.wz * c;
  u.hip.rotation.x = lz * 6 + (bp.f || 0) * (1 - k); u.hip.rotation.z = -lx * 6 + .1 * k + (bp.r || 0) * SIDE * (1 - k);
  // 얼음에 성공하면 몸이 하얗게 반짝
  V.flash = Math.max(0, V.flash - dt * 4.5); const fm = u.body && u.body.material; if (fm && fm.emissive) fm.emissive.setScalar(V.flash * .5);
  // 짐(별사탕 탑)
  if (V.pileN !== p.carry) { while (u.pile.children.length > p.carry) { const cm = u.pile.children[u.pile.children.length - 1]; u.pile.remove(cm); killCandy(cm); } while (u.pile.children.length < p.carry) { const n = u.pile.children.length, cm = markPile(makeCandy(n + 3, !!G.door && n >= G.need)); cm.scale.setScalar(.85); cm.position.set((n % 2 ? .035 : -.035), .02 + n * .213, 0); cm.rotation.set(0, [.3, -.42, .12, -.24, .46, -.1][n % 6], [.05, -.09, .07, -.04][n % 4]); /* 날개가 이웃 사탕을 뚫지 않게 조금씩만 엇갈림 */ u.pile.add(cm); } V.pileN = p.carry; }
  { const nd = G.door ? G.need : 99, sw = Math.min(1, p.v); u.pile.children.forEach((cm, n) => { const gn = Math.max(0, n - nd + 1); cm.position.x = (n % 2 ? .04 : -.04) + Math.sin(G.t * 3 + n) * .01 * sw - lx * n * .35 + (gn ? .055 + (gn - 1) * .034 : 0); cm.position.z = -lz * n * .35; cm.rotation.z = gn ? -Math.min(.42, .15 + (gn - 1) * .05) : 0; }); } // 금빛(욕심) 사탕부터는 탑이 한쪽으로 기움. 기울기만 있고, 멈추면 그대로 멈춘다
  V.shadowBlob.visible = true; V.shadowBlob.position.set(p.x, demo ? .05 : .032, p.z); V.shadowBlob.material.opacity = demo ? .42 : .25; if (V.shadowBlob.children[0]) { const rg = V.shadowBlob.children[0], s = p.held > 0 ? 0 : Math.min(1, Math.max(G.sus, G.eff)), k = s < .4 ? s / .4 : (s - .4) / .6; rg.visible = !demo; if (s < .4) rg.material.color.setRGB(1, .914 - .114 * k, .659 - .499 * k, THREE.SRGBColorSpace); else rg.material.color.setRGB(1, .8 - .57 * k, .16 + .03 * k, THREE.SRGBColorSpace); rg.material.opacity = .55 + .4 * s; if (V.fastT > G.t && s < .4) { rg.material.color.set('#4dff86'); rg.material.opacity = 1; } rg.scale.setScalar(1 + .14 * s + (s > .6 ? Math.sin(G.t * 16) * .05 : 0)); const gr = V.shadowBlob.children[1], gd = G.door && p.held <= 0 && !demo ? Math.max(0, p.carry - G.need) : 0; if (gr) { gr.visible = gd > 0; if (gd > 0) { gr.material.opacity = gd >= 2 ? (Math.sin(G.t * (gd >= 3 ? 22 : 13)) > 0 ? .95 : .22) : .85; gr.scale.setScalar(1 + .05 * Math.min(3, gd - 1)); } } } if (p.held > 0 && V.heldPos) { warm.position.set(V.heldPos.x - .7, 2.5, V.heldPos.z + 1.5); warm.intensity = 1.5 + 3.2 * (V.held || 0); } else { warm.position.set(p.x + 1.2, 1.55, p.z - 1.5); warm.intensity = 1.5; }
  { const g0 = demo && G.guards[0]; if (g0) { const dx = cam.position.x - g0.x, dz = cam.position.z - g0.z, dl = Math.hypot(dx, dz) || 1; faceL.position.set(g0.x + dx / dl * 1.7, 2.05, g0.z + dz / dl * 1.7); faceL.intensity = 3; } else faceL.intensity = 0; fill.intensity = demo ? 1.5 : .7; /* 첫 화면 곰이 내 인형 그림과 같은 색으로 보이게 앞빛을 더함 */ }
}
const NAIL = new THREE.MeshStandardMaterial({ color: '#f7d9cb', roughness: .35 }); // 손톱
const SLOT_C = new THREE.Color('#5a4130'), SLOT_ON = new THREE.Color('#ffd23c'), SLOT_DEAD = new THREE.Color('#2c2a33');
function draw(dt) {
  const p = G.p;
  pose(dt);
  // 차림(사이트 상점 꾸미기)이 걸음에 맞춰 펄럭임. 빛 속에서 얼음하면 펄럭이던 모양 그대로 굳는다
  { const bu = V.doll.userData; if (bu.brow) { const vis = p.held > 0 || !!V.exit || Math.cos(V.doll.rotation.y) > -.8; if (bu._bv !== vis) { bu._bv = vis; bu.brow.forEach(m => { m.visible = vis; }); } } } /* 뒷모습일 때 이마 너머로 눈·눈썹 끝만 삐죽 보이던 것을 가림 */
  { const wu = V.doll.userData, mv = p.held > 0 ? .5 : V.exit ? 1 : mode === 'title' ? .3 : Math.min(1, p.v / 3); if (wu.shapeTick) wu.shapeTick(dt, mv, p.held > 0 || V.exit ? 0 : V.toy); if (wu.wearTick) { wu.wearTick(dt, mv, p.held > 0 || V.exit ? 0 : V.toy, p.held > 0 ? V.held : 0);
    if (wu.wear === 'cape' && mode === 'play' && !(p.held > 0) && p.v > .6 && (V.glintT = (V.glintT || 0) - dt) <= 0) { V.glintT = .11; burst(p.x + (Math.random() - .5) * .3, .28 + Math.random() * .3, p.z + (Math.random() - .5) * .3, '#ffe08a', 1, .35, .13); } } }
  // 사탕
  { const gd = !!G.door && G.open && mode === 'play'; for (const [it, m] of V.items) { if (!G.items.includes(it)) { world.remove(m); killCandy(m); V.items.delete(it); continue; } m.position.set(it.x, .35 + Math.sin((G.t + V.wt) * 3 + it.id) * .06, it.z); m.rotation.y += dt * 1.5;
    const iu = m.userData; iu.fl.position.y = .05 - m.position.y; if (iu.gold !== gd) { iu.gold = gd; iu.a.visible = !gd; iu.b.visible = gd; const c = gd ? GOLD : candyColor(it.id); iu.gl.material.color.set(c); iu.g2.material.color.set(c); iu.gl.visible = gd; iu.gl.scale.setScalar(gd ? .95 : .82); iu.fl.material.color.set(c); iu.fl.scale.setScalar(gd ? 1.5 : 1); iu.fl.material.opacity = gd ? .8 : .3; if (gd) burst(it.x, .5, it.z, '#ffe9a0', 6, 1.5, .24); }
    if (gd && Math.random() < dt * 1.6) burst(it.x + (Math.random() - .5) * .3, .4 + Math.random() * .3, it.z + (Math.random() - .5) * .2, '#fff3c0', 1, .25, .11); } } // 문이 열리면 남은 사탕은 금빛(욕심 사탕)으로 바뀌어 반짝인다
  if (G.door && mode === 'play' && p.carry > G.need && !(p.held > 0) && (V.ggT = (V.ggT || 0) - dt) <= 0) { V.ggT = .2; const top = V.doll.userData.pile.children[p.carry - 1]; if (top) { top.getWorldPosition(v3); burst(v3.x + (Math.random() - .5) * .25, v3.y - Math.random() * .16 * (p.carry - G.need), v3.z + (Math.random() - .5) * .15, '#fff3c0', 1, .3, .12); } }
  for (const it of G.items) if (!V.items.has(it)) V.addItem(it);
  // 주인
  G.guards.forEach((g, i) => { const { m, b } = V.owners[i], u = m.userData; const hold = p.held > 0 && V.holdI === i ? 1 : 0; b.userData.floor.visible = mode !== 'title'; /* 첫 화면에서는 규칙을 알려 줄 일이 없어 각진 부채꼴을 끔 */ m.position.set(g.x, 0, g.z); if (hold && V.hold) { const e = V.held * V.held * (3 - 2 * V.held); m.position.set(g.x + (V.hold.x - g.x) * e, Math.sin(e * Math.PI) * .16, g.z + (V.hold.z - g.z) * e); } else if (V.holdBack && V.holdBack.i === i) { const B = V.holdBack; B.t -= dt * 3; if (B.t <= 0) V.holdBack = null; else { const e = B.t * B.t * (3 - 2 * B.t); m.position.set(g.x + B.x * e, 0, g.z + B.z * e); } } if (hold) m.rotation.y += Math.atan2(Math.sin(-m.rotation.y), Math.cos(-m.rotation.y)) * Math.min(1, dt * 7); else m.rotation.y = g.dir + g.look; const look = g.mode === 'look' && g.shine; if (u.rig) { const rel = g.L.dir - m.rotation.y; poseOwnerRig(m, dt, g.walking, g.mode === 'look' ? g.sp * (g.saw ? CFG.chase : 1.25) : g.sp, Math.atan2(Math.sin(rel), Math.cos(rel)), look && !hold ? 1 : 0, hold); if (hold && V.doll.userData.wrist && u.hold > .01) reachOwner(m, V.doll.userData.wrist.getWorldPosition(v3), u.hold); aimBeam(b, g.L, dt, u.lens); b.userData.sp.intensity = b.userData.i0 * (hold ? .03 : mode === 'title' ? .7 : 1); /* 들킨 장면에서 제 다리를 하얗게 태우지 않게 */ footShade(V.owners[i]); if (u.noSh !== (mode === 'title')) { u.noSh = mode === 'title'; m.traverse(o => { if (o.isMesh && o !== u.lens) o.castShadow = !u.noSh; }); } /* 첫 화면: 진열장 그늘 밖으로 머리 그림자만 둥둥 떨어져 보이던 것을 끔 */ b.userData.cone.material.uniforms.a.value = hold ? .05 : look ? .34 : .2; return; } const ph = G.t * 7 * (g.walking ? 1 : 0); u.legs[0].rotation.x = Math.sin(ph) * .5; u.legs[1].rotation.x = -Math.sin(ph) * .5; u.arms[0].rotation.x = -Math.sin(ph) * .4; u.arms[1].rotation.x = -1.35; u.torso.position.y = .75 + Math.abs(Math.sin(ph)) * .03; u.head.rotation.y = g.mode === 'search' ? Math.sin(G.t * 5) * .4 : 0; aimBeam(b, g.L, dt); b.userData.cone.material.uniforms.a.value = look ? .34 : .2; });
  V.cams.forEach((c, i) => { const g = G.cams[i]; c.m.userData.h.rotation.y = g.L.dir; aimBeam(c.b, g.L); });
  if (V.robo) { const R = G.robo; V.robo.m.position.set(R.x, Math.abs(Math.sin(G.t * 10)) * .03, R.z); V.robo.m.rotation.y = R.dir; V.robo.m.userData.key.rotation.z = G.t * 4; V.robo.m.userData.mixer?.update(dt); V.robo.m.visible = R.on; aimBeam(V.robo.b, R.L); }
  // 빛 두 개가 곰 위에서 겹치면 곰이 하얗게 날아가므로, 곰을 비추는 빛들의 세기 합을 한 개의 1.3배까지만(비평 3라운드 8번)
  { const bs = V.owners.map(o => o.b).concat(V.cams.map(c => c.b), V.robo ? [V.robo.b] : []); let n = 0; for (const b of bs) { const u = b.userData; u.hit = b.visible && lit(G, u.Lc || u.L, p.x, p.z); if (u.hit) n++; } const edge = !n && (V.exit || bs.some(b => { const L = b.userData.Lc || b.userData.L; return b.visible && L && lit(G, { ...L, range: L.range + 2.5, half: L.half + .22 }, p.x, p.z); })); /* 규칙의 빛 바로 밖(빛 끝자락)과 문 앞 불빛에서도 */ SOFT.value = n || edge ? 1 : SOFT.value * (1 - Math.min(1, dt * 8)); for (const b of bs) { const u = b.userData, Lq = u.Lc || u.L, dq = u.hit ? Math.hypot(p.x - Lq.x, p.z - Lq.z) : 9, kd = u.hit ? Math.max(.35, Math.min(1, dq / 5)) : 1, k = (u.hit && n > 1 ? 1.05 / n : 1) * kd * (V.exit ? .08 : 1) /* 나가는 장면에서는 손전등이 잦아듦(문 앞 인형이 하얗게 바래지 않게) */, a = Math.min(1, dt * 10); /* 5 m 안에서 곰을 비추면 가까울수록 빛을 줄임(가까운 빛에 곰이 하얗게 탔음). 인형 색 자체는 models.js softLit 이 지킴 */ u.sp.intensity += (u.i0 * k - u.sp.intensity) * a; u.floor.material.opacity += (.15 * Math.min(1, k * 1.25) - u.floor.material.opacity) * a; } }
  V.blocks.forEach(b => { const u = b.userData; if (u.train) u.train.children.forEach(car => { const a = G.t * .8 - car.userData.i * .45; car.position.set(Math.cos(a) * u.tr * u.sx, 0, Math.sin(a) * u.tr); car.rotation.y = -a; }); });
  if (V.door) { const u = V.door.userData, k = V.doorK += ((G.open ? 1 : 0) - V.doorK) * Math.min(1, dt * 6); u.hinge.rotation.y = -.08 - 1.12 * k - (V.exit ? 1.05 * Math.min(1, V.exit.t / .3) : 0); /* 나갈 때는 문짝이 활짝 젖혀져 인형을 가리지 않음 */ u.glow.material.opacity = (.4 + Math.sin((G.t + V.wt) * 3) * .15) * (.15 + .85 * k); u.glow.material.emissiveIntensity = 1.8 * (.08 + .92 * k); u.fl.material.opacity = .5 * k; u.ex.material.opacity = k * (V.exit ? 1 - .85 * Math.min(1, V.exit.t / .35) : 1); /* 문 앞 번지는 빛이 나가는 인형 위에 겹쳐 하얗게 바래던 것 */ u.mk.visible = k > .5; u.mk2.visible = k <= .5;
    const th = [G.need, G.star2, G.total]; u.stars.forEach((s, i) => { const sd = s.userData, dead = leftNow() < th[i], on = !dead && p.carry >= th[i] ? 1 : 0; if (on && !sd.on) sd.pop = 1; sd.on = on; sd.k += (on - sd.k) * Math.min(1, dt * 9); sd.dk += ((dead ? 1 : 0) - sd.dk) * Math.min(1, dt * 6); sd.pop = Math.max(0, sd.pop - dt * 2.2);
      s.material.color.copy(SLOT_C).lerp(SLOT_ON, sd.k).lerp(SLOT_DEAD, sd.dk); s.material.emissiveIntensity = 1.25 * sd.k; s.scale.setScalar(1 + Math.sin(sd.pop * Math.PI) * .55); s.rotation.z = sd.dk * .5; s.position.y = sd.y0 - sd.dk * .06; sd.gl.material.opacity = sd.k * (.62 + .18 * Math.sin(G.t * 4 + i * 2)); }); } // 문 위 별 3칸: 들고 있는 사탕 수만큼 켜지고, 주인이 먹어서 못 받게 된 칸은 꺼져서 기운다
  if (V.boxM) V.boxM.userData.glow.material.opacity = .5 + Math.sin(G.t * 4) * .2 + (p.carry ? .2 : 0);
  V.ducks.forEach((d, i) => { const s = G.sq[i], k = Math.max(0, 1 - (G.t - s.hit) * 3); d.scale.set(1 + k * .3, 1 - k * .35, 1 + k * .3); });
  // 분필 자국
  const mk = G.mark; if (mk) { V.markM.position.set(mk.x, .025, mk.z); const left = 1 - (G.t - mk.t) / CFG.markLife; V.markM.material.opacity = .25 + .55 * left; V.markM.material.color.set(Math.hypot(p.x - mk.x, p.z - mk.z) > CFG.markR ? '#ffd0c0' : '#ffffff'); } else V.markM.material.opacity = Math.max(0, V.markM.material.opacity - dt * 2);
  stepParts(dt);
  // 말풍선 자리
  bubs.forEach((b, i) => { if (!b || b.t <= 0) { if (b) b.el.style.display = 'none'; return; } b.t -= dt; const g = G.guards[i]; if (!g) { b.el.style.display = 'none'; return; } const mp = V.owners[i] ? V.owners[i].m.position : g, s = scr(mp.x, i % 3 === 1 ? 2.2 : 2.55, mp.z); const lim = portrait ? 156 : 112, side = !portrait && H < 520 && s.y < lim, hw = Math.max(46, b.hw || 0), free = d => { const x = s.x + d * (hw + 46); return x > hw + 4 && x < W - hw - 4 && !hudR().some(r => x + hw > r[0] - 4 && x - hw < r[2] + 4 && lim > r[1] && lim - 50 < r[3] + 2); }, pd = b.sd || (s.x > hw * 2 + 110 ? -1 : 1), sd = side ? (free(pd) ? pd : free(-pd) ? -pd : pd) : 0, bx = side ? s.x + sd * (hw + 46) : s.x; /* 낮은 가로 화면에서 머리가 화면 위로 나가면 말풍선이 얼굴을 덮어서 머리 바로 옆(위쪽 칸이 없는 쪽)으로 빼고 꼬리도 주인 쪽으로 */ if (b.side !== side || b.sd !== sd) { b.side = side; b.sd = sd; b.el.classList.toggle('side', side); b.el.classList.toggle('rt', sd > 0); } let lx = Math.max(hw, Math.min(W - hw, bx)), ty = Math.max(lim, s.y), off = false; { const te = $('tip'); if (te.classList.contains('on')) { const r = te.getBoundingClientRect(); if (lx + hw > r.left && lx - hw < r.right && ty > r.top - 4 && ty - 48 < r.bottom + 4) { /* 안내 글을 덮지 않게 그 위로(낮은 가로 화면은 위쪽 가운데가 비어 있음) */ ty = r.top - 8; off = true; if (ty < 104) { const h = hudR(), l = h[0] ? h[0][2] : 0, rr = Math.min(...h.slice(1).map(q => q[0]), W); lx = Math.max(l + hw + 6, Math.min(rr - hw - 6, lx)); } } } } for (const r of hudR()) if (lx + hw > r[0] - 4 && lx - hw < r[2] + 4 && ty > r[1] && ty - 50 < r[3] + 2) { /* 위쪽 칸·의심 막대를 덮지 않게 옆이나 아래로 */ const sx = r[0] > W / 3 ? r[0] - hw - 8 : r[2] + hw + 8; if (Math.abs(sx - lx) < 110 && sx > hw && sx < W - hw) lx = sx; else ty = r[3] + 56; off = true; } { const te = $('tip'); if (off && te.classList.contains('on')) { const r = te.getBoundingClientRect(); if (lx + hw > r.left && lx - hw < r.right && ty > r.top - 2 && ty - 50 < r.bottom + 2) ty = r.bottom + 58; } } /* 위쪽 칸에 밀려 다시 안내 글을 덮으면 글 밑으로 */ if (b.off !== off) { b.off = off; b.el.classList.toggle('off2', off); } b.el.style.opacity = V.peek ? 0 : 1; b.el.style.left = lx + 'px'; b.el.style.top = ty + 'px'; });
  V.frz = (V.frz || 0) + ((p.litBy && p.held <= 0 ? 1 : 0) - (V.frz || 0)) * Math.min(1, dt * 3);
  V.shake *= Math.pow(.02, dt); camTo(false, dt); document.body.classList.toggle('peek', !!V.peek); arrows(dt); peepAt(dt);
}
// 진열대 뒤에 가려도 인형이 보이게: 인형 둘레 화면 원을 재질에 알려 줌(models.js peep)
const hidR = new THREE.Ray(), hidB = new THREE.Box3(), hidV = new THREE.Vector3();
// 발·머리·양옆 네 곳 가운데 셋 이상이 가렸을 때만 '가렸다'로 봄: 가구 옆에 서서 몸이 다 보이는데도 흰 원이 떴음(조금 가린 데는 흰 윤곽선이 보여 줌)
function hidden(d) { let n = 0; for (const [ox, y] of [[0, .3], [0, 1], [.2, .6], [-.2, .6]]) { hidV.set(d.x + ox, y, d.z); hidR.origin.copy(hidV); hidR.direction.copy(cam.position).sub(hidV).normalize(); for (const b of G.blocks) { if (b.h < .5) continue; hidB.min.set(b.x - b.w / 2, 0, b.z - b.d / 2); hidB.max.set(b.x + b.w / 2, b.h + (b.k === 'stage' ? 0 : .08), b.z + b.d / 2); if (hidR.intersectsBox(hidB)) { n++; break; } } } return n > 2; }
let peepRing = null;
function peepAt(dt) {
  if (peepRing) peepRing.visible = false;
  const d = V.doll.position; const hp = G.p.held > 0 && V.heldPos; if (mode !== 'play' || V.intro || V.peek || (G.p.held > 0 && !hp)) { PEEP.value.z = 0; return; }
  cam.updateMatrixWorld(); v3.set(hp ? hp.x : d.x, hp ? .75 : .65, hp ? hp.z : d.z).applyMatrix4(cam.matrixWorldInverse); const depth = -v3.z; v3.applyMatrix4(cam.projectionMatrix);
  const bw = renderer.domElement.width, bh = renderer.domElement.height; { const k = V.peepK = (V.peepK || 0) + ((hp || hidden(d) ? 1 : 0) - (V.peepK || 0)) * (1 - Math.pow(.78, dt * 60)); if (k < .02) { PEEP.value.z = 0; if (!hp && !V.exit) ghostOn(true); return; } if (!hp && !V.exit) ghostOn(k < .25); /* 구멍으로 진짜 몸이 보일 때는 흰 윤곽을 끔(둘이 겹치면 깨진 그림 같았음) */ } /* 정말 가렸을 때만 구멍을 냄(옆에 서 있기만 해도 가구가 뚫려 깨진 그림처럼 보였음) */ { const r = (hp ? 2.5 : 1.12) * V.peepK; PEEP.value.set((v3.x * .5 + .5) * bw, (v3.y * .5 + .5) * bh, r * bh / (2 * Math.tan(cam.fov * Math.PI / 360) * depth), depth + (hp ? 0 : 1.1)); /* 숨어 있을 때는 가린 가구를 뒷면까지 통째로 비움(잘린 속이 안 보이게) */ if (!hp) { if (!peepRing) { peepRing = new THREE.Mesh(new THREE.RingGeometry(.965, 1.005, 72), new THREE.MeshBasicMaterial({ color: '#ece4d2', depthTest: false, depthWrite: false, transparent: true, fog: false })); peepRing.renderOrder = 40; scene.add(peepRing); } peepRing.visible = true; peepRing.position.set(d.x, .65, d.z); peepRing.quaternion.copy(cam.quaternion); peepRing.scale.setScalar(r); } } /* 테두리는 가구가 있든 없든 한 바퀴 */
}
// ---------- HUD ----------
const leftNow = () => G.left + (V && V.eatPend || 0); // 화면에 보이는 '남은 사탕 수': 규칙은 들킨 순간 금빛 사탕을 지우지만, 화면은 주인이 하나씩 삼킬 때마다 줄어듦
function hudUpdate() {
  const p = G.p, s = Math.max(G.sus, G.eff); $('cn').textContent = G.daily ? p.carry : p.carry + '/' + leftNow(); $('sus').firstElementChild.style.width = Math.min(100, s * 100) + '%'; $('sus').classList.toggle('nil', s < .02);
  $('joy').classList.toggle('hid', p.held > 0); { let fi = faceI, bd = 1e9; if (p.held > 0) fi = Math.max(0, V.holdI || 0); else G.guards.forEach((g, i) => { const q = Math.hypot(g.x - p.x, g.z - p.z) - (p.litBy >> i & 1 ? 50 : 0) - (i % 3 === faceI ? 1.5 : 0); if (q < bd) { bd = q; fi = i; } }); faceTo(fi); } $('susw').classList.toggle('hot', s > .6); $('vig').classList.toggle('hot', s > .6); { const fb = $('face').lastElementChild, t = s > .6 ? '!' : s > .25 ? '?' : ''; if (fb && fb.textContent !== t) fb.textContent = t; }
  if (G.door) { const lf = leftNow(), key = p.carry + ':' + lf; if (V.pipKey !== key) { V.pipKey = key; const pp = $('pips').children; if ($('pips').classList.contains('cp')) { const th = [G.need, G.star2, G.total], nx = th.findIndex(t => p.carry < t && lf >= t); for (let i = 0; i < 3; i++) { const c = pp[i].classList, f = p.carry >= th[i]; c.toggle('on', f && !i); c.toggle('gold', f && i > 0); c.toggle('gone', lf < th[i]); } pp[3].textContent = nx < 0 ? '' : (nx ? nx > 1 ? '별 셋까지 ' : '별 둘까지 ' : '문까지 ') + (th[nx] - p.carry); } else for (let i = 0; i < pp.length; i++) { const c = pp[i].classList, f = i < p.carry; c.toggle('on', f && i < G.need); c.toggle('gold', f && i >= G.need); c.toggle('gone', i >= lf); } } } // 사탕 칸: 분홍 = 문 여는 사탕, 금빛 = 욕심 사탕, 별 칸까지 채우면 그 별
  [...$('lives').children].forEach((e, i) => e.classList.toggle('lost', i >= G.lives));
  clockUp(); if (G.daily) { $('time').textContent = Math.max(0, Math.ceil(G.T - G.t)); const db = V.db, up = db > 0 && G.score > db; $('lvt').textContent = G.score.toLocaleString() + (db && !up ? ' / ' + db.toLocaleString() : '') + '점'; if (up && !V.dbUp) { V.dbUp = 1; $('lvt').classList.add('topd'); Snd.record(); } } /* 오늘 내 최고를 달리는 중에도 보여 주고, 넘는 순간 한 번 알림 */
}

// ---------- 일어난 일 → 연출·소리 ----------
const TIPS = {
  move: [[0, PHONE ? '화면을 <b>누르고 밀면</b> 걸어요. 사탕을 집어 봐요' : '<b>방향키</b>로 걸어요. 사탕을 집어 봐요']],
  loop: [[0, '주인이 탁자를 <b>빙 돌아요</b>'], [6, '빛이 닿으면 바로 <b>손 떼고 얼음!</b>']],
  stack: [[0, '사탕을 <b>많이 이면</b> 느려지고 오래 흔들려요'], [7, '흔들리는 동안은 얼음이 아니에요. <b>미리</b> 멈춰요']],
  robo: [[0, '태엽 로봇 눈빛도 <b>얼음!</b>']], back: [[0, '주인 머리 위에 <b>…!</b> 가 뜨면 곧 뒤돌아봐요']], cam: [[0, '<b>감시 카메라</b>는 이리저리 고개를 돌려요']],
};
let tipList = [], tipI = 0, tipHold = 0;
function tipFor(html, sec = 4.5) { if (V?.goal3) return; /* 다 아는 판을 다시 달릴 때는 배우는 글을 안 띄움 */ tip(html); tipHold = sec; }
// 1판: 처음 사탕을 집어 주인이 돌아볼 때 화면이 느려지며 "손을 떼요!"를 익힌다(두 번 해내면 다시 안 나옴)
const tutN = () => +LS.get('tut', 0) || 0;
function tutHear() { if (G.n !== 1 || V.goal3 || tutN() >= 2 || V.slowT > 0 || G.p.held > 0) return; V.slowT = 3.2; V.tut = 1; say('손을 떼요!', 'ice', 3); tipFor(PHONE ? '주인이 돌아봐요! <b>화면에서 손을 떼요</b>' : '주인이 돌아봐요! <b>방향키에서 손을 떼요</b>', 4); }
function tutOk() { if (!V.tut) return; V.tut = 0; LS.set('tut', tutN() + 1); tipFor('잘했어요! 빛이 지나가면 <b>다시 걸어요</b>', 4); }
// 금빛 사탕을 이고 들켰을 때 '들켰다!' 글 아래에 뜨는 큰 별 3칸: 들키기 직전에 켜져 있던 대로 뜨고, 주인이 하나 삼킬 때마다 못 받게 된 칸이 깨짐(왼쪽 위 작은 ✕만으로는 안 읽혀서.)
function st3Html(e) { V.st3 = null; if (!e.eat || !G.door) return ''; const th = [G.need, G.star2, G.total], left = G.left + e.eat; V.st3 = { th, left }; return '<span class="st3">' + th.map(t => `<s class="${left < t ? 'dead' : e.n >= t ? 'on' : ''}"></s>`).join('') + '</span>'; }
function st3Bite() { V.eatPend = Math.max(0, (V.eatPend || 0) - 1); const o = V.st3; if (!o) return; o.left--; const el = $('msg').querySelector('.st3'); if (el) o.th.forEach((t, i) => { if (o.left < t && !el.children[i].classList.contains('dead')) el.children[i].className = 'dead'; }); }
const CAUGHT_LINES = [['요 녀석, 움직였지?', '제자리에 있어야지!', '어디서 꼼지락거려?'], ['아이고, 또 너구나!', '인형이 걸어 다녀?', '잡았다, 요 꼬맹이!'], ['방금 다리 움직였다.', '나 아직 안 잔다.', '셋 셀 때까지 가만히.']] /* 주인마다 말투가 다름 */, EAT_LINES = ['금빛 사탕은 내가 먹지, 냠!', '욕심쟁이구나? 냠냠', '이건 내 간식이다, 냠!', '아이고 달다'];
// dt = 실제로 지난 시간, gdt = 게임 안에서 지난 시간(느린 화면이면 더 짧음). 화면 주사율이 달라도 안내 글과 발소리 간격이 같게
function events(dt = DT, gdt = dt) {
  const p = G.p;
  for (const e of G.ev) {
    switch (e.k) {
      case 'candy': V.pickAt = G.t; { const d = splitUp(e.n); Snd.candy(e.n, d); if (d < 0) { V.fastT = G.t + .6; ring(p.x, p.z, '#4dff86', 3.4); } /* 늦음은 소리와 글만: 주황 고리는 '의심받는 중' 색이라 헷갈림 */ } burst(e.x, .5, e.z, '#ffe08a', 10, 2, .3); plus('+1', e.x, 1, e.z);
        if (G.door && e.n > G.need) { burst(e.x, .7, e.z, GOLD, 8, 2.2, .3); if (e.n === G.star2 || e.n === G.total) { const k = e.n === G.total ? 2 : 1; Snd.star(k); plus('★'.repeat(k + 1), p.x, 2.2, p.z, GOLD); } if (e.n === G.need + 1 && G.n <= 3 && !V.toldGold) { V.toldGold = 1; tipFor('<b>금빛 사탕</b>은 들키면 주인이 먹어요', 5); } else if (e.n === G.need + 1 && G.n > 3 && (+LS.get('gpre', 0) || 0) < 2) { LS.set('gpre', (+LS.get('gpre', 0) || 0) + 1); tipFor('금빛 사탕을 이면 빛이 오기 <b>전에</b> 멈춰요', 5); } }
        if (e.n === 4 && !G.daily && G.n > 3 && e.n !== G.need) { const k = +LS.get('hvy', 0) || 0; if (k < 2) { LS.set('hvy', k + 1); tipFor('많이 이면 <b>느리고 더 흔들려요</b>', 4); } } if (e.n === 4 && G.daily) tip('<b>상자</b>에 한 번에 많이 넣을수록 점수가 커져요'); break;
      case 'freeze': Snd.freeze(); break;
      case 'perfect': tutOk(); V.flash = 1; ring(p.x, p.z, '#bfe8ff', 2.2); Snd.perfect(e.combo); say('얼음!' + (e.combo > 1 ? `<small>${e.combo}연속${e.add ? ' +' + e.add : ''}</small>` : e.add ? `<small>+${e.add}</small>` : ''), 'ice', .9); burst(p.x, 1, p.z, '#bfe8ff', 18, 2.6, .35); break;
      case 'safe': tutOk(); V.flash = .6; Snd.safe(); break;
      case 'spotted': V.shake = .12; break;
      case 'hear': Snd.rustle(); plus('바스락', e.x, .8, e.z, '#ffe9a8'); ring(e.x, e.z); ownerSay(e.i, '?', 'q', .9); tutHear(); if (G.n === 2 && !V.told) { V.told = 1; tipFor('사탕을 집으면 <b>바스락!</b> 주인이 돌아봐요', 4); } break;
      case 'track': ownerSay(e.i, '!', 'x', .9); break;
      case 'hmm': ownerSay(e.i, '흠…', 'say', 1); break;
      case 'open': Snd.open(); Snd.star(0); if (G.items.length && !V.goal3) { V.peek = { t: 0, dur: peekSeen.has(G.n) ? .9 : 1.5 }; peekSeen.add(G.n); } say('문 열렸다!', V.peek ? 'yel up' : 'yel', 1); if (G.n <= 3) tipFor('지금 나가도 통과! <b>금빛 사탕</b>을 더 집으면 별이 늘어요', 5.5); break;
      case 'phew': Snd.phew(); plus('휴!', p.x, 1.7, p.z, '#bfe8ff'); break;
      case 'seen': plus('앗!', p.x, 1.7, p.z, '#ffb0a0'); V.shake = .18; break;
      case 'markMove': plus('자국 옮김', p.x, 1.4, p.z, '#ffffff'); break;
      case 'missing': Snd.huh(); { const i = G.guards.findIndex(g => g.mode === 'search'); ownerSay(Math.max(0, i), '어? 어디 갔지?', 'say q', 2.2); } burst(e.x, .3, e.z, '#ff9a7a', 14, 1.6, .4); V.shake = .2; break;
      case 'alert': Snd.huh(); ownerSay(G.guards.reduce((a, g, i) => Math.hypot(g.x - e.x, g.z - e.z) < Math.hypot(G.guards[a].x - e.x, G.guards[a].z - e.z) ? i : a, 0), '무슨 소리지?', 'say q', 1.8); break;
      case 'squeak': Snd.squeak(); break;
      case 'warn': Snd.warn(); ownerSay(e.i, '...!', 'x', 1.2); break;
      case 'turn': break;
      case 'caught': { const lose = Math.max(1, Math.round(V.Tw - G.T)); V.Tw = G.T; V.byPick = G.t - (V.pickAt ?? -9) < 4; Snd.caught(); V.shake = .35; V.slowT = 0; V.tut = 0; V.dropT = 0; V.toy = 0; p.caughtX = e.x; p.caughtZ = e.z; V.eatN = V.eatPend = e.eat || 0; if (e.eat && !G.daily) { V.goldTip = 1; V.noRec = 1; } say(G.daily ? '들켰다!<small>' + lose + '초 깎임' + (e.n ? `, 사탕 ${e.n}개 놓침` : '') + '</small>' : G.lives > 0 ? '들켰다!<small>' + (e.eat ? `금빛 사탕 ${e.eat}개를 주인이 먹었어요` : e.n ? `사탕 ${e.n}개를 떨어뜨렸어요` : '처음 자리로 돌아가요') + '</small>' + st3Html(e) : '들켰다!' + st3Html(e), 'red', e.eat ? 2.2 : 1.6); if (G.daily) { const t = $('time'); t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); } { const i = G.guards.length ? G.guards.reduce((a, g, k) => Math.hypot(g.x - e.x, g.z - e.z) < Math.hypot(G.guards[a].x - e.x, G.guards[a].z - e.z) ? k : a, 0) : -1; V.holdI = i; if (i >= 0) { const L = e.eat ? EAT_LINES : CAUGHT_LINES[i % 3]; ownerSay(i, L[(G.stats.caught + G.n) % L.length], 'say', 2.1); } } tip(''); tipHold = 0; break; }
      case 'back': if (V.goldTip) { V.goldTip = 0; const k = +LS.get('gtip', 0) || 0; if (G.lives > 0 && k < 2) { LS.set('gtip', k + 1); tipFor('금빛 사탕을 이면 빛이 오기 <b>전에</b> 멈춰요', 6); } } break; /* 금빛을 이고 처음 들킨 두 번: 덜 봐준다는 것을 한 줄로 */
      case 'deliver': Snd.deliver(e.n); say(`+${e.add}<small>사탕 ${e.n}개 한 번에!</small>`, 'yel', 1.1); burst(V.boxM.position.x, .8, V.boxM.position.z, '#ffe28a', 16 + e.n * 3, 3, .4); break;
      case 'robo': tip('<b>태엽 로봇</b>이 나왔어요! 눈빛도 조심'); break;
      case 'fast': say('주인이 바빠졌어요!', 'yel', 1.2); break;
      case 'door': Snd.win(); ghostOn(false); document.body.classList.add('leave'); /* 열린 문짝에 가린 몸이 회색 윤곽으로 그려지지 않게 */ V.exit = { t: 0, fx: p.x, fz: p.z, x: G.door.x, z: V.door ? V.door.position.z + .35 : G.door.z }; tip(''); say('나왔다!', 'yel', 1.2); burst(G.door.x, 1.7, V.exit.z - .25, '#ffe28a', 22, 3.6, .3); burst(G.door.x, 1.7, V.exit.z - .25, '#ffffff', 8, 2.6, .22); /* 인형 뒤에서 퍼짐(앞에서 겹치면 몸이 하얗게 바랬음) */ break;
      case 'end': bank(); clearTimeout(resT); V.exitRes = G.why === 'door'; resT = setTimeout(showResult, G.why === 'caught' ? 1700 : G.why === 'door' ? 5000 : 500); break; /* 문으로 나갈 때는 뛰어 나가는 장면이 끝난 뒤에 결과 창(느린 기기에서 시계로만 재면 장면보다 창이 먼저 떴음). 5초는 화면이 멈춰 있을 때를 위한 안전줄 */
    }
  }
  G.ev.length = 0;
  // 단계별 안내
  if (tipList.length && tipI < tipList.length && G.t >= tipList[tipI][0]) { tip(tipList[tipI][1]); tipI++; tipHold = 4.5; }
  if (tipHold > 0) { tipHold -= dt; if (tipHold <= 0) tip(''); }
  // 빛이 가까우면 경고
  const lights = G.guards.map(g => g.L).concat(G.cams.map(c => c.L), G.robo && G.robo.on ? [G.robo.L] : []);
  const near = p.held <= 0 && !p.litBy && lights.some(L => lit(G, { ...L, range: L.range + 1.3, half: L.half + .3 }, p.x, p.z));
  if (near && !p.still && G.n <= 2 && tipHold <= 0) tip('빛이 와요! <b>손 떼기!</b>');
  else if (!near && tipKey.startsWith('빛이 와요') ) tip('');
  Snd.light(!!p.litBy, Math.min(1, Math.max(G.sus, G.eff)));
  // 발소리
  if (p.v > .5 && p.step - V.lastPat > .5) { V.lastPat = p.step; Snd.pat(p.run); }
  G.guards.forEach((g, i) => { if (g.walking) { g._st = (g._st || 0) + gdt * g.sp; if (g._st > .9) { g._st = 0; if (Math.hypot(g.x - p.x, g.z - p.z) < 9) Snd.slipper(); } } });
}

// ---------- 흐름 ----------
const peekSeen = new Set(); let acc = 0, tacc = 0, last = 0, introSeen = -1; const STILL = { x: 0, z: 0 };
// 판 시작 장면: 나가는 문 → 가게 주인 → 내 인형 순서로 훑어 준다(누르면 바로 넘어감)
function introTarget() { const I = V.intro, k = I.t / I.dur, d = G.door, o = G.guards[0], p = G.p; return k < .3 ? [d.x, d.z + 1.2] : k < .62 && o ? [o.x, o.z + 1.2] : [p.x, p.z]; }
function start(n) { bubs.forEach(b => { b.t = 0; b.el.style.display = 'none'; });
  hrN = 0; dropInput(); syncStars(); /* 결과 창에서 프로필을 바꿨어도 지금 사람의 기록으로 */
  $('pause').classList.add('off'); splT = 0; $('clks').className = 'gone'; $('clks').textContent = ''; /* 앞 판의 빠름·늦음이 새 판에 안 남게 */ clearTimeout(resT); lvN = n; build(n); G.day = kstDay(); if (n) G.rec = []; V.go = !n; V.wt = 0; V.goal3 = n && STARS[n] === 3; V.rec = V.goal3 ? recOf(n) : null; V.aim = V.goal3 ? aimOf(n, V.rec && V.rec[0]) : 0; $('clkg').textContent = V.aim ? '/ ' + t1(V.aim) : ''; if (n) LS.set('last', n); mode = 'play'; paused = FROZEN = false; Snd.init(); Snd.music(true);
  $('title').classList.add('off'); $('res').classList.add('off'); hud.classList.remove('off');
  $('lvn').innerHTML = n ? `<span class="pl">${THEMES[G.lv.th].name} </span>${n}판` : '오늘의 가게'; $('lvt').textContent = n ? G.lv.name : '0점'; $('lvt').classList.remove('topd'); $('tl').classList.toggle('day', !n); V.db = n ? 0 : dayBest() || 0; $('time').classList.toggle('off', !G.daily); clockUp();
  tipList = V.goal3 ? [] : G.lv.hint ? (TIPS[G.lv.hint] || []) : G.daily ? [[0, '사탕을 모아 <b>상자</b>에 넣어요. 90초예요'], [6, '사탕을 집으면 주인이 돌아봐요. <b>손 떼고 얼음!</b>'], [14, '들키면 <b>8초</b>가 줄어요']] : []; tipI = 0; tipHold = 0; tip(''); document.body.classList.toggle('timed', !!V.goal3); $('tip').classList.toggle('lo', !!G.daily); /* 오늘의 가게는 글이 '여기에 담아요' 바닥 표시를 덮지 않게 조금 아래로 */
  $('lives').classList.toggle('off', !!G.daily); { const pe = $('pips'); pe.classList.toggle('off', !G.door); if (G.door) { pe.style.setProperty('--pw', Math.max(4, Math.min(11, Math.floor(104 / G.total) - 2)) + 'px'); const cp = G.total > 10; pe.classList.toggle('cp', cp); V.pipKey = null; pe.innerHTML = cp ? '<b class="st"></b><b class="st"></b><b class="st"></b><em></em>' : Array.from({ length: G.total }, (_, i) => `<b${i === G.need - 1 || i === G.star2 - 1 || i === G.total - 1 ? ' class="st"' : ''}></b>`).join(''); } } /* 사탕이 11개를 넘으면 칸이 막대기처럼 가늘어져서 별 세 칸과 '문까지 3' 글로 바꿈 */
  V.intro = G.door && introSeen !== n && !V.goal3 ? { t: 0, dur: 2.7 } : null; introSeen = n; if (V.intro) camTo(true);
  say(V.goal3 ? goal3Html(n) : n ? n + '판<small>' + G.lv.name + '</small>' : '오늘의 가게<small>' + (dayBest() ? `오늘 내 최고 ${dayBest().toLocaleString()}점` : lastDay() ? `${lastDay().w} ${lastDay().v.toLocaleString()}점` : '90초') + '</small>', '', V.intro ? 2.3 : V.goal3 ? 1.3 : 1.2);
  acc = 0; G.ev.length = 0;
}
let resAt = 0; // 결과 창이 뜬 때: 달리기(Space)를 누르던 손에 바로 넘어가지 않게
let resT = 0; // 판이 끝난 뒤 결과 창을 띄우는 예약(그 사이에 다시 하기·처음으로를 누르면 지움)
// 판이 끝난 순간 바로 별·점수를 남김(결과 창이 뜨기 전에 멈추거나 나가도 사라지지 않게). 판마다 한 번만
function bank() {
  if (!G || !G.over || G.bk || !(G.daily || G.win)) return; syncStars(); const B = G.bk = { s0: starSum() };
  if (G.daily) {
    const D = G.day || kstDay(); B.day = D; B.late = D !== kstDay(); B.best = SV.d[D] || 0; B.nb = G.score > B.best;
    B.ch = dailyCh(D); B.was = chState(D); B.now = B.ch.map((c, i) => (B.was[i] || c.ok(G) ? 1 : 0)); B.gain = B.now.reduce((a, v, i) => a + (v && !B.was[i] ? 1 : 0), 0);
    if (B.nb || B.gain) saveUp(o => { Save.setDay(o, D, G.score); if (B.gain) Save.setHomework(o, D, B.now); });
    const sc = G.score; try { const PP = window.parent; if (!B.late && PP !== window && G.score > 0 && typeof PP.submitScore === 'function' && !DEBUG) B.sub = Promise.resolve(PP.submitScore(G.score, dayStr(D))).then(k => { if (k === 1) LS.set('rkok', dayStr(D) + '|' + sc); return k; }).catch(() => 0); } catch (e) { /* 다른 사이트 안 */ }
  } else {
    const n = G.n, old = recOf(n), a = G.stars === 3 ? [G.k, ...G.at.slice(1, G.total + 1)] : null; B.old = old; B.first = (STARS[n] || 0) < 3; B.nr = !!a && (!old || a[0] < old[0]);
    if (B.nr || G.stars > (STARS[n] || 0)) saveUp(o => { Save.setStar(o, n, G.stars); if (B.nr) Save.setRec(o, n, a); }); if (a) B.prev = (Rank.rv(n) || {}).up, B.up = B.nr && G.rec ? Rank.send(n, G.k, G.rec) : Rank.near(n, old[0]);
    if (a && old && !B.nr) MISS.k = MISS.n === n ? MISS.k + 1 : 1; else MISS.k = 0; MISS.n = n;
    try { const PP = window.parent; if (PP !== window && typeof PP.nrPlay === 'function' && !DEBUG) PP.nrPlay('dollshop', 0); } catch (e) { /* */ }
  }
}
const topFit = () => { const im = $('resd'); if (im.offsetHeight && im.offsetHeight < 70) im.classList.add('off'); }; // 자리가 모자라 조각만 보이면 뺌
function showResult() {
  if (mode !== 'play' || !G || !G.over) return; clearTimeout(resT); bank(); mode = 'res'; resAt = performance.now(); paused = false; $('pause').classList.add('off'); Snd.light(false, 0); Snd.music(false); joy = null; $('joy').style.display = 'none';
  const P = $('resp'), st = G.stats; let h = '';
  if (G.daily) {
    const { s0, best, nb, ch, was, now, gain, sub, late, day } = G.bk;
    h = `<h2>오늘의 가게</h2><div class="big">${G.score.toLocaleString()}점</div><div class="best">${nb ? (best ? `새 최고 점수! 아까보다 ${(G.score - best).toLocaleString()}점 더` : '오늘 내 최고 기록') : G.score === best ? '오늘 내 최고와 똑같아요' : `오늘 내 최고 ${best.toLocaleString()}점까지 ${(best - G.score).toLocaleString()}점`}${(y => (y ? `<br>${y.w} ${y.v.toLocaleString()}점${G.score > y.v ? `보다 ${(G.score - y.v).toLocaleString()}점 위` : ''}` : ''))(lastDay(day))}</div>
    <div class="r"><span>상자에 넣은 사탕</span><span>${st.delivered}개</span></div>${st.perfect ? `<div class="r"><span>코앞에서 얼음</span><span>${st.perfect}번</span></div>` : ''}${st.caught ? `<div class="r"><span>들킴</span><span>${st.caught}번, ${Math.max(1, Math.round(V.T0 - G.T))}초 깎임</span></div>` : ''}
    ${chHtml(ch, now, was)}${gain ? `<div class="say">숙제 ${gain}개 끝! <b>별 ${gain}개</b> 받았어요</div>` : ''}${newDolls(s0, starSum())}
    <ol class="rkl" id="rkr"><li class="mu">순위 불러오는 중</li></ol><div class="goal" id="rkg"></div>
    ${G.why === 'quit' ? `<div class="say">여기까지 점수를 남겼어요</div>` : ''}
    <button class="go" data-a="again">한 번 더<small>${(i => i >= 0 ? '남은 숙제: ' + ch[i].t : `내 최고 ${Math.max(best, G.score).toLocaleString()}점`)(now.findIndex(v => !v))}</small></button><div class="row2"><button data-a="menu">처음으로</button></div>`;
    { const my = Math.max(best, G.score), g0 = G; let k = 1; Promise.resolve(sub).then(v => { k = v; return rankLoad(true, day); }).then(list => { const el = $('rkr'); if (!el || G !== g0) return; const me = myNick(); const [od, os] = String(LS.get('rkok', '')).split('|'), sent = od === dayStr(day) && +os >= my || !!(me && list && list.some(x => x.nick === me && x.score >= my)); /* 서버가 받은 점수만 내 줄·내 등수로 */
        if (sub && sent && me && list && !list.some(x => x.nick === me && x.score >= my) && (list.length < 10 || my > list[list.length - 1].score)) list = list.filter(x => x.nick !== me).concat([{ nick: me, score: my }]).sort((a, b) => b.score - a.score).slice(0, 10); el.innerHTML = rankRows(list, 5); topFit(); $('rkg').innerHTML = late ? '밤 12시가 지나 순위에는 못 올렸어요.' + (nb ? ' 내 최고 기록에는 남겼어요.' : '') : sent ? goalLine(list, my) : sub && k === 0 ? '순위 서버가 바빠요. 점수는 이 기기에 두었다가 다시 올릴게요.' : sub && k === 2 ? '이 점수는 순위에 못 올렸어요. 내 최고 기록에는 남겼어요.' : ''; }); }
  } else if (G.win) {
    const s0 = G.bk.s0;
    const nl = G.n < LEVELS.length ? LEVELS[G.n] : null, T = timeWords(G), more = G.total - G.got, nr = G.stars === 3 && G.bk.nr && G.bk.old, hot = G.stars < 3 ? more === 1 : (T.near || nr || !G.bk.old && Object.keys(SV.b).length === 1) && MISS.k < 2; /* 한 끗 차이면 '바로 다시'에, 아니면 '다음 판'에 색. 두 번 이어 못 줄이면 다음 판으로. 태어나서 첫 기록이면 시간 겨루기가 있다는 것을 알게 '바로 다시'에 */
    h = `<h2>${nr ? '새 기록!' : G.n + '판 통과'}</h2><div class="stars">${[0, 1, 2].map(i => `<i class="${i < G.stars ? 'on' : ''}" style="animation-delay:${.35 + i * .18}s">★</i>`).join('')}</div>
    ${G.stars === 3 ? `<div class="sw${nr ? ' nr' : ''}">싹쓸이 <b id="swk">${sec(nr ? G.bk.old[0] : G.k)}초</b></div><div class="say">${T.html}</div>${Rank.on() ? '<div class="say rv" id="rv"></div>' : ''}` : `<div class="r"><span>챙긴 사탕</span><span>${G.got}/${G.total}</span></div>${G.eaten ? `<div class="r"><span>주인이 먹은 금빛 사탕</span><span>${G.eaten}개</span></div>` : ''}<div class="say"><b>${more}개</b>만 더 챙기면 <span class="nw">★★★</span>${T.keep}</div>`}${newDolls(s0, starSum(), nr)}
    <div class="two"><button class="${hot ? 'go' : ''}" data-a="again">바로 다시${G.stars === 3 ? `<small id="agt">${aimTxt(G.n, G.bk.nr ? G.k : G.bk.old[0])}</small>` : ''}</button>${nl ? `<button class="${hot ? '' : 'go'}" data-a="next">다음 판<small>${nl.name}</small></button>` : `<button class="${hot ? '' : 'go'}" data-a="daily">오늘의 가게</button>`}</div><div class="row2"><button data-a="menu">처음으로</button></div>`;
    [0, 1, 2].forEach(i => i < G.stars && setTimeout(() => Snd.star(i), 200 + i * 180)); setTimeout(rivalUp, 0, G); if (nr) rollDown(G);
  } else {
    Snd.lose();
    h = `<h2>들켰어요</h2><div class="say">주인이 인형을 진열대에 도로 꽂으러 가요.<br>${st.eaten ? '금빛 사탕을 이면 <b style="color:var(--red);font-weight:400">빛이 오기 전에</b> 멈춰야 해요.<br>문이 열리면 먼저 나가도 통과예요.' : V.byPick ? '사탕을 집으면 주인이 돌아봐요.<br><b style="color:var(--red);font-weight:400">집자마자 손을 떼</b> 보세요.' : '빛이 닿아도 가만히 있으면 몰라요.<br>빛이 오면 <b style="color:var(--red);font-weight:400">바로 손을 떼</b> 보세요.'}</div><button class="go" data-a="again">다시 하기</button><div class="row2"><button data-a="menu">처음으로</button></div>`;
  }
  $('res').classList.toggle('day', !!G.daily); P.innerHTML = h; { const im = $('resd'); im.classList.add('off'); if (SHOPA?.bear && (G.win || G.daily)) { im.src = G.daily ? $('dayimg').src : towerPhoto(Math.min(G.got, 16), G.need); im.classList.remove('off'); im.onload = topFit; } } $('res').classList.toggle('low', !G.daily && !G.win); $('res').classList.remove('off'); topFit(); hud.classList.add('off'); bubs.forEach(b => b && (b.el.style.display = 'none'));
  P.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { Snd.click(); const a = b.dataset.a; if (a === 'again') start(lvN); else if (a === 'next') start(lvN + 1); else if (a === 'daily') start(0); else menu(); });
}
// 새 기록: 큰 숫자가 옛 기록에서 새 기록까지 또르르 내려감
function rollDown(g) {
  const a = ten(g.bk.old[0]), b = ten(g.k), t0 = performance.now() + 750, T = Math.min(900, 300 + (a - b) * 25); let last = a;
  const f = () => { const el = $('swk'); if (!el || G !== g || mode !== 'res') return; const u = Math.max(0, Math.min(1, (performance.now() - t0) / T)), v = Math.round(a + (b - a) * (1 - (1 - u) * (1 - u))); if (v !== last) { last = v; el.textContent = t1(v) + '초'; Snd.tick(); } if (u < 1) requestAnimationFrame(f); else { el.textContent = t1(b) + '초'; el.classList.add('hit'); Snd.record(); } };
  requestAnimationFrame(f);
}
// ---------- 판마다 가장 빠른 시간 ----------
// 사탕을 하나도 안 남기고 나온 판만 기록. 걸음(1/60초) 수로 재고 0.1초 단위(올림)로 보여 줌. 목표 시간은 levels.js TARGET(자동 손으로 잰 값)
const MISS = { n: 0, k: 0 }, ten = k => Math.ceil(k / 6 - 1e-9), sec = k => (ten(k) / 10).toFixed(1), t1 = t => (t / 10).toFixed(1);
const recOf = n => SV.b[n] ? Save.dec(SV.b[n]) : null;
const goalOf = (n, k) => { for (const t of TARGET[n - 1] || []) if (!k || ten(k) > t * 10) return Math.round(t * 10); return 0; }; // 아직 못 넘은 다음 목표(0.1초 단위). 다 넘었으면 0
// 다음에 넘을 상대 하나: 바로 위 사람과 목표 시간 가운데 내 기록에 더 가까운 쪽(사람은 3초 안일 때). 목표를 다 넘었으면 그 사람
const rival = (n, k, r = Rank.rv(n)) => (r && r.up && r.up.k <= k && (!goalOf(n, k) || ten(k) > ten(r.up.k) && ten(k) - ten(r.up.k) <= Math.min(30, ten(k) - goalOf(n, k))) ? r.up : null);
const aimOf = (n, k) => { const u = k && rival(n, k); return u ? Math.min(ten(u.k), ten(k) - 1) /* 같은 시간이면 0.1초 앞 */ : goalOf(n, k) || (k ? ten(k) : 0); }; // 이번에 넘을 시간 하나(0.1초 단위): 시작 글·시계 옆·'바로 다시' 단추가 모두 이 숫자를 씀
const aimTxt = (n, k) => { const a = aimOf(n, k); return a ? (a === ten(k) && !rival(n, k) ? '내 기록 ' : '목표 ') + t1(a) + '초' : ''; };
function goal3Html(n) { const r = recOf(n), g = goalOf(n, r && r[0]), u = r && rival(n, r[0]); return (u ? `<span class="nk">${esc(u.nick)}</span> ${sec(u.k)}초` : g ? `목표 ${t1(g)}초` : `${n}판`) + (r ? `<small>내 기록 ${sec(r[0])}초</small>` : ''); }
function timeWords(g) { // 결과 창의 글과 '한 끗 차이'인지
  const B = g.bk, n = g.n, k = g.k, old = B.old, best = old && !B.nr ? old[0] : k, G0 = goalOf(n, best), gap = G0 ? ten(best) - G0 : 0, goal = '<span id="rvg">' + (G0 ? `${old && B.nr ? '다음 목표' : '목표'}까지 <b>${t1(gap)}초</b>` : '목표 시간을 다 넘었어요') + '</span>';
  if (g.stars < 3) return { keep: V.noRec && V.goal3 ? '<br>금빛 사탕을 먹혀서 기록은 안 남았어요' : V.goal3 ? '<br>다 챙겨야 기록이 남아요' : '' };
  if (!old) return { html: goal, near: G0 && gap <= 10 };
  if (B.nr) { const d = ten(old[0]) - ten(k); return { html: (d ? `내 기록 <b>${t1(d)}초</b> 줄였어요` : '내 기록을 아주 조금 줄였어요') + goal, near: G0 && gap <= 10 }; }
  const d = ten(k) - ten(old[0]); return { html: d > 30 && G0 ? `내 기록 ${sec(old[0])}초, 다음 목표 <b>${t1(G0)}초</b>` : d ? `내 기록에 <b>${t1(d)}초</b> 모자라요` : '내 기록과 거의 같아요', near: d <= 10 };
}
// 서버 답이 오면 결과 창에 바로 위 사람 한 줄(진짜 기록만). 3초 안이면 목표 대신 그 사람, 멀면 목표를 그대로 둠
function rivalUp(g) {
  const B = g.bk, p = B.up; if (!p) return; p.then(r => {
    const el = $('rv'); if (!r || !el || G !== g || mode !== 'res') return; const best = B.old && !B.nr ? B.old[0] : g.k, u = rival(g.n, best, r), t = $('rvg'), ag = $('agt'), pv = B.nr && B.prev && ten(B.prev.k) > ten(g.k) && !(B.old && ten(B.old[0]) < ten(B.prev.k)) && B.prev.nick !== myNick() ? B.prev : null; let h = ''; if (ag) ag.textContent = aimTxt(g.n, best);
    if (r.fail === 1) h = B.nr ? '순위는 잠시 뒤에 다시 불러올게요. 내 기록은 남겼어요' : ''; else if (r.fail) h = B.nr ? '이 기록은 순위에는 못 올렸어요. 내 기록에는 남겼어요' : '';
    else if (u) { const d = ten(best) - ten(u.k), nk = `<span class="nw">${esc(u.nick)}</span>`, w = u.k === best ? `${nk}, ${g.k > best ? '내 기록과 ' : ''}똑같이 ${sec(u.k)}초` : `바로 위 ${nk} ${sec(u.k)}초, ` + (d ? `<b>${t1(d)}초</b> 차이` : '아주 조금 차이'); if (t) t.innerHTML = w; else h = w; if (d <= 10 && MISS.k < 2) document.querySelectorAll('#resp .two button').forEach(b => b.classList.toggle('go', b.dataset.a === 'again')); if (r.need) h = '프로필을 만들면 이 기록을 순위에 올릴 수 있어요'; }
    else if (r.need) h = B.nr ? '프로필을 만들면 이 기록을 순위에 올릴 수 있어요' : ''; else if (r.others && r.rank === 1) h = B.old && !B.nr ? `이 판 1등은 내 ${sec(best)}초` : '지금 이 판에서 <b>가장 빨라요</b>'; else if (!r.others && !goalOf(g.n, best)) h = '아직 다른 사람 기록이 없어요';
    if (pv && !r.fail && !r.need) h = `<span class="nw">${esc(pv.nick)}</span> ${sec(pv.k)}초를 <b>앞질렀어요</b>` + (r.rank === 1 ? '<br>지금 이 판 1등이에요' : ''); /* 방금 넘은 사람(서버가 알려 준 진짜 기록) */
    el.innerHTML = h; topFit();
  });
}
// 시계 한 줄: ★★★를 받아 본 판에서만. 금빛 사탕을 먹힌 판은 기록이 안 되니 '처음부터'로 바뀜
let splT = 0;
function clockUp() {
  const c = $('clk'), on = mode === 'play' && !!V.goal3 && !G.daily; c.classList.toggle('off', !on); if (!on) return;
  c.classList.toggle('no', !!V.noRec); if (!V.noRec) { $('clkt').textContent = (Math.floor(G.k / 6) / 10).toFixed(1); let a = V.aim; const me = V.rec ? ten(V.rec[0]) : 0; if (a && G.k > a * 6 && me > a) a = me; /* 목표는 지났어도 내 기록은 아직 깰 수 있음 */ const lf = a * 6 - G.k, tk = Math.ceil(lf / 20); if (V.aimNow !== a) { V.aimNow = a; $('clkg').textContent = a ? '/ ' + t1(a) : ''; } c.classList.toggle('near', a > 0 && lf >= 0 && lf <= 60); c.classList.toggle('past', a > 0 && lf < 0); if (a && !G.over && tk !== V.tk) { if (tk >= 1 && tk <= 3 && G.p.carry > 0 && G.p.carry === leftNow() && !(G.p.held > 0)) Snd.near(); V.tk = tk; } /* 다 챙기고 문으로 뛰는 마지막 1초: 똑딱 세 번 */ } else if ($('clks').textContent) { $('clks').textContent = ''; splT = 0; }
  if (splT > 0 && G.p.held > 0) splT = 0; if (splT <= 0 || G.t > splT) $('clks').className = 'gone';
}
function splitUp(n) { // 사탕 n개째: 지난 최고 기록의 n개째와 견줌(길이 달라도 뜻이 통함). 돌려주는 값: 빠르면 -1, 늦으면 1(소리와 발밑 고리 색)
  if (!V.goal3 || V.noRec || !V.rec || !V.rec[n]) return 0; const d = Math.round((G.at[n] - V.rec[n]) / 6), e = $('clks'); hrN = 0; e.className = ''; void e.offsetWidth; e.textContent = d ? `${t1(Math.abs(d))}초 ${d < 0 ? '빠름' : '늦음'}` : '똑같음'; e.className = d > 0 ? 'late' : 'fast'; splT = G.t + 1.1; return Math.sign(d);
}
const moved = () => { const i = input(); if (i.x || i.z) { V.go = 1; if (V.goTip) tip(''); } return V.go; };
// ---------- 오늘의 순위: 사이트 서버에 실제로 올라온 기록만 보여 줌(지어낸 기록 없음) ----------
const dayStr = (d = kstDay()) => { return `${Math.floor(d / 10000)}-${String(Math.floor(d / 100) % 100).padStart(2, '0')}-${String(d % 100).padStart(2, '0')}`; };
let RK = { t: -1e9, list: null, day: 0 };
async function rankLoad(force, day = kstDay()) {
  if (!force && RK.day === day && performance.now() - RK.t < 30000) return RK.list;
  let list = null; try { const r = await fetch('/api/score?game=dollshop&day=' + dayStr(day) + (force ? '&f=' + Date.now() : '')); const j = r.ok ? await r.json() : null; if (Array.isArray(j)) list = j.filter(x => x && typeof x.nick === 'string' && x.score > 0); } catch (e) { /* 순위 서버에 못 닿음 */ }
  RK = { t: performance.now(), list, day }; return list;
}
const myNick = () => { try { const PP = window.parent; return PP !== window && typeof PP.myNick === 'function' ? String(PP.myNick() || '') : ''; } catch (e) { return ''; } };
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function rankRows(list, n) {
  if (!list) return '<li class="mu">순위를 못 불러왔어요. 게임은 할 수 있어요.</li>';
  if (!list.length) return `<li class="mu">${mode === 'title' ? '오늘은 아직 아무도 안 왔어요' : '아직 나밖에 없어요'}</li>`;
  const me = myNick(), row = (x, i) => `<li class="${x.nick === me ? 'me' : ''}"><b>${i + 1}</b><span>${esc(x.nick)}${x.nick === me ? ' (나)' : ''}</span><em>${(+x.score).toLocaleString()}점</em></li>`;
  let h = list.slice(0, n).map(row).join(''); const mi = me ? list.findIndex(x => x.nick === me) : -1; if (mi >= n) h += row(list[mi], mi); return h;
}
function goalLine(list, my) {
  if (!list || !my) return ''; if (!list.length) return '오늘 첫 손님이에요';
  const me = myNick(); let i = me ? list.findIndex(x => x.nick === me) : -1; if (i < 0) i = list.findIndex(x => x.score <= my); if (i < 0 && list.length < 10) i = list.length;
  if (i === 0) return '지금 <b>1등</b>이에요';
  if (i > 0) return `한 칸 위 ${esc(list[i - 1].nick)}까지 <b>${Math.max(1, list[i - 1].score - my + 1).toLocaleString()}점</b>`;
  return `10위까지 <b>${Math.max(1, list[list.length - 1].score - my + 1).toLocaleString()}점</b> 남았어요`;
}
// ---------- 오늘의 도전: 날마다 3개(쉬운 것·보통·어려운 것 하나씩, 모두 같은 도전). 하나 깰 때마다 별 1개 → 인형 모으기에 더해짐 ----------
// 문턱은 자동 손 기록에 맞춤: 처음 하는 손 중앙 560~700점, 익숙한 손 800~1,120점, 고수 820~1,230점(위쪽 10%가 1,400~1,530점), 상자에 넣는 사탕 15~22개
const CH_POOL = [
  [{ t: '사탕 10개 상자에 넣기', ok: g => g.stats.delivered >= 10 }, { t: '코앞에서 얼음 3번', ok: g => g.stats.perfect >= 3 }, { t: '500점 넘기', ok: g => g.score >= 500 }],
  [{ t: '한 번에 6개 이상 넣기', ok: g => g.stats.bigDrop >= 1 }, { t: '900점 넘기', ok: g => g.score >= 900 }, { t: '한 번도 안 들키고 600점', ok: g => g.stats.caught === 0 && g.score >= 600 }],
  [{ t: '1,300점 넘기', ok: g => g.score >= 1300 }, { t: '사탕 24개 상자에 넣기', ok: g => g.stats.delivered >= 24 }, { t: '사탕 6개씩 이고 와서 3번 담기', ok: g => g.stats.bigDrop >= 3 }],
];
// 27가지 묶음이 날마다 하나씩 돈다(한국 날짜 기준)
const dailyCh = (day = kstDay()) => { const d = Math.floor(Date.UTC(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100) / 864e5); return CH_POOL.map((p, i) => p[Math.floor(d / 3 ** i) % 3]); };
const chState = (day = kstDay()) => Save.homework(SV, day);
const chHtml = (ch, done, was) => `<div class="chl">${ch.map((c, i) => `<div class="${done[i] ? 'on' : ''}${was && done[i] && !was[i] ? ' new' : ''}"><i></i>${c.t}</div>`).join('')}</div>`;
const dayBest = () => SV.d[kstDay()] || 0;
// 지난 오늘의 가게 점수(어제, 어제 안 했으면 가장 최근 날)
const lastDay = (day = kstDay()) => { const k = Object.keys(SV.d).map(Number).filter(d => d < day).sort((a, b) => b - a)[0]; return k ? { w: Save.dayIx(day) - Save.dayIx(k) === 1 ? '어제' : '지난번', v: SV.d[k] } : null; };
function todayPanel() { // 첫 화면 공책 줄에는 지금 1등만, 자세한 것은 '오늘의 가게' 쪽에
  const b = dayBest(); const y = lastDay(), z = !b && y ? `${y.w} ${y.v.toLocaleString()}점` : '90초'; $('dbest').textContent = z;
  $('today').innerHTML = `<div><h3>오늘 순위</h3><ol class="rkl" id="rkl"><li class="mu">순위 불러오는 중</li></ol>${b || y ? `<p>${b ? `오늘 내 최고는 ${b.toLocaleString()}점` : ''}${b && y ? '<br>' : ''}${y ? `${y.w} 내 점수는 ${y.v.toLocaleString()}점` : ''}</p>` : ''}</div><div><h3>오늘 숙제</h3><p>하나 할 때마다 별 1개를 받아요.</p>${chHtml(dailyCh(), chState())}</div>`;
  rankLoad().then(list => { const el = $('rkl'); if (el) el.innerHTML = rankRows(list, 5); if (list) $('dbest').textContent = list.length ? `1등 ${(+list[0].score).toLocaleString()}점` : z; });
}
const iga = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '이' : '가'; };
// 다음 인형까지 남은 별(모으는 재미가 판마다 보이게)
const nextDoll = sum => { const i = DOLL_LIST.findIndex(x => x.need > sum); if (i < 0 || DEBUG) return ''; const d = DOLL_LIST[i]; return `<div class="nx">별 <b>${d.need - sum}개</b> 더 모으면 새 인형이 와요</div>`; };
const newDolls = (s0, s1, only) => { const d = DOLL_LIST.filter(x => x.need > s0 && x.need <= s1); if (d.length) dollThumbs(); const nm = d.map(x => x.name).join(', '); return (d.length ? `<div class="say nd">${d.slice(0, 2).map(x => SHOPA?.bear ? `<img alt="" src="${photo(makeBearDoll(x, SHOPA, wearId()), 200, .35, .1, .75)}">` : '').join('')}<span>새 인형 <b>${nm}</b>${iga(nm)} 왔어요<br>첫 화면 '내 인형'에 있어요</span></div>` : '') + (only ? '' : nextDoll(s1)); }; // only: 새 기록 창에서는 '별 몇 개 더'를 빼서 글을 줄임
// ---------- 모으는 인형 ----------
const CFG0 = { ...CFG };
const starSum = () => Object.values(STARS).reduce((a, b) => a + (+b || 0), 0) + Save.homeworkStars(SV);
// 차림: 5락실 코인 상점에서 고른 것(겉모습만). 게임 페이지 안에서 열렸을 때만 읽는다
const WEAR_DBG = DEBUG && (location.hash.match(/wear=(\w+)/) || [])[1];
function wearId() { if (WEAR_DBG) return WEAR_DBG; try { const PP = window.parent; if (PP !== window && PP.Bonus && typeof PP.Bonus.design === 'function') { const w = String(PP.Bonus.design('dollshop') || 'base'); return WEARS[w] ? w : 'base'; } } catch (e) { /* 다른 사이트 안 */ } return 'base'; }
const inSite = () => { try { const PP = window.parent; return PP !== window && !!PP.Bonus; } catch (e) { return false; } };
function curDoll() { const id = LS.get('doll', 'som'), d = DOLL_LIST.find(x => x.id === id); return d && (starSum() >= d.need || DEBUG) ? d : DOLL_LIST[0]; }
// 인형 사진: 진짜 인형 모델을 작은 그림으로 찍어 둠(처음 열 때 한 번). 아직 못 모은 인형은 그림자 모양
const THUMB = {};
const LOCKM = new THREE.MeshBasicMaterial({ color: '#5b7d74' }); // 아직 못 모은 인형은 생김새 그림자만 보여 줌
function dollThumbs() {
  const wr = wearId(); if ((THUMB.som && THUMB._w === wr) || !SHOPA?.bear) return; THUMB._w = wr;
  const S = 352, sc = new THREE.Scene(), c2 = new THREE.PerspectiveCamera(26, 1, .1, 20), cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = S;
  sc.add(new THREE.HemisphereLight('#fff6ea', '#9a8a90', 1.3)); const dl = new THREE.DirectionalLight('#fff2dc', 1.8); dl.position.set(-2.2, 3, 4); sc.add(dl);
  c2.position.set(.84, .96, 3.1); c2.userData.z0 = 3.1; c2.lookAt(0, .55, 0);
  const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false; renderer.setPixelRatio(1); renderer.setSize(S * 2, S * 2, false); x.imageSmoothingQuality = 'high'; /* 두 배로 그려서 줄임: 가장자리가 계단지지 않게 */
  const snap = () => { renderer.render(sc, c2); x.drawImage(renderer.domElement, 0, 0, S, S); return cv.toDataURL('image/png'); };
  DOLL_LIST.forEach((d, i) => { const m = makeBearDoll(d, SHOPA, wr); m.rotation.y = [.5, -.1, .42, .62, -.12, .02, .3, .52, .02, .4, -.06, .24][i % 12]; { const hd = m.userData.head, tl = [0, 7, -9, 12, -5, 10, -4, -12, 9, 5, -8, 0][i % 12] * Math.PI / 180; hd.rotation.z = tl; hd.rotation.x = [0, .1, -.06, 0, .14, -.08, 0, .06, -.1, .12, -.05, -.04][i % 12]; const up = [0, .5, 0, .9, 0, .3, .7, 0, 1, .25, 0, .4][i % 12]; m.userData.armL.rotation.z += up; if (i % 3) m.userData.armR.rotation.z -= up * .3; if (i % 4 === 2) { m.userData.armR.rotation.x = -.5; m.userData.armL.rotation.x = .35; } /* 다리는 두 발로 선 그대로: 다리를 들거나 앉히면 작은 그림에서 다리가 없는 것처럼 보였음 */ { /* 몸이 비슷한 곰들은 팔짓으로 저마다 다르게 */ const q = m.userData, ps = { 1: [-1.15, .5, -1.15, -.5], 3: [0, 1.5, 0, -.2], 7: [-.2, 2.2, .5, -.1], 11: [0, 1.9, 0, -1.9] }[i]; if (ps) { q.armL.rotation.x = ps[0]; q.armL.rotation.z = -ps[1]; q.armR.rotation.x = ps[2]; q.armR.rotation.z = -ps[3]; } } m.rotation.y *= .55; c2.position.z = c2.userData.z0 * (/rabbit/.test(d.kind || '') ? 1.16 : 1); c2.lookAt(0, /rabbit/.test(d.kind || '') ? .68 : .55, 0); } sc.add(m); const ft = new THREE.Mesh(FOOTG, new THREE.MeshBasicMaterial({ map: footTex, color: '#23302c', transparent: true, opacity: .6, depthWrite: false })); ft.scale.setScalar(.5); ft.position.y = .004; sc.add(ft); renderer.setClearColor('#b7cfc6', 1); THUMB[d.id] = snap(); sc.remove(ft); ft.material.dispose();
    sc.overrideMaterial = LOCKM; renderer.setClearColor('#b7cfc6', 1); THUMB['L' + d.id] = snap(); sc.overrideMaterial = null;
    sc.remove(m); m.traverse(o => { if (o.geometry && !o.geometry.userData?.keep) o.geometry.dispose(); }); });
  renderer.shadowMap.enabled = sh; renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); renderer.setClearColor(col, al);
}
// 얼굴 그림: 목숨은 지금 고른 인형, 가장자리 표시와 의심 막대는 주인의 진짜 모델 얼굴을 찍어 씀(처음과 인형을 바꿀 때)
const FACE = { doll: '', own: 0 };
function bakeFaces() {
  if (!SHOPA?.bear) return; const d = curDoll(), wr = wearId(), key = d.id + wr; if (FACE.doll === key) return; FACE.doll = key;
  const S = 112, sc = new THREE.Scene(), c2 = new THREE.PerspectiveCamera(20, 1, .1, 30), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = cv.height = S; x.imageSmoothingQuality = 'high';
  sc.add(new THREE.HemisphereLight('#fff6ea', '#8d7c84', 1.6)); const dl = new THREE.DirectionalLight('#fff2dc', 2); dl.position.set(-2.4, 2.6, 3); sc.add(dl);
  const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled, pz = PEEP.value.z;
  PEEP.value.z = 0; renderer.shadowMap.enabled = false; renderer.setPixelRatio(1); renderer.setSize(S * 3, S * 3, false);
  const shot = c => { renderer.setClearColor(c, 1); renderer.render(sc, c2); x.drawImage(renderer.domElement, 0, 0, S, S); return x.getImageData(0, 0, S, S); };
  const cut = () => { const wh = shot('#ffffff'), bl = shot('#000000'); for (let i = 0; i < bl.data.length; i += 4) { const a = 255 - Math.max(0, wh.data[i + 1] - bl.data[i + 1]); bl.data[i + 3] = a; if (a) for (let c = 0; c < 3; c++) bl.data[i + c] = Math.min(255, bl.data[i + c] * 255 / a); } x.putImageData(bl, 0, 0); return cv.toDataURL('image/png'); };
  const drop = m => { sc.remove(m); m.traverse(o => { if (o.geometry && !o.geometry.userData?.keep) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); }); }, P = new THREE.Vector3(), B = new THREE.Box3();
  { const m = makeBearDoll(d, SHOPA, wr), hd = m.userData.head; sc.add(m); m.updateMatrixWorld(true); m.traverse(o => { if (!o.isMesh) return; let q = o; while (q && q !== hd) q = q.parent; if (!q) o.visible = false; }); B.setFromObject(hd); B.getCenter(P); const r = Math.max(B.max.x - B.min.x, B.max.y - B.min.y) / 2; c2.position.set(P.x + r * 1.1, P.y + r * .9, P.z + r * 6.6); c2.lookAt(P); const u = cut(); [...$('lives').children].forEach(e => { e.style.backgroundImage = `url(${u})`; }); drop(m); }
  if (OWNA && !FACE.own) { FACE.own = 1; for (let i = 0; i < 3; i++) { const m = makeOwnerRig(OWNA, i, SHOPA?.knit?.n); sc.add(m); poseOwnerRig(m, .016, false, 0); m.updateMatrixWorld(true); m.userData.head.getWorldPosition(P); c2.position.set(P.x + .5, P.y + .42, P.z + 2.05); c2.lookAt(P.x, P.y + .12, P.z); OWNER_FACES[i] = `<img alt="" src="${cut()}">`; drop(m); } $('face').firstElementChild.outerHTML = OWNER_FACES[faceI]; arws.forEach(e => { if (e && e._f >= 0) e.firstElementChild.outerHTML = OWNER_FACES[e._f]; }); }
  PEEP.value.z = pz; renderer.shadowMap.enabled = sh; renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); renderer.setClearColor(col, al); shelfPhotos();
}
// 물건 사진: 진짜 모델을 빈 바탕에 꽉 차게 찍음(흰 바탕·검은 바탕 두 번 찍어 바탕을 뺌). 첫 화면 진열칸과 결과 창에서 씀
function photo(g, H, yaw = .5, up = .3, lum = 1) { // lum: 인형은 첫 화면의 큰 인형과 털 색이 비슷해 보이게 조금 어둡게
  const sc = new THREE.Scene(), c2 = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60), v = new THREE.Vector3(), C = new THREE.Vector3(), B = new THREE.Box3(); sc.add(new THREE.HemisphereLight('#fff6ea', '#8d7c84', 1.7 * lum)); const dl = new THREE.DirectionalLight('#fff2dc', 2.3 * lum); dl.position.set(-2.4, 3, 4); sc.add(dl, g); g.updateMatrixWorld(true); B.setFromObject(g).getCenter(C);
  c2.position.set(C.x + Math.sin(yaw) * 20, C.y + up * 20, C.z + Math.cos(yaw) * 20); c2.lookAt(C); c2.updateMatrixWorld(true); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const P = c2.matrixWorldInverse.clone();
  g.traverse(o => { const a = o.isMesh && o.geometry.attributes.position; if (!a) return; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(P); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
  const q = (y1 - y0) * .025; x0 -= q; x1 += q; y0 -= q; y1 += q; Object.assign(c2, { left: x0, right: x1, bottom: y0, top: y1 }); c2.updateProjectionMatrix(); const W = Math.max(8, Math.round(H * (x1 - x0) / (y1 - y0))), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = W; cv.height = H; x.imageSmoothingQuality = 'high';
  const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled, pz = PEEP.value.z; PEEP.value.z = 0; renderer.shadowMap.enabled = false; renderer.setPixelRatio(1); renderer.setSize(W * 2, H * 2, false);
  const shot = c => { renderer.setClearColor(c, 1); renderer.render(sc, c2); x.drawImage(renderer.domElement, 0, 0, W, H); return x.getImageData(0, 0, W, H); }, wh = shot('#ffffff'), bl = shot('#000000'); for (let i = 0; i < bl.data.length; i += 4) { const a = 255 - Math.max(0, wh.data[i + 1] - bl.data[i + 1]); bl.data[i + 3] = a; if (a) for (let c = 0; c < 3; c++) bl.data[i + c] = Math.min(255, bl.data[i + c] * 255 / a); } x.putImageData(bl, 0, 0);
  PEEP.value.z = pz; renderer.shadowMap.enabled = sh; renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); renderer.setClearColor(col, al); sc.remove(g); g.traverse(o => { if (o.geometry && !o.geometry.userData?.keep) o.geometry.dispose(); }); return cv.toDataURL('image/png');
}
// 첫 화면 진열칸: 사탕 상자(오늘의 가게)·나가는 문(판 고르기)·지금 고른 인형
const SHELF = { doll: '', once: 0 };
function shelfPhotos() {
  const d = curDoll(), key = d.id + wearId(), put = (id, u) => { $(id).querySelector('img').src = u; };
  if (!SHELF.once) { SHELF.once = 1; const b = makeBox(SHOPA); b.remove(b.userData.glow); { const u = photo(b, 260, .45, .42); put('daily', u); $('dayimg').src = u; } const o = makeDoor(); o.remove(o.userData.fl); o.userData.glow.material.emissiveIntensity = .35; o.userData.stars.forEach(m => { m.material.emissiveIntensity = 1; m.material.color.set('#ffb700'); }); put('pickbtn', photo(o, 240, .85, .3)); }
  if (SHELF.doll !== key) { SHELF.doll = key; const m = makeBearDoll(d, SHOPA, wearId()); m.userData.armL.rotation.z += .5; put('dollbtn', photo(m, 240, .4, .12, .7)); }
}
// 결과 창 위에 서는 내 인형: 이번 판에 이고 나온 사탕을 그 수만큼 머리에 쌓은 모습
let GOLD2 = null;
function towerPhoto(n, need) {
  const m = makeBearDoll(curDoll(), SHOPA, wearId()), u = m.userData; u.armL.rotation.z += 1.5; u.armR.rotation.z -= 1.5; u.head.rotation.z = .05;
  const wide = n > 10 ? 3 : n > 6 ? 2 : 1; /* 많으면 두세 줄로 넓게 쌓음: 한 줄이면 인형이 콩알만 해짐 */
  for (let i = 0; i < n; i++) { const c = makeCandy(i + 3, i >= need), row = Math.floor(i / wide), left = Math.min(wide, n - row * wide), col = i % wide - (left - 1) / 2; c.scale.setScalar(.85); c.position.set(col * .4 + (row % 2 ? .035 : -.035) + Math.sin(i * .9) * .03, .02 + row * .213 + (wide > 1 ? Math.abs(col) * -.05 : 0), wide > 1 ? (i % 2 ? .04 : -.04) : 0); c.rotation.set(0, [.3, -.25, .1, -.4, .2][i % 5], (i % 2 ? .07 : -.06)); u.pile.add(c); }
  $('resd').style.setProperty('--tot', 1.12 + Math.max(0, Math.ceil(n / wide) - 1) * .213 + .16); /* 인형 몸 크기는 늘 같고 사탕 탑만 높아지게 */
  if (!GOLD2) { const o = makeCandy(0, true).children[0].material; GOLD2 = o.clone(); GOLD2.onBeforeCompile = o.onBeforeCompile; GOLD2.customProgramCacheKey = o.customProgramCacheKey; GOLD2.color.set('#c9803a'); } u.pile.children.forEach((c, i) => { if (i >= need && (i + (wide === 2 ? Math.floor(i / 2) : 0)) % 2) c.children[0].material = GOLD2; }); /* 금빛끼리 붙어도 하나하나 보이게 번갈아 짙게 */
  return photo(m, Math.min(800, 300 + Math.ceil(n / wide) * 70), .3, .08, .75);
}
// 판 고르기의 장소 그림: 그 장소의 진열대를 실제 모델로 찍어 이름 옆에 세워 둠(처음 열 때 한 번)
const PLACE = {};
function placeThumbs() {
  if (!SHOPA) return; if (!PLACE.shop) { const W2 = 320, H2 = 200, sc = new THREE.Scene(), c2 = new THREE.PerspectiveCamera(21, W2 / H2, .1, 30), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = W2; cv.height = H2;
    sc.add(new THREE.HemisphereLight('#fff6ea', '#8a7a80', 2)); const dl = new THREE.DirectionalLight('#fff2dc', 2.6); dl.position.set(-2.2, 3, 4); sc.add(dl); c2.position.set(1.9, 2.5, 6.2); c2.lookAt(0, .84, 0);
    const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled, pz = PEEP.value.z; PEEP.value.z = 0; renderer.shadowMap.enabled = false; renderer.setPixelRatio(1); renderer.setSize(W2 * 2, H2 * 2, false); x.imageSmoothingQuality = 'high';
    for (const [th, k, w, h] of [['shop', 'shelf', 2.6, 1.5], ['ware', 'box', 2.8, 1.4], ['mall', 'rack', 2.5, 1.6], ['attic', 'shelf', 2.6, 1.5]]) { let sd = { shop: 11, ware: 5, mall: 9, attic: 1 }[th]; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, tb = new ToyBatch(), g = new THREE.Group(); g.add(makeBlockAsset({ x: 0, z: 0, w, d: 1, h, k }, th, r, SHOPA, tb), tb.build(false)); sc.add(g);
      const shot = c => { renderer.setClearColor(c, 1); renderer.render(sc, c2); x.drawImage(renderer.domElement, 0, 0, W2, H2); return x.getImageData(0, 0, W2, H2); }, wh = shot('#ffffff'), bl = shot('#000000'); for (let i = 0; i < bl.data.length; i += 4) { const al = 255 - Math.max(0, wh.data[i + 1] - bl.data[i + 1]); bl.data[i + 3] = al; if (al) for (let c = 0; c < 3; c++) bl.data[i + c] = Math.min(255, bl.data[i + c] * 255 / al); } x.putImageData(bl, 0, 0); /* 흰 바탕·검은 바탕으로 두 번 찍어 바탕을 뺌: 뒤의 벽지가 비침 */ PLACE[th] = cv.toDataURL('image/webp', .9); sc.remove(g); g.traverse(o => { if (o.geometry && !o.geometry.userData?.keep) o.geometry.dispose(); }); }
    PEEP.value.z = pz; renderer.shadowMap.enabled = sh; renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); renderer.setClearColor(col, al); }
  for (const th in PLACE) { const h3 = $('grid').querySelector(`.fl.${th} h3`); if (h3 && !h3.querySelector('img')) { const im = new Image(); im.alt = ''; im.src = PLACE[th]; h3.appendChild(im); } }
}
function dollUI() {
  bakeFaces();
  const sum = starSum(), cur = curDoll(), got = DOLL_LIST.filter(d => sum >= d.need || DEBUG).length;
  $('dolln').textContent = `${got}/${DOLL_LIST.length}`; $('dollsum').textContent = `★ ${sum}`;
  if ($('dollpick').classList.contains('off')) return;
  dollThumbs(); let h = '';
  { const wl = $('wearline'), w = wearId(); wl.classList.toggle('off', !inSite() && !WEAR_DBG); wl.innerHTML = `지금 입은 옷은 <b>${WEARS[w] || '기본'}</b>. 게임 화면 아래 <b>이 게임 상점</b>에서 코인으로 바꿔요`; }
  for (const d of DOLL_LIST) { const o = sum >= d.need || DEBUG; h += `<button class="dc ${o ? '' : 'lock'} ${d.id === cur.id ? 'on' : ''}" data-id="${d.id}" ${o ? '' : 'disabled'}><img alt="" src="${(o ? THUMB[d.id] : THUMB['L' + d.id]) || ''}"><i><b>${o ? d.name : '?'}</b></i><small>${o ? d.what : `별 ${d.need}개 모으면 와요`}</small></button>`; }
  $('dgrid').innerHTML = h; $('dgrid').querySelectorAll('.dc:not(.lock)').forEach(b => b.onclick = () => { Snd.init(); Snd.click(); LS.set('doll', b.dataset.id); build(-1); dollUI(); });
}
const LOCK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function menu() {
  syncStars(); clearTimeout(resT); mode = 'title'; build(-1); Snd.music(false); Snd.light(false, 0); hud.classList.add('off'); $('res').classList.add('off'); $('pause').classList.add('off'); $('pick').classList.add('off'); $('title').classList.remove('off'); bubs.forEach(b => b && (b.el.style.display = 'none'));
  const open = n => n === 1 || (STARS[n - 1] || 0) > 0 || n % 10 === 1 && (STARS[3] || 0) > 0 || DEBUG; /* 3판을 깨면 네 장소의 첫 판이 모두 열림: 잘하는 사람은 건너뛰게 */
  let nx = Math.max(1, Math.min(LEVELS.length, Math.floor(+LS.get('last', 1)) || 1)); if (!open(nx)) nx = 1; while (nx < LEVELS.length && (STARS[nx] || 0) > 0) nx++; if ((STARS[nx] || 0) > 0) { nx = 1; while (nx < LEVELS.length && (STARS[nx] || 0) > 0) nx++; } $('play').textContent = `${nx}판 시작`; $('play').onclick = () => { Snd.init(); start(nx); };
  { /* 건물 한 채: 위층부터 다락방·백화점·창고·가게. 깬 판은 창문에 불이 켜짐 */ const grid = $('grid'), F = [], tot = LEVELS.reduce((a, L) => a + (STARS[L.n] || 0), 0); for (const L of LEVELS) { let f = F[F.length - 1]; if (!f || f.th !== L.th) F.push(f = { th: L.th, h: '' }); const s = STARS[L.n] || 0, o = open(L.n); if (o) preloadRoom(L.th); f.h += `<button class="lv ${o ? '' : 'lock'} ${s ? 'lit' : ''} ${L.n === nx ? 'now' : ''}" data-n="${L.n}" title="${L.name}" aria-label="${L.n}판 ${L.name}${s ? ` 별 ${s}개` : ''}" ${o ? '' : 'disabled'}>${L.n}<small>${o ? '★'.repeat(s) : LOCK}</small>${SV.b[L.n] ? `<em>${sec(recOf(L.n)[0])}초</em>` : ''}</button>`; }
    grid.innerHTML = '<div class="roof"></div>' + F.reverse().map(f => `<section class="fl ${f.th}"><h3>${THEMES[f.th].name}</h3><div>${f.h}</div></section>`).join(''); grid.querySelectorAll('.lv:not(.lock)').forEach(b => b.onclick = () => { Snd.init(); Snd.click(); $('pick').classList.add('off'); start(+b.dataset.n); });
    $('pickn').textContent = $('picksum').textContent = `★ ${tot}`; }
  $('day').classList.add('off'); $('dollpick').classList.add('off'); dollUI(); todayPanel(); beatLine(); Rank.resend().then(() => mode === 'title' && beatLine());
}
// 내가 시간을 남긴 뒤에 더 빠른 사람이 나온 판이 있으면 첫 화면 설명 자리에 한 줄(누르면 그 판)
const SUB = $('sub').innerHTML;
function beatLine() { Rank.beat().then(b => { const el = $('sub'); if (!b || mode !== 'title' || !(STARS[b.n] === 3)) { if (el.dataset.b) { el.innerHTML = SUB; el.dataset.b = ''; } return; } const d = Math.round(b.d / 6); el.dataset.b = '1'; el.innerHTML = `<button>${b.n}판은 <span class="nw">${esc(b.nick)} 님이</span><br>${d ? t1(d) + '초' : '아주 조금'} 앞서 있어요</button>`; el.firstChild.onclick = () => { Snd.init(); start(b.n); }; }).catch(() => {}); }
$('daily').onclick = () => { Snd.init(); Snd.click(); $('day').classList.remove('off'); $('day').scrollTop = 0; };
$('dayback').onclick = () => { Snd.click(); $('day').classList.add('off'); };
$('dgo').onclick = () => { $('day').classList.add('off'); start(0); };
$('pickbtn').onclick = () => { Snd.init(); Snd.click(); $('pick').classList.remove('off'); placeThumbs(); $('grid').querySelector('.now')?.scrollIntoView({ block: 'center' }); };
$('pickback').onclick = () => { Snd.click(); $('pick').classList.add('off'); };
$('dollbtn').onclick = () => { Snd.init(); Snd.click(); $('dollpick').classList.remove('off'); $('dollpick').scrollTop = 0; dollUI(); };
$('dollback').onclick = () => { Snd.click(); $('dollpick').classList.add('off'); };
function togglePause(force) { if (mode !== 'play') return; if (G && G.over) { showResult(); return; } /* 이미 끝난 판은 멈추지 않고 결과로 */ paused = force === true ? true : !paused; $('pause').classList.toggle('off', !paused); if (paused) { dropInput(); Snd.light(false, 0); Snd.music(false); } else { Snd.init(); Snd.music(true); last = performance.now(); } }
$('pz').onclick = () => { $('pz').blur(); togglePause(); }; $('resume').onclick = () => togglePause();
function twoTap(btn, label, go) { btn.onclick = () => { const busy = mode === 'play' && G && !G.over; if (busy && btn.dataset.arm !== '1') { btn.dataset.arm = '1'; btn.textContent = btn.id === 'clkr' ? '한 번 더!' : '한 번 더 누르기'; clearTimeout(btn._t); btn._t = setTimeout(() => { btn.dataset.arm = ''; btn.textContent = label; }, 2000); return; } clearTimeout(btn._t); btn.dataset.arm = ''; btn.textContent = label; Snd.click(); if (busy && G.daily && G.score > 0) { $('pause').classList.add('off'); paused = false; G.over = true; G.why = 'quit'; if (btn.id === 'tomenu') { showResult(); return; } bank(); /* 다시 하기·나가기는 점수만 남기고 바로 그 일을 함 */ } go(); }; }
twoTap($('tomenu'), '처음으로', () => menu());
twoTap($('redo'), '다시 하기', () => { $('pause').classList.add('off'); start(lvN); }); // 별 3개를 놓친 판을 멈춤 창에서 바로 다시(두 번 눌러야 함)
twoTap($('clkr'), '처음부터', () => start(lvN));
// 사이트 안(같은 사이트 창)에서 열렸으면 멈춤 화면에 '5락실로 나가기'
try { const PP = window.parent; if (PP !== window && typeof PP.__dsClose === 'function') { document.body.classList.add('in5'); $('leave').classList.remove('off'); twoTap($('leave'), '5락실로 나가기', () => PP.__dsClose()); } } catch (e) { /* 다른 사이트 안 */ }
const sndIcon = () => { $('snd').innerHTML = Snd.muted ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/></svg>'; };
$('snd').onclick = () => { Snd.init(); Snd.toggle(); sndIcon(); $('snd').blur(); }; sndIcon();

// ---------- 자동 손(디버그·포스터) ----------
const BOT = { on: false, cmd() { const p = G.p; let t = null, bd = 1e9; for (const it of G.items) { const d = Math.hypot(it.x - p.x, it.z - p.z); if (d < bd) { bd = d; t = it; } } if ((!t || p.carry > 5) && (G.door || G.box)) t = G.door || G.box; const Ls = G.guards.map(g => g.L).concat(G.cams.map(c => c.L)); if (Ls.some(L => lit(G, { ...L, range: L.range + 1, half: L.half + .25 }, p.x, p.z))) return { x: 0, z: 0 }; return t ? { x: t.x - p.x, z: t.z - p.z } : { x: 0, z: 0 }; } };

// ---------- 돌리기 ----------
let FREE = null, FROZEN = false; // 시험용 자유 카메라와 '그림까지 멈춤'(#dsdebug 에서만. __ds.hold 가 켬: 사진 찍는 몇 초 동안 날아가는 사탕·안내 글이 흘러가 버리지 않게)
function frame(now) {
  requestAnimationFrame(frame);
  const raw = now - last, dt = Math.min(.1, raw / 1000 || 0); last = now;
  // 느린 기기: 놀이 중 1.5초씩 두 번 잇달아 초당 27장을 못 그리면 그림 해상도를 한 단계 낮춤(다시 올리지는 않음. 탭을 떠났다 온 긴 틈은 세지 않음)
  if (ADAPT && PRS > .5 && mode === 'play' && !paused && raw > 0 && raw < 1000) { pfT += raw; pfN++; if (pfT >= 1500) { if (pfN / pfT * 1000 < 27) { if (++pfBad >= 2) { pfBad = 0; PRS = Math.max(.5, PRS * .8); fit(); } } else pfBad = 0; pfT = pfN = 0; } }
  // 첫 화면의 작은 무대: 곰은 사탕 다섯 개를 이고 제자리, 주인만 오간다
  if (mode === 'title' && G) { tacc += dt; let n = 0; while (tacc >= DT && n++ < 6) { G.p.carry = portrait ? 4 : 5; G.p.face = portrait ? .45 : .3; step(G, STILL, DT); tacc -= DT; } G.ev.length = 0; }
  if (mode === 'play' && !paused) {
    if (V.intro) { V.intro.t += dt; if (V.intro.t >= V.intro.dur) V.intro = null; hudUpdate(); }
    else if (!V.go && !moved()) { V.wt += dt; if (V.wt > 2 && !V.goTip) { V.goTip = 1; tip(PHONE ? '밀면 <b>시계가 가요</b>' : '걸으면 <b>시계가 가요</b>'); } acc = 0; hudUpdate(); } /* 첫 손을 댈 때까지 주인도 시계도 기다림: 서서 주인을 구경하며 때를 고를 수 없게 */
    else if (V.peek) { V.peek.t += dt; if (V.peek.t >= V.peek.dur) { V.peek = null; V.slowT = Math.max(V.slowT, .5); } acc = 0; hudUpdate(); } /* 돌아온 뒤 잠깐은 느리게: 누르고 있던 손 때문에 바로 들키지 않게 */
    else {
      const slow = V.slowT > 0; if (slow) { V.slowT -= dt; if ((G.p.still && !G.p.push) || G.p.held > 0) V.slowT = 0; } $('vig').classList.toggle('slow', slow);
      acc += dt * (slow ? .25 : 1); let n = 0; const inp = input(); while (acc >= DT && n++ < 6) { step(G, inp, DT); acc -= DT; } events(dt, dt * (slow ? .25 : 1)); hudUpdate();
    }
  }
  if (G && V && !FROZEN) draw((mode === 'play' && !paused) || mode === 'title' ? dt : dt * .3);
  if (msgT > 0 && !FROZEN && !(mode === 'play' && V.goal3 && !V.go)) { /* 목표 글은 첫 손을 댈 때까지 */ msgT -= dt; if (msgT <= 0) $('msg').className = 'gone'; }
  if (FREE) { cam.position.set(FREE[0], FREE[1], FREE[2]); cam.lookAt(FREE[3], FREE[4], FREE[5]); }
  renderer.render(scene, cam);
}
// 타이틀 뒤 배경: 1판을 미리 지어 둔다(주인이 돌아다님)
[OWNA, SHOPA] = await Promise.all([loadOwnerAssets(), loadShopAssets(), preloadRoom('shop')]); TOY_MATS.forEach(peep); TOY_PEEP.value = PEEP; if (SHOPA) peep(SHOPA.atlas); if (SHOPA) { new THREE.ImageLoader().load('/dollshop-app/assets/env.jpg', img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#566088'; x.fillRect(0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; scene.environment = t; }); /* 밤이라 둘레 비침은 어둡고 푸르게 */ } if (!SHOPA?.bear || !OWNA) { /* 그림 묶음을 못 받음: '여는 중'에 멈춰 있지 않게 */ const l = $('load'); l.innerHTML = '<div>가게 문이 안 열려요.<br>인터넷을 확인하고 다시 열어 주세요.<button class="go">다시 열기</button></div>'; l.querySelector('button').onclick = () => location.reload(); } else { menu(); $('load').remove(); }
requestAnimationFrame(frame);
if (DEBUG) window.__cam = cam;
window.__ds = { beat: () => { Rank.beat(1).then(beatLine); }, V: () => V, cam: DEBUG ? () => cam : null, hid: DEBUG ? d => hidden(d) : null, look: DEBUG ? (...a) => { FREE = a.length ? a : null; } : null, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, pr: renderer.getPixelRatio() }), T: THREE, S: () => G && { over: mode === 'res', n: G.n, score: G.score, t: G.t, mode, play: mode === 'play' }, G: () => G, start, menu, bot: DEBUG ? on => { BOT.on = on; } : null, god: DEBUG ? on => { for (const k of ['susMove', 'susRun', 'susWob']) CFG[k] = on ? 0 : CFG0[k]; } : null, skip: DEBUG ? () => { if (V) V.intro = null; } : null, hold: DEBUG ? on => { paused = FROZEN = !!on; } : null, drops: DEBUG ? () => drops : null, scr: DEBUG ? (x, y, z) => scr(x, y, z) : null, step: DEBUG ? () => { step(G, STILL, DT); G.ev.length = 0; } : null, fast: DEBUG ? (inp, n = 1) => { V.go = 1; for (let i = 0; i < n && mode === 'play'; i++) { step(G, inp || STILL, DT); events(); if (V.peek && (V.peek.t += DT) >= V.peek.dur) V.peek = null; draw(DT); if (msgT > 0 && (msgT -= DT) <= 0) $('msg').className = 'gone'; } hudUpdate(); } : null };
