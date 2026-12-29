/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑: 화면·조작·한 판 흐름. 규칙은 sim.js(고정 틱), 그림은 world.js·figures.js, 효과 fx.js, 소리 audio.js, 글자 화면 ui.js, 순위 rank.js.
import * as THREE from 'three';
import { QS, LOW } from './env.js';
import { makeStage } from './stage.js';
import { buildWorld } from './world.js';
import * as FIG from './figures.js';
import { TIERS, SLOTS, STEP, slotR, slotA, lineA, pathAt, walkR, baseY, WALK_W, angDiff, ANIMAL_SCALE } from './geo.js';
import * as SIM from './sim.js';
import { makeFX, beamGeo, beamY, beamMat, softTex } from './fx.js';
import { S as Snd, unlock, setMuted, isMuted, music, duck, setMusic, musicOn, _dbg as sndDbg } from './audio.js';
import { makeUI } from './ui.js';
import * as RANK from './rank.js';
import { lit } from './mats.js';
import { makeMini } from './mini.js';

const LOAD = window.__load || { set() {}, done() {}, fail() {} };   // 여는 화면(index.html): set(0~1) 막대 · done() 걷기 · fail(글)
LOAD.set(0.3); THREE.DefaultLoadingManager.onProgress = (u, n, all) => LOAD.set(0.3 + 0.45 * n / Math.max(all, 13));
const filesIn = new Promise(r => { THREE.DefaultLoadingManager.onLoad = r; setTimeout(r, 25000); });   // 그림 파일이 다 왔거나 25초가 지남
const canvas = document.getElementById('c');
const st = (() => { try { return makeStage(canvas); } catch (e) { LOAD.fail('이 기기에서는 3D 화면을 열 수 없어요. 다른 브라우저로 열어 보세요.', true); throw e; } })();
const { renderer, scene, camera } = st;
const W = await buildWorld(scene, renderer);
const FX = makeFX(scene, camera, renderer);
const UI = makeUI();
const memo = new Map();   // 저장 칸을 못 쓰는 브라우저에서도 이 창을 닫을 때까지는 기억
const store = { get: k => { try { const v = localStorage.getItem('bg_' + k); if (v !== null) return v; } catch (e) {} return memo.has(k) ? memo.get(k) : null; }, set: (k, v) => { try { localStorage.setItem('bg_' + k, v); memo.delete(k); } catch (e) { memo.set(k, String(v)); } } };

// ── 손 칸에 쓰는 동물 얼굴: 실제 인형을 한 번 찍어 씀(그림체가 섞이지 않게)
function makeIcons() {
  const out = {}, sc = new THREE.Scene(); sc.background = new THREE.Color(0xf3e6c8);
  sc.add(new THREE.HemisphereLight(0xffffff, 0xb79c7c, 2.1)); const dl = new THREE.DirectionalLight(0xfff2dd, 2.4); dl.position.set(1.4, 2.4, 4); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 20); cam.position.set(0.4, 1.9, 2.55); cam.lookAt(0, 0.7, 0);     // 얼굴이 크게(작은 칸에서도 누구인지 보이게)
  const pr = renderer.getPixelRatio(), sh = renderer.shadowMap.enabled; renderer.setPixelRatio(1); renderer.setSize(160, 160, false); renderer.shadowMap.enabled = false;
  for (const k of Object.keys(FIG.KINDS)) { let a; try { a = FIG.makeAnimal(k); } catch (e) { continue; } sc.add(a); a.rotation.y = 0.15; const low = k === 'green'; cam.position.set(0.4, low ? 1.0 : 1.9, low ? 2.8 : 2.55); cam.lookAt(0, low ? 0.6 : 0.7, 0); renderer.render(sc, cam); out[k] = canvas.toDataURL('image/jpeg', 0.85); sc.remove(a); }
  // '다음 떼' 칸에 쓰는 말랑이 얼굴(크림색으로 찍고, 떼 색은 화면에서 곱해 입힘)
  // 몸 모양대로 오리려고 흰 바탕·검은 바탕으로 두 번 찍어 투명한 정도를 셈한다
  const cut = () => { const N = 160, g = document.createElement('canvas'); g.width = g.height = N; const x = g.getContext('2d', { willReadFrequently: true }), grab = c => { sc.background = new THREE.Color(c); renderer.render(sc, cam); x.clearRect(0, 0, N, N); x.drawImage(canvas, 0, 0, N, N); return x.getImageData(0, 0, N, N); }, w = grab(0xffffff), b = grab(0x000000), d = b.data;
    for (let i = 0; i < d.length; i += 4) { const al = 255 - Math.max(0, Math.min(255, w.data[i + 1] - d[i + 1])); for (let q = 0; q < 3; q++) d[i + q] = al ? Math.min(255, d[i + q] * 255 / al) : 0; d[i + 3] = al; } x.putImageData(b, 0, 0); return g; };
  for (const k of Object.keys(FIG.JELLY)) { let a; try { a = FIG.makeJelly(k); } catch (e) { continue; } const z = 1 / (a.userData.size || 0.55); a.scale.setScalar(z * (FIG.isKing(k) ? ['umb', 'hop'].includes(k) ? 0.3 : 0.38 : 0.46)); a.rotation.y = 0.2; sc.add(a); cam.position.set(0.3, 2.1, 2.9); cam.lookAt(0, 0.38, 0); out['j_' + k] = cut(); sc.remove(a); }
  renderer.shadowMap.enabled = sh; renderer.setPixelRatio(pr); st.fit();
  return out;
}
UI.setIcons(makeIcons(), FIG.KINDS);
const mini = makeMini(document.getElementById('g-cv'), FIG.KINDS, FIG.MILK);

// ── 게임 상태 ↔ 그림
let G = null, mode = 'title', kind = 'day', paused = false, acc = 0, rec = null, watch = null, pace = null, tut = null, endT = 0, idleFull = 0;
let emptied = false, go = false;                                   // 첫 손길이 닿기 전에는 판이 흐르지 않는다(첫 합동이 첫 떼에 맞게)
const visRot = TIERS.map(() => 0);               // 그려지는 층 회전(칸 단위, 소수)
const animals = TIERS.map(() => Array(SLOTS).fill(null));
const jellies = new Map();
const V = new THREE.Vector3(), P = {};

// 줄 빛띠(같은 색이 선 줄): 줄마다 층 위에 얇은 빛 판 3장
const lineGlow = [];
for (let m = 0; m < SLOTS; m++) {
  const g = new THREE.Group(); g.rotation.y = -lineA(m); scene.add(g);
  const mat = lit(new THREE.MeshBasicMaterial({ color: 0xffffff, map: softTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  for (let k = 0; k < TIERS.length; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.15), mat); p.rotation.x = -Math.PI / 2; p.position.set(slotR(k) - 0.2, TIERS[k].y + 0.36, 0); p.renderOrder = 3; g.add(p); }
  g.visible = false; lineGlow.push({ g, mat });
}
// 겨눈 줄 미리 보기: 지금 터지면(게이지가 차면·손을 떼면) 빛줄기가 닿을 길 위 자리. 합동 빛띠(fx.js)와 같은 모양·넓이라 '보이는 곳 = 맞는 곳'.
const aimGlow = [2, 3].map(n => {
  const half = SIM.beamHalf(n), g = new THREE.Group(), mat = beamMat(0xffffff, 0, true); g.visible = false; scene.add(g);
  const parts = TIERS.map((_, k) => { const p = new THREE.Mesh(beamGeo(k, half), mat); p.renderOrder = 3; g.add(p); return p; });
  return { n, g, mat, parts, m: -1, lv: 1 };
});
// 체력 띠: 다친 젤리 머리 위. 한 번에 그림(인스턴스)
const BAR_N = 90, barGeo = new THREE.PlaneGeometry(1, 1);
const bars = new THREE.InstancedMesh(barGeo, new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false }), BAR_N * 2);
bars.renderOrder = 6; bars.frustumCulled = false; bars.count = 0; scene.add(bars);
const bM = new THREE.Matrix4(), bS = new THREE.Vector3(), bV = new THREE.Vector3(), cUp = new THREE.Vector3(), cRt = new THREE.Vector3();
// 가려진 말랑이 비쳐 보이기: 벽·다리·꿀단지 뒤에 들어간 부분만 제 색 윤곽으로(깊이가 더 먼 곳 + 스텐실 표가 없는 곳에만 그림)
const xray = (() => {
  const g = FIG.ghostGeo();
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.GreaterDepth, depthWrite: false, toneMapped: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
    // 말랑이 몸 윤곽 그대로 제 색으로 옅게, 눈은 또렷하게: 뒤에 한 마리 있다는 것이 얼룩이 아니라 말랑이로 읽힘
    vertexShader: 'attribute float aV; attribute float aE; varying float vE; varying float vV; varying vec3 vC; varying float vR; void main(){ vV=aV; vE=aE; vC=instanceColor; mat3 q=mat3(modelViewMatrix*instanceMatrix); vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); vec3 n=normalize(q*normal); vR=1.-abs(dot(n,normalize(-p.xyz))); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying float vE; varying float vV; varying vec3 vC; varying float vR; void main(){ float e=smoothstep(.55,.9,vR); vec3 c=vE>1.5?vec3(.03):vE>.5?vec3(1.,.97,.9):vC*mix(1.,.55,e); gl_FragColor=vec4(c,(vE>.5?.8:mix(.42,.7,e))*vV); #include <colorspace_fragment>\n }'.replace(' #include', '\n#include') }), BAR_N);
  g.setAttribute('aV', new THREE.InstancedBufferAttribute(new Float32Array(BAR_N).fill(1), 1)); m.renderOrder = 5; m.frustumCulled = false; m.count = 0; scene.add(m); return m;
})();
// 몸이 얼마나 가려졌나(0~1): 몸의 다섯 점에서 카메라까지 곧은 선이 탑 벽·윗길·동물·꿀단지에 걸리는지 셈. 절반 넘게 가렸을 때만 비쳐 보인다
const SEE = 0.5;   // 말랑이를 가린 동물의 진하기
const HP = [[0, 0.62], [-0.55, 0.5], [0.55, 0.5], [0, 0.25], [0, 0.95]], hv = new THREE.Vector3(), hd = new THREE.Vector3(), aniAt = [], aniOf = [], hidBy = new Map();
function hiddenPart(o, r) {
  let n = 0; hidBy.clear();
  for (const [u, v] of HP) {
    hv.copy(o.position).addScaledVector(cRt, u * r); hv.y += v * r; hd.copy(camera.position).sub(hv).normalize(); let hit = false;
    const at = y => { const s = (y - hv.y) / hd.y, x = hv.x + hd.x * s, z = hv.z + hd.z * s; return [Math.hypot(x, z), Math.atan2(z, x), s]; };
    for (let k = 0; k < TIERS.length && !hit; k++) {
      const top = TIERS[k].y; if (top > hv.y) { const s1 = (top - hv.y) / hd.y, a = hd.x * hd.x + hd.z * hd.z, s = Math.max(0, Math.min(s1, -(hv.x * hd.x + hv.z * hd.z) / a)); if (Math.hypot(hv.x + hd.x * s, hv.z + hd.z * s) < TIERS[k].r) hit = true; }
      if (!hit) { const y = beamY(k, Math.atan2(hv.z, hv.x)) - 0.13; if (y > hv.y + 0.5) { const q = at(y); if (Math.abs(q[0] - walkR(k)) < WALK_W / 2) hit = true; } }
    }
    for (let i = 0; i < aniAt.length && !hit; i++) { const A = aniAt[i], x = A.x - hv.x, y = A.y - hv.y, z = A.z - hv.z, s = x * hd.x + y * hd.y + z * hd.z; if (s > 0 && x * x + y * y + z * z - s * s < A.r * A.r) { hit = true; const a = aniOf[i]; if (a) hidBy.set(a, (hidBy.get(a) || 0) + 1); } }
    if (hit) n++;
  }
  return n / HP.length;
}
const C_BG = new THREE.Color(0x2a1a10), C_HP = new THREE.Color(0xfff0c2);   // 체력 띠는 크림색(빨강·초록은 '약한 색' 뜻으로만 씀)

