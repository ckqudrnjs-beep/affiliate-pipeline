/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 얼음! 인형가게: 진열대에 놓이는 작은 장난감(공·고리 쌓기·블록·오뚝이·북·로켓·선물·꼬마 곰).
// 한 진열대의 장난감을 한 덩어리(그리기 1번)로 묶음. 색은 꼭짓점에 칠함.
import * as THREE from '/duel-app/vendor/three.module.js';
import { mergeGeometries } from '/duel-app/vendor/jsm/utils/BufferGeometryUtils.js';

const PAL = ['#cf3a30', '#e3ac38', '#2f78ad', '#3d8f5f', '#efe3c8', '#d86f38', '#d98a9c', '#33467a']; /* 양철·나무 장난감에 칠하는 페인트 색(형광 무지개색은 공장에서 찍은 그림처럼 보여서 뺌) */
const SOFT = ['#e9b98a', '#f3d7b0', '#c98f66', '#f2b8c6', '#a9c8ee', '#bfe3c0', '#d9c3f0', '#8a6a52', '#f6e6c8', '#ffd08a'];
const C = new THREE.Color(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const LITE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches; // 휴대폰: 둥근 장난감의 마디 수를 줄임(작게 보여서 티가 안 남)
const sg = (n, min = 5) => LITE ? Math.max(min, Math.round(n * .65)) : n;
const TOYM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });
const PLUSHM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97, metalness: 0 });
export const TOY_MATS = [TOYM, PLUSHM];
// 인형이 가구 뒤에 있을 때 뚫리는 구멍(models.js PEEP): 장난감 밑 그늘도 같이 비움. 안 그러면 그늘만 허공에 남아 인형을 덮음
export const TOY_PEEP = { value: null };

