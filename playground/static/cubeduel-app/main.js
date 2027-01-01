/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 큐브 맞짱: 1대1 결투 FPS(테스터 체험판). 블록 캐릭터, 대칭 결투장 하나, 먼저 5라운드.
// 그림·소리는 모두 코드로 그림(외부 그림·소리 파일 없음). 무기 이름·모양은 우리 것.
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const COARSE = matchMedia('(pointer: coarse)').matches;
if (COARSE) document.body.classList.add('coarse');
const DEBUG = /debug/.test(location.hash);
const LS = { get(k, d) { try { const v = localStorage.getItem('cd_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('cd_' + k, JSON.stringify(v)); } catch (e) { } } };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);

// ───────── 무기 표 ─────────
// dmg 몸통 한 발, hs 머리 배수, rpm 대신 gap(초), spread 허리 사격 퍼짐(라디안), ads 정조준 퍼짐, fall 거리(이 거리부터 줄어 fall2 에서 min 배)
const WEAPONS = {
  rifle: { slot: 0, name: '번개 소총', kind: '돌격소총', desc: '쭉 눌러 쏘는 만능 총. 가깝든 멀든 무난해요.', auto: true, dmg: 21, hs: 1.5, gap: 0.1, mag: 30, rl: 1.9, spread: 0.028, ads: 0.006, move: 0.028, fall: 18, fall2: 40, min: 0.7, kick: 0.012, fov: 56, speed: 0.96, st: [0.55, 0.9, 0.6] },
  shotgun: { slot: 0, name: '천둥 산탄총', kind: '산탄총', desc: '가까이서 한 방이 무서운 총. 멀면 흩어져요.', auto: false, dmg: 12, pel: 9, hs: 1.3, gap: 0.78, mag: 6, rl: 2.2, spread: 0.075, ads: 0.055, move: 0.02, fall: 6, fall2: 18, min: 0.25, kick: 0.05, fov: 62, speed: 1.0, st: [1.0, 0.3, 0.25] },
  sniper: { slot: 0, name: '매 저격총', kind: '저격총', desc: '정조준하면 멀리서도 한 방. 허리로 쏘면 빗나가요.', auto: false, dmg: 90, hs: 2.0, gap: 1.25, mag: 5, rl: 2.6, spread: 0.09, ads: 0.0, move: 0.05, fall: 80, fall2: 120, min: 1, kick: 0.06, fov: 20, speed: 0.9, st: [0.95, 0.2, 1.0] },
  pistol: { slot: 1, name: '참새 권총', kind: '보조무기', auto: false, dmg: 19, hs: 1.6, gap: 0.16, mag: 12, rl: 1.25, spread: 0.02, ads: 0.008, move: 0.018, fall: 14, fall2: 32, min: 0.65, kick: 0.02, fov: 62, speed: 1.05 },
  bat: { slot: 2, name: '단단 방망이', kind: '근접', melee: true, dmg: 45, gap: 0.6, range: 2.7, speed: 1.12 },
  nade: { slot: 3, name: '펑 수류탄', kind: '던지기', throw: true, gap: 0.6, speed: 1.05 },
};
const PRIMARIES = ['rifle', 'shotgun', 'sniper'];

// ───────── 렌더러·장면 ─────────
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !COARSE, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, COARSE ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe2f2, 60, 140);
const camera = new THREE.PerspectiveCamera(78, 1, 0.05, 300);
scene.add(camera);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// 하늘: 큰 공 안쪽에 위아래 색 띠
{
  const g = new THREE.SphereGeometry(200, 24, 12);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {}, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=p.y;vec3 top=vec3(.33,.62,.92),hor=vec3(.82,.92,.97),low=vec3(.75,.82,.86);vec3 c=h>0.?mix(hor,top,pow(h,.55)):mix(hor,low,min(1.,-h*3.));gl_FragColor=vec4(c,1.);}' });
  const sky = new THREE.Mesh(g, m); sky.renderOrder = -1; scene.add(sky);
}
const hemi = new THREE.HemisphereLight(0xdff3ff, 0x8a7a66, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.3);
sun.position.set(18, 34, 12); sun.castShadow = true;
sun.shadow.mapSize.set(COARSE ? 1024 : 2048, COARSE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 90 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun);

// ───────── 코드로 그린 무늬 ─────────
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(rep[0], rep[1]); return t;
}
function noise(g, w, h, a, n) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } }
// 바닥 타일: 밝은 모래빛 큰 판 + 줄눈
const floorTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9cdb4'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#d2c5aa' : '#ddd2ba'; g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122); }
  noise(g, w, h, .06, 1600);
  g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
});
// 벽판: 두꺼운 판 + 나사
function panelTex(base, line) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); noise(g, w, h, .05, 500);
    g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(0, 0, w, 6); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, h - 6, w, 6);
    g.strokeStyle = line; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
    g.fillStyle = line; for (const [x, y] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  });
}
const M = {
  floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: .92 }),
  wall: new THREE.MeshStandardMaterial({ map: panelTex('#eef0f2', 'rgba(70,80,95,.35)'), roughness: .8 }),
  stone: new THREE.MeshStandardMaterial({ map: panelTex('#b8bec6', 'rgba(40,50,60,.35)'), roughness: .85 }),
  me: new THREE.MeshStandardMaterial({ map: panelTex('#35c0ad', 'rgba(0,60,55,.45)'), roughness: .7 }),
  op: new THREE.MeshStandardMaterial({ map: panelTex('#f58a45', 'rgba(110,40,0,.45)'), roughness: .7 }),
  crate: new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#b98a57'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#b0814f' : '#c29461'; g.fillRect(0, i * 21, w, 21); } noise(g, w, h, .08, 700); g.strokeStyle = '#6e4a27'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.beginPath(); g.moveTo(8, 8); g.lineTo(w - 8, h - 8); g.stroke(); }), roughness: .9 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: .6, metalness: .2 }),
};

// ───────── 결투장 ─────────
const boxes = []; // 부딪힘 상자 {min,max}
function box(x, y, z, w, h, d, mat, opt = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  // 무늬를 크기에 맞게(판 하나 = 2m)
  const uv = geo.attributes.uv, n = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const su = ax > .5 ? d : w, sv = ay > .5 ? d : h;
    uv.setXY(i, uv.getX(i) * su / (opt.tile || 2), uv.getY(i) * sv / (opt.tile || 2));
  }
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y + h / 2, z); m.castShadow = opt.cast !== false; m.receiveShadow = true; scene.add(m);
  if (opt.solid !== false) boxes.push({ min: new THREE.Vector3(x - w / 2, y, z - d / 2), max: new THREE.Vector3(x + w / 2, y + h, z + d / 2) });
  return m;
}
const AW = 25, AD = 27; // 반 폭, 반 깊이
{
  const f = box(0, -1, 0, AW * 2 + 2, 1, AD * 2 + 2, M.floor, { tile: 4, cast: false });
  // 바깥 벽(아래는 어두운 띠)
  box(0, 0, -AD - .5, AW * 2 + 2, 7, 1, M.wall); box(0, 0, AD + .5, AW * 2 + 2, 7, 1, M.wall);
  box(-AW - .5, 0, 0, 1, 7, AD * 2, M.wall); box(AW + .5, 0, 0, 1, 7, AD * 2, M.wall);
  for (const [x, z, w, d] of [[0, -AD, AW * 2, .3], [0, AD, AW * 2, .3], [-AW, 0, .3, AD * 2], [AW, 0, .3, AD * 2]]) box(x, 0, z, w, .5, d, M.trim, { solid: false, cast: false });
  // 가운데 단 + 양옆 계단
  box(0, 0, 0, 8, 2, 8, M.stone);
  for (const s of [1, -1]) for (let i = 1; i <= 3; i++) box(s * (4 + i * .8 - .4), 0, 0, .8, 2 - i * .5, 3.2, M.stone);
  box(0, 2, 0, 1.4, 1.1, 1.4, M.crate);
  // 옆 큰 덩어리
  for (const sx of [1, -1]) box(sx * 20.5, 0, 0, 3, 4, 6, M.stone);
  // 양쪽 편 똑같이(앞뒤 거울)
  for (const s of [1, -1]) {
    const mat = s > 0 ? M.me : M.op;
    box(0, 0, s * 9.5, 10, 1.2, .8, mat);             // 허리 높이 벽(뛰어넘기 가능)
    for (const sx of [1, -1]) {
      box(sx * 7.5, 0, s * 4.5, 1.6, 5, 1.6, M.stone); // 기둥
      box(sx * 15, 0, s * 12.5, 6, 3, 1, mat);         // ㄱ자 벽
      box(sx * 17.5, 0, s * 10, 1, 3, 4, mat);
      box(sx * 10.5, 0, s * 17.5, 2, 2, 2, M.crate);   // 상자 더미
      box(sx * 10.5 + sx * .2, 2, s * 17.5, 1.3, 1.3, 1.3, M.crate);
      box(sx * 21, 0, s * 20, 2, 1.2, 2, M.crate);
    }
    box(0, 0, s * 22, 8, 3, 1, mat);                  // 시작 자리 뒤 벽
    // 바닥에 편 색 줄
    box(0, 0, s * 24.5, 14, .04, 1.2, mat, { solid: false, cast: false });
  }
}
// 길찾기용 점(봇이 돌아다니는 자리)
const NAV = [];
for (const s of [1, -1]) for (const [x, z] of [[0, 19], [-6, 14], [6, 14], [-12, 9], [12, 9], [-3, 7], [3, 7], [-19, 14], [19, 14], [-14, 19], [14, 19], [-11, 3], [11, 3], [-19, 5], [19, 5]]) NAV.push(new THREE.Vector3(x, 0, z * s));
NAV.push(new THREE.Vector3(0, 2, 0), new THREE.Vector3(-15, 0, 0), new THREE.Vector3(15, 0, 0));

