/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 무대: 책상 위 손바닥 디오라마. 둥근 나무 받침 위 이끼 들판, 돌로 쌓은 3층 탑, 널빤지 비탈길, 돌아가는 고리, 꿀단지.
// 돌·나무·흙·천 질감은 Poly Haven(CC0) 사진을 디오라마 색으로 눌러 쓴다. 금속 없음. 출처는 CREDITS.txt.
// 안 움직이는 것은 재질별로 한 그물로 합친다(그리기 횟수 줄이기).
import * as THREE from 'three';
import { GLTFLoader } from '/duel-app/vendor/jsm/loaders/GLTFLoader.js';
import { LOW } from './env.js';
import { TIERS, SLOTS, STEP, WALK_W, START_A, PAD_R, BAND_W, POT_R, walkR, baseY, slotR, slotA, pathAt } from './geo.js';
import { Bag, mat4, ball, rod, tube, block, slab, plate, star, leaf, lin, rng, noise, mesh as sculptMesh, field, E, C, P } from './sculpt.js';
import { felt, lit, honeyCoat } from './mats.js';
import { buildSkin } from './skins.js';

const TL = new THREE.TextureLoader(), RES = LOW ? '_s' : '', PI2 = Math.PI * 2;
let ANISO = 4;
function tex(name, kind, rx, ry, srgb) {
  const u = `tex/${name}_${kind}${RES}.jpg`, t = TL.load(u, undefined, undefined, () => setTimeout(() => TL.load(u + '?again', a => { t.image = a.image; t.needsUpdate = true; }), 1200));   // 한 장을 못 받으면 한 번 더
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// 사진 재질 하나(색·법선). 거칠기는 한 값: 번들거림 없음.
export function pbr(name, rx = 1, ry = 1, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex(name, 'd', rx, ry, true), normalMap: tex(name, 'n', rx, ry), roughness: o.rough || 0.92, metalness: 0, color: o.color || 0xffffff, vertexColors: !!o.vc, envMapIntensity: o.env ?? 0.8 });
  const n = o.ns ?? 0.5; m.normalScale.set(n, n); if (o.side) m.side = o.side; return m;
}
const GL = new GLTFLoader(), modelCache = {};
export function model(name) {
  if (!modelCache[name]) modelCache[name] = new Promise(res => GL.load(`models/${name}/${name}.gltf`, g => { g.scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); res(g.scene); }, undefined, () => res(null)));
  return modelCache[name].then(s => s && s.clone(true));
}