// 조각 하나: 꼭짓점을 풀고(삼각형마다 색을 따로) 자리를 옮긴 뒤 색칠. col = 색 또는 (x,y,z)=>색
function piece(geo, col, m) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (g.attributes.uv) g.deleteAttribute('uv'); if (m) g.applyMatrix4(m);
  const P = g.attributes.position, n = P.count, c = new Uint8Array(n * 3);
  for (let i = 0; i < n; i += 3) {
    const v = typeof col === 'function' ? col((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3) : col; C.set(v);
    for (let k = 0; k < 3; k++) { c[(i + k) * 3] = Math.round(C.r * 255); c[(i + k) * 3 + 1] = Math.round(C.g * 255); c[(i + k) * 3 + 2] = Math.round(C.b * 255); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); return g;
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(sx, sy, sz));
const join = list => { const g = mergeGeometries(list, false); list.forEach(x => x.dispose()); g.userData.keep = true; return g; };

// ---------- 장난감 본(키 1, 바닥 y=0). size = [가로, 높이, 깊이] ----------
const UNIT = {};
function unit(kind, v) {
  const key = kind + v; if (UNIT[key]) return UNIT[key];
  const c = i => PAL[(v * 3 + i) % PAL.length]; let g, size;
  if (kind === 'ball') { // 줄무늬 공
    const a = c(0), b = v % 2 ? '#fff6e6' : c(2);
    g = join([piece(new THREE.SphereGeometry(.5, sg(16, 12), sg(10, 7)), (x, y, z) => (Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 3)) % 2 ? a : b), at(0, .5, 0, 1, 1, 1, v, .35))]); size = [1, 1, 1];
  } else if (kind === 'rings') { // 고리 쌓기
    const L = [piece(new THREE.CylinderGeometry(.46, .5, .08, sg(18, 12)), '#f1dcb4', at(0, .04, 0)), piece(new THREE.CylinderGeometry(.05, .05, .95, 8), '#f1dcb4', at(0, .5, 0))];
    [.38, .33, .28, .23].forEach((R, i) => L.push(piece(new THREE.TorusGeometry(R, .1, sg(8), sg(16, 10)), c(i), at(0, .18 + i * .19, 0, 1, 1, 1, 0, Math.PI / 2)))); L.push(piece(new THREE.SphereGeometry(.1, sg(10, 6), sg(8, 5)), c(5), at(0, .97, 0)));
    g = join(L); size = [1, 1.07, 1];
  } else if (kind === 'blocks') { // 나무 블록 탑
    const L = [], B = new THREE.BoxGeometry(.3, .3, .3); let k = 0;
    [[-.32, .15, 0], [0, .15, .02], [.32, .15, -.02], [-.16, .45, .01], [.17, .45, 0], [.01, .75, 0]].forEach(([x, y, z]) => L.push(piece(B, c(k++), at(x, y, z, 1, 1, 1, ((v * 7 + k * 13) % 9 - 4) * .06))));
    g = join(L); size = [.98, .9, .34];
  } else if (kind === 'roly') { // 오뚝이 인형
    const pts = [[0, 0], [.22, .01], [.34, .1], [.38, .26], [.33, .44], [.22, .56], [.2, .6], [.25, .7], [.26, .8], [.2, .92], [.1, .99], [0, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    const body = c(0), hat = c(3);
    g = join([piece(new THREE.LatheGeometry(pts, sg(16, 10)), (x, y, z) => y < .57 ? (y > .2 && y < .34 ? '#fff6e6' : body) : y > .86 ? hat : (z > .12 && y < .82 ? '#ffe2c4' : body)),
      piece(new THREE.SphereGeometry(.028, 6, 5), '#2a1c18', at(-.08, .76, .24)), piece(new THREE.SphereGeometry(.028, 6, 5), '#2a1c18', at(.08, .76, .24))]); size = [.76, 1, .76];
  } else if (kind === 'drum') { // 장난감 북
    const L = [piece(new THREE.CylinderGeometry(.5, .5, .56, 20, 1, true), (x, y, z) => (Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 5)) % 2 ? c(0) : '#fff3dc'), at(0, .34, 0)),
      piece(new THREE.CylinderGeometry(.47, .47, .02, 20), '#fff3dc', at(0, .63, 0))];
    for (const y of [.06, .62]) L.push(piece(new THREE.TorusGeometry(.5, .055, sg(6), 20), '#f0b93a', at(0, y, 0, 1, 1, 1, 0, Math.PI / 2)));
    for (const s of [-1, 1]) { L.push(piece(new THREE.CylinderGeometry(.022, .022, .62, 6), '#c98a52', at(.14 * s, .7, .05, 1, 1, 1, .5 * s, 1.35))); L.push(piece(new THREE.SphereGeometry(.05, 8, 6), '#c98a52', at(.14 * s - .15 * s, .72, .05 + .26))); }
    g = join(L); size = [1.1, .76, 1.1];
  } else if (kind === 'rocket') { // 로켓
    const pts = [[0, .12], [.16, .12], [.22, .3], [.23, .55], [.18, .78], [.09, .93], [0, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    const L = [piece(new THREE.LatheGeometry(pts, sg(14, 9)), (x, y) => y > .76 ? c(0) : (y > .5 && y < .58 ? c(2) : '#f4f1ea')), piece(new THREE.CylinderGeometry(.12, .17, .12, 12), '#5b6170', at(0, .06, 0)),
      piece(new THREE.SphereGeometry(.07, sg(10, 6), sg(8, 5)), '#7fd4ff', at(0, .64, .2, 1, 1, .5))];
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; L.push(piece(new THREE.BoxGeometry(.035, .3, .2), c(0), at(Math.sin(a) * .26, .2, Math.cos(a) * .26, 1, 1, 1, a))); }
    g = join(L); size = [.72, 1, .72];
  } else if (kind === 'gift') { // 선물 상자
    const b = ['#a93a33', '#2c5a4c', '#e9dfc6', '#3a5488', '#c9a25a', '#7d3b52'][v % 6], b2 = ['#c8584c', '#3a6e5e', '#c9483c', '#e9dfc6', '#d9b878', '#94506a'][v % 6], rb = v % 3 === 1 ? '#c9a24a' : v % 3 ? '#b3342c' : '#f1e8d2', wrap = (x, y, z) => { const q = Math.abs(z) > Math.abs(x) ? x : z; return Math.floor((q + 2) / .1) % 2 ? b : b2; };
    const L = [piece(new THREE.BoxGeometry(.8, .62, .8, 8, 1, 8), wrap, at(0, .31, 0)), piece(new THREE.BoxGeometry(.84, .14, .84), b, at(0, .68, 0)), piece(new THREE.BoxGeometry(.855, .752, .09), rb, at(0, .38, 0)), piece(new THREE.BoxGeometry(.09, .752, .855), rb, at(0, .38, 0))];
    for (const s of [-1, 1]) L.push(piece(new THREE.TorusGeometry(.13, .016, 4, sg(14, 9)), rb, at(.14 * s, .82, 0, 1.15, .62, 2.8, .25 * s)));
    L.push(piece(new THREE.SphereGeometry(.05, 7, 5), rb, at(0, .78, 0)));
    g = join(L); size = [.86, .92, .86];
  } else if (kind === 'top') { // 팽이
    const pts = [[0, 0], [.06, .1], [.42, .46], [.46, .56], [.38, .66], [.1, .74], [.06, .98], [0, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    g = join([piece(new THREE.LatheGeometry(pts, sg(18, 12)), (x, y) => y > .72 ? '#f1dcb4' : y > .58 ? c(1) : y > .44 ? c(0) : y > .3 ? c(2) : c(4))]); size = [.92, 1, .92];
  } else if (kind === 'trunk') { // 다락방 여행 가방(둥근 뚜껑, 가죽 끈 두 줄, 놋쇠 띠와 모서리)
    const body = ['#2f5d62', '#7a2e2a', '#5b4028', '#3b4a6b', '#4f6b3a', '#6b3a55'][v % 6], strap = '#3a2618', brass = '#c9a24a';
    const sh = new THREE.Shape(); sh.moveTo(-.42, 0); sh.lineTo(.42, 0); sh.lineTo(.46, .04); sh.lineTo(.46, .56); sh.lineTo(.46, .64); for (let i = 1; i <= 8; i++) { const t = i / 8 * Math.PI; sh.lineTo(.46 * Math.cos(t), .64 + .36 * Math.sin(t)); } sh.lineTo(-.46, .56); sh.lineTo(-.46, .04); sh.closePath();
    const ex = new THREE.ExtrudeGeometry(sh, { depth: 1.44, steps: 12, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); ex.translate(0, 0, -.72); ex.rotateY(Math.PI / 2);
    const L = [piece(ex, (x, y) => Math.abs(x) > .73 ? body : (y > .555 && y < .645 ? brass : Math.abs(Math.abs(x) - .42) < .062 ? strap : body))];
    for (const sx of [-1, 1]) { for (const sz of [-1, 1]) for (const y of [.05, .6]) L.push(piece(new THREE.SphereGeometry(.055, 6, 4), brass, at(sx * .72, y, sz * .44)));
      L.push(piece(new THREE.TorusGeometry(.1, .022, 6, 10, Math.PI), strap, at(sx * .765, .34, 0, 1, 1, 1, Math.PI / 2, Math.PI))); }
    L.push(piece(new THREE.CylinderGeometry(.07, .07, .04, 10), brass, at(0, .57, .47, 1, 1, 1, 0, Math.PI / 2)));
    g = join(L); size = [1.52, 1, .98];
  } else if (kind === 'quilt') { // 개어 쌓은 이불 더미(네 장, 가장자리 띠 색이 다름)
    const P2 = ['#b5463c', '#d9b25a', '#3f6f78', '#e9dcc0', '#7a5a8a', '#4f7d54', '#c98a6a'], L = [], f = q => Math.sign(q) * Math.abs(q) ** .45;
    for (let i = 0; i < 4; i++) { const sg = new THREE.SphereGeometry(1, 12, 8), P = sg.attributes.position; for (let k = 0; k < P.count; k++) P.setXYZ(k, f(P.getX(k)), f(P.getY(k)), f(P.getZ(k))); sg.computeVertexNormals();
      const a = P2[(v + i * 2) % 7], bcol = new THREE.Color(a).lerp(new THREE.Color(i % 2 ? '#2a1a14' : '#fff4e2'), .28).getStyle(), y0 = .12 + i * .235, w = .5 - i * .022;
      L.push(piece(sg, (x, y) => Math.abs(y - y0) < .05 ? bcol : a, at(((v + i * 3) % 5 - 2) * .012, y0, ((v * 2 + i) % 3 - 1) * .014, w, .118, w * .78, ((v + i) % 3 - 1) * .09))); }
    g = join(L); size = [1.02, .95, .82]; g.userData.plush = true;
  } else if (kind === 'sack') { // 삼베 자루(끈으로 묶은 목)
    // 바닥에 퍼져 앉고 한쪽으로 기운 천 자루: 옆구리는 울퉁불퉁, 목은 끈으로 조여 주름이 잡히고 천 끝이 삐죽삐죽 벌어짐
    const pts = [[0, 0], [.4, .005], [.47, .06], [.48, .17], [.45, .32], [.4, .46], [.33, .58], [.24, .68], [.15, .745], [.1, .785], [.095, .82], [.13, .87], [.19, .95], [.15, .945], [.05, .84]].map(p => new THREE.Vector2(p[0], p[1])), N = 36;
    const base = ['#cdbd9b', '#c4b08a', '#d3c7ab'][v % 3], dark = ['#b9a783', '#b09b76', '#c0b394'][v % 3], a0 = v * 1.7, lean = [.1, -.13, .05, -.07, .14, 0][v % 6], sg2 = new THREE.LatheGeometry(pts, N), P = sg2.attributes.position;
    for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const a = Math.atan2(z, x), up = Math.min(1, Math.max(0, (y - .5) / .25)), top = y > .83 ? 1 : 0, k = 1 + (1 - up) * (.055 * Math.sin(a * 3 + a0) + .04 * Math.sin(a * 5 - a0 + y * 7)) + up * .13 * Math.sin(a * 9 + a0) + top * .16 * Math.sin(a * 4 + a0 * 2); x = x * k + lean * y * y; z = z * k; if (y > .9) y += .045 * Math.sin(a * 4 + a0 * 2 + 1); P.setXYZ(i, x, y, z); }
    sg2.computeVertexNormals(); const seam = a0 % 6.28 - 3.14;
    g = join([piece(sg2, (x, y, z) => { const a = Math.atan2(z, x - lean * y * y), dq = Math.abs(Math.atan2(Math.sin(a - seam), Math.cos(a - seam))); return dq < .1 && y < .72 ? '#8d7a58' : Math.sin(a * 9 + a0) < -.3 && y > .5 ? dark : base; }), piece(new THREE.TorusGeometry(.115, .024, 6, 16), '#7d4a32', at(lean * .64, .8, 0, 1, 1, 1, 0, Math.PI / 2)), piece(new THREE.CylinderGeometry(.013, .01, .2, 5), '#7d4a32', at(lean * .64 + .06, .7, .15, 1, 1, 1, 0, -.35))]); size = [1.02, 1, 1.02]; g.userData.plush = true;
  } else if (kind === 'barrel') { // 나무 통(널 줄무늬 + 쇠 테 두 줄)
    const pts = [[0, 0], [.34, 0], [.365, .1], [.39, .19], [.4, .2], [.44, .5], [.4, .8], [.39, .81], [.365, .9], [.34, 1], [.3, .985], [0, .985]].map(p => new THREE.Vector2(p[0], p[1]));
    const wA = v % 2 ? '#9a6a3c' : '#8f6236', wB = v % 2 ? '#8a5c32' : '#7f552c';
    g = join([piece(new THREE.LatheGeometry(pts, 18), (x, y, z) => (y > .1 && y < .2) || (y > .8 && y < .9) ? '#4a4a50' : y > .98 && Math.hypot(x, z) < .33 ? '#6f4a28' : (Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 9)) % 2 ? wA : wB))]); size = [.88, 1, .88];
  }
  g.userData.size = size; return (UNIT[key] = g);
}
// 꼬마 곰(곰인형 모델의 낮은 본을 한 덩어리로). A.bear[name] = { lo, pos }
const BEARS = {};
function bearUnit(A, v, sit) { // sit = 다리를 앞으로 뻗고 앉은 곰
  const key = v + (sit ? 's' : ''); if (BEARS[key]) return BEARS[key]; const B = A.bear; if (!B || !B.body.lo) return null;
  const body = SOFT[v % SOFT.length], belly = new THREE.Color(body).lerp(new THREE.Color('#fff4e2'), .55).getStyle(), L = [], bp = B.body.pos, hp = B.head.pos;
  const put = (name, col, off) => { if (B[name]) L.push(piece(B[name].lo, col, new THREE.Matrix4().makeTranslation(bp.x + off.x, bp.y + off.y, bp.z + off.z))); };
  const zero = new THREE.Vector3();
  put('body', (x, y, z) => (z > bp.z + .1 && Math.hypot(x / .15, (y - bp.y - .2) / .18) < 1 ? belly : body), zero);
  for (const n of ['head', 'ear_L', 'ear_R']) put(n, body, hp); put('muzzle', belly, hp); for (const n of ['nose', 'eye_L', 'eye_R']) put(n, '#241512', hp);
  for (const n of ['arm_L', 'arm_R', 'leg_L', 'leg_R']) { const q = B[n].pos; if (sit && /leg/.test(n)) L.push(piece(B[n].lo, body, new THREE.Matrix4().makeTranslation(bp.x + q.x * 1.15, bp.y + q.y - .05, bp.z + q.z + .02).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-1.45, q.x > 0 ? .28 : -.28, 0, 'YXZ'))))); else put(n, body, q); }
  // 목 리본
  L.push(piece(new THREE.TorusGeometry(.14, .035, sg(6), sg(14, 9)), PAL[(v * 5 + 1) % PAL.length], at(bp.x + hp.x, bp.y + hp.y + .01, bp.z + hp.z + .01, 1, 1, .85, 0, Math.PI / 2)));
  const g = join(L); g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); const h = bb.max.y - bb.min.y; g.scale(1 / h, 1 / h, 1 / h);
  g.userData.size = [(bb.max.x - bb.min.x) / h, 1, (bb.max.z - bb.min.z) / h]; g.userData.plush = true; return (BEARS[key] = g);
}