// 꿀 도둑: 훔친 꿀이 담긴 작은 단지를 머리에 이고, 발밑에 금빛이 깜박인다(색 뜻과 안 섞이게 약한 색이 아닌 금빛만 씀)
const jarParts = (() => {
  const v = L => L.map(p => new THREE.Vector2(...p)), pot = new THREE.LatheGeometry(v([[0, 0], [0.24, 0], [0.36, 0.16], [0.36, 0.34], [0.28, 0.46], [0.33, 0.52], [0.3, 0.55], [0, 0.55]]), 18), hon = new THREE.SphereGeometry(0.29, 16, 10); hon.scale(1, 0.5, 1); hon.translate(0, 0.55, 0);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,110,.95)'); g.addColorStop(0.55, 'rgba(255,186,60,.5)'); g.addColorStop(1, 'rgba(255,170,30,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  return { pot, hon, disc, mp: lit(new THREE.MeshStandardMaterial({ color: 0xb0623a, roughness: 0.75 })), mh: lit(new THREE.MeshStandardMaterial({ color: 0xf2a614, roughness: 0.35, emissive: 0xd06a00, emissiveIntensity: 0.55 })), md: lit(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })) };
})();
function makeJar() {
  const J = jarParts, g = new THREE.Group(), a = new THREE.Mesh(J.pot, J.mp), b = new THREE.Mesh(J.hon, J.mh), d = new THREE.Mesh(J.disc, J.md); a.castShadow = true; d.position.y = 0.1; d.renderOrder = 3; g.add(a, b, d); g.userData = { a, b, d }; return g;
}
// 주간 리그 왕의 몸짓: 우산을 펴기 직전에 떨고, 용수철은 뛰기 직전에 더 웅크린다(언제 터뜨릴지 눈으로 알게)
const kp = {};
// 왕 막대의 오른쪽 글: 지금 터뜨려도 되나 [글, 좋은 때인가]
const kingSay = m => { const D = SIM.MOB[m.type]; if (SIM.hidden(G, m)) return ['굴 속이에요', 0]; return D.horn ? (m.mute > 0 ? ['나팔이 멎었어요', 1] : ['합동으로 멎게!', 0]) : D.umb || D.hop ? (SIM.guarding(m) ? [D.umb ? '막는 중' : '뛰는 중', 0] : ['지금!', 1]) : null; };
function kingPose(m, D, o, t, dt) {
  kp.open = kp.blow = undefined; kp.air = kp.low = 0; kp.mute = kp.warn = false;
  if (D.umb) { const c = m.ct % (D.umb[0] + D.umb[1]); kp.open = c >= D.umb[0] ? 1 : 0; kp.warn = !kp.open && c > D.umb[0] - 0.7; }
  else if (D.horn) { kp.mute = m.mute > 0; const c = m.ct; kp.blow = kp.mute || m.carry ? 0 : c > D.horn[0] - 0.8 ? 0.5 : c < 0.45 && m.blew ? 1 : 0;
    const u = o.userData, s0 = u.s0 || (u.s0 = o.scale.x), to = kp.blow === 0.5 ? 1 + 0.24 * (c - D.horn[0] + 0.8) / 0.8 : 1; u.puff = (u.puff || 1) + (to - (u.puff || 1)) * Math.min(1, dt * (kp.blow === 1 ? 20 : 12)); o.scale.setScalar(s0 * u.puff * (1 - 0.55 * (u.dug || 0))); }   // 불기 전에 숨을 들이켜 부풂
  else { const c = m.ct % (D.hop[0] + D.hop[1]); if (c >= D.hop[0]) { kp.air = Math.max(0.01, (c - D.hop[0]) / D.hop[1]); o.position.y += Math.sin(kp.air * Math.PI) * 2 * (1 - (o.userData.dug || 0)); } else kp.low = Math.max(0, (c - D.hop[0] + 0.7) / 0.7); }
  const dg = o.userData.dug || 0; if (dg > 0.3) kp.open = kp.open === undefined ? kp.open : 0; FIG.poseKing(o, kp, t, dt); o.userData.prop.visible = dg < 0.8;   // 굴 속에서는 우산을 접고, 우산·나팔이 몸과 함께 작아졌다가 안 보임
}
const jType = t => FIG.JELLY[t] ? t : ({ fickle: 'color', boss2b: 'boss' })[t] || 'plain';
const MOB_NAME = { fickle: '변덕 말랑이', boss2b: '쌍둥이 왕' };
// 젤리 몸 색 = 약한 색. 색이 바뀌는 젤리(변덕·무지개 왕)는 바뀌기 0.6초 전부터 다음 색으로 깜박여 미리 알린다.
function shownColor(m, D) {
  const wk = SIM.weakOf(G, m), per = D.rainbow || D.fickle; if (!wk || !per) return wk;
  const left = per - (G.t % per); if (left > 0.6 || ((t * 9) | 0) % 2) return wk;
  const L = SIM.colsOf(G.M); return L[(L.indexOf(wk) + 1) % L.length];
}
function addAnimal(k, j, c) {
  const a = FIG.makeAnimal(FIG.KINDS[c] ? c : 'red'); const ang = slotA(j, 0), r = slotR(k);
  a.position.set(Math.cos(ang) * r, 0.3, Math.sin(ang) * r); a.rotation.y = Math.PI / 2 - ang; a.userData.c = c; a.userData.pop = 1; a.userData.lv = 0;
  W.rims[k].add(a); animals[k][j] = a; return a;
}
// 도둑 표시: 머리 위 꿀단지 딱지(무엇에도 안 가려짐, 화면에서 늘 같은 크기) + 달아나는 쪽을 가리키는 화살표
const pinTex = (() => {
  const mk = f => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; f(cv.getContext('2d')); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; return x; };
  const pin = mk(c => {
    c.fillStyle = '#7a1f0c'; c.beginPath(); c.arc(64, 56, 54, 0, 7); c.fill(); c.beginPath(); c.moveTo(44, 100); c.lineTo(84, 100); c.lineTo(64, 127); c.fill();
    c.fillStyle = '#fff8e6'; c.beginPath(); c.arc(64, 56, 47, 0, 7); c.fill();
    c.fillStyle = '#b0623a'; c.beginPath(); c.moveTo(42, 40); c.bezierCurveTo(22, 62, 34, 88, 48, 90); c.lineTo(80, 90); c.bezierCurveTo(94, 88, 106, 62, 86, 40); c.fill();
    c.fillStyle = '#f7ab16'; c.beginPath(); c.ellipse(64, 38, 27, 12, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(42, 38); c.lineTo(60, 38); c.lineTo(58, 62); c.arc(51, 62, 7, 0, 3.15); c.fill(); c.beginPath(); c.moveTo(66, 38); c.lineTo(82, 38); c.lineTo(80, 52); c.arc(74, 52, 6, 0, 3.15); c.fill();
    c.fillStyle = '#ffe39a'; c.beginPath(); c.ellipse(58, 34, 11, 4, -0.1, 0, 7); c.fill();
  });
  const arr = mk(c => { c.lineJoin = 'round'; c.beginPath(); c.moveTo(30, 18); c.lineTo(108, 64); c.lineTo(30, 110); c.lineTo(50, 64); c.closePath(); c.lineWidth = 16; c.strokeStyle = '#7a1f0c'; c.stroke(); c.fillStyle = '#ffcf4d'; c.fill(); });
  return { pin, arr };
})();
const spr = (map, ord) => { const x = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false })); x.renderOrder = ord; return x; };
const pxSize = p => 2 * Math.tan(camera.fov * Math.PI / 360) * V.copy(p).sub(camera.position).dot(cFw) / innerHeight;   // 그 자리에서 화면 1px 이 세상에서 얼마인가
const cFw = new THREE.Vector3(), pinV = new THREE.Vector3(), pinS = new THREE.Vector3();
function setPin(o, m, r) {
  let q = o.userData.pin; if (!q) { q = o.userData.pin = { p: spr(pinTex.pin, 11), a: spr(pinTex.arr, 10), born: 1 }; q.p.center.set(0.5, 0.02); scene.add(q.p, q.a); }
  q.born = Math.max(0, q.born - 0.05); const px = pxSize(o.position), z = (LOW ? 31 : 36) * (innerHeight > 900 ? 1.25 : 1) * (SIM.MOB[m.type].boss ? 1.35 : 1) * (1 + q.born * 0.8) * px;
  pinV.copy(o.position).addScaledVector(cUp, r * 1.15 + 0.25 + Math.abs(Math.sin(t * 6 + m.id)) * 4 * px); q.p.position.copy(pinV); q.p.scale.set(z, z, 1);
  pathAt(Math.max(0, m.s - 1.2), P); pinS.set(P.x, P.y, P.z).sub(o.position); const dx = pinS.dot(cRt), dy = pinS.dot(cUp), L = Math.hypot(dx, dy) || 1, k = z * 0.78 + Math.sin(t * 8) * 2 * px;
  q.a.material.rotation = Math.atan2(dy, dx); q.a.position.copy(o.position).addScaledVector(cUp, r * 0.5).addScaledVector(cRt, dx / L * k).addScaledVector(cUp, dy / L * k); q.a.scale.set(z * 0.6, z * 0.6, 1);
}
const dropPin = o => { const q = o.userData.pin; if (q) { scene.remove(q.p, q.a); q.p.material.dispose(); q.a.material.dispose(); o.userData.pin = null; } };
const dropJelly = o => { scene.remove(o); dropPin(o); if (o.userData.jar) { scene.remove(o.userData.jar); o.userData.jar = null; } };
function clearBoard() {
  FX.clear();
  for (const [, o] of jellies) dropJelly(o); jellies.clear();
  for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) { if (animals[k][j]) { W.rims[k].remove(animals[k][j]); animals[k][j] = null; } W.setSlot && W.setSlot(k, j, null, 0); }
  bars.count = 0; xray.count = 0; for (const L of lineGlow) L.g.visible = false; for (const S of aimGlow) { S.g.visible = false; S.mat.opacity = 0; S.m = -1; }
}
function syncAnimals(t, dt) {
  for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) {
    const u = G.slots[k][j]; let a = animals[k][j];
    if (u && (!a || a.userData.c !== u.c)) { if (a) W.rims[k].remove(a); a = addAnimal(k, j, u.c); }
    if (!u) { if (a) { W.rims[k].remove(a); animals[k][j] = null; } continue; }
    if (a.userData.lv !== u.lv) { a.userData.lv = u.lv; FIG.setAnimalLevel && FIG.setAnimalLevel(a, u.lv); a.userData.pop = 1; }
    a.userData.pop = Math.max(0, a.userData.pop - dt * 2.6);
    const pop = a.userData.pop, s = ANIMAL_SCALE * (1 + u.lv * 0.07) * (1 + Math.sin(pop * Math.PI) * 0.3);
    a.scale.setScalar(s);
    // 보는 쪽: 쏜 지 얼마 안 됐으면 그 말랑이 쪽, 아니면 바깥쪽(화면에서 완전히 등지지는 않게 126°까지만)
    const rim = -visRot[k] * STEP, ud = a.userData; ud.aimT = Math.max(0, (ud.aimT || 0) - dt);
    let yw = angDiff(Math.PI / 2 - slotA(j, 0) + rim, 0); yw = ud.aimT > 0 ? ud.aimY : Math.sign(yw) * Math.min(2.2, Math.abs(yw));
    a.rotation.y += angDiff(yw - rim, a.rotation.y) * Math.min(1, dt * (ud.aimT > 0 ? 12 : 5));
    FIG.animateAnimal(a, t, u.shot, u.cheer);
  }
}
function syncJellies(t, dt, lead) {
  const seen = new Set(); let nb = 0, nx = 0, boss = null; cUp.set(0, 1, 0).applyQuaternion(camera.quaternion); cRt.set(1, 0, 0).applyQuaternion(camera.quaternion); cFw.set(0, 0, -1).applyQuaternion(camera.quaternion);
  { let i = 0; const push = r => { const A = aniAt[i++] || (aniAt[i - 1] = new THREE.Vector3()); A.copy(V); A.r = r; };
    for (const row of animals) for (const a of row) if (a) { a.getWorldPosition(V); V.y += 0.55 * ANIMAL_SCALE; aniOf[i] = aniOf[i + 1] = a; a.userData.seeTo = 1; push(0.42 * ANIMAL_SCALE); V.y += 0.6 * ANIMAL_SCALE; push(0.36 * ANIMAL_SCALE); }
    V.copy(W.pot.position); V.y += 0.85; aniOf[i] = null; push(1.05); aniAt.length = i; }
  const pinS2 = G.mobs.filter(m => m.carry && !m.dead).map(m => m.s).sort((a, b) => a - b)[1] ?? Infinity;   // 동그란 꿀 표시는 달아나기 직전인 둘에게만(나머지는 머리 위 단지로 보임)
  for (const m of G.mobs) {
    if (m.dead) continue; seen.add(m.id);
    const D = SIM.MOB[m.type]; let o = jellies.get(m.id);
    if (!o) {
      o = FIG.makeJelly(jType(m.type)); const want = D.r * (m.mini ? 0.9 : D.boss ? 1.22 : 1) / (o.userData.size || D.r); if (Math.abs(want - 1) > 0.02) o.scale.setScalar(want);
      o.userData.hex = -1; o.userData.wk = undefined; o.userData.flash = 0; o.userData.shell = true; scene.add(o); jellies.set(m.id, o); o.userData.born = 1;
    }
    const still = m.stunT > 0, sp = still ? 0 : m.spd * (m.slowT > 0 ? 1 - m.slow : 1);
    pathAt(m.s + sp * lead * (m.carry ? -SIM.thiefSpd(m) : 1), P); if (m.carry) P.dir += Math.PI; o.position.set(P.x, P.y, P.z);
    if (!D.boss) { const q = (m.id % 2 ? 0.16 : -0.16) / Math.hypot(P.x, P.z); o.position.x += P.x * q; o.position.z += P.z * q; }   // 그림만 안팎으로 조금 엇갈려 줄지어 가도 한 덩어리로 안 보이게
    { const yw = faceYaw(m.type, Math.PI / 2 - P.dir); o.rotation.y = o.userData.born === 1 ? yw : o.rotation.y + angDiff(yw, o.rotation.y) * Math.min(1, dt * 9); }
    if (m.carry && !o.userData.jar) { o.userData.jar = makeJar(); scene.add(o.userData.jar); }
    if (o.userData.jar) {
      const J = o.userData.jar, r = D.r * (m.mini ? 0.78 : 1), z = Math.min(1.5, 0.75 + m.carry * 0.14) * (D.boss ? 1.25 : 1), hop = Math.abs(Math.sin(t * 9 + m.id)) * 0.14, q = 1 + Math.sin(t * 8) * 0.12;
      J.position.set(o.position.x, o.position.y, o.position.z); J.userData.a.position.y = J.userData.b.position.y = r * 1.12 + hop; J.userData.a.scale.setScalar(z); J.userData.b.scale.setScalar(z); J.userData.a.rotation.z = J.userData.b.rotation.z = Math.sin(t * 7 + m.id) * 0.16; J.userData.d.scale.setScalar((r * 3.4 + 0.9) * q); if (m.s <= pinS2) setPin(o, m, r); else dropPin(o);
    }
    const wk = SIM.weakOf(G, m), sc = shownColor(m, D), hex = sc ? FIG.KINDS[sc].color : FIG.JELLY[o.userData.type].color;
    if (o.userData.wk !== undefined && o.userData.wk !== wk) o.userData.flash = 1;      // 약한 색이 바뀌는 순간 움찔
    o.userData.wk = wk;
    if (o.userData.hex !== hex) { o.userData.hex = hex; FIG.setJellyColor(o, hex); }
    if (o.userData.shell && !m.shell && D.shell) { o.userData.shell = false; FIG.setJellyCracked && FIG.setJellyCracked(o, true); }
    o.userData.flash = Math.max(0, o.userData.flash - dt * 4);
    FIG.animateJelly(o, t, still ? 0.15 : m.slowT > 0 ? 0.55 : 1, Math.max(m.hit, o.userData.flash * 0.6));
    if (D.boss) { const u = o.userData, dug = SIM.hidden(G, m); u.s0 = u.s0 || o.scale.x; u.dug = u.dug === undefined ? +dug : u.dug + ((dug ? 1 : 0) - u.dug) * Math.min(1, dt * 9); if (u.dug > 0.002 || u.wasDug) o.scale.setScalar(u.s0 * (1 - 0.55 * u.dug)); u.wasDug = u.dug > 0.002; }   // 굴에는 몸을 움츠려 쏙 들어가고, 나오면서 다시 부풂
    if (o.userData.prop) kingPose(m, D, o, t, dt);
    if (o.userData.born > 0) { o.userData.born = Math.max(0, o.userData.born - dt * 3); }
    if (D.boss && (!boss || m.s > boss.s)) boss = m;
    if (nx < BAR_N && (m.s < 3.5 || m.s > 7.5)) {   // 다리 들머리는 몸이 다 보이는 곳이라 비침을 끔
       const dug = SIM.hidden(G, m), h0 = dug ? 1 : hiddenPart(o, D.r), hp = D.boss && !dug ? (hidBy.size ? 0 : h0) : [...hidBy.keys()].some(a => a.userData.keep) ? 0 : h0; for (const [a, c] of hidBy) { if (D.boss) a.userData.solid = 1; else if (hp >= 0.6 && c >= 2) a.userData.seeTo = SEE; } if (o.userData.prop && !dug) o.userData.xv = 0; const vis = o.userData.xv = (o.userData.xv || 0) + ((hp >= 0.6 ? 1 : 0) - (o.userData.xv || 0)) * Math.min(1, dt * 10); if (vis > 0.03) {
       xray.geometry.attributes.aV.setX(nx, vis); const q = o.userData.uK, r = o.scale.x * o.userData.size * 0.98; V.copy(o.position); V.y += q.z * r; bM.compose(V, o.quaternion, bS.set(r * q.x, r * q.y, r * q.x)); xray.setMatrixAt(nx, bM); xray.setColorAt(nx++, o.userData.mat.color); } }
    const f = m.hp / m.max;
    if (f < 0.995 && !SIM.hidden(G, m) && nb < BAR_N && !D.boss && mode !== 'title') {
      const w = Math.max(0.8, D.r * 1.7), h = 0.13, up = D.r * 1.15 + 0.2;    // 화면 위쪽으로 띄움(내려다보는 각이 커서 세상 위쪽으로 띄우면 얼굴을 가림)
      bV.set(P.x, P.y + D.r * 0.7, P.z).addScaledVector(cUp, up); V.copy(bV);
      bS.set(w + 0.06, h + 0.06, 1); bM.compose(V, camera.quaternion, bS); bars.setMatrixAt(nb * 2, bM); bars.setColorAt(nb * 2, C_BG);
      V.copy(bV).addScaledVector(cRt, -(1 - f) * w / 2);
      bS.set(Math.max(0.02, w * f), h, 1); bM.compose(V, camera.quaternion, bS); bars.setMatrixAt(nb * 2 + 1, bM); bars.setColorAt(nb * 2 + 1, C_HP);
      nb++;
    }
  }
  for (const row of animals) for (const a of row) if (a) { const u = a.userData; u.keep = u.solid; if (u.solid) { u.seeTo = 1; u.solid = 0; }   // 왕을 가린 동물은 옅게 하지 않음: 왕은 커서 늘 보이고, 옅은 얼굴에 왕 눈이 겹쳐 외눈처럼 보였음
    const v = u.see + (u.seeTo - u.see) * Math.min(1, dt * 7); if (v !== u.see) FIG.setAnimalSee(a, Math.abs(v - u.seeTo) < 0.01 ? u.seeTo : v); }
  xray.count = nx; if (nx) { xray.instanceMatrix.needsUpdate = xray.geometry.attributes.aV.needsUpdate = true; if (xray.instanceColor) xray.instanceColor.needsUpdate = true; }
  bars.count = nb * 2; if (nb) { bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true; }
  for (const [id, o] of jellies) if (!seen.has(id)) { dropJelly(o); jellies.delete(id); }
  if (mode !== 'title') UI.boss(boss ? { say: kingSay(boss), name: boss.carry ? '꿀 훔친 왕!' : SIM.KINGS[boss.type] ? (boss.mini ? '꼬마 ' : '') + SIM.KINGS[boss.type].name : boss.mini ? '꼬마 왕' : MOB_NAME[boss.type] || (FIG.JELLY[boss.type] || FIG.JELLY.boss).name, f: boss.hp / boss.max, weak: SIM.weakOf(G, boss), twin: boss.type === 'boss2' ? boss.twin : null } : null);
}
// 말랑이가 도는 방향: 꼬리(날쌘)·방패가 있는 것은 가는 쪽 그대로. 나머지는 얼굴이 늘 화면 쪽에서 보이게 고개를 돌린다.
// (가는 쪽이 화면에서 100° 안이면 조금 덜 돌리고, 그보다 뒤를 보게 되면 서서히 이쪽을 돌아봄 → 탑 왼쪽 길에서 천천히 돌아서며 끊김 없음)
const TRUE_YAW = { fast: 1, shield: 1 };
function faceYaw(type, yaw) {
  if (TRUE_YAW[type]) return yaw;
  const y = angDiff(yaw, 0), a = Math.abs(y), Y0 = 1.75; return Math.sign(y) * (a <= Y0 ? a * 0.72 : 0.72 * Y0 * (Math.PI - a) / (Math.PI - Y0));
}
const slotWorld = (k, j, out) => { const a = slotA(j, visRot[k]); return out.set(Math.cos(a) * slotR(k), TIERS[k].y + 0.3, Math.sin(a) * slotR(k)); };
const toScreen = v => { V.copy(v).project(camera); return { x: ((mir ? -V.x : V.x) * 0.5 + 0.5) * innerWidth, y: (-V.y * 0.5 + 0.5) * innerHeight }; };

