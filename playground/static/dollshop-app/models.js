/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 얼음! 인형가게: 인형·가게 주인·진열대·문·사탕. 가구·소품·곰인형·로봇은 CC0 모델(assets/LICENSE.md), 나머지는 코드로 만든 형상.
import * as THREE from '/duel-app/vendor/three.module.js';
import { stockShelf, mergeStatic } from './toys.js';
import { mergeGeometries } from '/duel-app/vendor/jsm/utils/BufferGeometryUtils.js';
export const PHONE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const sph = (s = 18, r = 12) => new THREE.SphereGeometry(1, s, r), box = () => new THREE.BoxGeometry(1, 1, 1), cyl = (a, b, s = 16) => new THREE.CylinderGeometry(a, b, 1, s);
const M = {}; // 재질 모아 두기
export function mat(c, o = {}) { const k = c + JSON.stringify(o); if (M[k]) return M[k]; const m = o.plush ? new THREE.MeshPhysicalMaterial({ color: c, roughness: .95, sheen: 1, sheenRoughness: .55, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .55) }) : new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .75, metalness: o.m || 0, emissive: o.e || 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.t, opacity: o.t ?? 1, map: o.map || null }); return (M[k] = m); }
function mesh(g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, parent) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; }
export function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// 진열대 뒤에 가려도 인형이 보이게: 인형 둘레의 화면 원 안에서, 인형보다 카메라에 가까운 가구·장난감은 그리지 않음(가장자리는 점점이 흐려짐)
export const PEEP = { value: new THREE.Vector4(0, 0, 0, 0) }; // x, y = 인형의 화면 자리(픽셀), z = 반지름(픽셀, 0 이면 끔), w = 카메라에서 인형까지 깊이
export function peep(m) {
  if (!m || m.userData.peep) return m; m.userData.peep = 1; const old = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); sh.uniforms.uPeep = PEEP; sh.fragmentShader = 'uniform vec4 uPeep;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ float pd = distance(gl_FragCoord.xy, uPeep.xy) / max(uPeep.z, 1.); if (uPeep.z > 0. && pd < 1. && vViewPosition.z < uPeep.w - .12) { if (pd < .972) discard; gl_FragColor = vec4(.93, .90, .83, 1.); return; } }'); }; /* 가장자리는 점무늬 대신 종이를 오린 듯한 흰 테 */
  m.customProgramCacheKey = () => key.call(m) + 'peep'; m.needsUpdate = true; return m;
}

// ---------- 인형: 솜 몸통, 단추 눈, 바느질 입, 목도리. 뼈: 몸·머리·팔·다리 ----------
export const DOLLS = {
  base: { name: '솜곰이', body: '#e9b98a', belly: '#fbe6c8', scarf: '#d8432f', ear: '#c98f62' },
};
// 모으는 인형 12: 별을 모으면 열림. 능력은 작은 차이(판에서만, 오늘의 가게 순위는 모두 같은 몸)
export const DOLL_LIST = [
  { id: 'som', name: '솜곰이', need: 0, body: '#e9b98a', belly: '#fbe6c8', scarf: '#d8432f', ear: '#c98f62', what: '사탕이라면 자다가도 일어나요', mod: {} },
  { id: 'berry', name: '딸기곰', kind: 'berry', need: 6, body: '#f2a3b3', belly: '#fde3e8', scarf: '#ffffff', ear: '#e07a90', what: '겁이 많아서 빨리 멈춰요', mod: { wC: 1.1, brake: 1.12 } },
  { id: 'mint', name: '민트토끼', kind: 'rabbit', need: 12, body: '#9fdcc8', belly: '#e6fbf3', scarf: '#5a7bd8', ear: '#6fbfa6', what: '성격이 급해 걸음이 빨라요', mod: { walk: 1.06 } },
  { id: 'honey', name: '꿀벌곰', kind: 'bee', need: 20, body: '#f0c24a', belly: '#fff0b8', scarf: '#8a4a1c', ear: '#d79a2a', what: '짐 나르기 선수. 많이 이어도 안 느려져요', mod: { carrySlow: .85 } },
  { id: 'cloud', name: '구름양', kind: 'sheep', need: 30, body: '#f4f1ea', belly: '#ffffff', scarf: '#7ab8ff', ear: '#d9b9a8', what: '느긋해서 사탕이 덜 흔들려요', mod: { carryWob: .85 } },
  { id: 'night', name: '밤고양이', kind: 'cat', need: 40, body: '#4b4863', belly: '#b9b3cf', scarf: '#ffd166', ear: '#35324a', what: '원래 밤에 다녀요. 덜 들켜요', mod: { susMove: .9 } },
  { id: 'sky', name: '하늘코끼리', kind: 'elephant', need: 50, body: '#9cc4f0', belly: '#e8f2ff', scarf: '#ff8a5a', ear: '#f7bccd', what: '발은 커도 달리기는 1등', mod: { run: 1.05 } },
  { id: 'grape', name: '포도곰', kind: 'beret', need: 62, body: '#b59ae0', belly: '#efe6ff', scarf: '#5ad8a0', ear: '#8f72c0', what: '살살 집어서 소리가 작아요', mod: { hear: .78 } },
  { id: 'choco', name: '초코강아지', kind: 'dog', need: 75, body: '#6a4630', belly: '#d9b28c', scarf: '#ff6b9a', ear: '#3e2618', what: '혼나도 의심이 금방 풀려요', mod: { susDecay: 1.4 } },
  { id: 'panda', name: '판다', kind: 'panda', need: 88, body: '#f6f4ef', belly: '#ffffff', scarf: '#3aa860', ear: '#262626', what: '뛰어도 티가 잘 안 나요', mod: { susRun: .9 } },
  { id: 'rainbow', name: '무지개유니콘', kind: 'unicorn', need: 100, body: '#ffd9e6', belly: '#fff6e0', scarf: '#7a5af0', ear: '#ffb3cc', what: '뭐든 조금씩 잘해요', mod: { walk: 1.03, brake: 1.06, carrySlow: .92 } },
  { id: 'gold', name: '황금곰', kind: 'crown', need: 115, body: '#e8c05a', belly: '#fff0c0', scarf: '#c0392b', ear: '#b8902a', what: '별 115개 모은 사람만', mod: { walk: 1.03, brake: 1.06, carrySlow: .92 }, gold: 1 },
];
export function makeDoll(skin = DOLLS.base) {
  const root = new THREE.Group(), hip = new THREE.Group(); root.add(hip);
  const fur = skin.gold ? mat(skin.body, { r: .35, m: .55 }) : mat(skin.body, { plush: 1 }), belly = mat(skin.belly, { plush: 1 }), dark = mat('#2a1a14', { r: .35 }), scarf = mat(skin.scarf, { plush: 1 }), earIn = mat(skin.ear, { plush: 1 });
  const body = mesh(sph(), fur, 0, .3, 0, .27, .29, .24, hip); mesh(sph(), belly, 0, .27, .13, .17, .19, .12, hip);
  const head = new THREE.Group(); head.position.set(0, .66, 0); hip.add(head);
  mesh(sph(), fur, 0, 0, 0, .3, .27, .27, head);
  for (const s of [-1, 1]) { mesh(sph(), fur, .2 * s, .2, -.02, .1, .1, .06, head); mesh(sph(), earIn, .2 * s, .2, .02, .06, .06, .03, head); }
  mesh(sph(), belly, 0, -.06, .21, .13, .1, .09, head); mesh(sph(), dark, 0, -.02, .3, .04, .03, .03, head);
  const eyeG = cyl(.05, .05, 14); eyeG.rotateX(Math.PI / 2);
  for (const s of [-1, 1]) { const e = mesh(eyeG, dark, .11 * s, .05, .24, 1, 1, .4, head); mesh(sph(8, 6), mat('#ffffff', { r: .2 }), .1 * s + .015, .065, .262, .012, .012, .006, head); e.rotation.y = s * .25; }
  // 바느질 입(작은 막대 둘)
  for (const s of [-1, 1]) { const st = mesh(box(), dark, .025 * s, -.1, .28, .05, .008, .01, head); st.rotation.z = s * .5; }
  // 볼터치
  for (const s of [-1, 1]) mesh(sph(10, 8), mat('#ff9a8a', { r: 1, t: .55 }), .19 * s, -.05, .2, .05, .03, .02, head);
  // 목도리
  const sc = mesh(new THREE.TorusGeometry(.2, .055, 8, 20), scarf, 0, .5, 0, 1, 1, 1, hip); sc.rotation.x = Math.PI / 2; mesh(box(), scarf, .1, .4, .17, .08, .18, .04, hip).rotation.z = .25;
  // 꿰맨 천 조각(배)
  const patch = mesh(box(), mat('#9fc7d8', { plush: 1 }), -.1, .22, .2, .09, .09, .02, hip); patch.rotation.set(.3, -.4, .2);
  const limb = (x, y, z, sx, sy) => { const g = new THREE.Group(); g.position.set(x, y, z); hip.add(g); mesh(sph(), fur, 0, -sy, 0, sx, sy * 1.1, sx, g); return g; };
  const armL = limb(-.25, .42, 0, .085, .13), armR = limb(.25, .42, 0, .085, .13), legL = limb(-.12, .14, 0, .1, .1), legR = limb(.12, .14, 0, .1, .1);
  for (const l of [legL, legR]) mesh(sph(), belly, 0, -.17, .05, .07, .03, .06, l);
  // 머리 위 별사탕 짐
  const pile = new THREE.Group(); pile.position.set(0, .95, 0); hip.add(pile);
  root.userData = { hip, head, armL, armR, legL, legR, pile, body, armZ: .25, armUp: .9 };
  return root;
}
// 금빛 사탕은 손전등을 바로 받아도 흰 덩어리가 되지 않게 밝은 쪽을 눌러 금색을 지킴
const keepGold = m => { if (m.userData.kg) return m; m.userData.kg = 1; m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '{ float kg = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (kg > .75) { float k2 = .75 * pow(kg / .75, .22); outgoingLight = mix(outgoingLight / kg, vec3(1., .58, .07), min(.75, (kg - .75) * .9)) * k2; } }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'kgold'; return m; };
// 별사탕(사탕 껍질 비틀린 모양)
const CANDY_COL = ['#ff5f7e', '#7fe8d0', '#5fd0ff', '#8be06b', '#c58cff', '#ff7ab8']; // 노랑·주황은 안 씀: 금빛(욕심) 사탕과 헷갈리지 않게
// 셀로판 포장 사탕: 비스듬한 줄무늬 알맹이 + 양 끝을 비틀어 주름이 부챗살로 펴진 포장지. 색은 꼭짓점에 칠하고, 어두운 가게에서도 보이게 제 색으로 조금 빛남
const CANDYG = {}, CANDYM = gold => mat('#ffffff', { candy: gold ? 2 : 1 });
function candyGeo(i, gold) {
  const key = gold ? 'g' : i % 6; if (CANDYG[key]) return CANDYG[key]; const a = new THREE.Color(gold ? '#ffbe2e' : CANDY_COL[i % 6]), b = gold ? new THREE.Color('#d9820f') : new THREE.Color('#f1e6d6'), pat = gold ? 0 : i % 3, gs = [], tint = (g, f) => { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, c = new Float32Array(P.count * 3); for (let k = 0; k < P.count; k += 3) { const w = f((P.getX(k) + P.getX(k + 1) + P.getX(k + 2)) / 3, (P.getY(k) + P.getY(k + 1) + P.getY(k + 2)) / 3, (P.getZ(k) + P.getZ(k + 1) + P.getZ(k + 2)) / 3); for (let n = 0; n < 3; n++) c.set([w.r, w.g, w.b], (k + n) * 3); } q.deleteAttribute('uv'); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); gs.push(q); };
  const ball = new THREE.SphereGeometry(1, 24, 14); ball.rotateZ(Math.PI / 2); ball.scale(.165, .135, .135);
  tint(ball, (x, y, z) => { const t = Math.atan2(z, y) / (Math.PI * 2) + .5; return pat === 1 ? (Math.abs(x) < .045 ? b : a) : (((t * (pat ? 4 : 6) + x * (pat ? 0 : 4.5)) % 1 + 1) % 1 < (pat ? .5 : .36) ? b : a); });
  const dk = a.clone().multiplyScalar(.72); for (const s of [-1, 1]) { const N = 18, pos = [], idx = []; [[.15, .038, 0], [.19, .03, 0], [.29, .125, .022], [.325, .135, .028]].forEach(([x, R, pl], q) => { for (let n = 0; n < N; n++) { const t = n / N * Math.PI * 2, w = n % 2 ? 1 : -1; pos.push(s * (x + pl * w * .5), Math.cos(t) * (R + pl * w * .3), Math.sin(t) * (R + pl * w * .3)); if (q < 3) { const A0 = q * N + n, B0 = q * N + (n + 1) % N; if (s > 0) idx.push(A0, B0, A0 + N, B0, B0 + N, A0 + N); else idx.push(A0, A0 + N, B0, B0, A0 + N, B0 + N); } } });
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setIndex(idx); const q = f.toNonIndexed(); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.computeVertexNormals(); let k = 0; tint(q, x => { k++; return Math.abs(x) > .285 ? (pat === 1 || gold ? b : a) : (Math.floor((k - 1) / 2) % 2 ? a : dk); }); }
  const g = mergeGeometries(gs, false); g.userData.keep = true; return CANDYG[key] = g;
}
export function makeCandy(i = 0, gold = false) { // gold: 문이 열린 뒤의 욕심 사탕(금빛)
  const g = new THREE.Group(), m = gold ? CANDYM(1) : CANDYM(0); if (!m.userData.cg) { m.userData.cg = 1; m.vertexColors = true; m.side = THREE.DoubleSide; m.roughness = gold ? .25 : .34; m.metalness = gold ? .35 : 0; if (gold) keepGold(m); const old = m.onBeforeCompile, ei = gold ? '.42' : '.24'; m.onBeforeCompile = (sh, rr) => { old.call(m, sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * ' + ei + ';'); }; m.customProgramCacheKey = () => 'candy' + ei; }
  const c = mesh(candyGeo(i, gold), m, 0, 0, 0, 1, 1, 1, g); c.rotation.x = i * 1.3; return g;
}
export const GOLD = '#ffd24a', candyColor = i => CANDY_COL[i % CANDY_COL.length];
// 머리에 인 사탕은 인형의 한 부분으로 침(긴 귀·뿔이 사탕 뒤에서 '비쳐 보이는 윤곽'으로 겹쳐 그려지지 않게)
const PILEM = new Map();
export function markPile(g) { g.traverse(o => { if (!o.isMesh) return; let m = PILEM.get(o.material); if (!m) { m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m = mark(m); PILEM.set(o.material, m); } o.material = m; }); return g; }

// ---------- 가게 주인: 둥근 몸, 털조끼, 모자, 슬리퍼, 손전등 ----------
export function makeOwner(v = 0) {
  const root = new THREE.Group(), cloth = ['#5a7a5a', '#6a5a8a', '#7a5d3e'][v % 3], skin = mat('#f0c39a', { plush: 1 });
  const legs = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(.18 * s, .75, 0); root.add(g); mesh(cyl(.11, .09), mat('#3b4a63'), 0, -.36, 0, 1, .72, 1, g); mesh(box(), mat('#5aa0d8', { r: .6 }), 0, -.72, .06, .2, .07, .38, g); legs.push(g); }
  const torso = new THREE.Group(); torso.position.y = .75; root.add(torso);
  mesh(sph(), mat('#e8e0cf', { plush: 1 }), 0, .45, 0, .42, .5, .36, torso); mesh(sph(), mat(cloth, { plush: 1 }), 0, .46, 0, .44, .48, .37, torso).scale.set(.445, .47, .375);
  for (let i = 0; i < 3; i++) mesh(sph(8, 6), mat('#d9b45a', { r: .3, m: .6 }), 0, .62 - i * .14, .37, .025, .025, .02, torso);
  const head = new THREE.Group(); head.position.y = 1.08; torso.add(head);
  mesh(sph(), skin, 0, 0, 0, .27, .28, .26, head); mesh(sph(12, 8), skin, 0, -.02, .25, .07, .06, .06, head);
  for (const s of [-1, 1]) { mesh(sph(10, 8), mat('#2a1a14', { r: .3 }), .09 * s, .05, .23, .03, .035, .02, head); mesh(sph(10, 8), skin, .26 * s, 0, 0, .05, .07, .04, head); mesh(box(), mat('#7a7a7a', { plush: 1 }), .1 * s, .12, .23, .08, .022, .02, head).rotation.z = -.15 * s; }
  mesh(box(), mat('#9a9a9a', { plush: 1 }), 0, -.1, .25, .16, .04, .04, head); // 콧수염
  mesh(sph(16, 8, ), mat('#3a4f7a', { plush: 1 }), 0, .14, 0, .29, .14, .28, head); mesh(cyl(.3, .3, 18), mat('#3a4f7a', { plush: 1 }), 0, .14, .14, .3, .03, .2, head).rotation.x = -.15;
  const q = mesh(sph(12, 10), mat('#ffd75a', { e: '#ffcc33', ei: 1 }), 0, 0, 0, .001, .001, .001, head); // 물음표 자리(그림은 DOM)
  const arms = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(.42 * s, .7, 0); torso.add(g); mesh(cyl(.08, .07), mat(cloth, { plush: 1 }), 0, -.22, 0, 1, .46, 1, g); mesh(sph(10, 8), skin, 0, -.47, 0, .08, .08, .08, g); arms.push(g); }
  // 손전등(오른손)
  const torch = new THREE.Group(); torch.position.set(0, -.5, .1); arms[1].add(torch);
  const tg = cyl(.05, .07, 14); tg.rotateX(Math.PI / 2); mesh(tg, mat('#30343c', { r: .35, m: .5 }), 0, 0, .1, 1, 1, .32, torch);
  const lens = mesh(new THREE.CircleGeometry(.07, 16), mat('#fff8d8', { e: '#fff3c0', ei: 2.5 }), 0, 0, .265, 1, 1, 1, torch); lens.castShadow = false;
  root.userData = { torso, head, legs, arms, torch, q };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return root;
}

// ---------- 태엽 로봇(눈에서 빛) ----------
export function makeRobo() {
  const r = new THREE.Group(), tin = mat('#c9ced8', { r: .3, m: .7 }), red = mat('#d8432f', { r: .4, m: .3 });
  mesh(box(), tin, 0, .28, 0, .34, .3, .26, r); mesh(box(), red, 0, .28, .135, .22, .14, .02, r); mesh(box(), tin, 0, .55, 0, .26, .22, .22, r);
  for (const s of [-1, 1]) { mesh(sph(10, 8), mat('#fff3a0', { e: '#ffe66a', ei: 2 }), .06 * s, .57, .115, .035, .035, .02, r); mesh(cyl(.05, .05, 10), mat('#444'), .14 * s, .1, 0, 1, .2, 1, r); }
  mesh(cyl(.012, .012, 6), tin, 0, .72, 0, 1, .1, 1, r); mesh(sph(8, 6), red, 0, .78, 0, .03, .03, .03, r);
  const key = new THREE.Group(); key.position.set(0, .3, -.16); r.add(key); mesh(cyl(.015, .015, 6), mat('#d9b45a', { m: .8, r: .3 }), 0, 0, -.05, 1, .1, 1, key).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(.045, .015, 6, 12), mat('#d9b45a', { m: .8, r: .3 }), .05 * s, 0, -.11, 1, 1, 1, key);
  r.userData = { key }; return r;
}
// 감시 카메라: 받침·기둥 위에 둥근 몸통, 햇빛 가리개, 렌즈, 빨간 불
export function makeCam() {
  const g = new THREE.Group(), h = new THREE.Group(), tilt = new THREE.Group(); h.position.y = 2.3; g.add(h); h.add(tilt); tilt.rotation.x = .38;
  const dark = mat('#3b3f4a', { r: .45, m: .6 }), white = mat('#eef0f4', { r: .32, m: .1 }), blk = mat('#14161c', { r: .15, m: .5 });
  mesh(cyl(.26, .3, 28), dark, 0, .03, 0, 1, .06, 1, g); mesh(cyl(.06, .09, 18), dark, 0, .13, 0, 1, .14, 1, g); mesh(cyl(.028, .028, 12), dark, 0, 1.22, 0, 1, 2.06, 1, g); mesh(sph(14, 10), dark, 0, 2.28, 0, .06, .06, .06, g);
  const body = mesh(new THREE.CapsuleGeometry(.085, .26, 6, 18), white, 0, .03, .14, 1, 1, 1, tilt); body.rotation.x = Math.PI / 2;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .46, 18, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#dfe2e8', roughness: .4, side: THREE.DoubleSide })); shade.rotation.x = Math.PI / 2; shade.position.set(0, .035, .2); shade.castShadow = true; tilt.add(shade);
  const ring = mesh(cyl(.072, .072, 22), blk, 0, .03, .33, 1, .06, 1, tilt); ring.rotation.x = Math.PI / 2;
  mesh(sph(16, 10), mat('#0b1326', { r: .04, m: .9 }), 0, .03, .355, .052, .052, .022, tilt);
  mesh(sph(8, 6), mat('#ff2020', { e: '#ff2020', ei: 2.5 }), .05, .085, .33, .014, .014, .014, tilt);
  g.userData = { h }; return g;
}
// 삑삑 오리
export function makeDuck() { const g = new THREE.Group(), y = mat('#ffd23f', { r: .35 }); mesh(sph(), y, 0, .12, 0, .16, .12, .2, g); mesh(sph(), y, 0, .27, .1, .1, .1, .1, g); mesh(sph(8, 6), mat('#ff8a1f', { r: .4 }), 0, .26, .2, .05, .025, .05, g); for (const s of [-1, 1]) mesh(sph(8, 6), mat('#222'), .05 * s, .31, .17, .015, .015, .015, g); return g; }