// ---------- 묶음: 장난감을 세계 좌표로 모아 두었다가 한 번에 메쉬로 ----------
let UNDER = null;
function underMat() {
  if (UNDER) return UNDER; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 6, 32, 32, 32);
  g.addColorStop(0, 'rgba(20,10,6,.72)'); g.addColorStop(.5, 'rgba(20,10,6,.5)'); g.addColorStop(1, 'rgba(20,10,6,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; /* 이것이 없으면 어두운 갈색이 주황 빛으로 보임 */
  UNDER = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  UNDER.onBeforeCompile = sh => { if (!TOY_PEEP.value) return; sh.uniforms.uPeep = TOY_PEEP.value; sh.fragmentShader = 'uniform vec4 uPeep;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uPeep.z > 0. && distance(gl_FragCoord.xy, uPeep.xy) < uPeep.z && 1. / gl_FragCoord.w < uPeep.w - .12) discard;'); };
  return UNDER;
}
const CELL = 6; // 한 덩어리로 묶는 바닥 칸 크기(m)
export class ToyBatch {
  constructor() { this.hard = []; this.soft = []; this.under = []; }
  // 놓인 자리 바로 밑의 옅은 그늘(선반 위 장난감이 떠 보이지 않게)
  shade(g, x, y, z, s, yaw) { const q = g.userData.size; if (q) this.under.push([x, y, z, q[0] * s * .84, q[2] * s * .84, yaw]); }
  // 본 g 를 (x,y,z) 에 높이 h(본 키 1 기준 배율), 돌림 yaw 로 놓음
  put(g, x, y, z, s, yaw = 0) { const o = g.clone(); o.userData = { cell: Math.floor(x / CELL) + '_' + Math.floor(z / CELL) }; Q.setFromAxisAngle(UP, yaw); M4.compose(V1.set(x, y, z), Q, V2.set(s, s, s)); o.applyMatrix4(M4); this.shade(g, x, y, z, s, yaw); (g.userData.plush ? this.soft : this.hard).push(o); }
  // 칸 크기(가로 w, 높이 h, 깊이 d)에 맞는 장난감 하나를 골라 놓음
  toy(A, r, x, y, z, w, h, d, yaw, only) {
    const kinds = only || ['bear', 'bear', 'bear', 'ball', 'ball', 'rings', 'blocks', 'roly', 'roly', 'drum', 'rocket', 'gift', 'top'];
    let kind = kinds[Math.floor(r() * kinds.length)], g = kind === 'bear' ? bearUnit(A, Math.floor(r() * SOFT.length)) : null; if (kind === 'bear' && !g) kind = 'ball'; if (!g) g = unit(kind, Math.floor(r() * 6));
    const sz = g.userData.size, s = Math.min(w / sz[0], h / sz[1], d / sz[2]) * (.82 + r() * .14); this.put(g, x, y, z, s, yaw + (r() - .5) * .5); return s * sz[1];
  }
  // 종류와 색을 정해 칸(w, h, d)에 맞춰 놓음(곰은 앞을 봄). lay = 옆으로 넘어진 곰
  one(A, kind, v, x, y, z, w, h, d, yaw, k = .92, lay) {
    let g = kind === 'bear' ? bearUnit(A, v % SOFT.length, lay === 'sit') : null; if (lay === 'sit') { lay = ''; if (g) k *= .95; } if (!g) g = unit(kind === 'bear' ? 'ball' : kind, v % 6); const sz = g.userData.size, s = Math.min(w / sz[0], h / sz[1], d / sz[2]) * k;
    if (!lay) { this.put(g, x, y, z, s, yaw); return s * sz[1]; }
    const o = g.clone(); o.userData = { cell: Math.floor(x / CELL) + '_' + Math.floor(z / CELL) }; Q.setFromEuler(new THREE.Euler(0, yaw, Math.PI / 2 - .12, 'YXZ')); M4.compose(V1.set(x + Math.cos(yaw) * s * .5, y + s * sz[0] * .36, z - Math.sin(yaw) * s * .5), Q, V2.set(s, s, s)); o.applyMatrix4(M4); (g.userData.plush ? this.soft : this.hard).push(o); return s * sz[0];
  }
  // 정해진 종류의 본을 칸(w, h, d)에 맞춰 놓음. 놓은 높이를 돌려줌
  prop(kind, v, x, y, z, w, h, d, yaw = 0, fill = 1) { const g = unit(kind, v), sz = g.userData.size, s = Math.min(w / sz[0], h / sz[1], d / sz[2]) * fill; this.put(g, x, y, z, s, yaw); return s * sz[1]; }
  get count() { return this.hard.length + this.soft.length; }
  // 묶어서 메쉬로(딱딱한 장난감, 솜 인형 따로). 바닥을 CELL 미터 칸으로 나눠 칸마다 한 덩어리: 화면 밖 칸은 그리지 않음. shadow: 그림자를 드리울지
  build(shadow) {
    const out = new THREE.Group();
    for (const [list, m] of [[this.hard, TOYM], [this.soft, PLUSHM]]) {
      const cells = new Map(); for (const o of list) { const k = o.userData.cell; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); }
      for (const part of cells.values()) { const g = mergeGeometries(part, false); part.forEach(x => x.dispose()); const me = new THREE.Mesh(g, m); me.castShadow = !!shadow; me.receiveShadow = true; out.add(me); }
    }
    if (this.under.length) { // 그늘은 방 전체를 한 덩어리로(그리기 1번)
      const n = this.under.length, P = new Float32Array(n * 12), U = new Float32Array(n * 8), I = new (n > 16000 ? Uint32Array : Uint16Array)(n * 6);
      this.under.forEach(([x, y, z, a, b, yaw], i) => { const c = Math.cos(yaw), s = Math.sin(yaw); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], j) => { const u = p * a, v = q * b, k = i * 12 + j * 3; P[k] = x + u * c + v * s; P[k + 1] = y + .002; P[k + 2] = z - u * s + v * c; U[i * 8 + j * 2] = (p + 1) / 2; U[i * 8 + j * 2 + 1] = (q + 1) / 2; }); I.set([0, 2, 1, 0, 3, 2].map(t => t + i * 4), i * 6); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); const me = new THREE.Mesh(g, underMat()); me.renderOrder = 1; out.add(me);
    }
    this.hard = []; this.soft = []; this.under = []; return out;
  }
}