// ───────── 광선·부딪힘 ─────────
const _inv = new THREE.Vector3();
function rayBox(o, d, b, maxT) {
  let t0 = 0, t1 = maxT, nAx = -1, nS = 0;
  for (let a = 0; a < 3; a++) {
    const oa = a === 0 ? o.x : a === 1 ? o.y : o.z, da = a === 0 ? d.x : a === 1 ? d.y : d.z;
    const mn = a === 0 ? b.min.x : a === 1 ? b.min.y : b.min.z, mx = a === 0 ? b.max.x : a === 1 ? b.max.y : b.max.z;
    if (Math.abs(da) < 1e-9) { if (oa < mn || oa > mx) return null; continue; }
    let ta = (mn - oa) / da, tb = (mx - oa) / da, s = -1;
    if (ta > tb) { const t = ta; ta = tb; tb = t; s = 1; }
    if (ta > t0) { t0 = ta; nAx = a; nS = s; }
    if (tb < t1) t1 = tb;
    if (t0 > t1) return null;
  }
  return { t: t0, ax: nAx, s: nS };
}
function rayWorld(o, d, maxT) {
  let best = null;
  for (const b of boxes) { const h = rayBox(o, d, b, best ? best.t : maxT); if (h && h.t > 1e-4 && (!best || h.t < best.t)) best = h; }
  // 바닥
  if (d.y < 0) { const t = -o.y / d.y; if (t > 0 && (!best || t < best.t) && t < maxT) best = { t, ax: 1, s: 1 }; }
  return best;
}
function los(a, b) { const d = b.clone().sub(a), L = d.length(); d.divideScalar(L); const h = rayWorld(a, d, L); return !h || h.t >= L - 0.05; }

// ───────── 블록 캐릭터 ─────────
const SKIN = 0xf0c8a0;
function makeBlocky(color, accent) {
  const g = new THREE.Group();
  const mk = (w, h, d, c, y, x = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: .75 })); m.position.set(x, y, z); m.castShadow = true; return m; };
  const legL = new THREE.Group(), legR = new THREE.Group(), armL = new THREE.Group(), armR = new THREE.Group();
  legL.position.set(-.16, .78, 0); legR.position.set(.16, .78, 0); armL.position.set(-.44, 1.42, 0); armR.position.set(.44, 1.42, 0);
  legL.add(mk(.3, .78, .32, 0x2d3440, -.39)); legR.add(mk(.3, .78, .32, 0x2d3440, -.39));
  legL.add(mk(.32, .14, .4, 0x1b1f26, -.72, 0, .04)); legR.add(mk(.32, .14, .4, 0x1b1f26, -.72, 0, .04));
  armL.add(mk(.26, .7, .28, color, -.3)); armR.add(mk(.26, .7, .28, color, -.3));
  armL.add(mk(.24, .16, .26, SKIN, -.7)); armR.add(mk(.24, .16, .26, SKIN, -.7));
  const torso = mk(.66, .7, .38, color, 1.13);
  const belt = mk(.68, .1, .4, 0x222831, .82);
  const vest = mk(.5, .34, .06, accent, 1.2, 0, .2);
  const head = new THREE.Group(); head.position.set(0, 1.55, 0);
  head.add(mk(.5, .5, .5, SKIN, .22));
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
  for (const x of [-.11, .11]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.07, .1, .02), eyeM); e.position.set(x, .26, .255); head.add(e); }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(.16, .035, .02), eyeM); mouth.position.set(0, .12, .255); head.add(mouth);
  head.add(mk(.54, .16, .54, accent, .5)); // 모자 띠
  head.add(mk(.56, .06, .3, accent, .43, 0, .3)); // 챙
  g.add(legL, legR, armL, armR, torso, belt, vest, head);
  g.userData = { legL, legR, armL, armR, head, torso, parts: [legL, legR, armL, armR, torso, belt, vest, head] };
  return g;
}

// ───────── 총 모양(상자 조립) ─────────
function gunMesh(id, finish) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: finish.body, roughness: .45, metalness: .35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: .5, metalness: .5 });
  const acc = new THREE.MeshStandardMaterial({ color: finish.acc, roughness: .5, metalness: .2 });
  const b = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
  const cyl = (r, l, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 10), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; };
  let muzzle = -0.6;
  if (id === 'rifle') { b(.08, .12, .5, body, 0, 0, -.1); cyl(.022, .36, dark, 0, .02, -.52); b(.06, .16, .08, dark, 0, -.12, -.05, .25); b(.07, .1, .22, acc, 0, -.02, .26); b(.05, .12, .06, dark, 0, -.1, -.24); b(.03, .04, .2, dark, 0, .09, -.1); muzzle = -.7; }
  else if (id === 'shotgun') { b(.09, .11, .46, body, 0, 0, -.08); cyl(.03, .5, dark, 0, .02, -.52); cyl(.026, .36, acc, 0, -.05, -.46); b(.07, .12, .24, acc, 0, -.03, .28); b(.05, .1, .06, dark, 0, -.1, -.02); muzzle = -.78; }
  else if (id === 'sniper') { b(.07, .1, .6, body, 0, 0, -.12); cyl(.018, .6, dark, 0, .02, -.7); cyl(.04, .26, dark, 0, .12, -.1); b(.07, .12, .26, acc, 0, -.03, .3); b(.05, .12, .06, dark, 0, -.1, -.02); muzzle = -1.0; }
  else if (id === 'pistol') { b(.06, .09, .26, body, 0, 0, -.06); b(.055, .16, .08, acc, 0, -.1, .03, .25); b(.02, .03, .06, dark, 0, .06, -.15); muzzle = -.2; }
  else if (id === 'bat') { const o = new THREE.Mesh(new THREE.CylinderGeometry(.045, .028, .8, 10), new THREE.MeshStandardMaterial({ color: finish.bat || 0xc99a60, roughness: .7 })); o.rotation.x = -Math.PI / 2; o.position.set(0, 0, -.3); g.add(o); cyl(.034, .14, dark, 0, 0, .12); muzzle = -.7; }
  else if (id === 'nade') { const o = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 10), new THREE.MeshStandardMaterial({ color: 0x4f6a3a, roughness: .6 })); g.add(o); b(.04, .05, .04, dark, 0, .09, 0); muzzle = 0; }
  g.userData.muzzle = muzzle;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const FINISH = {
  base: { body: 0x5c6470, acc: 0x8a6a48 },
  mint: { body: 0x3fb8a2, acc: 0xe9f3ef },
  sunset: { body: 0xe0703a, acc: 0x5a2d5e },
  brick: { body: 0xa94435, acc: 0x2c2c2c },
  galaxy: { body: 0x2b2a6e, acc: 0xd8b24a, glow: true },
};
function finishId() { try { const P = window.parent; if (P !== window && P.Bonus && typeof P.Bonus.design === 'function') { const w = String(P.Bonus.design('cubeduel') || 'base'); return FINISH[w] ? w : 'base'; } } catch (e) { } const h = (location.hash.match(/fin=(\w+)/) || [])[1]; return FINISH[h] ? h : 'base'; }

// ───────── 소리(웹 오디오로 합성) ─────────
let AC = null, master = null, noiseBuf = null;
function audio() {
  if (AC) return AC;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * .6, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return AC;
}
function nz(t, dur, f0, f1, q, vol, type = 'lowpass', dest = master) {
  const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * .3); s.stop(t + dur + .02);
}
function tone(t, dur, f0, f1, vol, type = 'sine', dest = master) {
  const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .02);
}
function panned(x, z) { // 상대가 낸 소리: 거리로 줄이고 좌우로 나눔
  const p = AC.createStereoPanner ? AC.createStereoPanner() : null, g = AC.createGain();
  const dx = x - P.pos.x, dz = z - P.pos.z, dist = Math.hypot(dx, dz);
  g.gain.value = clamp(1.4 / (1 + dist * .08), .12, 1);
  if (p) { const right = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); p.pan.value = clamp((dx * right.x + dz * right.z) / Math.max(1, dist), -1, 1) * .8; g.connect(p); p.connect(master); } else g.connect(master);
  return g;
}
const SFX = {
  shot(id, far) {
    if (!audio()) return; const t = AC.currentTime, dest = far || master, v = .9 + Math.random() * .2;
    if (id === 'rifle') { nz(t, .16, 5200 * v, 700, .8, .55, 'lowpass', dest); tone(t, .09, 150, 55, .5, 'sine', dest); nz(t + .02, .3, 1600, 300, 1, .12, 'bandpass', dest); }
    else if (id === 'shotgun') { nz(t, .34, 3600, 250, .7, .85, 'lowpass', dest); tone(t, .2, 110, 38, .8, 'sine', dest); nz(t + .05, .5, 900, 150, 1, .2, 'bandpass', dest); }
    else if (id === 'sniper') { nz(t, .5, 7000, 300, .6, .8, 'lowpass', dest); tone(t, .22, 180, 40, .8, 'sine', dest); nz(t + .06, .9, 700, 120, 1.2, .25, 'bandpass', dest); }
    else if (id === 'pistol') { nz(t, .12, 4200 * v, 900, .9, .45, 'lowpass', dest); tone(t, .07, 190, 70, .35, 'sine', dest); }
  },
  swing() { if (!audio()) return; const t = AC.currentTime; nz(t, .22, 600, 2400, 2.5, .25, 'bandpass'); },
  thud() { if (!audio()) return; const t = AC.currentTime; tone(t, .12, 120, 50, .6); nz(t, .1, 900, 200, 1, .3); },
  hit(hs) { if (!audio()) return; const t = AC.currentTime; tone(t, .06, hs ? 1500 : 900, hs ? 1300 : 700, .16, 'triangle'); if (hs) tone(t + .03, .12, 2100, 1900, .12, 'sine'); },
  hurt() { if (!audio()) return; const t = AC.currentTime; nz(t, .15, 700, 180, 1.2, .35); tone(t, .12, 90, 60, .3); },
  reload(step) { if (!audio()) return; const t = AC.currentTime; nz(t, .05, 3500, 1800, 3, .25, 'bandpass'); tone(t, .03, step ? 700 : 420, step ? 600 : 380, .12, 'square'); },
  empty() { if (!audio()) return; const t = AC.currentTime; tone(t, .03, 1100, 900, .12, 'square'); },
  boom(x, z) { if (!audio()) return; const t = AC.currentTime, d = panned(x, z); nz(t, 1.2, 2400, 60, .6, 1, 'lowpass', d); tone(t, .5, 90, 28, 1, 'sine', d); },
  bounce() { if (!audio()) return; const t = AC.currentTime; tone(t, .05, 380, 300, .08, 'triangle'); },
  beep(hi) { if (!audio()) return; const t = AC.currentTime; tone(t, hi ? .35 : .12, hi ? 880 : 520, hi ? 880 : 520, .18, 'triangle'); },
  win() { if (!audio()) return; const t = AC.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .09, .4, f, f, .14, 'triangle')); },
  lose() { if (!audio()) return; const t = AC.currentTime; [392, 330, 262].forEach((f, i) => tone(t + i * .14, .45, f, f * .98, .14, 'triangle')); },
  step(far) { if (!audio()) return; const t = AC.currentTime; nz(t, .06, 500, 200, 1, far ? .18 : .05, 'lowpass', far || master); },
};