// ---------- 가구 ----------
const TOY_COL = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#b388ff', '#ff9f1c', '#f15bb5', '#9be564'];
function toys(g, w, d, y, r, n) { // 선반 위 작은 장난감들
  for (let i = 0; i < n; i++) {
    const t = Math.floor(r() * 5), c = mat(TOY_COL[Math.floor(r() * TOY_COL.length)], { r: .5 }), x = (r() - .5) * (w - .25), z = (r() - .5) * (d - .25);
    if (t === 0) mesh(box(), c, x, y + .12, z, .18, .24, .14, g);
    else if (t === 1) mesh(sph(12, 8), c, x, y + .1, z, .1, .1, .1, g);
    else if (t === 2) { const b = mesh(sph(12, 8), mat(['#e9b98a', '#f6f0e6', '#c9a0dc', '#9fd0b0'][Math.floor(r() * 4)], { plush: 1 }), x, y + .12, z, .1, .12, .09, g); mesh(sph(10, 8), b.material, x, y + .28, z, .09, .085, .085, g); }
    else if (t === 3) mesh(cyl(.07, .07, 12), c, x, y + .14, z, 1, .28, 1, g);
    else { mesh(box(), c, x, y + .07, z, .26, .1, .14, g); for (const s of [-1, 1]) mesh(cyl(.04, .04, 10), mat('#222'), x + .08 * s, y + .03, z + .08, 1, .03, 1, g).rotation.x = Math.PI / 2; }
  }
}
export function makeBlock(b, theme, r) {
  const g = new THREE.Group(); g.position.set(b.x, 0, b.z);
  const wood = mat(theme === 'mall' ? '#e9e6f0' : '#a06a42', { r: .7 }), dark = mat(theme === 'mall' ? '#9aa0b8' : '#6e4428', { r: .8 });
  if (b.k === 'shelf' || b.k === 'wall') {
    const levels = 3; for (let i = 0; i <= levels; i++) mesh(box(), wood, 0, .08 + i * (b.h - .1) / levels, 0, b.w, .07, b.d, g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(box(), dark, sx * (b.w / 2 - .05), b.h / 2, sz * (b.d / 2 - .05), .08, b.h, .08, g);
    mesh(box(), dark, 0, b.h / 2, 0, .05, b.h, b.d - .1, g);
    for (let i = 0; i < levels; i++) toys(g, b.w, b.d, .1 + i * (b.h - .1) / levels, r, Math.round(b.w * b.d * 1.2));
    // 가격표 띠
    for (let i = 0; i < levels; i++) for (const s of [-1, 1]) mesh(box(), mat('#fff2c9', { r: .9 }), s * (b.w / 2 + .005), .14 + i * (b.h - .1) / levels, 0, .01, .05, b.d * .96, g);
  } else if (b.k === 'train') {
    mesh(box(), mat('#2f7d4a', { r: .9 }), 0, b.h, 0, b.w, .06, b.d, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(box(), dark, sx * (b.w / 2 - .1), b.h / 2, sz * (b.d / 2 - .1), .1, b.h, .1, g);
    const track = new THREE.Mesh(new THREE.TorusGeometry(Math.min(b.w, b.d) * .36, .03, 6, 40), mat('#555', { m: .6, r: .4 })); track.rotation.x = Math.PI / 2; track.scale.x = b.w / b.d; track.position.y = b.h + .05; g.add(track);
    const tr = new THREE.Group(); tr.position.y = b.h + .05; g.add(tr); g.userData.train = tr; g.userData.tr = Math.min(b.w, b.d) * .36; g.userData.sx = b.w / b.d;
    [['#d8432f', .22], ['#2f6ad8', .18], ['#ffc93c', .18]].forEach(([c, l], i) => { const car = new THREE.Group(); tr.add(car); mesh(box(), mat(c, { r: .4 }), 0, .1, 0, .14, .14, l, car); if (!i) mesh(cyl(.03, .04, 8), mat('#222'), 0, .22, .05, 1, .1, 1, car); car.userData.i = i; });
    toys(g, b.w * .9, b.d * .25, b.h, r, 2);
  } else if (b.k === 'counter') {
    mesh(box(), wood, 0, b.h / 2, 0, b.w, b.h, b.d, g); mesh(box(), mat('#d9c09a', { r: .5 }), 0, b.h + .03, 0, b.w + .1, .06, b.d + .1, g);
    mesh(box(), mat('#444', { r: .4, m: .3 }), b.w * .25, b.h + .2, 0, .5, .3, .4, g); mesh(box(), mat('#8fd88f', { e: '#5fbf5f', ei: .8 }), b.w * .25, b.h + .3, .2, .3, .1, .02, g);
    const jar = mesh(cyl(.15, .15, 16), mat('#cfe8ff', { r: .1, t: .45 }), -b.w * .25, b.h + .2, 0, 1, .34, 1, g); for (let i = 0; i < 6; i++) mesh(sph(8, 6), mat(CANDY_COL[i]), -b.w * .25 + (i % 3 - 1) * .06, b.h + .1 + (i >> 1) * .05, (i % 2 - .5) * .06, .045, .045, .045, g);
  } else if (b.k === 'stage') {
    mesh(cyl(1, 1.05, 24), mat('#c0392b', { r: .8 }), 0, b.h / 2, 0, b.w / 2, b.h, b.d / 2, g); mesh(cyl(1, 1, 24), mat('#f6d365', { r: .5 }), 0, b.h + .01, 0, b.w / 2 - .05, .03, b.d / 2 - .05, g);
    const big = makeDoll({ body: '#f6f0e6', belly: '#ffffff', scarf: '#4c7bd8', ear: '#f0c0c0' }); big.scale.setScalar(1.6); big.position.y = b.h; big.rotation.y = .3; g.add(big);
  } else if (b.k === 'box') {
    const n = Math.max(1, Math.round(b.h / .7)), c = ['#c8925a', '#b98550', '#d4a06a'];
    for (let i = 0; i < n; i++) { const bx = mesh(box(), mat(c[i % 3], { r: .95 }), (r() - .5) * .1, .35 + i * .7 * (b.h / (n * .7)), (r() - .5) * .1, b.w * (1 - i * .06), b.h / n * .98, b.d * (1 - i * .06), g); bx.rotation.y = (r() - .5) * .12; mesh(box(), mat('#e8d6a8', { r: .7 }), bx.position.x, bx.position.y + b.h / n * .49, bx.position.z, b.w * .12, .01, b.d * (1 - i * .06), g); }
  } else if (b.k === 'rack') {
    mesh(box(), mat('#2c2f45', { r: .4 }), 0, .25, 0, b.w, .5, b.d, g); mesh(box(), mat('#bfe0ff', { r: .05, t: .25 }), 0, b.h * .62, 0, b.w * .96, b.h * .76, b.d * .96, g);
    mesh(box(), mat('#d9b45a', { r: .3, m: .8 }), 0, b.h, 0, b.w + .04, .05, b.d + .04, g); toys(g, b.w, b.d, .5, r, Math.round(b.w * b.d * 1.6)); toys(g, b.w, b.d, b.h * .62, r, Math.round(b.w * b.d * .8));
    mesh(box(), mat('#fff', { r: .3, t: .3 }), 0, b.h * .62, 0, b.w * .9, .02, b.d * .9, g);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// 문(나가는 곳)과 상자(오늘의 가게)
// 나가는 문: 문틀 + 반쯤 열린 나무 문(판 무늬·놋쇠 손잡이) + 문밖에서 새어 드는 따뜻한 빛
const doorLight = () => canvasTex(64, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#000000'); x.fillStyle = g; x.fillRect(0, 0, 64, 128); });
let DOORL = null, GLOWT = null;
export function makeDoor(reach = 2.6) {
  const g = new THREE.Group(), wood = mat('#9a6a40', { r: .55 }), dk = mat('#6b4226', { r: .62 }), brass = mat('#e0b85a', { r: .25, m: .9 });
  for (const s of [-1, 1]) mesh(box(), dk, .7 * s, 1.03, 0, .16, 2.06, .2, g); mesh(box(), dk, 0, 2.13, 0, 1.56, .16, .2, g); mesh(box(), dk, 0, 2.25, .02, 1.76, .08, .28, g);
  const glow = mesh(new THREE.PlaneGeometry(1.24, 2.05), mat('#ffd98a', { e: '#ffcf6a', ei: 1.8, t: .9 }), 0, 1.02, -.05, 1, 1, 1, g); glow.castShadow = false;
  const hinge = new THREE.Group(); hinge.position.set(-.62, 0, .08); hinge.rotation.y = -1.2; g.add(hinge);
  mesh(box(), wood, .61, 1.01, 0, 1.2, 1.98, .06, hinge);
  for (const z of [-1, 1]) { mesh(box(), dk, .61, 1.47, .033 * z, .88, .8, .012, hinge); mesh(box(), wood, .61, 1.47, .04 * z, .76, .68, .012, hinge); mesh(box(), dk, .61, .52, .033 * z, .88, .78, .012, hinge); mesh(box(), wood, .61, .52, .04 * z, .76, .66, .012, hinge); mesh(sph(12, 8), brass, 1.1, 1.0, .075 * z, .045, .045, .045, hinge); }
  DOORL = DOORL || doorLight(); const fg = new THREE.PlaneGeometry(1.2, reach), P = fg.attributes.position; for (let k = 0; k < P.count; k++) if (P.getY(k) < 0) P.setX(k, P.getX(k) * 1.9);
  const fl = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: DOORL, color: '#ffc46a', transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, .026, reach / 2 + .05); g.add(fl);
  // 문 위 별 3칸: 문이 열리면 첫 칸, 사탕을 더 들고 오면 둘째·셋째 칸이 켜진다(main.js 가 켜고 끔)
  const sign = new THREE.Group(); sign.position.set(0, 2.62, .2); sign.rotation.x = -.5; g.add(sign); mesh(box(), dk, 0, 0, 0, 2.02, .66, .07, sign); mesh(box(), wood, 0, 0, .012, 1.9, .54, .07, sign);
  const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k % 2 ? .105 : .235; sh[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
  const sgeo = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false });
  const stars = [-.62, 0, .62].map(x => { const m = new THREE.Mesh(sgeo, new THREE.MeshStandardMaterial({ color: '#5a4130', roughness: .5, emissive: '#ffae00', emissiveIntensity: 0 })); m.position.set(x, -.01, .05); m.castShadow = false; sign.add(m); return m; });
  Object.assign(g.userData, { glow, hinge, fl, stars }); return g;
}
// 사탕 모으는 궤짝(오늘의 가게): 진짜 나무 궤짝 모델 + 안에 담긴 사탕
export function makeBox(A) {
  const g = new THREE.Group(), p = A && place(A, 'wooden_crate_01', .52);
  if (p) { p.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.add(p); for (let i = 0; i < 5; i++) { const c = makeCandy(i); c.position.set(-.38 + i * .19, .47 + (i % 2) * .05, (i % 2 ? .08 : -.08)); c.rotation.set(.4 * i, i, .3); c.scale.setScalar(1.15); g.add(c); } }
  else { const w = mat('#d8432f', { r: .7 }); mesh(box(), w, 0, .25, 0, 1.2, .5, .9, g); mesh(box(), mat('#ffc93c', { r: .6 }), 0, .26, 0, 1.24, .1, .94, g); const lid = mesh(box(), w, 0, .55, -.5, 1.2, .06, .9, g); lid.rotation.x = -1.1; lid.position.set(0, .7, -.62); }
  GLOWT = GLOWT || canvasTex(64, 64, (x) => { const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffff'); q.addColorStop(.5, '#777777'); q.addColorStop(1, '#000000'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); });
  const glow = mesh(new THREE.PlaneGeometry(2.6, 2), new THREE.MeshBasicMaterial({ map: GLOWT, color: '#ffe28a', transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }), 0, .03, 0, 1, 1, 1, g); glow.rotation.x = -Math.PI / 2; glow.castShadow = false; glow.receiveShadow = false; g.userData.glow = glow; return g;
}

// ---------- 가게 주인(사람 모델): Quaternius CC0 몸(duel-app/models/island/soldier.glb) + 마네킹 동작(Mannequin.glb). 출처는 그 폴더 LICENSE.md ----------
import { GLTFLoader } from '/duel-app/vendor/jsm/loaders/GLTFLoader.js';
import * as SU from '/duel-app/vendor/jsm/utils/SkeletonUtils.js';
let OWN = null;
export function loadOwnerAssets() {
  if (OWN) return OWN; const L = new GLTFLoader();
  OWN = Promise.all([L.loadAsync('/duel-app/models/island/soldier.glb'), L.loadAsync('/duel-app/models/Mannequin.glb')]).then(([body, man]) => {
    const clip = n => man.animations.find(a => a.name === n), aim = clip('Pistol_Idle_Loop'), arm = [];
    if (aim) for (const tr of aim.tracks) { const [bone, prop] = tr.name.split('.'); if (prop === 'quaternion' && /upper_armR|forearmR|handR|shoulderR/.test(bone)) { const v = tr.createInterpolant().evaluate(.5); arm.push([bone, new THREE.Quaternion(v[0], v[1], v[2], v[3])]); } }
    return { body, walk: clip('Walk_Loop'), idle: clip('Idle_Loop'), arm };
  }).catch(e => { console.warn('owner model', e); return null; });
  return OWN;
}
// 가게 주인 옷: 줄무늬 잠옷 + 수면 모자 + 털 슬리퍼(자다가 소리를 듣고 나온 주인). 판마다 색만 다름. a·b = 줄무늬 두 색, trim = 깃·소매 끝·모자 띠
export const OUTFITS = [
  { a: '#7fa8e2', b: '#f1f6ff', trim: '#e2574c', slip: '#f2c14e', hair: '#dedad2' },
  { a: '#ec97a4', b: '#fff3f0', trim: '#5a7bd8', slip: '#7fc8a8', hair: '#7a6656', pat: 'flower' },
  { a: '#8fca8e', b: '#f4ffef', trim: '#8a62d8', slip: '#ef8f5f', hair: '#e6e3dc', pat: 'check' },
];
const TAU2 = Math.PI * 2, OWN_S = 1.22, HEAD_S = 1.34;
// 줄무늬 잠옷 재질: 줄 자리는 조각을 만들 때 점마다 적어 둔 값(aS)을 읽는다. 몸이 굽어도 줄이 천에 붙어 있다
function pyjama(O, normal, both) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .93, metalness: 0, sheen: .8, sheenRoughness: .6, sheenColor: new THREE.Color(O.b).multiplyScalar(.42), side: both ? THREE.DoubleSide : THREE.FrontSide });
  if (normal) { m.normalMap = normal; m.normalScale = new THREE.Vector2(.42, .42); }
  m.onBeforeCompile = sh => {
    sh.uniforms.uA = { value: new THREE.Color(O.a) }; sh.uniforms.uB = { value: new THREE.Color(O.b) };
    sh.vertexShader = 'attribute float aS;varying float vS;varying vec2 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vP = uv;');
    const PT = O.pat === 'flower' && !both ? '{ vec2 q = vP * vec2(1.5, 1.7); q.x += .5 * mod(floor(q.y), 2.); vec2 c = fract(q) - .5; float w = clamp(fwidth(q.y) * 1.2, .01, .3), l = length(c), an = atan(c.y, c.x), p = 1. - smoothstep(-w, w, l - (.23 + .07 * cos(an * 5.))), k = 1. - smoothstep(-w, w, l - .1); diffuseColor.rgb *= mix(mix(uA, uB, p), vec3(.92, .62, .16), k); }'
      : O.pat === 'check' && !both ? '{ vec2 q = vP * vec2(1., 1.); vec2 t = abs(fract(q) - .5) * 2., w = clamp(fwidth(q) * 2., .001, .6); vec2 b = smoothstep(.5 - w, .5 + w, t); diffuseColor.rgb *= mix(uB, uA, (b.x + b.y) * .5); }'
      : '{ float tw = abs(fract(vS) - .5) * 2., fw = clamp(fwidth(vS) * 2., .001, .6); diffuseColor.rgb *= mix(uA, uB, (1. - smoothstep(.5 - fw, .5 + fw, tw)) * .94); }'; /* 주인마다 잠옷 무늬가 다름: 줄무늬, 꽃무늬, 바둑판 */
    sh.fragmentShader = 'uniform vec3 uA;uniform vec3 uB;varying float vS;varying vec2 vP;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + PT).replace('#include <opaque_fragment>', '{ float L = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (L > .6) outgoingLight *= (.6 + .3 * (1. - exp(-(L - .6) / .6))) / L; }\n#include <opaque_fragment>'); /* 손전등이 바로 앞 다리를 비춰도 줄무늬가 하얗게 타지 않게 밝기만 눌러 줌(색은 그대로) */
  };
  m.customProgramCacheKey = () => 'pyjama4' + (both ? '' : O.pat || '');
  return m;
}
// 굽은 고깔(수면 모자): 점을 따라가며 점점 가늘어지는 관. 줄무늬는 고리 모양으로 돈다
function taperTube(pts, r0, r1, seg = 18, rad = 14, rings = 7) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), fr = curve.computeFrenetFrames(seg, false), pos = [], idx = [], st = [], uv = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, c = curve.getPointAt(t), r = r0 + (r1 - r0) * Math.pow(t, .75), N = fr.normals[i], B = fr.binormals[i]; for (let j = 0; j < rad; j++) { const a = j / rad * TAU2, cx = Math.cos(a) * r, sy = Math.sin(a) * r; pos.push(c.x + N.x * cx + B.x * sy, c.y + N.y * cx + B.y * sy, c.z + N.z * cx + B.z * sy); st.push(t * rings); uv.push(j / rad, t); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad, c = a + rad, d = b + rad; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(st, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// 고리를 이어 만든 관(몸통·소매·바지). rings: { c 가운데, rx 옆 반지름, rz 앞 반지름, rb 뒤 반지름(없으면 rz), w [[뼈 번호, 비중], …] }. N·B = 고리가 놓이는 두 방향
function ringTube(rings, N, B, o = {}) {
  const rad = o.rad || 16, nS = o.stripes ?? 10, ur = o.ur || 6, vr = o.vr || 12, n1 = rad + 1, pos = [], uv = [], st = [], si = [], sw = [], idx = [], lens = [];
  const pushW = w => { const a = [0, 0, 0, 0], b = [0, 0, 0, 0]; (w || []).slice(0, 4).forEach(([i, v], k) => { a[k] = i; b[k] = v; }); si.push(...a); sw.push(...b); };
  let len = 0;
  rings.forEach((r, i) => {
    if (i) len += Math.hypot(r.c[0] - rings[i - 1].c[0], r.c[1] - rings[i - 1].c[1], r.c[2] - rings[i - 1].c[2]);
    lens.push(len);
    for (let j = 0; j <= rad; j++) {
      const a = j / rad * TAU2, ca = Math.cos(a) * r.rx, sn = Math.sin(a), sa = sn * (sn >= 0 ? r.rz : (r.rb ?? r.rz));
      pos.push(r.c[0] + N[0] * ca + B[0] * sa, r.c[1] + N[1] * ca + B[1] * sa, r.c[2] + N[2] * ca + B[2] * sa); uv.push(j / rad * ur, len * vr); st.push(j / rad * nS); pushW(r.w);
    }
  });
  const dir = i => { const a = rings[i].c, b = rings[i + 1].c, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1; return d.map(v => v / L); };
  const D0 = dir(0), X = [N[1] * B[2] - N[2] * B[1], N[2] * B[0] - N[0] * B[2], N[0] * B[1] - N[1] * B[0]], flip = X[0] * D0[0] + X[1] * D0[1] + X[2] * D0[2] < 0;
  const tri = (a, b, c) => { if (flip) idx.push(a, c, b); else idx.push(a, b, c); };
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < rad; j++) { const a = i * n1 + j, b = a + 1, c = a + n1, d = c + 1; tri(a, b, c); tri(b, d, c); }
  // 양 끝을 막는다(가운데 점을 조금 내밀어 둥글게)
  for (const [end, out] of [[0, o.cap0], [rings.length - 1, o.cap1]]) {
    if (out == null) continue;
    const r = rings[end], D = end ? dir(rings.length - 2) : D0, s = end ? 1 : -1, k = pos.length / 3;
    pos.push(r.c[0] + D[0] * out * s, r.c[1] + D[1] * out * s, r.c[2] + D[2] * out * s); uv.push(.5 * ur, lens[end] * vr); st.push(0); pushW(r.w);
    for (let j = 0; j < rad; j++) { const a = end * n1 + j, b = a + 1; if (end) tri(a, b, k); else tri(b, a, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(st, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  // 이음매(첫 점과 끝 점이 같은 자리)의 빛 방향을 맞춰 줄이 보이지 않게
  const nr = g.attributes.normal; for (let i = 0; i < rings.length; i++) { const a = i * n1, b = a + rad, x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), L = Math.hypot(x, y, z) || 1; nr.setXYZ(a, x / L, y / L, z / L); nr.setXYZ(b, x / L, y / L, z / L); }
  return g;
}
const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
// 헝겊 인형 주인: 빌려 쓰는 것은 뼈대와 걷는 동작뿐(Quaternius CC0). 겉모습은 잠옷 한 벌·손·얼굴까지 모두 한 가지 화풍으로 새로 만든다
export function makeOwnerRig(A, v = 0, clothTex) {
  const O = OUTFITS[v % OUTFITS.length], S = OWN_S, root = new THREE.Group(), body = SU.clone(A.body.scene); root.add(body); body.scale.setScalar(S); root.updateMatrixWorld(true);
  const bones = {}, old = []; let skel = null;
  body.traverse(o => { if (o.isBone) bones[o.name] = o; else if (o.isMesh) { old.push(o); if (o.isSkinnedMesh && !skel && o.skeleton.bones.some(b => b.name === 'DEF-spine001')) skel = o.skeleton; } });
  for (const o of old) o.parent.remove(o);
  const bi = n => skel.bones.findIndex(b => b.name === n), bp = n => { const p = bones[n].getWorldPosition(new THREE.Vector3()); return [p.x / S, p.y / S, p.z / S]; };
  const w1 = a => [[bi(a), 1]], w2 = (a, b, k) => [[bi(a), 1 - k], [bi(b), k]];
  const HIP = 'DEF-hips', S1 = 'DEF-spine001', S2 = 'DEF-spine002', S3 = 'DEF-spine003', cloth = clothTex || null;
  // 잠옷 윗도리: 배가 볼록 나온 한 덩어리(아래에서 위로 고리를 쌓음). [높이, 옆, 앞, 뒤, 따르는 뼈]
  const TOP = [[.835, .226, .226, .172, w1(HIP)], [.86, .216, .226, .162, w1(HIP)], [.92, .213, .25, .15, w1(HIP)], [.98, .217, .282, .15, w2(HIP, S1, .4)], [1.04, .218, .297, .15, w2(HIP, S1, .8)], [1.1, .214, .292, .15, w1(S1)], [1.16, .206, .262, .147, w2(S1, S2, .5)],
    [1.22, .194, .218, .142, w1(S2)], [1.28, .182, .176, .14, w2(S2, S3, .5)], [1.345, .17, .146, .136, w1(S3)], [1.405, .157, .13, .13, w1(S3)], [1.452, .138, .114, .118, w1(S3)], [1.49, .104, .092, .094, w1(S3)], [1.522, .07, .068, .066, w1(S3)]]; // 배가 나오고 어깨는 처진 잠옷. 자락은 엉덩이께에서 끝남
  const frontZ = y => { for (let i = 1; i < TOP.length; i++) if (y <= TOP[i][0]) { const a = TOP[i - 1], b = TOP[i], k = (y - a[0]) / (b[0] - a[0]); return -.012 + a[2] + (b[2] - a[2]) * k; } return .06; };
  const parts = [ringTube(TOP.map(([y, rx, rz, rb, w]) => ({ c: [0, y, -.012], rx, rz, rb, w })), [1, 0, 0], [0, 0, 1], { rad: 28, stripes: 22, ur: 20, vr: 16, cap0: 0, cap1: 0 })];
  { // 자락: 물결지고 살짝 벌어짐. 앞자락은 허벅지를 따라 들려서 다리가 천을 뚫고 나오지 않음
    const g = parts[0], P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, hipI = bi(HIP), tl = bi('DEF-thighL'), tr2 = bi('DEF-thighR'), lx = bp('DEF-thighL')[0] < 0 ? -1 : 1;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y > .99) continue; const k = c01((.99 - y) / .155), a = Math.atan2(z + .012, x), w = 1 + k * k * .035 * Math.sin(a * 5 + .7);
      P.setXYZ(i, x * w, y + k * k * .013 * Math.sin(a * 4 + 1.9), (z + .012) * w - .012); if (y > .96) continue;
      const t = .62 * c01((.96 - y) / .1) * (z > 0 ? 1 : .35), side = c01(.5 + x * lx / .16); SI.setXYZW(i, hipI, tl, tr2, 0); SW.setXYZW(i, 1 - t, t * side, t * (1 - side), 0); }
    g.computeVertexNormals(); const Q = g.attributes.normal; for (let i = 0; i < P.count; i++) if (P.getY(i) < .9 && Q.getY(i) < -.45) { const x = P.getX(i), z = P.getZ(i) + .012, l = Math.hypot(x, z) || 1; Q.setXYZ(i, x / l, 0, z / l); } /* 밑단 안쪽이 새까만 틈으로 보이지 않게 천처럼 빛을 받음 */ }
  for (const sd of ['L', 'R']) {
    // 소매: 어깨가 봉긋하고 손목으로 갈수록 가늘어짐. [어깨에서 바깥으로 간 거리, 반지름, 따르는 뼈]
    const U = bp('DEF-upper_arm' + sd), F = bp('DEF-forearm' + sd), H = bp('DEF-hand' + sd), sx = U[0] < 0 ? -1 : 1, UA = 'DEF-upper_arm' + sd, FA = 'DEF-forearm' + sd;
    const ctr = ax => { const [P, Q] = ax < Math.abs(F[0]) ? [U, F] : [F, H], k = c01((ax - Math.abs(P[0])) / (Math.abs(Q[0]) - Math.abs(P[0]))); return [sx * ax, P[1] + (Q[1] - P[1]) * k, P[2] + (Q[2] - P[2]) * k]; };
    const ARM = [[.11, .058, w1(S3)], [.155, .07, w2(S3, UA, .35)], [.195, .08, w2(S3, UA, .75)], [.24, .084, w1(UA)], [.31, .08, w1(UA)], [.38, .074, w1(UA)], [.415, .072, w2(UA, FA, .25)], [.443, .072, w2(UA, FA, .5)], [.471, .072, w2(UA, FA, .75)], [.51, .071, w1(FA)], [.59, .073, w1(FA)], [.648, .078, w1(FA)]];
    parts.push(ringTube(ARM.map(([ax, r, w]) => ({ c: ctr(ax), rx: r, rz: r, w })), [0, 1, 0], [0, 0, 1], { rad: 16, stripes: 9, ur: 8, vr: 16, cap0: 0, cap1: .012 }));
    // 바지: 헐렁한 통바지. [높이, 반지름, 따르는 뼈]
    const T = bp('DEF-thigh' + sd), K = bp('DEF-shin' + sd), Ft = bp('DEF-foot' + sd), TH = 'DEF-thigh' + sd, SH = 'DEF-shin' + sd;
    const lc = y => { const [P, Q] = y > K[1] ? [T, K] : [K, Ft], k = c01((P[1] - y) / (P[1] - Q[1])); return [P[0] + (Q[0] - P[0]) * k, y, P[2] + (Q[2] - P[2]) * k]; };
    const LEG = [[1, .1, w1(HIP)], [.94, .108, w2(HIP, TH, .35)], [.88, .11, w2(HIP, TH, .8)], [.8, .106, w1(TH)], [.68, .098, w1(TH)], [.6, .094, w2(TH, SH, .2)], [K[1], .092, w2(TH, SH, .5)], [.485, .09, w2(TH, SH, .8)], [.42, .088, w1(SH)], [.28, .086, w1(SH)], [.165, .088, w1(SH)], [.122, .093, w1(SH)]];
    parts.push(ringTube(LEG.map(([y, r, w]) => ({ c: lc(y), rx: r, rz: r, w })), [1, 0, 0], [0, 0, 1], { rad: 16, stripes: 10, ur: 9, vr: 16, cap0: 0, cap1: 0 }));
  }
  // 뼈대가 기억하는 '처음 자세' 좌표와 몸 좌표의 어긋남을 되돌린 뒤 뼈대에 건다
  const hi = bi(HIP), M = new THREE.Matrix4().copy(body.matrixWorld).invert().multiply(skel.bones[hi].matrixWorld).multiply(skel.boneInverses[hi]);
  const suit = new THREE.SkinnedMesh(mergeGeometries(parts).applyMatrix4(M.invert()), pyjama(O, cloth)); suit.castShadow = suit.receiveShadow = true; suit.frustumCulled = false; body.add(suit); suit.bind(skel, new THREE.Matrix4());
  // 붙이는 조각: 처음 자세(팔 벌린 자세)의 몸 좌표로 놓고 뼈에 매담(attach 가 자리·방향을 지켜 줌)
  const put = (o, bone, x, y, z) => { o.position.set(x * S, y * S, z * S); o.scale.multiplyScalar(S); root.add(o); o.updateMatrixWorld(true); if (bones[bone]) bones[bone].attach(o); o.traverse(c => { if (c.isMesh) c.castShadow = true; }); return o; };
  const sp = (m, sx, sy, sz, seg = 16) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(8, seg - 4)), m); o.scale.set(sx, sy, sz); return o; };
  const trim = mat(O.trim, { plush: 1 }), fluff = mat('#f6efe2', { plush: 1 }), slipM = mat(O.slip, { plush: 1 }), hairM = mat(O.hair, { plush: 1 });
  const skin = OWN_SKIN || (OWN_SKIN = new THREE.MeshPhysicalMaterial({ color: '#f3c7a4', roughness: .78, sheen: .55, sheenRoughness: .6, sheenColor: new THREE.Color('#ffd9c2').multiplyScalar(.5) }));
  const blush = OWN_BLUSH || (OWN_BLUSH = new THREE.MeshPhysicalMaterial({ color: '#f09a8e', roughness: .85, sheen: .5, sheenRoughness: .6, sheenColor: new THREE.Color('#ffc9bd').multiplyScalar(.5) }));
  const ring = (r, t, m) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 24), m);
  // 끝단: 천을 접어 박은 납작한 띠(고무 고리처럼 떠 보이지 않게 소매에 붙음)
  const hemBand = (r, h, m, flare = 0) => new THREE.Mesh(new THREE.LatheGeometry([[r - .012, -h], [r + .001, -h], [r + .005, -h * .6], [r + .005 + flare, h * .6], [r + .001 + flare, h], [r - .012, h * .9]].map(p => new THREE.Vector2(p[0], p[1])), 24), m);
  // 깃(접힌 셔츠 깃)·단추·가슴 주머니
  const col = hemBand(.076, .02, trim, -.012); put(col, S3, 0, 1.522, -.012);
  for (const sx of [-1, 1]) { const sh = new THREE.Shape([[0, 0], [.066, .012], [.052, -.052], [.012, -.03]].map(p => new THREE.Vector2(p[0] * sx, p[1]))), fl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .007, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2 }), trim); fl.rotation.set(-.62, sx * .42, 0); put(fl, S3, 0, 1.51, .062); }
  for (const [y, b] of [[1.365, S3], [1.225, S2], [1.085, S1]]) put(sp(fluff, .018, .018, .009, 10), b, 0, y, frontZ(y) + .002);
  const pk = new THREE.Group(); { pk.add(new THREE.Mesh(new THREE.BoxGeometry(.078, .07, .008), mat(O.a, { plush: 1 }))); const t2 = new THREE.Mesh(new THREE.BoxGeometry(.084, .016, .014), trim); t2.position.y = .034; pk.add(t2); } pk.rotation.set(-.38, .41, 0); put(pk, S3, .08, 1.325, .128);
  // 목
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.05, .054, .14, 14), skin); put(neck, 'DEF-neck', 0, 1.555, -.026);
  for (const sd of ['L', 'R']) {
    const F = bp('DEF-forearm' + sd), H = bp('DEF-hand' + sd), sx = H[0] < 0 ? -1 : 1, K = bp('DEF-shin' + sd), b = bp('DEF-foot' + sd), toe = bones['DEF-toe' + sd], t = toe ? bp('DEF-toe' + sd) : [b[0], b[1] - .07, b[2] + .14];
    // 소매 끝단 + 벙어리장갑 같은 손(오른손은 손전등을 쥔 주먹)
    const cuff = hemBand(.079, .02, trim); cuff.rotation.z = Math.PI / 2; put(cuff, 'DEF-forearm' + sd, sx * .652, H[1], H[2]);
    put(sp(skin, .085, .036, .04, 12), 'DEF-forearm' + sd, sx * .67, H[1] - .003, H[2]); // 손목(소매와 손 사이가 비어 보이지 않게)
    if (sd === 'L') { put(sp(skin, .066, .037, .055), 'DEF-hand' + sd, sx * .742, H[1] - .003, H[2] + .001); const th = sp(skin, .022, .02, .033, 10); th.rotation.y = .5; put(th, 'DEF-hand' + sd, sx * .716, H[1] - .005, H[2] + .058); }
    else { put(sp(skin, .063, .058, .064), 'DEF-hand' + sd, sx * .722, H[1] - .012, H[2] + .01); put(sp(skin, .025, .024, .034, 10), 'DEF-hand' + sd, sx * .728, H[1] + .036, H[2] + .034); }
    // 바짓단 + 털 슬리퍼
    const hem = hemBand(.094, .02, trim); put(hem, 'DEF-shin' + sd, b[0], .124, b[2] + (K[2] - b[2]) * .08);
    put(sp(slipM, .082, .054, .158), 'DEF-foot' + sd, b[0], .054, (b[2] + t[2]) / 2 + .03); const lip = ring(.062, .024, fluff); lip.rotation.x = Math.PI / 2; lip.scale.set(1, 1.25, 1); put(lip, 'DEF-foot' + sd, b[0], .092, b[2] + .012);
    put(sp(trim, .036, .036, .036, 10), 'DEF-foot' + sd, b[0], .1, t[2] + .055);
  }
  // 머리: 통통한 얼굴에 동그란 코·볼·안경·콧수염. 수면 모자는 잠옷과 같은 줄무늬(끝이 옆으로 늘어짐)
  const HD = 'DEF-head', hy = 1.705, curl = v % 3 === 1, tall = v % 3 === 2; /* tall = 셋째 주인: 키가 크고 마르고, 안경 대신 숱 많은 눈썹과 턱수염 */ // curl = 둘째 주인: 키가 작고 통통하고, 콧수염 대신 머리에 헤어롤을 말고 있음
  put(sp(skin, .118, .128, .122, 24), HD, 0, hy, 0); put(sp(skin, curl ? .117 : .124, curl ? .082 : .086, .113, 20), HD, 0, hy - .05, .006);
  for (const sx of [-1, 1]) {
    put(sp(skin, .022, .035, .028, 10), HD, .121 * sx, hy - .006, -.006);
    const ck = sp(blush, .03, .023, .012, 12); ck.rotation.y = .58 * sx; put(ck, HD, .069 * sx, hy - .045, .093);
    const ey = sp(OWN_EYE || (OWN_EYE = new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: .3 })), .0215, .0245, .012, 12); ey.rotation.y = .3 * sx; put(ey, HD, .045 * sx, hy + .017, .106);
    put(sp(DARKM, .0115, .0125, .008, 10), HD, .0455 * sx, hy + .014, .1168); put(sp(OWN_EYE, .004, .004, .003, 6), HD, .049 * sx, hy + .019, .1235);
    const lid = sp(skin, .0245, .017, .0145, 12); lid.rotation.y = .3 * sx; put(lid, HD, .045 * sx, hy + .0335, .107);
    if (curl) for (const [q, l] of [[-.35, .017], [.15, .02], [.65, .019]]) { const la = sp(DARKM, .0022, l * .5, .0022, 6); la.rotation.set(.75, .3 * sx, -sx * (.35 + q)); put(la, HD, (.045 + .013 * (q + .2)) * sx, hy + .043 - Math.abs(q) * .004, .121); } /* 할머니 속눈썹 */
    if (!curl) { const mu = sp(hairM, tall ? .042 : .052, .021, .025, 12); mu.rotation.z = -.42 * sx; put(mu, HD, .035 * sx, hy - .052, .117); }
  }
  put(sp(OWN_NOSE || (OWN_NOSE = new THREE.MeshPhysicalMaterial({ color: '#eba58c', roughness: .7, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color('#ffd0c0').multiplyScalar(.5) })), curl ? .021 : .031, curl ? .02 : .028, curl ? .023 : .031, 14), HD, 0, hy - (curl ? .024 : .017), curl ? .121 : .124);
  put(sp(mat('#7a3b34', { r: .6 }), .017, .008, .006, 8), HD, 0, hy - .074, .104);
  const shout = sp(mat(curl ? '#7a2136' : '#4a1a22', { r: .9 }), curl ? .024 : .03, curl ? .022 : .024, .014, 14); put(shout, HD, 0, hy - (curl ? .068 : .084), curl ? .108 : tall ? .124 : .112); shout.userData.y0 = shout.scale.y; shout.visible = false; /* 붙잡고 소리칠 때 벌어지는 입 */
  const brows = []; for (const sx of [-1, 1]) { const br = sp(hairM, tall ? .04 : .031, tall ? .019 : .0115, tall ? .019 : .0125, 10); put(br, HD, .046 * sx, hy + .049, .108); brows.push([br, br.quaternion.clone(), br.position.clone(), sx]); }
  // 뒷머리: 자다 눌린 머리 뭉치들. 크기도 뻗친 쪽도 저마다 다름
  [[-1.42, .024, .036, 0, .1], [-1.12, .034, .042, -.012, -.25], [-.78, .04, .038, .004, .3], [-.42, .036, .046, -.02, -.1], [-.1, .044, .038, -.004, .35], [.28, .034, .044, -.022, -.3], [.6, .042, .04, 0, .15], [.96, .032, .044, -.016, .4], [1.3, .03, .034, .002, -.2]].forEach(([a, w, h, dy, tw]) => { const t = sp(hairM, w, h, .026, 12); t.rotation.set(-.18, Math.PI + a, tw, 'YXZ'); put(t, HD, -Math.sin(a) * .122, hy - .036 + dy, -Math.cos(a) * .12 - .002); });
  if (tall) [[0, -.128, .092, .046, .066, .036], [-.05, -.108, .088, .04, .05, .034], [.05, -.11, .088, .042, .052, .034], [-.092, -.074, .062, .032, .046, .034], [.092, -.074, .062, .032, .046, .034], [.012, -.178, .088, .026, .034, .024]].forEach(([x, y, z, a, b2, c2]) => put(sp(hairM, a, b2, c2, 12), HD, x, hy + y, z));
  const glM = curl ? mat('#8e2f55', { r: .4 }) : mat('#c9a04a', { m: .8, r: .3 });
  if (!tall) for (const sx of [-1, 1]) {
    const g2 = curl ? new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.03, -.002], [-.022, -.021], [0, -.027], [.022, -.019], [.036, .004], [.047, .03], [.026, .024], [0, .02], [-.024, .016]].map(q => new THREE.Vector3(q[0] * sx, q[1], 0)), true), 40, .0046, 6, true), glM) : new THREE.Mesh(new THREE.TorusGeometry(.034, .0048, 6, 20), glM); put(g2, HD, .046 * sx, hy + .017, .13); /* 할머니는 끝이 올라간 뾰족테 */
    const a = new THREE.Vector3(.08 * sx, hy + .017, .124), b = new THREE.Vector3(.122 * sx, hy + .012, .004), tp = new THREE.Mesh(new THREE.CylinderGeometry(.0036, .0036, a.distanceTo(b), 5), glM); tp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); put(tp, HD, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  }
  const brg = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .026, 6), glM); brg.rotation.z = Math.PI / 2; if (!tall) put(brg, HD, 0, hy + .02, .129);
  let tail = null;
  if (curl) {
    put(sp(hairM, .131, .098, .128, 20), HD, 0, hy + .062, -.018); const rl = mat('#d77f8f', { r: .6 }), rd = mat('#f3e6da', { r: .7 });
    const roll = (x, y, z, rx, rz) => { const q = new THREE.Group(); mesh(new THREE.CylinderGeometry(.034, .034, .088, 12), rl, 0, 0, 0, 1, 1, 1, q); for (const e of [-1, 1]) mesh(new THREE.CylinderGeometry(.026, .026, .004, 12), rd, 0, e * .045, 0, 1, 1, 1, q); mesh(new THREE.TorusGeometry(.0375, .008, 6, 14), hairM, 0, 0, 0, 1, 1, 1, q).rotation.x = Math.PI / 2; q.rotation.set(rx, 0, rz); put(q, HD, x, y, z); };
    for (const x of [-.09, 0, .09]) roll(x, hy + .148 - Math.abs(x) * .32, .062, 0, Math.PI / 2 - x * 3.4); for (const x of [-.09, 0, .09]) roll(x, hy + .165 - Math.abs(x) * .36, -.03, 0, Math.PI / 2 - x * 3.6); for (const x of [-.052, .052]) roll(x, hy + .11, -.11, 0, Math.PI / 2 - x * 3); for (const x of [-1, 1]) roll(x * .137, hy + .05, -.02, .1, 0);
    put(sp(mat('#b8434a', { r: .5 }), .024, .0095, .008, 10), HD, 0, hy - .073, .1055);
  } else {
  const band = ring(.104, .027, trim); band.rotation.x = Math.PI / 2 - .1; put(band, HD, 0, hy + .068, .0);
  const cap = new THREE.Mesh(taperTube([[0, hy + .06, 0], [.004, hy + .15, -.012], [.07, hy + .218, -.022], [.166, hy + .205, -.026], [.232, hy + .12, -.02], [.25, hy + .03, -.014]], .106, .026), pyjama(O, null, 1)); cap.castShadow = true; tail = new THREE.Group(); const pom = sp(trim, .05, .05, .05, 12); pom.position.set(.252, hy + .008, -.014); tail.add(cap, pom); put(tail, HD, 0, 0, 0); tail.userData.q0 = tail.quaternion.clone(); /* 모자 꼬리: 몸을 돌리면 한 박자 늦게 따라옴 */
  }
  // 손전등(오른손): 노란 몸통 + 넓은 머리 + 밝은 유리. 팔을 뻗은 쪽이 곧 빛이 나가는 쪽
  const torch = new THREE.Group(), lens = new THREE.Object3D(), ty = mat('#ffc93c', { r: .45, m: .1 }), tr = mat('#e2574c', { r: .5 });
  mesh(new THREE.CylinderGeometry(.027, .027, .17, 14), ty, 0, .085, 0, 1, 1, 1, torch); mesh(new THREE.CylinderGeometry(.03, .03, .03, 14), tr, 0, .06, 0, 1, 1, 1, torch); mesh(new THREE.CylinderGeometry(.062, .03, .075, 18), ty, 0, .205, 0, 1, 1, 1, torch); mesh(new THREE.CylinderGeometry(.066, .066, .016, 18), tr, 0, .247, 0, 1, 1, 1, torch);
  const glass = mesh(new THREE.CircleGeometry(.058, 18), mat('#fff8d8', { e: '#fff0b4', ei: 3.2 }), 0, .2565, 0, 1, 1, 1, torch); glass.rotation.x = -Math.PI / 2; glass.castShadow = false; lens.position.y = .26; torch.add(lens);
  torch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)); put(torch, 'DEF-handR', -.7, 1.432, -.05);
  // 손전등 팔: 처음 자세의 방향을 기억해 두고, 매 프레임 '빛이 가는 쪽'으로 돌려 놓음
  const chain = sd => ['DEF-upper_arm' + sd, 'DEF-forearm' + sd, 'DEF-hand' + sd].map(n => { const b = bones[n]; if (!b) return null; const q = b.getWorldQuaternion(new THREE.Quaternion()); return { b, q, d: new THREE.Vector3(0, 1, 0).applyQuaternion(q).normalize() }; }).filter(Boolean), arm = chain('R'), armL = chain('L');
  if (bones[HD]) bones[HD].scale.setScalar(HEAD_S);
  const mixer = new THREE.AnimationMixer(body), walk = mixer.clipAction(A.walk), idle = mixer.clipAction(A.idle); walk.play(); idle.play(); walk.weight = 0; idle.weight = 1;
  root.userData = { rig: true, mixer, walk, idle, bones, torch, lens, head: bones[HD], spine: bones[S1], neck: bones['DEF-neck'], arm, armL, brows, shout, tail, kind: v % 3, lean: 0, hold: 0 };
  if (curl) root.scale.set(1.13, .87, 1.13); if (tall) root.scale.set(.93, 1.09, .93);
  return root;
}
export const ownerSkin = () => OWN_SKIN || mat('#f3c7a4', { r: .78 }); // 붙잡는 손도 주인 얼굴과 같은 살색
let OWN_SKIN = null, OWN_BLUSH = null, OWN_EYE = null, OWN_NOSE = null;
const _qb = new THREE.Quaternion(), _AZ = new THREE.Vector3(0, 0, 1);
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _AX = new THREE.Vector3(1, 0, 0), _AY = new THREE.Vector3(0, 1, 0);
const ARM_DIR = [[-.22, -.76, .61], [.12, -.24, .96], [.12, -.24, .96]].map(a => new THREE.Vector3(...a).normalize()), BACK_DIR = [[.42, -.84, -.34], [-.5, -.42, -.76], [-.84, .1, -.5]].map(a => new THREE.Vector3(...a).normalize()), HOLD_DIR = [[.55, .7, .32], [.22, .94, .26], [.22, .94, .26]].map(a => new THREE.Vector3(...a).normalize());
// rel = 몸이 보는 쪽에서 빛이 가는 쪽까지의 각, peer = 들여다보는 정도(0~1), hold = 왼손으로 인형을 들어 올림(0·1)
// 붙잡은 팔: 어깨에서 인형 발목(at, 세계 좌표)까지 팔꿈치를 굽혀 진짜 소매가 손목에 이어지게 한다(두 마디 역운동)
const _ik = [0, 1, 2, 3, 4].map(() => new THREE.Vector3()), POLE = new THREE.Vector3(-.35, -.55, .75).normalize();
export function reachOwner(m, at, k = 1) {
  const u = m.userData, A = u.armL; if (!A || A.length < 3 || k < .01) return; const [S, E, W, D, P] = _ik; m.updateWorldMatrix(true, true);
  m.worldToLocal(A[0].b.getWorldPosition(S)); m.worldToLocal(A[1].b.getWorldPosition(E)); m.worldToLocal(A[2].b.getWorldPosition(W)); const a = S.distanceTo(E), b = E.distanceTo(W); m.worldToLocal(W.copy(at));
  D.subVectors(W, S); const L = Math.min(D.length(), (a + b) * .995); D.normalize(); const c = Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L)));
  P.copy(POLE).addScaledVector(D, -POLE.dot(D)).normalize(); E.copy(S).addScaledVector(D, a * c).addScaledVector(P, a * Math.sqrt(1 - c * c)); const dir = [P.subVectors(E, S).normalize(), D.subVectors(W, E).normalize()];
  for (let i = 0; i < 2; i++) { const q = A[i]; _q2.setFromUnitVectors(q.d, dir[i]).multiply(q.q).premultiply(m.quaternion); q.b.parent.getWorldQuaternion(_q1); _q2.premultiply(_q1.invert()); q.b.quaternion.slerp(_q2, k); q.b.updateWorldMatrix(false, true); }
}
export function poseOwnerRig(m, dt, walking, speed, rel = 0, peer = 0, hold = 0) {
  const u = m.userData; if (!(dt > 0) && u.posed) return; u.posed = true; // 시간이 0인 프레임은 (처음 한 번 말고는) 건너뜀: 믹서는 값이 안 바뀌면 뼈를 다시 쓰지 않아서, 아래에서 덧곱하는 고개·허리 회전이 그대로 쌓임
  const ry = m.rotation.y, dy = u.ry === undefined ? 0 : Math.atan2(Math.sin(ry - u.ry), Math.cos(ry - u.ry)); u.ry = ry; u.rate = (u.rate || 0) + (Math.max(-6, Math.min(6, dt > 0 ? dy / dt : 0)) - (u.rate || 0)) * Math.min(1, dt * 12); const spin = !walking && !hold ? Math.min(1, Math.abs(u.rate) / 1.6) : 0; /* 제자리에서 돌 때도 발을 옮겨 디딤(발이 붙은 채 빙 돌지 않게) */
  const w = u.walk.weight + ((walking ? 1 : spin * .5) - u.walk.weight) * Math.min(1, dt * 7); u.walk.weight = w; u.idle.weight = 1 - w; u.walk.timeScale = walking ? speed / 1.4 : spin ? .9 : speed / 1.4; u.mixer.update(dt);
  { const ph = u.walk.time / u.walk.getClip().duration * Math.PI * 2, sw = Math.sin(ph) * w; if (u.spine) { u.spine.quaternion.multiply(_q1.setFromAxisAngle(_AY, .09 * sw)).multiply(_q1.setFromAxisAngle(_AZ, .035 * sw)); } if (u.neck) u.neck.quaternion.multiply(_q1.setFromAxisAngle(_AY, -.07 * sw - Math.max(-.3, Math.min(.3, -u.rate * .12)))); /* 고개가 몸보다 먼저 돌아감 */
    if (u.tail) { const goal = Math.max(-.9, Math.min(.9, -u.rate * .22)) + .1 * Math.sin(ph) * w; u.tv = (u.tv || 0) + ((goal - (u.ta || 0)) * 90 - (u.tv || 0) * 8) * Math.min(dt, .033); u.ta = (u.ta || 0) + u.tv * Math.min(dt, .033); u.tail.quaternion.copy(u.tail.userData.q0).multiply(_q2.setFromAxisAngle(_AY, u.ta)); } }
  u.lean += (peer - u.lean) * Math.min(1, dt * 7);
  if (u.spine && u.lean > .002) { u.spine.quaternion.multiply(_q1.setFromAxisAngle(_AX, u.lean * LEAN)); if (u.neck) u.neck.quaternion.multiply(_q1.setFromAxisAngle(_AX, u.lean * LEAN * .5)); }
  { const h = .2 * (1 - u.hold); if (u.bones['DEF-spine003']) u.bones['DEF-spine003'].quaternion.multiply(_q1.setFromAxisAngle(_AX, h)); if (u.neck) u.neck.quaternion.multiply(_q1.setFromAxisAngle(_AX, -h * .85)); } // 구부정한 어깨
  if (u.head) { u.head.scale.setScalar(HEAD_S); if (u.hold > .01) u.head.quaternion.multiply(_q1.setFromAxisAngle(_AX, -.3 * u.hold));
    if (u.chewT > 0) { u.chewT -= dt; const c = Math.sin(u.chewT * 34) * Math.min(1, u.chewT * 5); u.head.quaternion.multiply(_q1.setFromAxisAngle(_AX, .1 * c)); u.head.scale.set(HEAD_S * (1 + .05 * c), HEAD_S * (1 - .07 * c), HEAD_S * (1 + .05 * c)); } } // 사탕을 받아먹고 오물오물
  // 눈썹: 살피는 중에는 안쪽이 내려가 찌푸리고, 인형을 들어 올렸을 때는 번쩍 올라간다
  const frown = u.lean * (1 - u.hold);
  for (const [br, q0, p0, sx] of u.brows || []) { br.quaternion.copy(q0).multiply(_qb.setFromAxisAngle(_AZ, sx * (-.2 + .58 * frown + u.hold * [.85, sx > 0 ? -.35 : .5, .3][u.kind || 0]))); br.position.copy(p0); br.position.y += ([.0, sx > 0 ? .011 : -.006, -.012][u.kind || 0] * u.hold - .004 * frown) * OWN_S; } /* 붙잡은 얼굴: 줄무늬는 버럭, 할머니는 한쪽 눈썹만 치켜뜸, 턱수염은 눈썹을 지그시 내림 */
  if (u.shout) { const o = u.hold > .5; u.shout.visible = o; if (o) { u.yellT = (u.yellT || 0) + dt; u.shout.scale.y = u.shout.userData.y0 * (.75 + .35 * Math.abs(Math.sin(u.yellT * 9))); } else u.yellT = 0; }
  const yaw = Math.max(-1.1, Math.min(1.1, rel));
  for (let i = 0; i < u.arm.length; i++) { const a = u.arm[i]; _v1.copy(ARM_DIR[i]).applyAxisAngle(_AY, yaw); _q2.setFromUnitVectors(a.d, _v1).multiply(a.q).premultiply(m.quaternion); a.b.parent.getWorldQuaternion(_q1); a.b.quaternion.copy(_q1.invert()).multiply(_q2); }
  u.hold += (hold - u.hold) * Math.min(1, dt * 9);
  for (let i = 0; i < u.armL.length; i++) { const a = u.armL[i]; _q2.setFromUnitVectors(a.d, BACK_DIR[i]).multiply(a.q).premultiply(m.quaternion); a.b.parent.getWorldQuaternion(_q1); a.b.quaternion.copy(_q2.premultiply(_q1.invert())); } // 빈손은 뒷짐
  if (u.hold > .01) for (let i = 0; i < u.armL.length; i++) { const a = u.armL[i]; _q2.setFromUnitVectors(a.d, HOLD_DIR[i]).multiply(a.q).premultiply(m.quaternion); a.b.parent.getWorldQuaternion(_q1); _q2.premultiply(_q1.invert()); a.b.quaternion.slerp(_q2, u.hold); }
  if (u.armL[2]) u.armL[2].b.scale.setScalar(u.hold > .5 ? .02 : 1); /* 들어 올린 동안에는 편 손 대신 인형 발목의 쥔 손(main.js u.grip)이 보임 */
}
const LEAN = .36;