// ---------- 진열대 칸(모델 좌표, m): rows = 선반 바닥 높이, cols = 칸 가운데 x, w·h·d = 한 칸에 들어갈 크기 ----------
const SLOTS = {
  wooden_display_shelves_01: { rows: [.41, .79, 1.16], cols: [-.345, 0, .345], w: .27, h: .32, d: .3, fill: .92 },
  Shelf_01: { rows: [.38, .66, .94, 1.22, 1.51, 1.79], cols: [-.28, 0, .28], w: .24, h: .23, d: .19, fill: .8 },
  painted_wooden_shelves: { rows: [.182, .46, .74], cols: [-.1, .1], w: .19, h: .24, d: .26, fill: .85 },
  drawer_cabinet: { rows: [1.13, 1.45], cols: [-.32, 0, .32], w: .27, h: .27, d: .34, fill: .85 },
};
// 놓인 진열대 p(models.js place 가 만든 묶음, userData.name·k)의 칸마다 장난감을 채움. p.matrixWorld 가 맞아 있어야 함.
// 한 줄에 한 종류지만 크기·방향·간격이 조금씩 다르고, 다섯 칸에 하나쯤은 팔려서 빔. 앉은 곰과 넘어진 곰이 섞임
const LINE = [['bear', 'roly', 'bear'], ['bear', 'bear', 'ball'], ['gift', 'gift', 'bear'], ['rocket', 'drum', 'top'], ['roly', 'top', 'rings'], ['blocks', 'rings', 'ball']], PAIR = { roly: 1, top: 1, ball: 1 };
export function stockShelf(batch, p, A, r, dens = 1) {
  const S = SLOTS[p.userData.name]; if (!S) return; const k = p.userData.k, e = p.matrixWorld.elements;
  const sx = Math.hypot(e[0], e[1], e[2]), sz = Math.hypot(e[8], e[9], e[10]), yaw = Math.atan2(e[8], e[10]), line = LINE[Math.floor(r() * LINE.length)], nc = S.cols.length; let fell = r() < .3;
  S.rows.forEach((ry, ri) => {
    const kind = line[ri % line.length], v = Math.floor(r() * 30); if (S.rows.length > 4 && r() < .16) return; // 높은 책장은 한 줄이 통째로 빈 곳도 있음
    let nudge = 0; S.cols.forEach((cx, ci) => {
      if (r() < .22 || r() > dens) { nudge = (r() - .5) * .3; return; } const n = PAIR[kind] && S.w * k * sx > .3 ? (r() < .25 ? 2 : 1) : 1, vv = kind === 'bear' ? v + ci * 3 : v + ci * 2; let lay = kind === 'bear' ? (fell && ci !== 1 ? 'lay' : r() < .85 ? 'sit' : '') : ''; if (lay === 'lay') fell = false;
      for (let q = 0; q < n; q++) { const f = .98 + r() * .12; V1.set((cx + S.w * nudge + (n > 1 ? (q - .5) * S.w * .5 : 0) + (r() - .5) * S.w * .22) * k, ry * k, (r() - .5) * .07 * k + p.userData.d * .17).applyMatrix4(p.matrixWorld); const x = V1.x, y = V1.y + .012, z = V1.z; batch.one(A, kind, vv + q, x, y, z, S.w * k * sx / n * f, S.h * k * (kind === 'bear' ? .94 : .84) * f, S.d * k * sz * f, yaw + (r() - .5) * 1.05, lay === 'lay' ? .72 : .94, lay); }
    }); });
}
// 한 묶음(root) 안에서 같은 재질(material)을 쓰는 가만히 있는 메쉬를 하나로 합침(그리기 횟수 줄이기). skip(o) 가 참이면 그대로 둠.
const VCM = new Map(); // 꼭짓점 색을 곱하는 재질(원래 재질의 복사본. 인형 둘레 비쳐 보이기 같은 덧붙임도 그대로)
function vcMat(material) { let m = VCM.get(material); if (!m) { m = material.clone(); m.userData = { peep: material.userData.peep }; m.vertexColors = true; m.onBeforeCompile = material.onBeforeCompile; const key = material.customProgramCacheKey; m.customProgramCacheKey = () => key.call(material) + 'vc'; VCM.set(material, m); } return m; }
export function mergeStatic(root, material, skip) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), list = [], gone = [], tints = []; let tinted = false;
  root.traverse(o => { if (!o.isMesh || o.material !== material || (skip && skip(o))) return; const g = o.geometry.clone(); g.userData = {}; g.applyMatrix4(M4.multiplyMatrices(inv, o.matrixWorld)); let t = null; for (let q = o; q && q !== root && !t; q = q.parent) t = q.userData.tint; if (t) tinted = true; tints.push(t); list.push(g); gone.push(o); });
  if (list.length < 2) { list.forEach(g => g.dispose()); return null; }
  if (tinted) list.forEach((g, i) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); C.set(tints[i] || '#ffffff'); for (let k = 0; k < n; k++) { c[k * 3] = C.r; c[k * 3 + 1] = C.g; c[k * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); });
  let g = null; try { g = mergeGeometries(list, false); } catch (e) { g = null; } list.forEach(x => x.dispose()); if (!g) return null;
  gone.forEach(o => o.parent && o.parent.remove(o)); const m = new THREE.Mesh(g, tinted ? vcMat(material) : material); m.castShadow = true; m.receiveShadow = true; root.add(m); return m;
}
