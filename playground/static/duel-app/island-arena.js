/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 4차(12/19): 결투장 새 맵 2종(학교 옥상 · 목욕탕) 3D 그리기(island-world.js build 가 world.arena 이면 여기로 넘김).
// 새 이미지 파일 없음: 기존 CC0 tex/town PBR 텍스처(diffuse·normal·ARM) + 절차적 법선맵·타일·벽화·잎 아틀라스 + GB 정점 병합으로
// 소금장터 수준 재질감·접지 그늘·건축 디테일을 구현하면서 삼각형·그리기 호출을 가볍게 유지(폰 성능 보호).
window.ISLE_ARENA = (() => {
  "use strict";
  let THREE;
  const texCache = {};

  // ───────── 공통 유틸 ─────────
  function cvs(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    return c;
  }

  function cTex(w, h, draw, repX, repY, srgb = true) {
    const c = cvs(w, h, draw);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repX) t.repeat.set(repX, repY || repX);
    t.anisotropy = 4;
    return t;
  }

  // 높이 캔버스 → 탄젠트 법선맵(타일 줄눈·스테인리스 띠·루버 요철)
  function heightToNormal(heightCanvas, strength = 2.4, repX = 1, repY = 1) {
    const w = heightCanvas.width, h = heightCanvas.height;
    const src = heightCanvas.getContext("2d").getImageData(0, 0, w, h).data;
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const ctx = out.getContext("2d"), dst = ctx.createImageData(w, h), d = dst.data;
    const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
        const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
        let nx = -dx, ny = dy, nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * w + x) * 4;
        d[idx] = ((nx * inv * 0.5 + 0.5) * 255) | 0;
        d[idx + 1] = ((ny * inv * 0.5 + 0.5) * 255) | 0;
        d[idx + 2] = ((nz * inv * 0.5 + 0.5) * 255) | 0;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(dst, 0, 0);
    const t = new THREE.CanvasTexture(out);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.anisotropy = 4;
    return t;
  }

  // 기존 CC0 tex/town PBR 텍스처 로더 (island-town.js 와 동일 자산 재사용)
  function loadTownTex(name, kind, tier, srgb) {
    const sz = kind === "r" ? "512" : (tier >= 1024 ? "1k" : "512");
    const key = name + "_" + kind + "_" + tier;
    if (texCache[key]) return texCache[key];
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = tier >= 1024 ? 8 : 2;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => {
      if (tier < 512) {
        const c = document.createElement("canvas"); c.width = c.height = 256;
        c.getContext("2d").drawImage(img, 0, 0, 256, 256);
        t.image = c;
      } else t.image = img;
      t.needsUpdate = true;
    };
    img.src = "tex/town/" + name + "_" + kind + "_" + sz + ".jpg?v=20261216";
    return (texCache[key] = t);
  }

  function hex(s) {
    const n = parseInt(s.slice(1), 16);
    const lin = v => Math.pow(v / 255, 2.2);
    return [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
  }
  function tint(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }

  // ───────── 정점 병합 빌더(GB): 월드 스케일 UV + 꼭짓점 AO로 텍스처 늘어짐·드로우콜 동시 해결 ─────────
  function GB() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0; }
  GB.prototype.tri4 = function (P, N, U, C) {
    const v = this.v;
    for (let k = 0; k < 4; k++) {
      const p = P[k];
      this.p.push(p[0], p[1], p[2]);
      this.n.push(N[0], N[1], N[2]);
      this.u.push(U[k][0], U[k][1]);
      const c = C[k] && C[k].length ? C[k] : C;
      this.c.push(c[0], c[1], c[2]);
    }
    this.i.push(v, v + 1, v + 2, v, v + 2, v + 3);
    this.v += 4;
  };
  GB.prototype.geo = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.v > 65000 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  function face(g, P, tile, col, o) {
    const n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0])));
    const U = [];
    if (o && o.unit) {
      const a = o.unit; U.push([0, 0], [a[0], 0], [a[0], a[1]], [0, a[1]]);
    } else if (o && o.uvr) {
      const r = o.uvr; U.push([r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]);
    } else if (Math.abs(n[1]) < 0.7) {
      const tx = n[2], tz = -n[0], tl = Math.hypot(tx, tz) || 1;
      for (const p of P) U.push([(p[0] * tx + p[2] * tz) / tl / tile + (o && o.uo || 0), (p[1] - (o && o.y0 || 0)) / tile]);
    } else {
      const ax = o && o.ax || [1, 0], az = [-ax[1], ax[0]];
      for (const p of P) U.push([(p[0] * ax[0] + p[2] * ax[1]) / tile, (p[0] * az[0] + p[2] * az[1]) / tile]);
    }
    let C = col;
    if (o && o.vc) C = P.map(p => o.vc(p, col));
    else if (o && o.ao != null && Math.abs(n[1]) < 0.7) {
      const k = o.aoK || 0.70;
      C = P.map(p => p[1] < o.ao + 0.08 ? [col[0] * k, col[1] * k, col[2] * k] : col);
    }
    g.tri4(P, n, U, C);
  }

  function box(g, cx, cy, cz, hx, hy, hz, rot, tile, col, o = {}) {
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
    const W = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const sk = o.skip || "", ax = [c, -s];
    const F = (key, pts) => { if (sk.includes(key)) return; face(g, pts, tile, o.cols && o.cols[key] || col, Object.assign({}, o, { ax: o.ax || ax })); };
    F("+z", [W(-hx, -hy, hz), W(hx, -hy, hz), W(hx, hy, hz), W(-hx, hy, hz)]);
    F("-z", [W(hx, -hy, -hz), W(-hx, -hy, -hz), W(-hx, hy, -hz), W(hx, hy, -hz)]);
    F("+x", [W(hx, -hy, hz), W(hx, -hy, -hz), W(hx, hy, -hz), W(hx, hy, hz)]);
    F("-x", [W(-hx, -hy, -hz), W(-hx, -hy, hz), W(-hx, hy, hz), W(-hx, hy, -hz)]);
    F("+y", [W(-hx, hy, hz), W(hx, hy, hz), W(hx, hy, -hz), W(-hx, hy, -hz)]);
    F("-y", [W(-hx, -hy, -hz), W(hx, -hy, -hz), W(hx, -hy, hz), W(-hx, -hy, hz)]);
  }

  function cyl(g, cx, y0, cz, r, h, seg, col, tile, o = {}) {
    const rTop = o.rTop != null ? o.rTop : r;
    const uMul = o.uMul || 2;
    const aoK = o.aoK || 0.76;
    const botCol = o.ao ? tint(col, aoK) : col;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const ca0 = Math.cos(a0), sa0 = Math.sin(a0), ca1 = Math.cos(a1), sa1 = Math.sin(a1);
      const p0 = [cx + ca0 * r, y0, cz + sa0 * r], p1 = [cx + ca1 * r, y0, cz + sa1 * r];
      const q0 = [cx + ca0 * rTop, y0 + h, cz + sa0 * rTop], q1 = [cx + ca1 * rTop, y0 + h, cz + sa1 * rTop];
      const n0 = [ca0, 0, sa0], n1 = [ca1, 0, sa1];
      const v = g.v;
      const verts = [
        [p1, n1, [(i + 1) / seg * uMul, 0], botCol],
        [p0, n0, [i / seg * uMul, 0], botCol],
        [q0, n0, [i / seg * uMul, h / tile], col],
        [q1, n1, [(i + 1) / seg * uMul, h / tile], col],
      ];
      for (const [pt, nn, uu, cc] of verts) { g.p.push(...pt); g.n.push(...nn); g.u.push(...uu); g.c.push(...cc); }
      g.i.push(v, v + 1, v + 2, v, v + 2, v + 3); g.v += 4;
      if (!o.openTop && rTop > 0.001) {
        const v2 = g.v, top = y0 + h;
        for (const pt of [[cx, top, cz], q1, q0]) { g.p.push(...pt); g.n.push(0, 1, 0); g.u.push(pt[0] / tile, pt[2] / tile); g.c.push(...col); }
        g.i.push(v2, v2 + 1, v2 + 2); g.v += 3;
      }
      if (o.capBot && r > 0.001) {
        const v3 = g.v;
        for (const pt of [[cx, y0, cz], p0, p1]) { g.p.push(...pt); g.n.push(0, -1, 0); g.u.push(pt[0] / tile, pt[2] / tile); g.c.push(...botCol); }
        g.i.push(v3, v3 + 1, v3 + 2); g.v += 3;
      }
    }
  }

  // 두 점 사이 막대(파이프·대각 보강재·사다리 가로대·난간)
  function rod(g, ax, ay, az, bx, by, bz, r, col) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let px, py, pz;
    if (Math.abs(uy) < 0.9) { px = -uz; py = 0; pz = ux; } else { px = 1; py = 0; pz = 0; }
    const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
    const qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const ring = (x, y, z) => dirs.map(([dc, ds]) => [x + (px * dc + qx * ds) * r, y + (py * dc + qy * ds) * r, z + (pz * dc + qz * ds) * r]);
    const A = ring(ax, ay, az), B = ring(bx, by, bz);
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      face(g, [A[k], A[k2], B[k2], B[k]], 1, col, { unit: [1, len] });
    }
  }

  // 실외기 팬(어두운 원 + 3날개 + 원형 망살 — island-town.js 와 동일 디테일)
  function fanFace(g, cx, cy, cz, rot, r) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const W = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const n = [s, 0, c], seg = 14, dk = hex("#1f2428"), v = g.v;
    g.p.push(...W(0, 0, 0)); g.n.push(...n); g.u.push(0.5, 0.5); g.c.push(...dk);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2;
      g.p.push(...W(Math.cos(a) * r, Math.sin(a) * r, 0)); g.n.push(...n); g.u.push(0.5, 0.5); g.c.push(...dk);
    }
    for (let i = 0; i < seg; i++) g.i.push(v, v + 1 + i, v + 2 + i);
    g.v += seg + 2;
    const hub = hex("#454b52");
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI * 2 + 0.35;
      const q = W(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44, 0.012);
      box(g, q[0], q[1], q[2], r * 0.4, 0.045, 0.008, rot, 1, hub, { skip: "-z" });
    }
    const gr = hex("#b4bcc2");
    for (let k = -3; k <= 3; k++) {
      const span = r * Math.sqrt(Math.max(0.05, 1 - (k / 3.55) ** 2));
      const q = W(0, k * r / 3.4, 0.026);
      box(g, q[0], q[1], q[2], span, 0.009, 0.008, rot, 1, gr, {});
    }
  }

  // 접지 그늘 띠(바닥에 닿는 벽·소품 밑동 음영)
  function contactStrip(g, ax, az, bx, bz, y, w, nx, nz) {
    const col = [1, 1, 1];
    g.tri4(
      [[ax, y, az], [bx, y, bz], [bx + nx * w, y, bz + nz * w], [ax + nx * w, y, az + nz * w]],
      [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], col
    );
  }
  function contactBox(g, cx, cz, hx, hz, y, w = 0.45) {
    contactStrip(g, cx - hx, cz + hz, cx + hx, cz + hz, y, w, 0, 1);
    contactStrip(g, cx + hx, cz - hz, cx - hx, cz - hz, y, w, 0, -1);
    contactStrip(g, cx + hx, cz + hz, cx + hx, cz - hz, y, w, 1, 0);
    contactStrip(g, cx - hx, cz - hz, cx - hx, cz + hz, y, w, -1, 0);
  }

  // 화분 관목(12/23): 섬 나무와 같은 잎(실제 잎 사진으로 엮은 가지 무늬, island-world.js LU 칸). 어두운 막힌 속심 + 사방으로 덮는 가지 카드 → 예전 7장 교차 카드와 같은 자리·높이를 더 촘촘히 가림
  function shrubCards(g, cx, y0, cz, rx, ry, rz, seed, LU, mobile) {
    const R = window.ISLE_SIM && window.ISLE_SIM.rng ? window.ISLE_SIM.rng(seed) : () => 0.5;
    const cy = y0 + ry * 0.72, tone = 0.9 + R() * 0.2, warm = 0.94 + R() * 0.16, U0 = LU.core[0], UK = LU.core[1] - LU.core[0];
    const col = (q, k) => { const h = Math.max(0, Math.min(1, (q[1] - y0) / (ry * 1.9))), o = Math.min(1, Math.hypot((q[0] - cx) / rx, (q[1] - cy) / ry, (q[2] - cz) / rz)), b = k * tone * (0.36 + 0.44 * h + 0.30 * o * h); return [0.135 * b * warm, 0.222 * b, 0.066 * b]; };
    // 속심: 아래가 좁은 여섯 모 덤불
    const ring = (y, k) => { const o = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, j = k * (0.9 + R() * 0.2); o.push([cx + Math.cos(a) * rx * j, y, cz + Math.sin(a) * rz * j]); } return o; };
    const rs = [ring(y0, 0.60), ring(cy, 0.74), ring(cy + ry * 0.62, 0.42)], v0 = R() * 3;
    for (let s = 0; s < 2; s++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, P = [rs[s][j], rs[s][i], rs[s + 1][i], rs[s + 1][j]], a = (i + 0.5) / 6 * Math.PI * 2 + 0.3, u = i / 6 * 0.6;
      g.tri4(P, norm([Math.cos(a), 0.3 + s * 0.6, Math.sin(a)]), [[U0 + (u + 0.36) * UK, v0 + s * 0.08], [U0 + u * UK, v0 + s * 0.08], [U0 + u * UK, v0 + 0.07 + s * 0.08], [U0 + (u + 0.36) * UK, v0 + 0.07 + s * 0.08]], P.map(q => col(q, 0.55))); }
    { const q = rs[2], c = q.map(p => col(p, 0.6)), uv = p => [U0 + UK * (0.5 + (p[0] - cx) / rx * 0.5), v0 + (p[2] - cz) / 5.4]; for (const [a, b, d, e] of [[5, 2, 1, 0], [5, 4, 3, 2]]) g.tri4([q[a], q[b], q[d], q[e]], [0, 1, 0], [uv(q[a]), uv(q[b]), uv(q[d]), uv(q[e])], [c[a], c[b], c[d], c[e]]); }
    // 겉: 고르게 두른 가지 카드(셋 중 하나는 밖으로 삐져나옴)
    const n = mobile ? 14 : 34, hs0 = Math.min(rx, ry * 1.3) * (mobile ? 0.62 : 0.44);
    for (let j = 0; j < n; j++) {
      const yy = 1 - 1.55 * (j + 0.5) / n, an = j * 2.39996 + R() * 0.6, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), d = [Math.cos(an) * rr, yy, Math.sin(an) * rr], out = j % 3 === 1, rad = out ? 0.92 + R() * 0.14 : 0.74 + R() * 0.2;
      const c = [cx + d[0] * rx * rad, Math.max(y0 + 0.06, cy + d[1] * ry * rad), cz + d[2] * rz * rad], t = norm(cross([R() - 0.5, R() - 0.5, R() - 0.5], d)), f = norm(out ? [t[0] + d[0] * 0.3, t[1] + d[1] * 0.3, t[2] + d[2] * 0.3] : [d[0] + t[0] * 0.6, d[1] + t[1] * 0.6, d[2] + t[2] * 0.6]);
      const a = norm(cross(f, out ? d : t)), b = cross(f, a), hs = hs0 * (0.75 + R() * 0.5), row = R() < 0.55 ? 1 : 0, k = 0.86 + R() * 0.3, P = [], U = [];
      for (let i = 0; i < 4; i++) { const sa = i === 0 || i === 3 ? -1 : 1, sb = i < 2 ? -1 : 1, bd = (i % 2 ? -0.3 : 0.08) * hs; P.push([0, 1, 2].map(m => c[m] + (a[m] * sa + b[m] * sb) * hs + f[m] * bd)); U.push([0.375 + (sa < 0 ? 0.004 : 0.996) * 0.3125, (row + (sb < 0 ? 0.008 : 0.992)) / 3]); }
      g.tri4(P, norm([d[0] * 0.8, d[1] * 0.7 + 0.35, d[2] * 0.8]), U, P.map(q => col(q, k)));
    }
  }

  // ───────── 공통 절차적 텍스처 ─────────
  function stripTex() {
    return cTex(4, 64, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.35, "rgba(255,255,255,0.42)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
    }, 1, 1, false);
  }
  function radialTex() {
    return cTex(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.42, "rgba(255,255,255,0.42)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }, 1, 1, false);
  }
  // 가로로 눕힌 두루마리(체육 매트, 12/24 '밑이 각진 통'): 바닥에 눌린 둥근 몸(24각) + 둥근 모서리 + 끝의 감긴 겹(나선 두께) + 끝자락 턱 + 묶은 띠 둘
  function xroll(g, x0, x1, y, z, r, col, lod) {
    const n = lod ? 12 : 26; if (x1 < x0) { const t = x0; x0 = x1; x1 = t; }
    const bev = lod ? 0 : 0.022, floor = y - r + 0.006, V = (a, k) => { const yy = y + Math.sin(a) * r * k, sag = Math.max(0, floor + (1 - k) * r - yy); return [Math.max(yy, floor + (1 - k) * r * 0.9), z + Math.cos(a) * (r * k + sag * 0.5)]; };
    const nrm = a => [0, Math.sin(a), Math.cos(a)], shade = a => 0.62 + 0.38 * Math.max(0, Math.sin(a) * 0.5 + 0.5), Z4 = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const quad = (P, N, C) => { const v = g.v, f = cross(sub(P[1], P[0]), sub(P[2], P[0])), m = [0, 1, 2].map(k => N[0][k] + N[1][k] + N[2][k]); const od = f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0 ? [3, 2, 1, 0] : [0, 1, 2, 3]; for (const k of od) { g.p.push(...P[k]); g.n.push(...N[k]); g.u.push(...Z4[k]); g.c.push(...C[k]); } g.i.push(v, v + 1, v + 2, v, v + 2, v + 3); g.v += 4; };
    const spiral = lod ? [[0.12, 0.55, 0.5], [0.55, 1, 0.8]] : [[0.05, 0.2, 0.28], [0.2, 0.29, 0.8], [0.29, 0.33, 0.32], [0.33, 0.47, 0.85], [0.47, 0.51, 0.34], [0.51, 0.66, 0.88], [0.66, 0.70, 0.36], [0.70, 0.86, 0.9]];
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, A = V(a, 1), D = V(b, 1), na = nrm(a), nb = nrm(b), ca = tint(col, shade(a)), cb = tint(col, shade(b));
      quad([[x0 + bev, ...A], [x1 - bev, ...A], [x1 - bev, ...D], [x0 + bev, ...D]], [na, na, nb, nb], [ca, ca, cb, cb]);
      for (const [xe, d] of [[x0, -1], [x1, 1]]) {
        if (bev) { const Ai = V(a, 0.86), Di = V(b, 0.86), t = q => norm([d * 0.9, q[1] * 0.6, q[2] * 0.6]); quad([[xe - d * bev, ...A], [xe - d * bev, ...D], [xe, ...Di], [xe, ...Ai]], [t(na), t(nb), t(nb), t(na)], [ca, cb, tint(cb, 0.92), tint(ca, 0.92)]); }
        for (const [q0, q1, c] of spiral) { const off = (q, t) => Math.max(0.03, q - (lod ? 0 : 0.17 * t / 6.2832)), P = [[xe, ...V(a, off(q0, a))], [xe, ...V(a, off(q1, a))], [xe, ...V(b, off(q1, b))], [xe, ...V(b, off(q0, b))]], N = [d, 0, 0], cc = c < 0.5 ? tint(col, c * 0.55) : tint([col[0] * 0.7 + 0.12, col[1] * 0.7 + 0.115, col[2] * 0.7 + 0.1], c * 0.8); quad(P, [N, N, N, N], [cc, cc, cc, cc]); }
      }
    }
    // 끝자락(겉에 붙은 마지막 겹의 턱) + 띠 + 버클
    if (!lod) { const a = 0.95, A = V(a, 1.0), n1 = nrm(a), t = [0, Math.cos(a), -Math.sin(a)], e = 0.013, P = [[x0 + bev, A[0] + n1[1] * e, A[1] + n1[2] * e], [x1 - bev, A[0] + n1[1] * e, A[1] + n1[2] * e]], w = 0.05; quad([P[0], P[1], [P[1][0], P[1][1] + t[1] * w, P[1][2] + t[2] * w], [P[0][0], P[0][1] + t[1] * w, P[0][2] + t[2] * w]], [n1, n1, n1, n1], [col, col, col, col].map(c => tint(c, 1.12))); quad([P[0], P[1], [P[1][0], A[0], A[1]], [P[0][0], A[0], A[1]]], [0, 1, 2, 3].map(() => [0, -t[1], -t[2]]), [0, 1, 2, 3].map(() => tint(col, 0.35))); }
    for (const f of lod ? [0.3, 0.7] : [0.22, 0.78]) { const xb = x0 + (x1 - x0) * f, m = lod ? 8 : 20; for (let k = 0; k < m; k++) { const a = k / m * 6.2832, b = (k + 1) / m * 6.2832, A = V(a, 1), D = V(b, 1), na = nrm(a), nb = nrm(b), o = (q, w) => [q[0] + w[1] * 0.006, q[1] + w[2] * 0.006], c = tint(hex("#4a4438"), shade(a)); quad([[xb - 0.022, ...o(A, na)], [xb + 0.022, ...o(A, na)], [xb + 0.022, ...o(D, nb)], [xb - 0.022, ...o(D, nb)]], [na, na, nb, nb], [c, c, c, c]); } }
  }
  // 난간에 비스듬히 세운 접이 매트(두께 6cm, 가운데 접힌 골 · 가장자리 파이핑 · 손잡이 끈). 벽면 zw 에서 바깥(q)으로 0.3m 안
  function leanMat(g, x, w, h, G, zw, q, col, th) {
    const b = 0.21, t = 0.05, P = (lx, y, o) => { const k = y / h; return [x + lx, G + y + o * 0.16, zw + q * (0.012 + (b - t) * (1 - k) + t * 0.4 + o)]; }, DKC = tint(col, 0.55), PIP = [col[0] * 0.5 + 0.16, col[1] * 0.5 + 0.155, col[2] * 0.5 + 0.14];
    const F4 = (Q, c, vc) => { const n = cross(sub(Q[1], Q[0]), sub(Q[2], Q[0])); face(g, (n[2] * q + n[1] * 0.4 < 0) ? Q.slice().reverse() : Q, 1, c, { unit: [1, 1], vc }); };
    const vc = (p, c) => tint(c, 0.62 + 0.38 * Math.min(1, (p[1] - G) / (h * 0.7)));
    for (const s of [-1, 1]) { F4([P(s * w, 0.012, th), P(s * 0.012, 0.012, th), P(s * 0.012, h - 0.012, th), P(s * w, h - 0.012, th)], col, vc);   // 두 짝 앞면
      F4([P(s * 0.012, 0.012, th), P(0, 0.012, th * 0.55), P(0, h - 0.012, th * 0.55), P(s * 0.012, h - 0.012, th)], DKC);
      const e = [P(s * w, 0, 0), P(s * w, 0, th), P(s * w, h, th), P(s * w, h, 0)]; face(g, e, 1, DKC, { unit: [1, 1] }); face(g, e.slice().reverse(), 1, DKC, { unit: [1, 1] });
      F4([P(s * w, 0, th + 0.003), P(s * (w - 0.02), 0, th + 0.003), P(s * (w - 0.02), h, th + 0.003), P(s * w, h, th + 0.003)], PIP, vc);
      F4([P(s * (w * 0.5 + 0.11), h * 0.56, th + 0.006), P(s * (w * 0.5 - 0.11), h * 0.56, th + 0.006), P(s * (w * 0.5 - 0.11), h * 0.56 + 0.028, th + 0.006), P(s * (w * 0.5 + 0.11), h * 0.56 + 0.028, th + 0.006)], tint(PIP, 0.7)); }
    F4([P(-w, h - 0.02, th + 0.003), P(w, h - 0.02, th + 0.003), P(w, h, th + 0.003), P(-w, h, th + 0.003)], PIP); F4([P(-w, 0, th + 0.003), P(w, 0, th + 0.003), P(w, 0.02, th + 0.003), P(-w, 0.02, th + 0.003)], tint(PIP, 0.6));
    { const e = [P(-w, h, th), P(w, h, th), P(w, h, 0), P(-w, h, 0)]; face(g, q > 0 ? e : e.reverse(), 1, tint(col, 1.1), { unit: [1, 1] }); }
  }
  // 공(축구공 = 흰 바탕 검은 조각 · 농구공 = 주황 바탕 검은 줄). 꼭짓점 색만
  function ball(g, x, y, z, r, kind, lod) {
    const nu = lod ? 10 : 20, nv = lod ? 7 : 14, PH = (1 + Math.sqrt(5)) / 2, IC = []; for (const a of [-1, 1]) for (const b of [-PH, PH]) IC.push(norm([0, a, b]), norm([a, b, 0]), norm([b, 0, a]));
    const colr = d => { if (kind) { const w = 0.075, on = Math.abs(d[0]) < w || Math.abs(d[1]) < w || Math.abs(Math.abs(d[2] * 0.95 + d[0] * d[0] * 0.5) - 0.55) < w; return on ? hex("#2a1c14") : hex("#84583c"); } let m = 0; for (const c of IC) m = Math.max(m, c[0] * d[0] + c[1] * d[1] + c[2] * d[2]); return m > 0.945 ? hex("#26282a") : hex("#d4d2ca"); };
    const v0 = g.v; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv * Math.PI, a = i / nu * 6.2832, d = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)], c = tint(colr(d), 0.6 + 0.4 * (d[1] * 0.5 + 0.5)); g.p.push(x + d[0] * r, y + d[1] * r, z + d[2] * r); g.n.push(...d); g.u.push(0, 0); g.c.push(...c); g.v++; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = v0 + j * (nu + 1) + i, b = a + nu + 1; g.i.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  // 스티로폼 텃밭 상자(가운데 x,z · 반폭 hx,hz): 위가 넓은 벽 네 장(두께가 보이는 테 + 모서리 깎임) + 안쪽 벽 + 흙(가운데 불룩) + 이 빠진 자국
  function foamBox(g, gs, x, z, G, hx, hz, h, col, soil, lod) {
    const t = 0.028, sl = 0.93, bv = lod ? 0 : 0.03, ringP = (sx, sz, y, b) => b ? [[-sx + b, -sz], [sx - b, -sz], [sx, -sz + b], [sx, sz - b], [sx - b, sz], [-sx + b, sz], [-sx, sz - b], [-sx, -sz + b]].map(([a, c]) => [x + a, y, z + c]) : [[-sx, -sz], [sx, -sz], [sx, sz], [-sx, sz]].map(([a, c]) => [x + a, y, z + c]);
    const R = [ringP(hx * sl, hz * sl, G, bv), ringP(hx * 0.985, hz * 0.985, G + h - 0.055, bv), ringP(hx, hz, G + h - 0.05, bv), ringP(hx, hz, G + h, bv), ringP(hx - t, hz - t, G + h, bv), ringP(hx - t - 0.008, hz - t - 0.008, G + h - 0.045, bv)], K = [[0.50, 0.92], [0.55, 0.6], [0.95, 1], [1.06, 1.06], [0.78, 0.5]];
    for (let s = 0; s < R.length - 1; s++) for (let i = 0, n = R[s].length; i < n; i++) { const j = (i + 1) % n, P = [R[s][j], R[s][i], R[s + 1][i], R[s + 1][j]], d = 0.94 + 0.1 * (((i * 37 + s * 17 + Math.round(z * 13)) % 7 + 7) % 7) / 7, c0 = tint(col, K[s][0] * d), c1 = tint(col, K[s][1] * d); g.tri4(P, norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), [[0, 0], [1, 0], [1, 1], [0, 1]], [c0, c0, c1, c1]); }
    const a = hx - t - 0.006, b = hz - t - 0.006, yy = G + h - 0.04, m = lod ? 2 : 6; for (let i = 0; i < m; i++) { const z0 = -b + 2 * b * i / m, z1 = z0 + 2 * b / m, H = q => yy + 0.022 * Math.cos(q / b * 1.4) + 0.006 * Math.sin(q * 31); for (const s of [-1, 1]) { const Q = [[x, H(z0) + 0.01, z + z0], [x, H(z1) + 0.01, z + z1], [x + s * a, H(z1) - 0.012, z + z1], [x + s * a, H(z0) - 0.012, z + z0]]; face(gs, s > 0 ? Q : Q.reverse(), 0.6, soil, {}); } }
  }
  // 대파·고추: 가는 잎대(세 모, 위로 휘고 뾰족) — 한 포기
  function leek(g, x, y, z, h, seed, lod) {
    const n = lod ? 3 : 5; for (let k = 0; k < n; k++) { const a = seed * 2.1 + k * 2.399, l = h * (0.72 + 0.28 * Math.abs(Math.sin(seed + k * 1.7))), b = 0.05 + 0.10 * Math.abs(Math.sin(seed * 3 + k)), dx = Math.cos(a), dz = Math.sin(a), M = [x + dx * b * 0.35, y + l * 0.6, z + dz * b * 0.35], T = [x + dx * b, y + l, z + dz * b], w = 0.011, base = [x + dx * 0.008, y, z + dz * 0.008], cc = [hex("#aab58c"), hex("#4f7048"), hex("#5f7f4e")];
      for (let s = 0; s < 3; s++) { const t0 = s * 2.094, t1 = t0 + 2.094, o = (c, t, r) => [c[0] + Math.cos(t) * r, c[1], c[2] + Math.sin(t) * r], nn = norm([Math.cos(t0 + 1.047), 0.2, Math.sin(t0 + 1.047)]); g.tri4([o(base, t1, w), o(base, t0, w), o(M, t0, w), o(M, t1, w)], nn, [[0, 0], [0, 0], [0, 0], [0, 0]], [cc[0], cc[0], cc[1], cc[1]]); g.tri4([o(M, t1, w), o(M, t0, w), o(T, t0, 0.002), o(T, t1, 0.002)], nn, [[0, 0], [0, 0], [0, 0], [0, 0]], [cc[1], cc[1], cc[2], cc[2]]); } }
  }
  function puddleTex() {
    const R = window.ISLE_SIM ? window.ISLE_SIM.rng(808) : () => 0.5;
    return cTex(128, 128, (g) => {
      g.clearRect(0, 0, 128, 128);
      for (let k = 0; k < 7; k++) {
        const x = 32 + R() * 64, y = 36 + R() * 56, rx = 14 + R() * 22, ry = 10 + R() * 14;
        const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
        gr.addColorStop(0, "rgba(255,255,255,0.92)");
        gr.addColorStop(0.68, "rgba(255,255,255,0.72)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, R() * 3, 0, Math.PI * 2); g.fill();
      }
    }, 1, 1, false);
  }
  // 12/23 옥상 바닥 칠이 벗겨져 콘크리트가 드러난 자리 + 물 마른 자국(투명 바탕 1장)
  function peelTex() {
    const R = window.ISLE_SIM ? window.ISLE_SIM.rng(911) : () => 0.5;
    return cTex(256, 256, g => {
      g.clearRect(0, 0, 256, 256);
      const ring = g.createRadialGradient(128, 128, 60, 128, 128, 122); ring.addColorStop(0, "rgba(196,192,172,0.10)"); ring.addColorStop(0.8, "rgba(206,200,178,0.26)"); ring.addColorStop(0.9, "rgba(150,146,126,0.22)"); ring.addColorStop(1, "rgba(150,146,126,0)");
      g.fillStyle = ring; g.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 26; k++) {
        const a = R() * 6.283, q = Math.sqrt(R()) * 78, x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q * 0.8, r0 = 5 + R() * 24 * (1 - q / 110), n = 9 + Math.floor(R() * 5), rr = []; for (let i = 0; i < n; i++) rr.push(r0 * (0.55 + R() * 0.65));
        const path = o => { g.beginPath(); for (let i = 0; i < n; i++) { const t = i / n * 6.283; g[i ? "lineTo" : "moveTo"](x + Math.cos(t) * rr[i] + o, y + Math.sin(t) * rr[i] * 0.8 + o); } g.closePath(); };
        g.fillStyle = "rgba(48,60,50,0.75)"; path(-1.6); g.fill();
        g.fillStyle = k % 3 ? "#a8a497" : "#b6b1a2"; path(0); g.fill();
      }
      g.globalCompositeOperation = "source-atop";
      for (let k = 0; k < 2600; k++) { g.fillStyle = k % 2 ? "rgba(60,58,50,0.16)" : "rgba(236,230,214,0.14)"; g.fillRect(R() * 256, R() * 256, 2, 2); }
      g.globalCompositeOperation = "source-over";
    }, 1, 1, true);
  }
  function farWinTex() {
    return cTex(64, 64, g => {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64);
      g.fillStyle = "#e2dfd7"; g.fillRect(0, 54, 64, 3);
      const gr = g.createLinearGradient(0, 14, 0, 46);
      gr.addColorStop(0, "#8ea4b5"); gr.addColorStop(0.45, "#465764"); gr.addColorStop(1, "#2a343e");
      g.fillStyle = gr; g.fillRect(12, 14, 40, 32);
      g.fillStyle = "#d8d6cf"; g.fillRect(31, 14, 2, 32); g.fillRect(10, 46, 44, 3);
    });
  }
  function signTex(text, bg, fg, sub, border) {
    return cTex(512, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, bg); gr.addColorStop(1, bg);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(0, 0, w, h * 0.45);
      g.strokeStyle = border || fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
      g.strokeStyle = "rgba(255,255,255,0.22)"; g.lineWidth = 2; g.strokeRect(15, 15, w - 30, h - 30);
      g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold 46px 'Noto Sans KR','Malgun Gothic',sans-serif";
      g.fillText(text, w / 2, sub ? h * 0.41 : h / 2);
      if (sub) { g.font = "bold 20px 'Noto Sans KR','Malgun Gothic',sans-serif"; g.globalAlpha = 0.82; g.fillText(sub, w / 2, h * 0.77); g.globalAlpha = 1; }
      g.fillStyle = "rgba(0,0,0,0.09)";
      for (let k = 0; k < 180; k++) g.fillRect((k * 97) % w, (k * 53) % h, 2, 2);
    }, 1, 1, true);
  }
  function softSteamTex() {
    return cTex(128, 128, (g, w, h) => {
      const r = g.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
      r.addColorStop(0, "rgba(248,253,255,0.52)");
      r.addColorStop(0.48, "rgba(232,246,255,0.22)");
      r.addColorStop(1, "rgba(220,240,255,0)");
      g.fillStyle = r; g.fillRect(0, 0, w, h);
    }, 1, 1, false);
  }

  // 월드/UV 두 겹 잡음 얼룩 셰이더(island-town.js grime 패턴)
  function applyGrime(H, m, amt, big) {
    H.patch(m, "agrime" + amt + (big ? "b" : ""), sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
        { vec2 gq = vMapUv * 0.21; vec2 gi = floor(gq), gf = fract(gq); gf = gf * gf * (3.0 - 2.0 * gf);
          #define AGH(p) fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)
          float n1 = mix(mix(AGH(gi), AGH(gi + vec2(1.0, 0.0)), gf.x), mix(AGH(gi + vec2(0.0, 1.0)), AGH(gi + vec2(1.0, 1.0)), gf.x), gf.y);
          vec2 gq2 = vMapUv * 0.57 + 5.7; vec2 gj = floor(gq2), gg = fract(gq2); gg = gg * gg * (3.0 - 2.0 * gg);
          float n2 = mix(mix(AGH(gj), AGH(gj + vec2(1.0, 0.0)), gg.x), mix(AGH(gj + vec2(0.0, 1.0)), AGH(gj + vec2(1.0, 1.0)), gg.x), gg.y);
          float gn = n1 * 0.65 + n2 * 0.35;
          ${big ? `vec2 gq3 = vMapUv * 0.065 + 2.3; vec2 gk = floor(gq3), gh = fract(gq3); gh = gh * gh * (3.0 - 2.0 * gh);
          float n3 = mix(mix(AGH(gk), AGH(gk + vec2(1.0, 0.0)), gh.x), mix(AGH(gk + vec2(0.0, 1.0)), AGH(gk + vec2(1.0, 1.0)), gh.x), gh.y);
          diffuseColor.rgb *= mix(0.80, 1.08, smoothstep(0.15, 0.85, n3));` : ""}
          diffuseColor.rgb *= mix(1.0 - ${amt.toFixed(2)}, 1.0 + ${(amt * 0.22).toFixed(3)}, smoothstep(0.18, 0.82, gn)) * vec3(1.0, 0.99 + 0.01 * gn, 0.97 + 0.03 * gn);
          #undef AGH
        }`);
    });
  }

  // 물결·윤슬(코스틱) 수면 셰이더(탕 물 & 차오르는 밀물)
  function makeWaterShader(colDeep, colShallow, colSpec, opacity, caustics) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color(colDeep) },
        uShallow: { value: new THREE.Color(colShallow) },
        uSpec: { value: new THREE.Color(colSpec) },
        uOp: { value: opacity },
        uCaust: { value: caustics },
      },
      vertexShader: `
        varying vec2 vUv; varying vec3 vWPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform float uTime, uOp, uCaust;
        uniform vec3 uDeep, uShallow, uSpec;
        varying vec2 vUv; varying vec3 vWPos;
        float wv(vec2 p, float t) {
          float s = sin(p.x * 1.9 + t * 1.4) * cos(p.y * 1.7 - t * 1.1);
          s += 0.55 * sin((p.x * 2.8 - p.y * 2.4) + t * 1.9);
          s += 0.35 * cos((p.x * 4.1 + p.y * 3.7) - t * 2.3);
          return s * 0.5 + 0.5;
        }
        void main() {
          vec2 p = vWPos.xz * 0.55;
          float a = wv(p, uTime);
          float b = wv(p * 1.45 + vec2(3.1, -1.9), -uTime * 0.85);
          float c = pow(clamp(a * b * 1.65, 0.0, 1.0), 2.4);
          float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
          float rim = 1.0 - smoothstep(0.0, 0.14, edge);
          vec3 col = mix(uDeep, uShallow, 0.35 + 0.45 * a + rim * 0.25);
          col += uSpec * c * uCaust;
          col += vec3(0.85, 0.95, 1.0) * rim * 0.16 * (0.6 + 0.4 * sin(uTime * 2.5 + p.x * 4.0));
          gl_FragColor = vec4(col, clamp(uOp + rim * 0.12 + c * 0.08, 0.0, 0.92));
        }`,
    });
  }

  // ───────── 공통 CC0 PBR 재질 세트 ─────────
  function makePBRMats(H, tier, isBath, mobile) {
    const M = {};
    const defs = {
      concrete: ["concrete", 0.07, 0.16, 0, [0.86, 0.91, 1.24], 0.22],
      plaster: ["plaster", 0.08, 0.16, 0, [1.0, 0.99, 0.96], 0.18],
      brick: ["brick", 0.07, 0.18, 0, [1.02, 0.96, 0.92], 0.15],
      corrugated: ["corrugated", 0.07, 0.22, 0.44, [1.0, 1.0, 1.0], 0.16],
      planks: ["planks", 0.09, 0.14, 0, [1.05, 0.98, 0.9], 0.12],
      paintwood: ["paintwood", 0.08, 0.15, 0, [0.96, 0.98, 1.05], 0.12],
      shutter: ["shutter", 0.08, 0.18, 0.38, [1.0, 1.0, 1.0], 0.10],
      asphalt: ["asphalt", 0.05, 0.08, 0, [0.92, 0.94, 1.0], 0.28],
    };
    const liftMul = isBath ? 1.35 : 1.0;
    for (const k in defs) {
      const [set, lift, rim, metal, cc, gr] = defs[k];
      const arm = loadTownTex(set, "r", tier, false);
      const m = new THREE.MeshStandardMaterial({
        map: loadTownTex(set, "d", tier, true),
        normalMap: loadTownTex(set, "n", tier, false),
        roughnessMap: arm, aoMap: arm, aoMapIntensity: 0.8,
        vertexColors: true, roughness: 1.0, metalness: metal || 0,
      });
      if (metal) m.metalnessMap = arm;
      if (cc) m.color.setRGB(cc[0], cc[1], cc[2]);
      M[k] = H.lit(m, lift * liftMul, rim);
      if (!isBath && (k === "concrete" || k === "plaster" || k === "brick" || k === "corrugated")) H.weather(M[k]);
      if (gr) applyGrime(H, M[k], gr, k === "asphalt" || k === "concrete");
    }
    M.metal = H.lit(new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.42, metalness: 0.48,
      normalMap: loadTownTex("shutter", "n", Math.min(tier, 512), false),
      normalScale: new THREE.Vector2(0.22, 0.22),
    }), 0.08 * liftMul, 0.22);
    M.chrome = H.lit(new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.18, metalness: 0.84,
    }), 0.06, 0.34);
    M.glass = H.lit(new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.08, metalness: 0.55,
    }), 0.06, 0.36);
    M.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    M.pool = new THREE.MeshBasicMaterial({
      map: radialTex(), vertexColors: true, transparent: true, opacity: 0.42,
      blending: THREE.AdditiveBlending, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    M.contact = new THREE.MeshBasicMaterial({
      map: stripTex(), color: "#0b0e12", transparent: true, opacity: isBath ? 0.32 : 0.42,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
    });
    M.farwin = H.lit(new THREE.MeshStandardMaterial({ map: farWinTex(), vertexColors: true, roughness: 0.9 }), 0.07, 0.1);
    M.cards = H.leafMat(mobile);   // 12/23 섬 나무와 같은 잎 무늬(한 장을 같이 씀)
    M.puddle = new THREE.MeshStandardMaterial({
      color: "#36444e", roughness: 0.04, metalness: 0.58, alphaMap: puddleTex(),
      transparent: true, opacity: 0.72, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
    });
    M.matte = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.04 }), 0.09 * liftMul, 0.14);
    return M;
  }

  // ───────── 12/24 옥상 살림(그림만): 바랜 우레탄 코트 칠 · 디딤 판석 · 사방치기 줄 · 난간 기둥과 벽 밑 이끼 · 물탱크 밑 책걸상 · 공 · 낙엽 ─────────
  // 바닥은 1.5cm 아래로 납작, 난간 쪽은 0.33m 안. 물탱크 밑(충돌 원기둥 반지름 2 안)은 원래 못 들어가는 자리라 낮은 살림만. 가운데 대칭 두 벌
  function roofLife(gb, A, G, mobile, W) {
    const h = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, y0 = G + 0.004;
    // 칠한 코트: 같은 바닥 무늬에 색만 곱함(칸마다 바랜 정도가 다름 → 고른 색판이 아님)
    const paint = (x0, x1, z0, z1, c, seed) => { const st = mobile ? 2.4 : 1.25, nx = Math.max(1, Math.round(Math.abs(x1 - x0) / st)), nz = Math.max(1, Math.round(Math.abs(z1 - z0) / st)), k = (i, j) => { const f = 0.35 + 0.65 * Math.min(1, 1.25 * h(seed + i * 3.1, j * 1.7)); return [1 + (c[0] - 1) * f, 1 + (c[1] - 1) * f, 1 + (c[2] - 1) * f]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = u => x0 + (x1 - x0) * u / nx, Z = u => z0 + (z1 - z0) * u / nz, P = [[X(i), y0, Z(j + 1)], [X(i + 1), y0, Z(j + 1)], [X(i + 1), y0, Z(j)], [X(i), y0, Z(j)]], C = [k(i, j + 1), k(i + 1, j + 1), k(i + 1, j), k(i, j)], rv = (x1 - x0) * (z1 - z0) < 0; const Q = rv ? P.slice().reverse() : P; gb("rooffloor").tri4(Q, [0, 1, 0], Q.map(p => [p[0] / 5.2, -p[2] / 5.2]), rv ? C.slice().reverse() : C); } };
    const CLAY = [1.62, 0.98, 0.80], TEAL = [0.72, 0.98, 1.06], LN = hex("#c9cdbb"), CO = hex("#ffffff");
    const ln = (x, z, hx, hz) => box(gb("matte"), x, G + 0.008, z, hx, 0.002, hz, 0, 2, LN, { skip: "-y" });
    for (const s of [1, -1]) {
      paint(-26.2 * s, -17.0 * s, -5 * s, 5 * s, CLAY, 3); paint(-28.4 * s, -26.2 * s, -7.2 * s, 7.2 * s, TEAL, 9); paint(-26.2 * s, -17.0 * s, 5 * s, 7.2 * s, TEAL, 15); paint(-26.2 * s, -17.0 * s, -7.2 * s, -5 * s, TEAL, 21);   // 시작 자리 피구장
      { const cx = 6.6 * s, cz = -19.2 * s, hx = 4.0, hz = 2.6; paint(cx - hx * s, cx + hx * s, cz - hz * s, cz + hz * s, CLAY, 31); ln(cx, cz - hz, hx, 0.03); ln(cx, cz + hz, hx, 0.03); ln(cx - hx, cz, 0.03, hz); ln(cx + hx, cz, 0.03, hz); ln(cx, cz, 0.03, hz); for (const e of [-1, 1]) ln(cx + e * 1.9, cz, 0.03, hz); }   // 족구장
      // 덧칠한 방수 자리(빛깔이 조금 다른 네모) + 바닥 배관(물탱크 → 계단실, 실외기 → 계단실: 받침 벽돌 위 7cm)
      for (const [x0, x1, z0, z1, c, sd] of [[-23.4, -19.6, -19.6, -16.9, [1.3, 1.24, 1.12], 41], [-10.4, -7.2, -13.6, -9.2, [0.74, 0.8, 0.84], 47], [-13.2, -9.0, 14.4, 16.6, [1.28, 1.26, 1.16], 53], [-9.0, -6.6, 5.2, 9.4, [0.76, 0.84, 0.88], 59], [19.4, 24.2, -14.6, -12.6, [1.26, 1.2, 1.1], 61], [-4.6, -1.9, -9.6, -6.9, [1.22, 1.2, 1.14], 67]]) paint(x0 * s, x1 * s, z0 * s, z1 * s, c, sd);
      { const PG = hex("#9aa3a4"), PY = hex("#6d7470"), run = (P, r, c) => { for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1], L = Math.hypot(d - a, e - b), n = Math.max(1, Math.round(L / (mobile ? 2.8 : 1.6))); rod(gb("metal"), a * s, G + 0.075, b * s, d * s, G + 0.075, e * s, r, c); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; box(gb("concrete"), (a + (d - a) * t) * s, G + 0.02, (b + (e - b) * t) * s, 0.07, 0.02, 0.07, 0, 1.2, W, { skip: "-y" }); } } };
        run([[-1.3, -12.9], [-1.3, -4.3]], 0.036, PG); if (!mobile) run([[-1.45, -12.9], [-1.45, -4.3]], 0.022, PY); run([[-11.8, 12.4], [-8.4, 12.4], [-8.4, 3.0], [-5.3, 3.0]], 0.032, PG); if (!mobile) run([[-11.8, 12.55], [-8.25, 12.55], [-8.25, 3.15], [-5.3, 3.15]], 0.018, PY); }
      // 사방치기(숫자 없음): 분필 칸
      { const x0 = -9.6 * s, z0 = 16.0 * s, ch = hex("#d6d4c4"), t = 0.018, sq = (cx, cz, a) => { for (const e of [-1, 1]) { box(gb("matte"), cx + e * a, G + 0.006, cz, t, 0.0015, a + t, 0, 1, ch, { skip: "-y+x-x+z-z" }); box(gb("matte"), cx, G + 0.006, cz + e * a, a, 0.0015, t, 0, 1, ch, { skip: "-y+x-x+z-z" }); } }; for (const [i, j] of [[0, 0], [0, 1], [-0.5, 2], [0.5, 2], [0, 3], [-0.5, 4], [0.5, 4]]) sq(x0 + i * 0.56 * s, z0 + j * 0.56 * s, 0.28); }
      // 디딤 판석: 계단실 문 → 물탱크 · 컨테이너
      const pts = [[5.6, 0.3], [6.35, -0.3], [7.0, -0.95], [7.35, -1.8], [7.4, -2.7], [7.3, -3.6], [7.0, -4.5], [6.6, -5.35], [6.0, -6.1], [5.3, -6.75], [4.6, -7.4], [3.9, -8.05], [3.2, -8.75], [2.6, -9.5], [2.2, -10.4]];
      pts.forEach(([x, z], i) => { const a = (h(i, 3) - 0.5) * 0.3, k = 0.82 + 0.3 * h(i, 7); box(gb("concrete"), x * s, G + 0.009, z * s, 0.3, 0.009, 0.3, a, 1.6, [CO[0] * k, CO[1] * k, CO[2] * k * 0.96], { skip: "-y" }); });
      // 난간 안쪽: 벽 밑 물때·이끼 띠
      const nz = -(A.hd - 0.4) * s, nx = -(A.hw - 0.4) * s, MOSS = hex("#b0b2a2");
      box(gb("concrete"), 0, G + 0.004, nz + 0.17 * s, A.hw - 0.5, 0.003, 0.16, 0, 2.4, MOSS, { skip: "-y" }); box(gb("concrete"), nx + 0.17 * s, G + 0.004, 0, 0.16, 0.003, A.hd - 0.5, 0, 2.4, MOSS, { skip: "-y" });
      // 공 둘(난간 밑) + 칠 깡통
      ball(gb("matte"), 11.9 * s, G + 0.115, nz + 0.16 * s, 0.11, 0, mobile); ball(gb("matte"), 12.25 * s, G + 0.125, nz + 0.17 * s, 0.12, 1, mobile);
      for (const [x, c, hh] of [[-19.4, "#8a9094", 0.2], [-19.08, "#59636a", 0.2], [-19.72, "#8a9094", 0.14]]) { const sg = mobile ? 8 : 16, C = hex(c), X = x * s, Z = nz + 0.17 * s; cyl(gb("metal"), X, G, Z, 0.095, hh, sg, C, 1, { ao: true, aoK: 0.6 }); cyl(gb("metal"), X, G + hh - 0.012, Z, 0.101, 0.014, sg, tint(C, 1.2), 1); cyl(gb("matte"), X, G + 0.045, Z, 0.0965, hh - 0.09, sg, hex("#8f8a78"), 1, { openTop: true }); if (!mobile) for (let i = 0; i < 4; i++) box(gb("matte"), X + (h(i, x) - 0.5) * 0.12, G + hh - 0.05 - 0.04 * h(i, 2), Z + 0.096 * s, 0.012, 0.045, 0.003, 0, 1, hex("#5d8272")); }
      // 물탱크 밑: 포갠 학교 걸상 둘 · 넘어진 걸상 · 책상 상판 묶음
      { const tz = -14.5 * s, wd = hex("#a98455"), ir = hex("#5b6a63"), chair = (cx, cy, cz, r, tip) => { const c = Math.cos(r), n = Math.sin(r), P = (lx, ly, lz) => { if (tip) { const t = ly; ly = 0.2 - lz; lz = t - 0.35; } return [cx + lx * c + lz * n, cy + ly, cz - lx * n + lz * c]; }, bar = (a, b, q = 0.011) => rod(gb("metal"), ...P(...a), ...P(...b), q, ir), slab = (y, z, hx, hy, hz) => { const Q = [[-hx, y - hy, z + hz], [hx, y - hy, z + hz], [hx, y + hy, z + hz], [-hx, y + hy, z + hz], [-hx, y - hy, z - hz], [hx, y - hy, z - hz], [hx, y + hy, z - hz], [-hx, y + hy, z - hz]].map(v => P(...v)); for (const f of [[0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]]) face(gb("planks"), f.map(i => Q[i]), 0.8, wd, {}); };
          for (const x of [-0.16, 0.16]) { bar([x, 0, 0.17], [x, 0.4, 0.15]); bar([x, 0, -0.2], [x, 0.42, -0.16]); bar([x, 0.42, -0.16], [x, 0.74, -0.2]); bar([x, 0.40, 0.15], [x, 0.42, -0.16]); bar([x, 0.13, 0.165], [x, 0.13, -0.19], 0.008); } slab(0.425, 0, 0.18, 0.009, 0.18); slab(0.67, -0.185, 0.175, 0.055, 0.008); };
        chair(-0.35 * s, G, tz + 0.2 * s, 0.35, 0); if (!mobile) chair(-0.35 * s, G + 0.1, tz + 0.17 * s, 0.37, 0); chair(0.45 * s, G, tz - 0.35 * s, -0.8, 1);
        for (let k = 0; k < (mobile ? 2 : 4); k++) box(gb("planks"), 0.5 * s, G + 0.03 + k * 0.03, tz + 0.72 * s, 0.32, 0.013, 0.22, 0.12 + 0.07 * (h(k, 5) - 0.5), 0.9, tint(wd, 0.85 + 0.1 * k)); }
      // 바람에 몰린 낙엽: 구석과 화분 밑에 낱장(납작)
      if (!mobile) for (let i = 0; i < 70; i++) { const g3 = i % 3, bx = g3 === 0 ? nx + (0.12 + h(i, 1) * 0.9 * h(i, 9)) * s : g3 === 1 ? (-20 + (h(i, 2) - 0.5) * 3) * s : (-27.6 + h(i, 4) * 3) * s, bz = g3 === 0 ? (-22 + h(i, 3) * 34) * s : g3 === 1 ? (-6.5 + (h(i, 5) > 0.5 ? 1 : -1) * (2.15 + 0.4 * h(i, 6))) * s : nz + (0.35 + 0.9 * h(i, 8) * h(i, 7)) * s, a = h(i, 11) * 6.28, l = 0.035 + 0.025 * h(i, 12), c = Math.cos(a), n = Math.sin(a), y = G + 0.012 + 0.006 * h(i, 13), Q = [[-l, 0], [0, l * 0.5], [l, 0], [0, -l * 0.5]].map(([u, v]) => [bx + u * c + v * n, y + (v ? 0.008 : 0), bz - u * n + v * c]); gb("matte").tri4(Q, [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], hex(["#7c6a34", "#8d5f2c", "#6c7438", "#5e4a2a"][i % 4])); }
    }
  }

  // ───────── 메인 빌드 ─────────
  function build(world, opts, H) {
    THREE = window.THREE;
    const A = world.arena, kind = A.kind, G = A.G, mobile = !!opts.mobile;
    const tier = opts.tex || (mobile ? 512 : 1024);
    const root = new THREE.Group();
    const vid = H.VARIANTS[opts.variant] ? opts.variant : "day";
    const V = H.VARIANTS[vid];
    H.WET_U.value = V.wet || 0;
    H.ZONE_U.value = new THREE.Vector3(0, 0, 9999);
    if (H.WEATHER_U && H.heightTexture) {
      H.WEATHER_U.uHt.value = H.heightTexture(world);
      H.WEATHER_U.uHtMap.value = world.MAP;
    }

    const sunDir = new THREE.Vector3(...V.sun).normalize();
    const fog = new THREE.FogExp2(kind === "bath" ? "#cfe2ec" : V.fog[0], kind === "bath" ? 0.0024 : V.fog[1] * 0.82);
    const sky = H.makeSky(sunDir, V);
    root.add(sky);

    const M = makePBRMats(H, tier, kind === "bath", mobile);
    const B = {};
    const gb = k => (B[k] || (B[k] = new GB()));
    const flush = (extraMats = {}, noCast = {}) => {
      for (const k in B) {
        if (!B[k].v) continue;
        const mat = extraMats[k] || M[k];
        if (!mat) continue;
        const mesh = new THREE.Mesh(B[k].geo(), mat);
        mesh.castShadow = !mobile && !noCast[k];
        mesh.receiveShadow = true;
        if (k === "contact" || k === "pool" || k === "puddle") { mesh.castShadow = false; mesh.receiveShadow = false; }
        root.add(mesh);
      }
    };
    const addSign = (w, h, d, mat, x, y, z, ry = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); if (ry) m.rotation.y = ry;
      m.castShadow = !mobile; m.receiveShadow = true;
      root.add(m); return m;
    };

    let riseWater = null;
    const animShaders = [];
    const steamSprites = [];
    const swayClothes = [];

    if (kind === "roof") {
      // ════════════════════════════════════════════════════════════════
      // 1. 학교 옥상 (물결중학교 4층 옥상)
      // ════════════════════════════════════════════════════════════════
      const extraM = {};

      // 우레탄 방수 옥상 바닥 (방수 도장 얼룩·보수 덧칠·배수구·신축줄눈·실금·낡은 자국)
      const rSz = tier >= 1024 ? 1024 : 512;
      const roofColTex = cTex(rSz, rSz, (g, w, h) => {
        const R = window.ISLE_SIM ? window.ISLE_SIM.rng(410) : () => 0.5;
        const sc = w / 512;
        g.fillStyle = "#8c9785"; g.fillRect(0, 0, w, h);   // 12/23 10차 채점: 짙은 에메랄드 + 검은 네모 얼룩 → 햇볕에 바랜 초록 방수칠(얼룩 절반)
        // 넓은 롤러 도장 띠 + 햇빛 바램
        for (let i = 0; i < 16; i++) {
          const y0 = R() * h, bh = (22 + R() * 54) * sc;
          g.fillStyle = i % 2 ? "rgba(58,84,66,0.07)" : "rgba(170,190,168,0.08)";
          g.fillRect(0, y0, w, bh);
        }
        // 보수 방수 덧칠 패치(사각형 얼룩)
        const patches = [
          [0.08, 0.12, 0.34, 0.28, "rgba(112,132,112,0.20)"],
          [0.56, 0.16, 0.32, 0.24, "rgba(156,168,150,0.18)"],
          [0.14, 0.62, 0.28, 0.26, "rgba(84,112,92,0.16)"],
          [0.58, 0.58, 0.30, 0.30, "rgba(128,154,134,0.18)"],
        ];
        for (const [px, py, pw, ph, col] of patches) {
          g.fillStyle = col; g.fillRect(px * w, py * h, pw * w, ph * h);
          g.strokeStyle = "rgba(48,70,56,0.14)"; g.lineWidth = 2 * sc;
          g.strokeRect(px * w, py * h, pw * w, ph * h);
        }
        // 빗물 고임·먼지·이끼 얼룩
        for (let i = 0; i < 64; i++) {
          const x = R() * w, y = R() * h, rad = (24 + R() * 82) * sc;
          const gr = g.createRadialGradient(x, y, 2 * sc, x, y, rad);
          const pick = i % 4;
          gr.addColorStop(0, pick === 0 ? "rgba(58,74,60,0.12)" : pick === 1 ? "rgba(178,192,170,0.13)" : pick === 2 ? "rgba(132,124,98,0.13)" : "rgba(66,88,70,0.09)");
          gr.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }
        // 큰 우레탄 구획 줄눈(2×2) + 타르 실란트 + 가장자리 까짐
        for (const p of [0, w / 2]) {
          g.strokeStyle = "rgba(44,56,48,0.55)"; g.lineWidth = 4 * sc;
          g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke();
          g.strokeStyle = "rgba(148,154,142,0.22)"; g.lineWidth = 1.6 * sc;
          g.beginPath(); g.moveTo(p + 3.5 * sc, 0); g.lineTo(p + 3.5 * sc, h); g.moveTo(0, p + 3.5 * sc); g.lineTo(w, p + 3.5 * sc); g.stroke();
        }
        // 실금(미세 균열) + 낡은 긁힘 자국
        g.strokeStyle = "rgba(46,54,46,0.26)"; g.lineWidth = 1.1 * sc;
        for (let i = 0; i < 5; i++) {
          let cx = R() * w, cy = R() * h;
          g.beginPath(); g.moveTo(cx, cy);
          for (let s = 0; s < 5; s++) { cx += (R() - 0.5) * 44 * sc; cy += (R() - 0.5) * 44 * sc; g.lineTo(cx, cy); }
          g.stroke();
        }
        // 발자국·장비 끌림 낡은 자국
        for (let i = 0; i < 28; i++) {
          const x = R() * w, y = R() * h, l = (14 + R() * 34) * sc, a = R() * 6.28;
          g.strokeStyle = i % 2 ? "rgba(162,168,156,0.14)" : "rgba(24,42,32,0.18)";
          g.lineWidth = (1.5 + R() * 2.5) * sc;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        }
        // 구석 작은 배수구 패턴 + 물때 고리(반복 타일 한 귀퉁이)
        const dx = w * 0.76, dy = h * 0.24, dr = 16 * sc;
        const dg = g.createRadialGradient(dx, dy, dr * 0.6, dx, dy, dr * 3.1);
        dg.addColorStop(0, "rgba(20,34,26,0.45)"); dg.addColorStop(0.55, "rgba(32,48,38,0.18)"); dg.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = dg; g.beginPath(); g.arc(dx, dy, dr * 3.1, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#3a444a"; g.fillRect(dx - dr, dy - dr, dr * 2, dr * 2);
        g.fillStyle = "#161d22";
        for (let sx = -dr + 4 * sc; sx < dr - 3 * sc; sx += 6 * sc) g.fillRect(dx + sx, dy - dr + 4 * sc, 3 * sc, dr * 2 - 8 * sc);
        // 잔입자 미끄럼방지 골재
        for (let i = 0; i < (tier >= 1024 ? 3200 : 1600); i++) {
          g.fillStyle = i % 3 ? "rgba(0,0,0,0.065)" : "rgba(255,255,255,0.05)";
          g.fillRect((R() * w) | 0, (R() * h) | 0, 2 * sc, 2 * sc);
        }
      });
      const roofH = cvs(512, 512, (g, w, h) => {
        const R = window.ISLE_SIM ? window.ISLE_SIM.rng(411) : () => 0.5;
        g.fillStyle = "#848484"; g.fillRect(0, 0, w, h);
        // 보수 패치 미세 단차
        g.fillStyle = "#929292"; g.fillRect(0.08 * w, 0.12 * h, 0.34 * w, 0.28 * h);
        g.fillStyle = "#7a7a7a"; g.fillRect(0.58 * w, 0.58 * h, 0.30 * w, 0.30 * h);
        // 신축줄눈 깊은 홈
        g.strokeStyle = "#262626"; g.lineWidth = 6;
        for (const p of [0, w / 2]) {
          g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke();
        }
        // 배수구 홈
        g.fillStyle = "#202020"; g.fillRect(w * 0.76 - 16, h * 0.24 - 16, 32, 32);
        // 골재 미세 요철
        for (let i = 0; i < 2200; i++) {
          g.fillStyle = i % 2 ? "#949494" : "#707070";
          g.fillRect((R() * w) | 0, (R() * h) | 0, 2, 2);
        }
      });
      const roofR = cTex(256, 256, (g, w, h) => {
        g.fillStyle = "#dedede"; g.fillRect(0, 0, w, h);   // 기본 거칠기 ~0.87
        g.fillStyle = "#d0d0d0"; g.fillRect(0.08 * w, 0.12 * h, 0.34 * w, 0.28 * h);   // 보수 덧칠: 약간 매끈
        g.fillStyle = "#d4d4d4"; g.fillRect(0.58 * w, 0.58 * h, 0.30 * w, 0.30 * h);
        g.strokeStyle = "#f4f4f4"; g.lineWidth = 4;
        for (const p of [0, w / 2]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
      }, false);
      extraM.rooffloor = H.lit(new THREE.MeshStandardMaterial({
        map: roofColTex,
        normalMap: heightToNormal(roofH, 2.0),
        normalScale: new THREE.Vector2(0.82, 0.82),
        roughnessMap: roofR,
        aoMap: loadTownTex("concrete", "r", tier, false), aoMapIntensity: 0.45,
        vertexColors: true, roughness: 0.92, metalness: 0.03,
      }), 0.07, 0.14);
      applyGrime(H, extraM.rooffloor, 0.13, true);
      extraM.peel = H.lit(new THREE.MeshStandardMaterial({ map: peelTex(), roughness: 0.95, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0.07, 0.14);

      // 스테인리스 물탱크 리브 텍스처 + 법선맵
      const tankColTex = cTex(512, 512, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0, "#aebbc4"); gr.addColorStop(0.25, "#d4dfe6");
        gr.addColorStop(0.5, "#9baab4"); gr.addColorStop(0.75, "#cfdbe2"); gr.addColorStop(1, "#aebbc4");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        // 가로 용접 리브 띠
        for (let y = 40; y < h; y += 64) {
          g.fillStyle = "rgba(42,54,62,0.34)"; g.fillRect(0, y, w, 5);
          g.fillStyle = "rgba(255,255,255,0.42)"; g.fillRect(0, y + 5, w, 3);
        }
        // 아래쪽 빗물·녹 얼룩
        const rg = g.createLinearGradient(0, h * 0.72, 0, h);
        rg.addColorStop(0, "rgba(110,82,58,0)"); rg.addColorStop(1, "rgba(96,72,50,0.32)");
        g.fillStyle = rg; g.fillRect(0, h * 0.72, w, h * 0.28);
      });
      const tankH = cvs(256, 256, (g, w, h) => {
        g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
        for (let y = 20; y < h; y += 32) {
          g.fillStyle = "#d8d8d8"; g.fillRect(0, y, w, 4);
          g.fillStyle = "#484848"; g.fillRect(0, y + 4, w, 2);
        }
      });
      extraM.tank = H.lit(new THREE.MeshStandardMaterial({
        map: tankColTex, normalMap: heightToNormal(tankH, 2.2),
        normalScale: new THREE.Vector2(0.85, 0.85),
        vertexColors: true, roughness: 0.30, metalness: 0.72,
      }), 0.07, 0.30);

      // 4층 학교 외벽(교실 창문 + 벽돌 기둥 + 층간 슬래브)
      const facTex = cTex(512, 512, (g, w, h) => {
        g.fillStyle = "#d8d2c4"; g.fillRect(0, 0, w, h);
        for (let row = 0; row < 4; row++) {
          const ry = row * 128;
          g.fillStyle = "#b8b0a0"; g.fillRect(0, ry + 114, w, 14);
          g.fillStyle = "#a0664e"; g.fillRect(0, ry + 84, w, 30);
          for (let col = 0; col < 4; col++) {
            const cx = col * 128 + 10;
            const gr = g.createLinearGradient(0, ry + 18, 0, ry + 82);
            gr.addColorStop(0, "#6c869a"); gr.addColorStop(0.5, "#364b5c"); gr.addColorStop(1, "#22303c");
            g.fillStyle = gr; g.fillRect(cx, ry + 18, 108, 64);
            g.strokeStyle = "#e8e6de"; g.lineWidth = 4; g.strokeRect(cx, ry + 18, 108, 64);
            g.fillStyle = "#e2dfd7"; g.fillRect(cx + 35, ry + 18, 3, 64); g.fillRect(cx + 71, ry + 18, 3, 64);
            g.fillStyle = "rgba(235,232,222,0.3)"; g.fillRect(cx + 4, ry + 20, 100, 18);
          }
        }
      });
      extraM.schoolfac = H.lit(new THREE.MeshStandardMaterial({
        map: facTex, normalMap: loadTownTex("plaster", "n", Math.min(tier, 512), false),
        normalScale: new THREE.Vector2(0.4, 0.4), vertexColors: true, roughness: 0.85,
      }), 0.06, 0.12);

      // 옥상 배수구 그레이팅
      const drainTex = cTex(128, 128, (g, w, h) => {
        g.fillStyle = "#48525a"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#182026";
        for (let x = 14; x < w - 10; x += 16) g.fillRect(x, 12, 7, h - 24);
      });
      extraM.drain = H.lit(new THREE.MeshStandardMaterial({ map: drainTex, vertexColors: true, roughness: 0.45, metalness: 0.58 }), 0.06, 0.2);

      const W = hex("#ffffff"), CONC = hex("#e2e0d8"), CAP = hex("#eceae2"), PLAS = hex("#efe9dc");
      const DARK = hex("#3c4650"), GALV = hex("#adb7c0"), BRICK = hex("#ecc8b4"), SOIL = hex("#453628");
      const CONT = hex("#6aa6bc"), ACW = hex("#eaedf0"), YEL = hex("#d8b84e");

      // 옥상 바닥 + 안전 노란 테두리 선 + 4층 학교 건물 몸통
      box(gb("rooffloor"), 0, G - 0.3, 0, A.hw, 0.3, A.hd, 0, 5.2, W, { skip: "-y" });
      // 안전 노란 보행선(난간 안쪽 0.65m)
      const sy = G + 0.012, sx0 = A.hw - 1.05, sz0 = A.hd - 1.05;
      box(gb("matte"), 0, sy, -sz0, sx0, 0.008, 0.14, 0, 2, YEL, { skip: "-y" });
      box(gb("matte"), 0, sy, sz0, sx0, 0.008, 0.14, 0, 2, YEL, { skip: "-y" });
      box(gb("matte"), -sx0, sy, 0, 0.14, 0.008, sz0, 0, 2, YEL, { skip: "-y" });
      box(gb("matte"), sx0, sy, 0, 0.14, 0.008, sz0, 0, 2, YEL, { skip: "-y" });
      // 코너 옥상 배수구 4개 (+ PC 중앙 통로 배수구 2개, 폰 삼각형 수 유지)
      const drains = [[-27.5, -21.5], [27.5, -21.5], [-27.5, 21.5], [27.5, 21.5]];
      if (!mobile) drains.push([-11.5, 0], [11.5, 0]);
      for (const [dx, dz] of drains) {
        box(gb("drain"), dx, G + 0.014, dz, 0.38, 0.014, 0.38, 0, 0.8, W, { skip: "-y", unit: [1, 1] });
      }
      // 4층 학교 외벽(바닥 아래)
      box(gb("schoolfac"), 0, (G - 0.6) / 2, 0, A.hw + 0.22, (G - 0.6) / 2, A.hd + 0.22, 0, 12.5, W, { skip: "+y-y" });
      // 옥상 빗물 웅덩이(PC 전용)
      if (!mobile) {
        for (const [px, pz, pw, pd] of [[-12, -17, 4.2, 3.2], [11, 16.5, 4.5, 3.4], [-24, 10, 3.6, 2.8]]) {
          face(gb("puddle"), [[px - pw, G + 0.015, pz + pd], [px + pw, G + 0.015, pz + pd], [px + pw, G + 0.015, pz - pd], [px - pw, G + 0.015, pz - pd]], 1, W, { unit: [1, 1] });
        }
      }

      // 12/23 10차 채점 '옥상이 비어 있다': 가운데 대칭으로 두 벌씩. 바닥에 납작하거나 난간·벽에서 0.33m 안에만 붙여(몸이 닿지 않는 자리) 충돌·엄폐·봇 길은 그대로
      for (const [px, pz, pr] of [[-21.5, -12.5, 2.3], [-7.5, 9.5, 1.9], [-25.5, 1.5, 1.7]]) for (const s of [1, -1]) {
        const x = px * s, z = pz * s; face(gb("peel"), [[x - pr, G + 0.008, z + pr], [x + pr, G + 0.008, z + pr], [x + pr, G + 0.008, z - pr], [x - pr, G + 0.008, z - pr]], 1, W, { unit: [1, 1] });
      }
      {
        const LINE = hex("#c9cdbb"), ln = (x, z, hx, hz) => box(gb("matte"), x, G + 0.007, z, hx, 0.003, hz, 0, 2, LINE, { skip: "-y" });   // 닳은 흰 피구장 줄
        for (const s of [1, -1]) {
          const cx = -21.6 * s; ln(cx, -5.0, 4.6, 0.03); ln(cx, 5.0, 4.6, 0.03); ln(cx - 4.6, 0, 0.03, 5.0); ln(cx + 4.6, 0, 0.03, 5.0); ln(cx, 0, 4.6, 0.03);
          // 북·남 난간 밑 전선관 두 줄 + 고정쇠 + 배전함
          const nz = -(A.hd - 0.4) * s, q = s, zr = nz + 0.09 * q;
          for (const y of [0.2, 0.33]) rod(gb("metal"), -A.hw + 0.6, G + y, zr, A.hw - 0.6, G + y, zr, 0.032, y < 0.3 ? hex("#8f9aa2") : hex("#b9b2a0"));
          for (let x = -27; x <= 27; x += 4.5) box(gb("metal"), x, G + 0.27, nz + 0.05 * q, 0.035, 0.13, 0.05, 0, 1, DARK);
          for (const [x, w, hh, c] of [[-22.5 * s, 0.42, 0.44, "#c3c8c4"], [-9.0 * s, 0.3, 0.34, "#7f8d86"], [7.5 * s, 0.36, 0.4, "#c3c8c4"]]) {
            box(gb("shutter"), x, G + 0.16 + hh, nz + 0.15 * q, w, hh, 0.15, 0, 1.6, hex(c), { ao: G + 0.16, aoK: 0.75 });
            box(gb("metal"), x, G + 0.18 + hh * 2, nz + 0.16 * q, w + 0.03, 0.02, 0.17, 0, 1, DARK);
            box(gb("chrome"), x + w * 0.7, G + 0.16 + hh, nz + 0.31 * q, 0.02, 0.07, 0.012, 0, 1, hex("#cfd6da"));
          }
          // 돌돌 만 체육 매트(난간 밑에 눕혀 둠)
          const MAT = [hex("#66777f"), hex("#7d6f62"), hex("#74806f")];
          for (let k = 0; k < 3; k++) { const mx = [14.0, 16.05, 15.05][k] * s, my = G + (k === 2 ? 0.405 : 0.146); xroll(gb("matte"), mx, mx + 1.9 * s, my, nz + 0.17 * q, 0.15, MAT[k], mobile); }
          for (const [mx, mw, c] of [[18.9, 0.62, "#5f6f7d"], [-3.4, 0.62, "#7a6a4e"]]) leanMat(gb("matte"), mx * s, mw, 0.96, G, nz, q, hex(c), 0.055);
          // 동·서 난간 밑 스티로폼 텃밭 상자(파·상추) + 세워 둔 빗자루·쓰레받기
          const nx = -(A.hw - 0.4) * s;
          for (let k = 0; k < 6; k++) {   // 12/24 '흰 상자 화분': 테 있는 스티로폼 상자 넷 + 고무 대야 화분 둘. 상추 · 대파 · 지지대 세운 고추
            const z = (-15.5 + k * 0.98) * s, x = nx + 0.172 * s, sd = 500 + k * 7 + (s > 0 ? 0 : 40), kind = [0, 1, 2, 0, 1, 2][k], top = G + 0.27;
            if (k === 2 || k === 5) {
              const c = hex(k === 2 ? "#6b3d32" : "#4c555a"), sg = mobile ? 9 : 16; cyl(gb("matte"), x, G, z, 0.125, 0.23, sg, c, 1, { rTop: 0.155, openTop: true, ao: true, aoK: 0.5 }); cyl(gb("matte"), x, G + 0.225, z, 0.166, 0.03, sg, tint(c, 1.2), 1, { rTop: 0.164 }); cyl(gb("asphalt"), x, G + 0.25, z, 0.142, 0.008, sg, SOIL, 0.6);
            } else foamBox(gb("matte"), gb("asphalt"), x, z, G, 0.158, 0.41, 0.3, k % 2 ? hex("#b9b4a2") : hex("#adaf9f"), SOIL, mobile);
            const big = k !== 2 && k !== 5, zs = big ? (mobile ? [-0.19, 0.19] : [-0.27, 0, 0.27]) : [0];
            if (kind === 0) for (const [i, o] of zs.entries()) shrubCards(gb("cards"), x, top - 0.03, z + o, 0.125, 0.085, 0.13, sd + i, H.LU, mobile);
            else if (kind === 1) { const m = mobile ? 5 : 11; for (let i = 0; i < m; i++) leek(gb("matte"), x + (i % 2 ? 0.045 : -0.045), top - 0.02, z - 0.32 + 0.64 * i / (m - 1), 0.34, sd + i, mobile); }
            else { rod(gb("matte"), x, top - 0.05, z, x, G + 0.98, z, 0.008, hex("#9b8a5e")); shrubCards(gb("cards"), x, G + 0.34, z, 0.125, 0.19, 0.13, sd, H.LU, mobile); if (!mobile) for (let i = 0; i < 5; i++) { const a = i * 2.4, px = x + Math.cos(a) * 0.105, pz = z + Math.sin(a) * 0.105, py = G + 0.42 + 0.05 * (i % 3); rod(gb("matte"), px, py, pz, px + 0.008, py - 0.07, pz, 0.008, hex(i % 3 ? "#8f2f22" : "#4d6b34")); } }
          }
          // 물조리개 + 감아 둔 호스(바닥 납작)
          { const x = nx + 0.16 * s, z = -9.35 * s, c = hex("#4d6a5c"), sg = mobile ? 8 : 14; cyl(gb("matte"), x, G, z, 0.10, 0.21, sg, c, 1, { rTop: 0.09, openTop: true, ao: true, aoK: 0.6 }); cyl(gb("matte"), x, G + 0.205, z, 0.094, 0.012, sg, tint(c, 1.15), 1); rod(gb("matte"), x, G + 0.07, z + 0.09 * s, x, G + 0.27, z + 0.27 * s, 0.016, c); cyl(gb("matte"), x, G + 0.26, z + 0.28 * s, 0.018, 0.035, 8, tint(c, 0.8), 1, { rTop: 0.036 }); const hp = [[-0.09, 0.19], [-0.13, 0.28], [-0.05, 0.34], [0.05, 0.31], [0.08, 0.21]]; for (let i = 0; i < 4; i++) rod(gb("matte"), x, G + hp[i][1], z + hp[i][0] * s, x, G + hp[i + 1][1], z + hp[i + 1][0] * s, 0.011, tint(c, 0.85)); }
          rod(gb("matte"), nx + 0.3 * s, G + 0.1, 11.0 * s, nx + 0.06 * s, G + 1.32, 11.2 * s, 0.016, hex("#a98a5c")); box(gb("matte"), nx + 0.27 * s, G + 0.12, 11.0 * s, 0.05, 0.12, 0.17, 0, 1, hex("#b9a266"), { skip: "-y" });
          // 계단실 긴 벽: 세로 빗물받이 + 낮은 가스관 + 소화기함(빨간 바랜 칠)
          const wz = 4.28 * s; rod(gb("metal"), 4.2 * s, G + 0.12, wz + 0.09 * s, 4.2 * s, G + 3.3, wz + 0.09 * s, 0.055, hex("#b4b8b2")); rod(gb("metal"), -4.6 * s, G + 0.42, wz + 0.07 * s, 4.1 * s, G + 0.42, wz + 0.07 * s, 0.028, hex("#c2a24e"));
          box(gb("shutter"), -2.6 * s, G + 0.95, wz + 0.13 * s, 0.34, 0.42, 0.13, 0, 1.4, hex("#8f4a40"), {});
          for (const [ox, oy, hx, hy] of [[0, 0.41, 0.35, 0.025], [0, -0.41, 0.35, 0.025], [0.335, 0, 0.022, 0.42], [-0.335, 0, 0.022, 0.42]]) box(gb("metal"), (-2.6 + ox) * s, G + 0.95 + oy, wz + 0.255 * s, hx, hy, 0.018, 0, 1, hex("#b9aca0"));
          box(gb("chrome"), -2.6 * s, G + 1.12, wz + 0.262 * s, 0.17, 0.13, 0.008, 0, 1, hex("#39444a")); box(gb("chrome"), -2.36 * s, G + 0.84, wz + 0.28 * s, 0.018, 0.07, 0.02, 0, 1, hex("#cfd6da")); box(gb("metal"), 1.2 * s, G + 1.70, wz + 0.11 * s, 0.29, 0.02, 0.13, 0, 1, DARK); rod(gb("metal"), 1.2 * s, G + 0.44, wz + 0.08 * s, 1.2 * s, G + 1.0, wz + 0.08 * s, 0.022, DARK); box(gb("shutter"), 1.2 * s, G + 1.35, wz + 0.1 * s, 0.26, 0.34, 0.1, 0, 1.4, hex("#b9c0bd"), {});
          // 창문(불투명 유리 + 창틀): 민벽이 크던 자리
          for (const wx of [-0.9, 2.8]) { box(gb("metal"), wx * s, G + 2.45, wz + 0.03 * s, 0.62, 0.34, 0.035, 0, 1, hex("#d6d8d2")); box(gb("chrome"), wx * s, G + 2.45, wz + 0.05 * s, 0.56, 0.28, 0.03, 0, 1, hex("#5c7078")); box(gb("metal"), wx * s, G + 2.45, wz + 0.07 * s, 0.02, 0.28, 0.02, 0, 1, hex("#d6d8d2")); }
        }
      }

      roofLife(gb, A, G, mobile, W);
      // 아래 운동장(트랙·축구장·농구 코트) + 인근 학교 별관 & 동네 아파트 풍경
      const yardTex = cTex(1024, 1024, (g, w, h) => {
        g.fillStyle = "#6e7a68"; g.fillRect(0, 0, w, h);
        // 학교 주변 아스팔트 도로 격자
        g.fillStyle = "#4d5258";
        g.fillRect(0, h * 0.06, w, h * 0.07); g.fillRect(0, h * 0.87, w, h * 0.07);
        g.fillRect(w * 0.06, 0, w * 0.07, h); g.fillRect(w * 0.87, 0, w * 0.07, h);
        g.strokeStyle = "rgba(235,220,160,0.45)"; g.lineWidth = 3; g.setLineDash([14, 12]);
        g.beginPath(); g.moveTo(0, h * 0.095); g.lineTo(w, h * 0.095); g.moveTo(0, h * 0.905); g.lineTo(w, h * 0.905); g.stroke();
        g.setLineDash([]);
        // 운동장 마사토 바탕
        g.fillStyle = "#c4aa82"; g.fillRect(w * 0.16, h * 0.16, w * 0.68, h * 0.68);
        // 붉은 육상 트랙 타원
        g.fillStyle = "#a85644";
        g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.30, h * 0.25, 0, 0, Math.PI * 2); g.fill();
        // 중앙 초록 인조잔디 축구장
        g.fillStyle = "#4b7b4c";
        g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.23, h * 0.18, 0, 0, Math.PI * 2); g.fill();
        // 트랙 흰 레인선 + 축구장 라인
        g.strokeStyle = "rgba(255,255,255,0.72)"; g.lineWidth = 4;
        for (const k of [0.245, 0.265, 0.285]) {
          g.beginPath(); g.ellipse(w / 2, h / 2, w * k, h * (k - 0.05), 0, 0, Math.PI * 2); g.stroke();
        }
        g.strokeRect(w * 0.34, h * 0.38, w * 0.32, h * 0.24);
        g.beginPath(); g.moveTo(w / 2, h * 0.38); g.lineTo(w / 2, h * 0.62); g.stroke();
        g.beginPath(); g.arc(w / 2, h / 2, w * 0.04, 0, Math.PI * 2); g.stroke();
      }, 1, 1, true);
      const yard = new THREE.Mesh(
        new THREE.PlaneGeometry(360, 360).rotateX(-Math.PI / 2),
        H.lit(new THREE.MeshStandardMaterial({ map: yardTex, roughness: 0.94, metalness: 0 }), 0.06, 0.06)
      );
      yard.position.y = 0.02; yard.receiveShadow = false; root.add(yard);

      // 주변 동네 아파트·학교 별관(farWinTex 창문 줄 + 옥상 난간 + 소형 물탱크)
      const nbColors = [hex("#dbd4c6"), hex("#c7d0d6"), hex("#e0d2be"), hex("#bcc6cc"), hex("#d4c8ba"), hex("#cfd6cc")];
      const nbSpots = [
        [-74, -56, 22, 16, 16], [-28, -70, 30, 14, 21], [28, -68, 26, 16, 15], [76, -54, 24, 18, 23],
        [-80, 0, 22, 26, 17], [80, 4, 24, 28, 19], [-74, 56, 24, 18, 16], [-24, 70, 28, 16, 22],
        [34, 68, 30, 16, 14], [78, 56, 22, 20, 18], [-118, -36, 28, 26, 26], [118, -28, 30, 22, 28],
        [-114, 34, 26, 24, 22], [116, 36, 28, 24, 25], [0, -112, 38, 20, 27], [0, 112, 36, 22, 21],
        [-64, -102, 24, 22, 24], [64, 102, 26, 22, 20],
      ];
      nbSpots.forEach(([bx, bz, bw, bd, bh], idx) => {
        const col = nbColors[idx % nbColors.length];
        box(gb("farwin"), bx, bh / 2, bz, bw / 2, bh / 2, bd / 2, 0, 3.6, col, { skip: "+y-y" });
        box(gb("concrete"), bx, bh + 0.3, bz, bw / 2 + 0.15, 0.3, bd / 2 + 0.15, 0, 4, tint(col, 0.85), { skip: "-y" });
        // 12/23 '창문만 찍힌 상자': 튀어나온 계단실 기둥 + 층마다 베란다 턱(옥상 쪽 면만)
        { const zz = Math.abs(bz) >= Math.abs(bx) * 0.8, sg = zz ? -Math.sign(bz) : -Math.sign(bx), c2 = tint(col, 0.8), c3 = tint(col, 1.06);
          if (zz) { box(gb("concrete"), bx - bw * 0.22, bh / 2 + 0.8, bz + sg * bd / 2, 1.5, bh / 2 + 0.8, 0.7, 0, 5, c2, { skip: "-y" }); for (let y = 3.3; y < bh - 0.6; y += 3.6) box(gb("concrete"), bx + bw * 0.16, y, bz + sg * (bd / 2 + 0.4), bw * 0.29, 0.42, 0.42, 0, 5, c3); }
          else { box(gb("concrete"), bx + sg * bw / 2, bh / 2 + 0.8, bz - bd * 0.22, 0.7, bh / 2 + 0.8, 1.5, 0, 5, c2, { skip: "-y" }); for (let y = 3.3; y < bh - 0.6; y += 3.6) box(gb("concrete"), bx + sg * (bw / 2 + 0.4), y, bz + bd * 0.16, 0.42, 0.42, bd * 0.29, 0, 5, c3); } }
        if (idx % 2 === 0) box(gb("concrete"), bx + bw * 0.18, bh + 1.4, bz - bd * 0.15, 2.2, 1.1, 2.0, 0, 3, tint(col, 0.9), { skip: "-y" });
      });

      // 시뮬 항목 그대로 고정밀 3D 건축·소품 배치
      for (const it of A.items) {
        if (it.k === "parapet") {
          box(gb("concrete"), it.x, G + it.h / 2, it.z, it.hw, it.h / 2, it.hd, 0, 3.0, CONC, { skip: "-y", ao: G });
          box(gb("concrete"), it.x, G + it.h + 0.06, it.z, it.hw + 0.09, 0.06, it.hd + 0.09, 0, 2.6, CAP, { skip: "-y" });
          // 접지 그늘(안쪽면)
          if (it.hw > it.hd) {
            const nz = it.z < 0 ? 1 : -1;
            contactStrip(gb("contact"), -A.hw + 0.4, it.z + nz * it.hd, A.hw - 0.4, it.z + nz * it.hd, G + 0.013, 0.55, 0, nz);
            // 아연도금 파이프 안전 난간(시각용, 콘크리트 위 +0.4m)
            const ry1 = G + it.h + 0.22, ry2 = G + it.h + 0.42;
            rod(gb("metal"), -A.hw, ry1, it.z, A.hw, ry1, it.z, 0.025, GALV);
            rod(gb("metal"), -A.hw, ry2, it.z, A.hw, ry2, it.z, 0.032, GALV);
            for (let px = -A.hw + 2; px <= A.hw - 2; px += 4) rod(gb("metal"), px, G + it.h + 0.08, it.z, px, ry2 + 0.02, it.z, 0.026, GALV);
          } else {
            const nx = it.x < 0 ? 1 : -1;
            contactStrip(gb("contact"), it.x + nx * it.hw, -A.hd + 0.4, it.x + nx * it.hw, A.hd - 0.4, G + 0.013, 0.55, nx, 0);
            const ry1 = G + it.h + 0.22, ry2 = G + it.h + 0.42;
            rod(gb("metal"), it.x, ry1, -A.hd, it.x, ry1, A.hd, 0.025, GALV);
            rod(gb("metal"), it.x, ry2, -A.hd, it.x, ry2, A.hd, 0.032, GALV);
            for (let pz = -A.hd + 2; pz <= A.hd - 2; pz += 4) rod(gb("metal"), it.x, G + it.h + 0.08, pz, it.x, ry2 + 0.02, pz, 0.026, GALV);
          }
        } else if (it.k === "stairwall") {
          box(gb("plaster"), it.x, G + it.yOff + it.h / 2, it.z, it.hw, it.h / 2, it.hd, 0, 2.8, PLAS, { skip: "-y", ao: G, aoK: 0.68 });
          if (it.yOff === 0) {
            // 밑동 콘크리트 걸레받이(폭 살짝 돌출)
            box(gb("concrete"), it.x, G + 0.16, it.z, it.hw + 0.04, 0.16, it.hd + 0.04, 0, 2.6, tint(CONC, 0.85), { skip: "-y" });
          }
        } else if (it.k === "ventshaft") {
          // 12/24 시작 자리 앞 환기탑: 미장 벽 + 걸레받이 + 콘크리트 갓 + 양면 갤러리 창(어두운 속 + 비늘살)
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.05, it.hd + 0.05, G + 0.013, 0.6);
          box(gb("plaster"), it.x, G + (it.h - 0.16) / 2, it.z, it.hw, (it.h - 0.16) / 2, it.hd, 0, 2.8, PLAS, { skip: "-y", ao: G, aoK: 0.68 });
          box(gb("concrete"), it.x, G + 0.16, it.z, it.hw + 0.04, 0.16, it.hd + 0.04, 0, 2.6, tint(CONC, 0.85), { skip: "-y" });
          box(gb("concrete"), it.x, G + it.h - 0.08, it.z, it.hw + 0.06, 0.08, it.hd + 0.06, 0, 2.6, CAP);
          for (const sx of [-1, 1]) for (const oz of [-3.0, 0, 3.0]) {
            const fx = it.x + sx * it.hw, fz = it.z + oz;
            box(gb("matte"), fx + sx * 0.004, G + 1.78, fz, 0.004, 0.42, 0.72, 0, 1, hex("#1d2226"));
            for (const e of [-1, 1]) box(gb("metal"), fx + sx * 0.02, G + 1.78, fz + e * 0.74, 0.03, 0.46, 0.035, 0, 1.4, GALV);
            for (const e of [-1, 1]) box(gb("metal"), fx + sx * 0.02, G + 1.78 + e * 0.44, fz, 0.03, 0.03, 0.74, 0, 1.4, GALV);
            for (let k = 0; k < 6; k++) box(gb("metal"), fx + sx * 0.02, G + 1.44 + k * 0.135, fz, 0.022, 0.03, 0.71, 0, 1.4, tint(GALV, k % 2 ? 0.86 : 0.94), { skip: "-y" });
          }
          // 빗물 얼룩받이 선홈통(양 끝)
          for (const e of [-1, 1]) rod(gb("metal"), it.x + it.hw + 0.02, G + 0.1, it.z + e * (it.hd - 0.25), it.x + it.hw + 0.02, G + it.h - 0.16, it.z + e * (it.hd - 0.25), 0.035, GALV);
        } else if (it.k === "stairroof") {
          box(gb("concrete"), it.x, G + it.yOff + it.h / 2, it.z, it.hw, it.h / 2, it.hd, 0, 3.0, CONC);
          // 옥탑 처마 금속 물끊기 테두리 + 낮은 옥탑 난간턱
          box(gb("metal"), it.x, G + it.yOff + it.h + 0.04, it.z, it.hw + 0.06, 0.05, it.hd + 0.06, 0, 2, DARK);
        } else if (it.k === "stairhouse") {
          contactBox(gb("contact"), 0, 0, it.hw + 0.28, it.hd + 0.28, G + 0.013, 0.65);
          // 계단실 내부 천장 형광등 + 바닥 빛 웅덩이
          box(gb("glow"), 0, G + it.h - 0.08, 0, 1.3, 0.04, 0.14, 0, 1, hex("#fff8e6"));
          face(gb("pool"), [[-3.5, G + 0.018, 2.8], [3.5, G + 0.018, 2.8], [3.5, G + 0.018, -2.8], [-3.5, G + 0.018, -2.8]], 1, hex("#ffefd0"), { unit: [1, 1] });
          // 양쪽 방화문 철제 프레임 + 안쪽에 열린 방화문 + 외벽 케이지등 + 학교 현판
          const signMat = H.lit(new THREE.MeshStandardMaterial({
            map: signTex("물결중학교 옥상", "#1c384b", "#f4ecd8", "MULGYEOL MIDDLE SCHOOL", "#8cb2c6"),
            roughness: 0.48, metalness: 0.14,
          }), 0.08, 0.12);
          for (const sx of [-1, 1]) {
            const dx = sx * it.hw;
            box(gb("metal"), dx, G + 1.18, -1.2, 0.34, 1.18, 0.08, 0, 1.6, DARK, { skip: "-y" });
            box(gb("metal"), dx, G + 1.18, 1.2, 0.34, 1.18, 0.08, 0, 1.6, DARK, { skip: "-y" });
            box(gb("metal"), dx, G + 2.36, 0, 0.36, 0.09, 1.28, 0, 1.6, DARK);
            box(gb("metal"), dx, G + 0.02, 0, 0.34, 0.02, 1.2, 0, 1.6, GALV, { skip: "-y" });
            // 안쪽 북벽에 젖혀 열린 철제 방화문(통행 방해 없음)
            box(gb("shutter"), dx - sx * 0.85, G + 1.15, -1.26, 0.56, 1.12, 0.04, 0, 1.5, hex("#5e6b76"), { skip: "-y" });
            box(gb("chrome"), dx - sx * 0.85, G + 1.05, -1.21, 0.38, 0.04, 0.025, 0, 1, hex("#d4dce2"));
            // 문 위 외벽 등 + 갓
            box(gb("metal"), dx + sx * 0.32, G + 2.54, 0, 0.1, 0.05, 0.24, 0, 1, DARK);
            box(gb("glow"), dx + sx * 0.34, G + 2.48, 0, 0.07, 0.06, 0.18, 0, 1, hex("#ffefc8"));
            // 학교 옥상 현판 + 금속 차양 립
            box(gb("metal"), dx + sx * 0.33, G + 3.26, 0, 0.14, 0.03, 1.4, 0, 1, DARK);
            addSign(0.08, 0.64, 2.68, signMat, dx + sx * 0.34, G + 2.94, 0, 0);
          }
          // 계단실 옥상 설비: 벤틸레이터(흡출기) 2개 + 갈바 덕트 + 학교 확성기 기둥
          const ry = G + it.h + 0.38;
          for (const vx of [-2.4, 2.4]) {
            box(gb("metal"), vx, ry + 0.18, -1.5, 0.42, 0.18, 0.42, 0, 1.5, GALV, { skip: "-y" });
            cyl(gb("chrome"), vx, ry + 0.36, -1.5, 0.34, 0.48, 12, hex("#c4ced6"), 1.5, { rTop: 0.26 });
            cyl(gb("metal"), vx, ry + 0.82, -1.5, 0.38, 0.06, 12, DARK, 1);
          }
          box(gb("metal"), 0.2, ry + 0.24, 1.6, 2.6, 0.24, 0.46, 0, 2, GALV, { skip: "-y" });
          box(gb("metal"), 2.9, ry + 0.28, 1.6, 0.35, 0.28, 0.52, 0, 1.5, DARK, { skip: "-y" });
          // 확성기 폴 + 혼 스피커 2개
          cyl(gb("metal"), -3.6, ry, 2.2, 0.06, 2.2, 8, GALV, 2);
          cyl(gb("metal"), -3.6, ry + 1.85, 2.2, 0.14, 0.34, 8, hex("#d4d8dc"), 1, { rTop: 0.06 });
          box(gb("metal"), -3.35, ry + 1.95, 2.2, 0.22, 0.11, 0.14, 0.2, 1, hex("#cfd5da"));
          box(gb("metal"), -3.85, ry + 1.95, 2.2, 0.22, 0.11, 0.14, -0.2, 1, hex("#cfd5da"));
        } else if (it.k === "tank") {
          contactBox(gb("contact"), it.x, it.z, 1.75, 1.75, G + 0.013, 0.6);
          // 철골 H빔 다리 4개 + 콘크리트 받침 + 가로 띠 + 대각 X브레이싱
          const legOff = 1.15, legH = 1.18;
          const legs = [[-legOff, -legOff], [legOff, -legOff], [legOff, legOff], [-legOff, legOff]];
          for (const [lx, lz] of legs) {
            box(gb("concrete"), it.x + lx, G + 0.09, it.z + lz, 0.24, 0.09, 0.24, 0, 1.5, tint(CONC, 0.82), { skip: "-y" });
            box(gb("metal"), it.x + lx, G + legH / 2 + 0.06, it.z + lz, 0.11, legH / 2, 0.11, 0, 1.6, DARK, { skip: "-y" });
          }
          for (let k = 0; k < 4; k++) {
            const [ax, az] = legs[k], [bx, bz] = legs[(k + 1) % 4];
            rod(gb("metal"), it.x + ax, G + 0.22, it.z + az, it.x + bx, G + 0.22, it.z + bz, 0.045, DARK);
            rod(gb("metal"), it.x + ax, G + legH, it.z + az, it.x + bx, G + legH, it.z + bz, 0.06, DARK);
            rod(gb("metal"), it.x + ax, G + 0.22, it.z + az, it.x + bx, G + legH, it.z + bz, 0.032, DARK);
            rod(gb("metal"), it.x + bx, G + 0.22, it.z + bz, it.x + ax, G + legH, it.z + az, 0.032, DARK);
          }
          // 스테인리스 탱크 본체 + 보강 링 3개 + 원뿔 지붕 + 맨홀 뚜껑 + 환기관
          const bodyY = G + legH, bodyH = it.h - legH - 0.18;
          cyl(gb("tank"), it.x, bodyY, it.z, it.r - 0.02, bodyH, 22, W, 2.2, { ao: true, aoK: 0.82, capBot: true });
          for (const f of [0.18, 0.52, 0.86]) {
            cyl(gb("chrome"), it.x, bodyY + bodyH * f, it.z, it.r + 0.03, 0.07, 22, hex("#c2cdd6"), 2, { openTop: true });
          }
          cyl(gb("tank"), it.x, bodyY + bodyH, it.z, it.r + 0.03, 0.28, 22, tint(W, 0.96), 2.0, { rTop: it.r * 0.42 });
          cyl(gb("chrome"), it.x + 0.35, bodyY + bodyH + 0.24, it.z, 0.36, 0.18, 12, hex("#b6c2cc"), 1);
          // 급수·배수 단열 배관 + 붉은 밸브 휠(안쪽 기둥 옆)
          const px = it.x + 1.48, pz = it.z;
          cyl(gb("metal"), px, G, pz, 0.09, bodyY + 0.45 - G, 8, hex("#4c5660"), 1.5);
          rod(gb("metal"), px, bodyY + 0.4, pz, it.x + 1.0, bodyY + 0.4, pz, 0.085, hex("#4c5660"));
          cyl(gb("matte"), px + 0.14, G + 0.85, pz, 0.13, 0.04, 10, hex("#b83a32"), 1);
          // 바깥쪽 사다리(시선 방해 최소)
          const lzSign = it.z > 0 ? 1 : -1;
          const ladZ = it.z + lzSign * (it.r + 0.14);
          rod(gb("metal"), it.x - 0.22, G + 0.1, ladZ, it.x - 0.22, bodyY + bodyH + 0.2, ladZ, 0.026, GALV);
          rod(gb("metal"), it.x + 0.22, G + 0.1, ladZ, it.x + 0.22, bodyY + bodyH + 0.2, ladZ, 0.026, GALV);
          for (let ry = G + 0.45; ry < bodyY + bodyH; ry += 0.36) {
            rod(gb("metal"), it.x - 0.22, ry, ladZ, it.x + 0.22, ry, ladZ, 0.018, GALV);
          }
        } else if (it.k === "container") {
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.06, it.hd + 0.06, G + 0.013, 0.55);
          // 골함석(corrugated PBR) 몸체
          box(gb("corrugated"), it.x, G + it.h / 2, it.z, it.hw - 0.04, it.h / 2 - 0.06, it.hd - 0.04, 0, 2.0, CONT, { skip: "-y", ao: G, aoK: 0.68 });
          // 중량 ISO 철제 모서리 프레임 + 상하 테두리 빔 + 코너 캐스팅
          const fcol = hex("#3f6a7a");
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            box(gb("metal"), it.x + sx * (it.hw - 0.07), G + it.h / 2, it.z + sz * (it.hd - 0.07), 0.09, it.h / 2, 0.09, 0, 1.5, fcol, { skip: "-y" });
          }
          box(gb("metal"), it.x, G + it.h - 0.07, it.z, it.hw + 0.02, 0.08, it.hd + 0.02, 0, 2, fcol);
          box(gb("metal"), it.x, G + 0.07, it.z, it.hw + 0.02, 0.07, it.hd + 0.02, 0, 2, fcol, { skip: "-y" });
          // 안쪽 마구리 화물 양개문 + 잠금봉 4개 + 환기 루버
          const endX = it.x + (it.x < 0 ? it.hw : -it.hw);
          const dirX = it.x < 0 ? 1 : -1;
          box(gb("metal"), endX + dirX * 0.01, G + it.h / 2, it.z, 0.03, it.h / 2 - 0.14, 0.03, 0, 1, DARK);
          for (const rz of [-0.75, -0.35, 0.35, 0.75]) {
            rod(gb("chrome"), endX + dirX * 0.05, G + 0.25, it.z + rz, endX + dirX * 0.05, G + it.h - 0.25, it.z + rz, 0.022, hex("#b6c0c8"));
          }
          // 측면 체육 창고 스텐실 표지판
          const cSign = H.lit(new THREE.MeshStandardMaterial({
            map: signTex("체육 창고", "#224652", "#e8e4d4", it.x < 0 ? "GYM-01" : "GYM-02", "#9ec0cc"),
            roughness: 0.6, metalness: 0.2,
          }), 0.08, 0.12);
          const faceZ = it.z + (it.z < 0 ? it.hd + 0.02 : -(it.hd + 0.02));
          addSign(1.8, 0.46, 0.05, cSign, it.x, G + 1.85, faceZ, 0);
        } else if (it.k === "acrow") {
          contactBox(gb("contact"), it.x, it.z, it.hw, it.hd, G + 0.013, 0.42);
          // 강철 받침 레일 2줄 + 콘크리트 블록
          for (const rz of [-0.46, 0.46]) {
            box(gb("metal"), it.x, G + 0.08, it.z + rz, it.hw - 0.06, 0.07, 0.07, 0, 2, DARK, { skip: "-y" });
          }
          // 분리된 실외기 4대 + 3D 원형 팬·날개·망살 + 상단 배기 그릴 + 냉매 배관
          const nU = 4, span = it.hw * 2 - 0.2, step = span / nU;
          for (let k = 0; k < nU; k++) {
            const ux = it.x - span / 2 + step * (k + 0.5);
            const uhw = step * 0.44, uh = it.h - 0.14;
            box(gb("shutter"), ux, G + 0.14 + uh / 2, it.z, uhw, uh / 2, it.hd - 0.06, 0, 1.6, ACW, { skip: "-y", ao: G + 0.14, aoK: 0.78 });
            box(gb("metal"), ux, G + it.h + 0.01, it.z, uhw + 0.02, 0.03, it.hd - 0.03, 0, 1.5, hex("#c8ced4"));
            // 앞뒤 3D 팬
            fanFace(gb("metal"), ux - uhw * 0.18, G + 0.14 + uh * 0.52, it.z + it.hd - 0.05, 0, uh * 0.36);
            fanFace(gb("metal"), ux + uhw * 0.18, G + 0.14 + uh * 0.52, it.z - it.hd + 0.05, Math.PI, uh * 0.36);
            // 배관 번들
            rod(gb("metal"), ux + uhw * 0.6, G + 0.25, it.z, ux + uhw * 0.6, G + 0.02, it.z, 0.04, DARK);
          }
        } else if (it.k === "planter") {
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.04, it.hd + 0.04, G + 0.013, 0.45);
          // 벽돌 조적 화분 + 콘크리트 상단 턱 + 흙 + 교차 잎 카드 관목(도데카헤드론 제거!)
          box(gb("brick"), it.x, G + (it.h - 0.1) / 2, it.z, it.hw, (it.h - 0.1) / 2, it.hd, 0, 1.8, BRICK, { skip: "-y", ao: G, aoK: 0.68 });
          box(gb("concrete"), it.x, G + it.h - 0.05, it.z, it.hw + 0.07, 0.06, it.hd + 0.07, 0, 2.2, CAP);
          box(gb("asphalt"), it.x, G + it.h - 0.02, it.z, it.hw - 0.08, 0.05, it.hd - 0.08, 0, 1.8, SOIL, { skip: "-y" });
          const nShrub = Math.max(2, Math.round(it.hd * 1.4));
          for (let k = 0; k < nShrub; k++) {
            const f = nShrub === 1 ? 0 : (k / (nShrub - 1) - 0.5) * 2;
            const sz = it.z + f * (it.hd - 0.52);
            shrubCards(gb("cards"), it.x, G + it.h - 0.02, sz, it.hw * 0.8, 0.25, 0.5, ((it.x * 19 + it.z * 7 + k * 31) | 0) + 100, H.LU, mobile);
          }
        } else if (it.k === "clothesline") {
          // 아연도금 T형 기둥 + 콘크리트 밑받침 + 와이어 2줄 + 흔들리는 빨래
          for (const dx of [-it.span / 2, it.span / 2]) {
            const ts = mobile ? 10 : 20, TR = hex("#1f2022"); cyl(gb("matte"), it.x + dx, G, it.z, 0.235, 0.05, ts, tint(TR, 0.7), 1, { rTop: 0.27, openTop: true }); cyl(gb("matte"), it.x + dx, G + 0.05, it.z, 0.27, 0.07, ts, TR, 1, { openTop: true }); cyl(gb("matte"), it.x + dx, G + 0.12, it.z, 0.27, 0.045, ts, tint(TR, 1.5), 1, { rTop: 0.2, openTop: true }); cyl(gb("concrete"), it.x + dx, G + 0.1, it.z, 0.205, 0.075, ts, hex("#d3dbe4"), 1.5, { rTop: 0.19 }); cyl(gb("metal"), it.x + dx, G + 0.17, it.z, 0.06, 0.035, 8, tint(GALV, 0.7), 1);   // 헌 타이어에 콘크리트를 부은 밑받침
            cyl(gb("metal"), it.x + dx, G + 0.22, it.z, 0.042, 1.88, 8, GALV, 2);
            rod(gb("metal"), it.x + dx, G + 2.04, it.z - 0.45, it.x + dx, G + 2.04, it.z + 0.45, 0.028, GALV);
          }
          for (const oz of [-0.34, 0.34]) {
            rod(gb("metal"), it.x - it.span / 2, G + 2.02, it.z + oz, it.x + it.span / 2, G + 2.02, it.z + oz, 0.01, DARK);
          }
          if (opts.qual !== 0) {
            // 12/23(12차 채점 '빨래가 색종이 같다'): 단색 판 → 천 그림(올·줄무늬·접힌 그늘·단) + 윗변은 줄에 접혀 걸리고 아래로 갈수록 주름, 가운데 하나는 소매 있는 웃옷
            // 12/24('종이 조각 같다'): 집게로 두 귀를 잡아 가운데가 처지는 윗변 · 집게에서 퍼지는 주름 · 줄 너머로 접혀 넘어간 뒷자락(수건·홑이불) · 제 모양대로 오린 웃옷과 체육복 바지
            const cCols = ["#dcd7c8", "#33435a", "#c7b79a", "#b9c0b2", "#a9b3b8"], cKind = [0, 2, 1, 3, 0];
            const cW = [0.62, 0.72, 0.86, 0.96, 0.62], cH = [0.98, 0.94, 0.8, 0.9, 1.04], TS = mobile ? 128 : 256;
            for (let k = 0; k < 5; k++) {
              const kd = cKind[k], shirt = kd === 1 || kd === 2, R = window.ISLE_SIM ? window.ISLE_SIM.rng(70 + k) : () => 0.5;
              const tx = cTex(TS, TS, (g) => {
                const w = 256, h = 256; g.scale(TS / 256, TS / 256); g.clearRect(0, 0, w, h);
                if (kd === 1) { g.beginPath(); g.moveTo(92, 3); g.quadraticCurveTo(128, 30, 164, 3); g.lineTo(196, 14); g.quadraticCurveTo(232, 44, 252, 100); g.lineTo(214, 118); g.lineTo(196, 84); g.quadraticCurveTo(192, 160, 198, 252); g.quadraticCurveTo(128, 258, 58, 252); g.quadraticCurveTo(64, 160, 60, 84); g.lineTo(42, 118); g.lineTo(4, 100); g.quadraticCurveTo(24, 44, 60, 14); g.closePath(); g.clip(); }
                if (kd === 2) { g.beginPath(); g.moveTo(42, 2); g.lineTo(214, 2); g.quadraticCurveTo(232, 120, 238, 252); g.lineTo(148, 254); g.quadraticCurveTo(146, 150, 128, 96); g.quadraticCurveTo(110, 150, 108, 254); g.lineTo(18, 252); g.quadraticCurveTo(24, 120, 42, 2); g.closePath(); g.clip(); }
                g.fillStyle = cCols[k]; g.fillRect(0, 0, w, h);
                if (kd === 0) { g.fillStyle = k ? "rgba(92,62,58,.55)" : "rgba(58,84,108,.6)"; g.fillRect(0, h - 58, w, 8); g.fillRect(0, h - 42, w, 18); g.fillStyle = k ? "rgba(238,234,224,.5)" : "rgba(150,164,172,.4)"; g.fillRect(0, h - 37, w, 4); for (let x = 0; x < w; x += 4) { g.fillStyle = x % 8 ? "rgba(240,236,224,.9)" : "rgba(120,112,98,.55)"; g.fillRect(x, h - 6, 3, 6); } }   // 수건: 짠 띠 · 술
                if (kd === 1) { g.strokeStyle = "rgba(58,48,36,.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 24); g.lineTo(128, 252); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(90, 4); g.quadraticCurveTo(128, 38, 166, 4); g.stroke(); for (let y = 50; y < 240; y += 38) { g.fillStyle = "rgba(240,236,224,.9)"; g.beginPath(); g.arc(134, y, 3.4, 0, 7); g.fill(); } g.lineWidth = 2; g.strokeRect(150, 86, 34, 38); g.beginPath(); g.moveTo(60, 14); g.quadraticCurveTo(72, 50, 60, 86); g.moveTo(196, 14); g.quadraticCurveTo(184, 50, 196, 86); g.stroke(); }   // 웃옷: 앞단 · 깃 · 단추 · 주머니 · 어깨 솔기
                if (kd === 2) { g.fillStyle = "rgba(20,26,36,.5)"; g.fillRect(0, 2, w, 15); g.strokeStyle = "rgba(226,226,218,.9)"; g.lineWidth = 6; for (const o of [0, 11]) { g.beginPath(); g.moveTo(49 + o, 17); g.quadraticCurveTo(33 + o, 130, 26 + o, 254); g.moveTo(207 - o, 17); g.quadraticCurveTo(223 - o, 130, 230 - o, 254); g.stroke(); } g.strokeStyle = "rgba(14,18,26,.5)"; g.lineWidth = 2; g.beginPath(); g.moveTo(128, 16); g.lineTo(128, 100); g.stroke(); g.fillStyle = "rgba(230,228,220,.8)"; g.fillRect(118, 16, 3, 22); g.fillRect(134, 16, 3, 18); }   // 체육복 바지: 허리단 · 옆줄 · 끈
                if (kd === 3) { g.fillStyle = "rgba(92,112,98,.30)"; for (let x = 0; x <= w; x += 42) { g.fillRect(x, 0, 16, h); g.fillRect(0, x, w, 16); } g.strokeStyle = "rgba(140,72,62,.35)"; g.lineWidth = 2; for (let x = 29; x <= w; x += 42) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }
                for (let i = 0; i < 11; i++) { const x = R() * w, q = 7 + R() * 20, gr = g.createLinearGradient(x - q, 0, x + q, 0), d = 0.06 + R() * 0.12; gr.addColorStop(0, "rgba(30,34,44,0)"); gr.addColorStop(0.45, `rgba(30,34,44,${d})`); gr.addColorStop(0.62, "rgba(255,252,240,.12)"); gr.addColorStop(1, "rgba(255,252,240,0)"); g.fillStyle = gr; g.fillRect(x - q, 0, q * 2, h); }
                for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(96,84,60,${0.03 + R() * 0.05})`; g.beginPath(); g.ellipse(R() * w, R() * h, 14 + R() * 40, 10 + R() * 26, R() * 3, 0, 7); g.fill(); }
                g.fillStyle = "rgba(30,30,34,.06)"; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1); g.fillStyle = "rgba(255,255,255,.05)"; for (let x = 0; x < w; x += 2) g.fillRect(x, 0, 1, h);
                g.fillStyle = "rgba(26,28,34,.22)"; if (!shirt) { g.fillRect(0, 9, w, 2); g.fillRect(5, 0, 2, h); g.fillRect(w - 7, 0, 2, h); }
              });
              const cm = H.lit(new THREE.MeshStandardMaterial({ map: tx, roughness: 0.94, metalness: 0, side: THREE.DoubleSide, alphaTest: shirt ? 0.5 : 0 }), 0.05, 0.05);
              const back = shirt ? 0 : 0.34, nx = mobile ? 10 : 26, ny = mobile ? 5 : 12, nb = back ? (mobile ? 2 : 4) : 0, pin = kd === 1 ? 0.27 : kd === 2 ? 0.30 : 0.42, geo = new THREE.PlaneGeometry(1, 1, nx, ny + nb);
              {
                const q = geo.attributes.position, uvA = geo.attributes.uv, wd = cW[k], ht = cH[k];
                for (let j = 0; j <= ny + nb; j++) for (let i = 0; i <= nx; i++) {
                  const o = j * (nx + 1) + i, u = i / nx - 0.5, v = j < nb ? -back * (1 - j / nb) : (j - nb) / ny, a = Math.abs(v), dp = Math.min(Math.abs(u - pin), Math.abs(u + pin)), inn = Math.max(0, 1 - Math.pow(Math.abs(u) / pin, 2)), out = Math.max(0, (Math.abs(u) - pin) / (0.5 - pin + 1e-6));
                  const sag = 0.045 * inn + (shirt ? 0.05 : 0.02) * out, fade = Math.exp(-a * 2.2);   // 윗변: 집게 사이 · 귀가 처짐
                  const fold = (Math.sin(u * 21 + k * 2.1) * 0.55 + Math.sin(u * 37 + k * 1.3 + v * 1.5) * 0.28 + Math.sin(u * 11 - v * 2.4 + k) * 0.5) * (0.010 + 0.040 * a), drag = 0.022 * Math.sin(dp * 46 + a * 5) * Math.exp(-dp * 7) * Math.exp(-a * 3.2);
                  const x = u * wd * (1 - 0.07 * a - 0.02 * Math.sin(a * 5 + k)), y = 0.02 - a * ht * (1 + 0.012 * Math.sin(u * 13 + k)) - sag * (fade * 0.9 + 0.1), side = v < 0 ? -1 : 1;
                  q.setXYZ(o, x, y, side * (back ? 0.014 + 0.03 * Math.min(1, a * 3) : 0) * (j === nb ? 0 : 1) + (v < 0 ? fold * 0.6 : fold) + drag + (v > 0 ? 0.05 * Math.sin(Math.min(1, a) * 2.2) : 0));
                  uvA.setXY(o, u + 0.5, v < 0 ? 1 - a * 0.98 : 1 - v);
                }
                geo.computeVertexNormals();
              }
              // 나무 집게 둘(줄에 고정)
              for (const e of [-1, 1]) box(gb("matte"), it.x - 2.3 + k * 1.15 + e * pin * cW[k], G + 2.012, it.z + (k % 2 ? 0.34 : -0.34), 0.008, 0.034, 0.016, 0, 1, hex("#b08d58"));
              const mesh = new THREE.Mesh(geo, cm);
              mesh.position.set(it.x - 2.3 + k * 1.15, G + 2.01, it.z + (k % 2 ? 0.34 : -0.34));
              mesh.castShadow = !mobile; mesh.receiveShadow = true;
              mesh.userData = { ph: k * 1.2 + it.x * 0.1 };
              root.add(mesh);
              swayClothes.push(mesh);
            }
          }
        }
      }

      flush(extraM, { rooffloor: true, schoolfac: true, farwin: true, drain: true, glow: true, peel: true });

      // 옥상 높이까지 차오르는 밀물 수면(애니메이션 물결 셰이더)
      const tideMat = makeWaterShader("#1d4f60", "#4f8f9c", "#d8ecf2", 0.74, 0.30);
      animShaders.push(tideMat);
      riseWater = new THREE.Mesh(new THREE.PlaneGeometry(340, 340).rotateX(-Math.PI / 2), tideMat);
      riseWater.position.y = 2.0; riseWater.renderOrder = 2;
      root.add(riseWater);
    } else {
      // ════════════════════════════════════════════════════════════════
      // 2. 목욕탕 (바닷바람 목욕탕 1층 — 실내 천장·채광창·광택 세라믹 타일·벽화·세면대·평상·사우나)
      // ════════════════════════════════════════════════════════════════
      const extraM = {};

      // 바닥 논슬립 모자이크 타일 (색상 + Sobel 줄눈 법선맵 + 타일/줄눈 거칠기맵)
      const flCol = cTex(512, 512, (g, w, h) => {
        const R = window.ISLE_SIM ? window.ISLE_SIM.rng(520) : () => 0.5;
        g.fillStyle = "#7f8b8c"; g.fillRect(0, 0, w, h); // 줄눈(12/24 재채점: 바닥이 하얗게 떠 조준점이 묻힘 → 타일 한 단계 어둡게)
        const n = 8, s = w / n;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const v = (R() - 0.5) * 14;
          const accent = ((x + y) % 7 === 0) ? -14 : 0;
          const r = Math.min(255, Math.max(0, 184 + v * 1.4 + accent));
          const gr = Math.min(255, Math.max(0, 194 + v * 1.4 + accent * 0.5));
          const b = Math.min(255, Math.max(0, 193 + v * 1.4));
          g.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`;
          g.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
          g.fillStyle = "rgba(255,255,255,0.18)";
          g.fillRect(x * s + 4, y * s + 4, s - 8, 4);
        }
      });
      const flH = cvs(512, 512, (g, w, h) => {
        g.fillStyle = "#262626"; g.fillRect(0, 0, w, h);
        const n = 8, s = w / n;
        g.fillStyle = "#e0e0e0";
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) g.fillRect(x * s + 4, y * s + 4, s - 8, s - 8);
      });
      const flRough = cTex(256, 256, (g, w, h) => {
        g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, w, h); // 줄눈 거침
        const n = 8, s = w / n;
        g.fillStyle = "#484848"; // 젖은 세라믹 타일 광택
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      }, 1, 1, false);
      extraM.tilefloor = H.lit(new THREE.MeshStandardMaterial({
        map: flCol, normalMap: heightToNormal(flH, 2.0), normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: flRough, vertexColors: true, roughness: 0.72, metalness: 0.08,
      }), 0.14, 0.24);
      applyGrime(H, extraM.tilefloor, 0.12, true);

      // 하단 청록 모자이크 타일 (벽 하단 0~1.95m & 기둥 하단)
      const tealCol = cTex(512, 512, (g, w, h) => {
        const R = window.ISLE_SIM ? window.ISLE_SIM.rng(531) : () => 0.5;
        g.fillStyle = "#8aa5b4"; g.fillRect(0, 0, w, h);
        const n = 10, s = w / n;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const t = R();
          const base = t < 0.22 ? [84, 152, 180] : t < 0.78 ? [102, 168, 194] : [126, 184, 206];
          const dv = (R() - 0.5) * 10;
          g.fillStyle = `rgb(${(base[0] + dv) | 0},${(base[1] + dv) | 0},${(base[2] + dv) | 0})`;
          g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
          g.fillStyle = "rgba(255,255,255,0.22)";
          g.fillRect(x * s + 3, y * s + 3, s - 6, 3);
        }
      });
      const tealH = cvs(256, 256, (g, w, h) => {
        g.fillStyle = "#222222"; g.fillRect(0, 0, w, h);
        const n = 10, s = w / n;
        g.fillStyle = "#dcdcdc";
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      });
      extraM.tileteal = H.lit(new THREE.MeshStandardMaterial({
        map: tealCol, normalMap: heightToNormal(tealH, 2.2), normalScale: new THREE.Vector2(0.8, 0.8),
        vertexColors: true, roughness: 0.28, metalness: 0.1,
      }), 0.14, 0.25);
      applyGrime(H, extraM.tileteal, 0.10, false);

      // 상단 크림 화이트 서브웨이 세라믹 타일 (벽 상단 2.15~5.2m)
      const creamCol = cTex(512, 512, (g, w, h) => {
        const R = window.ISLE_SIM ? window.ISLE_SIM.rng(542) : () => 0.5;
        g.fillStyle = "#bcc8ce"; g.fillRect(0, 0, w, h);
        const rows = 10, cols = 5, rw = w / cols, rh = h / rows;
        for (let y = 0; y < rows; y++) for (let x = -1; x <= cols; x++) {
          const ox = (y % 2) * (rw * 0.5);
          const dv = (R() - 0.5) * 9;
          g.fillStyle = `rgb(${(239 + dv) | 0},${(243 + dv) | 0},${(242 + dv) | 0})`;
          g.fillRect(x * rw + ox + 2, y * rh + 2, rw - 4, rh - 4);
          g.fillStyle = "rgba(255,255,255,0.28)";
          g.fillRect(x * rw + ox + 3, y * rh + 3, rw - 6, 3);
        }
      });
      const creamH = cvs(256, 256, (g, w, h) => {
        g.fillStyle = "#222222"; g.fillRect(0, 0, w, h);
        const rows = 10, cols = 5, rw = w / cols, rh = h / rows;
        g.fillStyle = "#dedede";
        for (let y = 0; y < rows; y++) for (let x = -1; x <= cols; x++) {
          const ox = (y % 2) * (rw * 0.5);
          g.fillRect(x * rw + ox + 2, y * rh + 2, rw - 4, rh - 4);
        }
      });
      extraM.tilecream = H.lit(new THREE.MeshStandardMaterial({
        map: creamCol, normalMap: heightToNormal(creamH, 1.8), normalScale: new THREE.Vector2(0.7, 0.7),
        vertexColors: true, roughness: 0.32, metalness: 0.06,
      }), 0.14, 0.22);
      applyGrime(H, extraM.tilecream, 0.09, false);

      // 사물함 금속 타공/문짝 텍스처 + 법선맵
      const lockCol = cTex(512, 512, (g, w, h) => {
        g.fillStyle = "#c8beaa"; g.fillRect(0, 0, w, h);
        for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) {
          const x = c * 128 + 5, y = r * 256 + 6, dw = 118, dh = 244;
          const gr = g.createLinearGradient(x, y, x + dw, y);
          gr.addColorStop(0, "#d8cfbc"); gr.addColorStop(0.5, "#cec4b0"); gr.addColorStop(1, "#bfb49e");
          g.fillStyle = gr; g.fillRect(x, y, dw, dh);
          g.strokeStyle = "#7a705e"; g.lineWidth = 4; g.strokeRect(x, y, dw, dh);
          // 통풍 루버 3줄
          g.fillStyle = "#5c5446";
          for (let lv = 0; lv < 3; lv++) g.fillRect(x + 22, y + 22 + lv * 13, 74, 6);
          // 번호표 + 손잡이·열쇠구멍
          g.fillStyle = "#2b4d63"; g.fillRect(x + 42, y + 72, 34, 22);
          g.fillStyle = "#f2eee2"; g.font = "bold 15px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText(String(c * 2 + r + 11), x + 59, y + 83);
          g.fillStyle = "#485058"; g.fillRect(x + 90, y + 114, 12, 30);
          g.fillStyle = "#cfd6dc"; g.fillRect(x + 93, y + 120, 6, 18);
        }
      });
      const lockH = cvs(256, 256, (g, w, h) => {
        g.fillStyle = "#909090"; g.fillRect(0, 0, w, h);
        for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) {
          const x = c * 64 + 3, y = r * 128 + 3;
          g.strokeStyle = "#303030"; g.lineWidth = 3; g.strokeRect(x, y, 58, 122);
          g.fillStyle = "#383838";
          for (let lv = 0; lv < 3; lv++) g.fillRect(x + 11, y + 11 + lv * 6, 36, 3);
        }
      });
      extraM.locker = H.lit(new THREE.MeshStandardMaterial({
        map: lockCol, normalMap: heightToNormal(lockH, 2.2),
        vertexColors: true, roughness: 0.44, metalness: 0.34,
      }), 0.14, 0.22);

      // 남쪽 메인홀 대형 목욕탕 타일 벽화 (해돋이 · 바닷가 산봉우리 · 파도 · 소나무 — 100% 자체 절차적 타일 아트)
      const muralTex = cTex(1024, 512, (g, w, h) => {
        // 하늘 그라데이션(따뜻한 해돋이)
        const sg = g.createLinearGradient(0, 0, 0, h * 0.65);
        sg.addColorStop(0, "#7ab2cf"); sg.addColorStop(0.55, "#c5e2ec"); sg.addColorStop(1, "#f6dfc2");
        g.fillStyle = sg; g.fillRect(0, 0, w, h);
        // 떠오르는 해 + 빛무리
        const sunG = g.createRadialGradient(w * 0.5, h * 0.42, 12, w * 0.5, h * 0.42, 150);
        sunG.addColorStop(0, "#fff4d2"); sunG.addColorStop(0.32, "#f4b97c"); sunG.addColorStop(1, "rgba(244,185,124,0)");
        g.fillStyle = sunG; g.fillRect(0, 0, w, h * 0.72);
        g.fillStyle = "#f27c52"; g.beginPath(); g.arc(w * 0.5, h * 0.42, 46, 0, Math.PI * 2); g.fill();
        // 먼 산 능선(청록·남색 겹침)
        const ridge = (pts, col) => {
          g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
          for (const [x, y] of pts) g.lineTo(x * w, y * h);
          g.lineTo(w, h); g.closePath(); g.fill();
        };
        ridge([[0, 0.56], [0.14, 0.38], [0.28, 0.48], [0.42, 0.34], [0.58, 0.46], [0.74, 0.30], [0.89, 0.42], [1, 0.50]], "#6f9cb0");
        ridge([[0, 0.64], [0.12, 0.50], [0.26, 0.58], [0.38, 0.46], [0.52, 0.56], [0.68, 0.43], [0.84, 0.54], [1, 0.60]], "#477892");
        // 푸른 바다 + 물결 띠
        const wg = g.createLinearGradient(0, h * 0.62, 0, h);
        wg.addColorStop(0, "#2f7da3"); wg.addColorStop(0.55, "#246489"); wg.addColorStop(1, "#1c4d6e");
        g.fillStyle = wg; g.fillRect(0, h * 0.62, w, h * 0.38);
        // 윤슬 반사
        g.fillStyle = "rgba(255,224,168,0.45)";
        for (let k = 0; k < 7; k++) g.fillRect(w * (0.44 - k * 0.014), h * (0.65 + k * 0.042), w * (0.12 + k * 0.028), 6);
        // 파도 흰 포말 곡선
        g.strokeStyle = "rgba(232,248,255,0.68)"; g.lineWidth = 4;
        for (let row = 0; row < 4; row++) {
          g.beginPath();
          const by = h * (0.68 + row * 0.075);
          for (let x = 0; x <= w; x += 24) g.lineTo(x, by + Math.sin(x * 0.032 + row * 1.4) * 7);
          g.stroke();
        }
        // 좌우 바위 곶 & 소나무 실루엣
        ridge([[0, 0.68], [0.09, 0.58], [0.16, 0.72], [0.22, 0.92]], "#2d4c54");
        ridge([[0.78, 0.92], [0.85, 0.70], [0.92, 0.58], [1, 0.66]], "#2d4c54");
        for (const [px, py] of [[0.08, 0.58], [0.12, 0.63], [0.91, 0.58], [0.87, 0.64]]) {
          g.fillStyle = "#22463a";
          g.beginPath(); g.ellipse(px * w, (py - 0.05) * h, 36, 16, 0, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.ellipse((px + 0.02) * w, (py - 0.09) * h, 24, 12, 0, 0, Math.PI * 2); g.fill();
        }
        // 세라믹 타일 줄눈 격자 오버레이(진짜 타일 벽화 느낌!)
        g.strokeStyle = "rgba(255,255,255,0.28)"; g.lineWidth = 2;
        for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
        for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      }, 1, 1, true);
      extraM.mural = H.lit(new THREE.MeshStandardMaterial({
        map: muralTex, normalMap: heightToNormal(tealH, 1.3, 4, 2), normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.24, metalness: 0.08,
      }), 0.16, 0.22);

      // 12/24 탕 사이 가림벽 모자이크(연꽃 못과 잉어 — 작은 그림을 타일 한 장씩 옮겨 붙임)
      const mosaicTex = cTex(1024, 704, (g, w, h) => {
        const R = window.ISLE_SIM ? window.ISLE_SIM.rng(577) : () => 0.5, nx = 64, ny = 44, sc = 8;
        const src = cvs(nx * sc, ny * sc, (q, sw, sh) => {
          const bg = q.createLinearGradient(0, 0, 0, sh); bg.addColorStop(0, "#9cc9c6"); bg.addColorStop(0.45, "#4f9aa3"); bg.addColorStop(1, "#22596e");
          q.fillStyle = bg; q.fillRect(0, 0, sw, sh);
          q.strokeStyle = "rgba(214,238,232,0.55)"; q.lineWidth = 6;
          for (let r = 0; r < 5; r++) { q.beginPath(); for (let x = -10; x <= sw + 10; x += 12) q.lineTo(x, sh * (0.34 + r * 0.14) + Math.sin(x * 0.03 + r * 1.9) * 9); q.stroke(); }
          const leaf = (x, y, rx, ry, c) => { q.fillStyle = c; q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0.35, Math.PI * 2 - 0.1); q.lineTo(x, y); q.fill(); };
          leaf(70, 226, 62, 24, "#2e6b4c"); leaf(150, 262, 54, 20, "#3d7f58"); leaf(420, 238, 66, 25, "#2f6e4f"); leaf(338, 280, 50, 18, "#45885f"); leaf(470, 296, 44, 16, "#2b6547");
          q.strokeStyle = "#2f6e4f"; q.lineWidth = 8;
          for (const [x0, y0, x1, y1] of [[96, 230, 110, 118], [430, 240, 412, 96]]) { q.beginPath(); q.moveTo(x0, y0); q.quadraticCurveTo(x0 + 4, (y0 + y1) / 2, x1, y1); q.stroke(); }
          for (const [x, y, k] of [[110, 104, 1], [412, 82, 1.15]]) for (const [a, c] of [[-1.0, "#d9849a"], [1.0, "#d9849a"], [-0.5, "#eaa6b4"], [0.5, "#eaa6b4"], [0, "#f6d3d6"]]) {
            q.save(); q.translate(x, y + 14 * k); q.rotate(a); q.fillStyle = c; q.beginPath(); q.ellipse(0, -22 * k, 12 * k, 28 * k, 0, 0, Math.PI * 2); q.fill(); q.restore();
          }
          const carp = (x, y, a, c, c2) => { q.save(); q.translate(x, y); q.rotate(a); q.fillStyle = c; q.beginPath(); q.ellipse(0, 0, 58, 19, 0, 0, Math.PI * 2); q.fill();
            q.beginPath(); q.moveTo(-50, 0); q.lineTo(-90, -24); q.lineTo(-78, 0); q.lineTo(-90, 24); q.fill(); q.beginPath(); q.moveTo(6, -14); q.lineTo(-16, -36); q.lineTo(-24, -12); q.fill();
            q.fillStyle = c2; q.beginPath(); q.ellipse(-8, -3, 20, 11, 0.3, 0, Math.PI * 2); q.fill(); q.beginPath(); q.ellipse(28, 2, 11, 9, 0, 0, Math.PI * 2); q.fill();
            q.fillStyle = "#20303a"; q.fillRect(40, -7, 8, 8); q.restore(); };
          carp(238, 158, -0.32, "#e9e2d2", "#d5653c"); carp(292, 226, 2.72, "#d96a3e", "#f0dcc0");
        }).getContext("2d").getImageData(0, 0, nx * sc, ny * sc).data;
        g.fillStyle = "#93a19f"; g.fillRect(0, 0, w, h);   // 줄눈
        const s = w / nx;
        for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
          const o = ((y * sc + 4) * nx * sc + x * sc + 4) * 4, v = 0.9 + R() * 0.2, d = (R() - 0.5) * 8;
          g.fillStyle = `rgb(${Math.min(255, src[o] * v + d) | 0},${Math.min(255, src[o + 1] * v + d) | 0},${Math.min(255, src[o + 2] * v) | 0})`; g.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
          g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(x * s + 2, y * s + 2, s - 4, 2);
        }
      });
      extraM.mosaic = H.lit(new THREE.MeshStandardMaterial({
        map: mosaicTex, normalMap: heightToNormal(tealH, 1.5, 6.4, 4.4), normalScale: new THREE.Vector2(0.5, 0.5),
        vertexColors: true, roughness: 0.26, metalness: 0.08,
      }), 0.14, 0.24);
      // 떨어지는 물 결(세로 물줄기, 바탕은 투명)
      const fallTex = cTex(128, 128, (g, w, h) => {
        const R = window.ISLE_SIM ? window.ISLE_SIM.rng(583) : () => 0.5;
        g.clearRect(0, 0, w, h); g.fillStyle = "rgba(206,234,244,0.30)"; g.fillRect(0, 0, w, h);
        for (let k = 0; k < 44; k++) { g.fillStyle = `rgba(255,255,255,${(0.12 + R() * 0.4).toFixed(2)})`; g.fillRect(R() * w, 0, 1 + R() * 4, h); }
        const f = g.createLinearGradient(0, h * 0.72, 0, h); f.addColorStop(0, "rgba(255,255,255,0)"); f.addColorStop(1, "rgba(255,255,255,0.75)"); g.fillStyle = f; g.fillRect(0, 0, w, h);
      });

      // 채광창 반투명 젖빛 유리
      extraM.skylight = new THREE.MeshStandardMaterial({
        color: "#e6f5fc", emissive: "#b8dce8", emissiveIntensity: 0.48,
        roughness: 0.25, metalness: 0.08, transparent: true, opacity: 0.78, side: THREE.DoubleSide,
      });

      // 사우나 창문 따뜻한 젖빛 유리
      extraM.saunaglass = new THREE.MeshStandardMaterial({
        color: "#ffdfb4", emissive: "#e89844", emissiveIntensity: 0.42,
        roughness: 0.28, metalness: 0.05,
      });

      // 바닥 배수구 스텐 그레이팅
      const bDrainTex = cTex(128, 128, (g, w, h) => {
        g.fillStyle = "#6c7a84"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#18242b";
        for (let x = 14; x < w - 10; x += 15) g.fillRect(x, 12, 7, h - 24);
      });
      extraM.drain = H.lit(new THREE.MeshStandardMaterial({ map: bDrainTex, vertexColors: true, roughness: 0.34, metalness: 0.68 }), 0.12, 0.24);

      const W = hex("#ffffff"), DADO = hex("#366c8a"), BASE = hex("#3c5868"), CEIL = hex("#f0f5f8");
      const WOOD = hex("#f0d8ba"), SAUNA = hex("#fae0be"), SAUNA_DK = hex("#b0865c"), COUNTER = hex("#d8b088");
      const GRANITE = hex("#f2f6f8"), CHROME = hex("#dce6ec"), DARK = hex("#38424a");

      // 바닥 타일(월드 스케일 UV)
      box(gb("tilefloor"), 0, G - 0.25, 0, A.hw, 0.25, A.hd, 0, 2.2, W, { skip: "-y" });

      // ───────── 실내 천장 + 반투명 채광창(하늘이 바로 뚫려 보이지 않고 진짜 목욕탕 실내!) ─────────
      const cy = G + 5.2;
      // 구조 보(가로·세로 콘크리트 빔)
      for (const bx of [-16, -6, 6, 16]) box(gb("concrete"), bx, cy - 0.16, 0, 0.32, 0.26, A.hd, 0, 3.0, CEIL, { skip: "+y" });
      for (const bz of [-11.8, -3.5, 4.5, 11.2]) box(gb("concrete"), 0, cy - 0.16, bz, A.hw, 0.26, 0.32, 0, 3.0, CEIL, { skip: "+y" });
      // 불투명 천장 패널(좌우 탈의실 위 + 사우나 위 + 카운터 띠)
      box(gb("plaster"), -21, cy + 0.12, 0, 5.2, 0.12, A.hd + 0.3, 0, 3.4, CEIL, { skip: "+y" });
      box(gb("plaster"), 21, cy + 0.12, 0, 5.2, 0.12, A.hd + 0.3, 0, 3.4, CEIL, { skip: "+y" });
      box(gb("plaster"), 0, cy + 0.12, 15.8, 16.2, 0.12, 4.5, 0, 3.4, CEIL, { skip: "+y" });
      box(gb("plaster"), 0, cy + 0.12, -11.8, 16.2, 0.12, 1.4, 0, 3.4, CEIL, { skip: "+y" });
      // 중앙 큰 탕 위 & 북쪽 복도 위 반투명 젖빛 채광창(경사 천창 느낌 + 철제 프레임)
      const addSkylight = (cx, cz, hw, hd) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, hd * 2).rotateX(Math.PI / 2), extraM.skylight);
        m.position.set(cx, cy + 0.22, cz); root.add(m);
        for (let sx = -hw + 2.5; sx < hw - 1; sx += 2.5) box(gb("metal"), cx + sx, cy + 0.18, cz, 0.05, 0.06, hd, 0, 2, hex("#8ca0ac"));
      };
      addSkylight(0, -16.1, 15.8, 3.5);
      addSkylight(0, 0.5, 15.8, 10.6);

      // 구형 방수 천장등 12개(줄 + 갓 + 따뜻한 전구 + 바닥/벽 은은한 빛 웅덩이)
      const lampSpots = [
        [-12, -15.8], [0, -15.8], [12, -15.8],
        [-18.5, -1.0], [18.5, -1.0],
        [-7.5, -3.5], [7.5, -3.5],
        [-7.5, 4.5], [0, 4.5], [7.5, 4.5],
        [-6.5, 11.2], [6.5, 11.2],
      ];
      const lampGeo = new THREE.SphereGeometry(0.22, 10, 8);
      const lampMat = new THREE.MeshBasicMaterial({ color: "#fff5dc" });
      const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, lampSpots.length);
      const _lm = new THREE.Matrix4();
      lampSpots.forEach(([lx, lz], i) => {
        rod(gb("metal"), lx, cy - 0.1, lz, lx, cy - 0.72, lz, 0.02, DARK);
        cyl(gb("metal"), lx, cy - 0.78, lz, 0.12, 0.08, 8, DARK, 1);
        _lm.makeTranslation(lx, cy - 0.92, lz); lampInst.setMatrixAt(i, _lm);
        face(gb("pool"), [[lx - 3.2, G + 0.018, lz + 3.2], [lx + 3.2, G + 0.018, lz + 3.2], [lx + 3.2, G + 0.018, lz - 3.2], [lx - 3.2, G + 0.018, lz - 3.2]], 1, hex("#fff0cc"), { unit: [1, 1] });
      });
      lampInst.instanceMatrix.needsUpdate = true;
      root.add(lampInst);

      // 남쪽 메인홀 대형 바다·산 타일 벽화(사우나 사이 z = +19.56)
      const muralMesh = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 3.45), extraM.mural);
      muralMesh.position.set(0, G + 3.05, A.hd - 0.44);
      muralMesh.rotation.y = Math.PI;
      root.add(muralMesh);
      // 벽화 세라믹 몰딩 테두리
      box(gb("tileteal"), 0, G + 4.82, A.hd - 0.44, 9.75, 0.09, 0.08, 0, 1, DADO);
      box(gb("tileteal"), 0, G + 1.28, A.hd - 0.44, 9.75, 0.09, 0.08, 0, 1, DADO);
      box(gb("tileteal"), -9.68, G + 3.05, A.hd - 0.44, 0.09, 1.82, 0.08, 0, 1, DADO);
      box(gb("tileteal"), 9.68, G + 3.05, A.hd - 0.44, 0.09, 1.82, 0.08, 0, 1, DADO);

      // 가상 목욕탕 전통 나무액자 간판(카운터 위 천장 보에 매닮)
      const bSign = H.lit(new THREE.MeshStandardMaterial({
        map: signTex("바닷바람 목욕탕", "#1c5270", "#faf5e6", "온탕 · 냉탕 · 건식/습식 사우나", "#e0c286"),
        roughness: 0.42, metalness: 0.1,
      }), 0.16, 0.18);
      addSign(5.6, 1.02, 0.14, bSign, 0, G + 3.62, -11.8, 0);
      box(gb("planks"), 0, G + 4.18, -11.8, 2.88, 0.06, 0.11, 0, 1.8, SAUNA_DK);
      box(gb("planks"), 0, G + 3.06, -11.8, 2.88, 0.06, 0.11, 0, 1.8, SAUNA_DK);
      rod(gb("metal"), -2.2, G + 4.2, -11.8, -2.2, cy - 0.15, -11.8, 0.025, DARK);
      rod(gb("metal"), 2.2, G + 4.2, -11.8, 2.2, cy - 0.15, -11.8, 0.025, DARK);

      // 외벽 좌우 세면대·거울·수도꼭지·샤워기·바가지(충돌 상자 vanity 와 같은 크기)
      const stoolCols = [hex("#6ab0d8"), hex("#e28da0"), hex("#78c2a4")];
      for (const sx of [-1, 1]) {
        const wx = sx * (A.hw - 0.42);
        const inDir = -sx; // 실내 중앙 방향
        // 세면 선반 띠
        box(gb("tileteal"), wx + inDir * 0.22, G + 0.30, 2.5, 0.22, 0.30, 6.45, 0, 1.8, W, { skip: "-y", ao: G });
        box(gb("concrete"), wx + inDir * 0.24, G + 0.62, 2.5, 0.25, 0.04, 6.5, 0, 2.0, GRANITE);
        contactStrip(gb("contact"), wx + inDir * 0.44, -4.0, wx + inDir * 0.44, 9.0, G + 0.012, 0.45, inDir, 0);
        for (let k = 0; k < 4; k++) {
          const wz = -2.7 + k * 3.45;
          // 거울(스텐 테두리 + 반사 유리)
          box(gb("chrome"), wx + inDir * 0.04, G + 1.48, wz, 0.03, 0.56, 0.42, 0, 1, CHROME);
          box(gb("glass"), wx + inDir * 0.06, G + 1.48, wz, 0.015, 0.51, 0.37, 0, 1, hex("#b8d4e0"));
          // 크롬 수도꼭지 + 빨강/파랑 온냉수 손잡이 + 샤워 슬라이드바
          box(gb("chrome"), wx + inDir * 0.10, G + 0.80, wz, 0.08, 0.04, 0.14, 0, 1, CHROME);
          box(gb("matte"), wx + inDir * 0.14, G + 0.85, wz - 0.08, 0.03, 0.025, 0.025, 0, 1, hex("#d6423a"));
          box(gb("matte"), wx + inDir * 0.14, G + 0.85, wz + 0.08, 0.03, 0.025, 0.025, 0, 1, hex("#2d78c8"));
          rod(gb("chrome"), wx + inDir * 0.08, G + 0.95, wz + 0.52, wx + inDir * 0.08, G + 1.95, wz + 0.52, 0.018, CHROME);
          box(gb("chrome"), wx + inDir * 0.16, G + 1.92, wz + 0.52, 0.08, 0.03, 0.05, 0, 1, CHROME);
          // 선반 위 바가지 + 비누
          cyl(gb("matte"), wx + inDir * 0.29, G + 0.66, wz - 0.36, 0.11, 0.09, 10, stoolCols[k % stoolCols.length], 1, { rTop: 0.13 });
          box(gb("matte"), wx + inDir * 0.36, G + 0.675, wz + 0.26, 0.03, 0.015, 0.045, 0.3, 1, hex("#e9dfc4"));
        }
      }

      // 타일 벽 3단 건축 조립 도우미(걸레받이 + 하단 청록 모자이크 + 볼록 다도몰딩 + 상단 크림 타일)
      const buildTiledWall = (x, z, hw, hd, h, yOff) => {
        const y0 = G + yOff;
        const lowH = Math.min(h, 1.92);
        box(gb("tileteal"), x, y0 + 0.10, z, hw + 0.02, 0.10, hd + 0.02, 0, 1.8, BASE, { skip: "-y" });
        box(gb("tileteal"), x, y0 + lowH / 2, z, hw, lowH / 2, hd, 0, 1.8, W, { skip: "-y", ao: y0, aoK: 0.72, y0 });
        if (h > 1.98) {
          box(gb("tileteal"), x, y0 + 2.01, z, hw + 0.035, 0.09, hd + 0.035, 0, 1.6, DADO);
          const upH = h - 2.10;
          box(gb("tilecream"), x, y0 + 2.10 + upH / 2, z, hw, upH / 2, hd, 0, 1.9, W, { skip: "-y", y0: y0 + 2.10 });
          box(gb("concrete"), x, y0 + h - 0.07, z, hw + 0.04, 0.07, hd + 0.04, 0, 2.2, CEIL);
        } else box(gb("concrete"), x, y0 + h - 0.03, z, hw + 0.03, 0.035, hd + 0.03, 0, 2.2, GRANITE);
      };

      const sTex = softSteamTex();
      for (const it of A.items) {
        if (it.k === "outerwall" || it.k === "tilewall") {
          buildTiledWall(it.x, it.z, it.hw, it.hd, it.h, it.yOff);
          if (it.k === "tilewall") contactBox(gb("contact"), it.x, it.z, it.hw + 0.03, it.hd + 0.03, G + 0.012, 0.45);
        } else if (it.k === "pillar") {
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.05, it.hd + 0.05, G + 0.012, 0.45);
          buildTiledWall(it.x, it.z, it.hw, it.hd, it.h, 0);
          // 기둥 주두(천장 보 만나는 단차)
          box(gb("concrete"), it.x, G + it.h - 0.24, it.z, it.hw + 0.1, 0.14, it.hd + 0.1, 0, 2, CEIL);
        } else if (it.k === "counter") {
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.04, it.hd + 0.04, G + 0.012, 0.48);
          // 리셉션 카운터: 어두운 걸레받이 + 세로 우드 패널 + 화강암 상판 + 수건 더미 + 열쇠함
          box(gb("matte"), it.x, G + 0.07, it.z, it.hw - 0.05, 0.07, it.hd - 0.05, 0, 1.5, DARK, { skip: "-y" });
          box(gb("planks"), it.x, G + 0.14 + (it.h - 0.22) / 2, it.z, it.hw, (it.h - 0.22) / 2, it.hd, 0, 1.7, COUNTER, { skip: "-y", ao: G + 0.14, aoK: 0.72 });
          box(gb("concrete"), it.x, G + it.h - 0.04, it.z, it.hw + 0.1, 0.045, it.hd + 0.1, 0, 2.0, GRANITE);
          // 수건 더미 2묶음 + 작은 열쇠 보관함 + 호출벨
          for (let k = 0; k < 4; k++) {
            box(gb("matte"), it.x - 1.65, G + it.h + 0.035 + k * 0.055, it.z, 0.32, 0.025, 0.24, 0.06 * k, 1, k % 2 ? hex("#f2efe6") : hex("#d6e4ec"));
            box(gb("matte"), it.x - 1.0, G + it.h + 0.035 + k * 0.055, it.z, 0.30, 0.025, 0.24, -0.05 * k, 1, hex("#e8dec8"));
          }
          box(gb("planks"), it.x + 1.55, G + it.h + 0.14, it.z, 0.48, 0.14, 0.22, 0, 1.2, SAUNA_DK);
          cyl(gb("chrome"), it.x + 0.2, G + it.h + 0.01, it.z, 0.07, 0.05, 10, hex("#d4b464"), 1, { rTop: 0.04 });
        } else if (it.k === "bench") {
          contactBox(gb("contact"), it.x, it.z, it.hw, it.hd, G + 0.012, 0.38);
          // 복도 나무 대기 벤치(실제 다리 + 가로 보강 + 3줄 슬랫 좌판!)
          for (const lx of [-it.hw + 0.25, 0, it.hw - 0.25]) {
            box(gb("metal"), it.x + lx, G + (it.h - 0.08) / 2, it.z - it.hd + 0.09, 0.05, (it.h - 0.08) / 2, 0.05, 0, 1, DARK, { skip: "-y" });
            box(gb("metal"), it.x + lx, G + (it.h - 0.08) / 2, it.z + it.hd - 0.09, 0.05, (it.h - 0.08) / 2, 0.05, 0, 1, DARK, { skip: "-y" });
            box(gb("metal"), it.x + lx, G + 0.18, it.z, 0.04, 0.03, it.hd - 0.08, 0, 1, DARK);
          }
          for (const sz of [-0.28, 0, 0.28]) {
            box(gb("planks"), it.x, G + it.h - 0.04, it.z + sz, it.hw, 0.04, 0.12, 0, 1.8, WOOD);
          }
        } else if (it.k === "platform") {
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.04, it.hd + 0.04, G + 0.012, 0.52);
          // 탈의실 원목 평상(다리 6개 + 테두리 에이프런 + 12줄 원목 슬랫 + 목침/수건!)
          const topY = G + it.h - 0.055;
          for (const lx of [-it.hw + 0.18, it.hw - 0.18]) {
            for (const lz of [-it.hd + 0.25, 0, it.hd - 0.25]) {
              box(gb("planks"), it.x + lx, G + (it.h - 0.12) / 2, it.z + lz, 0.09, (it.h - 0.12) / 2, 0.09, 0, 1.5, SAUNA_DK, { skip: "-y" });
            }
          }
          // 둘레 틀 에이프런(안쪽 비워 둬서 진짜 평상 실루엣)
          box(gb("planks"), it.x, G + it.h - 0.16, it.z - it.hd + 0.09, it.hw - 0.06, 0.08, 0.07, 0, 1.8, tint(WOOD, 0.85));
          box(gb("planks"), it.x, G + it.h - 0.16, it.z + it.hd - 0.09, it.hw - 0.06, 0.08, 0.07, 0, 1.8, tint(WOOD, 0.85));
          box(gb("planks"), it.x - it.hw + 0.09, G + it.h - 0.16, it.z, 0.07, 0.08, it.hd - 0.06, 0, 1.8, tint(WOOD, 0.85));
          box(gb("planks"), it.x + it.hw - 0.09, G + it.h - 0.16, it.z, 0.07, 0.08, it.hd - 0.06, 0, 1.8, tint(WOOD, 0.85));
          // 아래쪽 가로 보강대
          box(gb("planks"), it.x, G + 0.24, it.z - it.hd + 0.25, it.hw - 0.2, 0.04, 0.04, 0, 1.5, SAUNA_DK);
          box(gb("planks"), it.x, G + 0.24, it.z + it.hd - 0.25, it.hw - 0.2, 0.04, 0.04, 0, 1.5, SAUNA_DK);
          // 11줄 원목 상판 슬랫
          const nSlats = 11, sW = (it.hw * 2 - 0.08) / nSlats;
          for (let k = 0; k < nSlats; k++) {
            const sx = it.x - it.hw + 0.04 + sW * (k + 0.5);
            box(gb("planks"), sx, topY, it.z, sW * 0.44, 0.045, it.hd, 0, 1.8, k % 2 ? WOOD : tint(WOOD, 0.94));
          }
          // 평상 위 접힌 수건 2장 + 전통 목침 2개
          box(gb("matte"), it.x - 0.65, G + it.h + 0.025, it.z - it.hd + 0.5, 0.34, 0.025, 0.22, 0.12, 1, hex("#e8f0f4"));
          box(gb("matte"), it.x + 0.65, G + it.h + 0.025, it.z + it.hd - 0.55, 0.34, 0.025, 0.22, -0.18, 1, hex("#f4ead6"));
          box(gb("planks"), it.x - 0.55, G + it.h + 0.055, it.z + it.hd - 0.4, 0.18, 0.055, 0.08, 0.08, 1, SAUNA_DK);
          box(gb("planks"), it.x + 0.55, G + it.h + 0.055, it.z - it.hd + 0.4, 0.18, 0.055, 0.08, -0.1, 1, SAUNA_DK);
        } else if (it.k === "locker") {
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.04, it.hd + 0.04, G + 0.012, 0.45);
          // 탈의실 철제 사물함(어두운 밑받침 + 본체 + 3D 칸막이 리브 + 깔끔한 철제 측면판 + 상단 덮개 + 나무 발판)
          box(gb("metal"), it.x, G + 0.06, it.z, it.hw - 0.03, 0.06, it.hd - 0.03, 0, 1.5, DARK, { skip: "-y" });
          box(gb("locker"), it.x, G + 0.12 + (it.h - 0.20) / 2, it.z, it.hw, (it.h - 0.20) / 2, it.hd, 0, 2.0, W, { skip: "-y+z-z", ao: G + 0.12, aoK: 0.78 });
          box(gb("metal"), it.x, G + 0.12 + (it.h - 0.20) / 2, it.z, it.hw - 0.005, (it.h - 0.20) / 2, it.hd, 0, 1.8, hex("#bfb6a2"), { skip: "-y+x-x+y", ao: G + 0.12, aoK: 0.78 });
          box(gb("metal"), it.x, G + it.h - 0.04, it.z, it.hw + 0.03, 0.045, it.hd + 0.03, 0, 1.8, hex("#9c9380"));
          for (let lz = Math.ceil(it.z - it.hd + 0.05); lz < it.z + it.hd; lz++) {   // 문짝 두 칸마다 세로 살
            box(gb("metal"), it.x, G + it.h * 0.52, lz, it.hw + 0.02, it.h * 0.44, 0.025, 0, 1.5, hex("#7d7462"));
          }
          // 옆 나무 발판(얇은 바닥 매트, 충돌 0)
          const matX = it.x + (it.x < 0 ? 1.15 : -1.15) * (Math.abs(it.x) < 20 ? -1 : 1);   // 칸막이에 붙은 줄은 탈의실 쪽
          box(gb("planks"), matX, G + 0.014, it.z, 0.45, 0.014, it.hd - 0.2, 0, 1.4, WOOD, { skip: "-y" });
        } else if (it.k === "wash") {
          // 앉아서 씻는 줄: 청록 타일 받침 + 화강암 선반 + 크림 타일 낮은 벽 + 양쪽 거울·수도꼭지
          contactBox(gb("contact"), it.x, it.z, 0.42, it.hd + 0.02, G + 0.012, 0.42);
          box(gb("tileteal"), it.x, G + 0.2, it.z, 0.36, 0.2, it.hd - 0.03, 0, 1.8, W, { skip: "-y", ao: G, aoK: 0.7 });
          box(gb("concrete"), it.x, G + 0.41, it.z, 0.40, 0.03, it.hd, 0, 2.0, GRANITE);
          box(gb("tilecream"), it.x, G + 0.84, it.z, 0.10, 0.41, it.hd - 0.02, 0, 1.9, W, { skip: "-y+y", ao: G + 0.43, aoK: 0.8, y0: G + 0.44 });
          box(gb("concrete"), it.x, G + 1.27, it.z, 0.12, 0.03, it.hd, 0, 2.0, GRANITE);
          for (const sx of [-1, 1]) for (const oz of [-0.92, 0.92]) {
            box(gb("chrome"), it.x + sx * 0.11, G + 0.94, it.z + oz, 0.012, 0.25, 0.36, 0, 1, CHROME);
            box(gb("glass"), it.x + sx * 0.118, G + 0.94, it.z + oz, 0.01, 0.22, 0.33, 0, 1, hex("#b8d4e0"));
            box(gb("chrome"), it.x + sx * 0.15, G + 0.58, it.z + oz, 0.06, 0.03, 0.11, 0, 1, CHROME);
            rod(gb("chrome"), it.x + sx * 0.2, G + 0.57, it.z + oz, it.x + sx * 0.27, G + 0.5, it.z + oz, 0.02, CHROME);
            box(gb("matte"), it.x + sx * 0.17, G + 0.62, it.z + oz - 0.07, 0.025, 0.02, 0.022, 0, 1, hex("#c94a40"));
            box(gb("matte"), it.x + sx * 0.17, G + 0.62, it.z + oz + 0.07, 0.025, 0.02, 0.022, 0, 1, hex("#3a78b8"));
            box(gb("matte"), it.x + sx * 0.3, G + 0.455, it.z + oz + sx * 0.42, 0.035, 0.015, 0.05, 0.4, 1, hex("#e9dfc4"));
          }
        } else if (it.k === "stool") {
          const c0 = stoolCols[Math.abs(Math.round(it.z * 3.7)) % 3];
          contactBox(gb("contact"), it.x, it.z, it.hw, it.hd, G + 0.012, 0.16);
          box(gb("matte"), it.x, G + 0.24, it.z, it.hw, 0.02, it.hd, 0, 1, c0);
          for (const e of [-1, 1]) box(gb("matte"), it.x + e * (it.hw - 0.03), G + 0.11, it.z, 0.025, 0.11, it.hd - 0.01, 0, 1, tint(c0, 0.84), { skip: "-y+y" });
          box(gb("matte"), it.x, G + 0.13, it.z, it.hw - 0.05, 0.02, 0.02, 0, 1, tint(c0, 0.7));
        } else if (it.k === "stoolstack") {
          // 포개 쌓은 목욕 의자: 어두운 속 + 층마다 앉는 판과 짧은 다리
          const c0 = stoolCols[Math.abs(Math.round(it.z * 2.1 + it.hw)) % 3], n = 7, st = (it.h - 0.26) / (n - 1);
          contactBox(gb("contact"), it.x, it.z, it.hw, it.hd, G + 0.012, 0.26);
          box(gb("matte"), it.x, G + it.h / 2 - 0.02, it.z, it.hw - 0.05, it.h / 2 - 0.02, it.hd - 0.03, 0, 1, tint(c0, 0.3), { skip: "-y+y" });
          for (const e of [-1, 1]) box(gb("matte"), it.x + e * (it.hw - 0.03), G + 0.11, it.z, 0.025, 0.11, it.hd - 0.01, 0, 1, tint(c0, 0.8), { skip: "-y+y" });
          for (let k = 0; k < n; k++) box(gb("matte"), it.x, G + 0.235 + k * st, it.z, it.hw - (k % 2) * 0.012, 0.032, it.hd - (k % 3) * 0.008, 0, 1, tint(c0, 0.9 + (k * 5 % 4) * 0.05));
        } else if (it.k === "basinstack") {
          const c0 = stoolCols[Math.abs(Math.round(it.z)) % 3], n = 7;
          contactBox(gb("contact"), it.x, it.z, it.r * 0.8, it.r * 0.8, G + 0.012, 0.26);
          for (let k = 0; k < n; k++) cyl(gb("matte"), it.x, G + k * it.h / n, it.z, it.r, it.h / n - 0.004, 10, tint(c0, 0.86 + (k * 3 % 5) * 0.045), 1, { rTop: it.r * 0.86, openTop: k < n - 1 });
        } else if (it.k === "shoebox") {
          // 신발장: 원목 틀 + 양면 작은 문짝(4칸 x 5줄, 몇 칸은 열린 빈칸) + 손잡이 홈
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.02, it.hd + 0.02, G + 0.012, 0.42);
          box(gb("matte"), it.x, G + 0.05, it.z, it.hw - 0.04, 0.05, it.hd - 0.04, 0, 1, DARK, { skip: "-y+y" });
          box(gb("paintwood"), it.x, G + 0.1 + (it.h - 0.14) / 2, it.z, it.hw - 0.03, (it.h - 0.14) / 2, it.hd, 0, 1.6, tint(COUNTER, 0.55), { skip: "-y+y", ao: G + 0.1, aoK: 0.74 });
          box(gb("paintwood"), it.x, G + it.h - 0.02, it.z, it.hw + 0.02, 0.025, it.hd + 0.02, 0, 1.6, tint(COUNTER, 1.3));
          const cw = (it.hd * 2 - 0.06) / 4, ch = (it.h - 0.2) / 5;
          for (const sx of [-1, 1]) for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
            const dz = it.z - it.hd + 0.03 + cw * (c + 0.5), dy = G + 0.13 + ch * (r + 0.5), hs = (r * 7 + c * 11 + (sx > 0 ? 5 : 0)) % 9;
            if (hs === 4) { box(gb("matte"), it.x + sx * (it.hw - 0.028), dy, dz, 0.004, ch / 2 - 0.02, cw / 2 - 0.02, 0, 1, hex("#2a2119")); continue; }
            box(gb("paintwood"), it.x + sx * (it.hw - 0.012), dy, dz, 0.014, ch / 2 - 0.012, cw / 2 - 0.012, 0, 1.3, tint(COUNTER, 1.55 + (hs % 4) * 0.13), { skip: sx > 0 ? "-x-y" : "+x-y" });
            box(gb("chrome"), it.x + sx * (it.hw + 0.006), dy + ch * 0.26, dz, 0.006, 0.012, 0.05, 0, 1, hex("#b79f6a"), { skip: sx > 0 ? "-x-y+z-z" : "+x-y+z-z" });
          }
        } else if (it.k === "fridge") {
          // 음료 냉장고(문 앞면 +z): 흰 철판 틀 + 밝은 속 + 선반 넷에 병 줄
          contactBox(gb("contact"), it.x, it.z, it.hw, it.hd, G + 0.012, 0.42);
          const sh0 = hex("#dfe5e6"), zf = it.z + it.hd;
          box(gb("metal"), it.x, G + it.h / 2, it.z - 0.17, it.hw, it.h / 2, it.hd - 0.17, 0, 1.6, sh0, { skip: "-y", ao: G });
          for (const e of [-1, 1]) box(gb("metal"), it.x + e * (it.hw - 0.04), G + it.h / 2, zf - 0.17, 0.04, it.h / 2, 0.17, 0, 1.6, sh0, { skip: "-y", ao: G });
          box(gb("metal"), it.x, G + it.h - 0.13, zf - 0.17, it.hw - 0.08, 0.13, 0.17, 0, 1.6, hex("#3c7f94"));
          box(gb("metal"), it.x, G + 0.12, zf - 0.17, it.hw - 0.08, 0.12, 0.17, 0, 1.6, hex("#58646b"), { skip: "-y" });
          for (let k = 0; k < 4; k++) box(gb("matte"), it.x, G + 0.06 + k * 0.045, zf + 0.002, it.hw - 0.14, 0.008, 0.004, 0, 1, hex("#23292d"));
          face(gb("glow"), [[it.x - it.hw + 0.08, G + 0.24, zf - 0.335], [it.x + it.hw - 0.08, G + 0.24, zf - 0.335], [it.x + it.hw - 0.08, G + it.h - 0.26, zf - 0.335], [it.x - it.hw + 0.08, G + it.h - 0.26, zf - 0.335]], 1, hex("#c3d6da"));
          const drinks = [hex("#efe6cf"), hex("#d9a45a"), hex("#7f4a2c"), hex("#c9d8c0")];
          for (let r = 0; r < 4; r++) {
            const sy = G + 0.27 + r * 0.355;
            box(gb("chrome"), it.x, sy, zf - 0.19, it.hw - 0.08, 0.01, 0.13, 0, 1, CHROME);
            for (let b = 0; b < 7; b++) cyl(gb("matte"), it.x - 0.36 + b * 0.12, sy + 0.01, zf - 0.15, 0.042, r % 2 ? 0.2 : 0.24, 6, tint(drinks[(r + (b > 3 ? 1 : 0)) % 4], 0.92 + (b % 3) * 0.05), 1, { rTop: 0.022 });
          }
          rod(gb("chrome"), it.x + it.hw - 0.05, G + 0.75, zf + 0.03, it.x + it.hw - 0.05, G + 1.25, zf + 0.03, 0.016, CHROME);
        } else if (it.k === "scale") {
          // 체중계: 고무판 발판 + 기둥 + 눈금판
          contactBox(gb("contact"), it.x, it.z, it.hw, it.hd, G + 0.012, 0.3);
          box(gb("metal"), it.x, G + 0.045, it.z, it.hw, 0.045, it.hd, 0, 1, hex("#6f7f86"), { skip: "-y" });
          box(gb("matte"), it.x, G + 0.095, it.z, it.hw - 0.03, 0.006, it.hd - 0.04, 0, 1, hex("#2c3236"));
          box(gb("metal"), it.x, G + 0.52, it.z + 0.36, 0.1, 0.52, 0.05, 0, 1, hex("#cfd6d6"), { skip: "-y", ao: G });
          box(gb("metal"), it.x, G + 1.2, it.z + 0.36, 0.15, 0.16, 0.075, 0, 1, hex("#6f7f86"));
          box(gb("matte"), it.x, G + 1.2, it.z + 0.282, 0.125, 0.13, 0.004, 0, 1, hex("#ece8da"));
          for (let k = 0; k < 7; k++) { const a = -1.2 + k * 0.4; box(gb("matte"), it.x + Math.sin(a) * 0.1, G + 1.16 + Math.cos(a) * 0.1, it.z + 0.276, 0.004, 0.012, 0.003, 0, 1, DARK); }
          rod(gb("matte"), it.x, G + 1.16, it.z + 0.274, it.x - 0.05, G + 1.24, it.z + 0.274, 0.006, hex("#b8382e"));
        } else if (it.k === "rack") {
          // 대야·수건 선반: 뒤판(탈의실 쪽) + 옆판 + 선반 다섯 + 얹은 대야·수건
          contactBox(gb("contact"), it.x, it.z, it.hw, it.hd, G + 0.012, 0.42);
          box(gb("paintwood"), it.x + it.side * (it.hw - 0.03), G + it.h / 2, it.z, 0.03, it.h / 2, it.hd, 0, 1.7, tint(COUNTER, 1.25), { skip: "-y", ao: G });
          for (const e of [-1, 0, 1]) box(gb("paintwood"), it.x + it.side * (it.hw + 0.012), G + it.h / 2 + e * (it.h / 2 - 0.08), it.z, 0.012, 0.07, it.hd, 0, 1.7, tint(COUNTER, 1.7));
          for (const e of [-1, 1]) box(gb("paintwood"), it.x + it.side * (it.hw + 0.01), G + it.h / 2, it.z + e * (it.hd - 0.07), 0.01, it.h / 2, 0.06, 0, 1.7, tint(COUNTER, 1.6), { skip: "-y" });
          for (const e of [-1, 0, 1]) box(gb("paintwood"), it.x - it.side * 0.03, G + it.h / 2, it.z + e * (it.hd - 0.025), it.hw - 0.03, it.h / 2, 0.025, 0, 1.7, tint(COUNTER, 1.4), { skip: "-y", ao: G });
          for (let r = 0; r < 5; r++) {
            const sy = G + 0.1 + r * (it.h - 0.125) / 4;
            box(gb("paintwood"), it.x - it.side * 0.03, sy, it.z, it.hw - 0.03, 0.022, it.hd - 0.05, 0, 1.7, tint(COUNTER, 1.5));
            if (r < 4) for (let c = 0; c < 4; c++) {
              const oz = it.z - 0.72 + c * 0.48, ox = it.x - it.side * 0.06, hs = (r * 3 + c * 5) % 4;
              if (hs < 2) for (let k = 0; k < 2 + hs; k++) cyl(gb("matte"), ox, sy + 0.022 + k * 0.085, oz, 0.165, 0.08, 10, tint(stoolCols[(r + c) % 3], 0.88 + k * 0.05), 1, { rTop: 0.14, openTop: k < 1 + hs });
              else for (let k = 0; k < hs + 1; k++) box(gb("matte"), ox, sy + 0.05 + k * 0.058, oz, 0.17, 0.026, 0.15, 0.04 * (k - 1), 1, tint(hs === 2 ? hex("#e9e3d4") : hex("#a9c3cc"), 0.9 + k * 0.04), { skip: "-y" });
            }
          }
        } else if (it.k === "mosaic") {
          // 탕 사이 가림벽: 짙은 타일 밑단 + 연못 모자이크 두 면 + 화강암 기둥·갓
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.02, it.hd + 0.02, G + 0.012, 0.5);
          box(gb("tileteal"), it.x, G + 0.16, it.z, it.hw, 0.16, it.hd, 0, 1.8, BASE, { skip: "-y", ao: G });
          for (const e of [-1, 1]) box(gb("concrete"), it.x, G + it.h / 2 + 0.1, it.z + e * (it.hd - 0.1), it.hw, it.h / 2 - 0.22, 0.1, 0, 2.0, GRANITE, { skip: "-y+y" });
          box(gb("concrete"), it.x, G + it.h - 0.06, it.z, it.hw + 0.03, 0.06, it.hd + 0.03, 0, 2.0, GRANITE);
          for (const sx of [-1, 1]) {
            const px = it.x + sx * (it.hw - 0.03), z0 = it.z + sx * (it.hd - 0.2), z1 = it.z - sx * (it.hd - 0.2), y0 = G + 0.32, y1 = G + it.h - 0.12;
            face(gb("mosaic"), [[px, y0, z0], [px, y0, z1], [px, y1, z1], [px, y1, z0]], 1, W, { uvr: it.hd > 1.55 ? [0, 0, 1, 1] : [1, 0, 0.06, 1], ao: y0, aoK: 0.72 });
          }
        } else if (it.k === "spout") {
          // 탕 돌벽: 크기 다른 자연석을 다섯 줄로 쌓음 + 화강암 갓 + 물 나오는 턱(냉탕 넓게 / 온탕 놋쇠 물구멍)
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.02, it.hd + 0.02, G + 0.012, 0.5);
          const SR = window.ISLE_SIM ? window.ISLE_SIM.rng(it.hot ? 611 : 613) : () => 0.5, stone = tint(it.hot ? hex("#cbb8a0") : hex("#b4c1c4"), 2.1);
          box(gb("concrete"), it.x, G + (it.h - 0.1) / 2, it.z, it.hw - 0.05, (it.h - 0.1) / 2, it.hd - 0.05, 0, 1.6, tint(stone, 0.24), { skip: "-y+y", ao: G });
          let y0 = G;
          for (let r = 0; r < 5; r++) {
            const rh2 = r < 4 ? 0.36 + (r % 2) * 0.04 : G + it.h - 0.1 - y0;
            let x0 = it.x - it.hw, k = 0;
            while (x0 < it.x + it.hw - 0.05) {
              let sw = 0.34 + SR() * 0.34; if (it.x + it.hw - x0 - sw < 0.28) sw = it.x + it.hw - x0;
              const c0 = tint(stone, 0.74 + SR() * 0.42), dp = SR() * 0.03;
              for (const e of [-1, 1]) box(gb("concrete"), x0 + sw / 2, y0 + rh2 / 2, it.z + e * (it.hd - 0.05 - dp / 2), sw / 2 - 0.012, rh2 / 2 - 0.012, 0.05 - dp / 2, 0, 1.1 + SR() * 0.5, c0, { skip: e > 0 ? "-z" : "+z", ao: G });
              x0 += sw; k++;
            }
            for (const e of [-1, 1]) box(gb("concrete"), it.x + e * (it.hw - 0.05), y0 + rh2 / 2, it.z, 0.05, rh2 / 2 - 0.012, it.hd - 0.09, 0, 1.3, tint(stone, 0.8 + SR() * 0.3), { skip: e > 0 ? "-x" : "+x", ao: G });
            y0 += rh2;
          }
          box(gb("concrete"), it.x, G + it.h - 0.05, it.z, it.hw + 0.04, 0.055, it.hd + 0.04, 0, 1.8, GRANITE);
          const lz = it.z - it.hd - 0.02;
          if (it.hot) { box(gb("chrome"), it.x, G + 1.12, lz, 0.2, 0.06, 0.06, 0, 1, hex("#c39a4e")); box(gb("chrome"), it.x, G + 1.2, lz + 0.03, 0.26, 0.03, 0.04, 0, 1, hex("#a57f3c")); }
          else box(gb("concrete"), it.x, G + 1.38, lz, 0.94, 0.045, 0.06, 0, 1.6, GRANITE);
        } else if (it.k === "scrub") {
          // 세신 침대: 타일 받침 + 두 겹 비닐 깔개 + 접은 수건
          contactBox(gb("contact"), it.x, it.z, it.hw, it.hd, G + 0.012, 0.42);
          box(gb("tileteal"), it.x, G + 0.27, it.z, it.hw - 0.05, 0.27, it.hd - 0.05, 0, 1.8, W, { skip: "-y+y", ao: G, aoK: 0.7 });
          box(gb("concrete"), it.x, G + 0.56, it.z, it.hw - 0.01, 0.025, it.hd - 0.01, 0, 1.8, GRANITE);
          box(gb("matte"), it.x, G + 0.645, it.z, it.hw - 0.02, 0.06, it.hd - 0.02, 0, 1, hex("#3f7a78"));
          box(gb("matte"), it.x, G + 0.715, it.z, it.hw - 0.05, 0.014, it.hd - 0.05, 0, 1, hex("#5a9a94"));
          box(gb("matte"), it.x, G + 0.755, it.z + it.hd - 0.24, 0.24, 0.026, 0.13, 0.05, 1, hex("#e9e3d4"));
          for (const e of [-0.32, 0.32]) box(gb("matte"), it.x, G + 0.647, it.z + e, it.hw - 0.012, 0.062, 0.008, 0, 1, hex("#2c5a58"));
        } else if (it.k === "sbench") {
          // 사우나 앉은 자리: 앞판 + 널 네 줄
          box(gb("planks"), it.x, G + 0.19, it.z - it.hd + 0.04, it.hw - 0.02, 0.19, 0.03, 0, 1.6, SAUNA_DK, { skip: "-y", ao: G });
          for (const e of [-1, 1]) box(gb("planks"), it.x + e * (it.hw - 0.04), G + 0.19, it.z, 0.03, 0.19, it.hd - 0.02, 0, 1.6, SAUNA_DK, { skip: "-y" });
          for (let k = 0; k < 4; k++) box(gb("planks"), it.x, G + it.h - 0.03, it.z - it.hd + 0.1 + k * 0.2, it.hw, 0.03, 0.088, 0, 1.8, tint(SAUNA, 0.9 + (k % 3) * 0.05));
        } else if (it.k === "saunawall" || it.k === "saunaroof") {
          box(gb("planks"), it.x, G + it.yOff + it.h / 2, it.z, it.hw, it.h / 2, it.hd, 0, 1.8, SAUNA, { skip: "-y", ao: G, aoK: 0.70 });
        } else if (it.k === "sauna") {
          contactBox(gb("contact"), it.x, it.z, it.hw + 0.24, it.hd + 0.24, G + 0.012, 0.52);
          // 편백 사우나 모서리 진한 목재 기둥 + 북문/안쪽문 목재 프레임
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            box(gb("planks"), it.x + sx * (it.hw + 0.08), G + it.h / 2, it.z + sz * (it.hd + 0.08), 0.12, it.h / 2 + 0.1, 0.12, 0, 1.5, SAUNA_DK, { skip: "-y" });
          }
          // 북쪽 문틀 + 따뜻한 반투명 관람창(북벽 양옆)
          box(gb("planks"), it.x - 1.08, G + 1.12, it.z - it.hd, 0.07, 1.12, 0.28, 0, 1.5, SAUNA_DK, { skip: "-y" });
          box(gb("planks"), it.x + 1.08, G + 1.12, it.z - it.hd, 0.07, 1.12, 0.28, 0, 1.5, SAUNA_DK, { skip: "-y" });
          box(gb("planks"), it.x, G + 2.26, it.z - it.hd, 1.16, 0.07, 0.30, 0, 1.5, SAUNA_DK);
          for (const [wx, dz] of [[it.x + it.side * it.hw, -1.7], [it.x - it.side * it.hw, 1.7]]) {   // 12/24 바깥문·안쪽문 틀
            for (const e of [-1, 1]) box(gb("planks"), wx, G + 1.12, it.z + dz + e * 1.0, 0.28, 1.12, 0.06, 0, 1.5, SAUNA_DK, { skip: "-y" });
            box(gb("planks"), wx, G + 2.28, it.z + dz, 0.29, 0.07, 1.06, 0, 1.5, SAUNA_DK);
          }
          // 사우나 전면 창문(따뜻한 호박빛 발광 유리)
          for (const wx of [-2.3, 2.3]) {
            box(gb("planks"), it.x + wx, G + 1.55, it.z - it.hd - 0.14, 0.62, 0.44, 0.06, 0, 1.2, SAUNA_DK);
            const winM = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.74), extraM.saunaglass);
            winM.position.set(it.x + wx, G + 1.55, it.z - it.hd - 0.22);
            winM.rotation.y = Math.PI;
            root.add(winM);
          }
          // 내부 따뜻한 호박색 천장등 + 빛 웅덩이
          box(gb("glow"), it.x, G + it.h - 0.06, it.z, 0.45, 0.04, 0.45, 0, 1, hex("#ffcf86"));
          face(gb("pool"), [[it.x - 2.6, G + 0.018, it.z + 2.2], [it.x + 2.6, G + 0.018, it.z + 2.2], [it.x + 2.6, G + 0.018, it.z - 2.2], [it.x - 2.6, G + 0.018, it.z - 2.2]], 1, hex("#ffb966"), { unit: [1, 1] });
          // 구석 사우나 화산석 난로(바깥 남쪽 모서리에 배치 — 문·봇 경로에서 완전히 벗어남)
          const stX = it.x + it.side * 2.75, stZ = it.z + 2.3;
          box(gb("metal"), stX, G + 0.42, stZ, 0.44, 0.42, 0.44, 0, 1.2, DARK, { skip: "-y" });
          box(gb("glow"), stX, G + 0.85, stZ, 0.36, 0.05, 0.36, 0, 1, hex("#ff7c34"));
          for (let rk = 0; rk < 5; rk++) {
            const rx = stX + Math.cos(rk * 1.26) * 0.2, rz = stZ + Math.sin(rk * 1.26) * 0.2;
            cyl(gb("concrete"), rx, G + 0.86, rz, 0.11, 0.10, 6, hex("#4a4846"), 1);
          }
          // 사우나 나무 현판
          const sLbl = H.lit(new THREE.MeshStandardMaterial({
            map: signTex(it.side < 0 ? "건식 사우나" : "습식 사우나", "#5a3216", "#ffe8bf", it.side < 0 ? "DRY SAUNA 85°C" : "STEAM SAUNA 65°C", "#c48a4a"),
            roughness: 0.48, metalness: 0.06,
          }), 0.16, 0.16);
          addSign(2.25, 0.54, 0.08, sLbl, it.x, G + 2.66, it.z - it.hd - 0.24, 0);
        } else if (it.k === "pool") {
          // ───────── 큰 탕 (화강암 턱 + 수중 계단 + 스텐 손잡이 + 수중 타일 + 윤슬 셰이더 + 온도 표지 + 물줄기) ─────────
          const rw = 0.30, rh = 0.18;
          // 탕 테두리 화강암 불노즈 턱
          box(gb("concrete"), it.x, G + rh / 2, it.z - it.hd, it.hw + 0.08, rh / 2, rw / 2, 0, 1.8, GRANITE, { skip: "-y" });
          box(gb("concrete"), it.x, G + rh / 2, it.z + it.hd, it.hw + 0.08, rh / 2, rw / 2, 0, 1.8, GRANITE, { skip: "-y" });
          box(gb("concrete"), it.x - it.hw, G + rh / 2, it.z, rw / 2, rh / 2, it.hd + 0.08, 0, 1.8, GRANITE, { skip: "-y" });
          box(gb("concrete"), it.x + it.hw, G + rh / 2, it.z, rw / 2, rh / 2, it.hd + 0.08, 0, 1.8, GRANITE, { skip: "-y" });
          // 수중 타일 바닥(짙은 청록/남색) + 코너 수중 계단 2단
          const bedCol = it.hot ? hex("#328a94") : hex("#266a9e");
          box(gb("tileteal"), it.x, G + 0.015, it.z, it.hw - 0.15, 0.015, it.hd - 0.15, 0, 1.5, bedCol, { skip: "-y" });
          const stDir = it.hot ? 1 : -1;
          box(gb("tileteal"), it.x + stDir * (it.hw - 0.75), G + 0.06, it.z - it.hd + 0.65, 0.62, 0.06, 0.45, 0, 1.4, tint(GRANITE, 0.88), { skip: "-y" });
          // 남쪽 돌벽(spout)에 붙은 온도 명판
          const pSign = H.lit(new THREE.MeshStandardMaterial({
            map: signTex(it.hot ? "온탕 41°C" : "냉탕 18°C", it.hot ? "#a83e30" : "#1e6696", "#fff8ec"),
            roughness: 0.36, metalness: 0.1,
          }), 0.18, 0.18);
          addSign(1.16, 0.36, 0.05, pSign, it.x, G + 1.78, it.z + it.hd + 0.15, 0);
          // 애니메이션 윤슬(코스틱) 수면 셰이더
          const wShader = it.hot
            ? makeWaterShader("#1e828c", "#48c2c8", "#e2fff8", 0.74, 0.42)
            : makeWaterShader("#1a5a96", "#3aa2dc", "#e4f4ff", 0.74, 0.46);
          animShaders.push(wShader);
          const surf = new THREE.Mesh(new THREE.PlaneGeometry(it.hw * 2 - 0.32, it.hd * 2 - 0.32).rotateX(-Math.PI / 2), wShader);
          surf.position.set(it.x, G + 0.11, it.z); surf.renderOrder = 1;
          root.add(surf);
          // 물줄기(냉탕 = 넓은 폭포, 온탕 = 물구멍 아래 한 줄기. 약한 기기 qual 0 생략)
          if (opts.qual !== 0) {
            const fw = it.hot ? 0.34 : 1.7, fh = it.hot ? 0.95 : 1.24;
            const stream = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ map: fallTex, color: it.hot ? "#d6f2ee" : "#d2e8f4", transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
            stream.position.set(it.x, G + 0.11 + fh / 2, it.z + it.hd + 0.06); stream.rotation.y = Math.PI;
            root.add(stream);
          }
          // 가벼운 김 서림 효과(적이 잘 보이도록 투명하게, 약한 기기 qual 0 은 1~2장으로 절감)
          const nSt = opts.qual === 0 ? (it.hot ? 2 : 0) : mobile ? (it.hot ? 6 : 2) : (it.hot ? 11 : 4);
          for (let i = 0; i < nSt; i++) {
            const sm = new THREE.SpriteMaterial({ map: sTex, transparent: true, opacity: it.hot ? 0.15 : 0.08, depthWrite: false });
            const sp = new THREE.Sprite(sm);
            const ox = it.x + (((i * 37) % 10) / 10 - 0.5) * (it.hw * 1.5);
            const oz = it.z + (((i * 53) % 10) / 10 - 0.5) * (it.hd * 1.5);
            const sc = 2.6 + (i % 3) * 0.9;
            sp.scale.set(sc, sc * 0.7, 1);
            sp.position.set(ox, G + 0.9 + (i % 4) * 0.45, oz);
            sp.userData = { ox, oz, ph: i * 1.1, baseY: G + 0.72, hot: it.hot };
            root.add(sp);
            steamSprites.push(sp);
          }
        } else if (it.k === "drain") {
          box(gb("matte"), it.x, G + 0.012, it.z, 0.50, 0.012, 0.50, 0, 1, BASE, { skip: "-y" });
          box(gb("drain"), it.x, G + 0.022, it.z, 0.42, 0.012, 0.42, 0, 0.85, W, { skip: "-y", unit: [1, 1] });
        }
      }

      flush(extraM, { tilefloor: true, plaster: true, drain: true, glow: true, glass: true });

      // 바닥 배수구에서 차오르는 밀물 수면(애니메이션 셰이더)
      const dShader = makeWaterShader("#1e7e9e", "#48c2dc", "#e8fbff", 0.64, 0.40);
      animShaders.push(dShader);
      riseWater = new THREE.Mesh(new THREE.PlaneGeometry(A.hw * 2 - 0.6, A.hd * 2 - 0.6).rotateX(-Math.PI / 2), dShader);
      riseWater.position.y = G - 0.15; riseWater.visible = false; riseWater.renderOrder = 2;
      root.add(riseWater);
    }

    // 밀물 원 벽 (makeZoneWall 이 heightAt 기준으로 바닥 높이 G 에 자동 배치)
    const zone = H.makeZoneWall(world);
    root.add(zone.wall, zone.band);

    const rain = V.rain && kind === "roof" ? H.makeRain(mobile) : null;
    if (rain) root.add(rain);

    function update(t, st) {
      sky.material.uniforms.uTime.value = t;
      zone.update(t, st.zone);
      if (rain) { rain.material.uniforms.uTime.value = t; if (opts.camera) rain.material.uniforms.uCam.value.copy(opts.camera.position); }
      for (let i = 0; i < animShaders.length; i++) animShaders[i].uniforms.uTime.value = t;
      if (riseWater && st.zone) {
        const dm = window.ISLE_SIM && window.ISLE_SIM.duelMapOf ? window.ISLE_SIM.duelMapOf(st) : { r0: 36, r1: 6 };
        const shrinkK = Math.max(0, Math.min(1, (dm.r0 - st.zone.r) / Math.max(1, dm.r0 - dm.r1)));
        if (kind === "roof") {
          riseWater.position.y = 2.5 + shrinkK * (G - 2.15) + Math.sin(t * 1.8) * 0.08;
        } else {
          riseWater.visible = shrinkK > 0.01;
          riseWater.position.y = G + 0.03 + shrinkK * 0.34 + Math.sin(t * 2.2) * 0.025;
        }
      }
      if (steamSprites.length) {
        for (let i = 0; i < steamSprites.length; i++) {
          const sp = steamSprites[i], u = sp.userData;
          const cyc = ((t * 0.26 + u.ph) % 3.0) / 3.0;
          sp.position.y = u.baseY + cyc * 2.3;
          sp.position.x = u.ox + Math.sin(t * 0.68 + u.ph) * 0.42;
          sp.material.opacity = Math.sin(cyc * Math.PI) * (u.hot ? 0.15 : 0.08);
        }
      }
      if (swayClothes.length) {
        for (let i = 0; i < swayClothes.length; i++) {
          const cl = swayClothes[i];
          cl.rotation.x = Math.sin(t * 2.1 + cl.userData.ph) * 0.14;
        }
      }
    }

    root.updateMatrixWorld(true);
    const look = kind === "bath"
      ? Object.assign({}, V.light, { hemiI: Math.max(1.5, V.light.hemiI), sunI: Math.min(2.3, V.light.sunI), sky: "#e4f2f8", gnd: "#a8bec8", exp: 1.0 })
      : V.light;
    return {
      root, sunDir, fog, update, pickupMesh: H.pickupMesh, sky, water: riseWater, terrain: null,
      setDist: () => {}, setMenu: () => {}, crowns: { near: () => [] }, setClear: () => {},
      variant: vid, look, rain, arena: kind,
    };
  }

  return { build };
})();