// ---------- 가게 실제 모델: Poly Haven CC0 (assets/LICENSE.md). 진열장·선반·탁자·상자·소품 ----------
const TL = new THREE.TextureLoader();
const PEND = [];
function tex(u, srgb, rep) { let done; PEND.push(new Promise(r => { done = r; })); const t = TL.load(u, done, undefined, done); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep); t.anisotropy = 4; return t; }
let SHOP = null;
// 끼워 넣은(interleaved) 꼭짓점 묶음을 보통 묶음으로 풀어 둠(여러 가구를 한 덩어리로 합치려면 필요)
function plain(geo) { for (const [n, a] of Object.entries(geo.attributes)) if (a.isInterleavedBufferAttribute) { const src = a.data.array, st = a.data.stride, out = new src.constructor(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = src[i * st + a.offset + k]; geo.setAttribute(n, new THREE.BufferAttribute(out, a.itemSize, a.normalized)); } }
export function loadShopAssets() {
  if (SHOP) return SHOP; const base = '/dollshop-app/assets/';
  SHOP = new GLTFLoader().loadAsync(base + 'shop.glb').then(async g => {
    const map = tex(base + (PHONE ? 'shop_atlas_1k.jpg' : 'shop_atlas.jpg'), true); map.flipY = false; map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    const nrm = PHONE ? null : tex(base + 'shop_atlas_n.jpg'); if (nrm) { nrm.flipY = false; nrm.wrapS = nrm.wrapT = THREE.ClampToEdgeWrapping; }
    const atlas = new THREE.MeshStandardMaterial({ map, normalMap: nrm, roughness: .78, metalness: 0 });
    // 가구 사진 무늬 가라앉히기: 자잘한 얼룩·긁힘을 절반쯤 흐리고(장난감·인형과 화풍이 맞게), 새까만 철판은 짙은 갈색까지 올림
    atlas.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '{ vec3 t0 = texture2D(map, vMapUv).rgb, t1 = texture2D(map, vMapUv, 3.6).rgb; diffuseColor.rgb *= max(mix(t0, t1, .5), vec3(.1, .07, .054)); }'); }; atlas.customProgramCacheKey = () => 'dsatlas';
    g.scene.traverse(o => { if (!o.isMesh) return; const glass = /glass/i.test(o.material.name); if (!glass) o.material = atlas; o.castShadow = true; o.receiveShadow = true; plain(o.geometry); });
    const M2 = {}; for (const o of g.scene.children) { const bb = new THREE.Box3().setFromObject(o); o.userData.size = bb.getSize(new THREE.Vector3()); M2[o.name] = o; }
    const T = n => ({ c: tex(base + `tex/${n}_c_512.jpg`, true), n: tex(base + `tex/${n}_n_512.jpg`), r: tex(base + `tex/${n}_r_512.jpg`) });
    const [bear, robot] = await Promise.all([loadBear(), loadRobot()]);
    const fur = T('plush_fur'), knit = T('knit_wool'), denim = T('denim'); /* 아래 PEND 를 기다리기 전에 불러야 첫 사진에 무늬가 다 찍힘 */ const WL = T('wall_plaster'); WL.c.repeat.set(6, 1.4); WL.n.repeat.set(6, 1.4);
    const FL = T('floor_planks'); FL.c = tex(base + 'tex/floor_soft_c_512.jpg', true); await Promise.all(PEND);
    return { m: M2, atlas, bear, robot, floor: FL, wall: WL, fur, knit, denim };
  }).catch(e => { console.warn('shop assets', e); return null; });
  return SHOP;
}
// 모델 하나를 (가로 L, 높이 H, 깊이 D) 칸에 맞춰 세움. 앞이 +z.
function place(A, name, H, big) { const src = A.m[name]; if (!src) return null; const o = src.clone(); const s = src.userData.size, g = new THREE.Group(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); g.add(o); const k = (big ? H / Math.max(s.x, s.y, s.z) : H / s.y); o.scale.setScalar(k); if (name === 'cardboard_box_01') { o.rotation.x = Math.PI; o.position.y = s.y * k; } /* 찢어진 윗면이 줄줄이 보여서 엎어 놓음 */ g.userData.w = s.x * k; g.userData.d = s.z * k; if (name === 'Shelf_01') g.userData.tint = '#e8a866'; /* 원래 무늬가 푸르스름한 회색이라 대리석처럼 보여서 나무색으로 */ g.userData.h = s.y * k; g.userData.name = name; g.userData.k = k; return g; }
export const placeModel = place;
const PROPS = ['rubber_duck_toy', 'carved_wooden_elephant', 'baseball_01', 'Ukulele_01', 'wicker_basket_01', 'sungka_board'];
// ---------- 장소마다 다른 진열대: 백화점 = 유리 진열장, 창고 = 쇠 선반에 쌓은 상자, 다락방 = 천을 덮어 둔 가구 ----------
// 조각을 재질마다 모아 한 덩어리로(그리기 횟수 줄이기). 길이는 x, 폭은 z
class Parts { constructor() { this.m = new Map(); } box(m, w, h, d, x, y, z, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); this.add(m, g); } add(m, g) { if (!this.m.has(m)) this.m.set(m, []); this.m.get(m).push(g); }
  build(root) { for (const [m, l] of this.m) { const g = mergeGeometries(l, false); l.forEach(q => q.dispose()); const o = new THREE.Mesh(g, m); if (m.transparent) { o.renderOrder = 3; o.userData.noShadow = 1; } root.add(o); } } }