const panOf = p => (p.x * cRt.x + p.z * cRt.z) / (mir ? -16 : 16);   // 소리가 나는 쪽(화면 왼쪽·오른쪽)
function handleEvents() {
  let king = null, fl = 0;
  for (const e of G.ev) {
    switch (e.e) {
      case 'shot': { const a = animals[e.k][e.j]; if (a) { a.userData.aimY = Math.atan2(e.tx - e.x, e.tz - e.z); a.userData.aimT = 1.1; } FX.shot(e); if ((G.tick + e.k * 7 + e.j) % 3 === 0) Snd.shot(e.c, panOf(e)); break; }
      case 'die': {
        const o = jellies.get(e.id), big = SIM.MOB[e.type].boss; const col = o && o.userData.mat ? o.userData.mat.color.getHex() : 0x7fd36a;
        if (e.by && !big) { FX.fling(V.set(e.x, e.y, e.z), col, SIM.MOB[e.type].r, e.by); if (fl++ < (LOW ? 5 : 9)) FX.splat(V, col, SIM.MOB[e.type].r * 0.7); } else FX.splat(V.set(e.x, e.y, e.z), col, SIM.MOB[e.type].r * (big ? 1.6 : 1));
        Snd.pop(big || e.type === 'fat', panOf(e));
        if (big) {
          FX.shake = Math.max(FX.shake, 1); buzz(80); FX.boom(V.set(e.x, e.y, e.z), col, e.mini ? 4.6 : 7); for (let i = 0; i < 3; i++) FX.splat(V.set(e.x + (i - 1) * 0.9, e.y + 0.5, e.z), i === 1 ? 0xffd34a : col, 0.9);
          if (e.type === 'boss3') [0xff5a4a, 0xffb02e, 0x4fc25a, 0x3f8dff, 0xa35be0].forEach((c, i) => FX.splat(V.set(e.x + Math.cos(i * 1.26) * 1.3, e.y + 0.7, e.z + Math.sin(i * 1.26) * 1.3), c, 0.8));   // 무지개 왕은 여러 색으로 터짐
          if (e.type === 'boss2') UI.toast('둘로 갈라졌어요!', 'gold');
          else if (e.type !== 'boss2b' || !G.mobs.some(m => !m.dead && m.type === 'boss2b')) { king = e; if (mode === 'play') FX.stop = 0.4; const K = SIM.KINGS[e.type], nm = K ? (e.mini ? '꼬마 ' : '') + K.name : e.mini ? '꼬마 왕' : { boss2b: '쌍둥이 왕', boss3: '무지개 왕' }[e.type] || '왕', top = !e.carry && e.s > SIM.PATH_LEN * 0.85; UI.king(top ? '꼭대기 앞에서 막았다!' : e.carry ? '꿀 훔친 왕을 잡았다!' : `${nm}을 막았다!`, top ? `${nm}이 꿀단지 코앞까지 왔었어요` : G.wave >= 10 ? '' : '이대로 왕을 또 막아 봐요'); Snd.clear(); FX.lvup(V.set(e.x, e.y + 0.4, e.z), 0xffc93c); }
        }
        break;
      }
      case 'combo': {
        FX.combo(e.A, e.color, e.n, FIG.KINDS[e.color].light, SIM.beamHalf(e.n, e.lv), e.lv); if (e.lv >= 2 && e.hits > e.bad) FX.punch = e.lv >= 3 ? 1 : 0.55; Snd.combo(e); if (!king) UI.combo(e); if (!tut) UI.streak(e.streak, e.was);
        if (e.was >= 3 && !e.streak) Snd.lose(); buzz(e.n >= 3 ? 35 : 18); if (mode === 'play' && e.hits >= 3 && !king) FX.stop = [0, 0.05, 0.1, 0.17][e.lv];
        else if (!tut && e.hits && e.bad >= e.hits && !e.guard) UI.toast('색 말랑이는 같은 색 줄에 약해요', 'dim', 3);
        idleFull = 0; if (!tut && e.hits > e.bad) clacks++; if (tut && e.hits > e.bad) tut.hit = 1;
        break;
      }
      case 'weak': Snd.weak(); if (!tut) UI.toast('게이지가 한 칸 차면 터져요', 'dim', 2); break;
      case 'rot': Snd.rot(e.k, drag && drag.k === e.k ? (drag.x / innerWidth - 0.5) * 0.8 : 0); buzz(6); break;
      case 'place': { slotWorld(e.k, e.j, V); Snd.place(panOf(V)); FX.puff(slotWorld(e.k, e.j, V), FIG.KINDS[e.c].light); if (tut && tut.step === 2) tutNext(3); break; }
      case 'lvup': { Snd.merge(); FX.lvup(slotWorld(e.k, e.j, V), 0xffe08a); UI.toast(e.lv === 2 ? '3단! 다 자랐어요' : '2단으로 자랐어요', 'gold'); break; }
      case 'honey': Snd.honey(); FX.lvup(V.copy(W.pot.position).setY(W.pot.position.y + 0.6), 0xffc93c); UI.honey(); if (!king) UI.toast(`꿀을 ${e.n}개 얻었어요!`, 'gold'); break;
      case 'steal': FX.steal(W.pot.position); Snd.steal(); W.pot.userData.shake = 1; UI.hurt(); buzz(40); if (G.honey <= 0 && !emptied) { emptied = true; UI.banner('꿀단지가 비었어요!', '도둑을 잡으면 되찾아요', 0, 'low'); } else if (G.honey <= 0) UI.toast('단지가 비었어요! 도둑을 잡아요', 'warn'); else if (mode === 'play' && !tut && !thiefTip && +(store.get('thf') || 0) < 3) { const n = +(store.get('thf') || 0); store.set('thf', String(n + 1)); thiefTip = { id: e.id, t: n ? 1.1 : 0 }; FX.stop = n ? 0.5 : 1.1; } else UI.toast('꿀 도둑이다! 달아나기 전에 잡아요', 'warn', 4); break;
      case 'save': Snd.honey(); FX.save(e, W.pot.position, e.n); UI.honey(); if (!king) UI.toast(`꿀 ${e.n}개를 되찾았어요!`, 'gold'); break;
      case 'gone': Snd.lose(); UI.toast(`꿀 ${e.n}개를 들고 달아났어요`, 'bad'); buzz(60); break;
      case 'block': if ((G.tick & 3) === 0) Snd.block(); break;
      case 'crack': Snd.crack(e.x === undefined ? 0 : panOf(e)); break;
      case 'wave': song(); if (G.mobs.some(m => !m.dead && !m.carry && SIM.MOB[m.type].boss && m.s > SIM.PATH_LEN * 0.7)) {   // 왕이 꼭대기에 다 왔으면 큰 글자로 그 자리를 덮지 않음
          if (e.boss) Snd.boss(); else Snd.wave(); UI.toast(e.boss ? `${e.n}단계, 왕이 또 와요!` : NEW_AT[e.n] ? `${e.n}단계, ${NEW_AT[e.n]}` : `${e.n}단계`, e.boss ? 'warn' : 'dim');
        } else if (e.boss) { Snd.boss(); const K = SIM.KINGS[G.M.king]; UI.banner(`${e.n}단계`, K && (e.boss === 'mini' || e.boss === G.M.king) ? `${e.boss === 'mini' ? '꼬마 ' : ''}${K.name}! ${K.desc}` : { mini: '꼬마 왕이 와요', boss: '왕 말랑이가 와요', boss2: '쌍둥이 왕이 와요', boss3: '무지개 왕이 와요' }[e.boss] || '왕이 와요'); } else { Snd.wave(); if (NEW_AT[e.n] || e.n < 3) UI.banner(`${e.n}단계`, NEW_AT[e.n] || ''); } break;
      case 'horn': { const m = G.mobs.find(x => x.id === e.id); if (m) m.blew = 1; Snd.horn(panOf(e)); FX.puff(V.set(e.x, e.y + 0.9, e.z), 0xf0e2bf); FX.lvup(V.set(e.x, e.y + 0.4, e.z), 0xf0e2bf); break; }
      case 'gift': Snd.gift(); if (e.bonus) UI.toast(e.c === 'purple' ? '보라 부엉이가 왔어요! 어느 색 줄에도 껴요' : '분홍 토끼가 왔어요! 어느 색 줄에도 껴요', 'gold'); break;
      case 'clear': if (e.n % 5 === 0) Snd.clear(); break;
      case 'over': Snd.over(e.win); break;
    }
  }
  G.ev.length = 0;
}
const NEW_AT = { 3: '빨간 말랑이: 빨간 줄에 약해요', 4: '날쌘 말랑이: 빨라요', 6: '방패 말랑이: 합동은 방패를 뚫어요', 7: '뚱 말랑이: 튼튼해요', 8: '변덕 말랑이: 색이 자꾸 바뀌어요', 9: '쌍둥이 말랑이: 터지면 둘', 12: '사탕껍질 말랑이: 합동으로 깨요', 14: '꿀방울 말랑이: 둘레를 되살려요' };
const buzz = ms => { try { if (LOW && navigator.vibrate && !isMuted()) navigator.vibrate(ms); } catch (e) {} };

