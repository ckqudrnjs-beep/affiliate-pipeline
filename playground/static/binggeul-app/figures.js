/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 수비대 = 바늘로 콕콕 뭉친 양모 인형 6종, 몬스터 = 구미 젤리 11종 + 주간 리그 왕 셋. 모두 코드로 빚음(0원).
// 카메라가 위에서 내려다보므로 얼굴을 위로 젖히고, 색 덩어리와 윤곽(귀·꼬리·등딱지)으로 멀리서도 구별되게 한다.
// 한 마리 = 그물 하나(PC 는 보풀 껍질 하나 더). 관절 움직임은 셰이더 값으로 돌린다.
import * as THREE from 'three';
import { LOW } from './env.js';
import { E, C, P, both, field, mesh, Bag, mat4, ball, rod, tube, block, crown, plate, star, leaf, lin, rng, noise } from './sculpt.js';
import { felt, fuzz, gummy, depthMat, lit } from './mats.js';

// 색 = 합동 색
export const KINDS = {
  red: { name: '횃불 여우', color: 0xe2461c, light: 0xff8a4a },
  blue: { name: '눈뭉치 펭귄', color: 0x2478dc, light: 0x86c8ff },
  yellow: { name: '콩알 병아리', color: 0xf5bd12, light: 0xffe680 },
  green: { name: '단추 거북', color: 0x3c9f35, light: 0xa6ea6e },
  purple: { name: '보라 부엉이', color: 0x7a3fc4, light: 0xc79bff },
  pink: { name: '분홍 토끼', color: 0xec6a9c, light: 0xffb9d6 },
};
const CREAM = 0xf6ead2, BROWN = 0x4a2c1c, WOOD = 0xa9743f, THREAD = 0xe9d5ae, ORANGE = 0xf08a1c, BLACK = 0x0d0807;