// ───────── 인물(나·상대) ─────────
function newEnt(isBot) {
  return { bot: isBot, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, hp: 100, ground: true, slots: [], cur: 0, ammo: {}, rl: 0, rlFor: null, cd: 0, nade: 1, draw: 0, dead: false, stepT: 0, lastHurt: 0 };
}
const P = newEnt(false), B = newEnt(true);
const ENTS = [P, B];
const R = 0.34, H = 1.75, EYE = 1.6, STEP = 0.56, GRAV = 24, JUMP = 7.8;
function overlaps(e, b, y) { return e.pos.x + R > b.min.x && e.pos.x - R < b.max.x && e.pos.z + R > b.min.z && e.pos.z - R < b.max.z && y + H > b.min.y + 1e-3 && y < b.max.y - 1e-3; }
function moveEnt(e, dt) {
  // 가로: 축마다 따로 밀고, 낮은 턱은 올라섬
  for (const ax of ['x', 'z']) {
    const d = e.vel[ax] * dt; if (!d) continue; e.pos[ax] += d;
    for (const b of boxes) {
      if (!overlaps(e, b, e.pos.y)) continue;
      const up = b.max.y - e.pos.y;
      if (up > 0 && up <= STEP && e.ground && !boxes.some(c => c !== b && overlaps(e, c, b.max.y))) { e.pos.y = b.max.y; continue; }
      if (d > 0) e.pos[ax] = (ax === 'x' ? b.min.x : b.min.z) - R - 1e-3; else e.pos[ax] = (ax === 'x' ? b.max.x : b.max.z) + R + 1e-3;
      e.vel[ax] = 0;
    }
  }
  // 세로
  e.vel.y -= GRAV * dt; const y0 = e.pos.y; let ny = y0 + e.vel.y * dt; e.ground = false;
  if (e.vel.y <= 0) {
    let floor = 0;
    for (const b of boxes) if (e.pos.x + R > b.min.x && e.pos.x - R < b.max.x && e.pos.z + R > b.min.z && e.pos.z - R < b.max.z && b.max.y <= y0 + 1e-3 && b.max.y > floor) floor = b.max.y;
    if (ny <= floor) { ny = floor; e.vel.y = 0; e.ground = true; }
  } else {
    for (const b of boxes) if (e.pos.x + R > b.min.x && e.pos.x - R < b.max.x && e.pos.z + R > b.min.z && e.pos.z - R < b.max.z && b.min.y >= y0 + H - 1e-3 && ny + H > b.min.y) { ny = b.min.y - H; e.vel.y = 0; }
  }
  e.pos.y = ny;
  // 내려가는 턱: 바닥이 살짝 아래면 붙여 줌(계단 내려갈 때 통통 튀지 않게)
  if (!e.ground && e.vel.y <= 0 && e.wasGround) {
    let floor = 0; for (const b of boxes) if (e.pos.x + R > b.min.x && e.pos.x - R < b.max.x && e.pos.z + R > b.min.z && e.pos.z - R < b.max.z && b.max.y <= e.pos.y + 1e-3 && b.max.y > floor) floor = b.max.y;
    if (e.pos.y - floor <= STEP) { e.pos.y = floor; e.vel.y = 0; e.ground = true; }
  }
  e.wasGround = e.ground;
  e.pos.x = clamp(e.pos.x, -AW + R, AW - R); e.pos.z = clamp(e.pos.z, -AD + R, AD - R);
}
// 맞는 곳: 머리·몸통·다리(축 맞춘 상자)
function hitBoxes(e) {
  const p = e.pos;
  return [
    { part: 'head', min: new THREE.Vector3(p.x - .28, p.y + 1.52, p.z - .28), max: new THREE.Vector3(p.x + .28, p.y + 2.05, p.z + .28) },
    { part: 'body', min: new THREE.Vector3(p.x - .4, p.y + .78, p.z - .3), max: new THREE.Vector3(p.x + .4, p.y + 1.52, p.z + .3) },
    { part: 'leg', min: new THREE.Vector3(p.x - .3, p.y, p.z - .22), max: new THREE.Vector3(p.x + .3, p.y + .78, p.z + .22) },
  ];
}

// ───────── 효과 ─────────
const fx = [];
const flashTex = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.35, 'rgba(255,200,90,.9)'); gr.addColorStop(1, 'rgba(255,140,30,0)'); g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 13 : 32; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); });
const flashMat = new THREE.SpriteMaterial({ map: flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const puffMat = new THREE.MeshBasicMaterial({ color: 0xe8e2d4, transparent: true, depthWrite: false });
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
const tracerMat = new THREE.LineBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: .8 });
function addFx(o, life, upd) { scene.add(o); fx.push({ o, life, t: 0, upd }); }
function flashAt(pos, parent) {
  const s = new THREE.Sprite(flashMat); s.scale.setScalar(parent ? .32 : .7); s.material.rotation = Math.random() * 6;
  if (parent) { parent.add(s); s.position.copy(pos); fx.push({ o: s, life: .05, t: 0, par: parent }); } else { s.position.copy(pos); addFx(s, .06); }
}
function tracer(a, b) {
  const g = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(g, tracerMat.clone());
  addFx(l, .07, (f, k) => { l.material.opacity = .8 * (1 - k); });
}
const puffGeo = new THREE.BoxGeometry(.12, .12, .12), sparkGeo = new THREE.BoxGeometry(.04, .04, .04);
function impact(p, n, color) {
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(i < 3 ? puffGeo : sparkGeo, i < 3 ? (color ? new THREE.MeshBasicMaterial({ color, transparent: true }) : puffMat.clone()) : sparkMat);
    m.position.copy(p); const v = n.clone().multiplyScalar(rnd(1, 3)).add(new THREE.Vector3(rnd(-1.5, 1.5), rnd(0, 2), rnd(-1.5, 1.5)));
    addFx(m, rnd(.25, .45), (f, k, dt) => { m.position.addScaledVector(v, dt); v.y -= 6 * dt; m.scale.setScalar(1 - k * .7); if (m.material.transparent) m.material.opacity = 1 - k; });
  }
}
function explosion(p) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true }));
  ball.position.copy(p); addFx(ball, .35, (f, k) => { ball.scale.setScalar(.5 + k * 5.5); ball.material.opacity = 1 - k; ball.material.color.setHSL(.09 - k * .06, 1, .65 - k * .3); });
  const light = new THREE.PointLight(0xffa040, 30, 14); light.position.copy(p).y += .5; addFx(light, .25, (f, k) => { light.intensity = 30 * (1 - k); });
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .3), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x5a5550 : 0x2e2b28, transparent: true }));
    m.position.copy(p); const v = new THREE.Vector3(rnd(-1, 1), rnd(.4, 1.4), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 8));
    addFx(m, rnd(.7, 1.3), (f, k, dt) => { m.position.addScaledVector(v, dt); v.multiplyScalar(1 - 2.5 * dt); v.y += .6 * dt; m.scale.setScalar(1 + k * 4); m.material.opacity = (1 - k) * .8; });
  }
}
// 쓰러질 때 블록 조각이 흩어짐
function shatter(e, dir) {
  const mesh = e.mesh; if (!mesh) return;
  mesh.updateMatrixWorld(true);
  for (const part of mesh.userData.parts) {
    const w = new THREE.Vector3(), q = new THREE.Quaternion(); part.getWorldPosition(w); part.getWorldQuaternion(q);
    const c = part.clone(true); c.position.copy(w); c.quaternion.copy(q); c.scale.set(1, 1, 1);
    const v = dir.clone().multiplyScalar(rnd(2, 5)).add(new THREE.Vector3(rnd(-2, 2), rnd(2, 5), rnd(-2, 2))), spin = new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8));
    let y0 = 0;
    addFx(c, 3.2, (f, k, dt) => { c.position.addScaledVector(v, dt); v.y -= 18 * dt; if (c.position.y < .15) { c.position.y = .15; v.y *= -.3; v.x *= .7; v.z *= .7; spin.multiplyScalar(.7); } c.rotation.x += spin.x * dt; c.rotation.y += spin.y * dt; c.rotation.z += spin.z * dt; if (k > .8) c.scale.setScalar(1 - (k - .8) * 5); });
  }
  mesh.visible = false;
}