// ── 입력: 층을 잡고 끌면 돌아감(손가락을 그대로 따라오고 놓으면 가까운 칸에 딸깍) / 빈 자리를 톡 누르면 앉힘 / 휠·키보드
// 규칙 3판: 잡고 있는 동안에는 합동이 터지지 않고(hold), 손을 떼면 손가락에서 가장 가까운 새 줄(aim)이 터진다.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function setRay(cx, cy) { if (mir) cx = innerWidth - cx; ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); }
function pick(cx, cy) {   // 누른 곳이 어느 층인가(윗면·옆면 모두)
  setRay(cx, cy); const o = ray.ray.origin, d = ray.ray.direction; let best = -1, bt = Infinity;
  for (let k = 0; k < TIERS.length; k++) {
    const R = k === 0 ? walkR(0) + WALK_W / 2 + 0.4 : TIERS[k].r + 0.15, y0 = baseY(k), y1 = TIERS[k].y + 0.35;
    if (d.y < 0) { const t = (y1 - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t; if (t > 0 && x * x + z * z <= R * R && t < bt) { bt = t; best = k; } }
    const a = d.x * d.x + d.z * d.z, b = 2 * (o.x * d.x + o.z * d.z), c = o.x * o.x + o.z * o.z - R * R, D = b * b - 4 * a * c;
    if (D > 0 && a > 1e-9) { const t = (-b - Math.sqrt(D)) / (2 * a), y = o.y + d.y * t; if (t > 0 && y >= y0 && y <= y1 && t < bt) { bt = t; best = k; } }
  }
  return best;
}
function angleAt(cx, cy, k) { setRay(cx, cy); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -1e-4) return null; const t = (TIERS[k].y + 0.3 - o.y) / d.y; return Math.atan2(o.z + d.z * t, o.x + d.x * t); }
const lineNear = a => (a === null ? -1 : ((Math.round((a - lineA(0)) / STEP) % SLOTS) + SLOTS) % SLOTS);   // 그 각도에서 가장 가까운 줄(0~5)
let clacks = 0;   // 스스로 터뜨린 합동 수: 다섯 번이면 '뺐다가 다시' 도움말을 그만 보여 줌
let nextT = 0;
let drag = null, selTier = 1, kHold = false, kAim = -1;   // kAim = 키보드(Q·E)로 겨눈 줄
const canPlay = () => mode === 'play' && G && !G.over && !paused;
// 화면에서 가장 가까운 자리 [층, 자리, 거리]. 층 밖을 살짝 빗나가게 눌러도(가로 화면의 맨 뒤 자리) 그 층을 잡은 것으로 본다
function nearSlot(cx, cy) {
  let best = null, bd = Math.max(46, innerWidth * 0.075); const w = new THREE.Vector3();
  for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) { const s = toScreen(slotWorld(k, j, w).setY(TIERS[k].y + 0.9)), d = Math.hypot(s.x - cx, s.y - cy); if (d <= bd) { bd = d; best = { k, j }; } }
  return best;
}
const grab = (cx, cy) => { const k = pick(cx, cy); if (k >= 0) return k; const n = nearSlot(cx, cy); return n ? n.k : -1; };
function doRot(k, d, h = -1) { if (canPlay()) SIM.input(G, { type: 'rot', k, d, h }); }
function holdOn() { if (drag && !drag.held && canPlay()) { drag.held = true; SIM.input(G, { type: 'hold', on: 1, h: drag.h }); } }
function dropDrag() {      // 잡은 손을 놓음(멈춤·탭 숨김·손가락 놓침 때도 꼭 불러 '잡은 채'로 남지 않게)
  const d = drag; drag = null; if (d && d.held && G && mode === 'play' && !G.over) SIM.input(G, { type: 'hold', on: 0, h: d.h });
  return d;
}
canvas.addEventListener('pointerdown', e => {
  unlock(); if (!canPlay() || drag) return;
  const k = grab(e.clientX, e.clientY); if (k < 0) return;
  const a = angleAt(e.clientX, e.clientY, k); if (a === null) return;
  drag = { id: e.pointerId, k, last: a, acc: 0, sent: 0, base: G.rot[k], x: e.clientX, y: e.clientY, moved: 0, t0: performance.now(), held: false, h: lineNear(a) };
  selTier = k; kAim = -1; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
});
canvas.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
  const a = angleAt(e.clientX, e.clientY, drag.k); if (a === null) return;
  drag.acc += angDiff(a, drag.last); drag.last = a; drag.h = lineNear(a);
  if (drag.moved < 9) return;                    // 여기까지는 '톡'일 수 있음
  const steps = Math.round(drag.acc / STEP);
  while (drag.sent !== steps) {                   // 첫 칸은 '잡으면서 돌리기' 한 줄로 기록(끌기 한 번 = 기록 두 줄)
    const d = steps > drag.sent ? 1 : -1; drag.sent += d; if (!canPlay()) continue;
    SIM.input(G, { type: 'rot', k: drag.k, d, h: drag.h, on: !drag.held }); drag.held = true;
  }
});
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (e.type === 'pointerup') { const a = angleAt(e.clientX, e.clientY, drag.k); if (a !== null) drag.h = lineNear(a); }
  const d = dropDrag();
  if (e.type === 'pointerup' && d.moved < 9 && performance.now() - d.t0 < 450) tapAt(e.clientX, e.clientY);
};
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag); canvas.addEventListener('lostpointercapture', endDrag);
addEventListener('blur', () => { dropDrag(); kHold = false; setTimeout(() => { if (!document.hasFocus() && mode === 'play' && !paused && G && !G.over) togglePause(true); }, 300); });   // 알림창·다른 창으로 넘어가도 멈춤
canvas.addEventListener('wheel', e => { if (!canPlay()) return; const k = pick(e.clientX, e.clientY); if (k < 0) return; e.preventDefault(); selTier = k; doRot(k, (e.deltaY > 0) !== mir ? 1 : -1, lineNear(angleAt(e.clientX, e.clientY, k))); }, { passive: false });
function tapAt(cx, cy) {   // 가장 가까운 자리(화면 거리)
  if (!canPlay()) return;
  const best = nearSlot(cx, cy); if (!best) return;
  if (G.slots[best.k][best.j]) { if (G.hand.length) UI.toast('빈 자리를 눌러요', 'dim'); return; }
  if (!G.hand.length) { UI.toast(G.placed >= 16 && !G.bonus.length ? '왕을 막으면 새 친구가 와요' : '새 동물이 오면 앉힐 수 있어요', 'dim'); return; }
  SIM.input(G, { type: 'place', k: best.k, j: best.j });
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') { if (mode === 'play') togglePause(); return; }
  if (!canPlay()) return;
  if (k === ' ') { if (!e.repeat && !kHold && !drag) { kHold = true; SIM.input(G, { type: 'hold', on: 1, h: kAim }); } }   // 스페이스를 누르고 있는 동안 = 잡고 있기
  else if (k === '1' || k === '2' || k === '3') selTier = +k - 1;
  else if (k === 'arrowup' || k === 'w') selTier = Math.min(TIERS.length - 1, selTier + 1);
  else if (k === 'arrowdown' || k === 's') selTier = Math.max(0, selTier - 1);
  else if (k === 'arrowleft' || k === 'a') doRot(selTier, mir ? -1 : 1, kAim);
  else if (k === 'arrowright' || k === 'd') doRot(selTier, mir ? 1 : -1, kAim);
  else if (k === 'q' || k === 'e') { if (kAim < 0) kAim = G.aim >= 0 ? G.aim : 1; else kAim = (kAim + ((k === 'q') !== mir ? 1 : SLOTS - 1)) % SLOTS; G.aim === kAim || SIM.input(G, { type: 'hold', on: G.hold ? 1 : 0, h: kAim }); }   // 겨눌 줄 옮기기
  else return;
  e.preventDefault();
});
addEventListener('keyup', e => { if (e.key === ' ' && kHold) { kHold = false; if (G && mode === 'play' && !G.over) SIM.input(G, { type: 'hold', on: 0, h: kAim }); } });