let GLASS = null;
function glassMat() { if (GLASS) return GLASS; const t = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#ffffff24'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff5a'; for (const [a, b] of [[34, 26], [74, 8], [176, 40]]) { x.beginPath(); x.moveTo(a, h); x.lineTo(a + 62, 0); x.lineTo(a + 62 + b, 0); x.lineTo(a + b, h); x.fill(); } }); /* 유리에 비스듬히 비친 빛 */
  GLASS = new THREE.MeshStandardMaterial({ color: '#cfe4f7', map: t, transparent: true, opacity: .62, roughness: .08, metalness: 0, depthWrite: false }); return peep(GLASS); }
function glassCase(g, b, L, S, r, A, toys, at) {
  const P = new Parts(), H = b.h, by = Math.min(.62, H * .3), wood = peep(mat('#4a2b22', { r: .5 })), brass = peep(mat('#c79a45', { r: .34, m: .75 })), felt = peep(mat(['#7d2435', '#1f4a52', '#3b3569'][Math.floor(r() * 3)], { r: .95 })), lamp = mat('#fff0c4', { e: '#ffdf9a', ei: .9 });
  P.box(wood, L, by - .08, S, 0, (by - .08) / 2 + .08, 0); P.box(wood, L - .12, .08, S - .12, 0, .04, 0); P.box(brass, L + .03, .035, S + .03, 0, by, 0); P.box(felt, L - .06, .02, S - .06, 0, by + .02, 0); P.box(brass, L + .01, .02, S + .01, 0, .2, 0);
  const top = H - .03, mid = by + (top - by) * .52, np = Math.max(1, Math.round(L / 1.5)); P.box(felt, L - .05, top - by, .035, 0, (top + by) / 2, 0); // 가운데 칸막이: 건너편이 안 비쳐서 숨을 수 있는 곳으로 읽힘
  for (const z of [-1, 1]) { P.box(brass, L + .03, .05, .05, 0, top, z * (S / 2 - .01)); P.box(lamp, L - .1, .02, .03, 0, top - .035, z * (S / 2 - .05)); for (let i = 0; i <= np; i++) P.box(brass, .035, top - by, .035, -L / 2 + .012 + i * (L - .024) / np, (top + by) / 2, z * (S / 2 - .012)); }
  for (const x of [-1, 1]) P.box(brass, .05, .05, S, x * (L / 2 - .01), top, 0);
  const gl = glassMat(), pane = (w, h, x, y, z, ry, rx) => { const q = new THREE.PlaneGeometry(w, h); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.max(1, Math.round(w / 1.5))); if (rx) q.rotateX(rx); if (ry) q.rotateY(ry); q.translate(x, y, z); P.add(gl, q); };
  for (const z of [-1, 1]) { pane(L, top - by, 0, (top + by) / 2, z * S / 2, z > 0 ? 0 : Math.PI); pane(L, S / 2 - .06, 0, mid, z * (S / 4), 0, -Math.PI / 2); } for (const x of [-1, 1]) pane(S, top - by, x * L / 2, (top + by) / 2, 0, x * Math.PI / 2); pane(L, S, 0, top + .012, 0, 0, -Math.PI / 2);
  P.build(g); if (!toys) return;
  // 한 칸에 한 종류만, 칸마다 다른 것. 비워 둔 칸도 있음
  const KD = ['bear', 'roly', 'rocket', 'top', 'drum', 'rings', 'bear', 'ball'], d = S / 2 - .1; let k = Math.floor(r() * 8);
  for (const z of [-1, 1]) for (let i = 0; i < np; i++) for (const [y, hh] of [[by + .035, mid - by - .08], [mid + .01, top - mid - .1]]) { k += 1 + Math.floor(r() * 3); if (r() < .12) continue; const kd = KD[k % 8], n = kd === 'bear' || kd === 'roly' ? 2 + Math.floor(r() * 2) : 1 + Math.floor(r() * 2), cw = (L / np - .14) / n, v = Math.floor(r() * 9), hs = Math.min(hh, .62);
    for (let q = 0; q < n; q++) { const x = -L / 2 + (i + .5) * L / np + (q - (n - 1) / 2) * cw, f = .8 + r() * .16, [X, Z, yw] = at(x, z * (S / 4 + .01 + (r() - .5) * .08), z > 0 ? 0 : Math.PI); toys.one(A, kd, v + q * 2, X, y, Z, cw * f, hs * f, d * .92, yw + (r() - .5) * .7, .96, kd === 'bear' && r() < .5 ? 'sit' : ''); } }
}
function steelRack(g, b, L, S, r, A, toys, at) {
  const P = new Parts(), H = b.h, post = peep(mat('#2f5678', { r: .55, m: .3 })), beam = peep(mat('#d4762a', { r: .6, m: .15 })), deck = peep(mat('#9a7650', { r: .9 })), nb = Math.max(1, Math.round(L / 1.7)), w = L / nb, lv = H > 1.75 ? [.14, H * .38, H * .69] : [.14, H * .54], TINT = ['#ffffff', '#ffffff', '#e4d8ca', '#f4dcc2', '#d6cfc4', '#ecd2b4'];
  for (let i = 0; i <= nb; i++) { const x = -L / 2 + .035 + i * (L - .07) / nb; for (const z of [-1, 1]) P.box(post, .07, H + .02, .07, x, H / 2, z * (S / 2 - .035)); for (const y of [H * .2, H * .8]) P.box(post, .04, .04, S - .1, x, y, 0); }
  for (const y of [...lv, H - .01]) { P.box(deck, L - .06, .03, S - .08, 0, y, 0); for (const z of [-1, 1]) P.box(beam, L - .08, .09, .035, 0, y - .025, z * (S / 2 - .03)); }
  { const seam = peep(mat('#4d3a27', { r: 1 })), ns = Math.round(L / .32); for (let i = 1; i < ns; i++) P.box(seam, .014, .004, S - .1, -L / 2 + i * L / ns, H + .007, 0); } /* 윗판은 널빤지 */
  P.build(g);
  const put = (nm, x, y, z, hh, fw, fd, yaw) => { const p = place(A, nm, hh); if (!p) return; const s = p.userData; p.scale.x = fw / s.w; p.scale.z = fd / s.d; p.position.set(x, y, z); p.rotation.y = yaw; s.tint = TINT[Math.floor(r() * TINT.length)]; g.add(p); };
  [...lv, H - .01].forEach((y, li, all) => { const roof = li === all.length - 1, hh = roof ? .5 : all[li + 1] - y - .12; for (const z of [-1, 1]) for (let i = 0; i < nb; i++) { const x0 = -L / 2 + i * w + .09, W = w - .18; if (roof && r() < .32) continue; let x = 0; const crate = r() < .22; while (x < W - .2) { const bw = Math.min(W - x, .38 + r() * .42), h = hh * (roof ? .5 + r() * .5 : .62 + r() * .36), cx = x0 + x + bw / 2, zz = z * (S / 4 - .01); if (!roof && r() < .1) { x += bw * .6; continue; }
      if (!crate && toys && r() < .1) { const [X, Z, yw] = at(cx, zz, z > 0 ? 0 : Math.PI); toys.prop('sack', Math.floor(r() * 6), X, y + .012, Z, bw, h, S / 2 - .06, yw + r()); } else put(crate ? 'wooden_crate_01' : 'cardboard_box_01', cx, y + .014, zz, h, bw * .95, (S / 2 - .07) * (.86 + r() * .12), (r() - .5) * .1); x += bw; } } });
}
// 쓰지 않는 가구에 덮어 둔 천: 윗면은 살짝 울고, 옆으로 내려오면서 주름이 깊어지고, 끝단은 들쭉날쭉
function dustSheet(g, H, S, x0, x1, r) {
  const NU = 30, NV = 34, pos = [], idx = [], len = x1 - x0, drop = H * (.42 + r() * .2), hw = S / 2 + .03, tot = hw * 2 + drop * 2, p1 = r() * 6, p2 = r() * 6;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = i / NU, s = (j / NV - .5) * tot, a = Math.abs(s), sg = Math.sign(s) || 1, dn = Math.max(0, a - hw), k = Math.min(1, dn / drop), rip = Math.sin(u * 21 + p1 + sg) * .5 + Math.sin(u * 37 + p2 * sg) * .3, hem = 1 + .12 * Math.sin(u * 7 + p2 + sg * 2);
    pos.push(x0 + len * u + Math.sin(s * 3 + p1) * .03 * (u < .5 ? -1 : 1), H + .035 + (dn ? -dn * hem : .035 * Math.sin(u * 9 + s * 4 + p1) + .02 * Math.cos(s / hw * 1.5)), sg * (Math.min(a, hw) + (dn ? .02 + k * (.045 + .05 * rip) : 0))); if (i < NU && j < NV) { const q = j * (NU + 1) + i; idx.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); const m = peep(mat(['#cfc8b8', '#b9bcc4', '#c9b9a6'][Math.floor(r() * 3)], { r: .97 })); m.side = THREE.DoubleSide; g.add(new THREE.Mesh(q, m));
}
// 진열장 윗판 나무: 긴 쪽으로 흐르는 결, 옹이 몇 개, 판자 이음 두 줄(한 색으로만 칠하면 까만 판때기로 보였음)
let BOARDM = null;
function boardMat(alongX) {
  if (!BOARDM) { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, t = canvasTex(512, 128, x => {
    x.fillStyle = '#5b3d30'; x.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 90; i++) { const y = r() * 128, k = r(); x.strokeStyle = k < .5 ? `rgba(38,22,16,${.1 + r() * .25})` : `rgba(150,104,76,${.06 + r() * .16})`; x.lineWidth = .6 + r() * 2.2; x.beginPath(); x.moveTo(-4, y); x.bezierCurveTo(150, y + (r() - .5) * 9, 340, y + (r() - .5) * 9, 516, y + (r() - .5) * 5); x.stroke(); }
    for (let i = 0; i < 4; i++) { const a = r() * 480 + 16, b = r() * 110 + 9; for (let q = 3; q > 0; q--) { x.strokeStyle = 'rgba(34,18,12,.4)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(a, b, q * 4, q * 2, 0, 0, 7); x.stroke(); } }
    x.fillStyle = 'rgba(20,10,8,.7)'; x.fillRect(0, 42, 512, 1.6); x.fillRect(0, 86, 512, 1.6); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(190,150,116,${.15 + r() * .25})`; x.fillRect(r() * 512, r() < .5 ? r() * 4 : 124 + r() * 4, 6 + r() * 30, 1.2); } });
    BOARDM = [0, 1].map(k => { const c = t.clone(); if (k) { c.center.set(.5, .5); c.rotation = Math.PI / 2; } c.needsUpdate = true; return peep(new THREE.MeshStandardMaterial({ map: c, roughness: .72 })); }); }
  return BOARDM[alongX ? 0 : 1];
}
export function makeBlockAsset(b, theme, r, A, toys) {
  if (!A) return makeBlock(b, theme, r);
  const g = new THREE.Group(), stock = []; g.position.set(b.x, 0, b.z);
  const alongX = b.w >= b.d, L = alongX ? b.w : b.d, S = alongX ? b.d : b.w;
  const SHV = r() < .3 ? ['painted_wooden_shelves'] : ['wooden_display_shelves_01', 'drawer_cabinet', 'wooden_display_shelves_01']; /* 한 진열대에는 어울리는 것끼리만 */
  const row = (names, H, rowZ, face) => { // 한 줄로 늘어놓기(앞이 face 쪽)
    const items = []; let tot = 0, i = 0; while (tot < L - .05 && i < 40) { const p = place(A, names[(i + Math.floor(r() * 2)) % names.length], H); if (!p) break; items.push(p); tot += p.userData.w; i++; }
    if (!items.length) return; const sx = L / tot; let x = -L / 2;
    if (names[0] === 'painted_wooden_shelves' && rowZ <= 0) { const bd = new THREE.Mesh(new THREE.BoxGeometry(alongX ? L + .06 : S + .06, .05, alongX ? S + .06 : L + .06), boardMat(alongX)); bd.position.y = H - .02; bd.castShadow = bd.receiveShadow = true; g.add(bd); } /* 이 진열장은 윗판이 없이 칸막이만 솟아 있어서 위에 올린 장난감이 떠 보였음: 윗판을 덮어 줌 */
    for (const p of items) { const w = p.userData.w * sx; p.scale.x = sx; p.scale.z = Math.min(3.4, (S / 2 >= .35 ? S / 2 : S) / p.userData.d); /* 규칙에서 막히는 폭(S)을 끝까지 채움: 모자라면 빈 곳에 부딪히고 위에 올린 장난감이 떠 보임 */ const lx = x + w / 2, lz = rowZ; x += w;
      const holder = new THREE.Group(); holder.add(p); stock.push(p); p.rotation.y = (face < 0 ? Math.PI : 0) + (theme === 'attic' ? (r() - .5) * .07 : 0); if (alongX) holder.position.set(lx, 0, lz); else { holder.position.set(lz, 0, lx); holder.rotation.y = Math.PI / 2; } g.add(holder); }
  };
  const heap = () => { const n = Math.max(2, Math.round(L / 1.55)), big = Math.floor(r() * 2); let last = -9;
    for (let i = 0; i < n; i++) { const t = ((i + .5) / n - .5) * L + (r() - .5) * .5 * L / n, isBig = i % 2 === big && L > 1.5; if (cover && t > cover[0] - .45 && t < cover[1] + .45) continue; if (isBig) { heapBig(t); continue; }
      /* 작은 무더기: 상자 위 오뚝이, 넘어진 곰과 공, 개어 둔 이불 */ const v = Math.floor(r() * 6), y0 = b.h + .005, yw = alongX ? 0 : Math.PI / 2, q = (r() - .5) * S * .3, P = (a, s) => [b.x + (alongX ? t + a : s), b.z + (alongX ? s : t + a)], kd = (v + i + (last === (v + i) % 3 ? 1 : 0)) % 3; last = kd; const [x, z] = P(0, q);
      if (kd === 0) { const h = toys.one(A, 'gift', v, x, y0, z, .46, .4, .46, yw + (r() - .5) * .7); toys.one(A, 'roly', v + 1, x, y0 + h * .97, z, .28, .3, .28, yw); const [x2, z2] = P(.38, q + .06); toys.one(A, 'ball', v + 2, x2, y0, z2, .26, .26, .26, yw + r()); }
      else if (kd === 1) { toys.one(A, 'bear', v, x, y0, z, .5, .5, .5, yw + (r() - .5) * .6, .92, 'sit'); const [x2, z2] = P(-.4, q - .04); toys.one(A, 'rings', v + 2, x2, y0, z2, .32, .34, .32, yw); const [x3, z3] = P(.36, q + .1); toys.one(A, 'blocks', v + 1, x3, y0, z3, .34, .3, .34, yw + r()); }
      else { const h = toys.prop('quilt', v, x, y0, z, .62, .3, .5, yw + (r() - .5) * .5); toys.one(A, 'drum', v + 1, x, y0 + h - .02, z, .34, .28, .34, yw + r()); } } };
  const heapBig = t0 => { // 다락방 윗면: 누가 올려 둔 짐 한두 무더기. 가운데 큰 것에 인형이 기대거나 올라앉고 나머지는 비움
    { const t = t0, v = Math.floor(r() * 6), W = Math.min(.95, L * .5), D = Math.min(.8, S * .9), yw = alongX ? 0 : Math.PI / 2, P = (a, s) => [b.x + (alongX ? t + a : s), b.z + (alongX ? s : t + a)], sd = r() < .5 ? -1 : 1, y0 = b.h + .005;
      const trunk = r() < .55, [cx, cz] = P(0, 0), h1 = toys.prop(trunk ? 'trunk' : 'quilt', v, cx, y0, cz, W, .42, D, yw + (r() - .5) * .3); let y = y0 + h1 - .02;
      if (trunk && r() < .7) y += toys.prop('quilt', v + 1, cx, y, cz, W * .7, .22, D * .8, yw + (r() - .5) * .4) - .02;
      toys.one(A, 'bear', v + 2, cx, y, cz, .5, .5, .5, yw + (r() - .5) * .8, .92, 'sit');
      const [gx, gz] = P(sd * (W * .5 + .24), (r() - .5) * .1), h2 = toys.one(A, 'gift', v, gx, y0, gz, .42, .4, .42, yw + .3 * sd); if (r() < .6) toys.one(A, 'gift', v + 3, gx, y0 + h2 * .97, gz, .26, .24, .26, yw - .5);
      const [bx, bz] = P(-sd * (W * .5 + .2), S * .12); toys.one(A, ['ball', 'roly', 'drum'][v % 3], v + 1, bx, y0, bz, .36, .36, .36, yw + r()); } };
  const tops = () => { if (theme === 'attic') return heap(); // 윗면: 한 진열대에 두세 가지 물건. 같은 것은 넷까지만 모이고, 무리 사이는 비우고, 크기·방향·자세가 조금씩 다름(복사해 붙인 줄로 보이지 않게)
    const TH = [['bear', 'gift', 'bear'], ['gift', 'roly'], ['roly', 'bear'], ['drum', 'rocket', 'ball'], ['ball', 'top', 'bear'], ['blocks', 'rings', 'bear'], ['bear', 'top', 'gift']], th = TH[Math.floor(r() * TH.length)];
    const nl = Math.max(2, Math.round(L / .6)), ns = Math.max(1, Math.round(S / .68)), cl = L / nl, cs = S / ns, v0 = Math.floor(r() * 6), prop = r() < .34 ? (r() < .5 ? 'carved_wooden_elephant' : 'sungka_board') : null, run = ns > 1 ? 2 : 3;
    let c = 0, left = run - (r() < .5 ? 1 : 0), used = !prop;
    for (let i = 0; i < nl; i++) {
      if (left <= 0) { c++; left = run - (r() < .35 ? 1 : 0); if (!used) { used = true; const p = place(A, prop, .42, 1), t = (i + .5) * cl - L / 2; if (p) { p.position.set(alongX ? t : 0, b.h, alongX ? 0 : t); p.rotation.y = (alongX ? 0 : Math.PI / 2) + (r() - .5) * .5; g.add(p); } continue; } if (r() < .5) continue; }
      { const t = (i + .5) * cl - L / 2; if (cover && t > cover[0] - .3 && t < cover[1] + .3) continue; }
      left--; const kind = th[c % th.length], big = kind === 'bear' ? .52 : .42;
      for (let j = 0; j < ns; j++) { if (r() < .2) continue; const f = .82 + r() * .3, t = (i + .5) * cl - L / 2 + (r() - .5) * cl * .34, q = ((j + .5) * cs - S / 2) * (.72 + r() * .22), out = alongX ? (q < 0 ? Math.PI : 0) : (q < 0 ? -Math.PI / 2 : Math.PI / 2), yaw = out + (r() - .5) * 1.1, act = r();
        const X = b.x + (alongX ? t : q), Z = b.z + (alongX ? q : t), v = kind === 'rocket' || kind === 'drum' ? Math.floor(r() * 6) : v0 + c * 2 + i * 3 + j;
        const h = toys.one(A, kind, v, X, b.h + .005, Z, cl * .9 * f, big * f, cs * .84 * f, yaw, .92, kind === 'bear' ? (act < .4 ? 'sit' : act < .5 ? 'lay' : '') : act < .2 && /rocket|top|rings/.test(kind) ? 'lay' : '');
        if (kind === 'gift' && r() < .4) toys.one(A, 'gift', v + 2, X, b.h + h * .9, Z, cl * .5, big * .55, cs * .5, yaw + .5); } }
  };
  const at = (t, s, yaw) => alongX ? [b.x + t, b.z + s, yaw] : [b.x + s, b.z - t, yaw + Math.PI / 2], lie = f => { const q = new THREE.Group(); if (!alongX) q.rotation.y = Math.PI / 2; g.add(q); f(q); };
  let cover = null; if (theme === 'attic' && (b.k === 'shelf' || b.k === 'wall') && r() < .62) { const c = Math.min(L, 1.5 + r() * 1.4), x = r() < .5 ? -L / 2 - .03 : L / 2 + .03 - c; cover = [x, x + c]; }
  if (b.k === 'rack' && theme === 'mall') lie(q => glassCase(q, b, L, S, r, A, toys, at));
  else if (b.k === 'shelf' && theme === 'ware') lie(q => steelRack(q, b, L, S, r, A, toys, at));
  else if (b.k === 'shelf' || b.k === 'rack') { // 양면 진열대: 등을 맞댄 두 줄
    if (S >= .7) { row(SHV, b.h, -S / 4, -1); row(SHV, b.h, S / 4, 1); } else row(SHV, b.h, 0, 1);
    if (toys) tops(); else for (let i = 0; i < Math.max(1, Math.round(L / 1.4)); i++) { const p = place(A, PROPS[Math.floor(r() * PROPS.length)], .3 + r() * .12, 1); if (!p) continue; const t = (i + .5) / Math.max(1, Math.round(L / 1.4)) * L - L / 2; p.position.set(alongX ? t : (r() - .5) * S * .5, b.h, alongX ? (r() - .5) * S * .5 : t); p.rotation.y = r() * 6.28; g.add(p); }
  } else if (b.k === 'wall') { if (S >= .7) { row(['Shelf_01', 'drawer_cabinet'], b.h, -S / 4, -1); row(['Shelf_01', 'drawer_cabinet'], b.h, S / 4, 1); } else row(['Shelf_01', 'drawer_cabinet'], b.h, 0, 1); if (toys) tops();
  } else if (b.k === 'box') { // 짐 더미: 칸마다 다른 것을 쌓음(큰 종이 상자·나무 궤짝은 크기·방향·색이 조금씩 다르고, 창고엔 나무 통과 자루, 다락엔 여행 가방과 이불 더미)
    const nL = Math.max(1, Math.round(L / .92)), nS = Math.max(1, Math.round(S / .92)), cl = L / nL, cs = S / nS, H = b.h, attic = theme === 'attic', ware = theme === 'ware';
    const TINT = ['#ffffff', '#ffffff', '#e4d8ca', '#f4dcc2', '#d6cfc4', '#fff0dc', '#ecd2b4'];
    const W = attic ? [['carton', 28], ['crate', 12], ['twin', 8], ['trunk', 28], ['quilt', 24]] : ware ? [['carton', 44], ['crate', 24], ['twin', 12], ['barrel', 12], ['sack', 8]] : [['carton', 50], ['crate', 25], ['twin', 25]];
    const pick = () => { let t = 0; for (const q of W) t += q[1]; let q = r() * t; for (const [k, w] of W) { q -= w; if (q <= 0) return k; } return 'carton'; };
    // 모델 하나를 (t: 길이 쪽, s: 폭 쪽, y) 에 바닥 fw × fd, 높이 hh 로 놓음
    const item = (nm, t, s, y, hh, fw, fd, yaw, turn) => { const p = place(A, nm, hh); if (!p) return; if (turn) { p.scale.x = fd / p.userData.w; p.scale.z = fw / p.userData.d; } else { p.scale.x = fw / p.userData.w; p.scale.z = fd / p.userData.d; }
      p.position.set(alongX ? t : s, y, alongX ? s : t); p.rotation.y = yaw + (turn ? Math.PI / 2 : 0) + (alongX ? 0 : Math.PI / 2); p.userData.tint = TINT[Math.floor(r() * TINT.length)]; g.add(p); };
    const cartons = (t, s, y0, hh, n, fw0, fd0) => { const ws = []; let sum = 0; for (let k = 0; k < n; k++) { const w = 1 + .22 * (n - k) + r() * .25; ws.push(w); sum += w; } let y = y0;
      for (let k = 0; k < n; k++) { const h1 = hh * ws[k] / sum, f = (k ? .9 - .05 * k : .96) * (.93 + r() * .08), turn = r() < .3, fw = fw0 * f, fd = fd0 * f; item('cardboard_box_01', t + (r() - .5) * (fw0 - fw), s + (r() - .5) * (fd0 - fd), y, h1, fw, fd, (r() - .5) * .28, turn && Math.abs(fw0 - fd0) < .25); y += h1; } };
    const wx = (t, s) => b.x + (alongX ? t : s), wz = (t, s) => b.z + (alongX ? s : t), yw = () => (alongX ? 0 : Math.PI / 2) + (r() - .5) * .5;
    for (let i = 0; i < nL; i++) for (let j = 0; j < nS; j++) { const t = (i + .5) * cl - L / 2, s = (j + .5) * cs - S / 2; let k = pick(); if (!toys && (k === 'trunk' || k === 'quilt' || k === 'barrel' || k === 'sack')) k = 'carton';
      const n = H < 1 ? 1 : H < 1.75 ? 2 : r() < .55 ? 2 : 3, v = Math.floor(r() * 6);
      if (k === 'carton') cartons(t, s, 0, H, n, cl, cs);
      else if (k === 'crate') { const nc = H < 1 ? 1 : r() < .5 ? 1 : 2, hc = Math.min(.52, H / (nc + .6)); for (let q = 0; q < nc; q++) item('wooden_crate_01', t, s, q * hc, hc, cl * .97, cs * .97, (r() - .5) * .14, cl < cs - .15); if (H - nc * hc > .25) cartons(t, s, nc * hc, H - nc * hc, H - nc * hc > .95 ? 2 : 1, cl * .92, cs * .92); }
      else if (k === 'twin') { for (const d of [-1, 1]) cartons(t + d * cl / 4, s, 0, H * (.82 + r() * .18), Math.max(1, n - (r() < .4 ? 1 : 0)), cl / 2, cs); }
      else if (k === 'barrel') { const hb = Math.min(H, 1.05); toys.prop('barrel', v, wx(t, s), 0, wz(t, s), cl * .98, hb, cs * .98, r() * 6.28); if (H - hb > .3) { if (r() < .5) toys.prop('sack', v, wx(t, s), hb - .01, wz(t, s), cl * .8, H - hb, cs * .8, r() * 6.28); else cartons(t, s, hb, H - hb, 1, cl * .8, cs * .8); } }
      else if (k === 'sack') { const hc = H * .5; cartons(t, s, 0, hc, 1, cl, cs); toys.prop('sack', v, wx(t, s), hc - .045, wz(t, s), cl * .86, H - hc, cs * .86, r() * 6.28); }
      else if (k === 'trunk') { let y = toys.prop('trunk', v, wx(t, s), 0, wz(t, s), cl * 1.04, Math.min(.74, H * .5), cs * 1.04, yw()); if (H - y > .7) y += toys.prop('trunk', v + 2, wx(t, s), y - .02, wz(t, s), cl * .86, .56, cs * .86, yw() + (r() < .4 ? Math.PI / 2 : 0)) - .02; if (H - y > .22) { if (r() < .6) toys.prop('quilt', v, wx(t, s), y - .02, wz(t, s), cl * .8, H - y, cs * .8, yw()); else cartons(t, s, y, H - y, 1, cl * .78, cs * .78); } }
      else { const hc = H < 1 ? 0 : Math.min(.8, H * .45); if (hc) cartons(t, s, 0, hc, 1, cl, cs); let y = hc ? hc - .045 : 0; while (H - y > .2) y += toys.prop('quilt', v + Math.round(y * 3) + i * 3 + j * 5, wx(t, s), y, wz(t, s), cl * .94, Math.min(.62, H - y), cs * .94, yw()) - .01; }
      if (toys && k !== 'trunk' && k !== 'quilt' && k !== 'sack' && r() < .2) toys.toy(A, r, wx(t, s), H + .005, wz(t, s), .46, .44, .46, r() * 6.28, ['bear', 'bear', 'ball', 'gift', 'roly', 'drum']); }
  } else if (b.k === 'stage') { // 둥근 무대 + 고무 오리 가족
    const st = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, 1, 32), mat('#9a2f24', { r: .8 })); st.scale.set(b.w / 2, b.h, b.d / 2); st.position.y = b.h / 2; g.add(st);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32), mat('#e8c77a', { r: .55 })); top.scale.set(b.w / 2 - .05, .03, b.d / 2 - .05); top.position.y = b.h + .01; g.add(top);
    { const duck = (x, z, h, yaw) => { const p = place(A, 'rubber_duck_toy', h, 1); if (p) { p.userData.tint = new THREE.Color(1.15, 1.95, 1); /* 흙빛 주황이던 고무 오리를 노랗게 */ p.position.set(x * b.w / 2, b.h + .02, z * b.d / 2); p.rotation.y = yaw; g.add(p); } }; duck(-.12, -.18, .86, .5); for (let i = 0; i < 5; i++) { const a = 1.95 - i * .42; duck(Math.cos(a) * .74, Math.sin(a) * .74, .27, 1.57 - a + Math.PI / 2); } } /* 큰 오리 뒤를 새끼 오리 다섯이 줄지어 따라감 */
  } else if (b.k === 'counter' || b.k === 'train') {
    const p = place(A, 'WoodenTable_01', b.h); if (p) { p.scale.x = (alongX ? L : S) / p.userData.w; p.scale.z = (alongX ? S : L) / p.userData.d; if (!alongX) p.rotation.y = Math.PI / 2; g.add(p); }
    const old = makeBlock({ ...b, x: 0, z: 0 }, theme, r); // 위에 올린 것(기차·사탕 병)만 살림
    if (b.k === 'train') { const tr = old.userData.train; old.remove(tr); g.add(tr); g.userData.train = tr; g.userData.tr = old.userData.tr; g.userData.sx = old.userData.sx; const track = old.children.find(c => c.geometry && c.geometry.type === 'TorusGeometry'); if (track) g.add(track); }
    else { const jar = old.children.filter(c => c.position.y > b.h); jar.forEach(c => g.add(c)); }
  } else return makeBlock(b, theme, r);
  if (cover) lie(q => dustSheet(q, b.h, S, ...(alongX ? cover : [-cover[1], -cover[0]]), r));
  g.traverse(o => { if (o.isMesh) { o.castShadow = !o.userData.noShadow; o.receiveShadow = true; } });
  if (toys && stock.length) { g.updateMatrixWorld(true); for (const p of stock) stockShelf(toys, p, A, r); }
  mergeStatic(g, A.atlas); // 가구 조각을 한 덩어리로(그리기 횟수 줄이기)
  return g;
}
// 인형 털: 테디 털 사진 무늬를 솜 재질에 입힘
export function furDoll(doll, A) {
  if (!A) return; const done = new Map();
  doll.traverse(o => { if (!o.isMesh || !o.material.sheen) return; let m = done.get(o.material); if (!m) { m = o.material.clone(); const c = A.fur.c.clone(), n = A.fur.n.clone(); c.repeat.set(2, 2); n.repeat.set(2, 2); c.needsUpdate = n.needsUpdate = true; m.map = c; m.normalMap = n; m.normalScale = new THREE.Vector2(.9, .9); m.color.offsetHSL(0, .05, .06); done.set(o.material, m); } o.material = m; });
}

// ---------- 곰인형 진짜 모델: OpenGameArt CC0 "toy bear lowpoly"(assets/doll/LICENSE.md). 각진 원본을 둥글게 다듬고(Loop 세분) 테디 털 무늬를 입힘 ----------
function loopOnce(P, F) {
  const E = new Map(), key = (a, b) => a < b ? a * 1e5 + b : b * 1e5 + a;
  F.forEach(([a, b, c]) => { for (const [u, v, o] of [[a, b, c], [b, c, a], [c, a, b]]) { const k = key(u, v); let e = E.get(k); if (!e) E.set(k, e = { a: Math.min(u, v), b: Math.max(u, v), o: [] }); e.o.push(o); } });
  const nb = P.map(() => []), bd = P.map(() => []);
  for (const e of E.values()) { nb[e.a].push(e.b); nb[e.b].push(e.a); if (e.o.length !== 2) { bd[e.a].push(e.b); bd[e.b].push(e.a); } }
  const NP = P.map((p, i) => {
    if (bd[i].length === 2) { const q = P[bd[i][0]], r = P[bd[i][1]]; return [0, 1, 2].map(k => p[k] * .75 + (q[k] + r[k]) * .125); }
    if (bd[i].length) return p.slice();
    const n = nb[i].length, be = n === 3 ? 3 / 16 : 3 / (8 * n), s = [0, 0, 0]; for (const j of nb[i]) { s[0] += P[j][0]; s[1] += P[j][1]; s[2] += P[j][2]; }
    return [0, 1, 2].map(k => p[k] * (1 - n * be) + s[k] * be);
  });
  for (const e of E.values()) { const A = P[e.a], B = P[e.b]; e.i = NP.length; NP.push(e.o.length === 2 ? [0, 1, 2].map(k => (A[k] + B[k]) * .375 + (P[e.o[0]][k] + P[e.o[1]][k]) * .125) : [0, 1, 2].map(k => (A[k] + B[k]) / 2)); }
  const NF = []; F.forEach(([a, b, c]) => { const ab = E.get(key(a, b)).i, bc = E.get(key(b, c)).i, ca = E.get(key(c, a)).i; NF.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); });
  return [NP, NF];
}
function smoothPart(geo, lv = 2) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, map = new Map(); let P = [], F = [];
  for (let i = 0; i < p.count; i += 3) { const f = []; for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k), ky = Math.round(x * 2e4) + '_' + Math.round(y * 2e4) + '_' + Math.round(z * 2e4); let id = map.get(ky); if (id === undefined) { id = P.length; P.push([x, y, z]); map.set(ky, id); } f.push(id); } if (f[0] !== f[1] && f[1] !== f[2] && f[0] !== f[2]) F.push(f); }
  const bb = a => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; a.forEach(q => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } }); return [lo, hi]; };
  const [l0, h0] = bb(P); for (let i = 0; i < lv; i++) [P, F] = loopOnce(P, F);
  const [l1, h1] = bb(P); P.forEach(q => { for (let k = 0; k < 3; k++) { const c0 = (l0[k] + h0[k]) / 2, c1 = (l1[k] + h1[k]) / 2, sc = (h1[k] - l1[k]) > 1e-6 ? (h0[k] - l0[k]) / (h1[k] - l1[k]) : 1; q[k] = c0 + (q[k] - c1) * sc; } });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); out.setIndex(F.flat()); out.computeVertexNormals(); out.userData.keep = true; return out;
}
function loadBear() {
  return new GLTFLoader().loadAsync('/dollshop-app/assets/doll/bear.glb').then(g => { const B = {}; g.scene.traverse(o => { if (o.isMesh) B[o.name] = { geo: smoothPart(o.geometry, 2), lo: smoothPart(o.geometry, 0), pos: o.position.clone() }; }); return B.body && B.head ? B : null; }).catch(e => { console.warn('bear model', e); return null; });
}
// 털 재질: 테디 털 사진을 세 방향에서 입히고(UV 없이), 밝기 차로 올록볼록하게
const FURM = [], DARKM = new THREE.MeshStandardMaterial({ color: '#1a0f0c', roughness: .18, metalness: .1 });
// 인형이 진열대 뒤로 가도 어디 있는지 보이게: 인형이 그려진 자리는 스텐실 1, 가려진 자리만 옅은 그림자 모양으로 덧그림
// 손전등 빛을 정면으로 받아도 인형 색이 하얗게 타지 않게(갈색 곰이 흰 곰으로 보임): 빛 속에 있을 때만(SOFT 0~1) 밝은 쪽을 눌러 명암은 남기고, 색은 인형 제 색 쪽으로 당김. 메뉴·도감 그림은 그대로
export const SOFT = { value: 0 };
const softLit = m => { if (!m.isMeshStandardMaterial) return m; const old = m.onBeforeCompile, k0 = m.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey ? old.toString() : m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); sh.uniforms.uSoft = SOFT; sh.fragmentShader = 'uniform float uSoft;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '{ float dsL = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (uSoft > .001 && dsL > .2) { vec3 dsC = pow(diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), .001), vec3(1.35)); vec3 dsO = mix(outgoingLight / dsL, dsC, .68); dsO *= .2 * pow(min(dsL, 5.) / .2, .37) / max(dsO.r, max(dsO.g, dsO.b)); outgoingLight = mix(outgoingLight, dsO, uSoft); } }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => k0 + 'soft'; return m; };
const mark = m => { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; return softLit(m); };
const GHOSTM = new THREE.MeshBasicMaterial({ color: '#ffe9c4', transparent: true, opacity: .5, depthFunc: THREE.GreaterDepth, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
export const ghostOn = on => { GHOSTM.visible = !!on; }; // 가구 뒤 윤곽: 들킴 장면에서는 끔
mark(DARKM);
function furMat(A, gold) {
  if (FURM[gold ? 1 : 0]) return FURM[gold ? 1 : 0];
  const m = FURM[gold ? 1 : 0] = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: gold ? .62 : .97, metalness: gold ? .22 : 0, sheen: gold ? .3 : 1, sheenRoughness: .55, sheenColor: new THREE.Color('#fff0dc').multiplyScalar(gold ? .45 : .6) });
  // 털: 양털(플리스) 사진과 그 올록볼록(노멀)을 세 방향에서 입힘(UV 없이). 화면 미분으로 만든 올록볼록은 네모나게 깨져 보여서 노멀 그림을 직접 씀
  m.onBeforeCompile = sh => {
    sh.uniforms.tFur = { value: A.fur.c }; sh.uniforms.tFurN = { value: A.fur.n }; sh.uniforms.uFur = { value: 2.6 }; sh.uniforms.uBump = { value: gold ? .2 : .42 }; // 털 요철: .8 은 가까이서 거칠게 뭉쳐 보여서 절반으로(가까이서 확인)
    sh.vertexShader = 'varying vec3 vPl;varying vec3 vNl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl = position; vNl = normal;');
    sh.fragmentShader = 'uniform sampler2D tFur;uniform sampler2D tFurN;uniform float uFur;uniform float uBump;uniform mat3 normalMatrix;varying vec3 vPl;varying vec3 vNl;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 fN = normalize(vNl); vec3 fw = pow(abs(fN), vec3(4.)); fw /= (fw.x + fw.y + fw.z); vec3 fp = vPl * uFur;\nvec3 furC = texture2D(tFur, fp.zy).rgb * fw.x + texture2D(tFur, fp.xz).rgb * fw.y + texture2D(tFur, fp.xy).rgb * fw.z;\nfloat furL = dot(furC, vec3(.3333)); diffuseColor.rgb *= mix(.8, 1.06, smoothstep(.42, .8, furL));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 tX = (texture2D(tFurN, fp.zy).xy * 2. - 1.) * uBump, tY = (texture2D(tFurN, fp.xz).xy * 2. - 1.) * uBump, tZ = (texture2D(tFurN, fp.xy).xy * 2. - 1.) * uBump;\nvec3 nO = normalize(vec3(fN.x, fN.y + tX.y, fN.z + tX.x) * fw.x + vec3(fN.x + tY.x, fN.y, fN.z + tY.y) * fw.y + vec3(fN.x + tZ.x, fN.y + tZ.y, fN.z) * fw.z); normal = normalize(normalMatrix * nO); }');
  };
  m.customProgramCacheKey = () => 'fur2' + (gold ? 1 : 0);
  return mark(m);
}
const GLINTG = new THREE.SphereGeometry(1, 10, 8), GLINTM = mark(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
// 굵은 털실 뜨개 무늬(브이 자 코 4줄 × 8단, 손으로 그림). kind 'b' = 올록볼록용 회색, 'c' = 색에 곱하는 밝은 무늬. rx·ry = 되풀이, rot = 1 이면 코 줄이 u 쪽으로 눕게 돌림
const KNIT = {};
function knitTex(kind, rx, ry, rot) {
  const key = kind + rx + '_' + ry + '_' + rot; if (KNIT[key]) return KNIT[key];
  const base = wtex('knit_' + kind, 128, 128, (x, w, h) => { const [bg, c1, c2, c3] = kind === 'b' ? ['#3c3c3c', '#7a7a7a', '#bdbdbd', '#ffffff'] : ['#b4b4b4', '#d6d6d6', '#f0f0f0', '#ffffff']; x.fillStyle = bg; x.fillRect(0, 0, w, h); x.lineCap = 'round'; for (const [lw, col] of [[11, c1], [7, c2], [3, c3]]) { x.lineWidth = lw; x.strokeStyle = col; for (let c = 0; c < 4; c++) for (let r = -1; r <= 8; r++) { const cx = c * 32 + 16, y = r * 16; x.beginPath(); x.moveTo(cx - 9, y - 3); x.lineTo(cx - 3, y + 13); x.moveTo(cx + 9, y - 3); x.lineTo(cx + 3, y + 13); x.stroke(); } } });
  if (kind === 'b') base.colorSpace = THREE.NoColorSpace;
  const t = base.clone(); t.repeat.set(rx, ry); t.rotation = rot ? Math.PI / 2 : 0; t.needsUpdate = true; return KNIT[key] = t;
}
const RC = new THREE.Raycaster();
// 바느질 자국: 앞(+z)에서 겉면으로 쏘아 그 자리에 작은 실 조각을 놓음. pts = [시작, 끝, 시작, 끝, …] (x, y)
function stitchLine(target, pts, m, maxLen = .08, wd = .011) {
  const P = [], geos = [], mw = target.matrixWorld.clone(); target.matrixWorld.identity(); // 조각 자기 좌표에서 쏨
  for (const [x, y] of pts) { RC.set(new THREE.Vector3(x, y, 2), new THREE.Vector3(0, 0, -1)); const h = RC.intersectObject(target, false)[0]; P.push(h ? [h.point.clone(), h.face.normal.clone()] : null); }
  target.matrixWorld.copy(mw);
  for (let i = 0; i + 1 < P.length; i += 2) { if (!P[i] || !P[i + 1]) continue; const [a, na] = P[i], [b] = P[i + 1], up = b.clone().sub(a), len = up.length(); if (len < 1e-4 || len > maxLen) continue; up.normalize(); const z = na.clone().addScaledVector(up, -na.dot(up)).normalize(), xx = new THREE.Vector3().crossVectors(up, z), g = new THREE.BoxGeometry(wd, len, .008); g.applyMatrix4(new THREE.Matrix4().makeBasis(xx, up, z).setPosition(a.clone().add(b).multiplyScalar(.5).addScaledVector(z, .003))); geos.push(g); }
  if (!geos.length) return null; const o = new THREE.Mesh(mergeGeometries(geos), m); o.renderOrder = 5; return o;
}
// ---------- 인형마다 다른 생김새: 색만 다르면 모으는 맛이 없어서 종류(kind)마다 귀·모자·꼬리·무늬를 덧붙임. 겉모습일 뿐 빠르기·들킴과는 무관 ----------
// 곰 몸통 겉면(높이 .05 마다 잰 반너비·앞 깊이·뒤 깊이). ph = 0 이 앞(+z), off = 겉면에서 띄우는 거리
const BODY_AX = [.07, .143, .18, .196, .201, .196, .185, .168, .138, .074], BODY_FZ = [.158, .188, .206, .219, .223, .215, .201, .167, .104, .045], BODY_BZ = [.05, .126, .183, .21, .219, .215, .218, .21, .195, .135];
const bodyLa = (a, y) => { const t = Math.min(8.999, Math.max(0, y / .05)), i = Math.floor(t); return a[i] + (a[i + 1] - a[i]) * (t - i); };
let BODYM = null; // 지금 만드는 인형의 몸통: 있으면 겉면을 실제로 쏘아 찾음(종류마다 몸통 모양이 달라서)
function ring(y, t, c) { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const ph = i / 40 * Math.PI * 2; return bodySurf(y(ph), ph, .0005); }), true), 80, t, 6, true), mat(c, { r: .95 })); o.castShadow = true; o.renderOrder = 5; return o; }
function bodySurf(y, ph, off = .008) { if (BODYM) { const mw = BODYM.matrixWorld.clone(), sn = Math.sin(ph), cs = Math.cos(ph); BODYM.matrixWorld.identity(); RC.set(new THREE.Vector3(sn, y, cs), new THREE.Vector3(-sn, 0, -cs)); const h = RC.intersectObject(BODYM, false)[0]; BODYM.matrixWorld.copy(mw); if (h) { const q = 1 - h.distance + off; return new THREE.Vector3(sn * q, y, cs * q); } }
  const r = 1 / Math.hypot(Math.sin(ph) / bodyLa(BODY_AX, y), Math.cos(ph) / bodyLa(Math.cos(ph) >= 0 ? BODY_FZ : BODY_BZ, y)) + off; return new THREE.Vector3(Math.sin(ph) * r, y, Math.cos(ph) * r); }
const X4 = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const SPH = (r = 1, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
// 조각 하나: 꼭짓점 색(색 또는 (x, y, z) => 색)을 입히고 자리로 옮김
function bit(g, col, m) {
  const P = g.attributes.position, c = new Float32Array(P.count * 3), k = new THREE.Color();
  for (let i = 0; i < P.count; i++) { k.set(typeof col === 'function' ? col(P.getX(i), P.getY(i), P.getZ(i)) : col); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (m) g.applyMatrix4(m); return g;
}
// 조각들을 한 덩이로 합쳐 붙임(진열대 뒤에서 비쳐 보이는 윤곽 포함)
function bits(gs, mat, parent, ghost = true) {
  if (!gs.length) return null; let g = gs[0]; if (gs.length > 1) { g = mergeGeometries(gs, false); gs.forEach(x => x.dispose()); if (!g) return null; }
  const me = new THREE.Mesh(g, mat); me.castShadow = true; me.renderOrder = 5; if (ghost) { const gh = new THREE.Mesh(g, GHOSTM); gh.renderOrder = 9; me.add(gh); } parent.add(me); return me;
}
function shapeBear(K, { head, bodyG, fur, skin, u }) {
  const cB = skin.body, cL = skin.belly, cE = skin.ear, hs = [], bs = [], PINK = '#ffc4d2';
  let tick = null, T = 0, fl = 0;
  const ease = (dt, mv, fz) => { T += dt * (1 - fz) * (1 + mv); fl += (mv - fl) * Math.min(1, dt * 5) * (1 - fz); };
  const pivot = (parent, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); parent.add(g); return g; };
  const shiny = o => mark(new THREE.MeshStandardMaterial(o)), V3 = p => new THREE.Vector3(p[0], p[1], p[2]);
  if (K === 'berry') {
    // 딸기 모자: 뒤로 눌러 쓴 빨간 털모자, 씨, 초록 꼭지
    const RX = .236, RY = .262, RZ = .193, TH = -.35, t0 = .36 * Math.PI, R4 = X4(0, .2, 0, 1, 1, 1, TH), pts = [[.86, .37], [.93, .352], [.966, .384], [.955, .424]].map(p => new THREE.Vector2(p[0], p[1]));
    for (let i = 0; i <= 9; i++) { const t = t0 * (1 - i / 9); pts.push(new THREE.Vector2(Math.max(.002, Math.sin(t)), Math.cos(t))); }
    hs.push(bit(new THREE.LatheGeometry(pts, 26), (x, y) => y < .43 ? '#c4263a' : '#e63a50', X4(0, .2, 0, RX, RY, RZ, TH)));
    const on = (t, ph, k = 1.012) => new THREE.Vector3(Math.sin(t) * Math.cos(ph) * RX * k, Math.cos(t) * RY * k, Math.sin(t) * Math.sin(ph) * RZ * k).applyMatrix4(R4);
    [[.1, 4, .4], [.2, 7, 0], [.3, 9, .3]].forEach(([t, n, o]) => { for (let i = 0; i < n; i++) { const p = on(t * Math.PI, o + i / n * Math.PI * 2); hs.push(bit(SPH(.0125, 6, 4), '#ffe9a6', X4(p.x, p.y, p.z))); } });
    const top = on(0, 0, 1);
    for (let k = 0; k < 6; k++) hs.push(bit(SPH(1, 8, 6), '#3f9b4b', X4(top.x, top.y + .004, top.z, 1, 1, 1, TH).multiply(X4(0, 0, 0, 1, 1, 1, 0, k * Math.PI / 3 + .5, 0)).multiply(X4(0, -.016, .07, .04, .009, .085, .34))));
    hs.push(bit(new THREE.CylinderGeometry(.011, .016, .05, 6), '#2f7a3a', X4(top.x, top.y + .024, top.z - .004, 1, 1, 1, TH - .2, 0, .25)));
    u.pile.position.y += .055;
  } else if (K === 'rabbit') {
    // 긴 귀 둘(한쪽이 더 기울어짐) + 솜 꼬리. 걸으면 귀가 뒤로 젖혀지며 팔랑
    const ear = (s, lean) => { const pv = pivot(head, s * .125, .352, -.02, -.1, 0, -s * lean); bits([bit(SPH(1, 14, 10), cB, X4(0, .17, 0, .052, .2, .03)), bit(SPH(1, 12, 8), PINK, X4(0, .172, .02, .031, .15, .014))], fur, pv); return pv; };
    const e1 = ear(1, .3), e2 = ear(-1, .46); e1.scale.setScalar(1.15); e2.scale.setScalar(1.15); /* 위에서 내려다봐도 긴 귀로 보이게 뒤로 눕히고 벌림 */ bs.push(bit(SPH(.064, 10, 8), cL, X4(0, .09, -.212)));
    tick = (dt, mv, fz) => { ease(dt, mv, fz); const w = Math.sin(T * 8) * .1 * fl; e1.rotation.x = -.38 - fl * .3 + w; e2.rotation.x = -.42 - fl * .34 - w; };
  } else if (K === 'bee') {
    // 더듬이 둘, 몸통 줄무늬 두 줄, 등에 반투명 날개. 걸으면 날개가 파르르
    const DK = '#3a2416', ant = s => { const pv = pivot(head, s * .06, .382, .045); bits([bit(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -.01, 0), new THREE.Vector3(s * .015, .085, .02), new THREE.Vector3(s * .07, .12, .06)), 8, .009, 6), DK), bit(SPH(.027, 10, 8), DK, X4(s * .07, .12, .06))], fur, pv); return pv; };
    const a1 = ant(1), a2 = ant(-1);
    const band = (y0, y1) => { const NU = 40, NV = 6, pos = [], uv = [], idx = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const p = bodySurf(y0 + (y1 - y0) * j / NV, i / NU * Math.PI * 2, j % NV ? .0045 : -.004); pos.push(p.x, p.y, p.z); uv.push(i / NU, j / NV); if (i < NU && j < NV) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, b, c, b, d, c); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return bit(g, DK); };
    bs.push(band(.055, .125), band(.2, .275)); for (const y of [.055, .125, .2, .275]) bodyG.add(ring(() => y, .0045, '#2a180e')); /* 띠 가장자리를 끈으로 눌러 박음 */
    const wmat = shiny({ color: '#f4fbff', transparent: true, opacity: .62, roughness: .22, side: THREE.DoubleSide }), wing = s => { const pv = pivot(bodyG, s * .05, .35, -.2, .15, s * .55, s * .3); const m = new THREE.Mesh(SPH(1, 12, 8).applyMatrix4(X4(s * .075, .06, 0, .082, .125, .01)), wmat); m.renderOrder = 6; pv.add(m); return pv; };
    const w1 = wing(1), w2 = wing(-1);
    tick = (dt, mv, fz) => { ease(dt, mv, fz); const f = Math.sin(T * 26) * .35 * fl + Math.sin(T * 2.2) * .06; w1.rotation.y = .55 + f; w2.rotation.y = -.55 - f; a1.rotation.z = Math.sin(T * 7) * .12 * fl; a2.rotation.z = -a1.rotation.z; };
  } else if (K === 'sheep') {
    // 머리 위와 뒤통수의 몽실몽실한 양털, 옆으로 처진 귀, 털 뭉치 꼬리
    [[0, .405, -.01, .082], [.1, .385, .03, .066], [-.1, .385, .03, .066], [.125, .37, -.07, .068], [-.125, .37, -.07, .068], [0, .39, .08, .06], [0, .365, -.13, .072], [.085, .31, -.155, .062], [-.085, .31, -.155, .062], [0, .27, -.185, .06]].forEach(([x, y, z, r]) => hs.push(bit(SPH(r, 10, 8), cL, X4(x, y, z, 1, .9, 1))));
    for (const s of [1, -1]) hs.push(bit(SPH(1, 12, 8), cE, X4(s * .25, .285, 0, .082, .034, .048, 0, 0, -s * .5)));
    bs.push(bit(SPH(.066, 10, 8), cL, X4(0, .1, -.212)));
    u.pile.position.y += .07;
  } else if (K === 'cat') {
    // 뾰족한 귀, 수염, 길게 말려 올라간 꼬리. 꼬리는 살랑살랑
    for (const s of [1, -1]) { hs.push(bit(new THREE.ConeGeometry(.075, .14, 14), cB, X4(s * .135, .395, -.005, 1, 1, .5, 0, 0, -s * .3)), bit(new THREE.ConeGeometry(.045, .09, 10), '#f2a3b3', X4(s * .132, .385, .017, 1, 1, .5, 0, 0, -s * .3)));
      for (let k = -1; k <= 1; k++) hs.push(bit(new THREE.CylinderGeometry(.0035, .0035, .11, 5), '#f6efe2', X4(s * .155, .152 + k * .02, .15, 1, 1, 1, 0, s * .25, Math.PI / 2 + k * .2 * s))); }
    const tp = pivot(bodyG, 0, .07, -.185), tc = new THREE.CatmullRomCurve3([[0, 0, .02], [.02, .02, -.12], [.09, .1, -.215], [.17, .22, -.245], [.205, .34, -.2]].map(V3));
    bits([bit(new THREE.TubeGeometry(tc, 18, .03, 8), cB), bit(SPH(.031, 10, 8), cB, X4(.205, .34, -.2))], fur, tp);
    tick = (dt, mv, fz) => { ease(dt, mv, fz); tp.rotation.y = Math.sin(T * 3.1) * (.12 + .3 * fl); tp.rotation.x = Math.sin(T * 2.3) * .05; };
  } else if (K === 'elephant') {
    // 부채 같은 큰 귀(안쪽 분홍)와 끝이 말려 올라간 코. 걸으면 귀가 펄럭, 코가 흔들
    const ear = s => { const pv = pivot(head, s * .2, .25, -.03, 0, s * .3, 0); bits([bit(SPH(1, 16, 10), cB, X4(s * .115, 0, 0, .135, .16, .028)), bit(SPH(1, 14, 8), cE, X4(s * .118, -.004, .017, .1, .122, .018))], fur, pv); return pv; };
    const e1 = ear(1), e2 = ear(-1);
    const tp = pivot(head, 0, .17, .17), tc = new THREE.CatmullRomCurve3([[0, 0, 0], [0, -.04, .085], [0, -.11, .135], [0, -.17, .165], [0, -.2, .215], [0, -.17, .26]].map(V3)), tg = new THREE.TubeGeometry(tc, 18, 1, 10), P = tg.attributes.position, U = tg.attributes.uv, c = new THREE.Vector3(), rad = t => .06 - .027 * t;
    for (let i = 0; i < P.count; i++) { const t = U.getX(i); tc.getPointAt(t, c); const r = rad(t); P.setXYZ(i, c.x + (P.getX(i) - c.x) * r, c.y + (P.getY(i) - c.y) * r, c.z + (P.getZ(i) - c.z) * r); } tg.computeVertexNormals();
    bits([bit(tg, cB), bit(SPH(rad(1), 10, 8), cB, X4(0, -.17, .26))], fur, tp);
    tick = (dt, mv, fz) => { ease(dt, mv, fz); const f = Math.sin(T * 6) * .22 * fl + Math.sin(T * 1.8) * .04; e1.rotation.y = .3 + f; e2.rotation.y = -.3 - f; tp.rotation.z = Math.sin(T * 5) * .14 * fl; tp.rotation.x = -fl * .12; };
  } else if (K === 'beret') {
    // 비스듬히 쓴 보라색 베레모
    hs.push(bit(SPH(1, 18, 10), '#5a3d9e', X4(-.02, .408, -.01, .195, .052, .178, -.08, 0, .2)), bit(new THREE.CylinderGeometry(.13, .14, .03, 18), '#47307e', X4(-.012, .378, -.01, 1, 1, .9, -.08, 0, .2)), bit(new THREE.CylinderGeometry(.007, .009, .034, 6), '#47307e', X4(-.032, .47, -.012, 1, 1, 1, 0, 0, .35)));
    u.pile.position.y += .05;
  } else if (K === 'dog') {
    // 축 늘어진 긴 귀, 한쪽 눈가의 밝은 얼룩, 짧은 꼬리. 걸으면 귀가 덜렁, 꼬리가 살랑
    const ear = s => { const pv = pivot(head, s * .185, .345, -.01, 0, 0, s * .12); bits([bit(SPH(1, 14, 10), cE, X4(s * .03, -.12, 0, .05, .15, .078))], fur, pv); return pv; };
    const e1 = ear(1), e2 = ear(-1); hs.push(bit(SPH(1, 12, 8), cL, X4(.072, .27, .14, .066, .07, .021, 0, .25, 0)));
    const tp = pivot(bodyG, 0, .15, -.2, -.7, 0, 0); bits([bit(new THREE.CapsuleGeometry(.03, .1, 4, 10), cB, X4(0, .06, 0))], fur, tp);
    tick = (dt, mv, fz) => { ease(dt, mv, fz); const f = Math.sin(T * 9) * .12 * fl; e1.rotation.z = .12 + fl * .3 + f; e2.rotation.z = -.12 - fl * .3 + f; e1.rotation.x = e2.rotation.x = Math.sin(T * 9 + 1) * .18 * fl; tp.rotation.z = Math.sin(T * 13) * .45 * (.2 + fl); };
  } else if (K === 'panda') {
    // 눈가의 검은 얼룩(팔다리·귀는 검은 털)
    for (const s of [1, -1]) hs.push(bit(SPH(1, 12, 8), '#27272b', X4(s * .074, .266, .14, .054, .072, .02, 0, s * .3, s * .42)));
  } else if (K === 'unicorn') {
    // 이마의 꼬인 뿔, 뾰족한 귀, 뒤통수의 무지개 갈기와 꼬리
    const horn = new THREE.Mesh(bit(new THREE.ConeGeometry(.036, .18, 12, 8), (x, y, z) => { const a = Math.atan2(z, x) / (Math.PI * 2) + (y + .09) / .18 * 2.4; return a - Math.floor(a) < .5 ? '#fff3d6' : '#ffc64a'; }, X4(0, .424, .168, 1, 1, 1, .5)), shiny({ vertexColors: true, roughness: .3, metalness: .25, emissive: '#5a3a00', emissiveIntensity: .25 })); horn.castShadow = true; horn.renderOrder = 5; head.add(horn);
    for (const s of [1, -1]) hs.push(bit(new THREE.ConeGeometry(.055, .115, 12), cB, X4(s * .15, .385, -.03, 1, 1, .5, 0, 0, -s * .45)), bit(new THREE.ConeGeometry(.032, .07, 8), PINK, X4(s * .147, .378, -.012, 1, 1, .5, 0, 0, -s * .45)));
    const RB = ['#c9605c', '#d99a4e', '#dcbf62', '#6f9e72', '#5a87ad', '#8a6fa8'];
    // 갈기: 이마에서 한쪽으로 넘겨 귀 옆으로 흘러내림 + 뒤통수
    [[-.02, .392, .135, .055, .04, .05, .45], [-.085, .4, .1, .056, .05, .06, .6], [-.145, .365, .08, .05, .066, .062, .5], [-.186, .295, .075, .042, .078, .062, .2], [-.202, .205, .07, .04, .082, .058, 0], [-.192, .115, .06, .034, .078, .05, -.2]].forEach(([x, y, z, a, b, c, w], i) => hs.push(bit(SPH(1, 12, 8), RB[i], X4(x, y, z, a, b, c, 0, 0, w))));
    RB.forEach((c, i) => { const a = .55 + i * .3; hs.push(bit(SPH(1, 10, 8), c, X4(-.01 * i, .2 + .2 * Math.cos(a), -.185 * Math.sin(a) - .012, .06 - i * .004, .05, .05))); });
    const tp = pivot(bodyG, 0, .13, -.215); bits([bit(SPH(.05, 10, 8), RB[5], X4(0, 0, -.01)), bit(SPH(.046, 10, 8), RB[4], X4(0, -.055, -.045)), bit(SPH(.04, 10, 8), RB[0], X4(0, -.11, -.065))], fur, tp);
    tick = (dt, mv, fz) => { ease(dt, mv, fz); tp.rotation.z = Math.sin(T * 6) * .3 * fl; tp.rotation.x = fl * .35; };
  } else if (K === 'crown') {
    // 금관: 뾰족한 다섯 갈래와 붉고 푸른 보석. 사탕은 관 안에 쌓임
    const cg = [new THREE.CylinderGeometry(.122, .104, .05, 24, 1, true)], jw = [];
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, b = a + Math.PI / 5; cg.push(new THREE.ConeGeometry(.03, .065, 8).applyMatrix4(X4(Math.sin(a) * .12, .055, Math.cos(a) * .12)), SPH(.014, 8, 6).applyMatrix4(X4(Math.sin(a) * .12, .094, Math.cos(a) * .12))); jw.push(bit(SPH(.014, 8, 6), k % 2 ? '#3a7bf0' : '#e0284a', X4(Math.sin(b) * .115, 0, Math.cos(b) * .115))); }
    const cr = pivot(head, 0, .392, -.005, -.06, 0, .07), gm = shiny({ color: '#ffd35a', roughness: .28, metalness: .8, emissive: '#7a5200', emissiveIntensity: .35, side: THREE.DoubleSide });
    bits([mergeGeometries(cg, false)], gm, cr); bits(jw, shiny({ vertexColors: true, roughness: .15, metalness: .3, emissive: '#30101a', emissiveIntensity: .3 }), cr, false);
  }
  bits(hs, fur, head); bits(bs, fur, bodyG);
  if (tick) { u.shapeTick = tick; tick(0, 0, 0); }
}
// 몸매: 한 몸에 색만 바꾼 티가 나지 않게 종류마다 몸통(가로·세로·앞뒤)·다리 길이·머리 크기·단추 눈 크기가 다름. 겉모습일 뿐
const BUILD = {
  berry: [1.1, .93, 1.06, .9, 1, 1.05], rabbit: [.82, 1.04, .86, 1.3, .97, .86], bee: [1.16, 1, 1.18, .76, .93, 1.45], sheep: [1.24, .97, 1.15, .7, .92, 1.05], cat: [.8, 1.02, .82, 1.24, 1, 1.45], elephant: [1.26, 1.02, 1.12, .72, 1.05, .8],
  beret: [.92, 1.12, .94, 1.08, .96, 1.2], dog: [.86, .86, .88, .94, 1.16, 1.42], panda: [1.12, .95, 1.1, .86, 1.04, .95], unicorn: [.84, .9, .88, 1.16, 1.12, 1.38], crown: [1.06, 1.06, 1.05, 1, 1, 1.3] };
// 생김새: b = 몸통 너비(아래에서 위로 네 자리), h = 머리 가로·세로·앞뒤, t = 볼 쪽이 넓은 정도(음수면 이마 쪽), mz = 주둥이 가로·세로·앞으로 나온 정도, n = 코 [가로, 세로, 색], arm = 팔 굵기·길이, eye = 눈 종류
const FORM = {
  berry: { b: [1.02, 1.06, 1, .95], h: [1.05, .95, 1], t: .16, mz: [.9, .85, .8], n: [.8, .75, '#7c2836'], arm: [1.05, .9], eye: 'felt' },
  rabbit: { b: [1.16, 1.12, .92, .88], h: [.88, 1.05, .95], t: .12, mz: [.74, .66, .62], n: [.62, .55, '#c97a86'], arm: [.86, 1.08], eye: 'dot' },
  bee: { b: [.92, 1.06, 1.04, 1], h: [1.03, 1, 1], t: 0, mz: [.8, .72, .55], n: [.55, .55], arm: [.95, .84], eye: 'goggle' },
  sheep: { b: [1.04, 1.06, 1.03, 1], h: [.88, 1.02, 1.04], t: -.16, mz: [.82, 1.12, 1.05], n: [.7, .5, '#6b4b42'], arm: [.86, .92], eye: 'sleep' },
  cat: { b: [1.02, .92, .96, 1], h: [1.17, .9, 1], t: .06, mz: [.78, .6, .55], n: [.55, .5, '#c4717d'], arm: [.84, 1.05], eye: 'almond' },
  elephant: { b: [1.12, 1.08, 1, .95], h: [1.06, 1, 1], t: -.12, mz: [1, 1, 1], arm: [1.12, .95], eye: 'dot' },
  beret: { b: [1.14, 1.12, .92, .82], h: [.93, 1.07, 1], t: .2, mz: [.92, .9, 1], n: [1.05, .7, '#4a3046'], arm: [.9, 1.06], eye: 'lid' },
  dog: { b: [.86, .9, 1.1, 1.12], h: [1, .95, 1.04], t: -.14, mz: [1.08, 1.05, 1.5], n: [1.35, 1.1], arm: [1, 1.02], eye: '' },
  panda: { b: [1.18, 1.1, 1, .95], h: [1.14, .93, 1], t: .16, mz: [.86, .78, .7], n: [.9, .7], arm: [1.12, .95], eye: 'dot' },
  unicorn: { b: [1.1, 1.02, .9, .86], h: [.86, 1, 1.02], t: -.12, mz: [.88, 1.12, 1.62], n: null, arm: [.88, 1.04], eye: 'lash' },
  crown: { b: [.9, 1, 1.12, 1.14], h: [1.06, 1.02, 1], t: .24, mz: [1.12, .95, 1.05], n: [1.2, .9, '#4d2c12'], arm: [1.1, 1], eye: 'glad' } };
const lerp4 = (a, y) => { const t = Math.min(2.999, Math.max(0, y / .15)), i = Math.floor(t), k = t - i; return a[i] + (a[i + 1] - a[i]) * k * k * (3 - 2 * k); };
// 배에 덧댄 천(턱받이·세모 수건): 몸통 겉면을 따라 휘어짐. low(k) = 옆으로 k(-1~1) 간 자리의 아래 끝 높이
function chestCloth(half, top, low, col, edge) {
  const NU = 16, NV = 7, pos = [], c = [], idx = [], A0 = new THREE.Color(col), B0 = new THREE.Color(edge); for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const k = i / NU * 2 - 1, y0 = low(k), p = bodySurf(top + (y0 - top) * j / NV, k * half, .012 + .006 * j / NV), q = j === NV || i === 0 || i === NU ? B0 : A0; pos.push(p.x, p.y, p.z); c.push(q.r, q.g, q.b); if (i < NU && j < NV) { const a = j * (NU + 1) + i, b = a + 1, d = a + NU + 1; idx.push(a, d, b, b, d, d + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// 목에 두른 것: 목도리는 솜곰이만. 나머지는 저마다 다른 것(없는 인형도 있음)
function neckwear(K, bodyG, hp) {
  const out = [], G0 = new THREE.Group(); G0.position.copy(hp).add(new THREE.Vector3(0, .015, .012)); bodyG.add(G0); out.push(G0); const cloth = (c, o = {}) => mark(new THREE.MeshStandardMaterial({ color: c, roughness: .93, side: THREE.DoubleSide, ...o })), metal = c => mark(new THREE.MeshStandardMaterial({ color: c, roughness: .35, metalness: .15 }));
  const add = (g, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.renderOrder = 5; par.add(o); if (par !== G0) out.push(o); return o; }, on = (o, y, ph, off) => { o.position.copy(bodySurf(y, ph, off)).sub(G0.position); return o; }, band = (t, c) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const ph = i / 24 * TAU2; return bodySurf(.35 - .028 * Math.cos(ph), ph, t * .45); }), true), 48, t, 7, true), cloth(c), bodyG);
  if (K === 'berry') { const m = cloth('#4c8440'); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, o = add(SPH(1, 8, 6), m, G0, 0, 0, 0); on(o, .345, a, .034); o.scale.set(.06, .013, .098); o.rotation.set(.75, a, 0, 'YXZ'); } }
  else if (K === 'rabbit') { band(.012, '#33508c'); const m = cloth('#33508c'); for (const s of [1, -1]) { const o = add(new THREE.ConeGeometry(.05, .1, 10), m, G0); on(o, .32, s * .26, .026); o.rotation.z = s * Math.PI / 2; o.scale.z = .5; } const o = add(SPH(.021, 8, 6), m, G0); on(o, .32, 0, .03); o.scale.z = .8; }
  else if (K === 'sheep') { band(.011, '#8a5a34'); const b = add(SPH(.042, 14, 10), metal('#d9a93a'), G0), sl = add(new THREE.BoxGeometry(.05, .007, .02), DARKM, G0); on(b, .285, 0, .034); on(sl, .271, 0, .068); b.scale.y = 1.06; sl.renderOrder = 6; }
  else if (K === 'cat') { band(.017, '#b3342c'); const t = add(new THREE.CylinderGeometry(.036, .036, .008, 18), metal('#e4c876'), G0); on(t, .282, 0, .014); t.rotation.x = Math.PI / 2 - .25; }
  else if (K === 'elephant') { band(.013, '#d8703f'); add(chestCloth(.95, .385, k => .385 - .2 * Math.sqrt(1 - k * k * .96), '#fbf7ec', '#d8703f'), cloth('#ffffff', { vertexColors: true }), bodyG); }
  else if (K === 'dog') { band(.02, '#b5382f'); add(chestCloth(.8, .385, k => .37 - .2 * (1 - Math.abs(k)), '#b5382f', '#f3e8d2'), cloth('#ffffff', { vertexColors: true }), bodyG); }
  else if (K === 'beret') { band(.03, '#e9dfc6'); const k = add(SPH(.036, 10, 8), cloth('#e9dfc6'), G0); on(k, .345, .36, .03); for (const s of [0, 1]) { const o = add(new THREE.CapsuleGeometry(.026, .06, 3, 8), k.material, G0); on(o, .28, .28 + s * .28, .016); o.rotation.z = .1 + s * .45; o.scale.z = .4; } }
  else if (K === 'unicorn') { band(.008, '#6a4c93'); ['#d9705f', '#e3ac38', '#5f9b6a', '#3f7fb5', '#7a5aa8'].forEach((c, i) => { const a = (i - 2) * .27; on(add(SPH(.026, 10, 8), cloth(c, { roughness: .5 }), G0), .35 - .028 * Math.cos(a), a, .012); }); }
  else if (K === 'crown') { band(.014, '#8f2a30'); for (const s of [1, -1]) { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.375, .62], [.33, .42], [.28, .2], [.235, .04]].map(([y, ph]) => bodySurf(y, ph * s, .008))), 12, .013, 6), cloth('#8f2a30'), bodyG); } const t = add(new THREE.CylinderGeometry(.05, .05, .014, 20), metal('#f7e3a4'), G0); on(t, .2, 0, .012); t.rotation.x = Math.PI / 2 - .1; }
  return out;
}
// 눈: 종류마다 다른 눈(펠트를 덧댄 눈, 점 눈, 왕눈, 감은 눈, 아몬드 눈, 졸린 눈, 속눈썹, 웃는 눈)
// 붙잡힌 순간의 놀란 얼굴: 흰자가 크게 드러나고 눈동자는 점이 되고 입은 동그랗게 벌어짐(그 자리에서 처음 쓸 때 만듦)
function shockFace(head, EYES, my, mz, hide, mouth) {
  let g = null, was = null, on = false;
  return v => {
    if (v === on) return; on = v;
    if (!g) { g = new THREE.Group(); head.add(g); const wm = mark(new THREE.MeshStandardMaterial({ color: '#fbf8f0', roughness: .35 })), put = (m, x, y, z, a, b, c) => { const o = new THREE.Mesh(SPH(1, 18, 14), m); o.position.set(x, y, z); o.scale.set(a, b, c); o.renderOrder = 7; g.add(o); return o; };
      for (const [E, hx, hy] of EYES) { const s = Math.sign(E.x), w = put(wm, E.x + s * .004, E.y + .006, E.z + .002, hx * 1.5, hy * 1.55, .022); w.rotation.y = s * .22; put(DARKM, E.x - s * .004, E.y - .004, E.z + .022, hx * .5, hy * .5, .007); }
      if (mouth) put(mark(new THREE.MeshStandardMaterial({ color: '#5e2430', roughness: .95 })), 0, my - .004, mz, .027, .042, .012); }
    if (v) was = EYES.map(e => [e[3], e[4], e[3].visible, e[4].visible]); g.visible = v; for (const o of hide) if (o) { if (v) { o.userData.s0 = o.scale.clone(); o.scale.setScalar(.0001); } else if (o.userData.s0) o.scale.copy(o.userData.s0); } for (const [a, b, x, y] of was || []) { a.visible = v ? false : x; b.visible = v ? false : y; }
  };
}
function lookEyes(K, kind, EYES, { head, headM, thread, cBody, fur, BROW }) {
  const M1 = (c, r = .85) => mark(new THREE.MeshStandardMaterial({ color: c, roughness: r })), put = (m, x, y, z, sx, sy, sz, rz = 0) => { const o = new THREE.Mesh(SPH(1, 16, 12), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.z = rz; o.renderOrder = 6; head.add(o); BROW.push(o); return o; };
  const arc = (E, w, h) => { const p = []; for (let i = 0; i < 6; i++) for (const q of [i, i + 1]) { const k = q / 3 - 1; p.push([E.x + k * w, E.y + h * (1 - k * k)]); } const m = stitchLine(headM, p, thread, .1); if (m) { m.scale.z = 1.004; head.add(m); BROW.push(m); } };
  for (const [E, hx, hy, e, gl] of EYES) { const sg = Math.sign(E.x), off = () => { e.visible = gl.visible = false; }; if (!e.visible) continue;
    if (kind === 'felt') { const w = put(M1('#f4e9d8', .95), E.x, E.y, E.z - .012, hx * 1.38, hy * 1.42, .016); w.rotation.y = sg * .3; }
    else if (kind === 'goggle') { off(); const w = put(M1('#f8f4ea', .5), E.x, E.y + .004, E.z - .01, hx * 1.32, hy * 1.4, .026); w.rotation.y = sg * .25; put(DARKM, E.x + .006, E.y + .008, E.z + .014, hx * .5, hy * .56, .008); }
    else if (kind === 'sleep') { off(); arc(E, .034, -.02); }
    else if (kind === 'glad') { off(); arc(E, .033, .026); }
    else if (kind === 'almond') { off(); const w = put(M1('#d9b440', .35), E.x + sg * .004, E.y, E.z - .004, hx * 1.02, hy * .66, .02, sg * .34); w.rotation.y = sg * .3; put(DARKM, E.x + sg * .002, E.y, E.z + .0125, hx * .24, hy * .62, .007); put(DARKM, E.x + sg * .004, E.y + hy * .1, E.z - .009, hx * 1.2, hy * .82, .02, sg * .34); }
    else if (kind === 'lid') { const o = new THREE.Mesh(bit(new THREE.SphereGeometry(1, 16, 8, 0, TAU2, 0, Math.PI * .5), '#' + cBody.clone().multiplyScalar(.86).getHexString()), fur); o.position.copy(E); o.scale.set(hx * 1.14, hy * 1.12, hx * .98); o.rotation.set(.1, 0, sg * -.16); o.renderOrder = 6; head.add(o); BROW.push(o); gl.visible = false; }
    else if (kind === 'lash') { const p = []; for (const [a, l] of [[.5, .026], [.95, .03], [1.4, .026]]) { const c = Math.cos(a) * sg, n = Math.sin(a); p.push([E.x + c * hx * 1.05, E.y + n * hy * 1.05], [E.x + c * (hx + l), E.y + n * (hy + l)]); } const m = stitchLine(headM, p, thread, .1); if (m) { head.add(m); BROW.push(m); } }
  }
}
export function makeBearDoll(skin, A, wear) {
  const B = A.bear, root = new THREE.Group(), hip = new THREE.Group(); root.add(hip);
  const K = skin.kind || '', cLimb = new THREE.Color(K === 'panda' ? '#27272b' : skin.body);
  const fur = furMat(A, skin.gold), dark = DARKM, cBody = new THREE.Color(skin.body), cBelly = new THREE.Color(skin.belly), cEar = new THREE.Color(skin.ear), tmp = new THREE.Color();
  const [bw, bcy, bh] = { rabbit: [.8, .17, .155], sheep: [1.15, .19, .15], elephant: [1.2, .17, .15], dog: [.75, .21, .17], unicorn: [.85, .16, .13], bee: [.9, .19, .15] }[K] || [1, .18, .15]; // 배 색 자리(동그란 타원)
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const F = FORM[K] || null, warp = !F ? {} : {
    body: (x, y, z) => { const w = lerp4(F.b, y), q = Math.pow(Math.max(0, 1 - y / .14), 1.4); return [x * w * (1 + .45 * q), y, z * w * (z < 0 ? 1 + .8 * q : 1 - .06 * q)]; }, /* 아래가 뾰족한 물방울 몸을 둥근 엉덩이로 */
    head: (x, y, z) => [x * (1 + F.t * Math.max(-1, Math.min(1, (.22 - y) / .18))), y, z],
    muzzle: (x, y, z) => [x * F.mz[0], .165 + (y - .165) * F.mz[1], .13 + (z - .13) * F.mz[2]] };
  const part = (name, base, belly) => {
    const g = B[name].geo.clone(); g.userData = {}; const ear = /^ear/.test(name), fw = ear ? (x, y, z) => { const q = warp.head ? warp.head(x, y, z) : [x, y, z]; q[2] = .02 + (z - .028) * 2.3; return q; } /* 귀는 도톰하게: 얇은 판이면 위에서 볼 때 뿔처럼 섬 */ : warp[name]; if (fw) { const P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) P0.setXYZ(i, ...fw(P0.getX(i), P0.getY(i), P0.getZ(i))); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); }
    const P = g.attributes.position, N = g.attributes.normal, c = new Float32Array(P.count * 3), leg = /leg/.test(name);
    for (let i = 0; i < P.count; i++) { tmp.copy(base); if (leg) tmp.lerp(cBelly, sm(-.3, -.365, P.getY(i)) * sm(-.25, -.8, N.getY(i))); if (belly) { const d = K ? Math.hypot(P.getX(i) / (.135 * bw), (P.getY(i) - bcy) / bh) : Math.hypot(P.getX(i) / .16, (P.getY(i) - .2) / .19); tmp.lerp(cBelly, (1 - sm(.7, 1.12, d)) * sm(.15, .5, N.getZ(i))); } c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, /eye|nose/.test(name) ? dark : fur); m.castShadow = true; m.receiveShadow = true; m.renderOrder = 5; if (!/eye|nose|muzzle/.test(name)) { const gh = new THREE.Mesh(g, GHOSTM); gh.renderOrder = 9; m.add(gh); } return m;
  };
  const grp = (name, parent) => { const g = new THREE.Group(); g.position.copy(B[name].pos); parent.add(g); return g; };
  const BD = BUILD[K] || null, bodyG = grp('body', hip), body = part('body', cBody, !/cat|beret|crown|panda/.test(K)); bodyG.add(body); BODYM = K ? body : null;
  if (K === 'panda') { const P = body.geometry.attributes.position, C2 = body.geometry.attributes.color; for (let i = 0; i < P.count; i++) { const k = sm(.255, .3, P.getY(i) - Math.abs(P.getX(i)) * .1); tmp.copy(cBody).lerp(cLimb, k); C2.setXYZ(i, tmp.r, tmp.g, tmp.b); } } /* 판다는 어깨가 검은 띠 */ if (K === 'panda') { const y0 = ph => .262 + .012 * Math.cos(ph * 2), NU = 44, NV = 8, pos = [], uv = [], idx = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const ph = i / NU * Math.PI * 2, a = y0(ph), p = bodySurf(a + (.395 - a) * j / NV, ph, j ? .006 : .001); pos.push(p.x, p.y, p.z); uv.push(i / NU * 2, j / NV * .5); if (i < NU && j < NV) { const q = j * (NU + 1) + i; idx.push(q, q + 1, q + NU + 1, q + 1, q + NU + 2, q + NU + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat('#2b2b30', { plush: 1 })); o.castShadow = true; o.renderOrder = 5; bodyG.add(o, ring(ph => y0(ph) + .002, .0045, '#17171a')); } /* 검은 어깨는 천을 덧댄 것처럼: 경계가 또렷함 */
  const head = grp('head', bodyG); const headM = part('head', cBody), muz = part('muzzle', K === 'elephant' ? cBody : cBelly); head.add(headM, muz); if (!/rabbit|sheep|cat|elephant|dog|unicorn/.test(K)) head.add(part('ear_L', cEar), part('ear_R', cEar)); let nose = null; if (K !== 'elephant' && !(F && !F.n)) head.add(nose = part('nose', cBody));
  const mzF = F ? .13 + .103 * F.mz[2] - .233 : 0; if (nose && F) { const [nx, ny, nc] = F.n, y1 = .165 + .043 * F.mz[1]; nose.scale.set(nx, ny, .8); nose.position.set(.005 * nx, y1 - .208 * ny, .2 + mzF - .205 * .8); if (nc) nose.material = mark(new THREE.MeshStandardMaterial({ color: nc, roughness: .55 })); }
  if (K === 'unicorn') for (const sx of [1, -1]) { const o = new THREE.Mesh(SPH(1, 8, 6), mark(new THREE.MeshStandardMaterial({ color: '#a8646c', roughness: .9 }))); o.scale.set(.011, .016, .007); o.position.set(sx * .04, .192, .283); o.rotation.z = -sx * .4; o.renderOrder = 6; head.add(o); }
  // 단추 눈: 원래 눈이 털 속에 묻혀 안 보여서 앞으로 꺼내고 납작하게 키움
  const EYES = [], BROW = nose ? [nose] : [];
  for (const n of ['eye_L', 'eye_R']) { const e = part(n, cBody), bb = new THREE.Box3().setFromBufferAttribute(e.geometry.attributes.position), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), s = BD ? BD[5] : 1.32; e.scale.set(s, s, s * .62); e.position.set(c.x * (1 - s) + Math.sign(c.x) * .006, c.y * (1 - s) - .012, c.z * (1 - s * .62) + .034); head.add(e);
    // 눈빛: 단추 눈 왼쪽 위의 작은 흰 점(어느 빛에서도 눈이 살아 보이게)
    const E = new THREE.Vector3(c.x + Math.sign(c.x) * .006, c.y - .012, c.z + .034), hx = sz.x * s / 2, hy = sz.y * s / 2, hz = sz.z * s * .62 / 2; 
    const gl = new THREE.Mesh(GLINTG, GLINTM); gl.scale.set(hx * .3, hx * .3, hx * .12); gl.position.set(E.x - hx * .34, E.y + hy * .36, E.z + hz * .86); gl.renderOrder = 6; head.add(gl); BROW.push(e, gl); EYES.push([E, hx, hy, e, gl]);
    if (n === 'eye_L' && /dog|elephant/.test(K)) { // 눈 하나는 떨어져서 짝이 안 맞는 단추로 다시 달아 줌
      e.visible = gl.visible = false; const bt = new THREE.Group(), bm = mark(new THREE.MeshStandardMaterial({ color: K === 'dog' ? '#3f6f9b' : '#a8543a', roughness: .4 })), d = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .3, 18), bm), rm = new THREE.Mesh(new THREE.TorusGeometry(.88, .16, 6, 18), bm); d.rotation.x = Math.PI / 2; rm.position.z = .15; bt.add(d, rm); for (const [hx2, hy2] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(.15, 6, 5), DARKM); h.position.set(hx2, hy2, .14); bt.add(h); } bt.traverse(o => { o.renderOrder = 6; }); bt.scale.setScalar(.037); bt.position.set(E.x, E.y, E.z - .002); bt.rotation.y = Math.sign(c.x) * .22; head.add(bt); BROW.push(bt); } }
  // 바느질 자국(천 인형): 배 가운데 솔기, 이마 솔기, 입
  const thread = mark(new THREE.MeshStandardMaterial({ color: cBody.getHSL({}).l < .42 ? '#f1dcc0' : '#4a2c1c', roughness: .9 })), dash = (a, b, n, gap = .45) => { const o = []; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1 - gap) / n; o.push([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1]); } return o; };
  const st1 = /^$|berry|bee|dog/.test(K) ? stitchLine(body, dash([0, .05], [0, .3], 6), thread) : /rabbit|panda/.test(K) ? stitchLine(body, [-.05, -.02, .01, .04].flatMap(q => [[q - .012 + .03, .09 + q * .5], [q + .012 + .03, .125 + q * .5], [q + .012 + .03, .09 + q * .5], [q - .012 + .03, .125 + q * .5]]), thread) : null; /* 배 솔기 · 터진 자리를 엇갈려 꿰맨 자국 */ if (st1) bodyG.add(st1);
  const st2 = /^$|berry|panda/.test(K) ? stitchLine(headM, dash([0, .275], [0, .385], 3), thread) : null; if (st2) head.add(st2);
  const MO = /bee|dog|beret|crown/.test(K) ? [[-.028, .124], [-.058, .146], [.028, .124], [.058, .146]] : /sheep|panda/.test(K) ? [[-.018, .134], [-.036, .138], [.018, .134], [.036, .138]] : /cat|unicorn/.test(K) ? [[-.022, .118], [-.044, .136], [.022, .118], [.044, .136]] : [[-.03, .118], [-.056, .128], [.03, .118], [.056, .128]];
  const mp = p => F ? [p[0] * F.mz[0], .165 + (p[1] - .165) * F.mz[1]] : p, lip = (a, b) => { const o = [], at = t => [0, 1].map(k => [0, .138][k] * (1 - t) * (1 - t) + (2 * a[k] - ([0, .138][k] + b[k]) / 2) * 2 * t * (1 - t) + b[k] * t * t); for (let i = 0; i < 5; i++) o.push(at(i / 5), at((i + 1.12) / 5)); return o; }, st3 = K === 'elephant' ? null : stitchLine(muz, [[0, .168], [0, .136], ...lip(MO[0], MO[1]), ...lip(MO[2], MO[3])].map(mp), thread, .1); /* 입은 끊기지 않고 휘어진 실 한 줄 */
  if (K === 'rabbit') { const tm = mark(new THREE.MeshStandardMaterial({ color: '#f7f1e4', roughness: .6 })); for (const sx of [1, -1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(.017, .026, .008), tm); o.position.set(sx * .0095, .122, .188); o.rotation.x = .25; o.renderOrder = 6; head.add(o); BROW.push(o); } }
  if (K === 'dog') { const tg = new THREE.Mesh(SPH(1, 10, 8), mark(new THREE.MeshStandardMaterial({ color: '#d9707c', roughness: .7 }))); tg.scale.set(.021, .032, .009); tg.position.set(.012, .104, .205 + mzF); tg.rotation.x = -.35; tg.renderOrder = 5; head.add(tg); BROW.push(tg); } if (st3) { head.add(st3); BROW.push(st3); }
  const nB = BROW.length; if (F) lookEyes(K, F.eye, EYES, { head, headM, thread, cBody, fur, BROW }); const lidBits = BROW.slice(nB); /* 감은 눈·눈꺼풀·속눈썹 조각: 놀란 얼굴일 때 감춤 */
  // 꿰맨 눈썹: 안쪽 끝이 올라간 '조마조마한' 얼굴
  if (/^$|berry|elephant|dog|panda/.test(K)) for (const [E, hx, hy] of EYES) { const sg = Math.sign(E.x), [bi, bo] = { cat: [1.3, 1.55], rabbit: [1.95, 1.7], bee: [1.4, 1.45], sheep: [1.7, 1.2], beret: sg > 0 ? [1.75, 1.95] : [1.45, 1.3], dog: [1.5, 1.4], panda: [2, 1.75], unicorn: [1.55, 1.6], crown: [1.5, 1.7], elephant: [2.1, 1.7] }[K] || [1.62, 1.32], br = stitchLine(headM, [[E.x - sg * hx * .75, E.y + hy * bi], [E.x + sg * hx * .7, E.y + hy * bo]], thread, .12, .0075); if (br) { head.add(br); BROW.push(br); lidBits.push(br); } } /* 놀란 얼굴에서는 눈썹도 감춤(커진 흰자 밖으로 쐐기처럼 삐져나왔음) */
  const limb = (name, pad) => { const g = grp(name, bodyG); g.add(part(name, cLimb)); return g; };
  const aL = limb('arm_R'), aR = limb('arm_L'), lL = limb('leg_R'), lR = limb('leg_L');
  let NECK = []; if (K) NECK = neckwear(K, bodyG, B.head.pos); else {
  // 목도리(굵은 털실 뜨개 무늬) + 앞으로 늘어진 납작한 끝과 술
  const sheenC = new THREE.Color(skin.scarf).lerp(new THREE.Color('#ffffff'), .5);
  const knitM = (rx, ry, rot) => mark(new THREE.MeshPhysicalMaterial({ color: skin.scarf, roughness: .94, sheen: .9, sheenRoughness: .6, sheenColor: sheenC, map: knitTex('c', rx, ry, rot), bumpMap: knitTex('b', rx, ry, rot), bumpScale: 1.6 }));
  const sc = new THREE.Mesh(new THREE.TorusGeometry(.15, .05, 12, 28), knitM(3, 6, 1)); sc.rotation.x = Math.PI / 2 + .12; sc.scale.set(1, 1, .8); sc.position.copy(B.head.pos).add(new THREE.Vector3(0, .015, .012)); sc.castShadow = true; sc.renderOrder = 5; bodyG.add(sc);
  const tail = new THREE.Group(); tail.position.copy(B.head.pos).add(new THREE.Vector3(.088, .035, .195)); tail.rotation.set(-.25, 0, .16); bodyG.add(tail);
  { const tm = knitM(2, 1, 0), g = new THREE.CapsuleGeometry(.048, .1, 4, 12), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, U.getX(i) * 2, P.getY(i) / .106);
    const t = new THREE.Mesh(g, tm); t.scale.set(1, 1, .34); t.position.y = -.105; t.castShadow = true; t.renderOrder = 5; tail.add(t);
    for (const [x, l, a] of [[-.034, .026, -.16], [-.017, .042, -.05], [.001, .033, .04], [.018, .046, .02], [.034, .024, .18]]) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.0068, l, 3, 6), tm); f.position.set(x, -.196 - l * .5, 0); f.rotation.z = a; f.renderOrder = 5; tail.add(f); } }
  NECK = [sc, tail]; }
  // 꿰맨 천 조각
  if (!K) { const patch = new THREE.Mesh(new THREE.CircleGeometry(.05, 4), mark(new THREE.MeshStandardMaterial({ map: A.denim.c, roughness: .9, side: THREE.DoubleSide }))); patch.renderOrder = 5; patch.position.set(-.085, .1, .198); patch.rotation.set(-.25, -.45, .9); bodyG.add(patch); }
  if (/berry|sheep|cat|unicorn/.test(K)) { const p = bodySurf(.1, 1.75, .006), lb = new THREE.Mesh(new THREE.BoxGeometry(.004, .036, .058), mark(new THREE.MeshStandardMaterial({ color: '#f6f1e2', roughness: .9 }))), ls = new THREE.Mesh(new THREE.BoxGeometry(.0055, .009, .059), mark(new THREE.MeshStandardMaterial({ color: '#b3342c', roughness: .9 }))); lb.position.copy(p); lb.rotation.set(0, .9, -.35); ls.position.y = -.006; lb.add(ls); lb.renderOrder = ls.renderOrder = 5; bodyG.add(lb); } /* 옆구리에 삐져나온 천 상표 */
  const pile = new THREE.Group(); pile.position.set(0, K === 'unicorn' ? 1.075 : 1.015, K === 'unicorn' ? -.09 : -.05); hip.add(pile);
  root.userData = { seam: st2, hip, head, armL: aL, armR: aR, legL: lL, legR: lR, pile, body, armZ: 0, armUp: .75, bear: true, scarf: NECK, brow: BROW, shock: shockFace(head, EYES, F ? .165 + (.112 - .165) * F.mz[1] : .112, .232 + mzF, [st3, ...lidBits], K !== 'elephant') };
  if (BD) { // 몸매 입히기: 발바닥은 바닥에, 사탕 더미는 머리 위에 그대로
    const [bx, by, bz, lg, hs] = BD, lp = B.leg_L.pos.y, hp = B.head.pos.y, y0 = B.body.pos.y; let mn = 0; { const P = B.leg_L.geo.attributes.position; for (let i = 0; i < P.count; i++) mn = Math.min(mn, P.getY(i)); }
    const dy = lp * (1 - by) + mn * (1 - lg); bodyG.scale.set(bx, by, bz); bodyG.position.y = y0 + dy; const [wx, wy, wz] = F.h; head.scale.set(hs * wx / bx, hs * wy / by, hs * wz / bz); for (const a of [aL, aR]) a.scale.set(F.arm[0] / bx, F.arm[1] / by, F.arm[0] / bz); for (const l of [lL, lR]) l.scale.set(1 / bx, lg / by, 1 / bz); pile.position.y = y0 + dy + by * hp + hs * wy * (.98 - y0 - hp); }
  if (K) shapeBear(K, { head, bodyG, fur, skin, u: root.userData });
  if (wear && WEARS[wear]) dressBear(root, wear, A);
  BODYM = null; return root;
}

// ---------- 차림(5락실 코인 상점 꾸미기. 겉모습만 바뀌고 빠르기·들킴은 그대로): 물방울 리본 · 꼬마 배낭 · 사탕 줄무늬 목도리 · 전설 별빛 망토 ----------
export const WEARS = { bow: '물방울 리본', pack: '꼬마 배낭', muffler: '사탕 줄무늬 목도리', cape: '별빛 망토' };
const WT = {};
const wtex = (k, w, h, f) => { if (!WT[k]) { WT[k] = canvasTex(w, h, f); WT[k].wrapS = WT[k].wrapT = THREE.RepeatWrapping; } return WT[k]; };
const wm = (g, m, parent, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.renderOrder = 5; parent.add(o); return o; };
// 모서리가 둥근 도톰한 모양(공을 눌러 만듦): 배낭 몸통·덮개·주머니
function pillow(e = .5) {
  const g = new THREE.SphereGeometry(1, 20, 14), P = g.attributes.position, N = g.attributes.normal, f = v => Math.sign(v) * Math.abs(v) ** e, n = v => Math.sign(v) * Math.abs(v) ** (2 / e - 1), t = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const x = f(P.getX(i)), y = f(P.getY(i)), z = f(P.getZ(i)); P.setXYZ(i, x, y, z); t.set(n(x), n(y), n(z)).normalize(); N.setXYZ(i, t.x, t.y, t.z); }
  return g;
}
function starGeo() {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .46 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .28, bevelEnabled: true, bevelSize: .09, bevelThickness: .09, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -.14); return g;
}
const starField = (x, w, h, c) => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = c; for (let i = 0; i < 17; i++) { const R = i < 3 ? 27 - i * 4 : 6 + r() * 6, cx = (i < 3 ? [70, 182, 120][i] : 16 + r() * (w - 32)), cy = (i < 3 ? [150, 96, 44][i] : 12 + r() * (h - 50)); x.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? R * .44 : R; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); } };
export function dressBear(root, id, A) {
  const u = root.userData, bodyG = u.body.parent, head = u.head; let tick = null, T = 0, fl = 0;
  const ease = (dt, mv, fz, k) => { T += dt * (1 - fz) * (1 + mv * k); fl += (mv - fl) * Math.min(1, dt * 5) * (1 - fz); };
  const gold = () => mark(new THREE.MeshStandardMaterial({ color: '#ffd35a', roughness: .3, metalness: .75, emissive: '#7a5200', emissiveIntensity: .4 }));
  if (id === 'bow') {
    // 뒤통수에 묶은 큰 리본(빨강 바탕 흰 물방울). 게임 화면이 인형 뒤에서 내려다보므로 뒤에 크게 닮. 걸으면 날개가 팔랑
    const dots = wtex('dots', 128, 64, (x, w, h) => { x.fillStyle = '#e02a3f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3e6'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 16 + (j % 2 ? 12 : 4), j * 16 + 8, 3.7, 0, 7); x.fill(); } });
    const satin = mark(new THREE.MeshPhysicalMaterial({ map: dots, roughness: .5, sheen: .8, sheenRoughness: .35, sheenColor: new THREE.Color('#ffc9cf') }));
    const g = new THREE.Group(); g.position.set(0, .15, -.2); g.rotation.set(.35, Math.PI, 0); g.scale.setScalar(1.75); head.add(g);
    const loops = [1, -1].map(s => { const q = new THREE.SphereGeometry(1, 16, 12), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const t = Math.min(1, Math.max(0, (P.getX(i) * s + 1) / 1.3)), f = .22 + .78 * t * t * (3 - 2 * t); P.setY(i, P.getY(i) * f); P.setZ(i, P.getZ(i) * f); } q.computeVertexNormals(); return wm(q, satin, g, s * .078, .008, 0, .085, .06, .042); });
    wm(new THREE.SphereGeometry(1, 12, 10), satin, g, 0, 0, .012, .028, .034, .036);
    for (const s of [1, -1]) { const t = wm(new THREE.CapsuleGeometry(.5, 1.7, 4, 10), satin, g, s * .034, -.088, .008, .04, .05, .014); t.rotation.z = s * .36; }
    tick = (dt, mv, fz) => { ease(dt, mv, fz, 1); const w = Math.sin(T * 9) * .17 * fl; loops[0].rotation.z = .16 + w; loops[1].rotation.z = -.16 + w; };
  } else if (id === 'pack') {
    // 등에 멘 빨간 배낭(뒤에서 잘 보이게 크고 밝게): 크림색 덮개·어깨끈·앞주머니, 옆에 달랑거리는 금빛 별 고리
    const denim = mark(new THREE.MeshStandardMaterial({ color: '#e2463a', normalMap: A.denim.n, roughness: .88 })), leather = mark(new THREE.MeshStandardMaterial({ color: '#f3e3c2', roughness: .6 })), gd = gold();
    const pk = new THREE.Group(); pk.position.set(0, .232, -.286); pk.scale.setScalar(1.3); bodyG.add(pk);
    wm(pillow(.5), denim, pk, 0, 0, 0, .125, .135, .075);
    wm(pillow(.55), leather, pk, 0, .074, -.012, .132, .068, .079);
    wm(pillow(.5), denim, pk, 0, -.06, -.064, .08, .05, .03);
    wm(pillow(.6), gd, pk, 0, .022, -.09, .022, .026, .012);
    const hd = wm(new THREE.TorusGeometry(.032, .008, 6, 14, Math.PI), leather, pk, 0, .136, .004);
    // 어깨끈: 몸통 겉면(높이·방향마다 잰 반지름)을 따라 목도리 밑에서 겨드랑이를 돌아 배낭 아래로
    const surf = (y, ph) => bodySurf(y, ph);
    for (const s of [1, -1]) wm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.375, .5], [.315, .56], [.255, .85], [.2, 1.3], [.155, 1.85], [.13, 2.45], [.15, 2.8]].map(([y, ph]) => surf(y, ph * s))), 28, .0135, 6), leather, bodyG);
    const pv = new THREE.Group(); pv.position.set(.122, -.04, -.05); pk.add(pv);
    wm(new THREE.TorusGeometry(.016, .0045, 6, 14), gd, pv, 0, -.014, 0);
    wm(starGeo(), gd, pv, 0, -.066, 0, .042);
    tick = (dt, mv, fz, flip) => { ease(dt, mv, fz, 1); pv.rotation.z = Math.sin(T * 8) * .55 * fl + Math.sin(T * 1.9) * .05 + flip * 2.9; pv.rotation.x = Math.cos(T * 6.3) * .3 * fl; };
  } else if (id === 'muffler') {
    // 기본 목도리 대신 사탕 줄무늬 긴 목도리: 등 뒤로 늘어진 두 가닥이 걸으면 펄럭
    u.scarf.forEach(o => { o.visible = false; });
    const stU = wtex('stripeU', 64, 8, (x, w, h) => { x.fillStyle = '#fff3e2'; x.fillRect(0, 0, w, h); x.fillStyle = '#e0283c'; x.fillRect(0, 0, w / 2, h); }), stV = wtex('stripeV', 8, 64, (x, w, h) => { x.fillStyle = '#fff3e2'; x.fillRect(0, 0, w, h); x.fillStyle = '#e0283c'; x.fillRect(0, 0, w, h / 2); });
    const km = (map, rx, ry, rot) => mark(new THREE.MeshPhysicalMaterial({ map, roughness: .92, sheen: .9, sheenRoughness: .6, sheenColor: new THREE.Color('#ffe2e2'), bumpMap: knitTex('b', rx, ry, rot), bumpScale: 1.6 }));
    const ringM = km(stU, 1.5, .667, 1), tailM = km(stV, 2, 1, 0), cream = mark(new THREE.MeshStandardMaterial({ color: '#fff1dc', roughness: .95 }));
    const ring = wm(new THREE.TorusGeometry(.152, .06, 12, 32), ringM, bodyG, 0, 0, 0, 1.03, 1.03, .78); ring.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 2 : 9); }); ring.rotation.x = Math.PI / 2 + .12; ring.position.copy(u.scarf[0].position);
    // 줄무늬 간격을 실제 길이에 맞춤(목 둘레 줄무늬와 같은 폭)
    const seg = (len, par, y = -len / 2) => { const m = wm(new THREE.CapsuleGeometry(.052, len - .06, 4, 10), tailM, par, 0, y, 0, 1, 1, .42), P = m.geometry.attributes.position, U = m.geometry.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, U.getX(i) * 2, P.getY(i) / .106); return m; };
    const fringe = (par, y) => { for (let k = -1; k <= 1; k++) wm(new THREE.CapsuleGeometry(.009, .034, 3, 6), cream, par, k * .03, y, 0); };
    // 앞으로 늘어진 짧은 끝
    const fr = new THREE.Group(); fr.position.set(.078, .33, .198); fr.rotation.set(-.13, 0, .1); bodyG.add(fr); seg(.17, fr); fringe(fr, -.2);
    // 등 뒤로 넘긴 긴 끝: 두 마디가 걸음에 맞춰 펄럭
    const p1 = new THREE.Group(); p1.position.set(-.05, .335, -.2); bodyG.add(p1); seg(.2, p1); const p2 = new THREE.Group(); p2.position.y = -.18; p1.add(p2); seg(.17, p2); fringe(p2, -.2);
    tick = (dt, mv, fz, flip) => { ease(dt, mv, fz, 1.2); p1.rotation.x = .1 + fl * .8 + Math.sin(T * 7) * .17 * fl + Math.sin(T * 1.7) * .02 + flip * 2.4; p1.rotation.z = -.08 + Math.sin(T * 5.3) * .14 * fl; p2.rotation.x = fl * .45 + Math.sin(T * 7 - 1.2) * .3 * fl + flip * .4; fr.rotation.z = .1 + Math.sin(T * 6.1) * .1 * fl; };
  } else if (id === 'cape') {
    // 전설: 밤하늘 빛 벨벳 망토. 금빛 별 무늬가 은은히 빛나고, 걸으면 뒤로 펄럭이며 군데군데 반짝임
    const NU = 12, NV = 9, n = (NU + 1) * (NV + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const k = j * (NU + 1) + i; uv[k * 2] = i / NU; uv[k * 2 + 1] = 1 - j / NV; if (i < NU && j < NV) idx.push(k, k + 1, k + NU + 1, k + 1, k + NU + 2, k + NU + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const capeT = wtex('cape', 256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#272c78'); g.addColorStop(.55, '#3a2a88'); g.addColorStop(1, '#5c2a92'); x.fillStyle = g; x.fillRect(0, 0, w, h); starField(x, w, h, '#ffdf7a'); x.fillStyle = '#f3c24e'; x.fillRect(0, h - 18, w, 18); x.fillRect(0, 0, 9, h); x.fillRect(w - 9, 0, 9, h); });
    const glowT = wtex('capeGlow', 256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); starField(x, w, h, '#ffffff'); x.fillStyle = '#5a4a1c'; x.fillRect(0, h - 18, w, 18); });
    const outer = mark(new THREE.MeshPhysicalMaterial({ map: capeT, roughness: .78, sheen: 1, sheenRoughness: .4, sheenColor: new THREE.Color('#9d8cff'), emissive: '#ffd98a', emissiveMap: glowT, emissiveIntensity: .5 })), inner = mark(new THREE.MeshStandardMaterial({ color: '#c2304f', roughness: .7, side: THREE.BackSide }));
    const cm = wm(geo, outer, bodyG), ci = wm(geo, inner, bodyG); cm.frustumCulled = ci.frustumCulled = false;
    const cx0 = -.007, cz0 = -.021, Y0 = .352, L = .47, gd = gold();
    for (const s of [1, -1]) { const b = wm(starGeo(), gd, bodyG, cx0 + s * .153, Y0 - .012, cz0 - .158, .036); b.rotation.y = Math.PI - s * .78; }
    wm(starGeo(), gd, bodyG, cx0 - .075, .325, .176, .046).rotation.set(-.2, -.4, .2);
    const glintT = wtex('glint', 64, 64, (x) => { const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffff'); q.addColorStop(.18, '#fff1b0cc'); q.addColorStop(.5, '#ffd76a33'); q.addColorStop(1, '#ffd76a00'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ffffff'; x.fillRect(31, 6, 2, 52); x.fillRect(6, 31, 52, 2); });
    const glints = [[2, 3, 0], [9, 5, 1.9], [6, 7, 3.4], [4, 8, 5.1], [10, 2, .8]].map(([i, j, ph]) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.renderOrder = 6; bodyG.add(sp); return { sp, k: (j * (NU + 1) + i) * 3, ph }; });
    const P = geo.attributes.position;
    tick = (dt, mv, fz, flip) => {
      ease(dt, mv, fz, 1.5);
      const a0 = .06 + fl * .42 + Math.sin(T * 2.1) * .015 + flip * 2.5, a1 = .2 + fl * .5 + Math.sin(T * 6.5) * .1 * fl, sway = Math.sin(T * 4.3) * .03 * fl;
      for (let j = 0; j <= NV; j++) {
        const v = j / NV, a = a0 + a1 * v, yc = -L * (Math.sin(a) - Math.sin(a0)) / a1, zc = L * (Math.cos(a) - Math.cos(a0)) / a1, ny = -Math.sin(a), nz = Math.cos(a), W = .15 + .21 * v, C = .061 - .02 * v;
        for (let i = 0; i <= NU; i++) { const uu = i / NU * 2 - 1, o = C * uu * uu - .02 * v * Math.cos(uu * Math.PI * 2.5) + .018 * v * fl * Math.sin(uu * 5 + T * 10), k = (j * (NU + 1) + i) * 3; pos[k] = cx0 + W * uu + sway * v; pos[k + 1] = Y0 + yc + ny * o; pos[k + 2] = cz0 - .215 + zc + nz * o; }
      }
      P.needsUpdate = true; geo.computeVertexNormals();
      outer.emissiveIntensity = .45 + Math.sin(T * 3.1) * .2;
      for (const g of glints) { const s = Math.max(0, Math.sin(T * 2.6 + g.ph)) ** 6; g.sp.position.set(pos[g.k], pos[g.k + 1], pos[g.k + 2] - .02); g.sp.scale.setScalar(.02 + .15 * s); g.sp.material.opacity = s; }
    };
  } else return root;
  u.wear = id; u.wearTick = tick; tick(0, 0, 0, 0);
  return root;
}

// ---------- 태엽 로봇 진짜 모델: Quaternius CC0 (assets/robot/LICENSE.md). 걷기 동작 + 등 뒤 태엽 ----------
function loadRobot() {
  return new GLTFLoader().loadAsync('/dollshop-app/assets/robot/robot.glb').then(g => { g.scene.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g.scene, true), h = bb.max.y - bb.min.y, walk = g.animations.find(a => a.name === 'Walking'); return h > 0 && walk ? { scene: g.scene, walk, h, minY: bb.min.y } : null; }).catch(e => { console.warn('robot model', e); return null; });
}
const ROBM = {};
export function makeRoboRig(A) {
  const R = A.robot, g = new THREE.Group(), m = SU.clone(R.scene), s = .84 / R.h; m.scale.setScalar(s); m.position.y = -R.minY * s; g.add(m);
  if (!ROBM.Main) { ROBM.Main = new THREE.MeshStandardMaterial({ color: '#e2574c', metalness: .35, roughness: .36 }); ROBM.Grey = new THREE.MeshStandardMaterial({ color: '#cfd4dc', metalness: .65, roughness: .32 }); ROBM.Black = new THREE.MeshStandardMaterial({ color: '#22242e', metalness: .2, roughness: .3 }); }
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (ROBM[o.material.name]) o.material = ROBM[o.material.name]; } });
  const mixer = new THREE.AnimationMixer(m), walk = mixer.clipAction(R.walk); walk.timeScale = 1.15; walk.play();
  const key = new THREE.Group(), brass = mat('#e0b85a', { m: .85, r: .28 }); key.position.set(0, .4, -.17); g.add(key); mesh(cyl(.016, .016, 8), brass, 0, 0, -.06, 1, .12, 1, key).rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) mesh(new THREE.TorusGeometry(.055, .017, 8, 16), brass, .06 * sx, 0, -.13, 1, 1, 1, key);
  g.userData = { key, mixer }; return g;
}
