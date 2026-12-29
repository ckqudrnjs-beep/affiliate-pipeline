/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 효과: 동물이 던지는 것(불씨·눈뭉치·낟알·잎·별·솜방울), 젤리 터짐, 한 줄 합동 빛줄기, 앉히기 먼지, 자람 반짝, 꿀 빼앗김, 화면 흔들림.
// 빛은 합동과 불씨에만 쓴다(나머지는 무광 장난감 재질) → 화면이 번들거리지 않게.
import * as THREE from 'three';
import { TIERS, slotR, walkR, baseY, WALK_W, START_A, wrapA } from './geo.js';
import { LOW } from './env.js';
import { lit } from './mats.js';

const SHOT = {
  red:    { col: 0xff8a3a, glow: 0xff7a20, size: 0.13, arc: 0.35, spark: 7, add: true },
  blue:   { col: 0xf4faff, glow: 0xcfeaff, size: 0.15, arc: 0.9, spark: 5 },
  yellow: { col: 0xf2c84b, glow: 0xffe38a, size: 0.085, arc: 0.2, spark: 3 },
  green:  { col: 0xa9d86a, glow: 0xcdee9f, size: 0.17, arc: 0.9, spark: 4, flat: true },
  purple: { col: 0xb48cf0, glow: 0xc9a8ff, size: 0.14, arc: 0.5, spark: 6, add: true },
  pink:   { col: 0xff9ec4, glow: 0xffc4dc, size: 0.14, arc: 0.6, spark: 5 },
};
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
// 바닥에 번진 빛: 네 가장자리가 모두 부드럽게 사라짐(딱딱한 네모로 보이지 않게)
let softT = null;
export function softTex() {
  if (softT) return softT; const c = document.createElement('canvas'); c.width = 128; c.height = 48; const g = c.getContext('2d'), im = g.createImageData(128, 48), sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  for (let y = 0; y < 48; y++) for (let x = 0; x < 128; x++) { const v = 1 - Math.abs((y + 0.5) / 24 - 1), u = 1 - Math.abs((x + 0.5) / 64 - 1), i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * sm(u * 4.5) * (0.62 * sm(v * 1.5) + 0.38 * sm((v - 0.45) * 2.4)); }
  g.putImageData(im, 0, 0); return (softT = new THREE.CanvasTexture(c));
}
function puffTex() {   // 솜뭉치 같은 부드러운 먼지
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (let i = 0; i < 7; i++) { const x = 32 + Math.cos(i * 0.9) * 11, y = 32 + Math.sin(i * 0.9) * 11; const gr = g.createRadialGradient(x, y, 0, x, y, 16); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  return new THREE.CanvasTexture(c);
}

// 합동 빛줄기가 닿는 곳: 길(나선 비탈) 위 부채꼴 띠. 규칙의 반폭(라디안)과 똑같은 넓이로 그려 '보이는 곳 = 맞는 곳'.
const beamGeos = {};
export function beamGeo(k, half, A = Math.PI) {
  const r = walkR(k), r0 = r - WALK_W / 2 - 0.06, r1 = r + WALK_W / 2 + 0.06, N = 16, T = Math.PI * 2, H = TIERS[k].y - baseY(k), w = wrapA(A - START_A);
  const cut = w - half < 0 ? -w : w + half > T ? T - w : null;          // 길이 한 바퀴 돌아 만나는 자리가 띠 안에 있으면 거기서 끊고 높이를 바꿈
  const key = k + ':' + half + (cut === null ? '' : ':' + cut.toFixed(3)); if (beamGeos[key]) return beamGeos[key];
  const pos = [], uv = [], idx = [], runs = cut === null ? [[-half, half, 0]] : [[-half, cut, cut < 0 ? H : 0], [cut, half, cut < 0 ? 0 : -H]];
  for (const [a0, a1, up] of runs) for (let i = 0; i <= N; i++) {
    const a = a0 + (a1 - a0) * i / N, y = H * a / T + up, u = (a + half) / (2 * half), b = pos.length / 3;
    pos.push(Math.cos(a) * r0, y, Math.sin(a) * r0, Math.cos(a) * r1, y, Math.sin(a) * r1); uv.push(u, 0, u, 1);
    if (i < N) idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return (beamGeos[key] = g);
}
// 줄 각도 A 에서 길 k 의 높이(빛띠를 놓을 자리)
export const beamY = (k, A) => baseY(k) + (TIERS[k].y - baseY(k)) * wrapA(A - START_A) / (Math.PI * 2) + 0.13;
const beamTex = {};
// 양 끝이 부드럽게 사라지는 빛띠. mark = 겨눈 자리 표시용(양 끝이 더 밝아 '여기부터 여기까지'가 보임)
export function beamMat(color, opacity = 0, mark = false) {
  const key = mark ? 'mark' : 'beam';
  if (!beamTex[key]) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 4; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 128, 0);
    const stops = mark ? [[0, 0], [0.05, 1], [0.13, 0.5], [0.87, 0.5], [0.95, 1], [1, 0]] : [[0, 0], [0.16, 1], [0.84, 1], [1, 0]];
    for (const [t, a] of stops) gr.addColorStop(t, `rgba(255,255,255,${a})`);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 4); beamTex[key] = new THREE.CanvasTexture(c);
  }
  return new THREE.MeshBasicMaterial({ color, map: beamTex[key], transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
}

export function makeFX(scene, camera) {
  const F = { list: [], shake: 0, stop: 0, punch: 0 };      // stop = 큰 합동이 꽂히는 순간 판을 아주 잠깐 멈춤(초). 화면만 멈추고 규칙 틱은 그대로라 기록과 어긋나지 않음
  const GLOW = glowTex(), PUFF = puffTex();
  const petal = new THREE.PlaneGeometry(2, 2, 4, 6); { const p = petal.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = (p.getY(i) + 1) / 2, w = 0.72 * Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.8)) ** 0.8, y = v * 2 - 1 - (v > 0.95 ? 0.22 * (1 - Math.abs(u)) : 0); p.setXYZ(i, u * w, y, 0.34 * u * u * w + 0.3 * (v - 0.5) ** 2); } petal.computeVertexNormals(); }   // 오목한 꽃잎(끝이 살짝 갈라짐)
  const geo = { petal, ball: new THREE.SphereGeometry(1, 12, 9), leaf: new THREE.CylinderGeometry(1, 1, 0.42, 14), drop: new THREE.SphereGeometry(1, 8, 6), ring: new THREE.RingGeometry(0.72, 1, 32), band: new THREE.PlaneGeometry(1, 1) };
  const mats = {}; for (const k in SHOT) mats[k] = lit(SHOT[k].add ? new THREE.MeshBasicMaterial({ color: SHOT[k].col }) : new THREE.MeshStandardMaterial({ color: SHOT[k].col, roughness: 0.9, side: THREE.DoubleSide }));
  const shared = new Set(Object.values(mats));
  const sprite = (color, size, add = true, map = GLOW) => { const s = new THREE.Sprite(lit(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }))); s.scale.setScalar(size); return s; };
  const add = (o, life, upd, parent = scene) => { parent.add(o); F.list.push({ o, life, t: 0, upd, parent }); return o; };
  const rnd = (a = 1) => (Math.random() - 0.5) * a;

  F.shot = e => {
    const K = SHOT[e.c] || SHOT.red, from = new THREE.Vector3(e.x, e.y + 0.9, e.z), to = new THREE.Vector3(e.tx, e.ty + 0.45, e.tz);
    const dur = 0.15 + from.distanceTo(to) * 0.028; let o;
    if (K.add) { o = new THREE.Group(); const core = new THREE.Mesh(geo.ball, mats[e.c]); core.scale.setScalar(K.size); o.add(core); o.add(sprite(K.glow, 0.85)); }
    else { o = new THREE.Mesh(K.flat ? geo.leaf : geo.ball, mats[e.c]); o.scale.setScalar(K.size); }
    o.position.copy(from);
    add(o, dur, (p, dt) => { o.position.lerpVectors(from, to, p); o.position.y += Math.sin(p * Math.PI) * K.arc; o.rotation.x += dt * 14; o.rotation.y += dt * 9; if (p >= 1) F.hit(e.c, to); });
  };
  F.hit = (c, at) => {
    const K = SHOT[c] || SHOT.red, n = LOW ? Math.ceil(K.spark / 2) : K.spark;
    for (let i = 0; i < n; i++) {
      const s = sprite(K.glow, K.add ? 0.5 : 0.34, !!K.add, K.add ? GLOW : PUFF); const v = new THREE.Vector3(rnd(3), Math.random() * 2.4 + 0.5, rnd(3)); s.position.copy(at);
      add(s, 0.32 + Math.random() * 0.2, (p, dt) => { v.y -= dt * 7; s.position.addScaledVector(v, dt); s.material.opacity = 1 - p; });
    }
  };
  // 젤리 터짐: 몸 색 방울이 튀어 바닥에 '철퍽' 눌어붙었다 사라짐
  F.splat = (pos, color, size = 0.5) => {
    const m = lit(new THREE.MeshStandardMaterial({ color, roughness: 0.45, transparent: true }));
    const n = Math.round((LOW ? 5 : 10) * Math.min(2, 0.7 + size));
    for (let i = 0; i < n; i++) {
      const d = new THREE.Mesh(geo.drop, m), s = size * (0.14 + Math.random() * 0.17); d.scale.setScalar(s); d.position.set(pos.x, pos.y + size * 0.7, pos.z);
      const v = new THREE.Vector3(rnd(5), 2 + Math.random() * 4, rnd(5)), floor = pos.y;
      add(d, 0.75, (p, dt) => { v.y -= dt * 16; d.position.addScaledVector(v, dt); if (d.position.y < floor + 0.04) { d.position.y = floor + 0.04; v.set(0, 0, 0); d.scale.set(s * 1.5, s * 0.28, s * 1.5); } m.opacity = 1 - Math.max(0, p - 0.6) / 0.4; });
    }
    const ring = new THREE.Mesh(geo.ring, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(pos.x, pos.y + 0.07, pos.z);
    add(ring, 0.3, p => { ring.scale.setScalar(0.3 + p * size * 2.4); ring.material.opacity = 0.6 * (1 - p); });
  };
  // 왕이 무너질 때: 길 폭을 훌쩍 넘는 두 겹 고리
  F.boom = (pos, color, r = 6) => {
    for (const [c, k, life] of [[0xfff1c4, 1, 0.6], [color, 0.66, 0.85]]) { const o = new THREE.Mesh(geo.ring, lit(new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); o.rotation.x = -Math.PI / 2; o.position.set(pos.x, pos.y + 0.6, pos.z); add(o, life, p => { const e = 1 - (1 - p) * (1 - p); o.scale.setScalar(0.6 + e * r * k); o.material.opacity = 0.95 * (1 - p); }); }
    const g = sprite(0xffd27a, r); g.position.set(pos.x, pos.y + 1, pos.z); add(g, 0.4, p => { g.scale.setScalar(r * (0.7 + p * 0.8)); g.material.opacity = 1 - p; });
  };
  // 한 줄 합동: 꼭대기에서 바깥으로, 층계를 따라 빛줄기가 번쩍 쓸고 내려가며 길마다 빛기둥이 솟는다
  F.combo = (A, c, n, light = 0xffe08a, half = n >= 3 ? 0.5 : 0.36, lv = 1) => {
    const g = new THREE.Group(); g.rotation.y = -A; scene.add(g); const big = lv >= 2, max = lv >= 3, col = new THREE.Color(light);
    const mk = (op) => lit(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const parts = [];
    for (let k = TIERS.length - 1; k >= 0; k--) {
      const delay = (TIERS.length - 1 - k) * 0.07, wr = walkR(k), y0 = baseY(k), w = max ? 3.4 : big ? 2.2 : 1.2;
      const band = new THREE.Mesh(geo.band, mk(0)); band.material.map = softTex(); band.rotation.x = -Math.PI / 2; band.scale.set(3.6, w * 1.5, 1); band.position.set(slotR(k) - 0.3, TIERS[k].y + 0.4, 0); g.add(band);
      const yb = beamY(k, A);
      const path = new THREE.Mesh(beamGeo(k, half, A), beamMat(light)); path.position.y = yb + 0.03; path.renderOrder = 4; g.add(path);
      const pil = sprite(light, 1); pil.material.opacity = 0; pil.position.set(wr, yb + 1.5, 0); g.add(pil);
      if (big) for (const sd of max ? [-1, 1, -0.5, 0.5] : [-1, 1]) { const q = sprite(light, 1), a = sd * half * 0.72; q.material.opacity = 0; q.position.set(Math.cos(a) * wr, yb + 1.3, Math.sin(a) * wr); g.add(q); parts.push({ delay: delay + 0.05 + Math.abs(sd) * 0.05, side: q }); }
      const ring = new THREE.Mesh(geo.ring, mk(0)); ring.rotation.x = -Math.PI / 2; ring.position.set(wr, yb + 0.05, 0); g.add(ring);
      parts.push({ delay, band, path, pil, ring, w });
    }
    const sparks = [];
    for (let i = 0; i < (LOW ? 10 : 22) * (big ? 1.4 : 1); i++) { const s = sprite(light, 0.35 + Math.random() * 0.5); const k = i % TIERS.length; { const a = rnd(half * 1.7); s.position.set(Math.cos(a) * (walkR(k) + rnd(1.2)), beamY(k, A) + 0.2, Math.sin(a) * (walkR(k) + rnd(1.2))); } s.userData.v = new THREE.Vector3(rnd(2) + 1.5, 3 + Math.random() * 4, rnd(2.5)); s.material.opacity = 0; g.add(s); sparks.push(s); }
    F.list.push({ o: g, life: 0.85, t: 0, parent: scene, upd: (p, dt) => {
      const t = p * 0.85;
      for (const P of parts) {
        const q = Math.min(1, Math.max(0, (t - P.delay) / 0.5)), a = q <= 0 ? 0 : q < 0.18 ? q / 0.18 : 1 - (q - 0.18) / 0.82;
        if (P.side) { P.side.material.opacity = a * 0.9; P.side.scale.set((max ? 2.6 : 2) * (0.6 + q * 0.5), (max ? 6 : 4.4) * (0.4 + q), 1); continue; }
        P.band.material.opacity = 0.9 * a; P.path.material.opacity = 0.95 * a;
        P.pil.material.opacity = a; P.pil.scale.set((max ? 3.6 : big ? 2.6 : 1.6) * (0.6 + q * 0.6), (max ? 9 : big ? 6.5 : 3.6) * (0.4 + q), 1);
        P.ring.material.opacity = 0.8 * (1 - q) * (q > 0 ? 1 : 0); P.ring.scale.setScalar(0.4 + q * (big ? 3.4 : 2.4));
      }
      for (const s of sparks) { const v = s.userData.v; if (t < 0.1) continue; v.y -= dt * 10; s.position.addScaledVector(v, dt); s.material.opacity = Math.max(0, 1 - p * 1.1); }
    } });
    F.shake = Math.max(F.shake, big ? 0.5 : 0.25);
  };
  // 앉힐 때 폭신한 솜먼지
  F.puff = (pos, color = 0xfff3dc) => {
    for (let i = 0; i < (LOW ? 4 : 7); i++) { const s = sprite(i % 2 ? color : 0xfff6e6, 0.7, false, PUFF); const a = i / 7 * Math.PI * 2, v = new THREE.Vector3(Math.cos(a) * 1.6, 0.5 + Math.random() * 0.6, Math.sin(a) * 1.6); s.position.set(pos.x, pos.y + 0.15, pos.z); add(s, 0.45, (p, dt) => { s.position.addScaledVector(v, dt * (1 - p)); s.scale.setScalar(0.7 + p * 0.9); s.material.opacity = 0.85 * (1 - p); }); }
  };
  // 자랐을 때: 고리 + 위로 솟는 반짝이
  F.lvup = (pos, color = 0xffe08a) => {
    const ring = new THREE.Mesh(geo.ring, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); ring.rotation.x = -Math.PI / 2; ring.position.set(pos.x, pos.y + 0.1, pos.z);
    add(ring, 0.6, p => { ring.scale.setScalar(0.5 + p * 2.2); ring.material.opacity = 1 - p; });
    for (let i = 0; i < (LOW ? 5 : 9); i++) { const s = sprite(color, 0.3 + Math.random() * 0.25); s.position.set(pos.x + rnd(1.2), pos.y + 0.3 + Math.random(), pos.z + rnd(1.2)); const sp = 1.5 + Math.random() * 2; add(s, 0.7 + Math.random() * 0.3, (p, dt) => { s.position.y += sp * dt; s.material.opacity = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8; }); }
  };
  // 합동에 맞은 말랑이가 탑 바깥으로 포물선을 그리며 튕겨 날아가다 터짐
  F.fling = (pos, color, size, lv) => {
    const m = lit(new THREE.MeshStandardMaterial({ color, roughness: 0.4, transparent: true })), d = new THREE.Mesh(geo.ball, m), L = Math.hypot(pos.x, pos.z) || 1, sp = 5 + lv * 2.2 + Math.random() * 3;
    const v = new THREE.Vector3(pos.x / L * sp + rnd(3), 6.5 + lv * 1.3 + Math.random() * 2.5, pos.z / L * sp + rnd(3)), w = rnd(16); d.position.set(pos.x, pos.y + size * 0.6, pos.z); d.castShadow = false;
    add(d, 0.85, (p, dt) => { v.y -= dt * 19; d.position.addScaledVector(v, dt); d.rotation.x += w * dt; d.rotation.z += w * 0.7 * dt; const q = 1 + Math.sin(p * 26) * 0.16 * (1 - p); d.scale.set(size * 0.8 * q, size * 0.66 / q, size * 0.8 * q); m.opacity = p > 0.8 ? (1 - p) / 0.2 : 1; });
  };
  // 완주: 꿀단지에서 꿀빛이 솟고, 꽃잎이 탑 위로 천천히 내려앉음
  F.party = pot => {
    for (const [w, h, life] of [[3.4, 13, 3.2], [1.5, 10, 2.8]]) { const s = sprite(0xffc45a, 1); s.position.set(pot.x, pot.y + 3.4, pot.z); add(s, life, p => { const a = Math.min(1, p * 7) * (1 - p) ** 0.7; s.material.opacity = a * 0.85; s.scale.set(w * (0.6 + p * 0.5), h * (0.35 + 0.65 * Math.min(1, p * 5)), 1); }); }
    const PM = [0xf3a3b6, 0xffcf6b, 0xf7c3cd, 0xe27f95].map(c => lit(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }))), N = LOW ? 60 : 130;
    for (let i = 0; i < N; i++) {
      const o = new THREE.Mesh(geo.petal, PM[i % 4]), s = 0.24 + Math.random() * 0.16, a = Math.random() * 6.283, r = 1 + Math.sqrt(Math.random()) * 9.5, x = pot.x + Math.cos(a) * r, z = pot.z + Math.sin(a) * r, y0 = pot.y + 2.4, top = 3 + Math.random() * 4, w = 2 + Math.random() * 3, ph = Math.random() * 6, lag = Math.random() * 0.22;
      o.scale.setScalar(0.001);
      add(o, 4 + Math.random() * 1.2, (p, dt) => { const q = Math.max(0, (p - lag) / (1 - lag)), u = 1 - (1 - Math.min(1, q * 2.6)) ** 3; o.position.set(pot.x + (x - pot.x) * u + Math.sin(q * w * 3 + ph) * 0.4, y0 + top * u - q * q * (top + r * 0.62 + 2.6), pot.z + (z - pot.z) * u); o.rotation.x += dt * w; o.rotation.z += dt * w * 0.7; const k = q <= 0 ? 0.001 : s * Math.min(1, q * 12) * (p > 0.9 ? (1 - p) * 10 : 1) + 0.001; o.scale.set(k * 1.3, k * 0.35, k); });
    }
  };
  // 되찾은 꿀: 잡힌 자리에서 꿀단지로 방울이 날아 들어감
  F.save = (from, potPos, n) => {
    const m = lit(new THREE.MeshStandardMaterial({ color: 0xf2a614, roughness: 0.35, emissive: 0xc85f00, emissiveIntensity: 0.4 })), a = new THREE.Vector3(from.x, from.y + 0.8, from.z), b = potPos.clone().setY(potPos.y + 1.6);
    for (let i = 0; i < Math.min(6, 2 + n); i++) {
      const d = new THREE.Mesh(geo.drop, m), off = new THREE.Vector3(rnd(1.4), rnd(0.8), rnd(1.4)), lag = i * 0.09; d.scale.setScalar(0.001);
      add(d, 0.95, p => { const q = Math.max(0, Math.min(1, (p - lag) / (1 - lag * 1.1))), e = q * q * (3 - 2 * q); d.position.lerpVectors(a, b, e).addScaledVector(off, Math.sin(e * Math.PI)); d.position.y += Math.sin(e * Math.PI) * 3; d.scale.setScalar(q <= 0 || q >= 1 ? 0.001 : 0.3 + 0.14 * Math.sin(q * Math.PI)); });
    }
    // 단지에 닿는 순간 꿀빛 고리가 퍼짐 → 어디로 돌아갔는지 보이게
    const ring = new THREE.Mesh(geo.ring, lit(new THREE.MeshBasicMaterial({ color: 0xffd873, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); ring.rotation.x = -Math.PI / 2; ring.position.copy(b);
    add(ring, 1.4, p => { const q = Math.max(0, (p - 0.5) / 0.5); ring.scale.setScalar(0.8 + q * 3.2); ring.material.opacity = q ? 0.95 * (1 - q) : 0; });
    const gl = sprite(0xffc34a, 3); gl.position.copy(b); add(gl, 1.4, p => { const q = Math.max(0, (p - 0.48) / 0.52); gl.scale.setScalar(2.4 + q * 3); gl.material.opacity = q ? 0.9 * (1 - q) : 0; });
  };
  F.steal = potPos => {
    for (let i = 0; i < 7; i++) { const d = new THREE.Mesh(geo.drop, lit(new THREE.MeshStandardMaterial({ color: 0xf2a614, roughness: 0.35, transparent: true }))); d.scale.setScalar(0.12 + Math.random() * 0.08); d.position.copy(potPos).add(new THREE.Vector3(0, 1.3, 0)); const v = new THREE.Vector3(rnd(4), 3 + Math.random() * 2.5, rnd(4)); add(d, 0.8, (p, dt) => { v.y -= dt * 10; d.position.addScaledVector(v, dt); d.material.opacity = 1 - Math.max(0, p - 0.6) / 0.4; }); }
    F.shake = Math.max(F.shake, 0.4);
  };
  // 여는 화면 뒤에서 한 번 그려 둘 것들: 효과마다 재질 하나씩. 재질을 버리지 않고 들고 있어야 셰이더가 남아, 판 중에 처음 쓸 때 멈칫하지 않는다
  F.samples = () => {
    const g = new THREE.Group(), put = (geom, m) => g.add(new THREE.Mesh(geom, m)), bm = o => new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false }, o));
    for (const k in mats) put(geo.ball, mats[k]); put(geo.drop, lit(new THREE.MeshStandardMaterial({ roughness: 0.45, transparent: true }))); put(geo.ring, bm({}));
    put(geo.band, lit(bm({ side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))); put(geo.band, lit(bm({ side: THREE.DoubleSide, blending: THREE.AdditiveBlending, map: softTex() })));
    put(geo.band, beamMat(0xffffff, 0.01)); g.add(sprite(0xffffff, 1), sprite(0xffffff, 1, false, PUFF)); return g;
  };
  const off = f => { (f.parent || scene).remove(f.o); f.o.traverse(x => { if (x.material && !shared.has(x.material)) x.material.dispose(); }); };
  F.clear = () => { F.list.forEach(off); F.list.length = 0; F.shake = 0; };   // 새 판·첫 화면: 앞 판의 잔치·불꽃을 안 끌고 감
  F.update = dt => {
    for (let i = F.list.length - 1; i >= 0; i--) {
      const f = F.list[i]; f.t += dt; const p = Math.min(1, f.t / f.life); f.upd && f.upd(p, dt);
      if (p >= 1) { off(f); F.list.splice(i, 1); }
    }
    F.shake = Math.max(0, F.shake - dt * 1.7);
  };
  return F;
}