// ── 처음 하는 사람 길잡이(네 걸음, 30초 안): ① 가운데 층을 쓸어 여우 둘을 한 줄로 → 게이지가 차면 합동 ② 새 여우를 꼭대기 층에 톡 ③ 말랑이 떼가 줄에 다가올 때 꼭대기 층을 쓸어 셋을 한 줄로 → 큰 합동
const lineOf = (k, j) => ((j + G.rot[k]) % SLOTS + SLOTS) % SLOTS, redAt = k => G.slots[k].findIndex(u => u && u.c === 'red');
const stepTo = (from, to) => { let d = ((to - from) % SLOTS + SLOTS) % SLOTS; if (d > SLOTS / 2) d -= SLOTS; return d; };
const anchor = (k, m, w) => { const a = lineA(m); return toScreen(w.set(Math.cos(a) * slotR(k), TIERS[k].y + 1.0, Math.sin(a) * slotR(k))); };
const anyLine = () => { for (let m = 0; m < SLOTS; m++) if (SIM.comboOf(G, m)) return true; return false; };
// tau 초 뒤에 줄 m 의 빛줄기(반폭 half) 안에 들어와 있을 말랑이 수
function comingTo(m, half, tau) {
  const A = lineA(m); let n = 0;
  for (const mob of G.mobs) { if (mob.dead) continue; pathAt(mob.s + mob.spd * tau, P); if (!P.out && Math.abs(angDiff(P.a, A)) <= half) n++; }
  return n;
}
// 도둑 m 이 곧 지날 자리에, 층 하나를 한 칸 쓸어서 새로 세울 수 있는 줄 {k, d, line}. 없으면 null
function catchPlan(m) {
  pathAt(m.s + m.spd * 1.5, P); if (P.out) return null; const line = lineNear(P.a), old = G.lines[line]; let best = null;
  for (let k = 0; k < TIERS.length; k++) for (const d of [1, -1]) {
    const r0 = G.rot[k]; G.rot[k] = ((r0 + d) % SLOTS + SLOTS) % SLOTS; const c = SIM.comboOf(G, line); G.rot[k] = r0;
    if (c && SIM.isFresh(c, old) && (!best || c.n > best.n)) best = { k, d, line, n: c.n, r0 };
  }
  return best;
}
// 처음 보는 도둑: 잠깐 멈추고 그 도둑을 동그라미로 짚어 준다. 세 번째 도둑까지는 어느 층을 쓸면 되는지도 손가락으로 보여 줌(기기에서 세 번만)
let thiefTip = null; const TV1 = new THREE.Vector3(), TV2 = new THREE.Vector3();
function tipUpdate(dt) {
  if (!thiefTip) return; thiefTip.t += dt; const m = G.mobs.find(x => x.id === thiefTip.id && !x.dead && x.carry);
  if (!m || thiefTip.t > 5.5 || mode !== 'play') { thiefTip = null; UI.ring(null); if (!tut) UI.hint(null); return; }
  const o = jellies.get(m.id); if (o) UI.ring(toScreen(o.position));
  if (thiefTip.t < 1.1) { UI.hint({ text: '꿀을 훔쳐 내려가요!' }); return; }
  let p = thiefTip.plan; if (p && G.rot[p.k] !== p.r0) { UI.hint({ text: G.gauge >= 1 ? '잘했어요!' : '좋아요! 게이지가 차면 터져요' }); return; }
  if (!p || thiefTip.t > p.at + 1.3) { p = thiefTip.plan = catchPlan(m); if (p) p.at = thiefTip.t; }
  UI.hint(p ? { text: '이 층을 쓸면 도둑 앞에 줄이 서요', from: anchor(p.k, ((p.line - p.d) % SLOTS + SLOTS) % SLOTS, TV1), to: anchor(p.k, p.line, TV2) } : { text: '내려가는 길 앞에 줄을 맞춰 잡아요' });
}
function tutNext(step) { if (!tut) return; tut.step = step; tut.t = tut.hit = 0; tut.c = G.combos; tut.out = false; if (step >= 5) { store.set('tut', '1'); UI.hint(null); tut = null; if (rec.kind === 'week' && !G.over) UI.banner(G.M.name, G.M.desc); } }
function tutUpdate(dt) {
  UI.trayMute(!!tut && tut.step === 0); if (!tut) return; tut.t += dt; if (go) tut.all = (tut.all || 0) + dt; const w = new THREE.Vector3();
  if (tut.all > 75 || G.over) return tutNext(5);
  // 걸음은 판의 상태로 넘긴다(사건을 놓쳐도 멈추지 않게): 첫 합동이 터지면 ②, 꼭대기 층에 앉히면 ③, 그 뒤 합동이 한 번 더 터지면 끝
  if (tut.step === 0 && G.combos > 0) tutNext(2);
  else if (tut.step === 3 && G.combos > tut.c) tutNext(4);
  else if (tut.step === 4 && G.combos > tut.c) { if (tut.hit) UI.toast('바로 그거예요! 많이 모일 때 터뜨려요', 'gold'); return tutNext(5); }
  const j0 = redAt(0), j1 = redAt(1), j2 = redAt(2);
  if (tut.step === 0) {
    if (j0 < 0 || j1 < 0) return tutNext(5);
    const m0 = lineOf(0, j0), m1 = lineOf(1, j1), d = stepTo(m1, m0);
    if (d === 0) { UI.hint({ text: G.gauge < 1 ? '좋아요! 게이지가 차면 터져요' : '같은 색이 한 줄이면 합동!' }); return; }
    UI.hint({ text: '가운데 층을 쓸어서 여우 둘을 한 줄로!', from: anchor(1, m1, w), to: anchor(1, (m1 + Math.sign(d) + SLOTS) % SLOTS, new THREE.Vector3()) });
  } else if (tut.step === 2) {
    if (j2 >= 0 || !G.hand.length) return tutNext(3);
    if (tut.t < 1.9) { UI.hint(null); return; }   // 첫 '합동!' 글자를 말풍선이 덮지 않게
    const m = j0 >= 0 ? lineOf(0, j0) : 0; let tm = (m + 1) % SLOTS; const jj = ((tm - G.rot[2]) % SLOTS + SLOTS) % SLOTS;
    UI.hint({ text: '새 친구를 꼭대기 층 빈 자리에 톡!', at: G.slots[2][jj] ? null : anchor(2, tm, w) });
  } else if (tut.step === 3) {
    if (j0 < 0 || j2 < 0) { UI.hint({ text: '층을 돌려 같은 색을 한 줄로 맞추면 터져요' }); return; }
    const m = lineOf(0, j0), m2 = lineOf(2, j2), d = stepTo(m2, m);
    if (d === 0) { if (!SIM.isFresh(SIM.comboOf(G, m), G.lines[m])) return tutNext(4); UI.hint({ text: G.gauge < 1 ? '셋이 한 줄! 게이지가 차면 훨씬 세게 터져요' : '셋이 한 줄이면 훨씬 세요!' }); return; }
    // 떼가 줄에 다가올 때 쓸게 한다(언제 터뜨리느냐가 이 게임의 손맛). 게이지가 덜 찼거나 떼가 멀면 기다리라고만 알림
    const soon = comingTo(m, SIM.beamHalf(3), 0.9);
    if (G.gauge >= 1 && soon >= 2) tut.now = 1.2; else tut.now = Math.max(0, (tut.now || 0) - dt);
    if (tut.now > 0 || tut.t > 14) UI.hint({ text: '지금! 꼭대기 층을 쓸어서 셋을 한 줄로!', from: anchor(2, m2, w), to: anchor(2, (m2 + Math.sign(d) + SLOTS) % SLOTS, new THREE.Vector3()) });
    else UI.hint({ text: G.gauge < 1 ? '게이지가 차는 동안 잠깐 기다려요' : '말랑이 떼가 여우 줄에 다가오면…' });
  } else if (tut.step === 4) {      // 가장 중요한 손: 맞춰 둔 줄은 한 칸 뺐다가 다시 맞추면 또 터진다
    if (tut.t > 24 || j0 < 0 || j2 < 0) return tutNext(5);
    if (tut.t < 1.9) { UI.hint(null); return; }
    const m = lineOf(0, j0), m2 = lineOf(2, j2), d = stepTo(m2, m), to = x => anchor(2, (m2 + x + SLOTS) % SLOTS, new THREE.Vector3());
    if (d !== 0) UI.hint({ text: '이제 다시 맞추면 또 합동!', from: anchor(2, m2, w), to: to(Math.sign(d)) });
    else if (SIM.isFresh(SIM.comboOf(G, m), G.lines[m])) UI.hint({ text: '좋아요! 게이지가 차면 터져요' });
    else if (G.gauge < 0.75) UI.hint({ text: '맞춰 둔 줄은 또 쓸 수 있어요' });
    else UI.hint({ text: '꼭대기 층을 한 칸 뺐다가…', from: anchor(2, m2, w), to: to(1) });
  }
}