// ───────── 1인칭 손·총 ─────────
const vm = new THREE.Group(); vm.scale.setScalar(.58); camera.add(vm);
const vmGuns = {};
let vmArms = null;
function buildViewmodel() {
  vm.clear(); const fin = FINISH[finishId()];
  for (const id of Object.keys(WEAPONS)) { const g = gunMesh(id, fin); g.visible = false; g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 5; } }); vm.add(g); vmGuns[id] = g; }
  // 팔: 오른손은 손잡이, 왼손은 앞쪽 아래에서 받침(BK 12/24 손 모양 원칙)
  const sleeve = new THREE.MeshStandardMaterial({ color: 0x2ec4b0, roughness: .8 }), skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: .8 });
  vmArms = new THREE.Group();
  const arm = (x, y, z, rx, ry) => { const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.set(rx, ry, 0); const s = new THREE.Mesh(new THREE.BoxGeometry(.11, .11, .42), sleeve); s.position.z = .21; const h = new THREE.Mesh(new THREE.BoxGeometry(.1, .09, .11), skin); h.position.z = -.03; a.add(s, h); a.traverse(o => { if (o.isMesh) o.renderOrder = 5; }); vmArms.add(a); return a; };
  vmArms.userData.R = arm(0, -.11, .08, .1, 0);
  vmArms.userData.L = arm(-.03, -.08, -.3, .05, .45);
  vm.add(vmArms);
}
const VM_BASE = new THREE.Vector3(.2, -.19, -.5), VM_ADS = new THREE.Vector3(0, -.083, -.44);
let vmKick = 0, vmBob = 0, vmSwitch = 0, vmSwing = 0, vmAds = 0;

// ───────── 입력 ─────────
const keys = {}; let mouseDown = false, adsHeld = false, locked = false;
addEventListener('keydown', e => {
  if (e.repeat && !['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) return;
  keys[e.code] = true;
  if (state === 'menu' || state === 'over') return;
  if (e.code === 'Digit1') selectSlot(P, 0); else if (e.code === 'Digit2') selectSlot(P, 1); else if (e.code === 'Digit3') selectSlot(P, 2); else if (e.code === 'Digit4' || e.code === 'KeyG') throwNade(P);
  else if (e.code === 'KeyR') startReload(P);
  else if (e.code === 'KeyQ') selectSlot(P, P.lastSlot ?? 1);
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
const cvs = $('c');
cvs.addEventListener('mousedown', e => {
  if (COARSE) return; audio();
  if (!locked && (state === 'play' || state === 'count' || state === 'roundEnd')) { cvs.requestPointerLock?.(); return; }
  if (e.button === 0) mouseDown = true; if (e.button === 2) adsHeld = true;
});
addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; if (e.button === 2) adsHeld = false; });
addEventListener('contextmenu', e => e.preventDefault());
let sens = LS.get('sens', 1);
addEventListener('mousemove', e => {
  if (!locked) return; const k = .0022 * sens * (camera.fov / 78);
  P.yaw -= e.movementX * k; P.pitch = clamp(P.pitch - e.movementY * k, -1.5, 1.5);
});
addEventListener('wheel', e => { if (!locked) return; const order = [0, 1, 2]; const i = order.indexOf(P.cur); selectSlot(P, order[(i + (e.deltaY > 0 ? 1 : 2)) % 3]); }, { passive: true });
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cvs;
  if (!locked && !COARSE && !DEBUG && (state === 'play' || state === 'count' || state === 'roundEnd')) showPause(true);
  if (locked) showPause(false);
});
// 휴대폰: 왼쪽 반 = 움직임 막대, 오른쪽 = 시선, 발사 단추는 누른 채 끌면 시선도 돌아감
const touch = { move: null, look: null, fire: null, mx: 0, my: 0 };
function tEl(id) { return $(id); }
const stick = $('stick');
function onTouchStart(e) {
  audio();
  for (const t of e.changedTouches) {
    const tg = t.target;
    if (tg.id === 't-fire' || tg.id === 't-fire2') { touch.fire = { id: t.identifier, x: t.clientX, y: t.clientY }; mouseDown = true; tg.classList.add('dn2'); continue; }
    if (tg.id === 't-ads') { adsHeld = !adsHeld; tg.classList.toggle('dn2', adsHeld); continue; }
    if (tg.id === 't-jump') { keys.Space = true; setTimeout(() => keys.Space = false, 120); continue; }
    if (tg.id === 't-rl') { startReload(P); continue; }
    if (tg.id === 't-nade') { throwNade(P); continue; }
    if (tg.closest && tg.closest('.slot')) continue;
    if (tg.closest && tg.closest('.ov')) continue;
    if (t.clientX < innerWidth * .4 && !touch.move) { touch.move = { id: t.identifier, x: t.clientX, y: t.clientY }; stick.style.display = 'block'; stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; }
    else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY };
  }
}
function onTouchMove(e) {
  for (const t of e.changedTouches) {
    if (touch.move && t.identifier === touch.move.id) { let dx = t.clientX - touch.move.x, dy = t.clientY - touch.move.y; const L = Math.hypot(dx, dy), mx = 50; if (L > mx) { dx *= mx / L; dy *= mx / L; } touch.mx = dx / mx; touch.my = dy / mx; stick.firstChild.style.transform = `translate(${dx}px,${dy}px)`; }
    for (const k of ['look', 'fire']) if (touch[k] && t.identifier === touch[k].id) { const kk = .0052 * sens * (camera.fov / 78); P.yaw -= (t.clientX - touch[k].x) * kk; P.pitch = clamp(P.pitch - (t.clientY - touch[k].y) * kk, -1.5, 1.5); touch[k].x = t.clientX; touch[k].y = t.clientY; }
  }
  e.preventDefault();
}
function onTouchEnd(e) {
  for (const t of e.changedTouches) {
    if (touch.move && t.identifier === touch.move.id) { touch.move = null; touch.mx = touch.my = 0; stick.style.display = 'none'; stick.firstChild.style.transform = ''; }
    if (touch.look && t.identifier === touch.look.id) touch.look = null;
    if (touch.fire && t.identifier === touch.fire.id) { touch.fire = null; mouseDown = false; $('t-fire').classList.remove('dn2'); $('t-fire2').classList.remove('dn2'); }
  }
}
addEventListener('touchstart', onTouchStart, { passive: true });
addEventListener('touchmove', onTouchMove, { passive: false });
addEventListener('touchend', onTouchEnd); addEventListener('touchcancel', onTouchEnd);

