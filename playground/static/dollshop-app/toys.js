/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 얼음! 인형가게: 진열대에 놓이는 작은 장난감(공·고리 쌓기·블록·오뚝이·북·로켓·선물·꼬마 곰).
// 한 진열대의 장난감을 한 덩어리(그리기 1번)로 묶음. 색은 꼭짓점에 칠함.
import * as THREE from '/duel-app/vendor/three.module.js';
import { mergeGeometries } from '/duel-app/vendor/jsm/utils/BufferGeometryUtils.js';

const PAL = ['#ff5d5d', '#ffc93c', '#3fb8f0', '#2fcf8f', '#a77bff', '#ff8f4f', '#f77fb0', '#8fd94a'];
const SOFT = ['#e9b98a', '#f3d7b0', '#c98f66', '#f2b8c6', '#a9c8ee', '#bfe3c0', '#d9c3f0', '#8a6a52', '#f6e6c8', '#ffd08a'];
const C = new THREE.Color(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const TOYM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: 0 });
const PLUSHM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97, metalness: 0 });
export const TOY_MATS = [TOYM, PLUSHM];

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
    g = join([piece(new THREE.SphereGeometry(.5, 16, 10), (x, y, z) => (Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 3)) % 2 ? a : b), at(0, .5, 0, 1, 1, 1, v, .35))]); size = [1, 1, 1];
  } else if (kind === 'rings') { // 고리 쌓기
    const L = [piece(new THREE.CylinderGeometry(.46, .5, .08, 18), '#f1dcb4', at(0, .04, 0)), piece(new THREE.CylinderGeometry(.05, .05, .95, 8), '#f1dcb4', at(0, .5, 0))];
    [.38, .33, .28, .23].forEach((R, i) => L.push(piece(new THREE.TorusGeometry(R, .1, 8, 16), c(i), at(0, .18 + i * .19, 0, 1, 1, 1, 0, Math.PI / 2)))); L.push(piece(new THREE.SphereGeometry(.1, 10, 8), c(5), at(0, .97, 0)));
    g = join(L); size = [1, 1.07, 1];
  } else if (kind === 'blocks') { // 나무 블록 탑
    const L = [], B = new THREE.BoxGeometry(.3, .3, .3); let k = 0;
    [[-.32, .15, 0], [0, .15, .02], [.32, .15, -.02], [-.16, .45, .01], [.17, .45, 0], [.01, .75, 0]].forEach(([x, y, z]) => L.push(piece(B, c(k++), at(x, y, z, 1, 1, 1, ((v * 7 + k * 13) % 9 - 4) * .06))));
    g = join(L); size = [.98, .9, .34];
  } else if (kind === 'roly') { // 오뚝이 인형
    const pts = [[0, 0], [.22, .01], [.34, .1], [.38, .26], [.33, .44], [.22, .56], [.2, .6], [.25, .7], [.26, .8], [.2, .92], [.1, .99], [0, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    const body = c(0), hat = c(3);
    g = join([piece(new THREE.LatheGeometry(pts, 16), (x, y, z) => y < .57 ? (y > .2 && y < .34 ? '#fff6e6' : body) : y > .86 ? hat : (z > .12 && y < .82 ? '#ffe2c4' : body)),
      piece(new THREE.SphereGeometry(.028, 6, 5), '#2a1c18', at(-.08, .76, .24)), piece(new THREE.SphereGeometry(.028, 6, 5), '#2a1c18', at(.08, .76, .24))]); size = [.76, 1, .76];
  } else if (kind === 'drum') { // 장난감 북
    const L = [piece(new THREE.CylinderGeometry(.5, .5, .56, 20, 1, true), (x, y, z) => (Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 5)) % 2 ? c(0) : '#fff3dc'), at(0, .34, 0)),
      piece(new THREE.CylinderGeometry(.47, .47, .02, 20), '#fff3dc', at(0, .63, 0))];
    for (const y of [.06, .62]) L.push(piece(new THREE.TorusGeometry(.5, .055, 6, 20), '#f0b93a', at(0, y, 0, 1, 1, 1, 0, Math.PI / 2)));
    for (const s of [-1, 1]) { L.push(piece(new THREE.CylinderGeometry(.022, .022, .62, 6), '#c98a52', at(.14 * s, .7, .05, 1, 1, 1, .5 * s, 1.35))); L.push(piece(new THREE.SphereGeometry(.05, 8, 6), '#c98a52', at(.14 * s - .15 * s, .72, .05 + .26))); }
    g = join(L); size = [1.1, .76, 1.1];
  } else if (kind === 'rocket') { // 로켓
    const pts = [[0, .12], [.16, .12], [.22, .3], [.23, .55], [.18, .78], [.09, .93], [0, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    const L = [piece(new THREE.LatheGeometry(pts, 14), (x, y) => y > .76 ? c(0) : (y > .5 && y < .58 ? c(2) : '#f4f1ea')), piece(new THREE.CylinderGeometry(.12, .17, .12, 12), '#5b6170', at(0, .06, 0)),
      piece(new THREE.SphereGeometry(.07, 10, 8), '#7fd4ff', at(0, .64, .2, 1, 1, .5))];
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; L.push(piece(new THREE.BoxGeometry(.035, .3, .2), c(0), at(Math.sin(a) * .26, .2, Math.cos(a) * .26, 1, 1, 1, a))); }
    g = join(L); size = [.72, 1, .72];
  } else if (kind === 'gift') { // 선물 상자
    const b = c(0), rb = v % 2 ? '#fff6e6' : '#ffd24a';
    const L = [piece(new THREE.BoxGeometry(.8, .62, .8), b, at(0, .31, 0)), piece(new THREE.BoxGeometry(.84, .14, .84), b, at(0, .68, 0)), piece(new THREE.BoxGeometry(.86, .76, .16), rb, at(0, .38, 0)), piece(new THREE.BoxGeometry(.16, .76, .86), rb, at(0, .38, 0))];
    for (const s of [-1, 1]) L.push(piece(new THREE.TorusGeometry(.13, .045, 6, 12), rb, at(.13 * s, .86, 0, 1, 1, 1, 0, .2)));
    g = join(L); size = [.86, 1, .86];
  } else if (kind === 'top') { // 팽이
    const pts = [[0, 0], [.06, .1], [.42, .46], [.46, .56], [.38, .66], [.1, .74], [.06, .98], [0, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    g = join([piece(new THREE.LatheGeometry(pts, 18), (x, y) => y > .72 ? '#f1dcb4' : y > .58 ? c(1) : y > .44 ? c(0) : y > .3 ? c(2) : c(4))]); size = [.92, 1, .92];
  }
  g.userData.size = size; return (UNIT[key] = g);
}
// 꼬마 곰(곰인형 모델의 낮은 본을 한 덩어리로). A.bear[name] = { lo, pos }
const BEARS = {};
function bearUnit(A, v) {
  if (BEARS[v]) return BEARS[v]; const B = A.bear; if (!B || !B.body.lo) return null;
  const body = SOFT[v % SOFT.length], belly = new THREE.Color(body).lerp(new THREE.Color('#fff4e2'), .55).getStyle(), L = [], bp = B.body.pos, hp = B.head.pos;
  const put = (name, col, off) => { if (B[name]) L.push(piece(B[name].lo, col, new THREE.Matrix4().makeTranslation(bp.x + off.x, bp.y + off.y, bp.z + off.z))); };
  const zero = new THREE.Vector3();
  put('body', (x, y, z) => (z > bp.z + .1 && Math.hypot(x / .15, (y - bp.y - .2) / .18) < 1 ? belly : body), zero);
  for (const n of ['head', 'ear_L', 'ear_R']) put(n, body, hp); put('muzzle', belly, hp); for (const n of ['nose', 'eye_L', 'eye_R']) put(n, '#241512', hp);
  for (const n of ['arm_L', 'arm_R', 'leg_L', 'leg_R']) put(n, body, B[n].pos);
  // 목 리본
  L.push(piece(new THREE.TorusGeometry(.14, .035, 6, 14), PAL[(v * 5 + 1) % PAL.length], at(bp.x + hp.x, bp.y + hp.y + .01, bp.z + hp.z + .01, 1, 1, .85, 0, Math.PI / 2)));
  const g = join(L); g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); const h = bb.max.y - bb.min.y; g.scale(1 / h, 1 / h, 1 / h);
  g.userData.size = [(bb.max.x - bb.min.x) / h, 1, (bb.max.z - bb.min.z) / h]; g.userData.plush = true; return (BEARS[v] = g);
}

// ---------- 묶음: 장난감을 세계 좌표로 모아 두었다가 한 번에 메쉬로 ----------
export class ToyBatch {
  constructor() { this.hard = []; this.soft = []; }
  // 본 g 를 (x,y,z) 에 높이 h(본 키 1 기준 배율), 돌림 yaw 로 놓음
  put(g, x, y, z, s, yaw = 0) { const o = g.clone(); o.userData = {}; Q.setFromAxisAngle(UP, yaw); M4.compose(V1.set(x, y, z), Q, V2.set(s, s, s)); o.applyMatrix4(M4); (g.userData.plush ? this.soft : this.hard).push(o); }
  // 칸 크기(가로 w, 높이 h, 깊이 d)에 맞는 장난감 하나를 골라 놓음
  toy(A, r, x, y, z, w, h, d, yaw, only) {
    const kinds = only || ['bear', 'bear', 'bear', 'ball', 'ball', 'rings', 'blocks', 'roly', 'roly', 'drum', 'rocket', 'gift', 'top'];
    let kind = kinds[Math.floor(r() * kinds.length)], g = kind === 'bear' ? bearUnit(A, Math.floor(r() * SOFT.length)) : null; if (kind === 'bear' && !g) kind = 'ball'; if (!g) g = unit(kind, Math.floor(r() * 6));
    const sz = g.userData.size, s = Math.min(w / sz[0], h / sz[1], d / sz[2]) * (.82 + r() * .14); this.put(g, x, y, z, s, yaw + (r() - .5) * .5); return s * sz[1];
  }
  get count() { return this.hard.length + this.soft.length; }
  // 묶어서 메쉬 둘(딱딱한 장난감, 솜 인형)로. shadow: 그림자를 드리울지
  build(shadow) {
    const out = new THREE.Group();
    for (const [list, m] of [[this.hard, TOYM], [this.soft, PLUSHM]]) { if (!list.length) continue; const g = mergeGeometries(list, false); list.forEach(x => x.dispose()); const me = new THREE.Mesh(g, m); me.castShadow = !!shadow; me.receiveShadow = true; out.add(me); }
    this.hard = []; this.soft = []; return out;
  }
}

// ---------- 진열대 칸(모델 좌표, m): rows = 선반 바닥 높이, cols = 칸 가운데 x, w·h·d = 한 칸에 들어갈 크기 ----------
const SLOTS = {
  wooden_display_shelves_01: { rows: [.41, .79, 1.16], cols: [-.345, 0, .345], w: .27, h: .32, d: .3, fill: .92 },
  Shelf_01: { rows: [.38, .66, .94, 1.22, 1.51, 1.79], cols: [-.28, 0, .28], w: .24, h: .23, d: .19, fill: .8 },
  painted_wooden_shelves: { rows: [.02, .46, .74], cols: [-.1, .1], w: .19, h: .24, d: .26, fill: .85 },
  drawer_cabinet: { rows: [1.13, 1.45], cols: [-.32, 0, .32], w: .27, h: .27, d: .34, fill: .85 },
};
// 놓인 진열대 p(models.js place 가 만든 묶음, userData.name·k)의 칸마다 장난감을 채움. p.matrixWorld 가 맞아 있어야 함.
export function stockShelf(batch, p, A, r, dens = 1) {
  const S = SLOTS[p.userData.name]; if (!S) return; const k = p.userData.k, e = p.matrixWorld.elements;
  const sx = Math.hypot(e[0], e[1], e[2]), sz = Math.hypot(e[8], e[9], e[10]), yaw = Math.atan2(e[8], e[10]);
  for (const ry of S.rows) for (const cx of S.cols) { if (r() > S.fill * dens) continue; V1.set(cx * k, ry * k, 0).applyMatrix4(p.matrixWorld); batch.toy(A, r, V1.x, V1.y + .012, V1.z, S.w * k * sx, S.h * k, S.d * k * sz, yaw); }
}
// 한 묶음(root) 안에서 같은 재질(material)을 쓰는 가만히 있는 메쉬를 하나로 합침(그리기 횟수 줄이기). skip(o) 가 참이면 그대로 둠.
export function mergeStatic(root, material, skip) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), list = [], gone = [];
  root.traverse(o => { if (!o.isMesh || o.material !== material || (skip && skip(o))) return; const g = o.geometry.clone(); g.userData = {}; g.applyMatrix4(M4.multiplyMatrices(inv, o.matrixWorld)); list.push(g); gone.push(o); });
  if (list.length < 2) { list.forEach(g => g.dispose()); return null; }
  let g = null; try { g = mergeGeometries(list, false); } catch (e) { g = null; } list.forEach(x => x.dispose()); if (!g) return null;
  gone.forEach(o => o.parent && o.parent.remove(o)); const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; root.add(m); return m;
}