// 이번 판의 길 모양: 굴·꿀 웅덩이를 놓고, '거꾸로 도는 길'은 화면을 통째로 좌우로 뒤집는다(규칙은 그대로라 순위를 다시 돌려 볼 수 있음)
let mir = false;
function road() { W.setRoad(G.M); mir = !!G.M.mirror; st.mir = mir; canvas.style.transform = mir ? 'scaleX(-1)' : ''; document.getElementById('g-cv').style.transform = mir ? 'scaleX(-1)' : ''; st.view(); }
// ── 한 판 시작·끝
let fr = null, frWon = false;   // 지금 판의 친구 도전 · 이번에 친구를 이미 이겼나(그다음 판부터는 평소 상대)
function startGame(k = 'day') {
  if (G && !G.over) sendLen('quit');
  const old = rec && rec.kind === k ? rec.key : null; kind = k; clearBoard(); watch = null;
  const first = !store.get('tut') && !QS.has('notut');
  // 친구가 보낸 탑: 오늘 것이면 순위에도 올라가는 보통 판, 지난 것이면 연습 판(기록·리본·순위에 안 들어감)
  const F = k === 'day' ? RANK.friend() : null; const rec0 = { F: !!fr, past: !!fr && fr.past }; fr = F && !F.old ? F : null; const past = !!fr && fr.past;
  const B = fr ? fr.B : SIM.boardOf(k) || { board: null, seed: (Math.random() * 4e9) >>> 0, opts: { mod: 'none', endless: false } };   // free = 순위 없는 연습
  const { seed, opts } = B; done = null; rec = { v: 1, kind: past ? 'free' : k, key: past ? null : B.board, seed, opts };
  G = SIM.newGame(seed, opts); road(); acc = 0; mode = 'play'; paused = false; endT = 0; emptied = go = false; drag = null; kHold = false; kAim = -1; thiefTip = null; UI.ring(null);
  for (let i = 0; i < TIERS.length; i++) visRot[i] = 0;
  tut = first ? { step: 0, t: 0 } : null;
  clearTimeout(nextT); pace = null; const fp = fr && fr.rec && (past || !frWon); setPace(fp ? Object.assign({ friend: true }, fr.rec) : past ? null : B.board && RANK.rivalFor(B.board, seed));
  if (B.board && !fr && (k !== 'day' || !RANK.hasTop(B.board))) { const R = rec; RANK.top(k).then(() => { if (rec === R && mode === 'play' && !(pace && (pace.beat || pace.nx))) setPace(RANK.rivalFor(R.key, R.seed)); }).catch(() => {}); }   // 주간·끝없는 탑(과 막 자정을 넘긴 오늘의 탑)의 1위는 첫 화면에서 안 받아 오므로 여기서
  song(); UI.show('hud', { kind: k, mod: SIM.modOf(opts.mod), last: G.last });
  if (!tut) {
    const R = rec, say = () => { if (rec === R && mode === 'play' && !go && !tut) UI.hint({ text: '층을 쓸면 시작해요' }); };
    if (k === 'week') { UI.banner(G.M.name, G.M.desc); setTimeout(say, 2300); } else say();   // 이번 주 조건을 다 읽은 다음에 안내 글
  }
  if (past && !rec0.past && rec0.F) UI.toast('밤 12시가 지났어요. 친구 탑은 이제 연습 판이에요', 'gold');
  if (old && rec.key && old !== rec.key) UI.toast(k === 'week' ? '새 주가 시작돼 조건이 바뀌었어요' : '밤 12시가 지나 새 탑으로 바뀌었어요', 'gold');
}
// 같은 판 1위 기록(없으면 내 최고): 같은 시각의 모습을 옆 작은 탑으로 같이 돌린다. 늦게 받아 와도 지금 틱까지 따라잡음
function setPace(top) {
  if (!top) { pace = null; return; } if (pace && pace.final === top.score && pace.nick === top.nick) return;
  pace = { nick: top.nick, rank: top.rank || 1, me: !!top.me, friend: !!top.friend, final: top.score, G: SIM.newGame(top.seed, top.opts || rec.opts), list: top.inputs, i: 0, beat: false, at: 0, late: true };
}
// 판 중간에 상대가 정해지면 지금 틱까지 따라잡아야 함: 한 프레임에 조금씩(약 4ms) 돌려 화면이 멈칫하지 않게
function paceCatch() {
  const t0 = performance.now(); while (pace.G.tick < G.tick && !pace.G.over) { paceTick(); if ((pace.G.tick & 15) === 0 && performance.now() - t0 > 4) return; }
  pace.late = false;
}
// 상대를 넘으면 그 위 사람을 새 상대로(한 단계에 한 번쯤만 바뀌게 서버가 다음 단계 사람부터 골라 줌)
function nextPace() {
  const R = rec, p = pace; if (!R.key) return;
  RANK.next(R.kind, R.key, SIM.finalScore(G)).then(r => { if (r && rec === R && pace === p && mode === 'play' && !G.over) { setPace(r); if (pace) pace.nx = true; } }).catch(() => {});
}
function paceTick() {
  const g = pace.G; while (pace.i < pace.list.length && pace.list[pace.i][0] <= g.tick) SIM.replayInput(g, pace.list[pace.i++]);
  SIM.step(g); for (const e of g.ev) if (e.e === 'combo' && !pace.late) mini.hit(e); g.ev.length = 0;
}
function startWatch(r) {   // 1위 따라 보기: 같은 씨앗에 기록된 입력을 같은 틱에 넣어 그대로 다시 돌림
  clearBoard(); pace = null; tut = null; UI.hint(null); UI.ghost(null); drag = null; kHold = false;
  G = SIM.newGame(r.seed, r.opts || {}); road(); watch = { list: r.inputs, i: 0, nick: r.nick, speed: 2 }; mode = 'watch'; paused = false; acc = 0; endT = 0;
  for (let i = 0; i < TIERS.length; i++) visRot[i] = 0;
  song(); UI.show('watch', { nick: r.nick, speed: 2 });
}
function togglePause(v) { if (mode !== 'play' || (G && G.over)) return; paused = v === undefined ? !paused : v; duck(paused ? 0.3 : 1); if (paused) { dropDrag(); if (kHold) { kHold = false; SIM.input(G, { type: 'hold', on: 0, h: -1 }); } } UI.pause(paused); }
const RIBBON = [0xc23a3a, 0x3f7fc4, 0x4f9a4a, 0xe0a51e, 0x8a5bb5, 0xe27fa0, 0x2f9c95, 0xf3ead6], ribbonHex = n => n ? RIBBON[(n - 1) % RIBBON.length] : 0;   // 꿀단지 리본: 받은 순서대로 색이 바뀜
// 왜 졌나: 꿀을 가장 많이 들고 달아난 말랑이 [단계, 종류, 색, 꿀 수]
function whyLost(G) {
  if (G.win || !G.lost.length) return null; const by = {};
  for (const [wv, type, color, n, mini] of G.lost) { const D = SIM.MOB[type], c = D.fickle || D.rainbow ? null : color, k = type + '|' + c + '|' + mini, o = by[k] || (by[k] = { type: jType(type), color: c, n: 0, wv, name: mini ? '꼬마 왕' : MOB_NAME[type] || (FIG.JELLY[type] || FIG.JELLY.plain).name }); o.n += n; o.wv = wv; }
  return Object.values(by).sort((a, b) => b.n - a.n)[0];
}
// 판이 끝난 바로 그 틱에 기록·도장을 남기고 올린다: 잔치(3.6초)나 진 뒤 1.3초 사이에 나가도 안 사라지게. 끝 화면은 finish 가 나중에 띄움
let done = null;
// 판 길이 세기: 이름 없이 단계·초·끝난 까닭만(functions/api/bglen.js). 시작도 안 한 판과 연습 판은 안 셈
let lenOf = null; function sendLen(how) { if (mode !== 'play' || !G || !rec || rec.kind === 'free' || lenOf === rec || G.t < 1) return; lenOf = rec; RANK.len(rec.kind, how || (G.win ? 'win' : 'over'), SIM.stageOf(G), Math.round(G.t)); }
addEventListener('pagehide', () => { if (G && !G.over) sendLen('quit'); });
function settle() {
  if (done || mode !== 'play') return; sendLen();
  const res = Object.assign({}, rec, { stage: SIM.stageOf(G), last: G.last, score: SIM.finalScore(G), pts: G.score, combos: G.combos, best: G.best, streak: G.bestStreak, saved: G.saved, why: whyLost(G), kills: G.kills, secs: Math.round(G.t), win: G.win, honey: G.honey, inputs: G.inputs });
  done = { res, mine: RANK.saveLocal(res) };
  if (fr && res.score > fr.score) frWon = true;
  if (res.stage > 5 && kind !== 'free') RANK.firstKing();
  done.log = rec.kind === 'free' ? null : kind === 'day' ? RANK.dayLog(rec.key, res.stage) : RANK.dayLog(SIM.boardOf('day').board, 0.5);
  done.up = RANK.submit(res); done.up.catch(() => {});
}
function finish() {
  if (mode === 'watch') { startDemo(); UI.show('title'); refreshTitle(); return; }
  if (mode !== 'play') return; settle(); mode = 'over'; UI.hint(null); UI.boss(null); const { res, mine, log, up } = done;
  const R = rec, ghost = () => R.key && RANK.ghostFor(R.key, R.seed);
  // 코인이 처음 모였을 때 딱 한 번만 알림(아직 산 옷이 없을 때)
  const sh = store.get('dn') === '1' ? null : RANK.shop(), rich = sh && sh.coins >= 5 && !sh.items.some(x => x.p && x.own) ? sh.coins : 0; 
  UI.result(res, mine, { coins: rich, friend: fr, rival: pace && !pace.me && !pace.friend ? pace.final : 0, rrank: pace ? pace.rank : 1, other: RANK.other(), log, rib: ribbonHex(RANK.ribbons()) }); W.setRibbon(ribbonHex(RANK.ribbons())); UI.setGhost(ghost()); if (rich) setTimeout(() => { if (rec === R && mode === 'over' && UI.seen('o-dress')) store.set('dn', '1'); }, 1500);   // 정말로 보였을 때만 '알렸음'
  up.then(r => { if (rec !== R || mode !== 'over') return; sendL = r && r.rank && res.kind === 'day' ? RANK.link(res) : null; if (r) r.link = !!sendL; UI.rank(r, res, mine); UI.setGhost(ghost()); }).catch(() => { if (rec === R && mode === 'over') UI.rank(null, res, mine); });
}
// ── 탑 옷: 첫 화면 붓 단추(한 판이라도 끝낸 사람에게만). 고르면 뒤의 탑이 바로 갈아입고, 안 사고 닫으면 원래대로
let trying = '', bought = -1e4;   // bought = 방금 산 때(두 번 톡 해도 산 옷을 보고 나서 시작하게)
const wearNow = () => { const s = RANK.shop(); W.setSkin(s ? s.cur : 'base'); return s; };
function dress(done) { const s = RANK.shop(); if (!s) return; trying = trying || s.cur; W.setSkin(trying); UI.dress(s, trying, done); }
UI.on('dress', () => { if (mode !== 'title') return; unlock(); trying = ''; UI.show('dress'); dress(); });
UI.on('dressup', () => { if (fr && fr.past) RANK.friendDone(); startDemo(); duck(0.7); music('day'); refreshTitle(); trying = ''; UI.show('dress'); dress(); });
UI.on('try', id => { trying = id; dress(); });
UI.on('wear', () => { const s = RANK.shop(), it = s && s.items.find(x => x.id === trying), neu = it && !it.own; if (it && RANK.wear(trying)) { bought = performance.now(); dress(neu); } else dress(); });
UI.on('undress', () => { wearNow(); trying = ''; UI.show('title'); });
const nightHome = () => store.get('nt') === '1' && RANK.everBest() > 30;   // 완주한 사람은 첫 화면을 밤 탑으로 바꿀 수 있음
UI.on('start', k => { if (performance.now() - bought < 700) return; unlock(); trying = ''; startGame(k); });
UI.on('pause', () => togglePause());
UI.on('resume', () => togglePause(false));
UI.on('mute', () => { setMuted(!isMuted()); store.set('mute', isMuted() ? '1' : ''); UI.muted(isMuted()); });
let sendL = null; UI.on('send', () => { if (sendL) RANK.send(sendL).then(UI.sent); });
UI.on('home', () => { if (G && !G.over) sendLen('quit'); if (fr && fr.past) RANK.friendDone(); startDemo(); duck(0.7); music('day'); UI.show('title'); refreshTitle(); });
UI.on('night', () => { store.set('nt', store.get('nt') === '1' ? '' : '1'); UI.night(nightHome()); });
UI.on('retry', () => startGame(kind));
UI.on('watch', r => { unlock(); if (r && r.inputs) startWatch(r); });
UI.on('mus', () => { setMusic(!musicOn()); store.set('mus', musicOn() ? '' : '0'); UI.musicOn(musicOn()); });
UI.on('speed', () => { if (watch) { watch.speed = watch.speed >= 4 ? 1 : watch.speed * 2; UI.speed(watch.speed); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !paused && G && !G.over) togglePause(true); });
if (store.get('mute')) { setMuted(true); UI.muted(true); }
if (store.get('mus') === '0') { setMusic(false); UI.musicOn(false); }
UI.night(nightHome()); W.setRibbon(ribbonHex(RANK.ribbons()));
let shownDay = 0;   // 첫 화면에 보이는 것이 어느 날 판인가
const newDay = () => { if (mode === 'title' && shownDay && shownDay !== SIM.dayKey()) refreshTitle(); };   // 첫 화면을 켜 둔 채 밤 12시를 넘기면 새 날 것으로
setInterval(newDay, 30000); document.addEventListener('visibilitychange', newDay);
function refreshTitle() {
  shownDay = SIM.dayKey(); const B = SIM.boardOf('day'), ghost = () => RANK.ghostFor(B.board, B.seed);
  UI.dressable(RANK.everBest() > 0 && !!RANK.shop());
  UI.title({ friend: RANK.friend(), weekMod: SIM.modOf(SIM.weekMod()), best: RANK.localBest(), ever: RANK.everBest() }); UI.setGhost(ghost());
  // 못 올린 기록부터 보내고 순위를 읽는다(방금 만든 프로필에 어제·오늘 기록이 붙은 순위가 보이게)
  RANK.resend().catch(() => {}).then(() => RANK.top('day')).then(r => { if (mode !== 'title') return; UI.titleRank(r); UI.setGhost(ghost()); }).catch(() => { if (mode === 'title') UI.titleRank(null); });
  RANK.friendLoad().catch(() => {}); RANK.lastWeek().then(w => { if (w && mode === 'title') UI.lastWeek(w); }).catch(() => {});
}