// ───────── 무기 다루기 ─────────
function loadout(e, primary) {
  e.slots = [primary, 'pistol', 'bat', 'nade'];
  e.ammo = {}; for (const id of e.slots) if (WEAPONS[id].mag) e.ammo[id] = WEAPONS[id].mag;
  e.cur = 0; e.rl = 0; e.rlFor = null; e.cd = 0; e.nade = 1; e.draw = .2; e.lastSlot = 1;
}
function wOf(e) { return WEAPONS[e.slots[e.cur]]; }
function selectSlot(e, i) {
  if (i === 3) { throwNade(e); return; }
  if (i === e.cur || e.dead) return; e.lastSlot = e.cur; e.cur = i; e.rl = 0; e.rlFor = null; e.draw = .28; if (e === P) { vmSwitch = 1; refreshSlots(); }
}
function startReload(e) {
  const id = e.slots[e.cur], w = WEAPONS[id]; if (!w.mag || e.rl > 0 || e.ammo[id] >= w.mag || e.dead) return;
  e.rl = w.rl; e.rlFor = id; if (e === P) { SFX.reload(0); setTimeout(() => SFX.reload(1), w.rl * 600); }
}
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
function aimBasis(e) {
  const cp = Math.cos(e.pitch);
  _d.set(-Math.sin(e.yaw) * cp, Math.sin(e.pitch), -Math.cos(e.yaw) * cp);
  _r.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw)); _u.crossVectors(_r, _d).normalize();
  _o.set(e.pos.x, e.pos.y + EYE, e.pos.z);
}
function spreadOf(e, w) {
  const moving = Math.hypot(e.vel.x, e.vel.z) > 1.5 ? 1 : 0, air = e.ground ? 0 : 1;
  const ads = e === P ? vmAds : (e.ads ? 1 : 0);
  let s = w.spread + (w.ads - w.spread) * ads; s += (moving * .6 + air) * w.move;
  if (e === P) s += recoilBloom;
  return s;
}
let recoilBloom = 0, kickPitch = 0, shake = 0;
function fire(e) {
  const id = e.slots[e.cur], w = WEAPONS[id];
  if (e.cd > 0 || e.draw > 0 || e.dead) return false;
  if (w.melee) return swing(e);
  if (w.throw) return false;
  if (e.rl > 0) return false;
  if (e.ammo[id] <= 0) { if (e === P) SFX.empty(); startReload(e); e.cd = .25; return false; }
  e.ammo[id]--; e.cd = w.gap;
  aimBasis(e); const sp = spreadOf(e, w), other = e === P ? B : P;
  const muzzle = muzzleWorld(e);
  let hitAny = false, total = 0, hs = false;
  for (let i = 0; i < (w.pel || 1); i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * sp;
    const dir = _d.clone().addScaledVector(_r, Math.cos(a) * r).addScaledVector(_u, Math.sin(a) * r).normalize();
    const wh = rayWorld(_o, dir, 200); const wt = wh ? wh.t : 200;
    let best = null;
    if (!other.dead) for (const hb of hitBoxes(other)) { const h = rayBox(_o, dir, hb, wt); if (h && (!best || h.t < best.t)) best = { t: h.t, part: hb.part }; }
    const end = _o.clone().addScaledVector(dir, best ? best.t : wt);
    if (i < 3) tracer(muzzle, end);
    if (best) {
      const fall = clamp((best.t - w.fall) / (w.fall2 - w.fall), 0, 1), mul = 1 - fall * (1 - w.min);
      let dmg = w.dmg * mul * (best.part === 'head' ? w.hs : best.part === 'leg' ? .85 : 1);
      total += dmg; hitAny = true; if (best.part === 'head') hs = true;
      impact(end, dir.clone().negate(), 0xd94a3a);
    } else if (wh) { const n = new THREE.Vector3(); n.setComponent(wh.ax, wh.s); impact(end, n); }
  }
  if (hitAny) damage(other, Math.round(total), e, hs, _d.clone());
  // 반동
  if (e === P) {
    SFX.shot(id); kickPitch += w.kick * (vmAds > .5 ? .6 : 1); P.yaw += rnd(-1, 1) * w.kick * .35; recoilBloom = Math.min(recoilBloom + (w.auto ? .006 : .0), .04); vmKick = 1; shake = Math.max(shake, w.kick * 2.2);
    flashAt(new THREE.Vector3(0, .02, vmGuns[id].userData.muzzle), vmGuns[id]);
    if (id === 'sniper' && vmAds > .5) { adsHeld = false; if (!COARSE) setTimeout(() => { if (mouseDown === false && keys._) { } }, 0); }
  } else { SFX.shot(id, panned(e.pos.x, e.pos.z)); flashAt(muzzle); }
  return true;
}
function muzzleWorld(e) {
  if (e === P) { const g = vmGuns[e.slots[e.cur]]; const v = new THREE.Vector3(0, .02, g.userData.muzzle); g.localToWorld(v); return v; }
  const g = e.gun; if (!g) return new THREE.Vector3(e.pos.x, e.pos.y + 1.4, e.pos.z); const v = new THREE.Vector3(0, .02, g.userData.muzzle); g.localToWorld(v); return v;
}
function swing(e) {
  const w = WEAPONS.bat; e.cd = w.gap; if (e === P) { vmSwing = 1; SFX.swing(); }
  setTimeout(() => {
    if (e.dead || state !== 'play') return; const o = e === P ? B : P; if (o.dead) return;
    aimBasis(e); const to = new THREE.Vector3(o.pos.x - e.pos.x, (o.pos.y + 1.1) - (e.pos.y + EYE), o.pos.z - e.pos.z); const dist = to.length();
    if (dist > w.range) return; to.normalize();
    if (to.dot(_d) < .55) return;
    if (!los(new THREE.Vector3(e.pos.x, e.pos.y + 1.3, e.pos.z), new THREE.Vector3(o.pos.x, o.pos.y + 1.2, o.pos.z))) return;
    SFX.thud(); damage(o, w.dmg, e, false, to); o.vel.x += to.x * 7; o.vel.z += to.z * 7; o.vel.y = Math.max(o.vel.y, 3.5);
  }, 130);
  return true;
}
const nades = [];
function throwNade(e) {
  if (e.nade <= 0 || e.dead || e.draw > 0 || state !== 'play') return;
  e.nade--; e.cd = .5; aimBasis(e);
  const m = gunMesh('nade', FINISH.base); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(m);
  const p = _o.clone().addScaledVector(_d, .6), v = _d.clone().multiplyScalar(e.bot ? 12 : 15).add(new THREE.Vector3(0, 3.5, 0)).add(e.vel.clone().multiplyScalar(.5));
  nades.push({ m, p, v, t: 2.2, by: e });
  if (e === P) { vmSwing = 1; SFX.swing(); refreshSlots(); }
}
function updNades(dt) {
  for (let i = nades.length - 1; i >= 0; i--) {
    const n = nades[i]; n.t -= dt; n.v.y -= 20 * dt;
    for (const ax of ['x', 'y', 'z']) {
      n.p[ax] += n.v[ax] * dt;
      let bump = n.p.y < .08 && ax === 'y';
      if (!bump) for (const b of boxes) if (n.p.x > b.min.x - .08 && n.p.x < b.max.x + .08 && n.p.y > b.min.y - .08 && n.p.y < b.max.y + .08 && n.p.z > b.min.z - .08 && n.p.z < b.max.z + .08) { bump = true; break; }
      if (bump) { n.p[ax] -= n.v[ax] * dt; if (Math.abs(n.v[ax]) > 2) SFX.bounce(); n.v[ax] *= -.42; n.v.x *= .8; n.v.z *= .8; }
    }
    n.m.position.copy(n.p); n.m.rotation.x += dt * 8;
    if (n.t <= 0) {
      explosion(n.p); SFX.boom(n.p.x, n.p.z); scene.remove(n.m); nades.splice(i, 1);
      const dP = P.pos.distanceTo(n.p); shake = Math.max(shake, clamp(1.2 - dP / 14, 0, 1) * .25);
      for (const e of ENTS) {
        if (e.dead) continue; const c = new THREE.Vector3(e.pos.x, e.pos.y + 1, e.pos.z), d = c.distanceTo(n.p);
        if (d > 6.5 || !los(n.p.clone().setY(n.p.y + .2), c)) continue;
        let dmg = Math.round(105 * Math.pow(1 - d / 6.5, .7)); if (e === n.by) dmg = Math.round(dmg * .5);
        const dir = c.clone().sub(n.p).normalize(); e.vel.x += dir.x * 6; e.vel.z += dir.z * 6; e.vel.y = Math.max(e.vel.y, 4);
        if (dmg > 0) damage(e, dmg, n.by, false, dir, true);
      }
    }
  }
}
function clearNades() { for (const n of nades) scene.remove(n.m); nades.length = 0; }

// ───────── 맞음·쓰러짐 ─────────
function damage(e, dmg, by, hs, dir, blast) {
  if (e.dead || state !== 'play') return;
  e.hp = Math.max(0, e.hp - dmg); e.lastHurt = now;
  if (e === P) { SFX.hurt(); $('hurt').style.opacity = clamp(.35 + dmg / 80, 0, 1); setTimeout(() => $('hurt').style.opacity = e.hp < 30 ? .35 : 0, 180); shake = Math.max(shake, .06); }
  else { if (by === P) { SFX.hit(hs); hitMark(hs); dmgNum(e, dmg, hs); stats.dmg += dmg; if (hs) stats.hs++; } e.alert = 1; B.lastSeen = P.pos.clone(); $('ophp').classList.add('on'); }
  if (e.hp <= 0) kill(e, by, dir, hs, blast);
}
function kill(e, by, dir, hs, blast) {
  e.dead = true; shatter(e, dir || new THREE.Vector3());
  if (e === P) { camDeath = 1; }
  const wname = blast ? '펑 수류탄' : WEAPONS[by.slots[by.cur]]?.name || '';
  feed(`${by === P ? nmMe : nmOp} → ${e === P ? nmMe : nmOp} · ${wname}${hs ? ' · 머리' : ''}`);
  endRound(e === P ? 'op' : 'me', hs);
}