const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 면마다 가장 바라보는 쪽에서 비춘 무늬 자리
function boxuv(g, tile) {
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; u[i * 2] = a / tile; u[i * 2 + 1] = b / tile; }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}
// 평평한 고리(무늬는 위에서 비춤). h(x,z,r) = 높이
function disc(r0, r1, y, seg, rows, tile, h) {
  const g = new THREE.RingGeometry(r0, r1, seg, rows).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, y + (h ? h(x, z, Math.hypot(x, z)) : 0)); u.setXY(i, x / tile, z / tile); }
  g.computeVertexNormals(); return g;
}
// 단면을 길 따라 밀기. prof: 닫힌 [반지름, 높이] 점들
function sweep(prof, at, N, tile = 2) {
  const p = [], u = [], ix = []; for (let q = 0; q < prof.length; q++) { const A = prof[q], B = prof[(q + 1) % prof.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); let d = 0, last = null; const base = p.length / 3; for (let i = 0; i <= N; i++) { const [a, r, y] = at(i / N), c = Math.cos(a), s = Math.sin(a); for (const [k, V] of [[0, A], [1, B]]) { p.push(c * (r + V[0]), y + V[1], s * (r + V[0])); u.push(k * L / tile + q * 0.37, d / tile); } if (last !== null) d += Math.abs(a - last) * r; last = a; if (i < N) { const b = base + i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

export async function buildWorld(scene, renderer) {
  ANISO = Math.min(LOW ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
  const W = { rims: [], pads: [], root: new THREE.Group(), pot: null, honey: null }; scene.add(W.root);
  const R = rng(20261227), rr = (a, b) => a + R() * (b - a);
  const M = {
    stone: pbr('yellow_stone_wall', 1, 1, { ns: 0.6, vc: true }), cobble: pbr('cobblestone_floor_08', 1, 1, { ns: 0.5, vc: true }),
    wood: pbr('oak_veneer_01', 1, 1, { ns: 0.5, vc: true, rough: 0.85 }), flock: pbr('curly_teddy_natural', 1, 1, { ns: 0.6, vc: true, rough: 1, env: 0.6 }),
    soil: pbr('farm_soil', 1, 1, { ns: 0.6, vc: true, rough: 1 }), felt: felt({ scale: 0.55 }), clay: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  };
  const S = {}; for (const k of ['stone', 'cobble', 'wood', 'flock', 'felt', 'clay', 'soil']) S[k] = new Bag();
  const WALL = new Bag(), POST = new Bag(), posts = [], base = [];   // 꾸미기로 갈아입는 것(층 옆벽·바닥·난간 기둥·테두리 타일·단지)은 따로 모아 둔다
  const uvr = () => [1, R() * 7, R() * 7], stone = (w, h, d, rad, jit, seed) => LOW ? slab(w, h, d, rad * 0.9).translate(0, -h / 2, 0) : block(w, h, d, rad, 2, jit, seed);

  // ── 탑: 층마다 벽 + 갓돌 + 버팀돌
  const WT = 2.7;
  for (let k = 0; k < 3; k++) {
    const { r, y } = TIERS[k], y0 = baseY(k) - 0.03, h = y - y0, circ = PI2 * r, tone = [0.8, 0.86, 0.78];
    { const g = new THREE.CylinderGeometry(r, r + 0.03, h, LOW ? 64 : 120, 6, true), p = g.attributes.position, u = g.attributes.uv, rep = Math.round(circ / WT);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), yy = p.getY(i) + h / 2, a = Math.atan2(z, x), q = 1 + (noise(Math.cos(a) * r * 1.1 + 9, yy * 1.6 + k * 5, Math.sin(a) * r * 1.1) * 0.05) / r; p.setXYZ(i, x * q, yy + y0, z * q); u.setXY(i, u.getX(i) * rep, yy / WT + k * 0.31); }
      g.computeVertexNormals(); WALL.add(g, { col: [tone[k], tone[k], tone[k]], shade: (x, yy) => lerp(0.42, 1, sm(0, 0.75, yy - y0)) * lerp(1, 0.62, sm(h - 0.75, h - 0.3, yy - y0)) }); }
    const nc = Math.round(circ / 0.78); // 갓돌: 돌 하나하나
    for (let i = 0; i < nc; i++) { const a = (i + rr(-0.06, 0.06)) / nc * PI2, w = circ / nc * rr(0.9, 0.99), t = rr(0.86, 1.14), rad = r - 0.03 + rr(-0.025, 0.02); WALL.add(stone(0.38, 0.27, w, 0.075, 0.035, i + k * 99), { m: mat4(Math.cos(a) * rad, y - 0.19 + rr(-0.012, 0.012), Math.sin(a) * rad, 0, -a, 0), col: [t * 1.05, t * 1.0, t * 0.94], uv: [0.3, R(), R()] }); }
    for (let i = 0; i < 12; i++) { // 30도마다 버팀돌 기둥
      const a = (i + 0.5) / 12 * PI2 + START_A, n = 5, bh = (h - 0.3) / n; for (let q = 0; q < n; q++) { const w = (q % 2 ? 0.38 : 0.58) * (k === 2 ? 0.8 : 1) * rr(0.92, 1.08), t = rr(0.8, 1.05) * lerp(0.55, 1, q / 2 > 1 ? 1 : q / 2); WALL.add(stone(0.3, bh * 0.97, w, 0.055, 0.03, i * 7 + q), { m: mat4(Math.cos(a) * r, y0 + bh * (q + 0.5), Math.sin(a) * r, 0, -a, 0), col: [t * 1.04, t, t * 0.95], uv: [0.3, R(), R()] }); }
    }
    // 고정된 안쪽 바닥
    const inner = k < 2 ? TIERS[k + 1].r - 0.1 : 0.02, outer = r - BAND_W + 0.2;
    S.cobble.add(disc(inner, outer, y + 0.015, LOW ? 48 : 96, 3, 1.8), { shade: (x, _, z) => { const d = Math.hypot(x, z); return k < 2 ? lerp(0.36, 0.85, sm(inner, outer, d)) : lerp(0.45, 1, sm(0.8, 1.5, d)); }, col: [1.02, 0.98, 0.92] });
  }

  // ── 비탈길: 널빤지 하나하나 + 테두리 보 + 기둥 + 밧줄
  const inP = [0, 1, 2, 3, 4, 5, 6, 7].map(s => { const p = pathAt(s); return [p.x, p.z]; }), nearIn = (x, z) => Math.min(...inP.map(p => Math.hypot(p[0] - x, p[1] - z)));
  const TONE = [0xa8763f, 0xb58350, 0x9b6a38, 0xbf9060, 0xa57344].map(lin);
  const lampAt = [];   // 종이등을 걸 기둥(비탈길 아래에서 위로 차례대로)
  for (let k = 0; k < 3; k++) {
    const r = TIERS[k].r, y0 = baseY(k), y1 = TIERS[k].y, rc = walkR(k), arc = PI2 * rc, ri = r + 0.17, ro = rc + WALK_W / 2 + 0.02, yA = t => y0 + (y1 - y0) * t;
    const nb = Math.round(arc / (LOW ? 0.5 : 0.42));
    for (let i = 0; i < nb; i++) { const t = (i + 0.5) / nb, a = START_A + t * PI2, w = ro - ri + rr(-0.04, 0.0), c = TONE[R() * 5 | 0], v = rr(0.88, 1.12), rad = (ri + ro) / 2 + rr(-0.01, 0.02);
      S.wood.add(slab(w, 0.1, arc / nb * 0.93, 0.02), { m: mat4(Math.cos(a) * rad, yA(t) - 0.1 + rr(-0.012, 0.008) + (k === 0 ? 0.02 : 0), Math.sin(a) * rad, rr(-0.012, 0.012), -a + rr(-0.012, 0.012), 0), col: c.map(q => q * v), uv: [0.33, R() * 5, R() * 5], shade: (x, _, z) => lerp(0.5, 1, sm(-0.25, 0.5, Math.hypot(x, z) - ri)) }); }
    const at = t => [START_A + t * PI2, ro, yA(t)], N = LOW ? 80 : 170;
    S.wood.add(sweep([[0.03, 0.1], [0.03, -0.24], [-0.09, -0.24], [-0.09, 0.1]], at, N), { col: 0x6f4726 }); S.wood.add(sweep([[-0.09, 0.1], [0.05, 0.1], [0.05, 0.14], [-0.09, 0.14]].reverse(), at, N), { col: 0x9a6a3c });
    const nP = Math.round(arc / 2.0), pts = []; let prev = null;
    for (let i = 0; i <= nP; i++) {
      const t = i / nP, a = START_A + t * PI2 * 0.997, y = yA(t), x = Math.cos(a) * (ro - 0.02), z = Math.sin(a) * (ro - 0.02), bot = k === 0 ? -0.05 : TIERS[k - 1].y, blocked = k === 0 && t > 0.5 && nearIn(x, z) < 1.05;
      POST.add(rod([x, blocked ? y - 0.3 : bot, z], [x + rr(-0.02, 0.02), y + 0.52, z + rr(-0.02, 0.02)], 0.075, 0.062, LOW ? 6 : 8), { col: [0x7d5230, 0x865a36][i % 2], uv: [0.4, R(), R()], shade: (_, yy) => lerp(0.5, 1, sm(bot, bot + 0.7, yy)) });
      posts.push([x, blocked ? y - 0.3 : bot, y, z, a, bot]);
      POST.add(ball(LOW ? 6 : 8), { m: mat4(x, y + 0.53, z, 0, 0, 0, 0.085, 0.06, 0.085), col: 0xe9dcbe });
      if (!LOW && prev && y - bot > 1.0 && !blocked && !prev[3]) S.wood.add(rod([prev[0], prev[1] - 0.95, prev[2]], [x, y - 0.22, z], 0.035, 0.035, 5), { col: 0x74492a });
      if (i % 3 === 1 && i < nP - 1 && !blocked) lampAt.push([x, y, z, a, k, rc]);
      pts.push([x, y + 0.42, z]); prev = [x, y, z, blocked];
    }
    const rp = pts.flatMap((p, i) => i ? [[(p[0] + pts[i - 1][0]) / 2 * 1.004, (p[1] + pts[i - 1][1]) / 2 - 0.1, (p[2] + pts[i - 1][2]) / 2 * 1.004], p] : [p]);
    S.felt.add(tube(rp, 0.036, nP * (LOW ? 4 : 7), LOW ? 4 : 6), { col: 0xe0c695 });
  }

  // ── 받침판: 이끼 들판(모형용 천 잔디) + 흙 단면 + 깎은 나무 테
  const G0 = 15.4, road = (x, z) => { let d = 9; for (let i = 1; i < inP.length; i++) { const [ax, az] = inP[i - 1], [bx, bz] = inP[i], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return d; };
  const hill = (x, z) => { const r = Math.hypot(x, z), m = sm(11.2, 13, r) * sm(1.0, 2.0, road(x, z)); return m * (0.16 + noise(x * 0.45, 3, z * 0.45) * 0.2 + noise(x * 1.7, 9, z * 1.7) * 0.05) - 0.02; };
  const GR = [lin(0x7fa646), lin(0x9dbb5c), lin(0x6d9440)], gcol = (x, z) => { const n = noise(x * 0.5, 0, z * 0.5) * 0.5 + 0.5, m = noise(x * 1.9, 4, z * 1.9) * 0.5 + 0.5; return [0, 1, 2].map(i => lerp(lerp(GR[2][i], GR[0][i], n), GR[1][i], m * 0.6) * 1.35); };
  { const g = disc(7, G0, 0, LOW ? 60 : 110, LOW ? 9 : 16, 2.6, (x, z, r) => r > G0 - 0.1 ? -0.06 : hill(x, z)), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const q = gcol(p.getX(i), p.getZ(i)), s = lerp(0.45, 1, sm(10.4, 12.2, Math.hypot(p.getX(i), p.getZ(i)))); c.push(q[0] * s, q[1] * s, q[2] * s); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); S.flock.add(g); }
  S.soil.add(new THREE.LatheGeometry([[G0 - 0.02, -0.8], [G0 + 0.12, -0.7], [G0 + 0.03, -0.35], [G0 + 0.1, -0.12], [G0 - 0.04, 0.0], [G0 - 0.3, 0.02]].map(p => new THREE.Vector2(...p)), LOW ? 64 : 110), { uv: [1, 0, 0], col: 0xcaa688 });
  { const pr = [[G0 - 0.1, -1.95], [G0 + 1.05, -1.95], [G0 + 1.2, -1.85], [G0 + 1.18, -1.6], [G0 + 0.98, -1.5], [G0 + 1.0, -1.38], [G0 + 0.95, -0.95], [G0 + 0.72, -0.62], [G0 + 0.5, -0.5], [G0 + 0.3, -0.52], [G0 + 0.1, -0.7]], g = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(...p)), LOW ? 72 : 128), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 1.2, u.getX(i) * 14); S.wood.add(g, { col: 0x6b4327 }); }

  // 흙길(가장자리는 풀로 스며듦): 탑 둘레 고리 + 젤리가 오는 길
  const dirt = new THREE.BufferGeometry(); { const p = [], c = [], u = [], ix = [], strip = (n, f, rows) => { const b = p.length / 3; for (let i = 0; i <= n; i++) rows.forEach(([d, al], j) => { const [x, z, y] = f(i / n, d + (al < 0.5 ? noise(i * 0.7, j, 2) * 0.22 : 0)); p.push(x, y, z); c.push(1, 0.93, 0.84, al); u.push(x / 3, z / 3); if (i < n && j < rows.length - 1) { const a = b + i * rows.length + j; ix.push(a, a + rows.length, a + 1, a + 1, a + rows.length, a + rows.length + 1); } }); };
    strip(LOW ? 60 : 120, (t, d) => { const a = -t * PI2; return [Math.cos(a) * d, Math.sin(a) * d, 0.012]; }, [[9.3, 0.95], [10.9, 0.95], [11.6, 0.8], [12.3, 0]].reverse());
    strip(18, (t, d) => { const s = lerp(-0.8, 6.4, t), q = pathAt(Math.max(0, s)), dx = -Math.sin(START_A), dz = Math.cos(START_A), e = Math.min(0, s); return [q.x + dx * e + dz * d, q.z + dz * e - dx * d, 0.03]; }, [[-1.35, 0], [-0.8, 0.9], [0, 1], [0.8, 0.9], [1.35, 0]].reverse());
    dirt.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); dirt.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); dirt.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); dirt.setIndex(ix); dirt.computeVertexNormals(); }
  const dm = M.soil.clone(); dm.transparent = true; dm.polygonOffset = true; dm.polygonOffsetFactor = -2; dm.depthWrite = false; dm.color.set(0xffe2c4).multiplyScalar(1.5); const dirtM = new THREE.Mesh(dirt, dm); dirtM.receiveShadow = true; dirtM.renderOrder = 0; W.root.add(dirtM);

  // ── 젤리 굴: 이끼 언덕에 난 나무틀 구멍
  { const g0 = pathAt(0), ry = Math.PI / 2 - g0.dir + 0.5, m = mat4(g0.x, 0, g0.z, 0, ry); W.gate = { x: g0.x, y: 0, z: g0.z };
    const mound = [E(0, 0.1, -1.25, 1.95, 2.2, 1.45, 0x7fa646), E(-1.3, 0, -1.2, 1.1, 1.1, 1.1, 0x9dbb5c, 0.5), E(1.35, 0, -1.4, 1.0, 1.35, 1.0, 0x6d9440, 0.5)], f0 = field(mound, { lump: 0.1, freq: 2 }), f = (x, y, z) => { const q = Math.hypot(x, Math.max(0, y - 0.35) * 0.95) - 1.12; return Math.max(f0(x, y, z), -Math.max(q, -z - 1.9), -0.05 - y); };
    const g = sculptMesh(mound, { f, cell: LOW ? 0.24 : 0.15, ao: 0, paints: [P(0, 0.4, -1.0, 1.62, 1.75, 1.6, 0x140b06, 0.3)] }); S.flock.add(boxuv(g, 2.6), { m, col: [1.35, 1.35, 1.35] });
    const nA = 9; for (let i = 0; i < nA; i++) { const a = lerp(-0.12, Math.PI + 0.12, i / (nA - 1)), x = Math.cos(a) * 1.24, y = Math.max(0.12, 0.38 + Math.sin(a) * 1.24); S.wood.add(LOW ? slab(0.27, 0.5, 0.4, 0.05).translate(0, -0.25, 0) : block(0.27, 0.5, 0.42, 0.06, 2, 0.03, i), { m: m.clone().multiply(mat4(x, y, 0.1, 0, 0, a)), col: i % 2 ? 0x9a6a3c : 0x855630, uv: [0.35, R(), R()] }); }
    // 화살 팻말
    const sg = m.clone().multiply(mat4(-2.1, 0, 0.9)); S.wood.add(rod([0, 0, 0], [0.04, 1.35, 0], 0.075, 0.065, 7), { m: sg, col: 0x7d5230, uv: [0.4, 0, 0] }); S.wood.add(plate([[-0.5, -0.17], [0.42, -0.2], [0.72, 0.02], [0.42, 0.22], [-0.5, 0.19]], 0.09, 0.0), { m: sg.clone().multiply(mat4(0, 1.12, 0.09, -0.1, -0.5, 0.05)), col: 0xd9b27a, uv: [1, 0.2, 0.1] });
  }
  // ── 나무·덤불·꽃·풀포기·울타리·조약돌(손으로 놓은 모형 소품)
  const free = (x, z) => Math.hypot(x, z) > 11.9 && Math.hypot(x, z) < 14.9 && road(x, z) > 1.5 && Math.hypot(x - W.gate.x - 0.9, z - W.gate.z + 0.4) > 2.6;
  const tree = (a, d, h, w, kind) => { const x = Math.cos(a) * d, z = Math.sin(a) * d, y = hill(x, z), q = rng(a * 1000 | 7), pr = [], cs = kind ? [0x4f7f3e, 0x5d8f45] : [0x7fa646, 0x93b556, 0x6d9440]; S.wood.add(rod([x, y - 0.1, z], [x, y + h * 0.55, z], 0.13, 0.08, 7), { col: 0x6b4528, uv: [0.4, R(), R()] });
    if (kind) for (let i = 0; i < 4; i++) pr.push(E(0, h * (0.36 + i * 0.19), 0, w * (0.95 - i * 0.2), h * 0.17, w * (0.95 - i * 0.2), cs[i % 2], 0.08)); else for (let i = 0; i < 6; i++) pr.push(E((q() - 0.5) * w * 1.1, h * (0.62 + q() * 0.3), (q() - 0.5) * w * 1.1, w * (0.5 + q() * 0.2), w * (0.45 + q() * 0.18), w * (0.5 + q() * 0.2), cs[i % 3], 0.12));
    S.flock.add(boxuv(sculptMesh(pr, { f: field(pr, { lump: 0.09, freq: 3.4 }), cell: LOW ? 0.26 : 0.17, ao: 0.5 }), 1.3), { m: mat4(x, y, z), col: [1.3, 1.3, 1.3], shade: (_, yy) => lerp(0.6, 1.05, sm(y + h * 0.35, y + h, yy)) }); };
  for (const [a, d, h, w, k] of [[-1.05, 13.6, 3.0, 1.05, 0], [-1.42, 14.0, 3.6, 0.95, 1], [-1.85, 13.5, 2.6, 0.95, 0], [-2.35, 13.9, 3.3, 0.9, 1], [-0.62, 13.8, 2.7, 0.8, 1], [3.35, 13.7, 2.2, 0.9, 0], [2.55, 13.9, 1.9, 0.62, 1]]) tree(a, d, h, w, k);
  for (let i = 0, n = 0; i < 200 && n < (LOW ? 9 : 16); i++) { const a = R() * PI2, d = rr(12.2, 14.7), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(x, z)) continue; n++; const s = rr(0.22, 0.42), pr = [E(0, s * 0.5, 0, s, s * 0.75, s, 0x6d9440), E(s * 0.7, s * 0.4, s * 0.2, s * 0.7, s * 0.55, s * 0.7, 0x86a94a, 0.06)]; S.flock.add(boxuv(sculptMesh(pr, { f: field(pr, { lump: 0.05, freq: 5 }), cell: LOW ? 0.16 : 0.11, ao: 0.4 }), 1.2), { m: mat4(x, hill(x, z) - 0.03, z, 0, R() * 6), col: [1.3, 1.3, 1.3] }); }
  const tuft = (x, z, s) => { const y = hill(x, z), c = lin([0x8fb14c, 0xa9c066, 0x789a3c, 0xbcb768][R() * 4 | 0]); for (let i = 0; i < 6; i++) { const a = R() * PI2, l = s * rr(0.6, 1.1), w = 0.028, lx = Math.cos(a), lz = Math.sin(a), b = S.felt.p.length / 3; S.felt.p.push(x + lx * 0.05 - lz * w, y - 0.02, z + lz * 0.05 + lx * w, x + lx * 0.05 + lz * w, y - 0.02, z + lz * 0.05 - lx * w, x + lx * l * 0.55, y + l, z + lz * l * 0.55); for (let q = 0; q < 3; q++) { S.felt.n.push(lx * 0.3, 0.95, lz * 0.3); const v = q < 2 ? 0.55 : 1.15; S.felt.c.push(c[0] * v, c[1] * v, c[2] * v); S.felt.u.push(0, 0); S.felt.x.push(0, 0); } S.felt.i.push(b, b + 1, b + 2, b, b + 2, b + 1); } };
  for (let i = 0, n = 0; i < 1500 && n < (LOW ? 130 : 340); i++) { const a = R() * PI2, d = rr(11.9, 15.1), x = Math.cos(a) * d, z = Math.sin(a) * d; if (road(x, z) < 1.15 || !(free(x, z) || road(x, z) > 1.15 && noise(x, 1, z) > 0.1)) continue; n++; tuft(x, z, rr(0.22, 0.42)); }
  const FC = [0xfff6e4, 0xf7dc78, 0xf4c6d0, 0xcfd8f4];
  for (let i = 0, n = 0; i < 400 && n < (LOW ? 9 : 15); i++) { const a = R() * PI2, d = rr(12.1, 14.8), x0 = Math.cos(a) * d, z0 = Math.sin(a) * d; if (!free(x0, z0)) continue; n++; const c = FC[n % 4]; for (let q = 0; q < 4; q++) { const x = x0 + rr(-0.4, 0.4), z = z0 + rr(-0.4, 0.4), y = hill(x, z), h = rr(0.22, 0.4), s = rr(0.11, 0.16); S.felt.add(rod([x, y, z], [x, y + h, z], 0.014, 0.014, 3), { col: 0x6d9440 }); S.felt.add(plate(star(s, 0.6), 0.02, 0.015), { m: mat4(x, y + h, z, -1.2, R() * 6, 0), col: c }); S.felt.add(ball(6), { m: mat4(x, y + h + 0.025, z, 0, 0, 0, s * 0.33), col: c === 0xf7dc78 ? 0xd98a2a : 0xf0b93a }); } }
  for (let i = 0; i < (LOW ? 34 : 70); i++) { const on = i % 3, a = R() * PI2, d = rr(11.1, 12.4), s = rr(0.07, 0.17); let x = Math.cos(a) * d, z = Math.sin(a) * d; if (on === 0) { const p = pathAt(R() * 4.5), q = (R() < 0.5 ? -1 : 1) * rr(0.85, 1.25); x = p.x + Math.cos(START_A) * q; z = p.z + Math.sin(START_A) * q; } else if (road(x, z) < 0.9) continue; S.stone.add(stone(s * 2, s * 1.2, s * 1.7, s * 0.55, s * 0.2, i), { m: mat4(x, s * 0.4, z, 0, R() * 6), col: [1.1, 1.08, 1.02].map(v => v * rr(0.75, 1.1)), uv: [0.3, R(), R()] }); }
  { const gx = Math.cos(START_A), gz = Math.sin(START_A), pt = (s, o) => { const p = pathAt(s); return [p.x + gx * o, p.z + gz * o]; }; let pv = null; for (let i = 0; i < 6; i++) { const [x, z] = pt(1.0 + i * 0.95, 1.5), h = 0.62 + rr(-0.04, 0.05); S.wood.add(slab(0.13, h + 0.1, 0.1, 0.03), { m: mat4(x, -0.05, z, rr(-0.05, 0.05), START_A, rr(-0.05, 0.05)), col: 0xe2d3b4, uv: [0.4, R(), R()] }); if (pv) for (const y of [0.24, 0.47]) S.wood.add(rod([pv[0], y + rr(-0.02, 0.02), pv[1]], [x, y + rr(-0.02, 0.02), z], 0.035, 0.035, 5), { col: 0xd4c19c, uv: [0.4, R(), R()] }); pv = [x, z]; } }
  // 돌 틈 이끼
  for (let k = 0; k < 3; k++) for (let i = 0; i < (LOW ? 7 : 13) - k * 2; i++) { const a = R() * PI2, r = TIERS[k].r, top = i % 2, d = top ? r + 0.13 : r + 0.1, y = top ? TIERS[k].y - 0.2 : baseY(k) + lerp(0.2, 1.0, R()); for (let q = 0; q < (LOW ? 4 : 7); q++) { const b = a + rr(-0.26, 0.26) / d, s = rr(0.05, 0.11); S.flock.add(ball(6), { m: mat4(Math.cos(b) * d, y + rr(-0.09, 0.09), Math.sin(b) * d, 0, -b, 0, 0.05, s * 0.8, s), col: gcol(a * 3 + q, k).map(v => v * 0.62), uv: [0.4, R(), R()] }); } }

  // ── 책상과 만들기 도구(크기 감각을 주는 진짜 책상 위 물건)
  const desk = new THREE.Mesh(new THREE.CircleGeometry(120, 48).rotateX(-Math.PI / 2), pbr('wood_table', 1, 1, { ns: 0.45, rough: 0.8, env: 0.5, color: 0xffffff })); { const p = desk.geometry.attributes.position, u = desk.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 30 + 0.13, p.getZ(i) / 30 + 0.4); } desk.position.y = -1.95; desk.receiveShadow = true; W.root.add(desk);
  { const Y = -1.95, spool = (x, z, c, s = 1) => { for (const y of [0.25, 3.4]) S.wood.add(new THREE.CylinderGeometry(1.7 * s, 1.7 * s, 0.5 * s, LOW ? 18 : 28), { m: mat4(x, Y + y * s, z), col: 0xb98a56, uv: [0.6, R(), R()] }); const n = 13; const pr = []; for (let i = 0; i <= n * 2; i++) pr.push(new THREE.Vector2((1.35 + (i % 2 ? 0.07 : 0)) * s, (0.45 + i / (n * 2) * 2.75) * s)); S.felt.add(new THREE.LatheGeometry(pr, LOW ? 16 : 28), { m: mat4(x, Y, z), col: c }); S.clay.add(new THREE.CylinderGeometry(0.45 * s, 0.45 * s, 0.03, 12), { m: mat4(x, Y + 3.67 * s, z), col: 0x2a170c }); };
    spool(-20.5, -9.5, 0xc8553a); spool(-23.6, -6.2, 0x4d7fa8); spool(17.2, -16.2, 0xdaa83a); spool(22.8, -7.5, 0x7d9a55, 0.8);
    const yarn = (x, z, r, c) => { const g = new THREE.SphereGeometry(r, LOW ? 20 : 34, LOW ? 14 : 24), cc = lin(c); S.felt.add(g, { m: mat4(x, Y + r * 0.96, z), col: cc.map(v => v * 0.5) }); for (let i = 0; i < (LOW ? 26 : 40); i++) S.felt.add(new THREE.TorusGeometry(r * rr(0.965, 1.01), 0.17, 5, LOW ? 20 : 34), { m: mat4(x, Y + r * 0.96, z, R() * 3.1, R() * 3.1, 0), col: cc.map(v => v * rr(0.85, 1.1)) }); };
    yarn(25.0, 5.5, 3.1, 0x5f8c88); yarn(-11.5, -21.5, 2.6, 0xe6d8bd);
    const pen = (x, z, a, c) => { const m = mat4(x, Y + 0.42, z, 0, a); S.clay.add(rod([0, 0, 0], [15, 0, 0], 0.42, 0.42, 6), { m, col: c }); S.clay.add(rod([15, 0, 0], [16.3, 0, 0], 0.42, 0.13, 6), { m, col: 0xe0bd8a }); S.clay.add(rod([16.3, 0, 0], [16.8, 0, 0], 0.13, 0.02, 6), { m, col: 0x2a2320 }); S.felt.add(rod([-1.0, 0, 0], [0, 0, 0], 0.4, 0.4, 8), { m, col: 0xd98d86 }); };
    pen(-26, 14.5, 0.55, 0x3f6f6a); pen(7, -20.5, 0.18, 0xc27a2c);
    const btn = (x, z, r, c) => { S.clay.add(new THREE.LatheGeometry([[0, 0.16], [r * 0.62, 0.16], [r * 0.75, 0.3], [r * 0.92, 0.3], [r, 0.16], [r * 0.95, 0]].reverse().map(p => new THREE.Vector2(...p)), LOW ? 16 : 26), { m: mat4(x, Y, z), col: c }); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) S.clay.add(new THREE.CylinderGeometry(r * 0.1, r * 0.1, 0.02, 8), { m: mat4(x + a * r * 0.2, Y + 0.175, z + b * r * 0.2), col: 0x24150d }); };
    btn(17.6, 10.6, 1.05, 0xe9dcc0); btn(20.2, 12.2, 0.8, 0x7f9f98); btn(-17.2, 12.4, 0.95, 0xc26a48); btn(-19.6, 9.6, 0.9, 0xe9dcc0); btn(13.2, 17.4, 0.75, 0xb98a56); btn(-3.6, -20.6, 0.9, 0xc26a48);
    const patch = (x, z, w, h, a, c) => { const g = new THREE.PlaneGeometry(w, h, 8, 8).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.06 + 0.12 * (noise(p.getX(i) * 0.5 + x, 0, p.getZ(i) * 0.5) + 0.4)); g.computeVertexNormals(); S.felt.add(g, { m: mat4(x, Y, z, 0, a), col: c }); };
    patch(-19.5, 3.5, 5.5, 6.5, 0.3, 0x86a08a); patch(-20.6, 4.6, 4, 4.6, -0.2, 0xd8b98c); patch(-14.5, 21.5, 6, 4, 0.4, 0xc98f6a); patch(16.5, -20.5, 6, 5, 0.5, 0x86a08a);
  }

  // ── 꿀단지: 흙으로 빚은 항아리, 꿀, 나무 꿀뜨개
  const pot = W.pot = new THREE.Group(); pot.position.y = TIERS[2].y; W.root.add(pot);
  { const B = new Bag(), seg = LOW ? 30 : 48, pr = [[0, 0.02], [0.72, 0.02], [0.84, 0.08], [1.08, 0.42], [1.15, 0.78], [1.05, 1.12], [0.9, 1.3], [0.88, 1.4], [0.97, 1.47], [1.0, 1.55], [0.95, 1.62], [0.85, 1.61], [0.8, 1.5], [0.8, 1.3], [0.92, 1.0], [0.92, 0.5], [0.6, 0.14], [0, 0.12]].map(p => new THREE.Vector2(...p)), g = new THREE.LatheGeometry(pr, seg), p = g.attributes.position, c = []; const t = lin(0xb0623a), gl = lin(0xcba774), ed = lin(0x8a4526);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = noise(x * 2.4, y * 3.2, z * 2.4), a = Math.atan2(z, x), line = 0.86 + 0.1 * Math.sin(a * 5) + 0.06 * Math.sin(a * 9 + 1), q = 1 + n * 0.022; p.setXYZ(i, x * q, y, z * q); const v = y > line ? gl : y > line - 0.07 ? ed : t, s = (0.92 + n * 0.1) * lerp(0.6, 1, sm(0, 0.35, y)); c.push(v[0] * s, v[1] * s, v[2] * s); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); B.add(g);
    for (const s of [-1, 1]) B.add(tube([[s * 0.95, 1.28, 0], [s * 1.22, 1.24, 0], [s * 1.26, 1.0, 0], [s * 1.1, 0.78, 0]], 0.09, 12, 7), { col: 0xb0623a });
    // 헝겊 이름표 대신 벌집 조각 셋
    for (const [x, y] of [[-0.17, 0.52], [0.17, 0.52], [0, 0.24]]) B.add(plate(star(0.175, 1, 3), 0.05, 0.02), { m: mat4(x, y + 0.02, Math.sqrt(Math.max(0, 1.13 ** 2 - x * x)) - (0.6 - y) * 0.36, 0.25 - (0.6 - y) * 0.9, x * 0.9), col: 0xf2ac28 });
    B.add(rod([0.25, 1.35, -0.1], [0.86, 2.75, -0.42], 0.05, 0.062, 8), { col: 0xb98a56 }); for (let i = 0; i < 4; i++) { const q = 0.02 + i * 0.075; B.add(ball(10), { m: mat4(lerp(0.25, 0.86, q), lerp(1.35, 2.75, q), lerp(-0.1, -0.42, q), 0.2, 0, -0.4, 0.2, 0.045, 0.2), col: 0xa8773f }); }
    const jar = new THREE.Mesh(B.build(false), lit(M.clay.clone())); jar.castShadow = jar.receiveShadow = true; pot.add(jar); base.push(jar);
    const hm = new THREE.MeshStandardMaterial({ color: 0xee8e0a, roughness: 0.42, emissive: 0xc85f00, emissiveIntensity: 0.38 });
    const hp = [[0, 1.45], [0.35, 1.44], [0.66, 1.4], [0.79, 1.33], [0.86, 1.1], [0.86, 0.5], [0.5, 0.05], [0, 0]].reverse().map(q => new THREE.Vector2(...q)), honey = W.honey = new THREE.Mesh(new THREE.LatheGeometry(hp, LOW ? 26 : 40), hm); honey.position.y = 0.12; pot.add(honey);
    const dg = honeyCoat([[0.72, 0.02], [0.84, 0.08], [1.08, 0.42], [1.15, 0.78], [1.05, 1.12]], LOW), drip = new THREE.Mesh(dg, hm); drip.castShadow = false; drip.receiveShadow = true; pot.add(drip);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,196,90,.85)'); gr.addColorStop(0.35, 'rgba(255,170,60,.32)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const glow = W.glow = new THREE.Sprite(lit(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.17, fog: false }))); glow.scale.set(5, 4.2, 1); glow.position.y = 1.5; pot.add(glow);
    if (!LOW) { const l = W.potLight = new THREE.PointLight(0xffa544, 5, 8, 1.7); l.position.set(0, 2.9, 1.1); pot.add(l); }
    W.honeyMat = lit(hm);
    // 꿀단지 리본(한 주에 사흘 두면 하나): 목에 두른 헝겊 띠와 앞 매듭. 색은 받은 순서대로
    const rib = W.ribbon = new THREE.Group(), rm = lit(new THREE.MeshStandardMaterial({ color: 0xc23a3a, roughness: 0.92 })); rib.visible = false; pot.add(rib);
    const put = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, rm); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; rib.add(o); return o; };
    put(new THREE.LatheGeometry([[0.93, 1.2], [1.0, 1.2], [0.985, 1.3], [0.93, 1.39], [0.88, 1.39]].map(q => new THREE.Vector2(...q)), LOW ? 28 : 44), 0, 0, 0);
    const loop = new THREE.TorusGeometry(0.2, 0.085, 10, 20); loop.scale(1.25, 0.85, 1.1);
    put(loop, -0.27, 1.32, 1.02, -0.25, -0.25, 0.25); put(loop, 0.27, 1.32, 1.02, -0.25, 0.25, -0.25); put(new THREE.SphereGeometry(0.13, 14, 10), 0, 1.31, 1.07);
    const tail = plate([[-0.09, 0], [0.09, 0], [0.14, -0.46], [0, -0.38], [-0.14, -0.46]], 0.05, 0.015); put(tail, -0.14, 1.26, 1.1, 0.1, 0, -0.3); put(tail, 0.14, 1.26, 1.1, 0.1, 0, 0.3);
    W.setRibbon = hex => { rib.visible = !!hex; if (hex) rm.color.setHex(hex); }; }

  // ── 돌아가는 고리: 자갈 바닥 + 회전목마처럼 번갈아 칠한 나무 테 + 칸막이 줄 + 방석
  W.cush = []; const cushG = cushion(), cushM = felt({ scale: 0.9, glow: true });
  const wm = new THREE.Matrix4(), EMPTY = new THREE.Color(0xa89878), cc = new THREE.Color();
  for (let k = 0; k < 3; k++) {
    const { r, y } = TIERS[k], rim = new THREE.Group(); rim.position.y = y; W.root.add(rim); W.rims.push(rim);
    const rin = r + 0.12 - BAND_W, cb = new Bag(), wd = new Bag(), tl = new Bag();
    cb.add(disc(rin, r, 0.08, LOW ? 60 : 108, 4, 1.7), { col: [1.18, 1.12, 1.02], shade: (x, _, z) => { const d = Math.hypot(x, z); return lerp(0.72, 1, sm(rin, rin + 0.3, d)) * lerp(1, 0.72, sm(r - 0.35, r - 0.1, d)); } });
    cb.add(new THREE.CylinderGeometry(rin, rin, 0.12, LOW ? 60 : 108, 1, true).scale(1, 1, 1).translate(0, 0.03, 0), { col: [0.4, 0.38, 0.35], uv: [20, 0, 0] });
    const nT = [48, 36, 18][k], L = PI2 * (r + 0.02) / nT; for (let i = 0; i < nT; i++) { const a = i / nT * PI2, c = lin(i % 2 ? 0xe9d8b4 : 0x3f8f94), v = rr(0.9, 1.08); tl.add(LOW ? slab(0.27, 0.19, L * 0.975, 0.035).translate(0, -0.095, 0) : block(0.27, 0.19, L * 0.975, 0.04, 2, 0.008, i), { m: mat4(Math.cos(a) * (r + 0.02), 0.04, Math.sin(a) * (r + 0.02), 0, -a), col: c.map(q => q * v), uv: [0.35, R() * 3, R() * 3] }); }
    for (let j = 0; j < SLOTS; j++) { const a = slotA(j, 0) + STEP / 2, m0 = r - BAND_W / 2 + 0.03; wd.add(slab(BAND_W - 0.36, 0.05, 0.11, 0.015), { m: mat4(Math.cos(a) * m0, 0.055, Math.sin(a) * m0, 0, -a), col: 0xe6d3ac, uv: [0.35, R(), R()] }); }
    { const n = LOW ? 40 : 72, g = new THREE.TorusGeometry(rin + 0.05, 0.05, LOW ? 5 : 7, n).rotateX(Math.PI / 2); wd.add(g, { m: mat4(0, 0.09, 0), col: 0xc9a56c, uv: [12, 0, 0] }); }
    const m1 = new THREE.Mesh(cb.build(), M.cobble), m2 = new THREE.Mesh(wd.build(), M.wood), m3 = new THREE.Mesh(tl.build(), M.wood); m1.receiveShadow = m2.receiveShadow = m2.castShadow = m3.receiveShadow = m3.castShadow = true; rim.add(m1, m2, m3); base.push(m1, m3);
    const im = new THREE.InstancedMesh(cushG.clone(), cushM, SLOTS), gl = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS), 1); im.geometry.setAttribute('aGlow', gl); W.pads[k] = [];
    for (let j = 0; j < SLOTS; j++) { const a = slotA(j, 0), o = new THREE.Object3D(); o.position.set(Math.cos(a) * slotR(k), 0.08, Math.sin(a) * slotR(k)); o.rotation.y = Math.PI / 2 - a; o.updateMatrix(); rim.add(o); W.pads[k].push(o); im.setMatrixAt(j, o.matrix); im.setColorAt(j, EMPTY); }
    im.receiveShadow = true; im.castShadow = !LOW; im.frustumCulled = false; rim.add(im); W.cush.push({ im, gl });
  }
  // 방석 색(합동 색)과 줄 완성 빛
  W.setSlot = (k, j, hex, glow = 0) => { const { im, gl } = W.cush[k]; cc.set(hex === null || hex === undefined ? EMPTY : hex); im.setColorAt(j, cc); im.instanceColor.needsUpdate = true; gl.setX(j, glow); gl.needsUpdate = true; };

  // ── 닿는 그늘(받침 밑, 탑 발치, 나무 밑)
  { const p = [], c = [], ix = [], ringS = (x, z, y, rows, n = 40) => { const b = p.length / 3; for (let i = 0; i <= n; i++) for (const [d, a] of rows) { const t = -i / n * PI2; p.push(x + Math.cos(t) * d, y, z + Math.sin(t) * d); c.push(0.09, 0.045, 0.02, a); } const m = rows.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = b + i * m + j; ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } };
    ringS(1.6, -0.6, -1.93, [[13, 0.85], [15.8, 0.85], [17.2, 0.5], [19, 0.2], [22.5, 0]], 64); ringS(0, 0, 0.035, [[9.3, 0.75], [10.1, 0.5], [11.2, 0.22], [12.2, 0]], 64);
    for (const [x, z, r] of [[-20.5, -9.5, 2], [-23.6, -6.2, 2], [19.8, -13.5, 2], [5.5, 20.6, 1.6], [23.5, -3, 2.4], [-11.5, -21.5, 2]]) ringS(x + 0.7, z - 0.3, -1.925, [[0, 0.8], [r, 0.65], [r * 1.5, 0.22], [r * 2.2, 0]], 20);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix.reverse()); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 1; W.root.add(m); }

  for (const [B, m0] of [[WALL, M.stone], [POST, M.wood]]) { const m = new THREE.Mesh(B.build(), m0); m.castShadow = m.receiveShadow = true; W.root.add(m); base.push(m); }
  for (const k in S) { const m = new THREE.Mesh(S[k].build(k !== 'felt' && k !== 'clay'), M[k]); m.receiveShadow = true; m.castShadow = k !== 'soil' && k !== 'cobble'; W.root.add(m); if (k === 'cobble') base.push(m); }

  // ── 주간 리그의 길 모양: 두더지 굴(이끼 덮인 나무 굴)과 꿀 웅덩이. 처음 쓰는 주에만 빚는다
  const roads = {}; let roadOn = null;
  W.setRoad = Md => {
    const key = Md && Md.zones.length ? Md.road : null; if (roadOn) roadOn.visible = false; roadOn = null; if (!key) return;
    if (!roads[key]) { roads[key] = Md.hide ? burrow(Md.zones) : puddles(Md.zones); W.root.add(roads[key]); }
    roadOn = roads[key]; roadOn.visible = true;
  };
  const yAt = (k, a) => baseY(k) + (TIERS[k].y - baseY(k)) * ((a - START_A) / PI2);
  function burrow(zones) {
    const F = new Bag(), D = new Bag(), Wd = new Bag(), g = new THREE.Group(), HW = WALK_W / 2 + 0.2, H = 1.62, nA = LOW ? 9 : 14;
    for (const [, , k, m, w] of zones) {
      const a0 = START_A + (m + 0.5) * STEP - w, a1 = a0 + 2 * w, rc = walkR(k), prof = [], N = LOW ? 16 : 30, pt = (t, q) => [Math.cos(t) * HW * q, Math.max(-0.12, Math.sin(t) * H * q)];
      for (let i = 0; i <= nA; i++) prof.push(pt(Math.PI * (1 - i / nA), 1)); for (let i = 0; i <= nA; i++) prof.push(pt(Math.PI * i / nA, 0.86));
      const s = sweep(prof, t => { const a = lerp(a0, a1, t); return [a, rc, yAt(k, a)]; }, N, 2), p = s.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = noise(x * 1.5, y * 1.5, z * 1.5) * 0.11, l = Math.hypot(x, z); p.setXYZ(i, x + x / l * q * 0.6, y + q, z + z / l * q * 0.6); } s.computeVertexNormals();
      F.add(s, { shade: (x, y, z, i) => { const b = yAt(k, Math.atan2(z, x) < START_A - PI2 / 2 ? Math.atan2(z, x) + PI2 : Math.atan2(z, x)); return lerp(0.55, 1.35, sm(0, 1.4, y - b)) * (0.88 + 0.2 * noise(x * 3, y * 3, z * 3)); }, col: 0x7fa646 });
      for (const [a, d] of [[a0, 1], [a1, -1]]) {   // 양쪽 어귀: 나무 틀과 안쪽 어둠
        const y = yAt(k, a), at = mat4(Math.cos(a) * rc, y, Math.sin(a) * rc, 0, -a, 0), nB = 9;
        for (let i = 0; i < nB; i++) { const t = lerp(0.02, Math.PI - 0.02, i / (nB - 1)); Wd.add(LOW ? slab(0.2, 0.5, 0.26, 0.04).translate(0, -0.25, 0) : block(0.2, 0.52, 0.28, 0.05, 2, 0.025, i + k * 9), { m: at.clone().multiply(mat4(Math.cos(t) * HW * 0.98, Math.sin(t) * H * 0.98, 0, 0, 0, Math.atan2(Math.sin(t) * H, Math.cos(t) * HW))), col: i % 2 ? 0x9a6a3c : 0x7d5230, uv: [0.35, R(), R()] }); }
        const sh = new THREE.CircleGeometry(1, 20, 0, Math.PI); D.add(sh, { m: at.clone().multiply(mat4(0, -0.02, d * 0.3, 0, d > 0 ? Math.PI : 0, 0, HW * 0.9, H * 0.9, 1)), col: 0x1c1009 });
      }
      for (let i = 0; i < (LOW ? 5 : 10); i++) { const a = lerp(a0 + 0.05, a1 - 0.05, R()), t = lerp(0.25, 0.75, R()) * Math.PI, r = rc + Math.cos(t) * HW, y = yAt(k, a) + Math.sin(t) * H; F.add(ball(6), { m: mat4(Math.cos(a) * r, y, Math.sin(a) * r, 0, 0, 0, rr(0.1, 0.2), rr(0.08, 0.14), rr(0.1, 0.2)), col: i % 3 ? 0x9dbb5c : 0xf3e3a8 }); }
    }
    const d = new THREE.Mesh(D.build(false), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    for (const q of [new THREE.Mesh(F.build(), M.flock), new THREE.Mesh(Wd.build(), M.wood)]) { q.castShadow = q.receiveShadow = true; g.add(q); } g.add(d); return g;
  }
  function puddles(zones) {
    const p = [], c = [], ix = [], g = new THREE.Group(), blob = (k, a, r, wa, wr, seed) => {   // 가장자리가 도톰하고 들쭉날쭉한 웅덩이 하나
      const b = p.length / 3, n = LOW ? 40 : 72, m = 5; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const t = i / n * PI2, sq = x => Math.sign(x) * Math.pow(Math.abs(x), wr > 0.4 ? 0.62 : 1), e = 1 + noise(Math.cos(t) * 2.6 + seed, Math.sin(t) * 2.6, seed) * 0.2, q = j / m * e, aa = a + sq(Math.cos(t)) * wa * q, rad = Math.max(TIERS[k].r + 0.13, Math.min(walkR(k) + WALK_W / 2 - 0.02, r + sq(Math.sin(t)) * wr * q)), h = 0.1 * Math.sqrt(Math.max(0, 1 - (j / m) ** 4)) + 0.015; p.push(Math.cos(aa) * rad, yAt(k, aa) + h, Math.sin(aa) * rad); const v = lerp(1.1, 0.5, (j / m) ** 4); c.push(v, v * lerp(1, 0.86, (j / m) ** 4), v); if (j < m) { const A = b + j * n + i, B = b + j * n + (i + 1) % n; ix.push(A, A + n, B, B, A + n, B + n); } } };
    for (const [, , k, m, w] of zones) { const a = START_A + (m + 0.5) * STEP, r = walkR(k); blob(k, a, r, w * 0.93, WALK_W * 0.46, k * 3 + 1); blob(k, a - w * 1.12, r + 0.25, 0.22 / r, 0.2, k + 7); blob(k, a + w * 1.1, r - 0.2, 0.28 / r, 0.24, k + 12); blob(k, a + w * 1.24, r + 0.2, 0.12 / r, 0.12, k + 15); }
    const G0 = new THREE.BufferGeometry(); G0.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G0.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G0.setIndex(ix); G0.computeVertexNormals();
    const q = new THREE.Mesh(G0, new THREE.MeshStandardMaterial({ color: 0xe89010, vertexColors: true, roughness: 0.1, emissive: 0xb85a00, emissiveIntensity: 0.12, side: THREE.DoubleSide, envMapIntensity: 1.5, transparent: true, opacity: 0.86 })); q.receiveShadow = true; g.add(q); return g;
  }

  // ── 종이등: 비탈길 기둥 셋마다 하나. 낮에는 꺼진 종이등, 노을이 지면 아래에서 위로 하나씩 켜진다. 등 몸통·빛무리·바닥에 번진 빛이 각각 한 번에 그려짐
  { const n = lampAt.length, B = new Bag(), prof = [[0, -0.2], [0.09, -0.2], [0.155, -0.16], [0.215, -0.06], [0.225, 0.03], [0.2, 0.12], [0.13, 0.19], [0.08, 0.205]].map(q => new THREE.Vector2(...q)), sg = LOW ? 10 : 16;
    const g = new THREE.LatheGeometry(prof, sg); B.add(g, { col: 0xf6d9a0, shade: (x, y) => 1 - 0.16 * Math.pow(Math.abs(Math.sin(y * 34)), 6) });
    for (const [y, r2] of [[-0.215, 0.095], [0.215, 0.085]]) B.add(new THREE.CylinderGeometry(r2, r2, 0.045, sg).translate(0, y, 0), { col: 0x4a2c18 });
    B.add(rod([0, 0.23, 0], [0, 0.4, 0], 0.012, 0.012, 4), { col: 0x3a2416 }); B.add(rod([0, 0.4, 0.02], [0, 0.44, -0.34], 0.03, 0.036, 5), { col: 0x6b4327 }); B.add(rod([0, -0.24, 0], [0, -0.4, 0], 0.02, 0.008, 4), { col: 0xc8553a });
    const im = new THREE.InstancedMesh(B.build(false), felt({ scale: 1.4, glow: true, rim: 0.2 }), n), gl = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); im.geometry.setAttribute('aGlow', gl);
    const gp = [], gc = new Float32Array(n * 3), pp = [], pu = [], pc = new Float32Array(n * 12), pi = [], o = new THREE.Object3D();
    lampAt.forEach(([x, y, z, a, k, rc], i) => {
      const ox = Math.cos(a) * 0.34, oz = Math.sin(a) * 0.34; o.position.set(x + ox, y + 0.12, z + oz); o.rotation.y = Math.PI / 2 - a; o.updateMatrix(); im.setMatrixAt(i, o.matrix); gp.push(x + ox * 1.1, y + 0.14, z + oz * 1.1);
      const cx = Math.cos(a) * (rc + 0.2), cz = Math.sin(a) * (rc + 0.2), S2 = 2.35, tx = -Math.sin(a), tz = Math.cos(a), sl = (TIERS[k].y - baseY(k)) / (PI2 * rc);   // 길의 기울기를 따라 눕힘
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pp.push(cx + tx * u * S2 + Math.cos(a) * v * S2, y + 0.07 + sl * u * S2, cz + tz * u * S2 + Math.sin(a) * v * S2); pu.push(u / 2 + 0.5, v / 2 + 0.5); }
      const b = i * 4; pi.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    im.castShadow = !LOW; im.receiveShadow = true; im.frustumCulled = false; W.root.add(im);
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 1, 32, 32, 32); for (const [q, v] of [[0, 1], [0.12, 0.62], [0.35, 0.24], [0.65, 0.07], [1, 0]]) gr.addColorStop(q, `rgba(255,255,255,${v})`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const gt = new THREE.CanvasTexture(cv);
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, map: gt, toneMapped: false, fog: false };
    const G1 = new THREE.BufferGeometry(); G1.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); G1.setAttribute('color', new THREE.BufferAttribute(gc, 3)); const glow = new THREE.Points(G1, new THREE.PointsMaterial({ size: 3.1, sizeAttenuation: true, ...add })); glow.frustumCulled = false; glow.renderOrder = 6; W.root.add(glow);
    const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); G2.setAttribute('color', new THREE.BufferAttribute(pc, 3)); G2.setIndex(pi); const pool = new THREE.Mesh(G2, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, ...add })); pool.frustumCulled = false; pool.renderOrder = 2; W.root.add(pool);
    // 반딧불(밤에만)
    const F = LOW ? 16 : 28, fp = new Float32Array(F * 3), fc = new Float32Array(F * 3), fs = []; for (let i = 0; i < F; i++) fs.push([R() * PI2, rr(10.8, 15), rr(0.5, 3.4), rr(0.05, 0.16) * (i % 2 ? 1 : -1), R() * 9]); const G3 = new THREE.BufferGeometry(); G3.setAttribute('position', new THREE.BufferAttribute(fp, 3)); G3.setAttribute('color', new THREE.BufferAttribute(fc, 3)); const fly = new THREE.Points(G3, new THREE.PointsMaterial({ size: 0.62, sizeAttenuation: true, ...add })); fly.frustumCulled = false; fly.renderOrder = 6; W.root.add(fly);
    let at = -1;
    W.lamps = (p, t) => {   // p = 때(0 낮, 1 노을, 2 밤)
      const lv = Math.max(0, Math.min(1, (p - 0.55) / 0.9)); glow.visible = pool.visible = lv > 0; fly.visible = p > 1.3; if (lv === 0 && at === 0) return; if (t - at < 0.05 && at > 0) return; at = lv === 0 ? 0 : Math.max(1e-6, t);
      const pow = 0.62 + 0.38 * Math.max(0, p - 1); for (let i = 0; i < n; i++) { const on = sm(0, 0.12, lv * 1.12 - i / n), f = on * pow * (0.94 + 0.06 * Math.sin(t * 2.1 + i * 1.7)); gl.setX(i, f * 1.75); gc.set([f * 0.62, f * 0.34, f * 0.12], i * 3); for (let q = 0; q < 4; q++) pc.set([f * 0.6, f * 0.32, f * 0.1], i * 12 + q * 3); }
      gl.needsUpdate = G1.attributes.color.needsUpdate = G2.attributes.color.needsUpdate = true;
      if (fly.visible) { const v = Math.min(1, (p - 1.3) / 0.5); for (let i = 0; i < F; i++) { const [a0, d, h, s, ph] = fs[i], a = a0 + t * s, b = v * Math.pow(Math.max(0, Math.sin(t * 0.9 + ph)), 2); fp.set([Math.cos(a) * d + Math.sin(t * 0.7 + ph) * 0.4, h + Math.sin(t * 1.1 + ph * 2) * 0.35, Math.sin(a) * d], i * 3); fc.set([b * 0.75, b * 0.85, b * 0.25], i * 3); } G3.attributes.position.needsUpdate = G3.attributes.color.needsUpdate = true; }
    };
    W.lampN = n; }

  // ── 탑 옷(꾸미기): 옆벽·바닥·테두리·난간 기둥·단지만 갈아입는다. 길·방석·동물·말랑이는 그대로. 처음 고를 때 만들고 그 뒤로는 켜고 끄기만
  const skins = {}; W.skin = 'base'; let cur = null;
  W.setSkin = id => { if (id === W.skin) return; W.skin = id; if (cur) for (const o of cur.parts) o.visible = false; cur = id === 'base' ? null : skins[id] || (skins[id] = buildSkin(id, { W, posts })); for (const o of base) o.visible = !cur; if (cur) for (const o of cur.parts) o.visible = true; };
  W.skinPow = v => { if (cur && cur.pow) cur.pow(v); };

  W.update = (t, dt, p = 0) => { if (cur && cur.update) cur.update(t, W.rims); const n = Math.max(0, p - 1), g = Math.min(1, p), f = 0.92 + 0.08 * Math.sin(t * 1.7) + 0.04 * Math.sin(t * 4.1); W.glow.material.opacity = (0.17 + 0.13 * g + 0.16 * n) * f; W.honeyMat.emissiveIntensity = 0.38 + 0.06 * g; if (W.potLight) W.potLight.intensity = (4 + 2 * g - 1 * n) * f; W.lamps(p, t); };
  return W;
}