// ── 첫 화면 뒤의 살아 있는 판(시범): 동물 열둘이 서 있고, 게이지가 차면 말랑이가 제일 많이 걸리는 줄을 스스로 맞춰 터뜨린다.
// 첫 화면만 봐도 '돌려서 → 한 줄 → 쾅'이 보이게. 소리·글자·순위·저장과는 무관하고, 판을 시작하면 버린다.
const DEMO = [['red', 'yellow', null, 'blue', 'green', null], ['blue', 'red', 'yellow', null, 'green', 'red'], ['green', null, 'red', 'blue', null, 'yellow']];
let demoWait = 0;
function startDemo() {
  clearBoard(); mode = 'title'; drag = null; kHold = false; tut = null; watch = null; pace = null; acc = 0; endT = 0; demoWait = 0;
  G = SIM.newGame(20261227, { endless: true }); road(); G.slots = DEMO.map((r, k) => r.map((c, j) => c && { c, lv: (k * 2 + j) % 3, xp: 0, cd: 0.3 * j, shot: 0, cheer: 0, buff: 0 }));
  G.hand.length = 0; G.arriveI = G.arrive.length; G.wave = 5; G.cleared = 5; G.gauge = 0.55;
  for (let i = 0; i < 60 * 7; i++) demoTick();          // 처음부터 말랑이가 길에 나와 있게 7초쯤 미리 돌림
  G.ev.length = 0; for (let k = 0; k < TIERS.length; k++) visRot[k] = G.rot[k];
}
function demoTick() {
  G.honey = G.honeyMax; if (G.wave > 12) G.wave = 6;
  for (const m of G.mobs) if (!m.dead && m.s > SIM.PATH_LEN * 0.82) m.hp = Math.min(m.hp, 1);   // 꿀단지 앞에서는 꼭 막음
  if (G.gauge >= 0.95 && G.tick % 10 === 0) {
    demoWait += 10 / 60; let best = null;
    for (let k = 0; k < TIERS.length; k++) for (const d of [1, -1]) {
      const r0 = G.rot[k]; G.rot[k] = (r0 + d + SLOTS) % SLOTS;
      for (let m = 0; m < SLOTS; m++) {
        const c = SIM.comboOf(G, m); if (!SIM.isFresh(c, G.lines[m]) || !c.members.some(x => x.k === k)) continue;
        const A = lineA(m), w = SIM.beamHalf(c.n); let v = c.n * 0.4;
        for (const b of G.mobs) { if (b.dead) continue; pathAt(b.s + b.spd * 0.25, P); if (P.out || Math.abs(angDiff(P.a, A)) > w) continue; const wk = SIM.weakOf(G, b); v += !wk ? 1 : wk === c.color ? 1.5 : 0.1; }
        if (!best || v > best.v) best = { k, d, m, v };
      }
      G.rot[k] = r0;
    }
    if (best && (best.v > 3.6 || demoWait > 2.4)) { SIM.input(G, { type: 'rot', k: best.k, d: best.d, h: best.m }); G.inputs.length = 0; demoWait = 0; }
  }
  SIM.step(G); if (G.over) { G.over = false; }
  if (G.tick > SIM.MAX_TICK - 600) startDemo();   // 첫 화면을 오래 켜 두면 시범 판을 새로 시작
}
function demoEvents() {
  for (const e of G.ev) {
    if (e.e === 'shot') { const a = animals[e.k][e.j]; if (a) { a.userData.aimY = Math.atan2(e.tx - e.x, e.tz - e.z); a.userData.aimT = 1.1; } FX.shot(e); }
    else if (e.e === 'die') { const o = jellies.get(e.id); const h = o ? o.userData.mat.color.getHex() : FIG.MILK; V.set(e.x, e.y, e.z); if (e.by) FX.fling(V, h, SIM.MOB[e.type].r, e.by); else FX.splat(V, h, SIM.MOB[e.type].r); }
    else if (e.e === 'combo') { FX.combo(e.A, e.color, e.n, FIG.KINDS[e.color].light, SIM.beamHalf(e.n, e.lv), e.lv); FX.shake = 0; }
  }
  G.ev.length = 0;
}