// ── 인형 모양표. body/head/tail/arms = 덩이, 좌표는 키 1 안팎, +z 앞
const SHAPES = {
  red(c) {
    return {
      ph: [0, 0.5, 0], pt: [0.03, 0.14, -0.18], pa: [0.19, 0.4, 0.04], neck: [0, 0.5, 0.0, 0.185], hat: [0, 0.93, -0.07, 0.13],
      body: [E(0, 0.25, 0, 0.24, 0.25, 0.21, c), E(0, 0.43, 0.01, 0.17, 0.15, 0.15, c, 0.12), ...both(s => E(s * 0.17, 0.12, 0.05, 0.11, 0.12, 0.14, c, 0.05)), ...both(s => E(s * 0.15, 0.05, 0.19, 0.07, 0.055, 0.1, BROWN, 0.03))],
      paint: [P(0.005, 0.3, 0.2, 0.15, 0.21, 0.13, CREAM)],
      arms: s => [C([s * 0.17, 0.42, 0.05], [s * (s > 0 ? 0.25 : 0.14), s > 0 ? 0.36 : 0.27, 0.19], 0.062, 0.058, c), E(s > 0 ? 0.255 : -0.135, s > 0 ? 0.36 : 0.265, 0.205, 0.062, 0.058, 0.06, BROWN, 0.02)],
      head: [E(0, 0.68, 0.01, 0.255, 0.21, 0.22, c), ...both(s => E(s * 0.17, 0.62, 0.07, 0.12, 0.1, 0.11, CREAM, 0.07)), C([0, 0.65, 0.15], [0, 0.66, 0.31], 0.1, 0.045, CREAM, 0.05),
        ...both(s => C([s * 0.16, 0.8, -0.04], [s * 0.215, 1.0, -0.05], 0.085, 0.022, c, 0.05, 0.62))],
      headPaint: [...both(s => P(s * 0.19, 0.89, 0.0, 0.045, 0.09, 0.05, BROWN, 0.5)), P(0, 0.79, 0.24, 0.05, 0.13, 0.2, 0xf0672f, 0.6)],
      tail: [C([0.03, 0.1, -0.16], [0.13, 0.13, -0.28], 0.07, 0.11, c, 0.06), C([0.13, 0.13, -0.28], [0.22, 0.38, -0.33], 0.11, 0.135, c, 0.06), C([0.22, 0.38, -0.33], [0.27, 0.62, -0.25], 0.135, 0.03, CREAM, 0.05)],
      eye: [0.1, 0.725, 0.036], nose: [0, 0.7, 0.35, 0.034],
    };
  },
  blue(c) {
    return {
      ph: [0, 0.55, 0], pt: [0, 0.1, -0.2], pa: [0.24, 0.5, 0], neck: [0, 0.545, 0.0, 0.215], hat: [0, 0.94, -0.05, 0.14],
      body: [E(0, 0.29, 0, 0.27, 0.3, 0.25, c), E(0, 0.48, 0, 0.2, 0.14, 0.19, c, 0.1), ...both(s => E(s * 0.12, 0.035, 0.18, 0.09, 0.04, 0.12, ORANGE, 0.02))],
      paint: [P(0, 0.26, 0.24, 0.175, 0.24, 0.16, CREAM)],
      arms: s => [C([s * 0.24, 0.48, 0], s > 0 ? [0.33, 0.6, 0.12] : [-0.33, 0.25, 0.04], 0.07, 0.045, c, 0.04, 0.7)],
      head: [E(0, 0.72, 0, 0.25, 0.22, 0.225, c), E(0, 0.93, -0.05, 0.06, 0.05, 0.06, CREAM, 0.015), C([0, 0.7, 0.18], [0, 0.71, 0.31], 0.06, 0.02, ORANGE, 0.015)],
      headPaint: [...both(s => P(s * 0.075, 0.71, 0.2, 0.105, 0.125, 0.13, CREAM, 0.3)), P(0, 0.62, 0.19, 0.11, 0.09, 0.1, CREAM, 0.4)],
      tail: [E(0, 0.08, -0.25, 0.06, 0.04, 0.08, c)],
      eye: [0.088, 0.745, 0.035], cheek: [0.15, 0.66, 0xff9f8a],
    };
  },
  yellow(c) {
    return {
      ph: [0, 0.45, 0], pt: [0, 0.3, -0.26], pa: [0.25, 0.38, 0.02], neck: [0, 0.475, 0.01, 0.235], hat: [0, 0.93, -0.04, 0.13],
      body: [E(0, 0.27, 0, 0.285, 0.27, 0.265, c), ...both(s => C([s * 0.11, 0.03, 0.13], [s * 0.13, 0.025, 0.27], 0.045, 0.03, ORANGE, 0.02)), ...both(s => C([s * 0.11, 0.03, 0.15], [s * 0.07, 0.025, 0.27], 0.035, 0.025, ORANGE, 0.02))],
      paint: [P(0, 0.25, 0.24, 0.16, 0.18, 0.12, 0xffe79a, 0.7)],
      arms: s => [E(s * 0.285, 0.33, 0.03, 0.055, 0.12, 0.115, 0xe89f0c, 0.03, [0.35, 0, s * 0.45])],
      head: [E(0, 0.67, 0.01, 0.25, 0.23, 0.235, c), C([0, 0.65, 0.2], [0, 0.64, 0.335], 0.075, 0.016, ORANGE, 0.012),
        C([0, 0.88, -0.02], [0.07, 1.0, -0.05], 0.045, 0.02, 0xe89f0c, 0.03), C([0, 0.88, -0.02], [-0.02, 1.03, -0.02], 0.045, 0.018, 0xe89f0c, 0.03), C([0, 0.88, -0.02], [-0.095, 0.965, -0.04], 0.04, 0.018, 0xe89f0c, 0.03)],
      headPaint: [],
      tail: [...both(s => C([0, 0.27, -0.22], [s * 0.06, 0.4, -0.33], 0.07, 0.025, 0xe89f0c, 0.04))],
      eye: [0.115, 0.72, 0.038], cheek: [0.175, 0.635, 0xff8f5a],
    };
  },
  green(c) {
    const S = 0x9ccc4c;
    return {
      ph: [0, 0.3, 0.2], pt: [0, 0.12, -0.28], pa: [0.23, 0.14, 0.2], neck: [0, 0.31, 0.24, 0.125], hat: [0, 0.635, 0.27, 0.11],
      body: [E(0, 0.2, 0, 0.29, 0.12, 0.29, 0xd8c98a), ...both(s => E(s * 0.21, 0.06, -0.19, 0.085, 0.07, 0.095, S, 0.04)), C([0, 0.22, 0.2], [0, 0.32, 0.27], 0.1, 0.09, S, 0.04)],
      shell: [E(0, 0.33, -0.045, 0.3, 0.27, 0.285, c, 0.02), E(0, 0.23, -0.04, 0.325, 0.07, 0.315, 0x6fc24a, 0.03)],
      paint: [], arms: s => [E(s * 0.225, 0.07, 0.19, 0.09, 0.075, 0.11, S, 0.03)],
      head: [E(0, 0.46, 0.29, 0.165, 0.15, 0.155, S), E(0, 0.42, 0.37, 0.12, 0.085, 0.08, S, 0.06)], headPaint: [P(0, 0.4, 0.45, 0.1, 0.05, 0.1, 0xd9efa0, 0.6)],
      tail: [C([0, 0.12, -0.26], [0, 0.1, -0.35], 0.05, 0.02, S)],
      eye: [0.095, 0.5, 0.034], cheek: [0.115, 0.43, 0xff9f7a],
    };
  },
  purple(c) {
    return {
      ph: [0, 0.5, 0], pt: [0, 0.1, -0.22], pa: [0.24, 0.46, 0], neck: [0, 0.5, 0.0, 0.225], hat: [0, 0.89, -0.05, 0.13],
      body: [E(0, 0.28, 0, 0.265, 0.29, 0.24, c), ...both(s => E(s * 0.1, 0.035, 0.18, 0.07, 0.04, 0.08, ORANGE, 0.02))],
      paint: [P(0, 0.27, 0.22, 0.17, 0.22, 0.14, 0xe6d3f2)],
      arms: s => [C([s * 0.23, 0.45, 0], s > 0 ? [0.31, 0.38, 0.16] : [-0.29, 0.18, 0.04], 0.075, 0.05, 0x5a2a9c, 0.04, 0.75)],
      head: [E(0, 0.68, 0, 0.27, 0.205, 0.225, c), ...both(s => C([s * 0.17, 0.8, -0.01], [s * 0.255, 0.98, 0.0], 0.07, 0.015, 0x5a2a9c, 0.06, 0.7)), ...both(s => E(s * 0.105, 0.705, 0.165, 0.115, 0.115, 0.07, CREAM, 0.012)), C([0, 0.67, 0.2], [0, 0.61, 0.285], 0.045, 0.014, ORANGE, 0.012)],
      headPaint: [], tail: [E(0, 0.1, -0.24, 0.1, 0.035, 0.1, 0x5a2a9c, 0.05, [0.4, 0, 0])],
      eye: [0.105, 0.715, 0.055],
    };
  },
  pink(c) {
    return {
      ph: [0, 0.48, 0], pt: [0, 0.16, -0.24], pa: [0.19, 0.38, 0.04], neck: [0, 0.48, 0.0, 0.19], hat: [0, 0.855, 0.05, 0.12],
      body: [E(0, 0.24, 0, 0.25, 0.24, 0.22, c), E(0, 0.4, 0, 0.18, 0.14, 0.16, c, 0.1), ...both(s => E(s * 0.15, 0.055, 0.17, 0.085, 0.06, 0.14, 0xffd3e2, 0.03))],
      paint: [P(0, 0.26, 0.2, 0.15, 0.19, 0.13, 0xfff0ea)],
      arms: s => [C([s * 0.17, 0.4, 0.05], [s * 0.12, 0.29, 0.21], 0.06, 0.056, c)],
      head: [E(0, 0.64, 0.01, 0.235, 0.2, 0.21, c), ...both(s => E(s * 0.065, 0.59, 0.2, 0.075, 0.06, 0.06, 0xfff0ea, 0.03)),
        C([0.1, 0.8, -0.04], [0.16, 1.14, -0.07], 0.06, 0.07, c, 0.04, 0.6), C([-0.1, 0.8, -0.04], [-0.19, 1.03, -0.05], 0.06, 0.068, c, 0.04, 0.6), C([-0.19, 1.03, -0.05], [-0.3, 0.93, 0.04], 0.068, 0.05, c, 0.04, 0.7)],
      headPaint: [P(0.145, 1.0, 0.0, 0.045, 0.16, 0.06, 0xffd3e2, 0.4), P(-0.15, 0.92, 0.02, 0.04, 0.12, 0.06, 0xffd3e2, 0.4)],
      tail: [E(0, 0.17, -0.25, 0.085, 0.08, 0.08, 0xfff0ea)],
      eye: [0.105, 0.68, 0.037], nose: [0, 0.625, 0.27, 0.022], cheek: [0.155, 0.6, 0xff6d8f],
    };
  },
};
// 역할 소품(앞발에 든 것)
function prop(kind, B, H) {
  if (kind === 'red') { // 나무 횃불 + 펠트 불꽃
    B.add(rod([0.275, 0.24, 0.24], [0.3, 0.62, 0.22], 0.024, 0.032, 8), { col: 0x7a4c28, part: 3 });
    B.add(mesh([E(0.302, 0.66, 0.22, 0.06, 0.04, 0.06, 0x7a4c28), E(0.3, 0.73, 0.22, 0.095, 0.09, 0.09, 0xff6a14, 0.03), C([0.3, 0.76, 0.22], [0.335, 0.93, 0.2], 0.075, 0.012, 0xff9a1c, 0.05), C([0.28, 0.74, 0.25], [0.255, 0.85, 0.24], 0.05, 0.01, 0xffc52e, 0.03)], { paints: [P(0.3, 0.71, 0.3, 0.06, 0.08, 0.06, 0xffe37a, 0.6)], cell: LOW ? 0.03 : 0.022, ao: 0 }), { part: 3 });
  } else if (kind === 'blue') { // 눈뭉치
    B.add(mesh([E(0.335, 0.715, 0.15, 0.115, 0.11, 0.115, 0xf4f9ff)], { f: field([E(0.335, 0.715, 0.15, 0.115, 0.11, 0.115, 0)], { lump: 0.02, freq: 13 }), cell: LOW ? 0.04 : 0.028, ao: 0 }), { part: 3 });
  } else if (kind === 'yellow') { // 풀대롱(콩알 총) + 옥수수 주머니
    H.add(rod([0.0, 0.615, 0.27], [0.13, 0.6, 0.53], 0.03, 0.042, 9), { col: 0x5fa03a, part: 1 }); H.add(rod([0.062, 0.607, 0.395], [0.072, 0.606, 0.415], 0.042, 0.042, 9), { col: 0xd8efae, part: 1 }); H.add(rod([0.124, 0.601, 0.518], [0.131, 0.6, 0.532], 0.047, 0.047, 9), { col: 0xd8efae, part: 1 }); H.add(ball(8), { m: mat4(0.135, 0.6, 0.54, 0, 0, 0, 0.034), col: 0xb6df5c, part: 1 });
    B.add(mesh([E(-0.24, 0.2, 0.19, 0.085, 0.09, 0.07, 0xb5834a), E(-0.24, 0.285, 0.195, 0.06, 0.025, 0.05, 0xb5834a, 0.03)], { cell: 0.035 })); for (const [x, y, z] of [[-0.27, 0.3, 0.2], [-0.215, 0.305, 0.19], [-0.243, 0.31, 0.235]]) B.add(ball(7), { m: mat4(x, y, z, 0, 0, 0, 0.03), col: 0xffd83a });
  } else if (kind === 'purple') { // 별 지팡이
    B.add(rod([0.335, 0.18, 0.2], [0.35, 0.7, 0.19], 0.02, 0.022, 7), { col: WOOD, part: 3 }); B.add(plate(star(0.125, 0.52), 0.045, 0.03), { m: mat4(0.352, 0.8, 0.2, -0.35), col: 0xffd75a, part: 3 });
  } else if (kind === 'pink') { // 당근
    B.add(mesh([C([0.0, 0.42, 0.28], [0.02, 0.2, 0.31], 0.075, 0.02, 0xf27a1a)], { cell: 0.032, ao: 0 })); for (const s of [-1, 0, 1]) B.add(rod([0, 0.47, 0.28], [s * 0.05, 0.6, 0.3], 0.02, 0.012, 5), { col: 0x5fae3c });
  }
}
// 단계 꾸밈: 1단계 두툼한 목도리+망토, 2단계 펠트 왕관+별 배지
function dress(kind, S, lv, B) {
  const K = KINDS[kind], L = K.light, [nx, ny, nz, nr] = S.neck;
  if (lv >= 1) {
    const g = new THREE.TorusGeometry(nr, 0.062, 8, LOW ? 18 : 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 + 0.15 * noise(i, 0, 0))); 
    B.add(g, { m: mat4(nx, ny, nz, Math.PI / 2 + (kind === 'green' ? 0.9 : 0.08)), col: L });
    if (kind === 'green') { // 등딱지를 가리지 않게 등딱지 둘레 리본과 큰 매듭
      const t = new THREE.TorusGeometry(0.318, 0.036, 7, LOW ? 24 : 36); B.add(t, { m: mat4(0, 0.262, -0.043, Math.PI / 2), col: 0xf4f0c4 });
      for (const s of [-1, 1]) B.add(ball(9), { m: mat4(s * 0.09, 0.3, -0.36, 0, 0, s * 0.5, 0.09, 0.06, 0.04), col: 0xf4f0c4 });
    } else { // 망토: 목 뒤에서 벌어지는 천
      const n = LOW ? 9 : 14, m = LOW ? 5 : 8, pos = [], col = [], ix = [], c = lin(L), e = lin(0xfff6e0);
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / m, a = u * (1.25 + v * 0.12), r = nr + 0.03 + v * 0.165 + Math.cos(u * 9) * 0.018 * v; pos.push(nx + Math.sin(a) * r, ny - 0.01 - v * (ny - 0.1), nz - Math.cos(a) * r); const k = v > 0.86 ? e : c; col.push(...k); if (i < n && j < m) { const q = j * (n + 1) + i; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const one = ix.filter((_, i) => i % 12 < 6); g2.setIndex(one); g2.computeVertexNormals(); g2.setIndex(ix); B.add(g2);
      B.add(mesh([C([0.05, ny - 0.02, nz + nr * 0.95], [0.1, ny - 0.17, nz + nr + 0.05], 0.05, 0.055, L)], { cell: 0.035, ao: 0 }));
    }
  }
  if (lv >= 2) {
    const [x, y, z, r] = S.hat; B.add(crown(r, 0.17, 5, 0.2, LOW ? 25 : 40), { m: mat4(x, y - 0.055, z, -0.12), col: 0xffd24a, part: 1 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; B.add(ball(7), { m: mat4(x + Math.cos(a) * r * 1.02, y + 0.115 - Math.sin(a) * r * 0.12, z + Math.sin(a) * r * 1.02, 0, 0, 0, 0.03), col: 0xfff6e0, part: 1 }); }
    const bz = kind === 'green' ? [0, 0.665, -0.06, -1.35, 0.13] : [-0.1, 0.36, (kind === 'yellow' ? 0.29 : 0.235), -0.12, 0.085];
    B.add(plate(star(bz[4], 0.55), 0.03, 0.02), { m: mat4(bz[0], bz[1], bz[2], bz[3]), col: 0xffd24a });
  }
}

const CELL = LOW ? 0.045 : 0.0325, sculpts = {}, geos = {};
function tilt(g, S, a) { const c = Math.cos(a), s = Math.sin(a), [, py, pz] = S.ph; for (const k of ['position', 'normal']) { const A = g.attributes[k], n = k === 'normal'; for (let i = 0; i < A.count; i++) { const y = A.getY(i) - (n ? 0 : py), z = A.getZ(i) - (n ? 0 : pz); A.setY(i, y * c - z * s + (n ? 0 : py)); A.setZ(i, y * s + z * c + (n ? 0 : pz)); } } return g; }
function sculpt(kind) {
  if (sculpts[kind]) return sculpts[kind];
  const c = KINDS[kind].color, S = SHAPES[kind](c), arms = [S.arms(1), S.arms(-1)], all = [...S.body, ...S.head, ...S.tail, ...arms[0], ...arms[1], ...(S.shell || [])];
  const occ = field(all, { lump: 0 }), parts = [], put = (prims, part, o = {}) => parts.push([mesh(prims, { f: field(prims, { floor: o.floor, lump: 0.011, freq: 9 }), occ, cell: o.cell || CELL, paints: o.paints || [], ao: 1.1 }), part]);
  put(S.body, 0, { floor: 0.005, paints: S.paint }); if (S.shell) put(S.shell, 0);
  put(S.head, 1, { cell: CELL * 0.82, paints: S.headPaint }); put(S.tail, 2); put(arms[0], 3, { floor: 0 }); put(arms[1], 4, { floor: 0 });
  // 얼굴: 겉면에 눈·코·볼을 박기(앞에서 쏘아 닿는 자리)
  const hf = field(S.head, { lump: 0.011, freq: 9 }), bf = field(S.body, { lump: 0.011, freq: 9, floor: 0.005 }), hit = (f, x, y) => { let z = 0.6; for (let i = 0; i < 60; i++) { const d = f(x, y, z); if (d < 0.002) break; z -= Math.max(d * 0.7, 0.002); if (z < -0.6) break; } return z; };
  return sculpts[kind] = { S, parts, hf, bf, hit };
}
function animalGeo(kind, lv) {
  const key = kind + lv; if (geos[key]) return geos[key];
  const { S, parts, hf, bf, hit } = sculpt(kind), B = new Bag(), H = new Bag();   // H = 머리에 붙는 것
  for (const [g, part] of parts) (part === 1 ? H : B).add(g, { part });
  const [ex, ey, er] = S.eye;
  for (const s of [-1, 1]) {
    const z = hit(hf, s * ex, ey); H.add(ball(LOW ? 8 : 12), { m: mat4(s * ex, ey, z + er * 0.12, 0, s * 0.35, 0, er, er * 1.15, er * 0.62), col: BLACK, part: 1, gloss: 1 });
    H.add(ball(6), { m: mat4(s * ex + er * 0.3, ey + er * 0.45, z + er * 0.66, 0, 0, 0, er * 0.27), col: 0xffffff, part: 1, gloss: 1 });
    if (S.cheek) { const [cx, cy, cc] = S.cheek, cz = hit(hf, s * cx, cy); H.add(ball(8), { m: mat4(s * cx, cy, cz - 0.004, 0, s * 0.7, 0, 0.042, 0.03, 0.014), col: cc, part: 1 }); }
    if (kind !== 'blue' && kind !== 'yellow' && kind !== 'purple') { // 입: 짙은 실 한 올
      const my = S.eye[1] - 0.085, pts = [0.01, 0.03, 0.052].map((x, i) => { const yy = my - [0.012, 0.022, 0.008][i] - (kind === 'red' ? 0.02 : 0); return [s * x, yy, hit(hf, s * x, yy) + 0.002]; }); H.add(tube(pts, 0.006, 6, 4), { col: 0x5a3322, part: 1 });
    }
  }
  if (S.nose) { const [x, y, , r] = S.nose; H.add(ball(8), { m: mat4(x, y, hit(hf, x, y) - r * 0.15, 0, 0, 0, r * 1.15, r * 0.85, r * 0.8), col: kind === 'pink' ? 0xd94a78 : BLACK, part: 1, gloss: kind === 'pink' ? 0 : 1 }); }
  // X자 바늘땀(밝은 실)
  if (kind !== 'green') { const x0 = kind === 'red' ? 0.13 : 0.15; for (let i = 0; i < 4; i++) { const y = 0.14 + i * 0.07, x = x0 - Math.abs(i - 1.5) * 0.018, z = hit(bf, x, y) + 0.003; for (const r of [0.8, -0.8]) B.add(rod([x - Math.sin(r) * 0.024, y - Math.cos(r) * 0.024, z], [x + Math.sin(r) * 0.024, y + Math.cos(r) * 0.024, z - 0.004], 0.006, 0.006, 4), { col: kind === 'blue' ? 0xcfe6ff : THREAD }); } }
  if (kind === 'green') { // 등딱지에 실로 꿰맨 단추들(책상 위 반짇고리 단추와 같은 물건). 위에서 내려다보는 화면에서 거북의 표시
    const f = field(S.shell, { lump: 0 }), q0 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), sg = LOW ? 12 : 20;
    const btn = (x, z, r, col, thread, turn) => {
      let y = 0.8; for (let q = 0; q < 60; q++) { const d = f(x, y, z); if (d < 0.002 || y < 0.24) break; y -= Math.max(d * 0.7, 0.002); }
      N.set(f(x + 0.01, y, z) - f(x - 0.01, y, z), f(x, y + 0.01, z) - f(x, y - 0.01, z), f(x, y, z + 0.01) - f(x, y, z - 0.01)).normalize();
      const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q0.setFromUnitVectors(Y, N), new THREE.Vector3(1, 1, 1)).multiply(mat4(0, 0, 0, 0, turn, 0)), at = (m) => M.clone().multiply(m);
      B.add(new THREE.CylinderGeometry(r * 0.96, r, r * 0.3, sg), { m: at(mat4(0, r * 0.13, 0)), col });
      B.add(new THREE.TorusGeometry(r * 0.86, r * 0.15, 6, sg), { m: at(mat4(0, r * 0.28, 0, Math.PI / 2)), col, shade: () => 1.06 });
      for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B.add(new THREE.CircleGeometry(r * 0.15, 8), { m: at(mat4(i * r * 0.27, r * 0.29, j * r * 0.27, -Math.PI / 2)), col: 0x3a2a18 });
      for (const k of [1, -1]) B.add(rod([-r * 0.27, r * 0.33, -r * 0.27 * k], [r * 0.27, r * 0.33, r * 0.27 * k], r * 0.07, r * 0.07, 4), { m: M, col: thread });
    };
    btn(0, -0.045, 0.125, 0xf7ecd0, 0x3f8f34, 0.3);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.31; btn(Math.cos(a) * 0.2, Math.sin(a) * 0.195 - 0.045, 0.062, i % 2 ? 0xd9ec9a : 0xf2dc9c, 0x4f8a2e, a); }
  }
  if (kind === 'purple') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) { const x = (j - i / 2) * 0.07, y = 0.16 + i * 0.075; if (s > 0) B.add(ball(6), { m: mat4(x, y, hit(bf, x, y), 0, 0, 0, 0.02, 0.028, 0.01), col: 0x7a3fc4 }); }
  prop(kind, B, H); const D = new Bag(); dress(kind, S, lv, D);
  // 머리(와 머리 장식)는 위로 젖힌다
  const hg = tilt(H.build(false), S, -(kind === 'green' ? 0.3 : 0.32));
  for (const [src, tl] of [[D, 1]]) { const g = src.p.length && src.build(false); if (g) { const X = g.attributes.aX, P0 = g.attributes.position, Nn = g.attributes.normal; if (tl) { const c = Math.cos(-0.32), s = Math.sin(-0.32), [, py, pz] = S.ph; for (let i = 0; i < X.count; i++) if (X.getX(i) === 1) { let y = P0.getY(i) - py, z = P0.getZ(i) - pz; P0.setY(i, y * c - z * s + py); P0.setZ(i, y * s + z * c + pz); y = Nn.getY(i); z = Nn.getZ(i); Nn.setY(i, y * c - z * s); Nn.setZ(i, y * s + z * c); } } merge(B, g); } }
  merge(B, hg);
  // 바닥 맞춤: 한쪽으로 아주 조금 기운 앉음새
  const geo = B.build(false), pp = geo.attributes.position; for (let i = 0; i < pp.count; i++) pp.setX(i, pp.getX(i) + pp.getY(i) * pp.getY(i) * 0.03);
  let fz = null;
  if (!LOW) fz = fuzzGeo(parts, S, geo);
  return geos[key] = { geo, fz };
}
function merge(B, g) { const X = g.attributes.aX, base = B.p.length / 3; for (const [k, a, n] of [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3]]) { const A = g.attributes[k].array; for (let i = 0; i < A.length; i++) a.push(A[i]); } for (let i = 0; i < X.count; i++) { B.x.push(X.getX(i), X.getY(i)); B.u.push(0, 0); } for (let i = 0; i < g.index.count; i++) B.i.push(g.index.getX(i) + base); }
// 보풀(PC): 양모 껍질 2겹 + 삐져나온 실오라기
function fuzzGeo(parts, S) {
  const B = new Bag(), r = rng(77), v = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3();
  for (const [g0, part] of parts) {
    const g = part === 1 ? tilt(g0.clone(), S, S.shell ? -0.3 : -0.32) : g0, Pn = g.attributes.position, N = g.attributes.normal, Cc = g.attributes.color;
    for (const h of [0.45, 1]) { const base = B.p.length / 3; for (let i = 0; i < Pn.count; i++) { const x = Pn.getX(i) + N.getX(i) * 0.017 * h, y = Math.max(0.004, Pn.getY(i) + N.getY(i) * 0.017 * h); B.p.push(x + y * y * 0.03, y, Pn.getZ(i) + N.getZ(i) * 0.017 * h); B.n.push(N.getX(i), N.getY(i), N.getZ(i)); B.c.push(Cc.getX(i), Cc.getY(i), Cc.getZ(i)); B.x.push(part, h * 0.9); B.u.push(0, 0); } for (let i = 0; i < g.index.count; i++) B.i.push(g.index.getX(i) + base); }
    for (let q = 0; q < Pn.count * 0.16; q++) { const i = r() * Pn.count | 0; v.fromBufferAttribute(Pn, i); n.fromBufferAttribute(N, i); if (v.y < 0.03) continue; t.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); const l = 0.02 + r() * 0.03, w = 0.0022, b = B.p.length / 3, d = n.clone().addScaledVector(t, (r() - 0.3) * 1.4), sd = t.clone().cross(n).multiplyScalar(w);
      for (const p of [v.clone().add(sd), v.clone().sub(sd), v.clone().addScaledVector(d, l)]) { B.p.push(p.x + p.y * p.y * 0.03, p.y, p.z); B.n.push(n.x, n.y, n.z); B.c.push(Math.min(1, Cc.getX(i) * 1.15), Math.min(1, Cc.getY(i) * 1.15), Math.min(1, Cc.getZ(i) * 1.15)); B.x.push(part, 1); B.u.push(0, 0); } B.i.push(b, b + 1, b + 2, b, b + 2, b + 1); }
  }
  return B.build(false);
}

