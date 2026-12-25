/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 시장 골목 그림. 전부 코드로 만든 도형과 캔버스 글씨(외부 그림 0).
import * as THREE from '/duel-app/vendor/three.module.js';
import { CFG } from './sim.js';

const C = h => new THREE.Color(h);
const M = () => new THREE.Matrix4();
export const compose = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => M().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

// 도형을 색과 함께 한 덩어리로 모은다(그리기 호출 줄이기)
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.v = 0; }
  add(g, color, m, uv) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, idx = g.index, base = this.v, a = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    const own = g.attributes.color, col = color && !color.isColor ? C(color) : color;
    for (let i = 0; i < P.count; i++) {
      a.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(a.x, a.y, a.z);
      if (own && !col) this.c.push(own.getX(i), own.getY(i), own.getZ(i)); else if (own) this.c.push(own.getX(i) * col.r, own.getY(i) * col.g, own.getZ(i) * col.b); else this.c.push(col.r, col.g, col.b);
      if (uv && U) this.u.push(uv[0] + (uv[2] - uv[0]) * U.getX(i), uv[1] + (uv[3] - uv[1]) * U.getY(i)); else this.u.push(0, 0);
    }
    const flip = m.determinant() < 0;
    if (idx) for (let i = 0; i < idx.count; i += 3) { const x = idx.getX(i) + base, y = idx.getX(i + 1) + base, z = idx.getX(i + 2) + base; flip ? this.i.push(x, z, y) : this.i.push(x, y, z); }
    else for (let i = 0; i < P.count; i += 3) flip ? this.i.push(base + i, base + i + 2, base + i + 1) : this.i.push(base + i, base + i + 1, base + i + 2);
    this.v += P.count; return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1), plane: new THREE.PlaneGeometry(1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cone: new THREE.ConeGeometry(1, 1, 8), tube: new THREE.CylinderGeometry(1, 1, 1, 14),
  taper: new THREE.CylinderGeometry(.74, 1, 1, 12), pot: new THREE.CylinderGeometry(1, .76, 1, 12), ico: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1), sph: new THREE.SphereGeometry(1, 14, 10), ball: new THREE.SphereGeometry(1, 9, 6), cap: new THREE.SphereGeometry(1, 9, 4, 0, 6.2832, 0, 1.5708), half: new THREE.SphereGeometry(1, 14, 7, 0, 6.2832, 0, 1.5708),
};
// 여러 단추처럼 쓰는 도구: 한 기준점 위에 상대 자리로 올린다
export function on(B, base) {
  const t = M(); const put = (g, c, m, uv) => { t.multiplyMatrices(base, m); B.add(g, c, t, uv); };
  return {
    box: (c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => put(G.box, c, compose(x, y, z, ry, w, h, d, rx, rz)),
    cyl: (c, x, y, z, r, h, rx = 0, rz = 0, ry = 0) => put(G.cyl, c, compose(x, y, z, ry, r, h, r, rx, rz)),
    put: (g, c, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => put(g, c, compose(x, y, z, ry, sx, sy, sz, rx, rz)),
    sign: (uv, x, y, z, w, h, ry = 0, rx = 0) => put(G.plane, '#ffffff', compose(x, y, z, ry, w, h, 1, rx), uv),
  };
}

// ---------- 글씨 그림 한 장(간판·가격표·표지판) ----------
export function makeAtlas(font) {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 2048; const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 2048, 2048);
  let cx = 0, cy = 0, rowH = 0; const uv = {};
  const cell = (name, w, h, draw) => { if (cx + w > 2048) { cx = 0; cy += rowH; rowH = 0; } rowH = Math.max(rowH, h); x.save(); x.beginPath(); x.rect(cx, cy, w, h); x.clip(); x.translate(cx, cy); draw(w, h); x.restore(); const e = 2; uv[name] = [(cx + e) / 2048, 1 - (cy + h - e) / 2048, (cx + w - e) / 2048, 1 - (cy + e) / 2048]; cx += w; };
  const fit = (s, size, max) => { x.font = size + 'px ' + font; let w = x.measureText(s).width; if (w > max) { size *= max / w; x.font = size + 'px ' + font; } return size; };
  const SIGN = [['싱싱 과일', '당일 입고', '#1f8a4c', '#fff7d6', '#ffd84a'], ['할매 떡집', '새벽에 뽑은 떡', '#f6e6c8', '#7a2c1c', '#b5472e'], ['대박 분식', '떡볶이 순대 튀김', '#e2382d', '#ffffff', '#ffe04a'], ['오늘 생선', '제주 갈치 고등어', '#1c5fa8', '#ffffff', '#9fe0ff'], ['형제 정육점', '한우 한돈', '#b71f2b', '#ffffff', '#ffd9d9'], ['우리 반찬', '30가지 매일', '#ffcf33', '#5a2a12', '#a63b1c'], ['두부 콩나물', '아침 두부', '#f4f1e4', '#28613b', '#4d8a5c'], ['황금 방앗간', '참기름 들기름', '#7a4a21', '#ffe9b8', '#ffc34d'],
    ['손칼국수', '멸치 육수', '#fff4d9', '#b0301c', '#444'], ['순대국밥', '24시간 육수', '#8f1d1d', '#fff2d6', '#ffcf6b'], ['꽈배기', '갓 튀긴 도너츠', '#ff9e2c', '#4b1f0a', '#fff3da'], ['만두 찐빵', '김이 모락모락', '#f7f7f2', '#c12e22', '#333'], ['시장 통닭', '가마솥 튀김', '#ffd02e', '#a3180f', '#53200b'], ['이불 커튼', '혼수 예단', '#7c4aa8', '#ffffff', '#ffd6f2'], ['신발 나라', '편한 신발', '#13837f', '#ffffff', '#ffe36b'], ['그릇 도매', '뚝배기 쟁반', '#33425c', '#fff', '#ffd34a'],
    ['건어물', '멸치 오징어 김', '#d9a441', '#3a200c', '#fff6dd'], ['꽃집', '화분 꽃다발', '#f8c6d6', '#a02358', '#2c7a48'], ['옛날 과자', '추억의 종합 과자', '#f25c54', '#fff', '#ffe27a'], ['한복', '맞춤 대여', '#f3ead9', '#8a2450', '#2d5c8f'], ['손김밥', '바로 말아요', '#215c39', '#fff', '#ffe48a'], ['양말 속옷', '세 켤레 이천원', '#3b7dd8', '#fff', '#ffef8f'], ['철물점', '없는 거 빼고', '#e8792b', '#ffffff', '#2c1c10'], ['전집', '녹두전 동그랑땡', '#5b3a24', '#ffe6b5', '#ffb84d']];
  SIGN.forEach((s, i) => cell('s' + i, 512, 128, (w, h) => {
    x.fillStyle = s[2]; x.fillRect(0, 0, w, h); x.strokeStyle = s[4]; x.lineWidth = 6; x.strokeRect(7, 7, w - 14, h - 14);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = s[3]; const two = i % 3 !== 1; fit(s[0], 86, w * (two ? .56 : .84));
    if (two) { x.fillText(s[0], w * .36, h * .53); x.fillStyle = s[4]; fit(s[1], 40, w * .3); x.fillText(s[1], w * .81, h * .53); } else x.fillText(s[0], w / 2, h * .54);
  }));
  const CARD = ['사과 5천원', '귤 한 바구니', '떡볶이 2천원', '고등어 두 손', '배추 3포기', '호떡 천원', '오늘만 싸요', '맛보고 가세요', '콩나물 천원', '꽈배기 3개', '갓 나온 두부', '수박 달아요', '덤 드려요', '쉬어 가세요', '현금 환영', '줄 서세요'];
  CARD.forEach((s, i) => cell('c' + i, 256, 128, (w, h) => { x.fillStyle = ['#e9c98f', '#fff7e2', '#ffe25e', '#dcb77c'][i % 4]; x.fillRect(0, 0, w, h); x.fillStyle = ['#b3201a', '#1b1b1b', '#b3201a', '#143f8a'][i % 4]; x.textAlign = 'center'; x.textBaseline = 'middle'; const a = s.split(' '); if (a.length > 1) { fit(a[0], 58, w * .9); x.fillText(a[0], w / 2, h * .32); fit(a.slice(1).join(' '), 54, w * .9); x.fillText(a.slice(1).join(' '), w / 2, h * .74); } else { fit(s, 78, w * .9); x.fillText(s, w / 2, h * .54); } }));
  cell('gate', 1024, 192, (w, h) => { x.fillStyle = '#c4281e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd34a'; x.fillRect(0, 0, w, 12); x.fillRect(0, h - 12, w, 12); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#6d120b'; x.lineJoin = 'round'; x.font = '132px ' + font; x.strokeText('오락 전통시장', w / 2, h * .54); x.fillStyle = '#fff8e2'; x.fillText('오락 전통시장', w / 2, h * .54); });
  cell('go', 1024, 192, (w, h) => { x.fillStyle = '#17512f'; x.fillRect(0, 0, w, h); const q = 24; for (let i = 0; i < w / q; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#111'; x.fillRect(i * q, j * q, q, q); x.fillRect(i * q, h - (j + 1) * q, q, q); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe27a'; x.font = '88px ' + font; x.fillText('배달 출발  ·  배달 도착', w / 2, h * .52); });
  cell('chev', 512, 128, (w, h) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d1a17'; for (let i = 0; i < 4; i++) { const a = 26 + i * 122; x.beginPath(); x.moveTo(a + 60, 14); x.lineTo(a + 100, 14); x.lineTo(a + 44, 64); x.lineTo(a + 100, 114); x.lineTo(a + 60, 114); x.lineTo(a, 64); x.closePath(); x.fill(); } });
  cell('plate', 256, 128, (w, h) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7a1f12'; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#7a1f12'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '92px ' + font; x.fillText('배달', w / 2, h * .55); });
  cell('slow', 512, 128, (w, h) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d1a17'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '84px ' + font; x.fillText('방지턱 덜컹!', w / 2, h * .54); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { tex: t, uv, signs: SIGN.length, cards: CARD.length };
}
function roadTex(rnd) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const x = cv.getContext('2d'); x.fillStyle = '#8d8377'; x.fillRect(0, 0, 1024, 1024);
  const bw = 64, bh = 32; for (let j = 0; j < 32; j++) for (let i = -1; i < 17; i++) { const X = i * bw + (j % 2) * 32, u = (X + 32) / 1024, side = u < .15 || u > .85, l = rnd() * 16 - 8; const [r, g, b] = side ? [168, 104, 84] : (u > .455 && u < .545) ? [196, 172, 132] : [176, 166, 150]; x.fillStyle = `rgb(${r + l | 0},${g + l | 0},${b + l | 0})`; x.fillRect(X + 1.5, j * bh + 1.5, bw - 3, bh - 3); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(X + 1.5, j * bh + 1.5, bw - 3, 3); }
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(60,48,40,${.04 + rnd() * .07})`; x.beginPath(); x.ellipse(rnd() * 1024, rnd() * 1024, 20 + rnd() * 90, 10 + rnd() * 40, rnd() * 3, 0, 6.3); x.fill(); }
  x.fillStyle = '#f3c51d'; x.fillRect(1024 * .035, 0, 15, 1024); x.fillRect(1024 * .965 - 15, 0, 15, 1024);
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function cityTex(rnd) { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { x.fillStyle = rnd() < .16 ? '#ffe9bd' : '#c4ccd0'; x.fillRect(4 + i * 21, 6 + j * 21, 13, 10); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------- 시장 전체 ----------
export function buildWorld(T, scene, atlas, q) {
  let seed = 20261225; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, R = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const HW = CFG.HW, W = { people: [], steam: [], lamps: [] };
  const far = (x, z) => { let m = 1e9; for (let i = 0; i < T.N; i += 3) { const dx = x - T.x[i], dz = z - T.z[i], d = dx * dx + dz * dz; if (d < m) m = d; } return Math.sqrt(m); };
  // 하늘
  const sky = new THREE.Mesh(new THREE.SphereGeometry(460, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: W.sun = new THREE.Vector3(-.52, .66, .54).normalize() } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 sun;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(vec3(1.,.83,.60),vec3(.55,.80,.93),smoothstep(0.,.30,h));c=mix(c,vec3(.20,.50,.80),smoothstep(.22,.95,h));float s=max(dot(n,sun),0.);c+=vec3(1.,.78,.42)*(pow(s,8.)*.22+pow(s,220.)*1.2);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  scene.add(sky); W.sky = sky;
  // 땅과 길
  const ground = new THREE.Mesh(new THREE.CircleGeometry(420, 40), new THREE.MeshLambertMaterial({ color: '#b39f86' })); ground.rotation.x = -Math.PI / 2; ground.position.set(-66, -.06, 14); ground.receiveShadow = true; scene.add(ground);
  { const p = [], n = [], u = [], ix = []; const st = 2, cnt = Math.floor(T.N / st); const vs = Math.round(T.L / 12.6) / T.L;
    for (let i = 0; i <= cnt; i++) { const j = (i * st) % T.N, h = T.h[j], lx = Math.cos(h), lz = -Math.sin(h), s = i === cnt ? T.L : j * T.ds; for (const e of [1, -1]) { p.push(T.x[j] + lx * (HW + .4) * e, 0, T.z[j] + lz * (HW + .4) * e); n.push(0, 1, 0); u.push(e > 0 ? 0 : 1, s * vs); } if (i < cnt) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: roadTex(rnd) })); m.receiveShadow = true; scene.add(m); }
  // 구역별로 묶기(보이는 구역만 그리게)
  const ZN = 10, Z = [], ZS = []; for (let i = 0; i < ZN; i++) { Z.push(new Build()); ZS.push(new Build()); }
  const zone = s => Math.floor(((s % T.L + T.L) % T.L) / T.L * ZN) % ZN, glow = new Build(), deco = new Build(), decoS = new Build(); const I = M();
  const frame = (s, sd, off) => { const p = T.pt(s, sd * off); return { m: compose(p.x, 0, p.z, Math.atan2(-sd * Math.cos(p.h), sd * Math.sin(p.h))), x: p.x, z: p.z, h: p.h }; };
  // 길 턱: 코너는 노랑·검정, 곧은 길은 회색
  for (const sd of [1, -1]) for (let i = 0; i < T.N; i += 3) { const j = (i + 3) % T.N, a = T.pt(i * T.ds, sd * (HW + .22)), b = T.pt((i + 3) * T.ds, sd * (HW + .22)); const len = Math.hypot(b.x - a.x, b.z - a.z) + .04, bend = Math.abs(T.k[i]) > .01 || Math.abs(T.k[j]) > .01, col = bend ? ((i / 3) % 2 ? '#262220' : '#ffc91c') : ((i / 3) % 2 ? '#c9c2b4' : '#b9b1a2'); Z[zone(i * T.ds)].add(G.box, col, compose((a.x + b.x) / 2, .15, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z), .42, bend ? .42 : .3, len)); }
  // ---- 가게 ----
  const WALL = ['#ead9bb', '#d6b795', '#c2ad8c', '#cddad4', '#e6c4a8', '#b7c7cf', '#d99f78', '#f0e4cf', '#b98f74'], AWN = [['#e8432f', '#fff3dd'], ['#2f7fd0', '#f4f8ff'], ['#2c9a57', '#f6ffe9'], ['#f4a51c', '#fff6dc'], ['#8d4fb5', '#fbeeff'], ['#0f9a97', '#effffb'], ['#d9366d', '#fff0f5']];
  let shopNo = 0;
  const goods = (o, kind, w) => { // 좌판 물건
    const y = .92, n = Math.floor(w / 1.45), x0 = -(n - 1) * .72; const sets = { fruit: ['#e23b2e', '#ff9a1f', '#ffd43b', '#8ccf3f', '#c21f4a'], veg: ['#6fb23f', '#f2f0df', '#f0742a', '#3f8a3a', '#b8232f'], snack: ['#e0391f', '#e8a04a', '#c9762c', '#f7d06a', '#7a3a1e'], fish: ['#8fb0c4', '#6c8ea6', '#c3d3dc', '#e88a7a', '#50708a'], ricecake: ['#f7b8c8', '#a8d08a', '#fbf7ec', '#e8c27a', '#b98fd0'], cloth: ['#e8536b', '#4d8fd6', '#ffd15c', '#59b58a', '#a56ad0'], flower: ['#ff5f8a', '#ffd23f', '#ffffff', '#b06be0', '#ff8f4a'] }, S = sets[kind];
    for (let i = 0; i < n; i++) { const x = x0 + i * 1.44, c = S[(i + shopNo) % 5];
      if (kind === 'fruit' || kind === 'veg') { o.put(G.pot, kind === 'veg' ? '#3a8f55' : '#d8433a', x, y + .1, 1.55, .58, .2, .46); const lay = [[0, .28, 0], [.26, .24, .1], [-.26, .24, -.08], [.02, .24, .24], [-.05, .24, -.24], [.16, .42, .02], [-.14, .42, .04], [0, .57, 0]]; for (const l of lay) o.put(G.ico1, c, x + l[0], y + l[1], 1.55 + l[2], .165, kind === 'veg' && i % 3 === 0 ? .24 : .165, .165, l[0] * 9); if (kind === 'veg') o.put(G.ico, '#4f9a3c', x, y + .72, 1.55, .13, .13, .13); }
      else if (kind === 'fish') { o.box('#2b6fb5', x, y + .1, 1.55, 1.25, .22, .95); o.box('#eaf6fb', x, y + .2, 1.55, 1.12, .1, .82); for (let f = 0; f < 4; f++) { o.put(G.ico, c, x - .36 + f * .24, y + .3, 1.55, .1, .08, .36, .2); o.put(G.cone, c, x - .36 + f * .24 + .08, y + .3, 1.17, .09, .16, .04, .2, 1.57); } }
      else if (kind === 'snack') { o.put(G.pot, '#4a4d52', x, y + .12, 1.55, .62, .24, .5); o.put(G.tube, c, x, y + .24, 1.55, .53, .04, .42); for (let f = 0; f < 7; f++) o.put(G.cyl6, f % 2 ? c : '#fff1d8', x + R(-.34, .34), y + .3, 1.55 + R(-.24, .24), .06, .3, .06, R(0, 3), 1.57); }
      else if (kind === 'ricecake') { o.box('#f4ead2', x, y + .04, 1.55, 1.2, .08, .9); for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) for (let k = 0; k < 2; k++) o.box(S[(a + b + k + i) % 5], x - .36 + a * .36, y + .15 + k * .16, 1.36 + b * .38, .3, .14, .3); }
      else if (kind === 'cloth') { for (let k = 0; k < 4; k++) o.box(S[(k + i) % 5], x, y + .08 + k * .15, 1.55, 1.05, .14, .8, (k % 2) * .06); }
      else { o.put(G.pot, '#b5552f', x, y + .16, 1.55, .3, .34, .3); o.put(G.ico, '#3f8f45', x, y + .5, 1.55, .36, .3, .36); for (let f = 0; f < 5; f++) o.put(G.ico, c, x + Math.cos(f * 1.26) * .24, y + .66 + (f % 2) * .1, 1.55 + Math.sin(f * 1.26) * .24, .12, .12, .12); } }
  };
  const KIND = ['fruit', 'ricecake', 'snack', 'fish', 'snack', 'ricecake', 'veg', 'fruit', 'snack', 'snack', 'snack', 'ricecake', 'snack', 'cloth', 'cloth', 'fish', 'fish', 'flower', 'ricecake', 'cloth', 'ricecake', 'cloth', 'veg', 'snack'];
  const shop = (s, sd, w) => {
    const f = frame(s, sd, HW + 2.9), B = Z[zone(s)], S = ZS[zone(s)], o = on(B, f.m), si = shopNo % atlas.signs, kind = KIND[si], os = on(S, f.m); shopNo++;
    const two = rnd() < .62, H = two ? R(5.9, 7.2) : R(4.7, 5.3), wall = pick(WALL), aw = AWN[shopNo % AWN.length];
    o.box(wall, 0, H / 2, -2.35, w, H, 4.7); o.box('#8d7a66', 0, H + .12, -2.35, w + .18, .28, 4.9);
    o.box('#3a2a22', 0, 1.42, .03, w * .9, 2.7, .1); o.box('#f7c978', 0, 2.5, .1, w * .84, .1, .06);
    for (let r = 0; r < 2; r++) { o.box('#8c5f3c', 0, .75 + r * .85, .16, w * .84, .07, .24); for (let i = 0; i < 7; i++) o.box(pick(['#d9473a', '#f1c24a', '#4a9f6a', '#e8e0cf', '#5a8fc4', '#e07f3a']), (i - 3) * w * .115, .98 + r * .85, .16, w * .085, R(.28, .42), .18); }
    if (two) { const n = w > 5 ? 3 : 2; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w * .3; o.box('#f3efe4', x, H - 1.25, .03, w * .23, 1.25, .1); o.box(rnd() < .3 ? '#ffdf9a' : '#6f94a6', x, H - 1.25, .07, w * .2, 1.08, .08); o.box('#f3efe4', x, H - 1.25, .12, .05, 1.08, .04); } if (rnd() < .45) { o.box('#dfe3e4', w * .3, H - 2.3, .3, .9, .6, .45); o.cyl('#9aa3a8', w * .3, H - 2.3, .54, .22, .03, 1.57); } }
    if (rnd() < .3) { o.put(G.tube, '#2c78bd', R(-w * .25, w * .25), H + .95, -2.6, .85, 1.3, .85); o.put(G.half, '#2c78bd', 0, -9, 0, 1, 1, 1); }
    // 옆벽: 굽은 길 안쪽에서 통째로 보이는 면(걸레받이·벽 간판·벽보·창·배관)
    for (const e of [-1, 1]) { const X = e * (w / 2 + .02), ry = e * Math.PI / 2; o.box('#6f6258', X, .5, -2.35, .08, 1, 4.6); o.box('#efe5d0', X, H - .5, -2.35, .06, .16, 4.7);
      os.sign(atlas.uv['s' + (si + 5 + e) % atlas.signs], X + e * .06, 3.3, -2.4, 3.9, .98, ry); for (let i = 0; i < 3; i++) if (rnd() < .8) os.sign(atlas.uv['c' + Math.floor(rnd() * atlas.cards)], X + e * .03, 1.75 + (i % 2) * .22, -1.1 - i * 1.25, 1, .56, ry);
      if (two) for (const z of [-1.4, -3.3]) { o.box('#f3efe4', X, H - 1.35, z, .1, 1.15, 1.2); o.box('#6f94a6', X + e * .03, H - 1.35, z, .1, .98, 1.02); } o.cyl('#a9a295', X + e * .06, H / 2, -4.35, .07, H); }
    // 간판
    o.box('#4b3a30', 0, 3.86, .2, w * .95, 1.14, .3); os.sign(atlas.uv['s' + si], 0, 3.86, .36, w * .92, 1.05);
    // 차양(줄무늬)
    const nS = Math.round(w / .72), sw = w * .98 / nS; for (let i = 0; i < nS; i++) { const x = -w * .49 + sw * (i + .5), c = aw[i % 2]; o.box(c, x, 2.98, 1.02, sw, .07, 2.02, 0, .27); o.box(c, x, 2.56, 1.99, sw, .3, .06); }
    for (const e of [-1, 1]) o.cyl('#d5d2c8', e * w * .46, 1.35, 1.95, .04, 2.5);
    // 좌판
    o.box(pick(['#7a4f30', '#8a5b38', '#5f6b72']), 0, .42, 1.55, w * .88, .84, 1.02); o.box(aw[0], 0, .8, 2.08, w * .88, .3, .04); goods(o, kind, w * .9);
    if (rnd() < .8) os.sign(atlas.uv['c' + Math.floor(rnd() * atlas.cards)], R(-w * .28, w * .28), 1.52, 2.0, .95, .48, 0, -.1);
    for (let i = 0; i < 3; i++) glow.add(G.ico1, '#ffe9b0', M().multiplyMatrices(f.m, compose((i - 1) * w * .3, 2.42, 1.5, 0, .1, .13, .1)));
    if (rnd() < .72) { const px = R(-w * .3, w * .3), p = new THREE.Vector3(px, 0, .72).applyMatrix4(f.m); W.people.push({ x: p.x, z: p.z, h: Math.atan2(f.m.elements[8], f.m.elements[10]), y: .3, c: pick(['#e5533d', '#3f78c4', '#f0b429', '#4fa36a', '#b45fb0', '#ef7fa0', '#f5efe0']), ap: pick(['#f7f2e4', '#d8433a', '#2d5b8a', '#3b7a4b']), hair: pick(['#2c211d', '#4a3a32', '#8a8580', '#1f1a1a']), ph: rnd() * 6, perm: rnd() < .5 }); }
    if (kind === 'snack' && rnd() < .6) { const p = new THREE.Vector3(R(-1.5, 1.5), 1.3, 1.55).applyMatrix4(f.m); W.steam.push({ x: p.x, y: p.y, z: p.z }); }
    // 가게 앞 작은 것
    if (rnd() < .5) { const e = rnd() < .5 ? -1 : 1; o.box(pick(['#c8843f', '#2e74bd', '#d94a35', '#3b8f58']), e * w * .4, .28, 2.35, .8, .5, .55, .2); if (rnd() < .5) o.box('#c8843f', e * w * .4, .72, 2.35, .7, .4, .5, -.15); }
  };
  const lowProps = (s, sd, d = 1.1) => { // 안쪽 코너: 낮은 것만(앞이 보이게)
    const off = HW + d; const f = frame(s, sd, off), o = on(Z[zone(s)], f.m), t = Math.floor(rnd() * 4);
    const os = on(ZS[zone(s)], f.m); if (d > 2 && rnd() < .6) { const c = pick(AWN); o.cyl('#efe9dc', 0, 1.25, 0, .06, 2.5); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; o.box(c[i % 2], Math.sin(a) * .78, 2.38, Math.cos(a) * .78, .78, .06, 1.42, a, .34); } o.cyl('#8a5b38', 0, .62, 0, .8, .1); for (const [x, z, q] of [[1.15, .3, '#d9473a'], [-1.1, .5, '#2e74bd'], [.1, 1.2, '#3b8f58']]) o.cyl(q, x, .24, z, .24, .48); o.put(G.pot, '#4a3a32', .15, .74, 0, .24, .16, .24); return; }
    if (t === 0) { for (let i = 0; i < 3; i++) { const x = R(-.3, .3), y = .3 + i * .46, c = pick(['#cf8f4a', '#b97a3b', '#dca35d']); o.box(c, x, y, 0, .95, .42, .7); for (const e of [-.13, .13]) o.box('#7a4a22', x, y + e, 0, .98, .035, .73); os.sign(atlas.uv['c' + Math.floor(rnd() * atlas.cards)], x, y, .37, .5, .24); } for (let i = 0; i < 5; i++) o.put(G.ico1, pick(['#e5533d', '#f3a52c', '#7fbf4a']), (i - 2) * .17, 1.5, (i % 2) * .2 - .1, .13, .13, .13); }
    else if (t === 1) { o.put(G.pot, '#c63b2f', 0, .3, 0, .75, .55, .75); for (let i = 0; i < 6; i++) o.put(G.ico1, i % 2 ? '#7fbf4a' : '#eef3d8', Math.cos(i) * .36, .62 + (i % 2) * .16, Math.sin(i) * .36, .25, .22, .25); }
    else if (t === 2) { for (const x of [-.45, .45]) { o.put(G.cone, '#ff6a1c', x, .45, 0, .26, .85, .26); o.cyl('#fff', x, .42, 0, .19, .14); o.box('#e0560f', x, .04, 0, .62, .08, .62); } }
    else { for (let i = 0; i < 4; i++) { const y = .16 + i * .28; o.box(i % 2 ? '#efe6cf' : '#dccaa2', (i % 2) * .15, y, 0, 1.15, .25, .72, (i % 2) * .1); o.box('#c5402f', (i % 2) * .15, y, 0, .3, .255, .73, (i % 2) * .1); } }
  };
  for (const sd of [1, -1]) { let s = 2; const end = T.L - 1; while (s < end) {
    const i = T.at(s), k = T.k[i] * sd, off = HW + 2.9; // k > 0 = 이쪽이 안쪽
    const wide = 6.2, adv = w => w / Math.max(.35, 1 - k * off) + .25;
    const okShop = w => { const f = frame(s + adv(w) / 2, sd, off); for (const [x, z] of [[-w / 2, 2.05], [w / 2, 2.05], [0, 2.05], [-w / 2, -4.7], [w / 2, -4.7], [0, -4.7]]) { const p = new THREE.Vector3(x, 0, z).applyMatrix4(f.m); if (far(p.x, p.z) < HW + .55) return false; } return true; };
    if (k < .02 && okShop(wide)) { shop(s + adv(wide) / 2, sd, wide); s += adv(wide); }
    else if (k < .02 && okShop(3.4)) { shop(s + adv(3.4) / 2, sd, 3.4); s += adv(3.4); }
    else { const f = frame(s, sd, HW + 1.1); if (far(f.x, f.z) > HW + .8) lowProps(s, sd); const g = frame(s, sd, HW + 4.2); if (far(g.x, g.z) > HW + 3.6) lowProps(s, sd, 4.2); s += 3.1; }
  } }
  // 코너 바깥 화살표 판
  for (const c of T.corners) { const sd = -Math.sign(c.k), n = Math.abs(c.ang) > 1.2 ? 3 : 2, len = ((c.s1 - c.s0) + T.L) % T.L; for (let i = 0; i < n; i++) { const s = c.s0 + len * (i + .75) / (n + .5), f = frame(s, sd, HW + .62), o = on(deco, f.m), os = on(decoS, f.m); o.box('#4a4540', 0, .55, -.08, 3.3, .12, .1); for (const e of [-1.3, 1.3]) o.cyl('#6b6560', e, .55, -.08, .06, 1.1); o.box('#2b2623', 0, 1.22, -.02, 3.5, .98, .08); os.sign(c.k > 0 ? [atlas.uv.chev[2], atlas.uv.chev[1], atlas.uv.chev[0], atlas.uv.chev[3]] : atlas.uv.chev, 0, 1.22, .03, 3.4, .88); } }
  // 줄 깃발과 전구
  const flags = []; for (let s = 78; s < T.L - 40; s += 11.5) { const a = T.pt(s, HW + 2.2), b = T.pt(s, -HW - 2.2); if (far(a.x, a.z) < HW + 1 || far(b.x, b.z) < HW + 1) continue; const bulbs = (s / 11.5 | 0) % 2, n = bulbs ? 11 : 14, y0 = 7.7, FC = ['#ff4d4d', '#ffd23f', '#3fa7ff', '#4fd17a', '#ff8ac2', '#ffffff']; let px = a.x, py = y0, pz = a.z;
    for (let i = 1; i <= n; i++) { const u = i / n, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, y = y0 - Math.sin(u * Math.PI) * 1.05; const L = Math.hypot(x - px, y - py, z - pz); deco.add(G.cyl6, '#3c3530', compose((x + px) / 2, (y + py) / 2, (z + pz) / 2, Math.atan2(x - px, z - pz), .018, L, .018, Math.acos((y - py) / L))); if (i < n) { if (bulbs) glow.add(G.ico1, '#fff0b8', compose(x, y - .16, z, 0, .13, .16, .13)); else flags.push([x, y - .3, z, Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2, FC[i % 6]]); } px = x; py = y; pz = z; } }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.26, .3, 0, .26, .3, 0, 0, -.32, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), flags.length); flags.forEach((f, i) => { m.setMatrixAt(i, compose(f[0], f[1], f[2], f[3], 1.15, 1.15, 1)); m.setColorAt(i, C(f[4])); }); scene.add(m); }
  // 아케이드 지붕(출발 직선)
  { const s0 = -20, s1 = 62, rad = HW + 2.8, base = 5.3, rise = .62, n = Math.round((s1 - s0) / 8.2); const rib = new THREE.TorusGeometry(1, .013, 5, 22, Math.PI);
    for (let i = 0; i <= n; i++) { const p = T.pt(s0 + (s1 - s0) * i / n, 0); deco.add(rib, '#e9eef0', compose(p.x, base, p.z, p.h, rad, rad * rise, 10)); for (const e of [1, -1]) deco.add(G.cyl6, '#dfe5e8', compose(p.x + Math.cos(p.h) * e * rad, base / 2, p.z - Math.sin(p.h) * e * rad, 0, .13, base, .13)); }
    for (let a = 0; a <= 6; a++) { const t = Math.PI * a / 6, p0 = T.pt(s0, Math.cos(t) * rad), p1 = T.pt(s1, Math.cos(t) * rad), y = base + Math.sin(t) * rad * rise; deco.add(G.box, '#e3e9ec', compose((p0.x + p1.x) / 2, y, (p0.z + p1.z) / 2, Math.atan2(p1.x - p0.x, p1.z - p0.z), .1, .1, Math.hypot(p1.x - p0.x, p1.z - p0.z))); }
    const g = new THREE.CylinderGeometry(1, 1, 1, 22, 1, true, 0, Math.PI), mid = T.pt((s0 + s1) / 2, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#dff3ff', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); m.matrixAutoUpdate = false; m.matrix.makeBasis(new THREE.Vector3(0, rad * rise, 0), new THREE.Vector3(Math.sin(mid.h) * (s1 - s0), 0, Math.cos(mid.h) * (s1 - s0)), new THREE.Vector3(Math.cos(mid.h) * rad, 0, -Math.sin(mid.h) * rad)); m.matrix.setPosition(mid.x, base, mid.z); scene.add(m); }
  // 출발 문과 시장 간판
  const gate = (s, uv, y, h) => { const p = T.pt(s, 0), m = compose(p.x, 0, p.z, p.h), o = on(deco, m), os = on(decoS, m), w = HW * 2 + 1.6; for (const e of [1, -1]) { o.box('#8f2017', e * w / 2, y / 2 + .3, 0, .5, y + .9, .5); o.box('#ffd34a', e * w / 2, 1.1, 0, .54, .18, .54); } o.box('#7a1a12', 0, y, 0, w, h + .22, .34); os.sign(uv, 0, y, .19, w * .96, h); os.sign(uv, 0, y, -.19, w * .96, h, Math.PI); };
  gate(0, atlas.uv.go, 6.1, 1.35); gate(46, atlas.uv.gate, 6.5, 1.9);
  // 출발선 바둑무늬, 방지턱
  { const p = T.pt(0, 0), m = compose(p.x, 0, p.z, p.h), o = on(deco, m), n = 14, w = HW * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) o.box((i + j) % 2 ? '#fbfaf4' : '#22201e', -HW + w * (i + .5), .012, (j - 1) * w, w, .02, w); }
  { const p = T.pt(T.bump, 0), m = compose(p.x, 0, p.z, p.h), o = on(deco, m), n = 14, w = HW * 2 / n; for (let i = 0; i < n; i++) o.put(G.tube, i % 2 ? '#22201e' : '#ffca1a', -HW + w * (i + .5), -.24, 0, .52, w, .8, 0, 0, Math.PI / 2); for (const e of [1, -1]) { const f = frame(T.bump - 15, e, HW + .7), oo = on(deco, f.m); oo.cyl('#6b6560', 0, .8, 0, .06, 1.6); on(decoS, compose(f.x, 0, f.z, p.h + Math.PI)).sign(atlas.uv.slow, 0, 1.85, 0, 2.3, .62); } }
  // 먼 건물·구름
  { const cb = new Build(), cx = -66, cz = 14; for (let i = 0; i < 96; i++) { const a = i / 96 * 6.283 + R(-.02, .02), d = R(150, 250), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * .95, w = R(12, 24), h = R(9, 20) + (rnd() < .25 ? R(14, 34) : 0); const k = Math.max(1, Math.round(w / 15)), v = Math.max(1, Math.round(h / 15)); cb.add(G.box, pick(['#d9c8b4', '#c7b6a6', '#e2d2bd', '#b9b4b2', '#cdbba9', '#d8b79a']), compose(x, h / 2, z, -a, w * .7, h, w), [0, 0, k, v]); }
    const ct = cityTex(rnd); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; const m = new THREE.Mesh(cb.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, map: ct })); scene.add(m);
    const cl = new Build(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + R(-.2, .2), d = R(230, 330), y = R(66, 118), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; for (let j = 0; j < 5; j++) cl.add(G.sph, '#fffaf2', compose(x + (j - 2) * 12 * Math.sin(a), y + (2 - Math.abs(j - 2)) * 3, z - (j - 2) * 12 * Math.cos(a), 0, 12 - Math.abs(j - 2) * 2, 8 - Math.abs(j - 2) * 1.6, 12 - Math.abs(j - 2) * 2)); } const cm = new THREE.Mesh(cl.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); scene.add(cm); }
  // 메시로 만들기
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), smat = new THREE.MeshLambertMaterial({ map: atlas.tex }), gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const mesh = (B, m, cast) => { if (!B.v) return; const o = new THREE.Mesh(B.geo(), m); o.castShadow = cast; o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); return o; };
  Z.forEach(b => mesh(b, mat, true)); ZS.forEach(b => mesh(b, smat, false)); mesh(deco, mat, true); mesh(decoS, smat, false); mesh(glow, gmat, false);
  // 가게 사람들(지나가면 폴짝)
  { const body = new Build(), hd = new Build(); const b = on(body, I), h = on(hd, I); b.put(G.taper, '#ffffff', 0, .78, 0, .33, .85, .26); b.put(G.ball, '#ffffff', 0, 1.18, 0, .27, .2, .22); b.put(G.cyl6, '#ffffff', .34, 1.02, .1, .075, .55, .075, 0, -.7, -.35); b.put(G.cyl6, '#ffffff', -.34, 1.02, .1, .075, .55, .075, 0, -.7, .35);
    h.put(G.ball, '#f2c39b', 0, 1.55, 0, .27, .28, .27); h.put(G.ico, '#2a1f1b', -.095, 1.57, .25, .035, .05, .02); h.put(G.ico, '#2a1f1b', .095, 1.57, .25, .035, .05, .02); h.put(G.ico, '#ee8f7d', -.16, 1.48, .215, .05, .03, .02); h.put(G.ico, '#ee8f7d', .16, 1.48, .215, .05, .03, .02); h.put(G.ball, '#f2c39b', -.42, 1.12, .32, .08, .08, .08); h.put(G.ball, '#f2c39b', .42, 1.12, .32, .08, .08, .08);
    const hair = new Build(), hr = on(hair, I); hr.put(G.cap, '#ffffff', 0, 1.6, -.03, .3, .27, .3, 0, -.25); hr.put(G.ball, '#ffffff', 0, 1.62, -.12, .27, .24, .22); const ap = new Build(), ao = on(ap, I); ao.box('#ffffff', 0, .8, .24, .42, .62, .06); ao.box('#ffffff', 0, .95, 0, .56, .07, .5);
    const n = W.people.length, mk = (B, m) => { const o = new THREE.InstancedMesh(B.geo(), m || new THREE.MeshLambertMaterial({ vertexColors: true }), n); o.castShadow = false; scene.add(o); return o; };
    W.pm = [mk(body), mk(hd), mk(hair), mk(ap)]; W.people.forEach((p, i) => { const m = compose(p.x, p.y, p.z, p.h); W.pm.forEach(o => o.setMatrixAt(i, m)); W.pm[0].setColorAt(i, C(p.c)); W.pm[1].setColorAt(i, C('#ffffff')); W.pm[2].setColorAt(i, C(p.hair)); W.pm[3].setColorAt(i, C(p.ap)); }); W.pm.forEach(o => { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); }); }
  W.jump = (x, z, t, r = 17) => { let n = 0; const p2 = r * r; for (let i = 0; i < W.people.length; i++) { const p = W.people[i], dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz > p2) { if (p.up) { p.up = 0; const m = compose(p.x, p.y, p.z, p.h); W.pm.forEach(o => o.setMatrixAt(i, m)); n++; } continue; } p.up = 1; const m = compose(p.x, p.y + Math.abs(Math.sin(t * 7 + p.ph)) * .24, p.z, p.h + Math.sin(t * 5 + p.ph) * .16, 1, 1, 1, 0, Math.sin(t * 7 + p.ph) * .07); W.pm.forEach(o => o.setMatrixAt(i, m)); n++; } if (n) W.pm.forEach(o => { o.instanceMatrix.needsUpdate = true; }); };
  // 빛
  const hemi = new THREE.HemisphereLight('#dcebff', '#b98f66', 1.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe2b4', 2.9); sun.position.copy(W.sun).multiplyScalar(80); sun.castShadow = q.shadow; const sc = sun.shadow.camera, r = q.phone ? 26 : 36; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 10; sc.far = 170; sun.shadow.mapSize.set(q.phone ? 1024 : 2048, q.phone ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun, sun.target); W.light = sun;
  W.follow = (x, z) => { const st = 2 * r / (q.phone ? 1024 : 2048) * 8, X = Math.round(x / st) * st, Zz = Math.round(z / st) * st; sun.target.position.set(X, 0, Zz); sun.position.set(X, 0, Zz).addScaledVector(W.sun, 80); };
  scene.fog = new THREE.Fog('#f3d7ae', 75, 300);
  return W;
}