// ── 그리기 고리
const clock = new THREE.Clock(); let t = 0, wasReady = 0;
function simTick() {
  if (mode === 'title') return demoTick();
  if (mode === 'watch') { while (watch.i < watch.list.length && watch.list[watch.i][0] <= G.tick) SIM.replayInput(G, watch.list[watch.i++]); }
  SIM.step(G);
  if (pace && !pace.late && !pace.G.over) paceTick();
}
// 같은 시각의 1위 판: 작은 탑은 매 장면, 글자는 0.2초마다. 1위의 마지막 점수를 넘는 순간 한 번 알림
function paceUpdate(dt) {
  if (pace.late) { paceCatch(); if (pace.late) return; }
  mini.draw(pace.G, dt); pace.at -= dt; if (pace.at > 0) return; pace.at = 0.2;
  const g = pace.G, me = SIM.finalScore(G);
  UI.ghost({ nick: pace.nick, rank: pace.rank, me: pace.me, friend: pace.friend, stage: SIM.stageOf(g), honey: g.honey, over: g.over, win: g.win, dStage: SIM.stageOf(G) - SIM.stageOf(g), dScore: G.score - g.score, beat: pace.beat });
  if (!pace.beat && mode === 'play' && me > pace.final) { pace.beat = true; pace.at = 0; Snd.clear(); UI.toast(pace.friend ? '친구를 넘었어요!' : pace.me ? '내 최고를 넘었어요! 여기서부터 새 기록' : `${pace.rank}위 기록을 넘었어요!`, 'gold'); clearTimeout(nextT); nextT = setTimeout(nextPace, 2500); }
}
// 때: 낮(1~9단계) → 노을(10~19) → 밤(20~30). 끝없는 탑은 30단계마다 되풀이
const phaseOf = n => { const s = n > 30 ? (n - 31) % 30 + 1 : n; return s >= 20 ? 2 : s >= 10 ? 1 : 0; };
let light = 0;
const song = () => { duck(1); music(phaseOf(SIM.stageOf(G)) === 2 ? 'night' : 'day'); };
// 완주: 끝 글자가 뜨기 전에 동물들이 차례로 깡충깡충
const cheerAll = q => G.slots.forEach((r, k) => r.forEach((u, j) => { if (u) u.cheer = q > 0.25 ? 2 - ((3.6 - q) * 0.8 + j * 0.17 + k * 0.09) % 1 : 0; }));
const TITLE_X = 0.15, TITLE_Y = 0.03, OVER_Y = 0.2;                             // 첫 화면(가로)에서 탑을 왼쪽으로 미는 정도: 오른쪽 카드에 안 가리게
function frame(fix) {
  const dt = fix || Math.min(0.05, clock.getDelta()); t += dt;
  { const side = mode === 'title' || mode === 'over', x = side && !st.portrait ? TITLE_X : 0, y = side && st.portrait ? (mode === 'over' ? OVER_Y : trying ? 0.12 : TITLE_Y) : 0, near = (a, b) => Math.abs(a - b) < 0.002 ? b : a + (b - a) * Math.min(1, dt * 5); if (st.sx !== x || st.sy !== y) { st.sx = near(st.sx, x); st.sy = near(st.sy, y); st.view(); } }
  const live = G && mode === 'play' && !paused && !G.over;
  if (live) {
    // 첫 손길(돌리기·앉히기)이 닿으면 판이 흐르기 시작. 처음 하는 사람은 첫 줄을 맞출 때까지 기다려 줌(첫 합동이 첫 떼에 맞도록)
    if (!go && G.inputs.some(r => r[1] !== 2) && (!tut || anyLine() || G.inputs.length >= 6)) { go = true; if (!tut) UI.hint(null); }
    if (drag && !drag.held && performance.now() - drag.t0 > 220) holdOn();                    // 꾹 누르고 있기 = 잡고 있기
    if (G.hold && !drag && !kHold) SIM.input(G, { type: 'hold', on: 0, h: -1 });              // 놓침 방지
  }
  const running = G && ((mode === 'play' && !paused && go) || mode === 'watch' || mode === 'title');
  if (running) {
    if (FX.stop > 0) FX.stop -= dt; else acc += dt * (mode === 'watch' ? watch.speed : 1);
    let n = 0; while (acc >= SIM.DT && n < 10) { if (!G.over) simTick(); acc -= SIM.DT; n++; }
    if (n >= 10) acc = 0;
  }
  const fire = G && mode !== 'over' ? SIM.pickLine(G, drag && drag.moved >= 9 ? drag.h : G.aim) : -1;   // 지금 터지면 터질 줄
  if (G && mode === 'title') demoEvents();
  if (G && (mode === 'watch' || (mode === 'play' && !paused))) {
    handleEvents(); if (thiefTip) tipUpdate(dt); else tutUpdate(dt);
    if (mode === 'play' && !tut && go && G.gauge >= 1 && fire < 0 && anyLine()) { idleFull += dt; if (idleFull > 4) { idleFull = -8; if (clacks < 5) UI.toast('맞춰 둔 줄은 한 칸 뺐다가 다시 맞추면 또 터져요', 'dim', 2); } } else if (idleFull > 0) idleFull = 0;
  }
  if (running) {
    if (G.over) { if (endT <= 0) { settle(); endT = G.win ? 3.6 : 1.3; if (G.win) { UI.hint(null); UI.party(1); } if (G.win) FX.party(W.pot.getWorldPosition(new THREE.Vector3())); } endT -= dt; if (G.win) { cheerAll(endT); if (endT < 2 && endT + dt >= 2) UI.king('완주!', '꿀단지를 끝까지 지켰어요'); } if (endT <= 0) { endT = 0; finish(); } }
    if (pace && !tut) paceUpdate(dt);
  }
  // 층 회전 그림: 끄는 동안은 손가락을 그대로, 놓으면 가까운 칸으로
  for (let k = 0; k < TIERS.length; k++) {
    let want = G ? G.rot[k] : visRot[k] + dt * 0.08 * (k % 2 ? -1 : 1);
    if (drag && drag.k === k && drag.moved >= 9) want = drag.base + drag.acc / STEP;
    let d = want - visRot[k]; d = ((d + SLOTS / 2) % SLOTS + SLOTS) % SLOTS - SLOTS / 2;
    visRot[k] += G ? d * Math.min(1, dt * (drag && drag.k === k ? 30 : 16)) : d;
    W.rims[k].rotation.y = -visRot[k] * STEP;
  }
  if (G) {
    syncAnimals(t, dt); syncJellies(t, dt, running && !G.over ? acc : 0);
    // 줄 빛띠 + 겨눈 줄 미리 보기 + 자리 빛.
    //  · 층 위 빛띠: 이미 터뜨린 줄은 아주 옅게, 새로 맞춘 줄은 은은하게, 지금 터질 줄(fire)은 또렷하게
    //  · 길 위 빛띠: 지금 터질 줄이 닿는 자리. 게이지가 차 있으면(= 손만 떼면 터짐) 세게 깜박
    //  · 자리: 손에 든 동물을 놓으면 줄이 되는 빈 자리는 그 동물 색으로 빛남
    const ready = G.gauge >= 1, glv = SIM.levelOf(G), rl = ready ? glv : 0; if (rl !== wasReady) { if (rl > wasReady && mode !== 'title') Snd.ready(rl); wasReady = rl; }
    const handC = mode === 'play' && G.hand.length ? G.hand[0] : null, fc = fire >= 0 ? SIM.comboOf(G, fire) : null;
    for (let m = 0; m < SLOTS; m++) {
      const c = SIM.comboOf(G, m), L = lineGlow[m];
      const want = !c ? 0 : m === fire ? (ready ? 0.62 + Math.sin(t * 9) * 0.2 : 0.5) : SIM.isFresh(c, G.lines[m]) ? 0.3 : 0.1;
      L.mat.opacity += (want - L.mat.opacity) * Math.min(1, dt * 10); L.g.visible = L.mat.opacity > 0.01; if (c) L.mat.color.set(FIG.KINDS[c.color].light);
    }
    const hot = fc && SIM.inBeam(G, fire), cold = 0xcfc4ae;   // 통하는 말랑이가 빛 안에 없으면 길 빛이 잿빛(지금 터뜨리면 헛방)
    for (const S of aimGlow) {
      const on = fc && (fc.n >= 3 ? 3 : 2) === S.n;
      if (on && S.m !== fire) { S.m = fire; S.lv = 0; const A = lineA(fire); S.g.rotation.y = -A; for (let k = 0; k < TIERS.length; k++) S.parts[k].position.y = beamY(k, A); S.mat.color.set(FIG.KINDS[fc.color].light); S.mat.opacity = Math.min(S.mat.opacity, 0.08); }
      if (on) S.mat.color.set(hot ? glv >= 3 ? 0xfff3d0 : FIG.KINDS[fc.color].light : cold);
      if (on && S.lv !== glv) { S.lv = glv; const half = SIM.beamHalf(S.n, glv); for (let k = 0; k < TIERS.length; k++) S.parts[k].geometry = beamGeo(k, half, lineA(fire)); }   // 게이지를 더 모을수록 닿는 자리가 넓어져 보임
      const want = !on ? 0 : !hot ? 0.24 : ready ? 0.62 + Math.sin(t * 9) * 0.2 : 0.34 + Math.sin(t * 4) * 0.06;
      S.mat.opacity += (want - S.mat.opacity) * Math.min(1, dt * 12); S.g.visible = S.mat.opacity > 0.01; if (!on && !S.g.visible) S.m = -1;
    }
    const joins = (k, j) => { const L = SIM.lineAt(G, lineOf(k, j)); return SIM.WILD[handC] ? L.length > 0 : L.some(x => x.u.c === handC || SIM.WILD[x.u.c]); };
    if (W.setSlot) for (let k = 0; k < TIERS.length; k++) for (let j = 0; j < SLOTS; j++) {
      const u = G.slots[k][j];
      if (u) W.setSlot(k, j, FIG.KINDS[u.c].color, u.buff > 0 ? (ready ? 0.6 + Math.sin(t * 7) * 0.3 : 0.35) : 0);
      else if (!handC) W.setSlot(k, j, null, 0);
      else if (joins(k, j)) W.setSlot(k, j, FIG.KINDS[handC].light, 0.75 + Math.sin(t * 6) * 0.25);
      else W.setSlot(k, j, null, 0.28 + Math.sin(t * 5 + k + j) * 0.12);
    }
    if (W.pot) { const s = W.pot.userData.shake || 0; W.pot.userData.shake = Math.max(0, s - dt * 2.2); W.pot.rotation.z = Math.sin(t * 42) * 0.07 * s; if (W.honey) W.honey.scale.y = 0.12 + 0.88 * (G.honey / G.honeyMax); }
    if (mode === 'play' || mode === 'watch') UI.hud(G, { fire: fire >= 0, cold: fc && !hot, hold: mode === 'play' && (!!drag && drag.held || kHold), wait: mode === 'play' && !go, lv: glv });
    if (mode === 'play' || mode === 'watch') UI.next(tut || G.over ? null : SIM.upcoming(G, 2));
  }
  // 때가 바뀜: 노을·밤으로는 몇 초에 걸쳐 천천히, 새 판이 시작되면 낮으로 얼른
  { const want = mode === 'title' ? (nightHome() ? 2 : 0) : G ? phaseOf(SIM.stageOf(G)) : 0; if (light !== want) { light = want > light ? Math.min(want, light + dt * 0.28) : Math.max(want, light - dt * 1.7); st.light(light); } }
  W.skinPow(mode === 'play' || mode === 'watch' ? 0.5 : 1); W.update(t, dt, light);
  FX.update(dt);
  const sh = FX.shake; camera.position.copy(st.camBase); if (sh > 0.001) { camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh; } if (FX.punch > 0.001) { camera.position.lerp(st.target, 0.055 * Math.sin(Math.min(1, FX.punch) * Math.PI * 0.5)); FX.punch = Math.max(0, FX.punch - dt * 2.4); } camera.lookAt(st.target);
  renderer.render(scene, camera);
}
// 여는 화면 뒤에서 미리 준비: 말랑이 11가지와 동물 6가지의 세 단계 모습을 빚고, 낮·밤 두 장면에 모든 재질을 한 번씩 그려 셰이더를 만들어 둔다.
// 판 중에 새 말랑이·합동·밤이 처음 나올 때 화면이 멈칫하지 않게(재질 표본은 숨긴 채 계속 들고 있음).
async function warm() {
  const g = new THREE.Group(), next = () => new Promise(r => setTimeout(r)); g.add(FX.samples()); g.scale.setScalar(0.02); g.position.set(0, 9.5, 3);
  const J = Object.keys(FIG.JELLY), A = Object.keys(FIG.KINDS), all = J.length + A.length; let n = 0; const step = async () => { LOAD.set(0.76 + 0.16 * ++n / all); await next(); };
  for (const k of J) { g.add(FIG.makeJelly(k)); await step(); }
  for (const k of A) { const a = FIG.makeAnimal(k); for (const lv of [1, 2]) { FIG.setAnimalLevel(a, lv); await next(); } g.add(a); if (k === A[0]) { const b = FIG.makeAnimal(k); FIG.setAnimalSee(b, 0.5); g.add(b); } await step(); }
  bM.makeScale(0, 0, 0); for (const I of [bars, xray]) { I.setMatrixAt(0, bM); I.setColorAt(0, C_BG); I.count = 1; }
  g.traverse(o => { o.frustumCulled = false; }); scene.add(g);
  for (const p of [2, 0]) { st.light(p); W.update(0, 0, p); renderer.render(scene, camera); LOAD.set(p ? 0.95 : 0.98); await next(); }
  g.visible = false; bars.count = xray.count = 0;
}
wearNow(); startDemo(); st.sx = st.portrait ? 0 : TITLE_X; st.sy = st.portrait ? TITLE_Y : 0; st.view();
await filesIn; await st.ready; await warm();
renderer.setAnimationLoop(() => frame());
UI.show('title'); refreshTitle(); requestAnimationFrame(() => requestAnimationFrame(() => LOAD.done()));

// 사이트 쪽(게임 페이지)과 시험·사진 도구가 쓰는 손잡이(게임에는 영향 없음). busy() = 판을 하는 중(게임 페이지가 '한 번 더!' 확인에 씀)
window.__bg = {
  busy: () => mode === 'play' && !!G && !G.over,
  get G() { return G; }, get mode() { return mode; }, get ended() { return mode === 'over' || (mode === 'play' && !!done); }, SIM, FIG, W, st, scene, camera, renderer, startGame, startWatch, finish,
  input: a => SIM.input(G, a), go: () => { go = true; }, get started() { return go; }, get fire() { return G ? SIM.pickLine(G) : -1; },
  fast: n => { for (let i = 0; i < n && !G.over; i++) { simTick(); G.ev.length = 0; } },
  load: (record, tick) => { startWatch(record); watch.speed = 0; while (!G.over && G.tick < tick) { simTick(); G.ev.length = 0; } },
  snd: sndDbg, watchSpeed: v => { if (watch) watch.speed = v; }, set light(v) { light = v; st.light(v); }, get light() { return light; },
  xy: (k, m) => anchor(k, m, new THREE.Vector3()), frames: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) frame(dt); }, get tut() { return tut && tut.step; },
  info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries }),
};
if (QS.has('auto')) startGame(QS.get('auto') || 'day');