// 말랑이는 표(스텐실) 1, 동물은 2. main.js 의 '비쳐 보이는 윤곽'은 1이 아닌 자리(벽이나 동물에 가려진 자리)에만 그려짐
const mark = (m, ref = 1) => { m.stencilWrite = true; m.stencilRef = ref; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; return m; };
export function makeAnimal(kind) {
  const G = new THREE.Group(), body = new THREE.Group(), S = sculpt(kind).S; G.add(body);
  const uM = { value: new THREE.Vector4(0, 0, 0, 0) }, U = { uM, uPH: { value: new THREE.Vector3(...S.ph) }, uPT: { value: new THREE.Vector3(...S.pt) }, uPA: { value: new THREE.Vector3(...S.pa) } };
  const m = new THREE.Mesh(undefined, mark(felt({ kind: 'a', U }), 2)); m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = depthMat('a', U); body.add(m);
  let f = null; if (!LOW) { f = new THREE.Mesh(undefined, fuzz(U)); f.receiveShadow = true; body.add(f); }
  G.userData = { kind, body, uM: uM.value, U, mesh: m, fuzz: f, pre: null, see: 1, lv: -1 };
  setAnimalLevel(G, 0); return G;
}
// 단계 모습: 0 맨몸 · 1 목도리와 망토(조금 커짐) · 2 왕관과 별 배지
export function setAnimalLevel(G, lv) {
  const u = G.userData; lv = Math.max(0, Math.min(2, lv | 0)); if (u.lv === lv) return; u.lv = lv;
  const g = animalGeo(u.kind, lv); u.mesh.geometry = g.geo; if (u.pre) u.pre.geometry = g.geo; if (u.fuzz) u.fuzz.geometry = g.fz;
  u.body.scale.setScalar((u.kind === 'green' ? 0.92 : 1) * (1 + lv * 0.06));   // 거북은 넓어서 방석 밖으로 발이 나가지 않게 조금 줄임
}
// 뒤에 말랑이가 숨으면 동물 쪽을 옅게(1 = 그대로). 깊이만 먼저 그려 속이 겹쳐 보이지 않고, 뒤의 말랑이는 제 모습 그대로 보인다
export function setAnimalSee(G, a) {
  const u = G.userData, m = u.mesh.material, on = a < 0.985; u.see = a;
  if (on && !u.pre) { const pm = mark(felt({ kind: 'a', U: u.U }), 1); pm.colorWrite = false; pm.transparent = true; u.pre = new THREE.Mesh(u.mesh.geometry, pm); u.pre.renderOrder = 4; u.body.add(u.pre); }
  if (m.transparent !== on) { m.transparent = on; m.stencilRef = on ? 1 : 2; m.needsUpdate = true; u.mesh.renderOrder = on ? 4.5 : 0; if (u.pre) u.pre.visible = on; if (u.fuzz) u.fuzz.visible = !on; }
  m.opacity = on ? a : 1;
}
// 숨쉬기 · 쏠 때 움찔 · 합동 때 팔짝
export function animateAnimal(G, t, shoot = 0, cheer = 0) {
  const u = G.userData, ph = (G.id % 7) * 0.9;
  u.body.position.y = (u.kind === 'green' ? -0.022 : 0) + (cheer > 0 ? Math.abs(Math.sin(cheer * Math.PI * 3)) * 0.35 * cheer : 0);
  u.body.position.z = -shoot * 0.07; u.body.rotation.z = Math.sin(t * 1.1 + ph) * 0.02;
  u.uM.set(-shoot * 0.22 + Math.sin(t * 1.3 + ph) * 0.04, Math.sin(t * 2.4 + ph) * 0.14, shoot * 0.7 + (cheer > 0 ? Math.abs(Math.sin(cheer * 12)) * 0.9 : 0) + Math.sin(t * 1.7 + ph) * 0.04, Math.sin(t * 2.2 + ph) * 0.02 - shoot * 0.05);
}