// 방석: 볼록한 펠트 쿠션 + 꽃잎 테두리 받침 천 + 바늘땀
function cushion() {
  const B = new Bag(), seg = LOW ? 28 : 48, p = [0, 0.23, 0], ix = [], rows = [[0.3, 0.225], [0.5, 0.205], [0.62, 0.15], [PAD_R, 0.085], [0.62, 0.02]];
  for (const [r, y] of rows) for (let i = 0; i < seg; i++) { const a = i / seg * PI2, q = 1 + 0.018 * Math.cos(a * 8) * (r / PAD_R); p.push(Math.cos(a) * r * q, y, Math.sin(a) * r * q); }
  for (let i = 0; i < seg; i++) { const n = (i + 1) % seg; ix.push(0, 1 + n, 1 + i); for (let k = 0; k < rows.length - 1; k++) { const a = 1 + k * seg + i, b = 1 + k * seg + n; ix.push(a, b, a + seg, b, b + seg, a + seg); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); B.add(g, { col: [1, 1, 1], shade: (x, y) => 0.72 + 0.28 * Math.min(1, y / 0.12) });
  const d = [], di = [], ds = LOW ? 48 : 96; d.push(0, 0.03, 0); for (let i = 0; i < ds; i++) { const a = i / ds * PI2, r = 0.755 + 0.035 * Math.abs(Math.cos(a * 6)); d.push(Math.cos(a) * r, 0.028, Math.sin(a) * r); } for (let i = 0; i < ds; i++) { const a = i / ds * PI2, r = 0.77 + 0.035 * Math.abs(Math.cos(a * 6)); d.push(Math.cos(a) * r, 0, Math.sin(a) * r); } for (let i = 0; i < ds; i++) { const n = (i + 1) % ds; di.push(0, 1 + n, 1 + i, 1 + i, 1 + n, 1 + i + ds, 1 + n, 1 + n + ds, 1 + i + ds); }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(d, 3)); h.setIndex(di); h.computeVertexNormals(); B.add(h, { col: [0.62, 0.62, 0.62] });
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * PI2, b = a + 0.17; B.add(rod([Math.cos(a) * 0.715, 0.036, Math.sin(a) * 0.715], [Math.cos(b) * 0.715, 0.036, Math.sin(b) * 0.715], 0.013, 0.013, 4), { col: [2.2, 2.2, 2.2] }); }
  return B.build(false);
}