// ───────── 상대 봇 ─────────
const DIFF = [
  { react: .55, err: 1.6, errMin: .55, track: .9, fireGap: 1.35, strafe: .5, hsP: .05 },
  { react: .34, err: 1.1, errMin: .28, track: 1.6, fireGap: 1.1, strafe: .8, hsP: .15 },
  { react: .2, err: .8, errMin: .12, track: 2.6, fireGap: 1.0, strafe: 1, hsP: .3 },
];
let diff = LS.get('diff', 1);
const botNames = ['모래곰', '네모왕', '큐브짱', '벽돌손', '각진별', '딱딱이'];
function botThink(dt) {
  const e = B, D = DIFF[diff]; if (e.dead) return;
  const eye = new THREE.Vector3(e.pos.x, e.pos.y + EYE, e.pos.z), pHead = new THREE.Vector3(P.pos.x, P.pos.y + 1.75, P.pos.z), pChest = new THREE.Vector3(P.pos.x, P.pos.y + 1.15, P.pos.z);
  const see = !P.dead && (los(eye, pChest) || los(eye, pHead)) && (e.alert || eye.distanceTo(pChest) < 60);
  const dist = eye.distanceTo(pChest);
  if (see) { e.seeT = (e.seeT || 0) + dt; e.lastSeen = P.pos.clone(); e.lostT = 0; } else { e.seeT = Math.max(0, (e.seeT || 0) - dt * 2); e.lostT = (e.lostT || 0) + dt; }
  // 무기 고르기: 붙으면 방망이, 장전 중이고 가까우면 권총
  const prim = e.slots[0];
  let want = 0;
  if (dist < 2.4) want = 2; else if (e.rl > 0 && e.rlFor === prim && dist < 14 && see) want = 1;
  else if (prim === 'shotgun' && dist > 20) want = 1; else if (prim === 'sniper' && dist < 6) want = 1;
  if (want !== e.cur && e.switchT <= 0) { selectSlot(e, want); e.switchT = .8; } e.switchT -= dt;
  // 장전
  const cw = wOf(e); if (cw.mag && e.ammo[e.slots[e.cur]] === 0) startReload(e);
  if (cw.mag && !see && e.ammo[e.slots[e.cur]] < cw.mag * .5 && e.lostT > .8) startReload(e);
  // 움직임 목표
  let goal = null;
  e.navT = (e.navT || 0) - dt;
  e.detour = (e.detour || 0) - dt;
  if (see && e.detour <= 0) {
    // 좋아하는 거리로: 산탄총은 붙고, 저격은 멀리
    const pref = cw.melee ? 0 : prim === 'shotgun' && e.cur === 0 ? 5 : prim === 'sniper' && e.cur === 0 ? 22 : 12;
    const to = new THREE.Vector3(P.pos.x - e.pos.x, 0, P.pos.z - e.pos.z).normalize();
    const side = new THREE.Vector3(-to.z, 0, to.x);
    e.strafeT = (e.strafeT || 0) - dt; if (e.strafeT <= 0) { e.strafeDir = Math.random() < .5 ? -1 : 1; e.strafeT = rnd(.4, 1.1); }
    const mv = to.multiplyScalar(clamp((dist - pref) / 6, -1, 1)).addScaledVector(side, e.strafeDir * D.strafe);
    goal = e.pos.clone().add(mv.multiplyScalar(3));
    if (e.ground && Math.random() < dt * .35 * D.strafe) e.vel.y = JUMP;
  } else {
    if (!e.navGoal || e.navT <= 0 || e.pos.distanceTo(e.navGoal) < 1.2) {
      // 마지막 본 자리 근처나 옆으로 도는 자리
      const ref = (e.lostT > 3 || !e.lastSeen) ? P.pos : e.lastSeen; // 오래 못 보면 발소리로 대강 안다 const c = NAV.filter(n => n.distanceTo(ref) < 16 && n.distanceTo(e.pos) > 2);
      e.navGoal = (c.length ? c : NAV)[Math.floor(Math.random() * (c.length || NAV.length))].clone(); e.navT = rnd(3, 6);
    }
    goal = e.navGoal;
  }
  const mv = new THREE.Vector3(goal.x - e.pos.x, 0, goal.z - e.pos.z); const L = mv.length();
  const spd = 5.6 * (cw.speed || 1) * (e.ads ? .6 : 1);
  if (L > .3) { mv.multiplyScalar(spd / L); e.vel.x += (mv.x - e.vel.x) * Math.min(1, dt * 10); e.vel.z += (mv.z - e.vel.z) * Math.min(1, dt * 10); } else { e.vel.x *= .8; e.vel.z *= .8; }
  // 막혔으면 뛰어넘기 또는 다른 길
  e.stuckT = (e.stuckT || 0) + dt; if (e.stuckT > .5) { const moved = e.lastP ? e.pos.distanceTo(e.lastP) : 1; if (moved < .4 && L > 1) { if (e.ground) e.vel.y = JUMP; e.stuckN = (e.stuckN || 0) + 1; if (e.stuckN >= 2) { const near = NAV.filter(n => n.distanceTo(e.pos) < 10 && n.distanceTo(e.pos) > 2.5); e.navGoal = near.length ? near[Math.floor(Math.random() * near.length)].clone() : null; e.navT = 1.6; e.detour = 1.2; e.stuckN = 0; } if (see) e.strafeDir *= -1; } else e.stuckN = 0; e.lastP = e.pos.clone(); e.stuckT = 0; }
  // 수류탄: 숨은 나를 향해 한 번
  if (!see && e.nade > 0 && e.lostT > 1.5 && e.lastSeen && e.pos.distanceTo(e.lastSeen) < 15 && e.pos.distanceTo(e.lastSeen) > 6 && Math.random() < dt * .5) {
    const t = e.lastSeen; const dx = t.x - e.pos.x, dz = t.z - e.pos.z, hd = Math.hypot(dx, dz);
    e.yaw = Math.atan2(-dx, -dz); e.pitch = clamp(Math.atan2(hd * .35, hd) - .1, 0, .7); throwNade(e);
  }
  // 조준: 보이면 반응 시간 뒤 따라감, 흔들림은 줄어듦
  if (see) {
    const tgt = (Math.random() < D.hsP ? pHead : pChest).clone();
    if (e.seeT < D.react) { e.errR = D.err * (1 + Math.hypot(P.vel.x, P.vel.z) * .08); }
    else e.errR = Math.max(D.errMin * (1 + Math.hypot(P.vel.x, P.vel.z) * .06), (e.errR || D.err) - dt * D.track * .6);
    if (!e.errV || Math.random() < dt * 3) e.errV = new THREE.Vector3(rnd(-1, 1), rnd(-.6, .6), rnd(-1, 1));
    tgt.addScaledVector(e.errV, e.errR * clamp(dist / 14, .35, 1.6));
    const dx = tgt.x - eye.x, dy = tgt.y - eye.y, dz = tgt.z - eye.z;
    const ty = Math.atan2(-dx, -dz), tp = Math.atan2(dy, Math.hypot(dx, dz));
    let dyaw = ((ty - e.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const turn = Math.min(1, dt * (e.seeT < D.react ? 3 : 14));
    e.yaw += dyaw * turn; e.pitch += (tp - e.pitch) * turn;
    e.ads = prim === 'sniper' && e.cur === 0 && dist > 8;
    if (e.seeT > D.react && Math.abs(dyaw) < .12) {
      const w = wOf(e);
      e.fireHold = (e.fireHold || 0) - dt;
      if (w.melee) { if (dist < 2.6) fire(e); }
      else if (e.fireHold <= 0) { if (fire(e)) { e.burst = (e.burst || 0) + 1; e.fireHold = w.auto ? (e.burst >= 5 + diff * 2 ? (e.burst = 0, rnd(.25, .45) * D.fireGap) : 0) : w.gap * D.fireGap * rnd(1, 1.35); } }
    }
  } else {
    e.ads = false;
    const look = e.lastSeen || P.pos; const dx = look.x - e.pos.x, dz = look.z - e.pos.z; const ty = Math.atan2(-dx, -dz);
    let dyaw = ((ty - e.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; e.yaw += dyaw * Math.min(1, dt * 4); e.pitch *= .9;
  }
}

// ───────── 판 흐름 ─────────
let state = 'menu', now = 0, roundT = 0, stateT = 0, score = { me: 0, op: 0 }, round = 0, primary = LS.get('prim', 'rifle');
const WIN = 5, ROUND_SEC = 75;
let nmMe = '나', nmOp = '상대', camDeath = 0;
const stats = { dmg: 0, hs: 0, rounds: 0 };
function placeEnts() {
  P.pos.set(0, 0, 19); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.hp = 100; P.dead = false; P.ground = true;
  B.pos.set(rnd(-3, 3), 0, -19); B.vel.set(0, 0, 0); B.yaw = Math.PI; B.pitch = 0; B.hp = 100; B.dead = false; B.navGoal = null; B.lastSeen = null; B.errR = null; B.seeT = 0; B.alert = 0; B.switchT = 0;
  loadout(P, primary); loadout(B, B.prim);
  if (B.mesh) scene.remove(B.mesh);
  B.mesh = makeBlocky(0xf07a3a, 0x3a3f4a); scene.add(B.mesh);
  buildBotGun();
  clearNades(); camDeath = 0; kickPitch = 0; recoilBloom = 0; adsHeld = false; vmAds = 0;
  $('ophp').classList.remove('on');
}
let botGunId = null;
function buildBotGun() {
  const hand = B.mesh.userData.armR; if (B.gun) B.gun.parent?.remove(B.gun);
  botGunId = B.slots[B.cur]; const g = gunMesh(botGunId, { body: 0x4a4f58, acc: 0x7a5a3a }); g.position.set(0, -.72, -.1); g.rotation.x = Math.PI / 2; g.scale.setScalar(1.25);
  hand.add(g); B.gun = g;
}
function startMatch() {
  audio(); score = { me: 0, op: 0 }; round = 0; stats.dmg = 0; stats.hs = 0;
  B.prim = PRIMARIES[Math.floor(Math.random() * 3)]; nmOp = botNames[Math.floor(Math.random() * botNames.length)];
  $('nmOp').textContent = nmOp; $('nmMe').textContent = nmMe;
  buildViewmodel();
  document.body.classList.add('ingame'); $('menu').classList.remove('on'); $('end').classList.remove('on');
  startRound();
  if (!COARSE) cvs.requestPointerLock?.();
}
function startRound() { round++; placeEnts(); roundT = ROUND_SEC; state = 'count'; stateT = 3; lastBeep = 4; banner(`라운드 ${round}`, `${WEAPONS[primary].name} vs ${nmOp}의 ${WEAPONS[B.prim].name}`); refreshSlots(); drawScore(); }
let lastBeep = 4;
function endRound(win, hs) {
  if (state !== 'play') return; state = 'roundEnd'; stateT = 2.6; mouseDown = COARSE ? mouseDown : false;
  if (win) score[win]++; stats.rounds++;
  drawScore();
  const done = score.me >= WIN || score.op >= WIN;
  if (win === 'me') { banner(hs ? '머리 한 방!' : '라운드 승리', `${score.me} : ${score.op}`); SFX.win(); }
  else if (win === 'op') { banner('라운드 패배', `${score.me} : ${score.op}`); SFX.lose(); }
  else banner('무승부', '남은 체력이 같아요');
  if (done) stateT = 2.2, pendingOver = true;
}
let pendingOver = false;
function matchOver() {
  pendingOver = false; state = 'over'; document.exitPointerLock?.();
  const won = score.me > score.op;
  const rec = LS.get('rec', { w: 0, l: 0, streak: 0, best: 0 });
  if (won) { rec.w++; rec.streak++; rec.best = Math.max(rec.best, rec.streak); } else { rec.l++; rec.streak = 0; }
  LS.set('rec', rec);
  $('endT').textContent = won ? '결투 승리!' : '결투 패배';
  $('endsc').innerHTML = `<span class="m">${score.me}</span> : <span class="o">${score.op}</span>`;
  $('endst').textContent = `준 피해 ${stats.dmg} · 머리 맞힘 ${stats.hs}번 · 연승 ${rec.streak} (최고 ${rec.best}) · 전적 ${rec.w}승 ${rec.l}패`;
  $('end').classList.add('on'); document.body.classList.remove('ingame');
  won ? SFX.win() : SFX.lose();
}
function banner(a, b) { const el = $('banner'); el.querySelector('.b1').textContent = a; el.querySelector('.b2').textContent = b || ''; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 1800); }
function feed(t) { const d = document.createElement('div'); d.textContent = t; $('feed').prepend(d); setTimeout(() => d.remove(), 5000); while ($('feed').children.length > 4) $('feed').lastChild.remove(); }
function hitMark(hs) { const h = $('hit'); h.classList.toggle('hs', !!hs); h.style.transition = 'none'; h.style.opacity = 1; requestAnimationFrame(() => { h.style.transition = 'opacity .3s'; h.style.opacity = 0; }); }
const _pv = new THREE.Vector3();
function dmgNum(e, n, hs) {
  _pv.set(e.pos.x + rnd(-.3, .3), e.pos.y + 2.1, e.pos.z).project(camera); if (_pv.z > 1) return;
  const d = document.createElement('div'); d.className = 'dn' + (hs ? ' hs' : ''); d.textContent = n; d.style.left = ((_pv.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - _pv.y) / 2 * innerHeight) + 'px';
  document.body.appendChild(d); requestAnimationFrame(() => { d.style.transform = `translate(-50%,-150%)`; d.style.opacity = 0; }); setTimeout(() => d.remove(), 800);
}
function drawScore() {
  $('scMe').textContent = score.me; $('scOp').textContent = score.op;
  let h = ''; for (let i = 0; i < WIN; i++) h += `<i class="${i < score.me ? 'm' : ''}"></i>`; h += '<span style="width:6px"></span>'; for (let i = WIN - 1; i >= 0; i--) h += `<i class="${i < score.op ? 'o' : ''}"></i>`;
  $('pips').innerHTML = h;
}
const ICON = {
  rifle: '<svg viewBox="0 0 58 22"><path d="M2 9h34l4-3h8v4h8v3H40l-2 2h-6l-3 6h-5l2-6H12l-3 4H3z" fill="#fff"/></svg>',
  shotgun: '<svg viewBox="0 0 58 22"><path d="M2 9h40v-2h14v5H42v2H28l-3 6h-5l2-6H12l-3 4H3z" fill="#fff"/></svg>',
  sniper: '<svg viewBox="0 0 58 22"><path d="M22 3h12v3H22z M2 9h30v-1h24v3H32l-2 3h-4l-3 6h-5l2-6H12l-3 4H3z" fill="#fff"/></svg>',
  pistol: '<svg viewBox="0 0 58 22"><path d="M18 5h26v6H32l-2 3h-4l-3 7h-6l3-10h-2z" fill="#fff"/></svg>',
  bat: '<svg viewBox="0 0 58 22"><path d="M4 14l44-9c4-1 7 3 4 6L8 18z" fill="#fff"/></svg>',
  nade: '<svg viewBox="0 0 58 22"><circle cx="29" cy="13" r="7" fill="#fff"/><path d="M27 3h4v4h-4z" fill="#fff"/></svg>',
};
function refreshSlots() {
  const el = $('slots'); el.querySelectorAll('.slot').forEach(s => s.remove());
  P.slots.forEach((id, i) => {
    const w = WEAPONS[id], d = document.createElement('div'); d.className = 'slot' + (i === P.cur ? ' on' : '') + (id === 'nade' && P.nade <= 0 ? ' empty' : '');
    d.innerHTML = `<span class="k">${i + 1}</span><span><span class="t">${w.kind}${id === 'nade' ? ' ×' + P.nade : ''}</span><span class="w">${w.name}</span></span>${ICON[id]}`;
    d.addEventListener('pointerdown', ev => { ev.stopPropagation(); selectSlot(P, i); });
    el.appendChild(d);
  });
}
function drawHud() {
  const hp = Math.ceil(P.hp); const h = $('hp'); h.querySelector('.n').textContent = hp; h.querySelector('i').style.width = hp + '%'; h.querySelector('b').style.width = hp + '%'; h.classList.toggle('low', hp <= 30);
  $('ophp').firstChild.style.width = B.hp + '%';
  const id = P.slots[P.cur], w = WEAPONS[id], am = $('ammo');
  if (P.rl > 0) { am.className = 'rl'; am.textContent = '장전 중…'; } else if (w.mag) { am.className = ''; am.innerHTML = `${P.ammo[id]}<small>/ ${w.mag}</small>`; } else { am.className = ''; am.innerHTML = '<small>—</small>'; }
  const s = Math.ceil(Math.max(0, roundT)); const tm = $('tm'); tm.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; tm.classList.toggle('low', s <= 10 && state === 'play');
  // 조준점 벌어짐
  const sp = w.mag ? spreadOf(P, w) : .02, px = 6 + sp / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2;
  const xh = $('xh'); const [, l, r, u, b] = xh.children; l.style.left = (-px - 9) + 'px'; r.style.left = px + 'px'; u.style.top = (-px - 9) + 'px'; b.style.top = px + 'px';
  const scoped = id === 'sniper' && vmAds > .9; $('scope').style.display = scoped ? 'block' : 'none'; xh.style.opacity = scoped || (vmAds > .6 && w.mag && id !== 'shotgun') ? 0 : 1;
  $('t-nade').style.opacity = P.nade > 0 ? 1 : .35;
}

// ───────── 한 장면 ─────────
let last = performance.now();
const _tmp = new THREE.Vector3();
function loop(t) {
  requestAnimationFrame(loop);
  let dt = Math.min(.05, (t - last) / 1000); last = t; if (pausedNow) dt = 0; now += dt;
  if (state === 'count') { stateT -= dt; const c = Math.ceil(stateT); if (c < lastBeep && c > 0) { lastBeep = c; SFX.beep(false); banner(String(c), `라운드 ${round}`); } if (stateT <= 0) { state = 'play'; SFX.beep(true); banner('싸워요!', ''); } }
  else if (state === 'play') { roundT -= dt; if (roundT <= 0) { const w = P.hp > B.hp ? 'me' : B.hp > P.hp ? 'op' : null; state = 'play'; endRound(w); } }
  else if (state === 'roundEnd') { stateT -= dt; if (stateT <= 0) { if (pendingOver) matchOver(); else startRound(); } }
  if (state === 'play' || state === 'count' || state === 'roundEnd') step(dt);
  render(dt);
}
function step(dt) {
  const canMove = state !== 'count';
  // 나
  if (!P.dead) {
    let fx_ = 0, fz = 0;
    if (keys.KeyW || keys.ArrowUp) fz -= 1; if (keys.KeyS || keys.ArrowDown) fz += 1; if (keys.KeyA || keys.ArrowLeft) fx_ -= 1; if (keys.KeyD || keys.ArrowRight) fx_ += 1;
    fx_ += touch.mx; fz += touch.my;
    const L = Math.hypot(fx_, fz); if (L > 1) { fx_ /= L; fz /= L; }
    const w = wOf(P); const sprint = (keys.ShiftLeft || keys.ShiftRight || (COARSE && L > .95)) && fz < 0 && vmAds < .2;
    const spd = canMove ? 6.0 * (w.speed || 1) * (sprint ? 1.28 : 1) * (1 - vmAds * .35) : 0;
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    const wx = (fx_ * cy + fz * sy) * spd, wz = (-fx_ * sy + fz * cy) * spd;
    const acc = P.ground ? 14 : 3.5; P.vel.x += (wx - P.vel.x) * Math.min(1, dt * acc); P.vel.z += (wz - P.vel.z) * Math.min(1, dt * acc);
    if (keys.Space && P.ground && canMove) { P.vel.y = JUMP; P.ground = false; }
    moveEnt(P, dt);
    const hs = Math.hypot(P.vel.x, P.vel.z);
    if (P.ground && hs > 1) { P.stepT -= dt * hs; if (P.stepT <= 0) { P.stepT = 2.3; SFX.step(); } }
    vmBob += dt * hs * (P.ground ? 1.6 : 0);
    // 무기
    P.cd -= dt; P.draw -= dt;
    if (P.rl > 0) { P.rl -= dt; if (P.rl <= 0 && P.rlFor) { P.ammo[P.rlFor] = WEAPONS[P.rlFor].mag; P.rlFor = null; } }
    const ww = wOf(P);
    if (canMove && mouseDown && (COARSE || locked || DEBUG)) { if (fire(P) && !ww.auto && !ww.melee) mouseDown = COARSE ? !!touch.fire && false : false; }
    if (COARSE && touch.fire && ww.auto) mouseDown = true;
    const adsOk = !!ww.mag && P.rl <= 0 && P.draw <= 0;
    vmAds += ((adsHeld && adsOk ? 1 : 0) - vmAds) * Math.min(1, dt * (ww.slot === 0 && P.slots[0] === 'sniper' ? 9 : 14));
    recoilBloom = Math.max(0, recoilBloom - dt * .05);
  }
  // 반동 되돌림
  const kp = kickPitch * Math.min(1, dt * 18); P.pitch = clamp(P.pitch + kp, -1.5, 1.5); kickPitch -= kp;
  if (!mouseDown) P.pitch -= 0;
  // 봇
  if (canMove) botThink(dt);
  B.cd -= dt; B.draw -= dt; if (B.rl > 0) { B.rl -= dt; if (B.rl <= 0 && B.rlFor) { B.ammo[B.rlFor] = WEAPONS[B.rlFor].mag; B.rlFor = null; } }
  if (!B.dead) {
    moveEnt(B, dt);
    const hs = Math.hypot(B.vel.x, B.vel.z); if (B.ground && hs > 1) { B.stepT -= dt * hs; if (B.stepT <= 0) { B.stepT = 2.3; if (B.pos.distanceTo(P.pos) < 18) SFX.step(panned(B.pos.x, B.pos.z)); } }
    if (botGunId !== B.slots[B.cur]) buildBotGun();
    animBlocky(B, dt);
  }
  updNades(dt);
  if (!P.dead) { const d = Math.hypot(P.pos.x - B.pos.x, P.pos.z - B.pos.z); if (d < R * 2 && !B.dead) { const nx = (P.pos.x - B.pos.x) / (d || 1), nz_ = (P.pos.z - B.pos.z) / (d || 1); P.pos.x += nx * (R * 2 - d) / 2; P.pos.z += nz_ * (R * 2 - d) / 2; B.pos.x -= nx * (R * 2 - d) / 2; B.pos.z -= nz_ * (R * 2 - d) / 2; } }
  drawHud();
}
function animBlocky(e, dt) {
  const m = e.mesh, u = m.userData; m.position.copy(e.pos); m.rotation.y = e.yaw;
  const hs = Math.hypot(e.vel.x, e.vel.z); e.walk = (e.walk || 0) + dt * hs * 1.9; const sw = Math.sin(e.walk) * Math.min(1, hs / 4) * .7;
  u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
  // 총 든 팔: 앞으로 뻗고 위아래는 시선 따라
  const w = wOf(e);
  if (w.melee) { u.armR.rotation.set(-1.2 + (e.cd > .35 ? -1.2 : 0), 0, 0); u.armL.rotation.set(sw * .6, 0, 0); }
  else { u.armR.rotation.set(-Math.PI / 2 + e.pitch * .9, 0, 0); u.armL.rotation.set(-Math.PI / 2 + e.pitch * .9, .55, 0); }
  u.head.rotation.x = -e.pitch * .6;
  if (!e.ground) { u.legL.rotation.x = .5; u.legR.rotation.x = -.2; }
}
const _cq = new THREE.Euler(0, 0, 0, 'YXZ');
function render(dt) {
  // 카메라
  if (state === 'menu' || state === 'over') {
    const a = now * .12; camera.position.set(Math.sin(a) * 30, 14, Math.cos(a) * 30); camera.lookAt(0, 1, 0); vm.visible = false;
    if (state === 'menu') now += dt || .016;
  } else {
    vm.visible = !P.dead;
    if (P.dead) { camDeath = Math.min(1, camDeath + dt * 1.5); camera.position.set(P.pos.x, P.pos.y + EYE - camDeath * 1.1, P.pos.z); _cq.set(P.pitch - camDeath * .3, P.yaw, camDeath * .4); camera.quaternion.setFromEuler(_cq); }
    else {
      camera.position.set(P.pos.x, P.pos.y + EYE, P.pos.z);
      const sh = shake; shake = Math.max(0, shake - dt * 1.2);
      _cq.set(P.pitch + rnd(-1, 1) * sh * .06, P.yaw + rnd(-1, 1) * sh * .06, 0); camera.quaternion.setFromEuler(_cq);
    }
    const w = wOf(P); const targetFov = 78 + ((w.fov || 78) - 78) * vmAds;
    if (Math.abs(camera.fov - targetFov) > .05) { camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 16); camera.updateProjectionMatrix(); }
    // 손 흔들림·반동·바꾸기
    const id = P.slots[P.cur]; const scoped = id === 'sniper' && vmAds > .9; for (const [k, g] of Object.entries(vmGuns)) g.visible = k === id && k !== 'nade' && !scoped; if (vmArms) vmArms.visible = !scoped;
    vmKick = Math.max(0, vmKick - dt * 9); vmSwitch = Math.max(0, vmSwitch - dt * 4); vmSwing = Math.max(0, vmSwing - dt * 3.2);
    const base = VM_BASE.clone().lerp(VM_ADS, vmAds);
    const bob = Math.sin(vmBob * 2) * .012 * (1 - vmAds * .8), bob2 = Math.abs(Math.cos(vmBob * 2)) * .01 * (1 - vmAds * .8);
    vm.position.set(base.x + bob, base.y - bob2 - vmSwitch * .25, base.z + vmKick * .06);
    vm.rotation.set(vmKick * .12 + vmSwitch * -.6 + (w.melee ? -vmSwing * 1.4 : 0), (w.melee ? vmSwing * .9 : 0), w.melee ? -vmSwing * .6 : 0);
    // 팔: 근접은 방망이 손잡이만
    if (vmArms) { vmArms.userData.L.visible = !w.melee && id !== 'pistol'; if (id === 'pistol') { } }
  }
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const k = f.t / f.life; if (k >= 1) { (f.par || scene).remove(f.o); fx.splice(i, 1); continue; } f.upd && f.upd(f, k, dt); }
  renderer.render(scene, camera);
}

// ───────── 메뉴 ─────────
function drawCards() {
  const el = $('cards'); el.innerHTML = '';
  for (const id of PRIMARIES) {
    const w = WEAPONS[id], c = document.createElement('button'); c.type = 'button'; c.className = 'card' + (id === primary ? ' on' : '');
    c.innerHTML = `${ICON[id]}<div class="nm">${w.name}</div><div class="ds">${w.desc}</div>${['위력', '연사', '사거리'].map((n, i) => `<div class="st"><b>${n}</b><span><i style="width:${w.st[i] * 100}%"></i></span></div>`).join('')}`;
    c.onclick = () => { primary = id; LS.set('prim', id); drawCards(); };
    el.appendChild(c);
  }
  $('diff').querySelectorAll('button').forEach(b => { b.classList.toggle('on', +b.dataset.d === diff); b.onclick = () => { diff = +b.dataset.d; LS.set('diff', diff); drawCards(); }; });
  const rec = LS.get('rec', null); $('rec').textContent = rec ? `전적 ${rec.w}승 ${rec.l}패 · 최고 연승 ${rec.best}` : '';
  if (COARSE) $('help').textContent = '왼쪽을 누르고 밀면 이동, 오른쪽을 끌면 조준. 발사 단추를 누른 채 끌면 쏘면서 조준해요. 아래 오른쪽 무기 칸을 누르면 무기가 바뀌어요.';
}
drawCards();
$('go').onclick = () => startMatch();
$('again').onclick = () => startMatch();
$('tomenu').onclick = () => { $('end').classList.remove('on'); $('menu').classList.add('on'); state = 'menu'; drawCards(); };
let pausedNow = false;
function showPause(on) { pausedNow = on && !COARSE; $('pause').classList.toggle('on', pausedNow); if (on) mouseDown = false; }
$('resume').onclick = () => { showPause(false); cvs.requestPointerLock?.(); };
$('pause').addEventListener('click', e => { if (e.target.id === 'pause' || e.target.closest('.sub')) { showPause(false); cvs.requestPointerLock?.(); } });
$('quit').onclick = () => { showPause(false); state = 'menu'; document.body.classList.remove('ingame'); $('menu').classList.add('on'); clearNades(); drawCards(); };
// 휴대폰은 판 도중 잠깐 멈춤이 없어서, 창을 숨기면 그냥 봇도 같이 멈춤(dt 상한 0.05)
document.addEventListener('visibilitychange', () => { if (document.hidden) mouseDown = false; });

// 사이트(게임 페이지)에서 판 진행을 묻는 창구
window.__cd = { S: () => ({ play: state === 'play' || state === 'count' || state === 'roundEnd', over: state === 'over' }), P, B, get state() { return state; }, start: startMatch, setDiff: d => { diff = d; } };
// 첫 화면 바닥 장면용 봇 하나(메뉴 뒤 배경)
B.mesh = makeBlocky(0xf07a3a, 0x3a3f4a); B.mesh.position.set(0, 2, 0); scene.add(B.mesh);
// 상점 그림 찍기용(#shop&fin=<id>): 결투장 위에 총 하나를 크게 띄운다(playground/shopshots.py → scripts/shop_shots.js)
if (/shop/.test(location.hash)) {
  $('menu').classList.remove('on'); state = 'shop'; B.mesh.visible = false;
  const g = gunMesh('rifle', FINISH[finishId()]); g.scale.setScalar(5.2); g.position.set(0, 4.2, 6); g.rotation.set(.12, Math.PI / 2 + .35, .05); scene.add(g);
  const p2 = gunMesh('pistol', FINISH[finishId()]); p2.scale.setScalar(5.2); p2.position.set(-.6, 2.6, 8.2); p2.rotation.set(0, Math.PI / 2 + .5, 0); scene.add(p2);
  camera.position.set(.4, 4.9, 14.2); camera.lookAt(-.2, 3.7, 6.5); camera.fov = 46; camera.updateProjectionMatrix();
  renderer.setAnimationLoop(() => renderer.render(scene, camera));
} else requestAnimationFrame(loop);