// ── 구미 젤리. size = 몸 반지름(세상 단위). 모양은 반지름 1 로 빚고 크기만 곱한다.
// 색 = 약한 색(규칙 3판): 종류는 모양으로만 가르고, 몸 색은 '어느 색 줄이 통하나'만 말한다.
//   우유 젤리(MILK) = 아무 줄이나 통함 · 동물 색(KINDS 의 네 색) = 그 색 줄만 통함 · 콜라 젤리(COLA) = 왕(약한 색 없음).
// 여기 color 는 약한 색이 없을 때의 몸 색이고, 색 떼·변덕·무지개 왕은 main.js 가 setJellyColor 로 동물 색을 입힌다.
export const MILK = 0xe8cd98, COLA = 0xa8562a;
export const JELLY = {
  plain: { color: MILK, size: 0.55, name: '말랑이' },
  fast: { color: MILK, size: 0.42, name: '날쌘 말랑이' },
  fat: { color: MILK, size: 0.78, name: '뚱 말랑이' },
  shield: { color: MILK, size: 0.6, name: '방패 말랑이' },
  color: { color: MILK, size: 0.55, name: '변덕 말랑이' },     // 뿔 둘 + 깃발(깃발도 몸 색을 따라 바뀜)
  split: { color: MILK, size: 0.66, name: '쌍둥이 말랑이' },
  armor: { color: MILK, size: 0.62, name: '사탕껍질 말랑이' },
  healer: { color: MILK, size: 0.5, name: '꿀방울 말랑이' },
  boss: { color: COLA, size: 1.25, name: '왕 말랑이' },
  boss2: { color: COLA, size: 1.15, name: '쌍둥이 왕' },
  boss3: { color: 0xffffff, size: 1.35, name: '무지개 왕' },
  umb: { color: COLA, size: 1.25, name: '우산 왕' },          // 주간 리그 왕 셋: 몸은 왕 말랑이, 든 물건으로 가름
  horn: { color: COLA, size: 1.25, name: '나팔 왕' },
  hop: { color: COLA, size: 1.25, name: '용수철 왕' },
};
export const isKing = t => t.startsWith('boss') || t === 'umb' || t === 'horn' || t === 'hop';
const RAIN = [0xd92a3a, 0xf28a1e, 0xf5cf2a, 0x46b04a, 0x2f7fd8, 0x8a45c8];
const W = 0xffffff;
// faces: [가로 자리, 얼굴 중심 높이, 눈 크기, 위로 젖힌 각(라디안), 앞뒤 자리]. 카메라가 59°로 내려다보므로 눈을 이마 쪽에 얹어야 보인다.
const JS = {
  plain: () => ({ body: [E(0, 0.62, 0, 0.92, 0.7, 0.9, W), E(0, 0.2, 0, 1.02, 0.3, 1.0, W, 0.35), E(0.03, 1.28, -0.12, 0.2, 0.22, 0.2, W, 0.35)], faces: [[0, 0.62, 0.25, 0.7]] }),
  fast: () => ({ body: [E(0, 0.6, 0.3, 0.8, 0.62, 0.78, W, 0.05, [0.3, 0, 0]), C([0, 0.5, 0], [0, 0.42, -1.25], 0.62, 0.1, W, 0.3), C([0, 1.05, 0.1], [0, 1.45, -0.55], 0.26, 0.05, W, 0.25)], faces: [[0, 0.6, 0.24, 0.75, 0.3]] }),
  fat: () => ({ body: [E(0, 0.72, -0.02, 1.0, 0.7, 0.92, W), E(0, 0.34, 0.1, 1.12, 0.36, 1.02, W, 0.07), ...both(s => C([s * 0.86, 0.72, 0.15], [s * 1.12, 0.52, 0.42], 0.24, 0.17, W, 0.2)), ...both(s => E(s * 0.5, 1.3, -0.05, 0.17, 0.2, 0.15, W, 0.16))], faces: [[0, 0.72, 0.22, 0.62]] }),
  shield: () => ({ body: [E(0, 0.72, 0, 0.88, 0.82, 0.84, W), E(0, 0.2, 0, 1.0, 0.28, 0.95, W, 0.3), ...both(s => C([s * 0.72, 0.7, 0.3], [s * 0.62, 0.7, 0.98], 0.2, 0.14, W, 0.15))], faces: [[0, 0.8, 0.23, 0.86]] }),
  color: () => ({ body: [E(0, 0.6, 0, 0.92, 0.68, 0.9, W), E(0, 0.2, 0, 1.02, 0.3, 1.0, W, 0.35), ...both(s => C([s * 0.45, 1.05, -0.1], [s * 0.62, 1.42, -0.18], 0.24, 0.12, W, 0.2))], faces: [[0, 0.6, 0.245, 0.66]] }),
  split: () => ({ body: [E(0.4, 0.78, -0.05, 0.66, 0.8, 0.68, W), E(-0.62, 0.5, 0.12, 0.48, 0.5, 0.5, W, 0.08), E(0, 0.2, 0, 1.08, 0.26, 0.78, W, 0.16), E(0.45, 1.5, -0.1, 0.13, 0.2, 0.13, W, 0.3), E(-0.66, 0.98, 0.08, 0.1, 0.15, 0.1, W, 0.2)], faces: [[0.4, 0.78, 0.2, 0.7, -0.05], [-0.62, 0.5, 0.155, 0.7, 0.12]] }),
  armor: () => ({ body: [E(0, 0.6, 0, 0.88, 0.66, 0.86, W), E(0, 0.2, 0, 1.02, 0.3, 1.0, W, 0.35)], faces: [[0, 0.58, 0.215, 0.52]] }),
  healer: () => ({ body: [E(0, 0.55, 0, 0.8, 0.6, 0.78, W), E(0, 1.05, 0, 0.55, 0.5, 0.55, W, 0.3), E(0, 0.18, 0, 0.95, 0.26, 0.92, W, 0.3), C([0.6, 0.62, 0.2], [0.92, 0.85, 0.42], 0.18, 0.13, W, 0.12)], faces: [[0, 0.98, 0.2, 0.6]] }),
  boss: () => ({ body: [E(0, 0.45, 0, 1.02, 0.46, 0.98, W), E(0, 0.85, 0, 0.86, 0.6, 0.84, W, 0.2), E(0, 1.25, -0.02, 0.6, 0.32, 0.6, W, 0.2), ...both(s => C([s * 0.75, 0.75, 0.2], [s * 1.0, 0.45, 0.55], 0.22, 0.17, W, 0.12))], faces: [[0, 0.86, 0.19, 0.5]], top: [[0, 1.5, -0.12, 0.42]] }),
  boss2: () => ({ body: [E(0, 0.4, 0, 1.1, 0.42, 0.88, W), ...both(s => E(s * 0.5, 0.9 + s * 0.09, 0, 0.56, 0.56, 0.58, W, 0.1))], faces: [[0.5, 0.98, 0.155, 0.5], [-0.5, 0.8, 0.155, 0.5]], top: [[0.52, 1.5, -0.08, 0.29], [-0.52, 1.32, -0.08, 0.29]] }),
  boss3: () => ({ body: [E(0, 0.72, 0, 0.95, 0.86, 0.9, W), E(0, 0.24, 0, 1.05, 0.32, 1.0, W, 0.4), ...both(s => C([s * 0.78, 0.72, 0.15], [s * 1.05, 0.48, 0.45], 0.24, 0.17, W, 0.14))], faces: [[0, 0.78, 0.19, 0.52]], top: [[0, 1.5, -0.1, 0.4]], rain: 1 }),
};
JS.umb = () => { const D = JS.boss(); D.body.push(C([0.8, 0.8, 0.2], [1.12, 1.0, 0.4], 0.2, 0.17, W, 0.12)); return D; };
JS.horn = () => ({ ...JS.boss(), faces: [[0, 1.0, 0.19, 0.62]] });
JS.hop = () => ({ ...JS.boss(), body: [E(0, 0.5, 0, 0.98, 0.5, 0.95, W), E(0, 0.88, 0, 0.84, 0.58, 0.82, W, 0.2), E(0, 1.25, -0.02, 0.6, 0.32, 0.6, W, 0.2), ...both(s => C([s * 0.75, 0.85, 0.15], [s * 1.12, 1.05, 0.2], 0.22, 0.17, W, 0.12))] });
const jg = {};
function jellyGeo(type) {
  if (jg[type]) return jg[type];
  const D = JS[type](), f = field(D.body, { floor: 0.0, lump: 0.03, freq: 2.4 }), O = new Bag(), K = new Bag(), cell = (LOW ? 0.115 : 0.09) * (isKing(type) ? 0.85 : 1);
  // 겉살 + 발밑 그늘(몸보다 조금만 넓고 가장자리는 0 까지 옅어짐. 색 웅덩이로 두면 다리 밖 허공에 얼룩처럼 떠 보였음)
  const shell = mesh(D.body, { f, cell: D.rain ? cell * 0.8 : cell, ao: 0.35 }); if (D.rain) { const p = shell.attributes.position, c = shell.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.max(0, Math.min(4.999, (y + 0.05 * Math.sin(Math.atan2(z, x) * 3) + 0.06) / 1.62 * 6)), a = lin(RAIN[q | 0]), b = lin(RAIN[(q | 0) + 1]), t = Math.max(0, Math.min(1, ((q % 1) - 0.72) / 0.28)); c.setXYZ(i, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); } }
  { const p = shell.attributes.position, c = shell.attributes.color; for (let i = 0; i < p.count; i++) { const q = Math.min(1, 0.74 + 0.26 * Math.max(0, p.getY(i)) / 0.42); c.setXYZ(i, c.getX(i) * q, c.getY(i) * q, c.getZ(i) * q); } }   // 아랫배를 조금 어둡게: 같은 색 동물·말랑이와 붙어도 한 덩어리로 안 보이게
  K.add(shell, { part: 0 });
  { const n = LOW ? 20 : 32, p = [0, 0.02, 0], x = [9, 1], ix = [], r0 = Math.max(...D.body.map(b => b.t === 0 ? Math.abs(b.x) + b.rx : 0.4)); const put = D.rain ? lin(RAIN[0]) : [1, 1, 1]; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = r0 * (k ? 1.1 : 0.7); p.push(Math.cos(a) * r, k ? 0.012 : 0.03, Math.sin(a) * r * (type === 'fast' ? 1.25 : 0.98)); x.push(9, k ? 0 : 1); }
    for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n; ix.push(0, b, a, a, b, b + n, a, b + n, a + n); }
    const base = K.p.length / 3; for (let i = 0; i < p.length; i += 3) { K.p.push(p[i], p[i + 1], p[i + 2]); K.n.push(0, 1, 0); K.c.push(...put.map(q => q * 0.22)); K.u.push(0, 0); } K.x.push(...x); K.i.push(...ix.map(i => i + base)); }
  // 속살(어두운 심) + 씨앗 + 기포
  O.add(mesh(D.body, { f, cell: cell * (LOW ? 1.7 : 1.35), inset: 0.13, ao: 0 }), { part: 5, col: [0.66, 0.66, 0.66] });
  const r = rng(type.length * 7 + type.charCodeAt(0)), nS = LOW ? 5 : 9;
  for (let i = 0; i < nS * 3 && O.seeds !== nS; i++) { const a = r() * 6.283, y = 0.25 + r() * 0.95, q = 0.35 + r() * 0.55, x = Math.cos(a) * q, z = Math.sin(a) * q, d = f(x, y, z); if (d > -0.045 || d < -0.125) continue; O.seeds = (O.seeds || 0) + 1; if (O.seeds % 3) O.add(ball(7), { m: mat4(x, y, z, r() * 3, r() * 3, 0, 0.055, 0.095, 0.045), part: 5, col: [0.16, 0.13, 0.12] }); else O.add(ball(7), { m: mat4(x, y, z, 0, 0, 0, 0.05 + r() * 0.04), col: 0xfffaf0 }); }
  // 얼굴: 눈은 겉살에 절반쯤 박고, 작은 입
  const hit = (x, y) => { let z = 1.8; for (let i = 0; i < 80 && z > 0; i++) { const d = f(x, y, z); if (d < 0.004) break; z -= Math.max(d * 0.7, 0.004); } return Math.max(z, 0.1); };
  for (const [fx, cy, es, el, cz = 0] of D.faces) {
    // 얼굴 판: 몸 가운데에서 el 만큼 위를 보는 방향. (u, v) 자리에서 몸 겉면까지 쏘아 닿는 곳 + o 만큼 바깥
    const S = Math.sin(el), Cc = Math.cos(el), at = (u, v, o = 0) => { let d = 2.4; const x = fx + u, y0 = cy + Cc * v, z0 = cz - S * v; while (d > 0.05) { const q = f(x, y0 + S * d, z0 + Cc * d); if (q < 0.004) break; d -= Math.max(q * 0.7, 0.004); } d += o; return [x, y0 + S * d, z0 + Cc * d]; };
    const angry = isKing(type) || type === 'shield', eg = es * 1.12;
    for (const s of [-1, 1]) {
      const an = s * 0.22 + fx * 0.25, e = at(s * eg, 0, -es * 0.2), pu = at(s * (eg - es * 0.14), -es * 0.02, 0), gl = [pu[0] + es * 0.2, pu[1], pu[2]];
      const put = (q, o, w, h, d, col, n) => O.add(ball(LOW ? Math.max(7, n - 4) : n), { m: mat4(q[0], q[1] + S * o, q[2] + Cc * o, -el, an, 0, w, h, d), col, gloss: 1 });
      put(e, 0, es, es * 1.12, es * 0.74, 0xfffdf6, 14); put(pu, es * 0.3, es * 0.66, es * 0.8, es * 0.3, BLACK, 12);
      gl[1] += Cc * es * 0.3; gl[2] -= S * es * 0.3; put(gl, es * 0.56, es * 0.22, es * 0.22, es * 0.12, W, 7);
      if (angry) O.add(tube([at(s * es * 0.35, es * 0.92, 0.05), at(s * es * 1.2, es * 1.28, 0.07), at(s * es * 2.1, es * 1.55, 0.03)], es * 0.19, 6, 5), { part: 5, col: [0.1, 0.07, 0.07] });
    }
    const mw = es * (isKing(type) ? 0.95 : 0.5), mv = -es * 1.42;
    O.add(tube([-1, -0.5, 0, 0.5, 1].map(q => at(q * mw, mv - (1 - q * q) * es * 0.36, 0.012)), es * 0.12, 10, 5), { col: 0x2a0d10 });
  }
  // 종류별 든 것
  if (type === 'shield') { // 칠한 나무 방패: 볼록한 널 판, 둥근 테, 나무못 4개, 앞으로 15도
    const m = mat4(0, 0.5, 1.17, -0.26), R = 0.68, seg = LOW ? 24 : 36, rows = LOW ? 4 : 6, p = [], c = [], ix = [];
    const nb = 5, tone = [0x2f7f8c, 0x3a8d99, 0xe8d6ae, 0x3a8d99, 0x2f7f8c].map(lin);
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * 6.283, q = j / rows * R, x = Math.cos(a) * q, y = Math.sin(a) * q; p.push(x, y, 0.15 * (1 - (q / R) ** 2)); const b = Math.min(nb - 1, Math.max(0, Math.floor((x / R + 1) / 2 * nb))), e = Math.abs(((x / R + 1) / 2 * nb) % 1 - 0.5) * 2, g = 1 - 0.25 * Math.abs(noise(x * 24, y * 2.5, b)); c.push(...tone[b].map(v => v * (e > 0.9 ? 0.3 : 1) * g)); if (i < seg && j < rows) { const A = j * (seg + 1) + i; ix.push(A, A + seg + 1, A + 1, A + 1, A + seg + 1, A + seg + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); O.add(g, { m, part: 6 });
    O.add(new THREE.TorusGeometry(R, 0.075, 7, seg), { m, col: 0x9a6536, part: 6 }); O.add(new THREE.CircleGeometry(R, seg), { m: m.clone().multiply(mat4(0, 0, -0.02, 0, Math.PI, 0)), col: 0x6a4226, part: 6 });
    O.add(plate(star(0.27, 0.6, 4), 0.05, 0.03), { m: m.clone().multiply(mat4(0, 0, 0.15)), col: 0xf0b63a, part: 6 });
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; O.add(ball(8), { m: m.clone().multiply(mat4(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.075, 0, 0, 0, 0.075, 0.075, 0.05)), col: 0xc99a5e, part: 6 }); }
  }
  if (type === 'color') { // 약점 색 깃발(몸과 같은 색 잎)
    O.add(rod([0.05, 1.1, -0.35], [0.12, 2.35, -0.5], 0.05, 0.04, 7), { col: 0xb98a52 });
    O.add(plate([[0, 0.62], [0.85, 0.5], [0.62, 0.26], [0.9, -0.02], [0, 0.02]], 0.05, 0.03), { m: mat4(0.09, 1.68, -0.45, -0.25, 0.25, 0.04), part: 5, col: [1, 1, 1] }); O.add(ball(8), { m: mat4(0.122, 2.4, -0.505, 0, 0, 0, 0.09), col: 0xf6ead2 });
  }
  if (type === 'healer') { // 꿀방울 지팡이
    O.add(rod([0.98, 0.35, 0.5], [1.0, 1.75, 0.35], 0.05, 0.045, 7), { col: 0xa9743f });
    O.add(mesh([E(1.0, 2.0, 0.35, 0.36, 0.34, 0.34, 0xf5a312), C([1.0, 2.1, 0.35], [1.04, 2.62, 0.33], 0.24, 0.03, 0xf5a312, 0.12)], { cell: LOW ? 0.12 : 0.08, ao: 0, paints: [P(0.9, 2.05, 0.66, 0.14, 0.2, 0.14, 0xffdf7a, 0.7)] }));
    for (const q of [[0.16, 0.05], [0.05, 0.16]]) O.add(block(q[0] * 2, q[1] * 2, 0.06, 0.025, 1), { m: mat4(1.0, 1.98, 0.7, -0.05), col: 0xfff6dc });
  }
  if (D.top) for (const [x, y, z, cr] of D.top) { // 펠트 왕관: 몸 꼭대기 위에 얹음
    const top = (() => { let q = 2.4; while (q > 0.5 && f(x, q, z) > 0) q -= 0.01; return q; })(); O.add(crown(cr, cr * 0.95, 5, 0.2, LOW ? 30 : 50), { m: mat4(x, top - cr * 0.16, z, 0.03, 0.3, x * -0.12), col: 0xe9ac22, part: 7 }); O.add(new THREE.TorusGeometry(cr * 1.03, cr * 0.12, 7, LOW ? 20 : 32), { m: mat4(x, top - cr * 0.08, z, Math.PI / 2 + 0.03, 0, 0), col: 0xf6ead2, part: 7 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 0.3; O.add(ball(8), { m: mat4(x + Math.cos(a) * cr * 1.08, top + cr * 0.84, z + Math.sin(a) * cr * 1.08, 0, 0, 0, cr * 0.17), col: D.rain ? RAIN[i] : 0xf6ead2, part: 7 }); }
    O.add(ball(LOW ? 12 : 18), { m: mat4(x, top + cr * 0.26, z, 0, 0, 0, cr * 0.9, cr * 0.5, cr * 0.9), col: D.rain ? 0xf6ead2 : 0x8a5fb0, part: 7 });   // 왕관 속은 봉긋한 벨벳 + 단추(위에서 봐도 '왕관'으로 읽히게)
    O.add(ball(10), { m: mat4(x, top + cr * 0.76, z, 0, 0, 0, cr * 0.2, cr * 0.09, cr * 0.2), col: 0xfff3d2, part: 7 });
  }
  if (type === 'boss' || type === 'umb' || type === 'hop') { O.add(tube([[-0.62, 0.72, 0.5], [-0.3, 0.52, 0.86], [0, 0.46, 0.98], [0.3, 0.52, 0.86], [0.62, 0.72, 0.5]].map(([x, y]) => [x, y, hit(x, y) + 0.02]), 0.045, 14, 6), { col: 0xe9ac22 }); O.add(plate(star(0.17, 0.55), 0.05, 0.03), { m: mat4(0, 0.42, hit(0, 0.42) + 0.03, 0.1), col: 0xe9ac22 }); }
  let cap = null;
  if (type === 'armor') { // 딱딱한 설탕 껍질: 깨진 달걀 껍데기처럼 톱니 진 덮개 + 얼음설탕 결정
    const A = new Bag(), n = LOW ? 36 : 60, m = LOW ? 7 : 11, p = [], ix = [], sf = field(D.body, { lump: 0 }), dirs = (a, e, h) => { let d = 2; const x = Math.sin(a) * Math.cos(e), y = Math.sin(e), z = Math.cos(a) * Math.cos(e); while (d > 0.1 && sf(x * d, 0.55 + y * d, z * d) > h) d -= 0.012; return [x * d, 0.55 + y * d, z * d]; };
    for (const h of [0.13, 0.02]) for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.283, front = Math.max(0, Math.cos(a)), jag = 0.09 * Math.sin(i / n * 6.283 * 9) + 0.05 * noise(i % n * 1.7, 0, 3), e0 = -0.12 + front * front * 1.02 + jag, e = 1.57 + (e0 - 1.57) * (j / m), fac = noise(a * 2, e * 3, 1) * 0.02; p.push(...dirs(a, e, h + (h > 0.1 ? fac : 0))); }
    const s = (m + 1) * (n + 1); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } for (let i = 0; i < n; i++) { const a = m * (n + 1) + i; ix.push(a, a + s, a + 1, a + 1, a + s, a + s + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    // 줄무늬: 흰 칸은 그대로(part 0), 색 칸은 몸 색을 곱함(part 5). 칸 경계에서 꼭짓점을 나눠 색이 번지지 않게 삼각형째로 가름
    const N = p.length / 6, tri = [[], []], cell = i => { const j = Math.floor((i % N) / (n + 1)), q = (i % N) % (n + 1); return [q, j]; };
    for (let i = 0; i < ix.length; i += 3) { let q = 0, j = 0, inn = 0; for (let e = 0; e < 3; e++) { const c = cell(ix[i + e]); q += c[0] / 3; j += c[1] / 3; if (ix[i + e] >= N) inn = 1; } tri[Math.sin((q / n * 6 + j / m * 1.1) * 6.283) > 0 ? 1 : 0].push(ix[i], ix[i + 1], ix[i + 2]); }
    for (const z of [0, 1]) { const h = g.clone(); h.setIndex(tri[z]); A.add(h, { col: z ? [1, 1, 1] : 0xfdf6e8, part: z ? 5 : 0 }); }
    const oc = new THREE.OctahedronGeometry(1, 0); for (let i = 0; i < (LOW ? 10 : 18); i++) { const a = 0.9 + r() * 4.5, e = -0.1 + r() * 0.6, q = dirs(a, e, 0.12), k = 0.07 + r() * 0.08; A.add(oc, { m: mat4(q[0], q[1], q[2], r() * 0.8, r() * 6, r() * 0.8, k * 0.75, k * 1.3, k * 0.75), col: i % 3 ? 0xfffaf0 : [1, 1, 1], part: i % 3 ? 0 : 5 }); }
    cap = A.build(false);
  }
  return jg[type] = { shell: K.build(false), core: O.build(false), cap };
}
// 가려진 말랑이 비침용: 말랑이 몸 윤곽 + 두 눈. 눈을 먼저 그려야 몸에 안 덮임(aE = 1 눈, 0 몸)
export function ghostGeo() {
  const D = JS.plain(), f = field(D.body, { floor: 0.0, lump: 0.02, freq: 2.4 }), g = new THREE.BufferGeometry(), P = [], N = [], X = [], I = [], add = (b, m, e) => { const q = b.clone(); if (m) q.applyMatrix4(m); const o = P.length / 3, p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); X.push(e); } const ix = q.index; if (ix) for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + o); else for (let i = 0; i < p.count; i++) I.push(i + o); };
  const [, cy, es, el] = D.faces[0], S = Math.sin(el), Cc = Math.cos(el);
  for (const s of [-1, 1]) { const y = cy + S * 0.76, z = Cc * 0.8; add(ball(8), mat4(s * es * 1.12, y + S * 0.12, z + Cc * 0.12, -el, 0, 0, es * 0.42, es * 0.5, es * 0.2), 2); add(ball(9), mat4(s * es * 1.12, y, z, -el, 0, 0, es, es * 1.12, es * 0.6), 1); }
  add(mesh(D.body, { f, cell: 0.17, ao: 0 }), null, 0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(X, 1)); g.setIndex(I); return g;
}
// 주간 리그 왕이 든 물건: 우산(천 여덟 쪽 + 나무 살대) · 나무 나팔 · 용수철(붕대 감은 굵은 철사). 청록·크림 = '막는다'는 뜻으로 방패와 같은 색
const TEAL = 0x3a8d99, SAND = 0xf0e2bf, propG = {};
function propGeo(type) {
  if (propG[type]) return propG[type]; const A = new Bag(), B = new Bag();
  if (type === 'umb') {   // A = 천(접었다 폄), B = 자루
    const n = LOW ? 32 : 64, m = LOW ? 6 : 10, p = [], c = [], ix = [], a0 = lin(TEAL), a1 = lin(SAND);
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, a = i / n * 6.2832, rib = Math.abs(Math.sin(a * 4)), r = 1.4 * Math.sin(t * 1.42) / Math.sin(1.42) * (1 - 0.13 * rib * t * t), y = 0.72 * Math.cos(t * 1.42) + 0.1 * rib * t * t; p.push(Math.cos(a) * r, y, Math.sin(a) * r); const q = Math.floor(i / n * 8 + 1e-6) % 2 ? a0 : a1, v = (1 - 0.3 * Math.pow(1 - rib, 6)) * (0.86 + 0.14 * t); c.push(q[0] * v, q[1] * v, q[2] * v); if (i < n && j < m) { const u = j * (n + 1) + i; ix.push(u, u + 1, u + n + 1, u + 1, u + n + 2, u + n + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); A.add(g);
    A.add(ball(10), { m: mat4(0, 0.76, 0, 0, 0, 0, 0.1, 0.15, 0.1), col: 0xb98a52 });
    B.add(rod([0, -1.75, 0], [0, 0.72, 0], 0.075, 0.06, 8), { col: 0x9a6536 }); B.add(tube([[0, -1.7, 0], [0, -1.98, 0], [0.16, -2.1, 0], [0.32, -1.98, 0]], 0.08, 12, 7), { col: 0x9a6536 });
  } else if (type === 'horn') {   // 입에서 앞으로 뻗은 나무 나팔
    const prof = [[0.075, 0], [0.085, 0.4], [0.12, 0.75], [0.2, 1.02], [0.36, 1.22], [0.6, 1.36], [0.63, 1.39], [0.58, 1.38], [0.32, 1.2], [0.13, 0.95], [0.0, 0.8]].map(q => new THREE.Vector2(...q)), sg = LOW ? 18 : 30, g = new THREE.LatheGeometry(prof, sg), p = g.attributes.position, c = [], w = lin(0xc98f4e), d = lin(0x4a2a16), e = lin(SAND);
    for (let i = 0; i < p.count; i++) { const j = i % prof.length, q = j >= 8 ? d : j === 6 || j === 5 ? e : w, v = 0.9 + 0.12 * noise(p.getX(i) * 5, p.getY(i) * 12, p.getZ(i) * 5); c.push(q[0] * v, q[1] * v, q[2] * v); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); A.add(g);
    for (const y of [0.3, 0.68]) A.add(new THREE.TorusGeometry(y > 0.5 ? 0.13 : 0.1, 0.04, 6, 16).rotateX(Math.PI / 2), { m: mat4(0, y, 0), col: TEAL }); A.add(ball(8), { m: mat4(0, 0, 0, 0, 0, 0, 0.13, 0.08, 0.13), col: SAND });
    // 입마개(합동에 맞으면 나팔 입에 박힘): 천 뭉치
    B.add(ball(12), { m: mat4(0, 1.36, 0, 0, 0, 0, 0.52, 0.3, 0.52), col: 0xc7452a }); B.add(new THREE.TorusGeometry(0.3, 0.05, 6, 18).rotateX(Math.PI / 2), { m: mat4(0, 1.55, 0), col: 0xf0e2bf });
  } else {   // 용수철: 높이 1 을 기준으로 빚고 위아래로 늘였다 줄임
    const N = 46, L = []; for (let i = 0; i <= N; i++) { const t = i / N, a = t * Math.PI * 6; L.push([Math.cos(a) * (0.66 - 0.1 * t), 0.06 + t * 0.9, Math.sin(a) * (0.66 - 0.1 * t)]); }
    A.add(tube(L, 0.085, LOW ? 70 : 130, LOW ? 6 : 8), { col: SAND, shade: (x, y, z) => 0.72 + 0.4 * ((Math.atan2(z, x) * 8 / 6.2832 % 1 + 1) % 1 > 0.5 ? 1 : 0.35) });
    B.add(new THREE.CylinderGeometry(0.8, 0.86, 0.12, LOW ? 18 : 28), { m: mat4(0, 0.06, 0), col: TEAL }); B.add(new THREE.CylinderGeometry(0.7, 0.74, 0.1, LOW ? 18 : 28), { m: mat4(0, 1.0, 0), col: TEAL });
  }
  return propG[type] = [A.build(false), B.build(false)];
}
const PROP_M = { a: null, b: null };
function addProp(G, type, size) {
  if (!PROP_M.a) { PROP_M.a = lit(felt({ scale: 2.2, rim: 0.3, side: THREE.DoubleSide })); PROP_M.b = lit(felt({ scale: 1.6, rim: 0.15 })); }
  const [ga, gb] = propGeo(type), g = new THREE.Group(), a = new THREE.Mesh(ga, PROP_M.a), b = new THREE.Mesh(gb, PROP_M.b); for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; g.add(m); } g.scale.setScalar(size); G.add(g);
  if (type === 'umb') g.position.set(0.86 * size, 1.62 * size, 0.3 * size); else if (type === 'horn') { g.position.set(0.02 * size, 0.62 * size, 0.92 * size); g.rotation.set(1.05, 0.5, 0, 'YXZ'); b.visible = false; }
  Object.assign(G.userData, { prop: g, pa: a, pb: b, pk: 0, lift: 0 });
}
// 왕의 몸짓. st: umb {open 0~1} · horn {blow 0~1, mute} · hop {air 0~1(나는 중 어디쯤), low 0~1(웅크린 깊이)}
export function poseKing(G, st, t, dt) {
  const u = G.userData, S = u.size, g = u.prop; if (!g) return; const k = u.pk += ((st.open ?? st.blow ?? 0) - u.pk) * Math.min(1, dt * 11);
  if (u.type === 'umb') { u.pa.scale.set(0.27 + 0.73 * k, 1.75 - 0.75 * k, 0.27 + 0.73 * k); u.pa.position.y = -0.55 * (1 - k); g.position.set(lerp1(1.02, 0.3, k) * S, lerp1(1.5, 2.3, k) * S, lerp1(0.78, 0.28, k) * S); g.rotation.set(lerp1(-0.2, 0.34, k) + (st.warn ? Math.sin(t * 40) * 0.05 : 0), 0, lerp1(-0.28, -0.05, k) + (st.warn ? Math.sin(t * 34) * 0.08 : 0)); }
  else if (u.type === 'horn') { u.pb.visible = !!st.mute; const q = 1 + 0.34 * k * (0.8 + 0.2 * Math.sin(t * 30)); g.scale.set(S * q, S * (1 + 0.08 * k), S * q); g.rotation.x = st.mute ? 0.62 : 1.05 - 0.6 * k; }
  else { const h = st.air > 0 ? 1.55 : 0.86 - 0.5 * st.low; u.lift += (h - u.lift) * Math.min(1, dt * (st.air > 0 ? 20 : 12)); g.scale.set(S, S * u.lift, S); for (const m of u.parts) m.position.y = u.lift * S * 0.92 * (1 - (u.dug || 0)); }   // 굴에 들면 용수철을 눌러 바닥에 붙음
}
const lerp1 = (a, b, t) => a + (b - a) * t;
const CAP_PLAIN = 0xd9a86a;   // 약한 색이 없는 사탕껍질의 줄무늬(캐러멜)
export function makeJelly(type) {
  const J = JELLY[type], G = new THREE.Group(), g = jellyGeo(type), rain = { value: type === 'boss3' ? 1 : 0 };
  const uJ = { value: new THREE.Vector4(0, 0.03, 0, 0) }, uK = { value: new THREE.Vector4(1, 1, 0, 0) }, U = { uJ, uK };
  const mat = mark(gummy(J.color, U, rain)), cm = mark(felt({ kind: 'j', U, tint: type === 'boss3' ? new THREE.Color(0xe0a878) : mat.color, scale: 1.1, rim: 0.2 }));
  const dm = depthMat('j', U), core = new THREE.Mesh(g.core, cm), shell = new THREE.Mesh(g.shell, mat);
  shell.castShadow = true; shell.customDepthMaterial = dm; shell.receiveShadow = true; core.receiveShadow = false; shell.renderOrder = 2;
  G.add(core, shell); for (const m of [core, shell]) { m.scale.setScalar(J.size); m.frustumCulled = true; }
  if (g.core.boundingSphere === null) { g.core.computeBoundingSphere(); g.shell.computeBoundingSphere(); g.shell.boundingSphere.radius *= 1.4; g.core.boundingSphere.radius *= 1.3; }
  if (['shield', 'color', 'healer'].includes(type) || isKing(type)) { core.castShadow = true; core.customDepthMaterial = dm; }
  let cap = null; const capTint = new THREE.Color(CAP_PLAIN);
  if (g.cap) { cap = new THREE.Mesh(g.cap, mark(felt({ kind: 'j', U, scale: 2.2, rim: 0.9, tint: capTint }))); cap.scale.setScalar(J.size); cap.receiveShadow = true; cap.renderOrder = 3; G.add(cap); }
  const parts = [core, shell];
  G.userData = { parts, size: J.size, type, mat, core: cm, cap, capTint, rain, uJ: uJ.value, uK: uK.value };
  if (type === 'umb' || type === 'horn' || type === 'hop') { addProp(G, type, J.size); poseKing(G, type === 'umb' ? { open: 0 } : type === 'horn' ? { blow: 0 } : { air: 0, low: 0 }, 0, 1); }
  return G;
}
// 몸 색 바꾸기(깃발·속살도 같이). 무지개 왕은 띠를 옅게 남기고 그 색으로 물든다.
export function setJellyColor(G, hex) { const u = G.userData; u.mat.color.set(hex); u.capTint.set(hex === MILK ? CAP_PLAIN : hex); if (u.type === 'boss3') u.rain.value = hex === 0xffffff ? 1 : 0.16; }
export function setJellyCracked(G, on) { const c = G.userData.cap; if (c) c.visible = !on; }
export function animateJelly(G, t, speed = 1, hit = 0) {
  const u = G.userData, ph = (G.id % 9) * 0.7, hop = (t * (u.size > 1 ? 1.1 : 2.1) * Math.max(0.2, speed) + ph) % 1, up = Math.sin(hop * Math.PI);
  const sq = hop < 0.14 ? 1 - hop / 0.14 : hop > 0.86 ? (hop - 0.86) / 0.14 : 0;
  u.uJ.x = t + ph * 3; u.uJ.y = 0.028 + sq * 0.03 + hit * 0.06;
  u.uK.set(1 + sq * 0.13 - up * 0.03 + hit * 0.3, 1 - sq * 0.17 + up * 0.07 - hit * 0.3, up * (u.size > 1 ? 0.1 : 0.24), 0);
  u.mat.emissive.copy(u.mat.color).multiplyScalar(hit * 0.75);
}
