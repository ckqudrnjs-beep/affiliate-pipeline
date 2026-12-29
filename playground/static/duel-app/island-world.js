/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬: 섬 그리기(하늘·바다·지형·야자수·바위·풀·우리 장소·물건 받침대·밀물 벽). 그림 파일 없이 전부 코드로.
// 게임 상태는 ISLE_SIM, 여기선 보이는 것만.
window.ISLE_WORLD = (() => {
  "use strict";
  let THREE;
  const SUN_DIR_ARR = [-0.76, 0.21, 0.40];   // 늦은 오후: 서쪽에서 낮게
  // 12/15 같은 섬 변형(BK '섬 변형 먼저'): 시간·날씨만 바뀜(땅·물건·판 규칙 그대로). 그리기 호출은 늘지 않게(비안개의 빗줄기 +1 은 안개에 묻히는 먼 섬 −1 로 맞춤)
  // sky: 하늘 위·수평선·해 쪽 따뜻한 빛·구름 밝은 면·그늘 면·수평선 띠·바다 너머, cov = 구름 덮임(0 = 한낮), disc = 해 원반
  // water: 물빛 곱·하늘 비침 아래·위·반짝임 색 · light: island.js 가 해·반구광·보조광·노출·적 테두리 빛에 씀 · wet = 땅·벽 젖음(0~1)
  const VARIANTS = {
    day: { name: "한낮", sun: SUN_DIR_ARR, fog: ["#c7cfc9", 0.0036],
      sky: { zen: [0.10, 0.33, 0.74], hor: [0.86, 0.82, 0.72], warm: [1.0, 0.64, 0.34], cB: [1.0, 0.97, 0.93], cS: [0.52, 0.60, 0.74], band: [0.86, 0.84, 0.78], below: [0.70, 0.76, 0.78], cov: 0, disc: 1 },
      water: { tint: [1, 1, 1], lo: [0.62, 0.76, 0.84], hi: [0.34, 0.54, 0.78], spec: [1.0, 0.82, 0.55] },
      light: { sun: "#ffce98", sunI: 4.6, sky: "#b4d2ea", gnd: "#8f9a78", hemiI: 1.12, fill: "#9ec4e6", fillI: 0.55, exp: 1.0, rim: [0.62, 0.66, 0.52], rimK: 1 }, wet: 0, far: ["#cdd5d1", 1] },
    dawn: { name: "새벽", sun: [0.74, 0.17, -0.42], fog: ["#c3c2d4", 0.0046],
      sky: { zen: [0.27, 0.36, 0.62], hor: [0.95, 0.76, 0.76], warm: [1.0, 0.60, 0.56], cB: [1.0, 0.86, 0.86], cS: [0.56, 0.56, 0.72], band: [0.86, 0.80, 0.86], below: [0.70, 0.70, 0.80], cov: 0.02, disc: 0.8 },
      water: { mix: [0.56, 0.52, 0.66, 0.22], tint: [0.90, 0.86, 0.98], lo: [0.78, 0.72, 0.82], hi: [0.36, 0.44, 0.70], spec: [1.0, 0.74, 0.70] },
      light: { sun: "#ffcdb8", sunI: 2.9, sky: "#aebbe2", gnd: "#7c7f8c", hemiI: 1.3, fill: "#b4aee6", fillI: 0.65, exp: 1.02, rim: [0.70, 0.74, 0.90], rimK: 1.5 }, wet: 0.15, far: ["#c7c4d6", 1] },
    sunset: { name: "노을", sun: [-0.84, 0.115, 0.30], fog: ["#d6b49c", 0.0040],
      sky: { zen: [0.17, 0.25, 0.54], hor: [1.0, 0.57, 0.30], warm: [1.0, 0.40, 0.14], cB: [1.0, 0.78, 0.55], cS: [0.52, 0.44, 0.56], band: [0.96, 0.72, 0.56], below: [0.80, 0.66, 0.58], cov: 0.03, disc: 1.2 },
      water: { mix: [0.68, 0.36, 0.25, 0.50], tint: [1.05, 0.74, 0.72], lo: [0.96, 0.70, 0.50], hi: [0.38, 0.40, 0.62], spec: [1.0, 0.58, 0.28] },
      light: { sun: "#ffa562", sunI: 3.5, sky: "#c6b0b6", gnd: "#7e6c58", hemiI: 1.2, fill: "#8ea4da", fillI: 0.55, exp: 1.0, rim: [0.84, 0.74, 0.62], rimK: 1.3 }, wet: 0, far: ["#dcbca6", 1] },
    rain: { name: "비안개", sun: [-0.42, 0.78, 0.30], fog: ["#9da8ad", 0.0056],
      sky: { zen: [0.48, 0.54, 0.60], hor: [0.68, 0.72, 0.74], warm: [0.70, 0.73, 0.75], cB: [0.74, 0.77, 0.80], cS: [0.44, 0.48, 0.53], band: [0.62, 0.67, 0.70], below: [0.60, 0.66, 0.69], cov: 0.16, disc: 0 },
      water: { tint: [0.66, 0.74, 0.76], lo: [0.60, 0.66, 0.69], hi: [0.48, 0.54, 0.58], spec: [0.55, 0.60, 0.64] },
      light: { sun: "#d4dce4", sunI: 1.2, sky: "#b4c0c8", gnd: "#646c60", hemiI: 1.55, fill: "#a6b8cc", fillI: 0.6, exp: 1.0, rim: [0.78, 0.84, 0.90], rimK: 1.5 }, wet: 1, far: ["#9da8ad", 0], rain: true },
  };
  const VARIANT_IDS = ["day", "dawn", "sunset", "rain"];
  const WET_U = { value: 0 };   // 땅·건물 젖음(비안개 1)

  // ───────── 작은 도움 ─────────
  function colorGeo(geo, col) {
    geo = geo.index ? geo.toNonIndexed() : geo;
    const n = geo.attributes.position.count, c = new Float32Array(n * 3);
    const cc = new THREE.Color(col);
    for (let i = 0; i < n; i++) { c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    if (geo.attributes.uv) geo.deleteAttribute("uv");
    return geo;
  }
  function merge(list) {
    let m = window.THREE_EXT.BufferGeometryUtils.mergeGeometries(list, false);
    if (m.attributes.normal) m.deleteAttribute("normal");
    m = window.THREE_EXT.BufferGeometryUtils.mergeVertices(m, 1e-3);   // 각진 면 → 부드러운 면
    m.computeVertexNormals();
    return m;
  }
  function jitter(geo, amt, seed) {
    const p = geo.attributes.position, R = ISLE_SIM.rng(seed);
    // 같은 자리 꼭짓점은 같이 움직이게(틈 방지)
    const map = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      let d = map.get(key);
      if (!d) { d = [(R() - 0.5) * amt, (R() - 0.5) * amt, (R() - 0.5) * amt]; map.set(key, d); }
      p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
    }
    return geo;
  }
  function canvasTex(size, draw, repeat) {
    const c = document.createElement("canvas"); c.width = c.height = size;
    draw(c.getContext("2d"), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repeat) t.repeat.set(repeat, repeat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function noiseTex(size, base, amp, seed, repeat) {
    const R = ISLE_SIM.rng(seed);
    return canvasTex(size, (g, s) => {
      g.fillStyle = base; g.fillRect(0, 0, s, s);
      for (let i = 0; i < s * s / 6; i++) {
        const v = Math.floor(R() * amp);
        g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${(v / 255).toFixed(3)})`;
        const w = 1 + Math.floor(R() * 3);
        g.fillRect(Math.floor(R() * s), Math.floor(R() * s), w, w);
      }
    }, repeat);
  }
  // ───────── 잡음 무늬(이어 붙여도 티 안 나게) ─────────
  function tileNoise(seed) {
    const R = ISLE_SIM.rng(seed), G = 64, g = new Float32Array(G * G);
    for (let i = 0; i < g.length; i++) g[i] = R();
    const n = (u, v, f) => {
      const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y);
      let fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const i0 = ((i % f) + f) % f, i1 = (i0 + 1) % f, j0 = ((j % f) + f) % f, j1 = (j0 + 1) % f;
      const a = g[j0 * G + i0], b = g[j0 * G + i1], c = g[j1 * G + i0], d = g[j1 * G + i1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
    n.fbm = (u, v, f, oct) => { let s = 0, a = 0.5, t = 0; for (let o = 0; o < oct && f <= G; o++) { s += n(u, v, f) * a; t += a; f *= 2; a *= 0.5; } return s / t; };
    return n;
  }
  // 점마다 색을 계산해 그리는 무늬. fn(u,v) → [r,g,b,a] (0~255)
  function pixTex(size, fn, after) {
    return canvasTex(size, (g, s) => {
      const im = g.createImageData(s, s), d = im.data;
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const c = fn(x / s, y / s), i = (y * s + x) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c.length > 3 ? c[3] : 255;
      }
      g.putImageData(im, 0, 0);
      if (after) after(g, s);
    });
  }
  let LOW = false;   // 휴대폰: 무늬 크기·개수 줄임
  const TS = n => LOW ? n / 2 : n;
  function groundTex() {
    return M("groundTex", () => { const n = tileNoise(71), R = ISLE_SIM.rng(72); return pixTex(TS(512), (u, v) => {
      const k = 150 + (n.fbm(u, v, 4, 4) - 0.5) * 120 + (n(u, v, 64) - 0.5) * 46 + (n(u + 0.37, v + 0.11, 32) - 0.5) * 30;
      return [k, k, k];
    }, (g, s) => {
      // 풀잎·흙 알갱이 같은 짧은 획
      for (let i = 0; i < s * 9; i++) {
        const x = R() * s, y = R() * s, l = 2 + R() * 5, a = R() * 6.28;
        g.strokeStyle = R() < 0.5 ? `rgba(255,255,255,${0.05 + R() * 0.12})` : `rgba(0,0,0,${0.06 + R() * 0.16})`;
        g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      for (let i = 0; i < s; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "30,24,16" : "235,230,210"},${0.12 + R() * 0.25})`; g.beginPath(); g.arc(R() * s, R() * s, 0.6 + R() * 1.6, 0, 6.28); g.fill(); }
    }); });
  }
  function rockTex() {
    return M("rockTex", () => { const n = tileNoise(81); return pixTex(TS(256), (u, v) => {
      const a = n.fbm(u, v, 4, 4), b = n.fbm(u + 0.5, v + 0.2, 8, 3);
      const crack = Math.min(1, Math.abs(b - 0.5) * 44);          // 0 = 금
      const strata = Math.sin((v + a * 0.25) * 40) * 0.5 + 0.5;    // 켜
      const k = (150 + (a - 0.5) * 80 + (n(u, v, 64) - 0.5) * 44 + (n(u + 0.3, v + 0.6, 32) - 0.5) * 30 + strata * 8) * (0.84 + 0.16 * crack);
      return [k, k * 0.985, k * 0.96];
    }); });
  }
  function leafTex() {
    return M("leafTex", () => { const R = ISLE_SIM.rng(91); return canvasTex(TS(256), (g, s) => {
      g.fillStyle = "#8f8f8f"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const x = R() * s, y = R() * s, r = (3 + R() * 6) * s / 256, a = R() * 3.14, k = R();
        for (const [ox, oy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) {
          g.fillStyle = k < 0.4 ? `rgba(50,62,38,${0.22 + R() * 0.25})` : `rgba(${225 + R() * 30},${235 + R() * 20},${190 + R() * 40},${0.45 + R() * 0.4})`;
          g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.45, a, 0, 6.28); g.fill();
        }
      }
    }); });
  }
  // 12/23 잎 무늬 한 장(블라인드 '굵은 만화 테두리 잎'): 실제 잎 사진(Poly Haven CC0, tex/LICENSE.md)으로 엮은 가지 뭉치. 나무·덤불·귤나무가 같이 씀(한 점에 무늬 한 번 읽기 그대로).
  //  칸(u): 0~0.1875 나무껍질 · 0.195~0.355 막힌 잎 바닥(속심) · 0.367 민무늬(열매) · 0.375~ 뚫린 가지 뭉치 2줄 × 3칸(왼줄 = 나무: 잔잎·둥근 잎·귤잎, 오른줄 = 덤불: 손바닥 잎·길쭉한 잎·깃꼴 잎).
  //  잎 평균 밝기는 예전 회색 바탕과 같음 → 색은 꼭짓점·개체 색이 정함. 줄인 그림(멀리)은 잎이 덮는 넓이가 그대로이게 미리 구워 둠(멀리서 잎이 사라지거나 반짝이지 않게).
  //  파일: 왼쪽 큰 그림 + 오른쪽 줄인 그림들, 위 = 색 · 아래 = 뚫림. 폰·약한 기기는 512 판. 받기 전엔 그린 잎으로 시작
  let RND = null;
  const LEAF_V = "20261223b", LU = { bark: [0.004, 0.18], core: [0.198, 0.35], flat: 0.3672, fade: 0.19, card: 0.374 };
  // 구워 둔 무늬 받기: draw = 받기 전에 쓸 작은 그림(투명한 곳 색은 회색으로 채워 가장자리가 검게 번지지 않게)
  function bakedTex(name, px, draw) {
    return M("baked_" + name + px, () => {
      const s = 128, c = document.createElement("canvas"); c.width = c.height = s; const g = c.getContext("2d"); draw(g, s);
      const d0 = new Uint8Array(g.getImageData(0, 0, s, s).data.buffer.slice(0)); for (let i = 0; i < d0.length; i += 4) if (d0[i + 3] < 8) d0[i] = d0[i + 1] = d0[i + 2] = 143;
      const t = new THREE.DataTexture(d0, s, s, THREE.RGBAFormat);
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LOW && PHOTO_OFF ? 1 : 4; t.needsUpdate = true;
      const img = new Image();
      img.onload = () => { try {
        const W = px * 1.5, k = document.createElement("canvas"); k.width = W; k.height = px * 2; const q = k.getContext("2d", { willReadFrequently: true }); q.drawImage(img, 0, 0);
        const d = q.getImageData(0, 0, W, px * 2).data, mips = [], low = px * W * 4;
        for (let n = px, x0 = 0, y0 = 0; n >= 1; n >>= 1) {
          const o = new Uint8Array(n * n * 4);
          for (let y = 0, j = 0; y < n; y++) for (let x = 0, i = ((y0 + y) * W + x0) * 4; x < n; x++, i += 4, j += 4) { o[j] = d[i]; o[j + 1] = d[i + 1]; o[j + 2] = d[i + 2]; o[j + 3] = d[i + low]; }
          mips.push({ data: o, width: n, height: n }); if (n === px) x0 = px; else y0 += n;
        }
        t.dispose(); t.image = { data: mips[0].data, width: px, height: px }; t.mipmaps = mips; t.generateMipmaps = false; t.needsUpdate = true;
        if (RND && RND.initTexture) RND.initTexture(t);   // 받자마자 올려 둠(판 도중 멈칫 없음)
      } catch (e) {} };
      img.src = "tex/" + name + "_" + px + ".webp?v=" + LEAF_V;
      return t; });
  }
  function treeTex() {
    return bakedTex("leaf", LOW && (PHOTO_OFF || LEANW) ? 512 : 1024, (g, s) => { const R = ISLE_SIM.rng(93);
      g.fillStyle = "#8f8f8f"; g.fillRect(0, 0, s * 0.375, s);
      for (let cx = 0; cx < 2; cx++) for (let cy = 0; cy < 3; cy++) for (let i = 0; i < 60; i++) {
        const a = R() * 6.283, d = Math.sqrt(R()) * 0.36, v = Math.round(100 + i * 1.1 + R() * 20); g.fillStyle = `rgb(${v},${v + 2},${v - 6})`;
        g.beginPath(); g.ellipse((0.375 + (cx + 0.5 + Math.cos(a) * d) * 0.3125) * s, (cy + 0.5 + Math.sin(a) * d) / 3 * s, 5, 2, a, 0, 6.28); g.fill();
      } });
  }
  // 잎 카드 모음(두 삼각형, 재질이 양면·법선 안 뒤집음). 빛깔·법선은 꼭짓점마다: shade(점, 색) · norm(점, 법선). bend = 마주 보는 두 귀를 뒤로 젖힘(판판한 종이로 안 보이게)
  function cardSet() {
    const V = THREE.Vector3, pos = [], nor = [], uv = [], col = [], a = new V(), b = new V(), n = new V(), P = [0, 1, 2, 3].map(() => new V()), cc = new THREE.Color(), cs = [[-1, -1, 0.004, 0.008], [1, -1, 0.996, 0.008], [1, 1, 0.996, 0.992], [-1, 1, 0.004, 0.992]];
    return {
      add(c, face, t, hs, colm, row, shade, norm, bend = 0.3) {
        a.crossVectors(face, t).normalize(); b.crossVectors(face, a).normalize();
        cs.forEach(([sa, sb], i) => P[i].copy(c).addScaledVector(a, sa * hs).addScaledVector(b, sb * hs).addScaledVector(face, i % 2 ? -bend * hs : bend * 0.25 * hs));
        for (const i of [0, 1, 2, 0, 2, 3]) { const q = P[i]; pos.push(q.x, q.y, q.z); norm(q, n); n.normalize(); nor.push(n.x, n.y, n.z); uv.push(0.375 + (colm + cs[i][2]) * 0.3125, 20 + (row + cs[i][3]) / 3); shade(q, cc); col.push(cc.r, cc.g, cc.b); }
      },
      geo() { const G = new THREE.BufferGeometry(), F = (k, arr, m) => G.setAttribute(k, new THREE.Float32BufferAttribute(arr, m)); F("position", pos, 3); F("normal", nor, 3); F("uv", uv, 2); F("color", col, 3); return G; }
    };
  }
  // 속심(가림 덩어리)의 무늬 자리: 면마다 '막힌 잎 바닥'에서 제 크기만큼 오려 씀(어두운 잎 무더기로 보임)
  function coreUV(g, R) {
    const p = g.attributes.position, u = g.attributes.uv, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); const L = B.length() || 1, x = C.dot(B) / L, h = Math.sqrt(Math.max(0, C.lengthSq() - x * x)), v0 = 20 + R(), k = LU.core, m = v => k[0] + Math.min(1, Math.max(0, v / 0.72)) * (k[1] - k[0]);
      u.setXY(i, m(0), v0); u.setXY(i + 1, m(0), v0 + L / 4.3); u.setXY(i + 2, m(h), v0 + x / 4.3); }
    return g;
  }
  // 마을(island-town)·결투장(island-arena) 나무·산울타리도 같은 잎 무늬·같은 부드러운 가장자리(무늬 한 장을 같이 씀, 따로 받지 않음)
  const leafMat = mobile => patch(leafSoft(grassSide(lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, map: treeTex(), alphaTest: 0.4 }), mobile ? 0.17 : 0.09, 0.3)), !mobile, LU.card, LU.fade), "townleaf", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= 2.2;"); });
  // 야자(12/23): 왼쪽 반 = 줄기(실제 야자 껍질 사진, 세로로 이어 붙음, 가로는 거울처럼 접어 씀), 오른쪽 반 = 깃꼴 잎 한 장(가는 작은잎 108장, 나란한 잎맥, 테두리 선 없음. tex/palm_*.webp 로 구워 둠)
  function palmTex() {
    return bakedTex("palm", LOW ? 512 : 1024, (g, s) => { const R = ISLE_SIM.rng(95), h = s / 2;
      g.fillStyle = "#bcb8ae"; g.fillRect(0, 0, h, s);
      for (let k = 0; k < 40; k++) for (const sd of [-1, 1]) { const y = (0.02 + 0.95 * k / 40) * s, v = Math.round(160 + R() * 50), e = Math.min(s - 1, y + h * 0.35); g.strokeStyle = `rgb(${v},${v},${v - 30})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(h * 1.5, y); g.lineTo(h * (1.5 + sd * 0.47), e); g.stroke(); } });
  }
  // 12/22 집 겉면 실사 무늬(블라인드 비평 '벽이 물방울 얼룩', '사진 같은 땅 옆 만화 같은 집'): 소금장터가 이미 쓰는 Poly Haven CC0 사진(tex/town/*_d_512.jpg, 새 파일 없음)을
  //  받아 벽·지붕·마루 캔버스에 다시 그림(밝기 비율만 뽑아 집 색을 입힘). 무늬 수·그리기 호출·점마다 무늬 읽기 횟수는 그대로. 가장 낮은 화질은 받지 않음(그린 무늬의 평균 색만 씀).
  const PHOTO = {}, PHOTO_WAIT = []; let PHOTO_OFF = false, LEANW = false;   // LEANW(12/25): 약한 폰 — 잎 무늬를 작은 판으로(받는 양 336 → 101KB, 그래픽 메모리 5.6 → 1.4MB)
  function photoPx(name, s, cb) {
    if (typeof Image === "undefined") return;
    if (PHOTO_OFF) { PHOTO_WAIT.push([name, s, cb]); return; }   // 화질을 올려 다시 지을 때 받음
    const key = name + s; let p = PHOTO[key];
    if (!p) {
      p = PHOTO[key] = { d: null, mean: 1, q: [] };
      const img = new Image();
      img.onload = () => { try {
        const c = document.createElement("canvas"); c.width = c.height = s; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, s, s);
        const d = g.getImageData(0, 0, s, s).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15;
        p.d = d; p.mean = m / (s * s); for (const f of p.q.splice(0)) { try { f(p); } catch (e) {} }
      } catch (e) {} };
      img.src = "tex/town/" + name + "_d_512.jpg?v=20261216";
    }
    if (p.d) cb(p); else p.q.push(cb);
  }
  function photos(names, s, cb) { const got = []; let n = 0; names.forEach((nm, i) => photoPx(nm, s, p => { got[i] = p; if (++n === names.length) cb(got); })); }
  // 캔버스 무늬를 점마다 다시 칠함: fn(d, s) 가 점 배열을 고치고, after(g, s) 가 그 위에 선을 그림
  function repaint(tex, fn, after) {
    const cv = tex.image, s = cv.width, g = cv.getContext("2d"), im = g.getImageData(0, 0, s, s);
    fn(im.data, s); g.putImageData(im, 0, 0); if (after) after(g, s); tex.needsUpdate = true;
  }
  const lumAt = (p, j) => (p.d[j] * 0.3 + p.d[j + 1] * 0.55 + p.d[j + 2] * 0.15) / p.mean;
  // 12/22 BK 가 GPT 로 그려 준 마을 겉면(tex/town/{slate,tingate}_*, 출처 tex/town/LICENSE.md): 색까지 그대로 쓰는 무늬 한 장. 사진이 오기 전·가장 낮은 화질은 평균 색 줄무늬
  function sheetTex(name, rx, ry) {
    return M("sheet" + name + rx + "_" + ry, () => { const [cr, cg, cb] = name === "slate" ? [136, 135, 126] : [89, 119, 138], n = name === "slate" ? 10 : 16;
      const t = canvasTex(LOW ? 256 : 512, (g, s) => { g.fillStyle = `rgb(${cr},${cg},${cb})`; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { const x = i * s / n, w = s / n, gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, "rgba(0,0,0,0.3)"); gr.addColorStop(0.5, "rgba(255,255,255,0.14)"); gr.addColorStop(1, "rgba(0,0,0,0.3)"); g.fillStyle = gr; g.fillRect(x, 0, w, s); } });
      t.repeat.set(rx, ry);
      photos([name], t.image.width, ([A]) => repaint(t, d => { for (let i = 0; i < d.length; i += 4) { d[i] = A.d[i]; d[i + 1] = A.d[i + 1]; d[i + 2] = A.d[i + 2]; } }));
      return t; });
  }
  // 지붕: 밝기만(색은 재질 색으로 입힘). 기와 = 실사 돌기와 줄 + 이끼 낀 줄눈, 골함석 = 실사 골 + 벗겨져 녹슨 자리
  function roofTex(kind) {
    return M("roofTex" + kind, () => { const R = ISLE_SIM.rng(kind === "tin" ? 97 : 96), tin = kind === "tin"; const t = canvasTex(LOW ? 256 : 512, (g, s) => {
      const u = s / 256;
      g.fillStyle = "#c8c8c8"; g.fillRect(0, 0, s, s);
      if (tin) {
        for (let x = 0; x < s; x += 16 * u) { const gr = g.createLinearGradient(x, 0, x + 16 * u, 0); gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(0.5, "rgba(255,255,255,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0.35)"); g.fillStyle = gr; g.fillRect(x, 0, 16 * u, s); }
        for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${120 + R() * 40},${50 + R() * 25},20,${R() * 0.5})`; g.fillRect(R() * s, R() * s, (3 + R() * 10) * u, (8 + R() * 50) * u); }
      } else {
        const rows = 8, rh = s / rows, cw = s / 8;
        for (let r = 0; r < rows; r++) for (let c = -1; c < 9; c++) {
          const x = c * cw + (r % 2) * cw / 2, y = r * rh, k = 150 + Math.floor(R() * 90);
          g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x + u, y, cw - 2 * u, rh);
          const gr = g.createLinearGradient(0, y, 0, y + rh); gr.addColorStop(0, "rgba(0,0,0,0.5)"); gr.addColorStop(0.25, "rgba(0,0,0,0)"); gr.addColorStop(0.85, "rgba(255,255,255,0.15)"); gr.addColorStop(1, "rgba(255,255,255,0.3)");
          g.fillStyle = gr; g.fillRect(x + u, y, cw - 2 * u, rh);
          g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x, y, 1.5 * u, rh);
        }
      }
    }); t.repeat.set(tin ? 3 : 2, 1);
    photos([tin ? "corrugated" : "rooftile"], t.image.width, ([A]) => repaint(t, (d, s) => {
      for (let i = 0; i < s * s * 4; i += 4) {
        const l = lumAt(A, i), warm = (A.d[i] - A.d[i + 2]) / 255, grn = (A.d[i + 1] - A.d[i + 2]) / 255;
        if (tin) { const v = Math.min(1.4, Math.max(0.42, Math.pow(l, 0.85))) * 184, k = Math.min(1, Math.max(0, (warm - 0.05) / 0.12));   // 벗겨진 자리는 녹 빛
          d[i] = Math.min(255, v * (1 + 0.22 * k)); d[i + 1] = v * (1 - 0.2 * k); d[i + 2] = v * (1 - 0.42 * k); }
        else { const v = Math.min(1.35, Math.max(0.38, Math.pow(l, 0.95))) * 180, k = Math.min(1, Math.max(0, (grn - 0.03) / 0.08));   // 줄눈 이끼
          d[i] = v * (1 - 0.26 * k); d[i + 1] = v * (1 - 0.12 * k); d[i + 2] = v * (1 - 0.46 * k); }
      }
    }));
    return t; });
  }
  function crateTex() {
    return M("crateTex", () => { const R = ISLE_SIM.rng(98); let cv = null; const tex = canvasTex(TS(512), (g, s) => { cv = g.canvas;
      for (let i = 0; i < 6; i++) { const k = 150 + Math.floor(R() * 50); g.fillStyle = `rgb(${k},${Math.floor(k * 0.76)},${Math.floor(k * 0.5)})`; g.fillRect(0, i * s / 6, s, s / 6); g.fillStyle = "rgba(30,18,8,0.6)"; g.fillRect(0, i * s / 6, s, 2); }
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(50,30,12,${0.08 + R() * 0.2})`; g.fillRect(R() * s, R() * s, 12 + R() * 50, 1); }
      const b = s * 0.11; g.fillStyle = "#7d5a36";
      g.fillRect(0, 0, s, b); g.fillRect(0, s - b, s, b); g.fillRect(0, 0, b, s); g.fillRect(s - b, 0, b, s);
      g.save(); g.translate(s / 2, s / 2); g.rotate(Math.PI / 4); g.fillRect(-s * 0.62, -b / 2, s * 1.24, b); g.restore();
      g.strokeStyle = "rgba(25,14,6,0.7)"; g.lineWidth = 2; g.strokeRect(b, b, s - 2 * b, s - 2 * b); g.strokeRect(1, 1, s - 2, s - 2);
      g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(0, 0, s, 3); g.fillRect(0, 0, 3, s);
      g.fillStyle = "#2b2118"; for (const [x, y] of [[b / 2, b / 2], [s - b / 2, b / 2], [b / 2, s - b / 2], [s - b / 2, s - b / 2]]) { g.beginPath(); g.arc(x, y, 3, 0, 6.28); g.fill(); }
      const gr = g.createLinearGradient(0, s, 0, s * 0.72); gr.addColorStop(0, "rgba(40,28,14,0.5)"); gr.addColorStop(1, "rgba(40,28,14,0)"); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    });
    // 12/22 BK '주황 단색으로 보이는 것은 유치해 보일 수 있음': 그린 주황 상자 → 실사 낡은 널빤지(이미 있는 tex/town/planks, Poly Haven CC0)로 다시 그림. 사진을 못 받으면 위 그림 그대로.
    const img = new Image();
    img.onload = () => { try {
      const g = cv.getContext("2d"), s = cv.width, b = s * 0.12;
      const u = s / 256;
      // 널 하나: 사진 결 + 널마다 다른 바램(주황 대신 볕에 바랜 회갈색) + 위 모서리 닳은 빛 · 아래 모서리 그늘(모서리 깎임)
      const plank = (cx, cy, w, h, ang, sx, lift, tint = "206,180,142") => { g.save(); g.translate(cx, cy); g.rotate(ang); g.drawImage(img, sx, 0, 50, 512, -w / 2, -h / 2, w, h); g.fillStyle = `rgba(${tint},${lift})`; g.fillRect(-w / 2, -h / 2, w, h);
        g.fillStyle = "rgba(255,236,200,0.20)"; g.fillRect(-w / 2, -h / 2, 1.6 * u, h); g.fillStyle = "rgba(12,8,4,0.40)"; g.fillRect(w / 2 - 1.8 * u, -h / 2, 1.8 * u, h); g.restore(); };
      const nail = (x, y) => { g.fillStyle = "rgba(20,12,6,0.45)"; g.beginPath(); g.ellipse(x, y + 1.6 * u, 2.6 * u, 3.4 * u, 0, 0, 6.283); g.fill(); g.fillStyle = "#1a1613"; g.beginPath(); g.arc(x, y, 1.7 * u, 0, 6.283); g.fill(); g.fillStyle = "rgba(190,180,165,0.75)"; g.fillRect(x - 0.9 * u, y - 1.0 * u, 1.1 * u, 0.8 * u); };   // 못(머리 빛 + 아래로 번진 녹)
      g.fillStyle = "#120c07"; g.fillRect(0, 0, s, s);   // 널 사이 틈 = 속 어둠
      const N = 5, ph = (s - 2 * b) / N, gap = 3.4 * u; for (let i = 0; i < N; i++) plank(s / 2, b + (i + 0.5) * ph, ph - gap, s, -Math.PI / 2, [62, 170, 278, 8, 224][i], [0.42, 0.31, 0.46, 0.36, 0.40][i], ["206,180,142", "186,160,124", "198,184,158", "212,176,130", "190,170,140"][i]);   // 바탕: 가로 널 다섯(사이 틈)
      for (let i = 0; i < N; i++) for (const x of [b + 7 * u, s - b - 7 * u]) nail(x, b + (i + 0.5) * ph);
      { const e = 11 * u; for (const [x, y, w, h, x0, y0, x1, y1] of [[b, b, s - 2 * b, e, 0, b, 0, b + e], [b, b, e * 0.8, s - 2 * b, b, 0, b + e * 0.8, 0], [s - b - e * 0.6, b, e * 0.6, s - 2 * b, s - b, 0, s - b - e * 0.6, 0]]) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, "rgba(0,0,0,0.62)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(x, y, w, h); } }   // 테두리 각목이 드리운 그늘
      g.save(); g.translate(s / 2 + 3 * u, s / 2 + 4 * u); g.rotate(Math.PI / 4); g.fillStyle = "rgba(0,0,0,0.38)"; g.fillRect(-b * 0.62, -s * 0.62, b * 1.24, s * 1.24); g.restore();
      plank(s / 2, s / 2, b, s * 1.24, Math.PI / 4, 332, 0.46, "214,186,144");   // 빗댄 각목
      const cr = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
      cr(0, 0, s, b, () => plank(s / 2, b / 2, b, s, -Math.PI / 2, 116, 0.48, "214,188,148")); cr(0, s - b, s, b, () => plank(s / 2, s - b / 2, b, s, -Math.PI / 2, 386, 0.36, "186,160,122"));
      cr(0, 0, b, s, () => plank(b / 2, s / 2, b, s, 0, 440, 0.46, "210,184,146")); cr(s - b, 0, b, s, () => plank(s - b / 2, s / 2, b, s, 0, 8, 0.42, "204,176,138"));   // 테두리 각목 넷(세로가 가로 위에 맞닿음)
      g.fillStyle = "rgba(10,6,3,0.7)"; for (const y of [b, s - b]) { g.fillRect(0, y - 0.7 * u, b, 1.4 * u); g.fillRect(s - b, y - 0.7 * u, b, 1.4 * u); }   // 맞댄 자리 금
      for (const x of [b / 2, s - b / 2]) for (const y of [b * 0.3, b * 0.72, s - b * 0.72, s - b * 0.3]) nail(x + (y < s / 2 ? 2 : -2) * u, y);
      g.fillStyle = "rgba(238,214,170,0.42)"; g.fillRect(0, 0, s, 2.2 * u); g.fillRect(0, 0, 2.2 * u, s); g.fillRect(s - 2.2 * u, 0, 2.2 * u, s);   // 바깥 모서리 닳은 빛
      { const q = g.createLinearGradient(0, s, 0, s * 0.66); q.addColorStop(0, "rgba(30,22,13,0.5)"); q.addColorStop(1, "rgba(30,22,13,0)"); g.fillStyle = q; g.fillRect(0, 0, s, s); }   // 바닥 쪽 때
      tex.needsUpdate = true;
    } catch (e) {} };
    img.src = "tex/town/planks_d_512.jpg?v=20261216";
    return tex; });
  }
  // 12/24 나무 궤짝(13차 채점 '무늬만 입힌 네모'): 널은 안으로 들어가고 테두리 각목·빗댄 각목이 튀어나온 모양 + 깎인 바깥 모서리. 겉 크기는 예전 상자와 똑같이 ±1(부딪힘 상자 그대로)
  //  무늬 자리는 crateTex 의 테두리(12%)·빗댄 각목에 맞춤. lo = 폰·중간 화질(빗댄 각목은 무늬로만, 모서리 깎임 없음, 삼각형 68)
  function crateGeo(lo) {
    const pos = [], nr = [], uv = [], idx = [], F = 0.76, D = lo ? 0.94 : 0.925, E = lo ? 1 : 0.968;
    const push = (P, n, U) => { const v = pos.length / 3; P.forEach((p, i) => { pos.push(...p); nr.push(...n); uv.push(...U[i]); }); for (let i = 1; i < P.length - 1; i++) idx.push(v, v + i, v + i + 1); };
    const face = (n, u, v, kind) => {   // kind 2 = 빗댄 각목까지, 1 = 테두리만, 0 = 판판
      const at = (a, b, d) => [0, 1, 2].map(i => u[i] * a + v[i] * b + n[i] * d), T = (a, b) => [(a + 1) / 2, (b + 1) / 2];
      const q = (L, d) => push(L.map(p => at(p[0], p[1], d)), n, L.map(p => T(p[0], p[1])));
      const lip = (A, B, m, d0, d1, sh) => { const N = [0, 1, 2].map(i => u[i] * m[0] + v[i] * m[1]), S = p => T(p[0] - m[0] * sh, p[1] - m[1] * sh); push([at(A[0], A[1], d0), at(B[0], B[1], d0), at(B[0], B[1], d1), at(A[0], A[1], d1)], N, [S(A), S(B), T(B[0], B[1]), T(A[0], A[1])]); };
      if (!kind) return q([[-E, -E], [E, -E], [E, E], [-E, E]], 1);
      q([[-E, -E], [-F, -E], [-F, E], [-E, E]], 1); q([[F, -E], [E, -E], [E, E], [F, E]], 1); q([[-F, -E], [F, -E], [F, -F], [-F, -F]], 1); q([[-F, F], [F, F], [F, E], [-F, E]], 1);
      const Q = lo ? D : F; q([[-F, -F], [F, -F], [F, Q], [-F, Q]], D);
      lip([-F, -F], [-F, F], [1, 0], D, 1, 0.05); lip([F, F], [F, -F], [-1, 0], D, 1, 0.05); lip([F, -F], [-F, -F], [0, 1], D, 1, 0.05); if (!lo) lip([-F, F], [F, F], [0, -1], D, 1, 0.05);   // 폰은 아래를 보는 턱만 뺌(위에서 내려다보면 안 보임)
      if (kind > 1) { const w = 0.112 * 0.7071, m = F - 0.02, h = 0.7071, d = 0.982;   // 빗댄 각목(왼쪽 아래 → 오른쪽 위), 끝은 테두리 밑으로
        q([[-m + w, -m - w], [m + w, m - w], [m - w, m + w], [-m - w, -m + w]], d); lip([m + w, m - w], [-m + w, -m - w], [h, -h], D, d, 0.03); lip([-m - w, -m + w], [m - w, m + w], [-h, h], D, d, 0.03); }
    };
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], M1 = a => a.map(q => -q), k = lo ? 1 : 2;
    face(Z, X, Y, k); face(M1(Z), M1(X), Y, k); face(X, M1(Z), Y, k); face(M1(X), Z, Y, k); face(Y, X, M1(Z), lo ? 0 : 1); face(M1(Y), X, Z, 0);
    if (!lo) { const s2 = 0.7071, s3 = 0.57735;
      const bev = (ax, sa, bx, sb, cx) => { const P = (a, b, c) => { const p = [0, 0, 0]; p[ax] = sa * a; p[bx] = sb * b; p[cx] = c; return p; }, n = [0, 0, 0]; n[ax] = sa * s2; n[bx] = sb * s2; let L = [P(1, E, -E), P(1, E, E), P(E, 1, E), P(E, 1, -E)]; const e = (i, j) => L[i].map((q, t) => L[j][t] - q), a = e(0, 1), b = e(0, 2), cr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let U = [[0.996, 0.02], [0.996, 0.98], [0.99, 0.98], [0.99, 0.02]]; if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { L = L.reverse(); U = U.reverse(); } push(L, n, U); };
      for (const a of [-1, 1]) for (const b of [-1, 1]) { bev(0, a, 2, b, 1); bev(0, a, 1, b, 2); bev(2, a, 1, b, 0); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) { const L = [[a, b * E, c * E], [a * E, b, c * E], [a * E, b * E, c]]; if (a * b * c < 0) L.reverse(); push(L, [a * s3, b * s3, c * s3], [[0.99, 0.99], [0.995, 0.99], [0.995, 0.995]]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  // 12/22 드럼통 무늬: 옅은 회색 줄무늬 → 위 3/4 = 옆면(불룩한 띠 두 줄의 빛·그늘, 위아래 테, 바랜 칠 띠, 녹·빗물 줄·긁힘, 민무늬 표시), 왼쪽 아래 1/4 = 뚜껑(테·마개 둘·고인 물 녹).
  //  색은 재질·인스턴스 색이 곱해짐. 글자·상표 없음(동그라미+막대 표시만). 실사 미장 사진 밝기로 얼룩을 한 번 더(새 파일 0)
  function barrelTex() {
    return M("barrelTex", () => { const R = ISLE_SIM.rng(99); const t = canvasTex(LOW ? 128 : 256, (g, s) => {
      const u = s / 256, H = s * 0.75, wrap = f => { for (const ox of [0, -s, s]) f(ox); };
      g.fillStyle = "#cdcdcd"; g.fillRect(0, 0, s, s);
      { const y0 = H * 0.44, y1 = H * 0.56; g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(0, y0, s, y1 - y0); }   // 바랜 칠 띠
      wrap(ox => { const x = s * 0.27 + ox, y = H * 0.2; g.fillStyle = "rgba(28,28,30,0.6)"; g.beginPath(); g.arc(x, y, 9 * u, 0, 6.283); g.fill(); g.fillStyle = "#cdcdcd"; g.fillRect(x - 10 * u, y - 1.5 * u, 20 * u, 3 * u); g.fillStyle = "rgba(28,28,30,0.6)"; for (let k = 0; k < 3; k++) g.fillRect(x + (14 + k * 6) * u, y - 8 * u, 3.5 * u, 16 * u); });   // 민무늬 표시(동그라미 + 막대 셋)
      for (let i = 0; i < 520; i++) { const x = R() * s, y = R() * H, w = (1 + R() * 2) * u, h = (4 + R() * 30) * u; g.fillStyle = R() < 0.55 ? `rgba(70,45,30,${0.05 + R() * 0.13})` : `rgba(255,255,255,${0.04 + R() * 0.1})`; wrap(ox => g.fillRect(x + ox, y, w, h)); }
      for (let i = 0; i < 30; i++) { const x = R() * s, y = H * (0.12 + R() * 0.88), r = (3 + R() * 11) * u, a = 0.3 + R() * 0.35, st = 1 + R() * 2;   // 녹 얼룩 + 아래로 흐른 줄
        wrap(ox => { const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r); gr.addColorStop(0, `rgba(104,54,24,${a})`); gr.addColorStop(0.6, `rgba(104,54,24,${a * 0.5})`); gr.addColorStop(1, "rgba(104,54,24,0)"); g.fillStyle = gr; g.fillRect(x + ox - r, y - r, 2 * r, 2 * r); g.fillStyle = `rgba(96,50,24,${a * 0.35})`; g.fillRect(x + ox - r * 0.3, y, r * 0.6, r * st * 2); }); }
      for (let i = 0; i < 40; i++) { const x = R() * s, y = R() * H, w = (6 + R() * 26) * u, a = (R() - 0.5) * 0.5; g.strokeStyle = `rgba(245,245,245,${0.25 + R() * 0.3})`; g.lineWidth = 0.8 * u; wrap(ox => { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + w, y + w * a); g.stroke(); }); }   // 긁힌 자국
      for (const vr of [0.335, 0.665]) { const y = H * (1 - vr); let gr = g.createLinearGradient(0, y - 6 * u, 0, y); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,0.6)"); g.fillStyle = gr; g.fillRect(0, y - 6 * u, s, 6 * u);
        gr = g.createLinearGradient(0, y, 0, y + 11 * u); gr.addColorStop(0, "rgba(0,0,0,0.62)"); gr.addColorStop(0.35, "rgba(0,0,0,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, y, s, 11 * u); }   // 불룩한 띠: 위는 빛, 아래는 그늘
      g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(0, 0, s, 3 * u); g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(0, 3 * u, s, 3 * u); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, H - 7 * u, s, 2 * u);   // 위아래 테
      { const gr = g.createLinearGradient(0, H, 0, H * 0.66); gr.addColorStop(0, "rgba(46,26,14,0.7)"); gr.addColorStop(0.4, "rgba(60,34,18,0.3)"); gr.addColorStop(1, "rgba(60,34,18,0)"); g.fillStyle = gr; g.fillRect(0, 0, s, H); }   // 바닥 쪽 흙때·녹
      // 뚜껑
      const L = s / 4, cx = L / 2, cy = H + L / 2; g.fillStyle = "#8c8c8c"; g.fillRect(0, H, s, L); g.fillStyle = "#b4b4b4"; g.beginPath(); g.arc(cx, cy, L * 0.47, 0, 6.283); g.fill();
      { const gr = g.createRadialGradient(cx, cy, L * 0.2, cx, cy, L * 0.47); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.82, "rgba(0,0,0,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.55)"); g.fillStyle = gr; g.fillRect(0, H, L, L); }
      g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 1.2 * u; g.beginPath(); g.arc(cx, cy, L * 0.33, 0, 6.283); g.stroke();
      { const gr = g.createRadialGradient(cx + L * 0.08, cy + L * 0.1, 0, cx + L * 0.08, cy + L * 0.1, L * 0.3); gr.addColorStop(0, "rgba(110,58,26,0.55)"); gr.addColorStop(1, "rgba(110,58,26,0)"); g.fillStyle = gr; g.fillRect(0, H, L, L); }
      for (const [bx, by, br] of [[-0.24, -0.06, 0.075], [0.22, 0.12, 0.045]]) { g.fillStyle = "#4a4a4a"; g.beginPath(); g.arc(cx + bx * L, cy + by * L, br * L, 0, 6.283); g.fill(); g.fillStyle = "#c9c9c9"; g.beginPath(); g.arc(cx + bx * L - 0.6 * u, cy + by * L - 0.6 * u, br * L * 0.6, 0, 6.283); g.fill(); }
    });
    photos(["plaster"], t.image.width, ([A]) => repaint(t, (d, s) => { for (let i = 0; i < s * s * 4; i += 4) { const k = Math.min(1.14, Math.max(0.74, Math.pow(lumAt(A, i), 2.6))); d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } }));
    return t; });
  }
  // 12/22 소품 결 무늬(울타리·등 기둥·긴 의자·널 더미·방 안 살림): 짧은 가로 줄 잡음 → 실사 널빤지의 널 속 결(세로로 흐름, 네 널을 이음 없이 섞음). 회색(색은 꼭짓점 색)
  function grainTex() {
    return M("grainTex", () => { const R = ISLE_SIM.rng(101); const t = canvasTex(LOW ? 128 : 256, (g, s) => {
      g.fillStyle = "#d6d6d6"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.55 ? "0,0,0" : "255,255,255"},${0.04 + R() * 0.13})`; g.fillRect(R() * s, R() * s, 1 + R() * 1.5, 6 + R() * 26); }
    });
    photos(["planks"], t.image.width, ([A]) => repaint(t, (d, s) => { const bw = s / 9, bd = [1, 6, 3, 7];
      const smp = (b, f, y) => Math.pow(lumAt(A, (y * s + Math.min(s - 1, Math.floor(bw * (bd[b & 3] + 0.13 + f * 0.74)))) * 4), 0.6);
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const q = x / (s / 4), b = Math.floor(q), f = q - b, e = Math.min(1, Math.max(0, (f - 0.82) / 0.18));
        const k = Math.min(1.16, Math.max(0.6, (smp(b, f, y) * (1 - e) + smp(b + 1, 0, y) * e) * 0.95)), i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = k * 214; }
    }));
    return t; });
  }
  function litterTex() {   // 낙엽·잔돌·잔가지: 투명 바탕에 드문드문
    return M("litterTex", () => { const R = ISLE_SIM.rng(111); return canvasTex(TS(512), (g, s) => {
      g.clearRect(0, 0, s, s);
      const wrap = f => { for (const ox of [0, s, -s]) for (const oy of [0, s, -s]) f(ox, oy); };
      for (let i = 0; i < 420; i++) {
        const x = R() * s, y = R() * s, k = R(), a = R() * 3.14, r = (2 + R() * 3.5) * s / 512;
        if (k < 0.55) { const col = ["#b8862e", "#a35a22", "#c9a23c", "#8a4a22", "#d0b050"][Math.floor(R() * 5)]; wrap((ox, oy) => { g.fillStyle = col; g.beginPath(); g.ellipse(x + ox, y + oy, r * 1.5, r * 0.7, a, 0, 6.28); g.fill(); g.strokeStyle = "rgba(60,30,10,0.5)"; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + ox - Math.cos(a) * r * 1.4, y + oy - Math.sin(a) * r * 1.4); g.lineTo(x + ox + Math.cos(a) * r * 1.4, y + oy + Math.sin(a) * r * 1.4); g.stroke(); }); }
        else if (k < 0.85) { const v = 110 + Math.floor(R() * 90); wrap((ox, oy) => { g.fillStyle = "rgba(20,16,10,0.45)"; g.beginPath(); g.ellipse(x + ox + 1, y + oy + 1.2, r, r * 0.8, a, 0, 6.28); g.fill(); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.75, a, 0, 6.28); g.fill(); }); }
        else wrap((ox, oy) => { g.strokeStyle = "#5c4630"; g.lineWidth = 1.2 * s / 512; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * r * 4, y + oy + Math.sin(a) * r * 4); g.stroke(); });
      }
    }); });
  }
  function stoneTex() {   // 돌 쌓은 줄눈
    return M("stoneTex", () => { const R = ISLE_SIM.rng(103); const t = canvasTex(128, (g, s) => {
      g.fillStyle = "#6f675c"; g.fillRect(0, 0, s, s);
      const rows = 5, rh = s / rows;
      for (let r = 0; r < rows; r++) for (let x = -20 + (r % 2) * 14; x < s;) { const w = 18 + R() * 22, k = 130 + Math.floor(R() * 60); g.fillStyle = `rgb(${k},${k - 6},${k - 16})`; g.fillRect(x + 1.5, r * rh + 1.5, w - 3, rh - 3); g.fillStyle = "rgba(255,255,255,0.2)"; g.fillRect(x + 1.5, r * rh + 1.5, w - 3, 2); x += w; }
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${R() * 0.14})`; g.fillRect(R() * s, R() * s, 2, 2); }
      for (let i = 0; i < 12; i++) { g.fillStyle = "rgba(80,100,50,0.3)"; g.beginPath(); g.arc(R() * s, s * (0.6 + R() * 0.4), 3 + R() * 6, 0, 6.28); g.fill(); }
    }); t.repeat.set(3, 1); return t; });
  }
  function blobTex() {
    return M("blobTex", () => { const t = canvasTex(64, (g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.45, "rgba(0,0,0,0.75)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.clearRect(0, 0, s, s); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; });
  }

  // ───────── 재질 덧칠(한 재질에 여러 개): 흔들림 · 그늘 올림 · 해 쪽 테두리 빛 ─────────
  function patch(mat, key, fn) {
    const list = mat.userData.patches || (mat.userData.patches = []);
    list.push({ key, fn });
    mat.onBeforeCompile = sh => { for (const p of list) p.fn(sh); };
    mat.customProgramCacheKey = () => list.map(p => p.key).join("|");
    return mat;
  }
  // 그늘진 면이 검게 뭉개지지 않게 바탕색을 조금 올리고, 해를 등진 윤곽에 따뜻한 테두리 빛
  function lit(mat, lift = 0.07, rim = 0.22) {
    return patch(mat, "lit" + lift + "_" + rim, sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(0.72, 0.92, 1.30) * ${lift.toFixed(3)};   // 그늘은 차가운 색
        #if NUM_DIR_LIGHTS > 0
          float rimV = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
          totalEmissiveRadiance += vec3(1.0, 0.78, 0.5) * diffuseColor.rgb * rimV * clamp(dot(normal, directionalLights[0].direction) * 0.5 + 0.5, 0.0, 1.0) * ${rim.toFixed(3)};
        #endif`);
    });
  }
  // 잎 가장자리·빛(12/21 블라인드 '딱딱한 알파 줄무늬'): 같은 재질의 셰이더만 바꿈(셰이더 수 그대로).
  //  a2c = 여러 점 표본(PC)에서는 알파를 가장자리 한 점 폭으로 다듬어 표본 덮임으로 넘김(부드러운 윤곽), 아니면(폰) 문턱을 점마다 흩뜨려 계단을 풂.
  //  잎(uv.x > uMin)은 해를 등진 면에 비쳐 드는 빛을 조금 더함(뒷면이 검게 죽지 않게). 그림자 그리기는 재질의 alphaTest 그대로
  //  uFade 보다 오른쪽 무늬(잎·열매·속심, 껍질은 빼고)는 내 눈앞 0.68m 안에서 깔끔하게 잘림(12/23 블라인드 '눈앞 잎 점무늬': 흩뿌리기를 없앰). 알파 문턱도 멀리 작은 잎에서만 흩뿌리고, 화면에 크게 보이는 잎은 또렷한 가장자리로. eo = 가까이서 모서리로 서서 길게 늘어져 보이는 카드를 지움. 내 사진기까지 거리로만 정하므로 남에게는 그대로 가려 줌
  function leafSoft(mat, a2c, uMin, uFade = uMin) {
    if (a2c) mat.alphaToCoverage = true;
    return patch(mat, "leafsoft6" + (a2c ? 1 : 0) + uMin + uFade, sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        if (vMapUv.x > ${uMin.toFixed(3)}) reflectedLight.directSpecular *= 0.22;   // 해를 마주 볼 때 잎이 해 색(노을 주황·한낮 크림색) 한 가지로 뜨던 것
        #if NUM_DIR_LIGHTS > 0
          if (vMapUv.x > ${uMin.toFixed(3)}) { float lowS = 1.0 - smoothstep(0.12, 0.42, dot(directionalLights[0].direction, viewMatrix[1].xyz));   // 12/23 9차 '노을 그늘 잎이 새까맣고 해 받은 야자잎은 겨자색 한 가지': 해가 낮으면 곧은 빛의 주황을 덜고 하늘빛을 더함
            reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(0.60, 0.84, 1.0), lowS); reflectedLight.indirectDiffuse *= 1.10 + 0.55 * lowS; }
        #endif`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <alphatest_fragment>", `
        { float ld = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), dv = length(vViewPosition), nf = vMapUv.x > ${uFade.toFixed(3)} ? clamp((dv - 0.68) / max(fwidth(dv), 0.0005) + 0.5, 0.0, 1.0) : 1.0;
          vec3 fnE = cross(dFdx(vViewPosition), dFdy(vViewPosition));
          float eo = (1.0 - smoothstep(0.06, 0.26, abs(dot(fnE, vViewPosition)) / max(length(fnE) * dv, 1e-9))) * smoothstep(4.0, 2.0, dv) * 0.62;` + (a2c ? `
          float la = diffuseColor.a; diffuseColor.a = clamp((la - 0.42 - eo) / max(fwidth(la), 0.02) + 0.5, 0.0, 1.0) * nf; if (diffuseColor.a < 0.04) discard; }` : `
          if (diffuseColor.a < 0.44 + eo + (ld - 0.5) * min(0.28, fwidth(diffuseColor.a) * 1.4) || nf < 0.5) discard; }`))
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        #if NUM_DIR_LIGHTS > 0
          if (vMapUv.x > ${uMin.toFixed(3)}) { vec3 lsL = directionalLights[0].direction;   // 비쳐 드는 빛: 해를 등진 면 + 해 쪽을 바라볼 때
            totalEmissiveRadiance += diffuseColor.rgb * directionalLights[0].color * vec3(0.66, 1.0, 0.44) * (clamp(dot(-normal, lsL), 0.0, 1.0) * 0.17 + 0.10 * pow(clamp(-dot(normalize(vViewPosition), lsL), 0.0, 1.0), 4.0)); }
        #endif`);
      if (a2c) sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "gl_FragColor = vec4(outgoingLight, diffuseColor.a);")
        // PC: 가까운 잎은 무늬 밝기 차이로 잎맥·잎 끝이 도드라지게(무늬를 더 읽지 않음, 이웃 점과의 차이만)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float lpx = length(dFdx(vViewPosition)) + 1e-5, lk = 1.0 - smoothstep(0.003, 0.008, lpx), ll = dot(sampledDiffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec2 lg = vec2(dFdx(ll), dFdy(ll));
          if (lk > 0.0) normal = normalize(normal - vec3(clamp(lg * 0.0055 / lpx, -0.32, 0.32), 0.0) * lk); }`);
    });
  }
  // 바람에 흔들림(야자 잎·풀): 높이 제곱에 비례해 살랑
  function addSway(mat, strength) {
    return patch(mat, "sway" + strength, sh => {
      sh.uniforms.uTime = SWAY_TIME;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17;
          #else
            float ph = 0.0;
          #endif
          float hy = max(0.0, position.y);
          float sw = sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7) * 0.3;
          transformed.x += sw * ${strength.toFixed(4)} * hy * hy;
          transformed.z += cos(uTime * 1.1 + ph) * ${(strength * 0.6).toFixed(4)} * hy * hy;`);
    });
  }
  const SWAY_TIME = { value: 0 };
  // 12/15 BK '3인칭 운전 때 덤불·풀이 차를 삼킴': 내 차 ↔ 운전 사진기 사이 띠(xz 선분, 반지름 R) 안의 덤불·풀만 눌러 낮춤(바퀴에 눌린 풀처럼).
  // 그리기만(시뮬레이션 무관), 균일값 두 개 → 매 장면 인스턴스 버퍼 다시 안 만듦. R=0 이면 꺼짐(걸어다닐 때)
  const CLEAR = { value: null }, CLEAR_R = { value: 0 };
  const CLEAR_GLSL = `uniform vec4 uClr; uniform float uClrR;
    float clrK(vec2 p, float pad){ if (uClrR <= 0.0) return 1.0; vec2 ab = uClr.zw - uClr.xy; float t = clamp(dot(p - uClr.xy, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
      float d = length(p - uClr.xy - ab * t); return mix(0.1, 1.0, smoothstep(uClrR * 0.55 + pad, uClrR + pad, d)); }`;
  function clearZone(mat, pad) {   // 덤불·풀(InstancedMesh, 본보기 자리 = instanceMatrix[3]) 전용
    return patch(mat, "clr" + pad, sh => {
      Object.assign(sh.uniforms, { uClr: CLEAR, uClrR: CLEAR_R });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + CLEAR_GLSL)
        .replace("#include <project_vertex>", `#ifdef USE_INSTANCING
          { float ck = clrK(instanceMatrix[3].xz, ${pad.toFixed(2)}); transformed.y *= ck; transformed.xz *= mix(0.55, 1.0, ck); }
        #endif
        #include <project_vertex>`);
    });
  }
  // 12/23 여덟 번째 채점 '덤불 앞 40m 적이 잎에 잘려 점 몇 개만 남음': 병사 몸 둘레(0.45m 안팎) 잎만 비켜 그림. 몸보다 앞에 있는 잎은 그대로라 덤불 뒤·속에 깊이 숨으면 여전히 가려짐.
  // 덤불마다 가장 가까운 병사 한 명만 꼭짓점 단계에서 고름(칸마다는 거리 한 번) → 그리기 호출·인스턴스 버퍼 그대로. xyz = 발 자리, w = 키(0 = 없음)
  const BODIES = { value: null };
  // 12/23 9차 채점 '폰: 눈앞 잎이 번진 판·네모나게 잘린 판': 눈에서 a~b m 사이로 들어온 잎 카드는 제 가운데로 통째로 줄어듦(잘린 단면이 안 생김)
  function cardNear(mat, a, b) {
    return patch(mat, "cardnear2" + a + b, sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCtr;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          if (aCtr.w > 1.5) { float cd = length((viewMatrix * modelMatrix * instanceMatrix * vec4(aCtr.xyz, 1.0)).xyz); transformed = mix(aCtr.xyz, transformed, aCtr.w > 2.5 ? 0.5 + 0.5 * smoothstep(0.9, 2.2, cd) : smoothstep(${a.toFixed(2)}, ${b.toFixed(2)}, cd)); }
        #endif`);
    });
  }
  function bodyGap(mat) {
    return patch(mat, "bodygap1", sh => {
      sh.uniforms.uBod = BODIES;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec4 uBod[8]; varying vec4 vBod;")
        .replace("#include <project_vertex>", `vBod = vec4(9.0, 9.0, 9.0, 0.0);
        #ifdef USE_INSTANCING
          { float bd = 7.5; vec4 bn = vec4(0.0); for (int i = 0; i < 8; i++) { vec2 q = uBod[i].xz - instanceMatrix[3].xz; float d = dot(q, q); if (uBod[i].w > 0.0 && d < bd) { bd = d; bn = uBod[i]; } }
            if (bn.w > 0.0) vBod = vec4((instanceMatrix * vec4(transformed, 1.0)).xyz - bn.xyz, bn.w); }
        #endif
        #include <project_vertex>`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vBod;")
        .replace("#include <map_fragment>", `if (vBod.w > 0.0 && vBod.y > -0.2 && vBod.y < vBod.w && length(vBod.xz) < 0.47 + 0.09 * sin(vBod.y * 11.0 + atan(vBod.z, vBod.x) * 5.0)) discard;
        #include <map_fragment>`);
    });
  }
  // 색을 입히되 uv·법선은 남김(무늬 입힐 물체용)
  function cg(geo, col, uvFn) {
    geo = geo.index ? geo.toNonIndexed() : geo;
    const n = geo.attributes.position.count, c = new Float32Array(n * 3), cc = new THREE.Color(), p = geo.attributes.position;
    for (let i = 0; i < n; i++) { if (typeof col === "function") col(cc, p.getX(i), p.getY(i), p.getZ(i)); else cc.set(col); c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (uvFn) { const uv = geo.attributes.uv; for (let i = 0; i < n; i++) { const r = uvFn(uv.getX(i), uv.getY(i)); uv.setXY(i, r[0], r[1]); } }
    if (!geo.attributes.normal) geo.computeVertexNormals();
    return geo;
  }
  function join(list) { return window.THREE_EXT.BufferGeometryUtils.mergeGeometries(list, false); }

  // ───────── 하늘 ─────────
  function makeSky(sunDir, V) {
    const v3 = a => ({ value: new THREE.Vector3(...a) }), K = V.sky;
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, defines: LOW ? {} : { SKY_HI: 1 },   // 12/22: PC 는 구름 가장자리에 잔결 한 겹 더(폰·약한 PC 는 그대로 3겹)
      uniforms: { uSun: { value: sunDir }, uTime: { value: 0 }, uZen: v3(K.zen), uHor: v3(K.hor), uWarm: v3(K.warm), uCB: v3(K.cB), uCS: v3(K.cS), uBand: v3(K.band), uBelow: v3(K.below), uCov: { value: K.cov }, uDisc: { value: K.disc } },
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }",
      fragmentShader: `
        varying vec3 vDir; uniform vec3 uSun, uZen, uHor, uWarm, uCB, uCS, uBand, uBelow; uniform float uTime, uCov, uDisc;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=n(p)*a; p=p*2.03+vec2(17.3,9.1); a*=0.5; } return s/0.9375; }
        void main(){
          vec3 d = normalize(vDir);
          float y = d.y;
          float sd = max(dot(d, normalize(uSun)), 0.0);
          vec3 zen = uZen, hor = uHor, warm = uWarm;
          vec3 c = mix(hor, zen, pow(clamp(y + (n(d.xz * 9.0 + d.y * 5.0) - 0.5) * 0.03, 0.0, 1.0), 0.55));
          c = mix(c, warm, pow(sd, 6.0) * 0.55 * (1.0 - clamp(y * 1.5, 0.0, 1.0)));
          c += vec3(1.0, 0.85, 0.6) * pow(sd, 60.0) * 0.6 * uDisc;
          c += vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, sd) * 4.0 * uDisc;   // 해 원반
          // 덩어리 구름: 큰 잡음으로 덩어리, 작은 잡음으로 가장자리. 수평선 쪽은 눌려서 줄이 지므로 일찍 지움
          if (y > 0.01) {
            vec2 uv = d.xz / (y + 0.32) * 1.5 + vec2(uTime * 0.005, uTime * 0.002);
            float big = fbm(uv * 0.62);
            float det = fbm(uv * 2.6 + 7.0);
            // 12/22(3차 눈가림 평가 '하늘이 밋밋한 회백색'): 구름 가장자리를 또렷하게(흐린 범위 0.14 → 0.09), 해 쪽 밝음·속 그늘 대비를 키워 덩어리감을 냄
            #ifdef SKY_HI
            float dn = big + (det - 0.5) * 0.34 + (fbm(uv * 7.3 + 3.0) - 0.5) * 0.10;
            #else
            float dn = big + (det - 0.5) * 0.32;
            #endif
            float dens = smoothstep(0.525 - uCov, 0.615 - uCov * 0.6, dn);
            float big2 = fbm((uv + normalize(uSun.xz) * 0.30) * 0.62);
            float lite = clamp((big - big2) * 11.0 + 0.45, 0.0, 1.0);          // 해 쪽 가장자리가 밝다
            float core = smoothstep(0.58, 0.80, dn);                           // 두꺼운 속은 그늘
            vec3 cB = mix(uCB, uCB * vec3(1.0, 0.89, 0.71), pow(sd, 2.0) * uDisc);
            vec3 cS = mix(uCS, uCS * vec3(1.3, 0.93, 0.71), pow(sd, 2.0) * 0.6 * uDisc);
            vec3 ccol = mix(cS, cB, clamp(lite * (1.0 - core * 0.6) * (0.70 + 0.30 * smoothstep(0.34, 0.70, det)), 0.0, 1.0));   // 잔결로 뭉게뭉게한 음영
            c = mix(c, ccol, dens * smoothstep(0.03, 0.20, y) * 0.94);
          }
          // 수평선 바로 위 옅은 안개 띠(먼 섬 뒤)
          c = mix(c, uBand, smoothstep(0.10, 0.0, y) * 0.55);
          // 수평선 아래(바다 너머) = 안개색
          c = mix(c, uBelow, smoothstep(0.02, -0.08, y));
          c += (h(gl_FragCoord.xy + 3.7) + h(gl_FragCoord.yx * 1.31 + 9.1) - 1.0) * 0.012;   // 색 띠 방지
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
    m.frustumCulled = false; m.renderOrder = -10;
    return m;
  }

  // ───────── 흙길(장소 사이 + 마을 집 사이) · 집 자리 ─────────
  function loc(p, lx, lz) { const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; }
  function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function sitePlan(world) {
    if (world.__plan) return world.__plan;
    const { N, MAP } = world, L = id => world.landmarks.find(l => l.id === id);
    const v = L("village");
    const segs = [];   // 장소 사이 큰 길은 시뮬레이션의 world.roads(roadDist)로, 여기는 마을 집 앞 작은 길만
    const houses = world.props.filter(p => p.k === "hut" || p.k === "warehouse");
    const ends = [];
    for (const p of houses) {
      if (p.k !== "hut" || Math.hypot(p.x - v.x, p.z - v.z) > 30) continue;
      const d0 = loc(p, 0, p.d / 2 + 0.3), d1 = loc(p, 0, p.d / 2 + 3.6);
      segs.push([d0[0], d0[1], d1[0], d1[1], 0.8]); ends.push(d1);
      const k = 1 - (p.d / 2 + 1) / Math.hypot(p.x - v.x, p.z - v.z);
      segs.push([v.x, v.z, v.x + (p.x - v.x) * k, v.z + (p.z - v.z) * k, 0.8]);
    }
    ends.sort((a, b) => Math.atan2(a[1] - v.z, a[0] - v.x) - Math.atan2(b[1] - v.z, b[0] - v.x));
    ends.forEach((e, i) => { const f = ends[(i + 1) % ends.length]; segs.push([e[0], e[1], f[0], f[1], 0.9]); });
    const nz = ISLE_SIM.makeNoise(world.seed + 31);
    const raw = (x, z) => {
      const wx = x + nz.n2(x * 0.05, z * 0.05) * 2.6, wz = z + nz.n2(x * 0.05 + 9, z * 0.05 - 4) * 2.6;
      let a = 1 - smooth(4.5, 7.5, Math.hypot(wx - v.x, wz - v.z));
      if (world.range) {   // 사격장: 사대 둘레는 다져진 흙, 쏘는 길 가운데는 밟혀 듬성듬성
        const q = ISLE_SIM.rgDS(world.range, wx, wz), sd = Math.max(Math.abs(q[1]) - 8.5, -9 - q[0], q[0] - 4.2);
        a = Math.max(a, 1 - smooth(-0.5, 2.2, sd));
        if (q[0] > 2 && q[0] < 112) a = Math.max(a, (0.46 + 0.42 * nz.n2(x * 0.11, z * 0.11)) * (1 - smooth(5, 13, Math.abs(q[1]))) * (1 - smooth(90, 112, q[0])));
      }
      const rdd = ISLE_SIM.roadDist(world, wx, wz);   // 차 다니는 흙길(폭 4.2m): 가운데 진하고 가장자리 풀과 섞임
      if (rdd < 4.2) a = Math.max(a, 1 - smooth(1.7, 3.6, rdd));
      if (Math.hypot(wx - v.x, wz - v.z) > 40) return a;
      for (const g of segs) {
        const ex = g[2] - g[0], ez = g[3] - g[1], l2 = ex * ex + ez * ez || 1;
        const t = Math.min(1, Math.max(0, ((wx - g[0]) * ex + (wz - g[1]) * ez) / l2));
        const d = Math.hypot(wx - g[0] - ex * t, wz - g[1] - ez * t);
        if (d < g[4] + 1.8) a = Math.max(a, 1 - smooth(g[4], g[4] + 1.8, d));
      }
      return a;
    };
    const grid = new Float32Array(N * N), st = MAP / (N - 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = raw(-MAP / 2 + i * st, -MAP / 2 + j * st);
    const path = (x, z) => {
      const fx = Math.min(N - 1.001, Math.max(0, (x + MAP / 2) / st)), fz = Math.min(N - 1.001, Math.max(0, (z + MAP / 2) / st));
      const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j, k = j * N + i;
      return (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - w) + (grid[k + N] * (1 - u) + grid[k + N + 1] * u) * w;
    };
    const inHouse = (x, z, pad) => {
      for (const p of houses) { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.rot), s = Math.sin(p.rot); if (Math.abs(dx * c - dz * s) < p.w / 2 + pad && Math.abs(dx * s + dz * c) < p.d / 2 + pad) return true; }
      return false;
    };
    return (world.__plan = { path, inHouse, grid, houses });
  }

  // ───────── 12/22 땅 실사 질감(가까이만): 풀·흙·모래·바위 진짜 겉면 무늬 ─────────
  // 무늬 9장(tex/gnd_*_512.jpg, Poly Haven CC0 — 출처는 tex/LICENSE.md). _c = 색 변화 비율(평균 1 을 0.5 로 저장 → 땅 꼭짓점 색에 곱하므로 섬 색·먼 풍경은 그대로),
  // _n = 빨강·초록 울퉁불퉁(normal) + 파랑 높이. 사진기 가까운 땅에만 입히고 멀어지면 예전 모습으로 스르르 넘어감(그리기 호출·삼각형·셰이더 수 그대로).
  // 땅 종류는 꼭짓점 속성 aGw(풀·흙·모래·바위 몫)로 넘기고, 경계는 무늬 높이로 맞물려 섞음(흙 알갱이 사이로 풀이 파고듦 → 이음매 없음).
  // 화질: 보통 PC = 색 + 울퉁불퉁 + 중간 거리 큰 무늬(반복 가림) · 가장 낮음(qual 0)·WebGL1 = 없음
  // 폰·약한 PC(opts.mobile) = gnd_lite 한 장(빨강 풀 · 초록 흙 · 파랑 모래 밝기 변화)을 한 번만 읽음 + 바위 땅에서만 바위 색 한 번 더(갈림 없이 값이 정해져 있어 폰에서도 가벼움)
  const GND_TEX_V = "20261222";
  const GND_KEYS = ["grass", "dirt", "sand", "rock"], GND_SC = [0.5, 0.66, 0.5, 0.62];   // 1 / 무늬 한 장 크기(m): 풀 2.0 · 흙 1.5 · 모래 2.0 · 바위 1.6(12/22 2차: 2.4 는 발밑에서 뭉개진 얼룩으로 보였음)
  let GND = null;
  function gndDetail(opts) {
    const r = opts && opts.renderer;
    if (!r || opts.qual === 0 || !r.capabilities.isWebGL2) return null;
    const lite = !!opts.mobile, small = opts.tex === 256;
    if (r.capabilities.maxTextures < (lite ? 8 : 16)) return null;
    if (GND && GND.lite === lite) return GND;
    const ph = (v, srgb) => { const t = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    const mk = (name, srgb) => {
      const U = { value: ph(srgb ? 188 : 128, srgb) };   // 받기 전: 색 비율 1(변화 없음) · 평평
      const img = new Image();
      img.onload = () => {
        let src = img;
        if (small) { const c = document.createElement("canvas"); c.width = c.height = 256; c.getContext("2d").drawImage(img, 0, 0, 256, 256); src = c; }
        const t = new THREE.Texture(src); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = lite ? 2 : Math.min(8, r.capabilities.getMaxAnisotropy()); /* 12/22 3차: PC 는 4 → 8(비스듬히 본 발밑 땅이 보는 방향으로 뭉개져 늘어나 보이던 것) */ t.needsUpdate = true;
        if (r.initTexture) { try { r.initTexture(t); } catch (e) {} }   // 받자마자 올려 둠(판 도중 멈칫 없음)
        U.value = t;
      };
      img.src = "tex/gnd_" + name + "_512.jpg?v=" + GND_TEX_V;
      return U;
    };
    GND = { lite, c: GND_KEYS.map(k => lite && k !== "rock" ? null : mk(k + "_c", true)), n: lite ? null : GND_KEYS.map(k => mk(k + "_n", false)), l: lite ? mk("lite", true) : null,
      // x 색 무늬 세기 · y 울퉁불퉁 세기 · z 틈새 그늘 · w 가까운 그림 낙엽 지우는 정도
      s: { value: new THREE.Vector4(lite ? 1.15 : 1.0, 1.15, 0.8, 1.0) } };
    return GND;
  }
  const GND_FS_PARS = `
vec3 gdCol = vec3(1.0); vec3 gdNrm = vec3(0.0, 0.0, 0.5); float gdK = 0.0; float gdKn = 0.0; float gdLt = 1.0; vec4 gdSt = vec4(0.0); float gdAo = 1.0; float gdRk = 0.0;
#ifdef GND_DET
uniform sampler2D uGdC3; uniform vec4 uGdS; varying vec4 vGw;
#ifndef GND_NRM
uniform sampler2D uGdL;
#endif
// 12/22 4차 발밑 잔돌(계산만, 무늬 읽기 0): 칸마다 모난 돌 하나. 돌이 칸 밖으로 안 나가게 놓아 이웃 칸을 안 봐도 됨. 돌 색은 gdSt 에 덮고, 둘레 그늘은 gdAo, 기운 면은 nr 로
vec3 gdH3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
void gdStone(vec2 p, float cell, float prob, float k, float px, vec3 base, inout vec2 nr) {
  vec2 q = p / cell, i = floor(q), f = q - i; vec3 r = gdH3(i + cell * 91.7);
  if (r.x >= prob || k < 0.01) return;
  vec3 r2 = gdH3(i + 57.3 + cell * 13.0); float rad = mix(0.15, 0.40, r.y * r.y * 0.6 + r2.z * 0.4), m = 1.0 - 2.4 * rad;
  vec2 d = f - (0.5 + (r2.xy - 0.5) * max(m, 0.0)); float ca = cos(r.z * 6.28), sa = sin(r.z * 6.28); d = vec2(d.x * ca + d.y * sa, (d.y * ca - d.x * sa) * (1.15 + 0.7 * r2.x));
  vec2 ad = abs(d + vec2(d.y * 0.25, 0.0)); float l = mix(length(d), max(max(ad.x, ad.y), (ad.x + ad.y) * (0.68 + 0.08 * r2.y)), 0.85) / rad, aa = clamp(px / (cell * rad), 0.02, 1.0);
  float vis = k * (1.0 - smoothstep(0.35, 0.9, aa)), a = (1.0 - smoothstep(1.0 - aa, 1.0 + aa * 0.5, l)) * vis;
  gdAo = mix(gdAo * (1.0 - 0.45 * smoothstep(1.55, 0.95, l) * vis * (1.0 - min(1.0, aa * 1.5))), 1.0, a);   // 돌 밑 그늘(돌 윗면엔 안 짐)
  if (a < 0.004) return;
  vec2 dn = d / max(length(d), 0.0001); dn = vec2(dn.x * ca - dn.y * sa, dn.y * ca + dn.x * sa);
  float e = smoothstep(0.35, 1.0, l);
  nr = mix(nr, dn * e * 0.75 + (r2.xy - 0.5) * 0.35, a);
  vec3 c = base * mix(vec3(0.98, 0.97, 0.98), vec3(1.14, 0.98, 0.80), r2.z) * (0.72 + 0.62 * r.z * r2.x + 0.34 * r2.y) * (1.0 - 0.22 * e);
  gdSt = mix(gdSt, vec4(c, 1.0), a);
}
#ifdef GND_NRM
// 갈라진 바위 판: 칸 경계까지 거리(x) · 판마다 난수(yz)
vec3 gdCrack(vec2 p) {
  vec2 n = floor(p), f = p - n; float a = 8.0, b = 8.0; vec2 id = n;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 o = gdH3(n + g).xy * 0.86 + 0.07 + g - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = n + g; } else if (d < b) b = d; }
  return vec3(sqrt(b) - sqrt(a), gdH3(id + 7.7).xy);
}
uniform sampler2D uGdC0, uGdC1, uGdC2; uniform sampler2D uGdN0, uGdN1, uGdN2, uGdN3; varying vec3 vGdN;
// 바위: 평평한 곳은 위에서, 가파른 비탈(st→1)은 옆 두 방향에서 본 무늬(위에서만 입히면 비탈에서 줄줄 늘어남)
vec3 gdRock(sampler2D t, vec3 p, vec3 dx, vec3 dy, float st, vec2 sw) {
  vec3 c = vec3(0.0);
  if (st < 0.99) c += (1.0 - st) * textureGrad(t, p.xz, dx.xz, dy.xz).rgb;
  if (st > 0.01) { if (sw.x > 0.01) c += st * sw.x * textureGrad(t, p.zy, dx.zy, dy.zy).rgb; if (sw.y > 0.01) c += st * sw.y * textureGrad(t, p.xy, dx.xy, dy.xy).rgb; }
  return c;
}
// 12/22 3차: 땅 종류 경계를 들쭉날쭉하게 흔드는 잡음(계산만, 무늬 읽기 없음)
float gdH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gdNz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gdH(i), gdH(i + vec2(1.0, 0.0)), f.x), mix(gdH(i + vec2(0.0, 1.0)), gdH(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
#endif
`;
  function gndFsMain(lite) {
    const S = GND_SC.map(v => v.toFixed(3)), ch = ["x", "y", "z", "w"];
    const each = f => [0, 1, 2, 3].map(f).join("\n      ");
    return `
#ifdef GND_DET
{
  float gdD = length(vViewPosition);
  gdK = 1.0 - smoothstep(${lite ? "12.0, 24.0" : "22.0, 36.0"}, gdD);
  #ifndef GND_NRM
  vec3 gl = texture2D(uGdL, vZp.xz * 0.5).rgb;   // 풀·흙·모래를 한 번에(갈림 밖에서 읽음)
  #endif
  if (gdK > 0.004 && vGw.x + vGw.y + vGw.z + vGw.w > 0.5) {
    gdLt = 1.0 - uGdS.w * (1.0 - smoothstep(${lite ? "12.0, 24.0" : "16.0, 32.0"}, gdD));   // 12/22 2차: 그린 낙엽 타원은 실사 무늬가 보이는 거리 안에선 안 보이게
    vec2 gp = vZp.xz, gx = dFdx(gp), gy = dFdy(gp);
    vec4 gw = vGw / (vGw.x + vGw.y + vGw.z + vGw.w);
  #ifdef GND_NRM
    // 12/22 3차(블라인드 '흙·풀 경계가 자로 그은 직선'): 꼭짓점 사이를 곧게 잇는 몫을 잡음으로 흔들어 경계가 0.5~1m 들쭉날쭉하게. 색도 바뀐 몫을 따라가게 아래에서 맞춤(gdTn)
    vec4 gw0 = gw; float gMx = 1.0 - max(max(gw.x, gw.y), max(gw.z, gw.w));
    if (gMx > 0.01) {
      float gj = gdNz(gp * 0.55) * 0.6 + gdNz(gp * 1.9 + 11.3) * 0.4 - 0.5, gj2 = gdNz(gp * 0.8 + 37.1) - 0.5;
      gw = max(gw + vec4(gj, -gj, gj2, -gj2) * step(vec4(0.004), gw0) * (1.1 * smoothstep(0.0, 0.22, gMx)), 0.0);   // 그 자리에 있는 땅 종류끼리만
      gw /= max(gw.x + gw.y + gw.z + gw.w, 0.0001);
    }
    vec3 a0 = vec3(0.5), a1 = a0, a2 = a0, a3 = a0;
    vec3 k0 = vec3(0.5), k1 = k0, k2 = k0, k3 = k0;
    // 12/22 3차: 옆 투영(gSt)은 40° 넘는 비탈부터(28° 부터 섞으면 완만한 비탈에서 무늬가 2배로 늘어남)
    vec3 gN = normalize(vGdN), g3 = vZp * ${S[3]}, g3x = dFdx(g3), g3y = dFdy(g3);
    float gSt = smoothstep(0.76, 0.58, gN.y); vec2 gSw = gN.xz * gN.xz / max(dot(gN.xz, gN.xz), 0.0001);
      ${[0, 1, 2].map(i => `if (gw.${ch[i]} > 0.004) k${i} = textureGrad(uGdN${i}, gp * ${S[i]}, gx * ${S[i]}, gy * ${S[i]}).rgb;`).join("\n      ")}
      if (gw.w > 0.004) k3 = gdRock(uGdN3, g3, g3x, g3y, gSt, gSw);
    vec4 gb = (vec4(k0.z, k1.z, k2.z, k3.z) * 0.9 + gw * 1.4) * step(vec4(0.004), gw);
  #else
    vec4 ga = vec4(gl, 0.5);
    if (gw.w > 0.02) ga.w = textureGrad(uGdC3, gp * ${S[3]}, gx * ${S[3]}, gy * ${S[3]}).g;
    vec4 gb = (ga * 1.2 + gw * 1.4) * step(vec4(0.02), gw);
  #endif
    gb = max(gb - (max(max(gb.x, gb.y), max(gb.z, gb.w)) - ${lite ? "0.25" : "0.08"}), 0.0);   // 높이로 맞물려 섞기(12/22 2차: 경계를 좁혀 바위면 바위, 흙이면 흙으로 읽히게)
    gw = gb / max(gb.x + gb.y + gb.z + gb.w, 0.0001);
  #ifdef GND_NRM
      ${[0, 1, 2].map(i => `if (gw.${ch[i]} > 0.01) a${i} = textureGrad(uGdC${i}, gp * ${S[i]}, gx * ${S[i]}, gy * ${S[i]}).rgb;`).join("\n      ")}
      if (gw.w > 0.01) a3 = gdRock(uGdC3, g3, g3x, g3y, gSt, gSw);
    a3 = mix(vec3(dot(a3, vec3(0.3333))), a3, 0.55); a3 = mix(vec3(0.5), a3, 0.62);   // 12/22 4차: 바위 사진의 희고 검은 큰 얼룩이 '번진 물감'으로 보여 누르고, 모양은 아래 판·금·잔돌로 냄
    // 중간 거리: 같은 무늬를 4.3배 크게·비스듬히 한 번 더(가까이선 옅게 곱해 반복을 가리고, 7~18m 에서 가까운 무늬를 넘겨받음)
    vec2 gq = vec2(gp.x * 0.8 + gp.y * 0.6, gp.y * 0.8 - gp.x * 0.6) * 0.23, qx = vec2(gx.x * 0.8 + gx.y * 0.6, gx.y * 0.8 - gx.x * 0.6) * 0.23, qy = vec2(gy.x * 0.8 + gy.y * 0.6, gy.y * 0.8 - gy.x * 0.6) * 0.23;
    vec3 gm = vec3(0.0); float gs = 0.0;
      ${[0, 1, 2].map(i => `if (gw.${ch[i]} > 0.01) { gm += gw.${ch[i]} * textureGrad(uGdC${i}, gq * ${S[i]} + 0.37, qx * ${S[i]}, qy * ${S[i]}).rgb; gs += gw.${ch[i]}; }`).join("\n      ")}
      if (gw.w > 0.01) { gm += gw.w * mix(textureGrad(uGdC3, gq * ${S[3]} + 0.37, qx * ${S[3]}, qy * ${S[3]}).rgb, vec3(0.5), 0.45 + 0.5 * gSt); gs += gw.w; }   // 바위는 큰 얼룩을 약하게(가파른 곳은 거의 끔: 늘어짐)
    gm = mix(vec3(1.0), gm * 2.0 / max(gs, 0.01), 0.75);
    float gkN = 1.0 - smoothstep(7.0, 18.0, gdD);
    vec3 gc = (a0 * gw.x + a1 * gw.y + a2 * gw.z + a3 * gw.w) * 2.0;
    gdCol = mix(gm, gc * mix(vec3(1.0), gm, 0.4), gkN);
    gdRk = gw.w * gdK;
    k1.xy = mix(vec2(0.5), k1.xy, 0.7); k3.xy = mix(vec2(0.5), k3.xy, 0.45);   // 12/22 4차: 바위 울퉁불퉁의 큰 물결이 낮은 해에 주황·청록 얼룩으로 갈려 보이던 것을 누름
    vec3 gk = k0 * gw.x + k1 * gw.y + k2 * gw.z + k3 * gw.w;
    gdNrm = vec3(gk.xy * 2.0 - 1.0, gk.z);
    gdKn = 1.0 - smoothstep(10.0, 26.0, gdD);
    gdCol *= mix(1.0, 0.82 + 0.36 * gk.z, gdKn * uGdS.z);   // 틈새는 조금 어둡게
    { // 꼭짓점 색(곧게 섞인 풀빛·흙빛)을 맞물린 뒤의 몫에 맞춰 옮김: 풀 무늬 자리는 풀빛, 흙 알갱이 자리는 흙빛
      mat4 gT = mat4(vec4(0.30, 0.38, 0.10, 0.0), vec4(0.32, 0.20, 0.09, 0.0), vec4(0.80, 0.67, 0.39, 0.0), vec4(0.35, 0.31, 0.26, 0.0));
      vec3 gTn = clamp((gT * gw).rgb / max((gT * gw0).rgb, vec3(0.01)), vec3(0.55), vec3(1.8));
      gdCol *= mix(vec3(1.0), gTn, 0.8); }
    gdCol *= mix(vec3(1.0), vec3(1.05, 1.0, 0.93), gw.w * 0.9);   // 12/22 2차: 그늘진 바위 땅이 회청색으로만 보이지 않게 가까이선 살짝 따뜻하게
    gdCol *= mix(vec3(1.0), vec3(0.90, 0.97, 1.18), gw.y * 0.8);   // 12/22 4차: 맨흙이 겨자색 이끼처럼 보이던 것을 마른 흙색으로
    // 12/22 2차 발밑(0~8m) 잔무늬: 같은 색 무늬를 3.7배 촘촘히(약 0.5m 한 장) 한 번 더 곱함 → 코앞에서 확대돼 뭉개지지 않음(그늘진 땅에서도 보이도록 울퉁불퉁이 아니라 색으로)
    float gkF = 1.0 - smoothstep(3.5, 8.0, gdD);
    if (gkF > 0.004) {
      vec2 fp = gp * 3.7 + 0.19, fx = gx * 3.7, fy = gy * 3.7; vec3 gf = vec3(0.0); float fs = 0.0;
      ${each(i => `if (gw.${ch[i]} > 0.01) { gf += gw.${ch[i]} * textureGrad(uGdC${i}, fp * ${S[i]}, fx * ${S[i]}, fy * ${S[i]}).rgb; fs += gw.${ch[i]}; }`)}
      float fk = gkF * (1.0 - 0.8 * gSt * gw.w);
      gdCol *= mix(vec3(1.0), gf * 2.0 / max(fs, 0.01), fk);
      gdNrm.xy *= 1.0 + 0.5 * fk;
    }
    // 12/22 4차 발밑 모양(0~16m): 바위 = 갈라진 판(판마다 밝기·기울기 다름 + 어두운 금 + 금 옆 닳은 밝은 모서리), 흙·바위 위 = 크기 셋의 모난 잔돌
    float gkS = 1.0 - smoothstep(9.0, 16.0, gdD), gpx = max(length(gx), length(gy)), flt = 1.0 - gSt;
    if (gkS > 0.004) {
      vec2 gwp = gp + (vec2(gdNz(gp * 2.3), gdNz(gp * 2.3 + 19.7)) - 0.5) * 0.30 + (vec2(gdNz(gp * 9.0 + 3.1), gdNz(gp * 9.0 + 41.0)) - 0.5) * 0.06;
      float rk = gw.w * gkS * flt;
      if (rk > 0.02) {
        vec3 k1c = gdCrack(gwp * vec2(0.95, 0.60)), k2c = gdCrack(gwp * vec2(2.7, 2.1) + 5.0);
        // 금은 군데군데만 또렷(다 이어지면 깔아 놓은 돌바닥처럼 보임), 굵기도 자리마다 다름
        float cn = gdNz(gp * 1.3 + 9.0), con = smoothstep(0.42, 0.72, cn), w1 = 0.008 + 0.022 * con + gpx * 0.9, w2 = 0.020 + gpx * 2.6, on2 = smoothstep(0.55, 0.75, gdNz(gp * 0.9 + 33.0)) * (1.0 - smoothstep(0.02, 0.09, gpx * 2.7));
        float c1 = (1.0 - smoothstep(w1 * 0.3, w1, k1c.x)) * (0.12 + 0.88 * con), c2 = (1.0 - smoothstep(w2 * 0.3, w2, k2c.x)) * on2;
        float ed = smoothstep(w1 * 3.5, w1, k1c.x) * (1.0 - c1) * con;
        // 결: 한쪽으로 누운 얇은 층(바위 결)
        float ly = gwp.x * 0.62 + gwp.y * 0.78 + (gdNz(gp * 1.1 + 60.0) - 0.5) * 0.5, lf = abs(fract(ly * 5.5) - 0.5) * 2.0, lk = smoothstep(0.35, 0.7, gdNz(gp * vec2(1.7, 0.8) + 14.0)) * (1.0 - smoothstep(0.02, 0.08, gpx * 5.5));
        gdCol *= mix(1.0, (0.90 + 0.20 * k1c.y) * (0.93 + 0.14 * k2c.y * on2) * (1.0 + 0.20 * ed) * (1.0 + (lf - 0.5) * 0.30 * lk), rk);
        gdAo *= 1.0 - rk * max(c1 * 0.62, c2 * 0.42);
        gdNrm.xy += rk * ((k1c.yz - 0.5) * 0.30 + (k2c.yz - 0.5) * 0.22 * on2 + vec2(0.62, 0.78) * (fract(ly * 5.5) - 0.5) * 0.5 * lk);
      }
      vec3 sb = mix(vec3(0.30, 0.265, 0.215), vec3(0.285, 0.275, 0.255), gw.w); vec2 sn = gdNrm.xy; float dens = 1.5 * smoothstep(0.25, 0.85, gdNz(gp * 0.7 + 71.0));   // 잔돌은 몰린 자리와 빈 자리가 갈리게
      float sk = gkS * flt * (gw.y * 0.85 + gw.w * 0.75 + gw.x * 0.12 + gw.z * 0.12);
      mat2 r1 = mat2(0.921, 0.389, -0.389, 0.921), r2 = mat2(0.697, 0.717, -0.717, 0.697);
      gdStone(r2 * gp, 0.045, 0.60 * dens, sk * (1.0 - smoothstep(3.5, 6.0, gdD)), gpx, sb, sn);
      gdStone(r1 * gp, 0.105, 0.34 * dens, sk, gpx, sb, sn);
      gdStone(gp, 0.27, 0.13 * dens, sk, gpx, sb * 0.86, sn);
      gdSt.rgb *= 0.62 + 0.76 * gdNrm.z;   // 돌 겉면 결(이미 읽은 높이 무늬)
      gdNrm.xy = sn;
    }
  #else
    gdCol = vec3(dot(ga, gw) * 2.0);
    { float gkS = 1.0 - smoothstep(5.0, 8.0, gdD); if (gkS > 0.004) { vec2 sn = vec2(0.0); gdStone(gp, 0.16, 0.34, gkS * (gw.y * 0.85 + gw.w * 0.9), max(length(gx), length(gy)), vec3(0.27, 0.24, 0.20), sn); gdCol *= 1.0 + sn.x * 0.25; gdSt.rgb *= 1.0 + sn.x * 0.35 + sn.y * 0.2; } }   // 12/22 4차 폰: 잔돌 한 겹(5~8m 안, 무늬 읽기 +0)
  #endif
    gdCol = mix(vec3(1.0), gdCol, gdK * uGdS.x);
  }
}
#endif
`;
  }

  // ───────── 지형 ─────────
  function* makeTerrain(world, opts) {   // 12/25 나눠 만들기(build 참고)
    const { N, RES, MAP, H } = world;
    const plan = sitePlan(world);
    const geo = new THREE.PlaneGeometry(MAP, MAP, N - 1, N - 1);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const nz = ISLE_SIM.makeNoise(world.seed + 99);
    const sand = new THREE.Color("#ead8a8"), wet = new THREE.Color("#b29a6c"), sea = new THREE.Color("#9fb59a"), shell = new THREE.Color("#f3ead2");
    const grassA = new THREE.Color("#96a655"), grassB = new THREE.Color("#718d43"), dry = new THREE.Color("#c6b875"), lush = new THREE.Color("#5d8142");
    const rock = new THREE.Color("#a0968a"), rockD = new THREE.Color("#766d63"), dirt = new THREE.Color("#9a7850"), dirtD = new THREE.Color("#7a5c3c"), moss = new THREE.Color("#66793a");
    const farm = world.landmarks.find(l => l.id === "farm"), ffx = farm ? Math.cos(farm.face) : 0, ffz = farm ? -Math.sin(farm.face) : 0, fux = farm ? Math.sin(farm.face) : 0, fuz = farm ? Math.cos(farm.face) : 0;
    const tmp = new THREE.Color(), t2 = new THREE.Color(), ochre = new THREE.Color("#baa660"), rust = new THREE.Color("#a18151"), bare = new THREE.Color("#8a7355"), worn = new THREE.Color("#a69a62");
    // 12/22 땅 종류 몫(풀 0 · 흙 1 · 모래 2 · 바위 3): 아래 색 섞는 순서 그대로 따라가되, 무늬는 색보다 또렷이 갈리게 몫을 조금 키움. 그리기 전용(높이·충돌 무관)
    const gd = gndDetail(opts), gwA = gd ? new Uint8Array(pos.count * 4) : null, W4 = [0, 0, 0, 0];
    const wTo = (k, a) => { if (!(a > 0)) return; if (a > 1) a = 1; W4[0] *= 1 - a; W4[1] *= 1 - a; W4[2] *= 1 - a; W4[3] *= 1 - a; W4[k] += a; };
    const paint = (i0, i1) => { for (let i = i0; i < i1; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = H[i];
      pos.setY(i, h);
      const s = ISLE_SIM.slopeAt(world, x, z);
      const n1 = nz.fbm(x * 0.05, z * 0.05, 3), n2 = nz.n2(x * 0.3, z * 0.3), n3 = nz.n2(x * 0.11 + 5, z * 0.11 - 3);
      W4[0] = W4[1] = W4[3] = 0; W4[2] = 1;
      if (h < -0.2) tmp.copy(sea).lerp(wet, Math.max(0, 1 + h / 3) * 0.6);
      else if (h < 0.35) tmp.copy(wet);
      else if (h < 1.9 + n1 * 0.8) { tmp.copy(sand).lerp(wet, Math.max(0, 0.75 - h) * 0.9); tmp.lerp(shell, Math.max(0, n3) * 0.35); }
      else {
        tmp.copy(grassA).lerp(grassB, Math.min(1, Math.max(0, n1 * 1.6 + 0.5)));
        tmp.lerp(dry, 0.12 + Math.max(0, n2) * 0.34 + Math.max(0, n3 - 0.15) * 0.6);
        tmp.lerp(lush, Math.max(0, -n3 - 0.2) * 0.7);
        const pt = Math.sin(x * 0.11) * Math.sin(z * 0.13 + 1.0) * 0.5 + 0.5, pt2 = Math.sin(x * 0.07 + 2.0) * Math.sin(z * 0.05 - 1.0) * 0.5 + 0.5;
        tmp.lerp(ochre, smooth(0.55, 0.9, pt) * 0.55); tmp.lerp(rust, smooth(0.7, 0.95, pt2) * 0.35); tmp.lerp(bare, smooth(0.80, 1.0, (n2 * 0.5 + 0.5) * (0.6 + pt2 * 0.5)) * 0.5);   // 누런 풀 · 붉은 기 · 맨흙 얼룩
        if (h < 2.6) tmp.lerp(sand, (2.6 - h) / 1.2 * 0.6);
        tmp.lerp(dirtD, smooth(0.28, 0.45, s) * 0.5);          // 비탈은 흙이 드러남
        W4[0] = 1; W4[2] = 0; wTo(1, smooth(0.80, 1.0, (n2 * 0.5 + 0.5) * (0.6 + pt2 * 0.5)) * 0.7); if (h < 2.6) wTo(2, (2.6 - h) / 1.2 * 0.9); wTo(1, smooth(0.28, 0.45, s) * 0.9);
      }
      const rk = Math.max(Math.min(1, (s - 0.45) * 3), Math.min(1, (h - 14 - n1 * 3) * 0.4));
      if (rk > 0 && h > 0.5) { t2.copy(rock).lerp(rockD, Math.max(0, n2)).lerp(moss, Math.max(0, n3) * 0.5); tmp.lerp(t2, Math.min(1, rk)); wTo(3, rk * 1.2); }
      // 장소 주변 다져진 흙 + 흙길
      if (h > 0.4) {
        for (const lm of world.landmarks) {
          const d = Math.hypot(x - lm.x, z - lm.z);
          if (d < lm.r * 1.2 && lm.id !== "pier") { const la = Math.max(0, 1 - d / (lm.r * 1.2)) * 0.4 * (0.6 + n2 * 0.4); tmp.lerp(dirt, la); wTo(1, smooth(0.06, 0.26, la)); }
        }
        if (farm) {   // 귤밭: 줄지어 갈아 둔 흙(나무 줄 사이)
          const dx = x - farm.x, dz = z - farm.z, lf = dx * ffx + dz * ffz, lu = dx * fux + dz * fuz;
          if (lf < -1.5 && lf > -21 && lu < -0.5 && lu > -14.5) { const st = 0.5 + 0.5 * Math.sin((lu + 3) / 4.2 * Math.PI * 2); const fa = 0.55 * smooth(-21, -18, lf) * smooth(-1.5, -3, lf); tmp.lerp(st > 0.55 ? dirtD : dirt, fa); wTo(1, fa * 1.7); }
        }
        const pa = plan.grid[i];
        if (pa > 0.02) {   // 12/15 흙길 가장자리: 무늬로 들쭉날쭉 + 밟혀 누렇게 바랜 풀 띠(경계가 칼로 자른 듯 보이지 않게, 꼭짓점 색만)
          const pe = Math.min(1, Math.max(0, pa * 1.15 + n2 * 0.22 * (1 - pa) - 0.04)), edge = Math.max(0, 1 - Math.abs(pa - 0.35) / 0.3) * (h < 1.6 ? 0.3 : 1);
          tmp.lerp(worn, edge * 0.45);
          t2.copy(dirt).lerp(dirtD, 0.3 + n2 * 0.3); if (pa > 0.6) t2.lerp(dirtD, 0.18 * (0.5 + 0.5 * Math.sin(x * 0.9 + z * 0.4)) * (pa - 0.6) * 2.5);   // 바큇자국 얼룩
          tmp.lerp(t2, pe * (h < 1.6 ? 0.5 : 0.92));
          wTo(1, pe * (h < 1.6 ? 0.5 : 1));
        }
        if (h < 5.4 && rk < 0.6) { const sb = smooth(5.4, 3.0, h + n1 * 0.9 + n2 * 0.35) * 0.86 * Math.max(pa > 0.02 ? Math.min(1, pa * 1.6) : 0, h < 3.6 ? smooth(3.6, 2.4, h + n2 * 0.4) : 0); t2.copy(sand).lerp(wet, 0.32 + n2 * 0.12); tmp.lerp(t2, sb); wTo(2, sb * 1.15); }   // 12/23 블라인드 '해변이 모래가 아니라 갈색 흙': 바닷가 길과 둔덕은 모래로
      }
      const v = 0.94 + n2 * 0.06;
      col[i * 3] = tmp.r * v; col[i * 3 + 1] = tmp.g * v; col[i * 3 + 2] = tmp.b * v;
      if (gwA) { gwA[i * 4] = Math.round(W4[0] * 255); gwA[i * 4 + 1] = Math.round(W4[1] * 255); gwA[i * 4 + 2] = Math.round(W4[2] * 255); gwA[i * 4 + 3] = Math.round(W4[3] * 255); }
    } };
    for (let i = 0; i < pos.count; i += 3000) { paint(i, Math.min(pos.count, i + 3000)); yield; }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (gwA) geo.setAttribute("aGw", new THREE.BufferAttribute(gwA, 4, true));
    geo.computeVertexNormals(); yield;
    const detail = groundTex(); detail.repeat.set(MAP / 6, MAP / 6); yield;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: detail, roughness: 0.95, metalness: 0 });
    if (!opts.mobile) { mat.bumpMap = detail; mat.bumpScale = 1.2; }
    // 무늬를 세 가지 크기로 겹쳐 반복이 안 보이게(가까이: 알갱이, 멀리: 얼룩)
    const gdDefs = gd ? "#define GND_DET\n" + (gd.lite ? "" : "#define GND_NRM\n") : "";
    const swash = !!(gd && !world.town && !world.arena);   // 가장 낮은 화질은 젖은 모래만(파도 오르내림 없음)
    const SEA_LAND = swash ? `
        { vec2 sg = vZp.xz * 0.21, sx = dFdx(sg), sy = dFdy(sg); float sk = (1.0 - smoothstep(38.0, 75.0, length(vViewPosition))) * (1.0 - zOut) * smoothstep(-0.09, 0.0, vZp.y);   // 물속 몫은 바다가 그림(겹치면 두 겹으로 하얘짐)
          if (vZp.y < 0.42 && vZp.y > -0.09 && sk > 0.01) {                               // 물가 위로 밀려 올라온 파도(바다 셰이더와 같은 식)
            vec3 ft = textureGrad(uFoam, sg + vec2(sin(uSeaT * 0.31), cos(uSeaT * 0.27)) * 0.012, sx, sy).rgb;
            float ph = seaPh(vZp.xz), px = min(fwidth(vZp.y), 0.12);
            vec3 wa = seaWave(fract(ph), vZp.y, ft, px), wb = seaWave(fract(ph + 0.5), vZp.y, ft, px);
            seaF = max(wa.x, wb.x) * sk; seaW = max(wa.y, wb.y) * sk;
            diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.10 * seaW), vec3(0.33, 0.55, 0.52) / max(vColor.rgb, vec3(0.05)), seaW * 0.68 * smoothstep(0.20, 0.0, vZp.y));   // 얇은 물막: 물가로 갈수록 얕은 물빛(바다 끝선과 이어짐)
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.06, 1.08, 1.05) / max(vColor.rgb, vec3(0.05)), seaF * 0.94);
          } }` : "";
    patch(mat, "terr" + (gd ? (gd.lite ? "_gdL4" : "_gdF5") : "") + (swash ? "_sea1" : "_dry1"), sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", (gd ? gndFsMain(gd.lite) : "") + `
        #ifdef USE_MAP
          float tA = texture2D(map, vMapUv).r, tB = texture2D(map, vMapUv * 0.137 + 0.31).r, tC = texture2D(map, vMapUv * 0.031 + 0.7).r;
          tA = mix(tA, 0.30, gdK * 0.8);                                                   // 12/22 가까이는 흐릿한 그린 얼룩 대신 실사 무늬(gdCol)
          diffuseColor.rgb *= mix(1.0, (tA * 0.55 + tB * 0.45) / 0.30, 0.85) * (0.78 + 0.22 * tC / 0.30) * 0.72;
        #endif
        diffuseColor.rgb *= gdCol;
        float zOut = smoothstep(0.0, 0.6, length(vZp.xz - uZone.xy) - uZone.z);          // 밀물 경계 밖 = 물에 잠긴 색
        float dryK = 1.0 - zOut;                                                          // 12/21 비평 '물속 바닥에 낙엽 무늬': 잠긴 땅엔 낙엽·잔가지 안 깔림
        vec4 lt = texture2D(uLitter, vZp.xz * 0.16);                                     // 낙엽·잔돌·잔가지(땅 위에만)
        diffuseColor.rgb = mix(diffuseColor.rgb, lt.rgb, lt.a * 0.9 * smoothstep(0.6, 1.2, vZp.y) * dryK * gdLt);   // gdLt: 코앞에선 그린 낙엽을 지움(실사 무늬에 진짜 낙엽·잔돌이 있음)
        #ifdef USE_MAP
          float pd = texture2D(map, vZp.xz * 0.043 + 0.53).r / 0.30 * 0.6 + tC / 0.30 * 0.4, land = smoothstep(1.2, 2.2, vZp.y);   // 큰 얼룩: 낙엽이 몰린 자리 / 풀빛이 도는 자리
          float drift = smoothstep(1.04, 1.26, pd) * land * dryK * (1.0 - 0.8 * gdRk), lush = smoothstep(0.97, 0.80, pd) * land * (1.0 - 0.8 * gdRk);
          vec4 lt2 = texture2D(uLitter, vZp.zx * 0.23 + 0.41);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.33, 0.13) * (0.75 + 0.5 * tA / 0.30), drift * 0.34);
          diffuseColor.rgb = mix(diffuseColor.rgb, lt2.rgb, lt2.a * drift * 0.9 * gdLt);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.80, 0.98, 0.70), lush * 0.55);
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, gdSt.rgb / max(vColor.rgb, vec3(0.05)), gdSt.a) * gdAo;   // 12/22 4차 발밑 잔돌·금·그늘(뒤에 땅 꼭짓점 색이 곱해지므로 미리 나눔)
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.31, 0.37) * (0.55 + 0.75 * dot(diffuseColor.rgb, vec3(0.6))), zOut * 0.58);
        // 12/24 물가: 젖은 모래 = 물에서 약 2~3m(높이 0.5m 남짓)까지만, 위로 갈수록 마르고 경계는 무늬로 들쭉날쭉. 예전엔 높이 1.75m(비탈로 8m)까지 어둡게 해 모래밭 전체가 흙색이었음
        float wetE = texture2D(uLitter, vZp.xz * 0.05 + 0.13).a * 0.5 + 0.25 * sin(vZp.x * 0.21 + vZp.z * 0.17);
        float wetPx = 1.0 - smoothstep(0.35, 1.1, fwidth(vZp.y));                         // 12/15 멀리서 띠가 1~2픽셀로 줄면 어두운 선이 깜빡임 → 그땐 옅게
        float wetT = 0.46 + wetE * 0.16 + (tA - 0.30) * 0.25, wetIn = smoothstep(-1.2, -0.1, vZp.y) * (1.0 - zOut);
        float wetB = smoothstep(wetT + 0.09, wetT - 0.10, vZp.y) * wetIn, wetD = smoothstep(wetT + 0.55, wetT - 0.05, vZp.y) * wetIn;   // wetB = 막 젖은 모래, wetD = 그 위 마르는 중인 띠
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.51, 0.465), wetB * mix(0.45, 1.0, wetPx)) * (1.0 - 0.17 * wetD * wetPx);
        diffuseColor.rgb *= 1.0 + 0.13 * wetPx * smoothstep(0.10, 0.0, abs(vZp.y - wetT - 0.62)) * wetIn;   // 마른 쪽에 남은 소금·흰 모래 선
        #ifdef GND_DET
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.03, 1.09, 1.24), vGw.z / max(vGw.x + vGw.y + vGw.z + vGw.w, 0.01) * dryK * 0.75);   // 12/24 모래는 흙빛(붉은 갈색)이 아니라 조금 더 희고 덜 붉게
        #endif
        ${SEA_LAND}
        float wetR = uWet * (1.0 - zOut);                                                 // 12/15 비안개: 온 땅이 젖어 어둡고 반들(흙길·모래가 더 진하게)
        diffuseColor.rgb *= 1.0 - wetR * (0.20 + 0.10 * (1.0 - dot(diffuseColor.rgb, vec3(0.5))));`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(roughnessFactor, 0.30, max(wetB, wetR * 0.55)), 0.16, seaW * (1.0 - seaF)); seaG = max(wetB * 0.8, seaW) * (1.0 - seaF);")
        .replace("#include <opaque_fragment>", `#ifdef USE_FOG
        { float sF = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); sF *= sF; outgoingLight = mix(outgoingLight, fogColor * 0.92, seaG * (0.07 + 0.12 * seaW + 0.55 * sF * sF));
          outgoingLight = mix(outgoingLight, vec3(0.93, 0.945, 0.93) * mix(vec3(1.0), fogColor / max(max(fogColor.r, fogColor.g), max(fogColor.b, 0.001)), 0.25), seaF * 0.62); }   // 젖은 모래·얇은 물막에 하늘빛이 비침(비스듬히 볼수록)
        #endif
        #include <opaque_fragment>`).replace("#include <common>", "#include <common>\nvarying vec3 vZp; uniform vec3 uZone; uniform sampler2D uLitter; uniform float uWet; float seaF = 0.0, seaW = 0.0, seaG = 0.0;" + (swash ? SEA_GLSL : "") + GND_FS_PARS);
      if (swash) { sh.uniforms.uFoam = { value: foamTex() }; sh.uniforms.uSeaT = SEA_T; }
      sh.uniforms.uLitter = { value: litterTex() };
      sh.uniforms.uZone = ZONE_U; sh.uniforms.uWet = WET_U;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vZp;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vZp = position;");
      if (gd) {   // 12/22 가까운 땅 실사 무늬: 그린 울퉁불퉁(bump)은 코앞에서 빼고 진짜 울퉁불퉁을 얹음
        gd.c.forEach((u, k) => { if (u) sh.uniforms["uGdC" + k] = u; }); if (gd.n) gd.n.forEach((u, k) => { sh.uniforms["uGdN" + k] = u; }); if (gd.l) sh.uniforms.uGdL = gd.l;
        sh.uniforms.uGdS = gd.s;
        sh.vertexShader = gdDefs + sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aGw; varying vec4 vGw;\n#ifdef GND_NRM\nvarying vec3 vGdN;\n#endif").replace("#include <begin_vertex>", "#include <begin_vertex>\n vGw = aGw;\n#ifdef GND_NRM\n vGdN = normal;\n#endif");
        sh.fragmentShader = gdDefs + sh.fragmentShader.replace("#include <normal_fragment_maps>", `vec3 gdNb = normal;
#include <normal_fragment_maps>
#ifdef USE_BUMPMAP
normal = normalize(mix(normal, gdNb, gdK * 0.85));
#endif
#ifdef GND_NRM
normal = normalize(normal + mat3(viewMatrix) * vec3(gdNrm.x, 0.0, gdNrm.y) * (uGdS.y * gdKn * (1.0 - 0.5 * wetR) * (1.0 - 0.55 * wetB) * (1.0 - 0.8 * seaW)));
roughnessFactor = clamp(roughnessFactor - (gdNrm.z - 0.5) * 0.2 * gdKn, 0.3, 1.0);
#endif`);
      }
    });
    lit(mat, 0.09, 0.10);
    return terrainChunks(world, geo, mat, opts);
  }
  // 지형을 칸(약 96m)으로 나눠 그림(12/13 폰 렉): 화면 밖 칸은 안 그리고, 먼 칸은 꼭짓점을 2·4·8칸 건너뛴 가벼운 모양으로.
  // 높이·색·법선은 전체 격자에서 계산한 값을 그대로 집어 씀(가까이선 예전과 똑같음). 단계가 다른 칸 사이 틈은 아래로 내린 치마로 가림.
  function terrainChunks(world, geo, mat, opts) {
    const { N } = world, QL0 = opts && opts.qual === 0, CC = QL0 ? (N - 1) : 48, P = geo.attributes.position.array, C = geo.attributes.color.array, NR = geo.attributes.normal.array, UV = geo.attributes.uv.array, GW = geo.attributes.aGw ? geo.attributes.aGw.array : null;
    const root = new THREE.Group(), chunks = [], edges = [];
    for (let a = 0; a < N - 1; a += CC) edges.push(a); edges.push(N - 1);
    if (edges.length > 2 && edges[edges.length - 1] - edges[edges.length - 2] < CC / 3) edges.splice(edges.length - 2, 1);   // 끝 칸이 너무 좁으면 앞 칸에 붙임
    const SK = 4;   // 치마 깊이(m)
    // 성긴 격자(xs·zs)로 그리면 방 바닥 위로 흙이 올라오는 네모 찾기: 방 안을 40cm 안팎으로 짚어 봄
    function hotQuads(xs, zs, hot) {
      const nx = xs.length, HT = world.H, hf = (N - 1) / 2, R = world.RES, cell = (L, g) => { for (let k = 0; k < L.length - 1; k++) if (g >= L[k] && g <= L[k + 1]) return k; return -1; };
      for (const r of world.rooms || []) { const own = new Set(); let up = false, n = Math.ceil(Math.max(r.hw, r.hd) / 0.4);
        for (let p = -n; p <= n; p++) for (let t = -n; t <= n; t++) { const lx = p / n * r.hw, lz = t / n * r.hd, gx = (r.x + lx * r.cos + lz * r.sin) / R + hf, gz = (r.z - lx * r.sin + lz * r.cos) / R + hf, a = cell(xs, gx), b = cell(zs, gz); if (a < 0 || b < 0) continue;
          const u = (gx - xs[a]) / (xs[a + 1] - xs[a]), v = (gz - zs[b]) / (zs[b + 1] - zs[b]), A = HT[zs[b] * N + xs[a]], B = HT[zs[b + 1] * N + xs[a]], C2 = HT[zs[b + 1] * N + xs[a + 1]], D = HT[zs[b] * N + xs[a + 1]];
          own.add(b * nx + a); if ((u + v <= 1 ? A + u * (D - A) + v * (B - A) : C2 + (1 - u) * (B - C2) + (1 - v) * (D - C2)) > r.fy - 0.02) up = true; }
        if (up) for (const k of own) hot.add(k); }
      // 가장 약한 화질은 코앞도 이 성긴 격자라, 성긴 면이 진짜 땅보다 0.5m 넘게 높은 비탈에서는 눈이 땅 밑에 들어가 땅이 하얗게 비었음 → 그런 네모도 촘촘히
      if (QL0) for (let b = 0; b < zs.length - 1; b++) for (let a = 0; a < nx - 1; a++) { if (hot.has(b * nx + a)) continue;
        const x0 = xs[a], x1 = xs[a + 1], z0 = zs[b], z1 = zs[b + 1], A = HT[z0 * N + x0], B = HT[z1 * N + x0], C2 = HT[z1 * N + x1], D = HT[z0 * N + x1]; let up = false;
        for (let j = z0; j <= z1 && !up; j++) for (let i = x0; i <= x1; i++) { const y = HT[j * N + i]; if (y < -1) continue; const u = (i - x0) / (x1 - x0), v = (j - z0) / (z1 - z0); if ((u + v <= 1 ? A + u * (D - A) + v * (B - A) : C2 + (1 - u) * (B - C2) + (1 - v) * (D - C2)) - y > 0.5) { up = true; break; } }
        if (up) hot.add(b * nx + a); }
    }
    function build(i0, i1, j0, j1, s) {
      const xs = [], zs = [];
      for (let i = i0; i < i1; i += s) xs.push(i); xs.push(i1);
      for (let j = j0; j < j1; j += s) zs.push(j); zs.push(j1);
      const nx = xs.length, nz = zs.length, ring = [];
      for (let a = 0; a < nx; a++) ring.push([a, 0]); for (let b = 1; b < nz; b++) ring.push([nx - 1, b]);
      for (let a = nx - 2; a >= 0; a--) ring.push([a, nz - 1]); for (let b = nz - 2; b > 0; b--) ring.push([0, b]);
      // 12/28 성긴 칸이 집 바닥 위로 솟는 곳(비탈에 깎은 집터를 건너뛴 탓: 집 안에 흙더미가 보임): 그 네모만 원래 촘촘한 격자로 그림.
      //  촘촘한 네모와 성긴 네모가 맞닿는 줄의 높이는 성긴 줄에 맞춰 틈이 없음
      const hot = new Set(), extra = []; if (s > 1) hotQuads(xs, zs, hot);
      const vm = new Map(); let nb = nx * nz + ring.length; const hotAt = (a, b) => a >= 0 && b >= 0 && a < nx - 1 && b < nz - 1 && hot.has(b * nx + a), fidx = [];
      for (const h of hot) { const a = h % nx, b = (h - a) / nx, x0 = xs[a], x1 = xs[a + 1], z0 = zs[b], z1 = zs[b + 1], Y = (i, j) => P[(j * N + i) * 3 + 1], mixY = (p, q, t) => p + (q - p) * t;
        const V = (i, j) => { const k = j * N + i; if (vm.has(k)) return vm.get(k); let y = null; const ex = i === x0 || i === x1, ez = j === z0 || j === z1;
          if (ex && ez) y = null; else if (ex && !hotAt(i === x0 ? a - 1 : a + 1, b)) y = mixY(Y(i, z0), Y(i, z1), (j - z0) / (z1 - z0)); else if (ez && !hotAt(a, j === z0 ? b - 1 : b + 1)) y = mixY(Y(x0, j), Y(x1, j), (i - x0) / (x1 - x0));
          vm.set(k, nb); extra.push([k, y]); return nb++; };
        for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) { const A = V(i, j), B = V(i, j + 1), Cc = V(i + 1, j + 1), D = V(i + 1, j); fidx.push(A, B, D, B, Cc, D); } }
      const nv = nb, pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), gw = GW ? new Uint8Array(nv * 4) : null;
      const put = (k, src, dy) => { pos[k * 3] = P[src * 3]; pos[k * 3 + 1] = P[src * 3 + 1] - dy; pos[k * 3 + 2] = P[src * 3 + 2];
        for (let c = 0; c < 3; c++) { col[k * 3 + c] = C[src * 3 + c]; nrm[k * 3 + c] = NR[src * 3 + c]; } uv[k * 2] = UV[src * 2]; uv[k * 2 + 1] = UV[src * 2 + 1]; if (gw) for (let c = 0; c < 4; c++) gw[k * 4 + c] = GW[src * 4 + c]; };
      for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) put(b * nx + a, zs[b] * N + xs[a], 0);
      ring.forEach(([a, b], r) => put(nx * nz + r, zs[b] * N + xs[a], SK));
      extra.forEach(([k, y], q) => { const v = nx * nz + ring.length + q; put(v, k, 0); if (y != null) pos[v * 3 + 1] = y; });
      const idx = fidx;
      for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) {   // PlaneGeometry 와 같은 감김
        if (hot.has(b * nx + a)) continue;
        const A = b * nx + a, B = (b + 1) * nx + a, Cc = (b + 1) * nx + a + 1, D = b * nx + a + 1;
        idx.push(A, B, D, B, Cc, D);
      }
      for (let r = 0; r < ring.length; r++) {   // 치마: 양면(어느 쪽에서 봐도 틈을 막음)
        const r2 = (r + 1) % ring.length, t0 = ring[r][1] * nx + ring[r][0], t1 = ring[r2][1] * nx + ring[r2][0], d0 = nx * nz + r, d1 = nx * nz + r2;
        idx.push(t0, d0, t1, t1, d0, d1, t0, t1, d0, t1, d1, d0);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      if (gw) g.setAttribute("aGw", new THREE.BufferAttribute(gw, 4, true));
      g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    }
    for (let bj = 0; bj < edges.length - 1; bj++) for (let bi = 0; bi < edges.length - 1; bi++) {
      const i0 = edges[bi], i1 = edges[bi + 1], j0 = edges[bj], j1 = edges[bj + 1];
      let maxH = -1e9; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) maxH = Math.max(maxH, world.H[j * N + i]);
      if (maxH < -2.5) continue;   // 물속 깊은 칸(전부 2.5m 넘게 잠김): 물이 97% 가려 안 보이므로 그리지 않음
      const deep = false;
      const geos = (QL0 ? [6, 6, 8, 8] : [1, 2, 4, 8]).map(s => build(i0, i1, j0, j1, s)); OWN.push(...geos);
      const m = new THREE.Mesh(geos[3], mat); m.receiveShadow = !deep; m.userData.cat = "terrain"; Object.defineProperty(m.userData, "geos", { value: geos, enumerable: false });   // geos: 약한 기기가 준비 화면에서 거리별 모양을 모두 미리 올림(island.js leanPrime)
      const bb = geos[3].boundingBox;
      chunks.push({ m, geos, x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z, lv: 3, deep });
      root.add(m);
    }
    geo.dispose();
    const T = opts.mobile ? [50, 120, 240] : [80, 170, 320];
    root.userData.lod = (cx, cz, k = 1) => {
      for (const c of chunks) {
        if (c.deep) continue;
        const dx = Math.max(c.x0 - cx, 0, cx - c.x1), dz = Math.max(c.z0 - cz, 0, cz - c.z1), d = Math.hypot(dx, dz);
        const lv = d < T[0] * k ? 0 : d < T[1] * k ? 1 : d < T[2] * k ? 2 : 3;
        if (lv !== c.lv) { c.lv = lv; c.m.geometry = c.geos[lv]; }
      }
    };
    return root;
  }
  // 풀·조약돌 심을 때 읽는 지도: R 높이, G 풀 자리, B 모래밭
  function fieldTexture(world) {
    const { N, H, MAP } = world, plan = sitePlan(world), st = MAP / (N - 1);
    const data = new Float32Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = -MAP / 2 + i * st, z = -MAP / 2 + j * st, h = H[k], s = ISLE_SIM.slopeAt(world, x, z);
      data[k * 4] = h;
      data[k * 4 + 1] = (h > 2.1 && s < 0.5 && h < 15 && plan.grid[k] < 0.3 && !plan.inHouse(x, z, 1.0)) ? 1 : 0;
      data[k * 4 + 2] = (h > 0.25 && h < 1.9 && s < 0.5) ? 1 : 0;
      data[k * 4 + 3] = 1;
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.FloatType);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; OWN.push(t);
    return t;
  }
  let HT_W = null, HT_T = null;
  const OWN = [];   // 이번 섬만 쓰는 그림·땅 조각(셰이더 균일값에만 걸려 있거나 지금 단계만 장면에 있어 판이 끝나도 안 지워지던 것) → 다음 섬을 지을 때 지움
  function freeOwn() { for (const o of OWN.splice(0)) o.dispose(); HT_W = HT_T = null; }
  function heightTexture(world) {
    if (HT_W === world && HT_T) return HT_T;   // 바다·건물 때(12/15)가 같은 높이 무늬를 함께 씀
    const { N, H } = world;
    const data = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) {
      const v = Math.max(0, Math.min(255, Math.round((H[i] + 10) * 255 / 40)));
      data[i * 4] = v; data[i * 4 + 1] = Math.max(0, Math.min(255, Math.round((H[i] + 3) * 255 / 6))); data[i * 4 + 3] = 255;   // 초록 칸(12/24) = 물가 -3~3m 만 촘촘히(2.4cm 눈금): 빨강 칸은 16cm 눈금이라 물가 선이 땅과 어긋남
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    HT_W = world; HT_T = t; OWN.push(t);
    return t;
  }
  // 12/15 건물 낡음(BK '건물·자연이 확 좋아 보이게, 프레임은 그대로'): 합친 건물 재질에 셰이더만 덧붙임(그리기 호출·삼각형 0).
  // ① 땅에 닿은 아랫부분 어둡게(접지 그늘) + 흙 튄 때 ② 벽에 세로 빗물 줄 ③ 큰 얼룩(같은 색 벽이 한 판처럼 안 보이게) ④ 위를 보는 지붕 면에 이끼·바랜 빛
  const WEATHER_U = { uHt: { value: null }, uHtMap: { value: 1 } };
  const NOISE_GLSL = `#ifndef W_NOISE
    #define W_NOISE
    uniform sampler2D uHt; uniform float uHtMap;
    float wHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float wNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y); }
    float wGround(vec3 p){ vec2 u = (p.xz + uHtMap * 0.5) / uHtMap; return texture2D(uHt, u).r * 40.0 - 10.0; }
    #endif`;
  function weather(mat) {
    const grain = !LOW;   // 12/22 PC 만: 무늬 없는 단색 조각(기둥·문짝·덧문·창틀)에 가는 결(계산만, 무늬 읽기 없음)
    return patch(mat, "weather2" + (grain ? "g" : ""), sh => {
      Object.assign(sh.uniforms, WEATHER_U); sh.uniforms.uWet = WET_U;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying vec3 vWn;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying vec3 vWn;\n" + NOISE_GLSL)
        .replace("#include <roughnessmap_fragment>", `{
          vec3 wn = normalize(vWn); float vert = 1.0 - abs(wn.y);
          float hg = vWp.y - wGround(vWp);
          float u = abs(wn.x) > abs(wn.z) ? vWp.z : vWp.x;
          float lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
          float mac = wNoise(vWp.xz * 0.11 + vWp.y * 0.07) * 0.6 + wNoise(vWp.xz * 0.37 - vWp.y * 0.2) * 0.4;
          diffuseColor.rgb *= 0.9 + 0.2 * mac;                                                       // 큰 얼룩
          float stv = wNoise(vec2(u * 3.1, vWp.y * 0.22 + u * 0.05)) * wNoise(vec2(u * 0.9 + 7.0, vWp.y * 0.6));
          diffuseColor.rgb *= 1.0 - smoothstep(0.30, 0.60, stv) * vert * (0.22 + 0.24 * smoothstep(0.9, 2.7, hg));   // 세로 빗물 줄(12/22 처마 밑일수록 진하게)${grain ? `
          #ifndef USE_MAP
          { float wg = wNoise(vec2(u * 64.0, vWp.y * 2.2 + u * 0.7)) * 0.55 + wNoise(vec2(u * 21.0 + 3.0, vWp.y * 7.0)) * 0.45;
            diffuseColor.rgb *= 0.88 + 0.24 * wg; }
          #endif` : ""}
          float gnd = 1.0 - smoothstep(0.1, 1.3, hg);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.31, 0.21) * (0.55 + lum * 0.6), gnd * vert * 0.42 * (0.6 + 0.4 * mac));   // 흙 튄 때
          diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(-0.15, 1.7, hg));                            // 접지 그늘
          float up = smoothstep(0.35, 0.75, wn.y) * step(1.6, hg);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.42, 0.24) * (0.6 + lum), up * smoothstep(0.55, 0.85, mac) * 0.32);  // 지붕 이끼
          diffuseColor.rgb *= 1.0 - uWet * (0.14 + 0.12 * smoothstep(0.30, 0.60, stv) * vert);                                       // 비안개: 젖은 벽(빗물 줄은 더 진하게)
        }
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.6, uWet);`)
        .replace("#include <common>", "#include <common>\nuniform float uWet;");
    });
  }

  // ───────── 바다 ─────────
  // 12/24(13차 채점 '섬 바닷가가 흙색 비탈에 가는 하늘색 선 하나'): 물거품 무늬 한 장(빨강 = 성긴 거품 그물, 초록 = 잔거품, 파랑 = 큰 얼룩)을 바다와 땅이 같이 읽음.
  //  파도 하나 = 깊이 0.6m 에서 밀려와 물가를 0.2m(비탈로 약 1m) 올랐다 빠짐. 물 위 몫은 바다 셰이더, 물가 위 몫은 땅 셰이더가 같은 식(seaWave)으로 그려 이어짐. 그림만(높이·밀물·부딪힘 무관)
  const SEA_T = { value: 0 };
  function foamTex() {
    return M("foamTex", () => { const s = TS(256), n = tileNoise(207), R = ISLE_SIM.rng(208), d = new Uint8Array(s * s * 4);
      const cells = G => { const P = []; for (let i = 0; i < G * G; i++) P.push(0.1 + R() * 0.8, 0.1 + R() * 0.8);
        return (u, v) => { const x = u * G, y = v * G, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const k = (((j + q) % G + G) % G * G + ((i + p) % G + G) % G) * 2, dx = i + p + P[k] - x, dy = j + q + P[k + 1] - y, l = dx * dx + dy * dy; if (l < a) { b = a; a = l; } else if (l < b) b = l; } return Math.sqrt(b) - Math.sqrt(a); }; };
      const c1 = cells(6), c2 = cells(15);
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const u = x / s, v = y / s, w1 = (n.fbm(u, v, 8, 3) - 0.5) * 0.11, w2 = (n.fbm(u + 0.4, v + 0.7, 8, 3) - 0.5) * 0.11, big = n.fbm(u + 0.2, v + 0.6, 4, 3), k = (y * s + x) * 4;
        const e1 = c1(u + w1, v + w2), e2 = c2(u + w2 * 0.6, v + w1 * 0.6), t1 = 0.06 + 0.34 * smooth(0.35, 0.72, big), t2 = 0.05 + 0.3 * smooth(0.4, 0.75, n.fbm(u + 0.7, v + 0.1, 8, 2));
        const web = Math.max((1 - smooth(t1 * 0.25, t1, e1)), (1 - smooth(t2 * 0.25, t2, e2)) * 0.72) * (0.72 + 0.28 * n(u, v, 64));
        d[k] = Math.round(255 * Math.min(1, web)); d[k + 1] = Math.round(255 * (0.55 * n(u + 0.1, v, 64) + 0.45 * n(u, v + 0.3, 32))); d[k + 2] = Math.round(255 * Math.min(1, Math.max(0, (big - 0.5) * 1.7 + 0.5))); d[k + 3] = 255; }
      const t = new THREE.DataTexture(d, s, s, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LOW ? 2 : 4; t.needsUpdate = true; return t; });
  }
  const SEA_GLSL = `
        uniform sampler2D uFoam; uniform float uSeaT;
        float seaPh(vec2 p) { return uSeaT / 8.5 + 0.17 * sin(p.x * 0.10 + p.y * 0.045) + 0.13 * sin(p.y * 0.15 - p.x * 0.06 + 1.7) + 0.04 * sin(p.x * 0.41 + p.y * 0.33); }
        // y = 물 높이(0) 기준 땅 높이(m), ft = 거품 무늬, px = 한 화소의 높이 → x 거품 짙기, y 물막(파도가 덮은 자리), z 물마루 바로 앞 그늘
        vec3 seaWave(float ph, float y, vec3 ft, float px) {
          float up = 0.13 + 0.10 * ft.z, fr = ph < 0.5 ? mix(-0.62, 0.0, ph * 2.0) : ph < 0.72 ? up * sin((ph - 0.5) / 0.22 * 1.5708) : up * cos((ph - 0.72) / 0.28 * 1.5708);
          float st = smoothstep(0.0, 0.16, ph) * (1.0 - smoothstep(0.76, 0.98, ph)), b = fr + (ft.z - 0.5) * 0.10 + (ft.y - 0.5) * 0.030 - y;
          float edge = smoothstep(-px, 0.010 + px, b), crest = smoothstep(0.125 + px, 0.012, b) * (0.42 + 0.50 * ft.y + 0.45 * ft.x), lace = smoothstep(0.58, 0.04, b) * ft.x;
          return vec3(edge * st * clamp(max(crest, lace * 0.92), 0.0, 1.0), edge * st, smoothstep(-0.075, -0.004, b) * (1.0 - edge) * st);
        }`;
  function makeWater(world, sunDir, fog, V) {
    const v3 = a => ({ value: new THREE.Vector3(...a) }), K = V.water;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: true,
      uniforms: {
        uTime: SEA_T, uSeaT: SEA_T, uFoam: { value: foamTex() }, uQz: { value: world.town && world.town.quay ? world.town.quay[3] + 0.5 : -1 }, uSun: { value: sunDir }, uH: { value: heightTexture(world) }, uMap: { value: world.MAP },
        uFogColor: { value: fog.color }, uFogDensity: { value: fog.density }, uCalm: { value: 0 },
        uTint: v3(K.tint), uSkyLo: v3(K.lo), uSkyHi: v3(K.hi), uSpecC: v3(K.spec), uMixC: { value: new THREE.Vector4(...(K.mix || [0, 0, 0, 0])) },
      },
      vertexShader: `varying vec3 vW; varying float vFogDepth;
        void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `
        uniform float uTime, uMap, uFogDensity, uCalm, uQz; uniform vec3 uSun, uFogColor, uTint, uSkyLo, uSkyHi, uSpecC; uniform sampler2D uH; uniform vec4 uMixC;
        varying vec3 vW; varying float vFogDepth;
${SEA_GLSL}
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        // 12/24 BK '티비 지지직 거리는 가로선': 먼 바다에서 잔물결이 한 픽셀보다 작아지면 장면마다 다른 값이 찍혀 가로 띠로 지글거림
        //  → 물결 크기가 픽셀보다 작아지는 만큼 평균값(0.5)으로 넘기고, 그 자리는 더 큰 너울로 채움. uCalm·날씨와 무관, 가까운 바다는 그대로
        vec3 wK; float wF;
        float waves(vec2 p){
          float t = uTime;
          return mix(0.5, n(p * 0.35 + vec2(t * 0.15, t * 0.08)), wK.x) * 0.5 + mix(0.5, n(p * 0.9 - vec2(t * 0.22, -t * 0.12)), wK.y) * 0.3 + mix(0.5, n(p * 2.3 + vec2(t * 0.4, t * 0.3)), wK.z) * 0.2;
        }
        void main(){
          vec2 uv = (vW.xz + uMap * 0.5) / uMap;
          vec2 ht = texture2D(uH, clamp(uv, 0.0, 1.0)).rg;
          float th = (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? -10.0 : ht.x > 0.19 ? ht.y * 6.0 - 3.0 : ht.x * 40.0 - 10.0;   // 얕은 곳은 촘촘한 칸(물가 선이 땅과 맞음)
          float depth = max(0.0, -th), fd = uQz > 0.0 ? max(0.0, vW.z - uQz) * 0.5 : depth;   // fd = 거품용 깊이(부두는 벽이 곧아 벽에서 떨어진 거리로)
          float e = 0.15;
          wF = max(length(dFdx(vW.xz)), length(dFdy(vW.xz)));                              // 이 픽셀이 덮는 바다 너비(m)
          wK = 1.0 - smoothstep(vec3(0.45), vec3(1.5), wF * vec3(0.35, 0.9, 2.3));
          float w0 = waves(vW.xz), wx = waves(vW.xz + vec2(e, 0.0)), wz = waves(vW.xz + vec2(0.0, e));
          vec3 N = normalize(vec3(-(wx - w0) / e * 0.55, 1.0, -(wz - w0) / e * 0.55));
          vec3 V = normalize(cameraPosition - vW);
          vec3 L = normalize(uSun);
          float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
          vec3 shallow = vec3(0.26, 0.80, 0.72), mid = vec3(0.05, 0.50, 0.62), deep = vec3(0.02, 0.20, 0.42);
          vec3 c = mix(shallow, mid, smoothstep(0.0, 2.2, depth));
          c = mix(c, deep, smoothstep(2.0, 8.0, depth));
          c *= 0.94 + 0.12 * (n(vW.xz * 0.021 + uTime * 0.01) * 0.6 + n(vW.xz * 0.008 - 3.0) * 0.4);            // 깊은 곳 얼룩(평평한 한 색 방지)
          c = mix(c, vec3(0.58, 0.80, 0.70), smoothstep(0.7, 0.0, depth) * 0.45);                                  // 12/15 아주 얕은 곳: 모래가 비쳐 밝은 옥빛
          c *= uTint;
          c = mix(c, uMixC.rgb * (0.46 + 0.62 * dot(c, vec3(0.33))), uMixC.a);   // 12/23 노을·새벽 바다가 한낮 옥색 그대로이던 것: 하늘빛을 물속까지 섞음
          vec3 sky = mix(uSkyLo, uSkyHi, clamp(reflect(-V, N).y * 2.0, 0.0, 1.0));
          c = mix(c, sky, fres * 0.55);
          vec3 Hh = normalize(L + V);
          float spec = pow(max(dot(N, Hh), 0.0), 220.0) * 3.0 + pow(max(dot(N, Hh), 0.0), 30.0) * 0.18;
          c += uSpecC * spec;
          // 12/24(12차 채점 '노을 바다에 해 쪽으로 반짝이는 길이 없다'): 해가 낮을 때(노을·새벽) 해 아래로 이어지는 빛길 + 물결마다 반짝임. 멀수록 평균값(깜빡임 없음)
          float low = smoothstep(0.34, 0.14, L.y) * step(0.02, dot(uSpecC, vec3(0.33)));
          float al = dot(normalize(L.xz), normalize(-V.xz)), gz = 1.0 - max(V.y, 0.0);
          float core = exp((al - 1.0) * 220.0), wide = exp((al - 1.0) * 26.0);
          float gl = smoothstep(0.50, 0.74, w0 * 0.55 + n(vW.xz * vec2(3.1, 3.1) + uTime * 0.7) * 0.45), glm = mix(gl, 0.30, smoothstep(25.0, 140.0, vFogDepth));
          vec3 sunPath = uSpecC * low * gz * gz * (core * (0.22 + 1.5 * glm) + wide * (0.10 + 0.42 * glm));
          c += sunPath;
          // 12/24 거품: 물가로 밀려오는 물마루 둘(반 박자 어긋남) + 뒤에 남는 성긴 그물 거품 + 물가에 늘 남는 거품. 멀리(50~130m)·첫 화면(uCalm)은 예전처럼 거리로만 굵기를 정한 선 하나
          //  (12/15 '섬 외곽선이 흔들려요': 멀리서는 물가 선이 1픽셀보다 가늘어져 깜빡임 → 최소 약 2픽셀, 무늬는 평균값)
          float pwD = 0.004 * vFogDepth;
          float pw = mix(max(fwidth(fd), pwD), pwD, uCalm);
          float l1 = smoothstep(max(0.30, pw * 2.2), 0.0, fd), farK = max(smoothstep(50.0, 130.0, vFogDepth), uCalm);
          float foam = l1 * 0.85 * smoothstep(0.18, 0.55, 0.55 + l1 * 0.3) * 0.84, dip = 0.0;
          vec3 ft = texture2D(uFoam, vW.xz * 0.21 + vec2(sin(uTime * 0.31), cos(uTime * 0.27)) * 0.012).rgb;
          if (fd < 1.25 && farK < 0.99) {
            float ph = seaPh(vW.xz), px = min(pw, 0.12);
            vec3 wa = seaWave(fract(ph), -fd, ft, px), wb = seaWave(fract(ph + 0.5), -fd, ft, px);
            float rest = smoothstep(0.17, 0.0, fd) * smoothstep(0.10, 0.65, ft.x + 0.30 * ft.z) * 0.80;      // 물가에 늘 떠 있는 거품
            float nearF = max(max(wa.x, wb.x), rest);
            dip = max(wa.z, wb.z) * (1.0 - farK);
            foam = mix(nearF, foam, farK);
          }
          c *= 1.0 - 0.30 * dip;                                                              // 물마루 앞면 그늘(파도가 납작한 흰 줄로 안 보이게)
          c = mix(c, vec3(0.98, 0.99, 0.98) * mix(vec3(1.0), uSkyLo / max(max(uSkyLo.r, uSkyLo.g), max(uSkyLo.b, 0.001)), 0.22), clamp(foam, 0.0, 1.0));
          float a = mix(0.30, 0.97, smoothstep(0.0, 1.4, depth));                             // 물가는 맑게 비침(젖은 모래가 보임) → 1.5m 깊이부터 바다 빛
          a = max(max(a, foam * 0.96), dip * 0.55);
          a *= smoothstep(0.0, max(0.03, pw * 1.6), depth);   // 12/15 물과 땅이 만나는 선을 1~2픽셀 걸쳐 부드럽게(계단·깜빡임 줄임, 휴대폰은 계단 다듬기(AA)가 꺼져 있음)
          float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          c = mix(c, uFogColor, fogF) + sunPath * fogF * 0.45;   // 빛길은 옅은 안개 너머로도 조금 비침
          a *= 1.0 - smoothstep(250.0, 1100.0, vFogDepth) * smoothstep(0.97, 1.0, fogF);   // 안개에 다 잠긴 먼 바다는 하늘로 스르르(바다 끝이 자로 그은 선으로 보이던 것)
          gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 1, 1), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 1;
    return m;
  }

  // ───────── 식물·바위 모양 ─────────
  // 야자(12/21): 줄기는 밑동이 굵고 고리 무늬가 이어짐(uv 왼쪽 반, 세로 되풀이), 잎은 가운데가 접힌(V) 깃꼴 띠가 휘어 늘어짐(uv 오른쪽 반)
  //  줄기 선은 그대로(x = lean·7·t², 충돌 모양 palmShape 과 같음), 잎 뻗는 범위도 그대로(운전 사진기용 crowns 값과 같음). 삼각형(12/24): 가까이 748(PC)·576(폰, 예전 556), 멀리 80(예전과 같음)
  function palmGeo(lean, seed, far) {   // far = 먼 칸용(줄기 3마디·4각, 잎 7장·2마디, 열매 없음)
    const R = ISLE_SIM.rng(seed), V = THREE.Vector3;
    const parts = [];
    // 줄기(12/24 비평 '각진 통이고 이음마다 턱'): 원통 토막 열 개를 겹쳐 세우던 것 → 마디 고리를 위아래가 함께 쓰는 관 하나(반지름·법선·색이 이어짐). 껍질 고리 무늬(높이 1.4m 되풀이)는 그대로.
    //  굵기는 총알·충돌 모양 palmShape(0.34·0.27·0.23·0.21·0.19)에서 5cm 안. 밑동 0.4m 만 1.3배로 벌어지고 15cm 더 묻힘. 줄기 삼각형: 가까이 312(PC)·180(폰, 예전 160), 멀리 24(예전과 같음)
    const H = 7, lite = LOW || PHOTO_OFF, sides = far ? 4 : lite ? 10 : 12;
    const rows = far ? [-0.15, 1.6, 4.2, 7.2] : lite ? [-0.15, 0.2, 0.5, 1.1, 2.1, 3.4, 4.8, 6.2, H, 7.4] : [-0.15, 0.15, 0.38, 0.65, 1.0, 1.7, 2.6, 3.6, 4.6, 5.6, 6.4, 6.9, 7.2, 7.5];
    const top = new V(lean * H, H, 0), k0 = [];
    for (let i = 0; i < (far ? 3 : 10); i++) k0.push(R());   // 잎이 예전과 같은 자리에 나게 난수 순서를 맞춤
    const ringAt = (y, ri) => {
      const t = Math.max(0, y / H), sl = 2 * lean * t, L = Math.hypot(1, sl), fl = Math.pow(1 - smooth(-0.15, 1.1, y), 1.3);
      const r = (0.2 + 0.16 * Math.exp(-5.2 * t) - 0.02 * t + 0.045 * smooth(0.9, 1, t)) * (1 + 0.28 * fl) * (far && !ri ? 0.85 : 1) * (y > H ? Math.pow(Math.max(0.02, 1 - (y - H) / 0.52), 0.8) : 1), out = [];   // 줄기 끝 위로는 잎집(섬유로 싸인 눈)이 오므라듦: 예전엔 잘린 통 끝이 그대로 보였음
      for (let i = 0; i <= sides; i++) {
        const n = i % sides, a = n / sides * Math.PI * 2, q = far ? r : r * (1 + 0.018 * Math.sin(a * 2 + y * 1.7 + seed)), cx = Math.cos(a) * q;
        out.push([lean * H * t * t + cx / L, y - cx * sl / L, Math.sin(a) * q, 0.01 + (1 - Math.abs(i / sides * 2 - 1)) * 0.48, y / H * 5]);
      }
      const c = new THREE.Color("#97806a").lerp(new THREE.Color("#b0a590"), smooth(0.05, 0.9, t)).multiplyScalar((0.96 + k0[ri % k0.length] * 0.08) * (0.5 + 0.2 * smooth(0.02, 0.06, t) + 0.3 * smooth(0.03, 0.15, t)));
      if (!far) c.lerp(new THREE.Color("#6d5a38"), 0.85 * smooth(6.3, 6.95, y)).lerp(new THREE.Color("#74803c"), smooth(7.05, 7.4, y));
      return { out, c };
    };
    { const pos = [], uvs = [], cols = [], put = (g, i) => { const q = g.out[i]; pos.push(q[0], q[1], q[2]); uvs.push(q[3], q[4]); cols.push(g.c.r, g.c.g, g.c.b); };
      let lo = ringAt(rows[0], 0);
      for (let j = 1; j < rows.length; j++) { const hi = ringAt(rows[j], j);
        for (let i = 0; i < sides; i++) { put(lo, i); put(hi, i); put(lo, i + 1); put(hi, i); put(hi, i + 1); put(lo, i + 1); }
        lo = hi; }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      parts.push(g); }
    // 잎: 위로 솟은 어린 잎 · 옆으로 휘는 잎 · 아래로 늘어진 묵은 잎(누런 기)
    const nLeaf = far ? 7 : 12, steps = far ? 2 : 7;
    const young = [new THREE.Color("#5f8a3a"), new THREE.Color("#a3b85c")], mid = [new THREE.Color("#3d6a32"), new THREE.Color("#7fa24a")], old = [new THREE.Color("#4f6a34"), new THREE.Color("#a59c58")];
    for (let k = 0; k < nLeaf; k++) {
      const ang = (k / nLeaf) * Math.PI * 2 + R() * 0.4;
      const kind = k % 3 === 0 ? 0 : (k % 6 === 4 ? 2 : 1);
      const up = kind === 0 ? 1.3 : kind === 2 ? 0.3 : 0.55;                      // 몇 장은 위로 솟음
      const len = 3.1 + R() * 1.1, droop = (kind === 0 ? 0.5 : kind === 2 ? 1.05 : 0.95) + R() * 0.6;
      const roll = (R() - 0.5) * 0.9, pal = kind === 0 ? young : kind === 2 ? old : mid, tone = 0.9 + R() * 0.2;
      const pos = [], cols = [], uvs = [];
      const side = new V(-Math.sin(ang), 0, Math.cos(ang)), T = new V(), U = new V(), o = new V(), x = new V(), c = new THREE.Color();
      const P = t => { const r = len * t; return new V(Math.cos(ang) * r, up * t - droop * t * t * 1.6, Math.sin(ang) * r); };
      const w = t => 0.9 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.1));
      const ring = t => {   // 한 단면: 왼쪽 끝 · 잎줄기 · 오른쪽 끝(양 끝이 아래로 접히고, 끝으로 갈수록 더 처짐·비틀림)
        const p = P(t), ww = w(t), fold = 0.45 + 0.45 * t, rl = roll * t;
        T.copy(P(Math.min(1, t + 0.02))).sub(P(Math.max(0, t - 0.02))).normalize(); U.crossVectors(side, T).normalize(); if (U.y < 0) U.negate();
        return [-1, 0, 1].map(j => { o.copy(side).multiplyScalar(j * ww * Math.cos(fold)).addScaledVector(U, -Math.abs(j) * ww * Math.sin(fold)); x.crossVectors(T, o); o.multiplyScalar(Math.cos(rl)).addScaledVector(x, Math.sin(rl)); return p.clone().add(o).add(top); });
      };
      const tt = i => far ? [0, 0.42, 1][i] : Math.pow(i / steps, 0.9);
      let r0 = ring(tt(0));
      for (let st = 0; st < steps; st++) {
        const t0 = tt(st), t1 = tt(st + 1), r1 = ring(t1), uu = [0.52, 0.75, 0.98];
        for (let j = 0; j < 2; j++) for (const [rr, jj, t] of [[r0, j, t0], [r0, j + 1, t0], [r1, j + 1, t1], [r0, j, t0], [r1, j + 1, t1], [r1, j, t1]]) {
          const q = rr[jj]; pos.push(q.x, q.y, q.z);
          c.copy(pal[0]).lerp(pal[1], t * 0.85).multiplyScalar(tone * (jj === 1 ? 0.92 : 1.04) * (0.8 + 0.2 * smooth(0, 0.25, t))); cols.push(c.r, c.g, c.b);
          uvs.push(uu[jj], 0.02 + t * 0.96);
        }
        r0 = r1;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      parts.push(g);
    }
    // 열매: 잎 밑에 매달린 송이(예전엔 각진 큰 덩어리 셋이 줄기 끝에 파묻혀 있었음). 한 알 20면 + 부드러운 법선, 아래로 갈수록 어둡게
    for (let k = 0; k < (far ? 0 : lite ? 3 : 5); k++) {
      const g = new THREE.IcosahedronGeometry(0.135, 0), a = 0.6 + (k < 3 ? k * 0.62 : 3.1 + k * 0.6), dn = 0.24 + (k % 2) * 0.13, rr = 0.33 - (k % 2) * 0.03;
      g.scale(1, 1.18, 1); g.translate(top.x + Math.cos(a) * rr, top.y - dn, Math.sin(a) * rr);
      const nc = new THREE.Color(k % 3 === 1 ? "#7a6238" : k % 3 ? "#8a8a45" : "#6f7d3a");
      parts.push(cg(g, (c, x, y) => c.copy(nc).multiplyScalar(0.62 + 0.38 * smooth(-0.14, 0.12, y - top.y + dn)), () => [0.25, 0.5]));
    }
    parts.forEach(p => { if (p.attributes.normal) p.deleteAttribute("normal"); });
    return merge(parts);
  }
  // 덤불(12/21 블라인드 '각진 덩어리 덤불이 진짜 무늬 옆에 섞임'): 속은 예전과 같은 자리·크기의 어두운 덩어리(가림은 그대로), 겉은 잎 무리 카드로 촘촘히 덮음(넓은잎 나무와 같은 무늬).
  //  빛 법선은 덤불 가운데에서 바깥쪽(한 덩어리로 부드럽게 물듦, 각이 안 보임). 카드는 한 장(재질 양면·법선 안 뒤집음). 삼각형: 가까이 793(폰 397), 멀리 180(8면 덩어리 9 + 큰 카드 54)
  //  12/23: 속은 자리·크기 그대로(가림 똑같음) + 어두운 잎 바닥 무늬, 겉 카드는 실제 잎 뭉치(덤불마다 손바닥 잎·길쭉한 잎·깃꼴 잎 중 하나가 바탕, 셰이더가 자리로 고름). 빛깔은 속·밑이 어둡고 겉·위가 밝음
  function bushGeo(seed, far) {   // far = 먼 칸용 가벼운 모양(같은 자리 덩어리 + 큰 잎 카드 몇 장)
    const R = ISLE_SIM.rng(seed), parts = [], V = THREE.Vector3, d = new V();
    const cols = ["#486a38", "#50743f", "#426236", "#5b7b42", "#648348"].map(h => new THREE.Color(h)), young = new THREE.Color("#829a56"), hull = [];
    for (let i = 0; i < 9; i++) {
      const r = 0.42 + R() * 0.3, g = far ? new THREE.OctahedronGeometry(r * 0.96, 0) : new THREE.IcosahedronGeometry(r * 1.1, 0);
      jitter(g, 0.1, seed * 10 + i);
      g.scale(1, 0.75, 1);
      const bx = (R() - 0.5) * 1.5, by = 0.3 + R() * 0.45, bz = (R() - 0.5) * 1.5; g.translate(bx, by, bz); hull.push([bx, by, bz, i, r]);
      parts.push(coreUV(cg(g, (c, x, y) => c.copy(cols[i % 5]).multiplyScalar(0.76 + 0.24 * smooth(0, 0.9, y))).toNonIndexed(), R));   // 밑은 어둡게(접지 그늘)
    }
    parts.forEach(p => p.deleteAttribute("normal"));
    // 다른 덩어리 속·땅속에 완전히 묻힌 속심 면은 뺌(겉모습·가림은 그대로) → 그만큼 겉 카드를 더 씀
    const inside = (x, y, z, skip, k) => hull.some(([hx, hy, hz, hi, hr]) => hi !== skip && Math.hypot(x - hx, (y - hy) / 0.75, z - hz) < hr * k);
    if (!far) parts.forEach((g, i) => { const p = g.attributes.position, keep = []; for (let j = 0; j < p.count; j += 3) { const mx = (p.getX(j) + p.getX(j + 1) + p.getX(j + 2)) / 3, my = (p.getY(j) + p.getY(j + 1) + p.getY(j + 2)) / 3, mz = (p.getZ(j) + p.getZ(j + 1) + p.getZ(j + 2)) / 3; let hid = inside(mx, my, mz, i, 0.78); for (let q = 0; q < 3 && hid; q++) hid = inside(p.getX(j + q), p.getY(j + q), p.getZ(j + q), i, 0.8); if (!hid) keep.push(j, j + 1, j + 2); }
      for (const n of ["position", "uv", "color"]) { const a = g.attributes[n], o = new Float32Array(keep.length * a.itemSize); keep.forEach((v, q) => { for (let c = 0; c < a.itemSize; c++) o[q * a.itemSize + c] = a.array[v * a.itemSize + c]; }); g.setAttribute(n, new THREE.BufferAttribute(o, a.itemSize)); } });
    parts.forEach((g, i) => { const n = g.attributes.position.count, h = hull[i], a = new Float32Array(n * 4); for (let q = 0; q < n; q++) a.set([h[0], h[1], h[2], 3], q * 4); g.setAttribute("aCtr", new THREE.BufferAttribute(a, 4)); });
    const core = join(parts), cp = core.attributes.position, cn = new Float32Array(cp.count * 3);
    for (let i = 0; i < cp.count; i++) { d.set(cp.getX(i), (cp.getY(i) - 0.15) * 1.3 + 0.25, cp.getZ(i)).normalize(); cn[i * 3] = d.x; cn[i * 3 + 1] = d.y; cn[i * 3 + 2] = d.z; }
    core.setAttribute("normal", new THREE.BufferAttribute(cn, 3));
    // 잎 무리 카드: 반은 덩어리 겉에 눕고(잎 면이 보임) 반은 밖으로 솟음(둥근 윤곽을 깸)
    const LC = cardSet(), t = new V(), c0 = new V(), fa = new V(), cc = new THREE.Color();
    const per = far ? (LOW ? 8 : 10) : LOW ? 20 : 44, big = far ? 1.7 : LOW ? 1.15 : 1, tw = R() * 6;
    // 높이와 방향은 서로 다른 비율(0.7549, 0.5698바퀴)로 돌림: 둘 다 황금비로 돌리면 카드가 한 줄 나선에만 놓여 속심이 드러남
    for (const [bx, by, bz, i, r] of hull) for (let j = 0, tries = 0; j < per && tries < per * 6; tries++) {   // 덩어리마다 고르게 돌며 덮되 다른 덩어리 속에 묻히는 자리는 건너뜀(다 겉에서 보이게)
      const f = (tries * 0.754878 + i * 0.37) % 1, yy = 1 - 1.55 * f, az = tries * 3.58041 + tw + R() * 0.5, rr = Math.sqrt(Math.max(0, 1 - yy * yy)); d.set(Math.cos(az) * rr, yy, Math.sin(az) * rr);
      if (!far && tries < per * 5 && inside(bx + d.x * r * 0.95, by + d.y * r * 0.71, bz + d.z * r * 0.95, i, 0.86)) continue;
      const out = j % 2 === 1, k = r * (out ? 0.95 + R() * 0.2 : 0.97 + R() * 0.12), hs = ((out ? 0.2 : 0.24) + R() * 0.14) * big;
      c0.set(bx + d.x * k, by + d.y * k * 0.75, bz + d.z * k); if (c0.y < hs * 0.3) c0.y = hs * 0.3;
      t.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize();
      if (out) fa.copy(t).addScaledVector(d, (R() - 0.5) * 0.7).normalize(); else fa.copy(d).addScaledVector(t, 0.25 + R() * 0.5).normalize();
      cc.copy(cols[(i + j) % 5]).multiplyScalar(0.84 + R() * 0.3); if (R() < 0.1) cc.lerp(young, 0.45);
      LC.add(c0, fa, t, hs, 1, j % 5 === 0 ? 1 : 0, (q, c) => { const o = Math.hypot(q.x - bx, (q.y - by) / 0.75, q.z - bz) / r; c.copy(cc).multiplyScalar((0.58 + 0.60 * smooth(0, 1.15, q.y)) * (0.70 + 0.38 * smooth(0.7, 1.25, o))); },
        (q, n) => n.set(q.x, (q.y - 0.15) * 1.3 + 0.35, q.z), out ? 0.35 : 0.2);
      j++;
    }
    // 카드 가운데 자리(w=2): 눈앞에 온 카드를 통째로 줄이는 데 씀(cardNear). 속심(w=3)은 제 덩어리 가운데로 오므라듦
    const LG = LC.geo(), gp = LG.attributes.position, ct = new Float32Array(gp.count * 4);
    for (let i = 0; i < gp.count; i += 6) { let x = 0, y = 0, z = 0; for (const k of [0, 1, 2, 5]) { x += gp.getX(i + k) / 4; y += gp.getY(i + k) / 4; z += gp.getZ(i + k) / 4; } for (let k = 0; k < 6; k++) ct.set([x, y, z, 2], (i + k) * 4); }
    LG.setAttribute("aCtr", new THREE.BufferAttribute(ct, 4));
    return join([core, LG]);
  }
  // 바위: 잡음으로 울퉁불퉁 + 깎인 면, 위쪽·북쪽에 이끼, 밑동은 어둡게
  function rockGeo(seed, far) {   // far = 먼 칸용(면 80개). 가까운 바위는 낮은 화질도 면 320개: 총알 계산(rockForm 표)이 이 모양이라 덜 잘게 그리면 허공에 자국이 뜸
    let g = new THREE.IcosahedronGeometry(1, far ? 1 : 3);
    g.deleteAttribute("normal"); g.deleteAttribute("uv");
    g = window.THREE_EXT.BufferGeometryUtils.mergeVertices(g, 1e-4);
    const nz = ISLE_SIM.makeNoise(seed * 7 + 1), p = g.attributes.position, v = new THREE.Vector3(), form = ISLE_SIM.rockForm(seed - 31).f;   // 모양은 총알 계산(island-sim.js rayRock)과 같은 함수
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.multiplyScalar(form(v.x, v.y, v.z)); if (v.y < -0.3) v.y = -0.3 + (v.y + 0.3) * 0.3;
      p.setXYZ(i, v.x, v.y + 0.35, v.z);
    }
    g.computeVertexNormals();
    const nrm = g.attributes.normal, c = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
    const base = new THREE.Color(), mossC = new THREE.Color("#6f8440"), mossD = new THREE.Color("#4f6a34"), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = nrm.getY(i);
      const n = nz.n2(x * 2.1 + 3, z * 2.1 + y), n2 = nz.n2(x * 4.5, z * 4.5 - y * 2);
      base.setRGB(0.60 + n * 0.07, 0.57 + n * 0.06, 0.51 + n * 0.05);
      const m = smooth(0.35, 0.8, ny + n2 * 0.25) * smooth(0.45, 0.9, y + n * 0.3);
      cc.copy(base).lerp(mossC.clone().lerp(mossD, Math.max(0, n2)), m * 0.85);
      cc.multiplyScalar(0.5 + 0.5 * smooth(-0.05, 0.5, y)).multiplyScalar(0.85 + 0.3 * smooth(-0.3, 0.6, ny));
      c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b;
      uv[i * 2] = x * 0.45 + z * 0.3; uv[i * 2 + 1] = y * 0.5 + z * 0.22 - x * 0.12;
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
  }
  function rockMaterial() {   // 무늬를 세 방향에서 입혀(월드 좌표) 큰 바위에서도 늘어나지 않게
    const gd = GND, gk = gd ? (gd.lite ? "_gdL1" : "_gdF1") : "";   // 12/22 가까이선 땅과 같은 실사 바위 무늬(색 비율 + 울퉁불퉁). 폰·약한 PC 는 가장 센 방향 한 번만 읽음
    return M("rockMat4" + gk, () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: rockTex(), color: "#f2f2f2" });
      patch(m, "rocktri2" + gk, sh => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTp; varying vec3 vTn;").replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
            mat4 tm = modelMatrix * instanceMatrix;
          #else
            mat4 tm = modelMatrix;
          #endif
          vTp = (tm * vec4(transformed, 1.0)).xyz; vTn = normalize(mat3(tm) * objectNormal);`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTp; varying vec3 vTn;\n" + NOISE_GLSL).replace("#include <map_fragment>", `
          vec3 bw = pow(abs(normalize(vTn)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
          vec3 tp = vTp * 0.33;
          vec3 rkF = (texture2D(map, tp.zy).rgb * bw.x + texture2D(map, tp.xz).rgb * bw.y + texture2D(map, tp.xy).rgb * bw.z) * 1.9;
          vec3 rkO = vec3(0.0); float rkN = 0.0;
          #ifdef GND_DET
          { float rD = length(vViewPosition), rK = 1.0 - smoothstep(${gd && gd.lite ? "10.0, 20.0" : "16.0, 30.0"}, rD);
            if (rK > 0.004) {
              vec3 rp = vTp * 0.42, rx = dFdx(rp), ry = dFdy(rp); vec3 rc;
            #ifdef GND_NRM
              rc = (textureGrad(uGdC3, rp.zy, rx.zy, ry.zy).rgb * bw.x + textureGrad(uGdC3, rp.xz, rx.xz, ry.xz).rgb * bw.y + textureGrad(uGdC3, rp.xy, rx.xy, ry.xy).rgb * bw.z) * 2.0;
              vec3 ka = textureGrad(uGdN3, rp.zy, rx.zy, ry.zy).rgb, kb = textureGrad(uGdN3, rp.xz, rx.xz, ry.xz).rgb, kc = textureGrad(uGdN3, rp.xy, rx.xy, ry.xy).rgb;
              vec2 na = ka.xy * 2.0 - 1.0, nb = kb.xy * 2.0 - 1.0, nc = kc.xy * 2.0 - 1.0;
              rkO = vec3(0.0, na.y, na.x) * bw.x + vec3(nb.x, 0.0, nb.y) * bw.y + vec3(nc.x, nc.y, 0.0) * bw.z;
              rkN = 1.0 - smoothstep(9.0, 22.0, rD);
              rc *= mix(1.0, 0.82 + 0.36 * (ka.z * bw.x + kb.z * bw.y + kc.z * bw.z), rkN * uGdS.z);
            #else
              if (bw.x > bw.y && bw.x > bw.z) rc = textureGrad(uGdC3, rp.zy, rx.zy, ry.zy).rgb; else if (bw.y > bw.z) rc = textureGrad(uGdC3, rp.xz, rx.xz, ry.xz).rgb; else rc = textureGrad(uGdC3, rp.xy, rx.xy, ry.xy).rgb;
              rc *= 2.0;
            #endif
              rkF = mix(rkF, vec3(0.60), rK * 0.6) * mix(vec3(1.0), rc, rK * uGdS.x);   // 가까이: 흐릿한 그린 얼룩을 줄이고 실사 무늬
            } }
          #endif
          diffuseColor.rgb *= rkF;
          {   // 12/15 결(지층 띠: 따뜻한·차가운 켜가 번갈아, 무늬로 일렁임) + 땅에 묻힌 밑동 그늘
            float sw = wNoise(vTp.xz * 0.35) * 2.2 + wNoise(vTp.xz * 1.3) * 0.5;
            float sb = sin(vTp.y * 3.4 + sw * 2.0), sb2 = sin(vTp.y * 9.0 + sw * 3.0);
            diffuseColor.rgb *= mix(vec3(0.86, 0.88, 0.93), vec3(1.07, 1.02, 0.95), smoothstep(-0.6, 0.6, sb)) * (0.95 + 0.05 * sb2) * (1.0 - 0.18 * smoothstep(0.8, 0.98, sb2) * (1.0 - bw.y));
            diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(-0.2, 0.8, vTp.y - wGround(vTp)));
          }`);
        Object.assign(sh.uniforms, WEATHER_U);
        if (gd) {
          sh.uniforms.uGdC3 = gd.c[3]; sh.uniforms.uGdS = gd.s; if (gd.n) sh.uniforms.uGdN3 = gd.n[3];
          sh.fragmentShader = "#define GND_DET\n" + (gd.lite ? "" : "#define GND_NRM\n") + sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uGdC3; uniform vec4 uGdS;\n#ifdef GND_NRM\nuniform sampler2D uGdN3;\n#endif")
            .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n#ifdef GND_NRM\nnormal = normalize(normal + mat3(viewMatrix) * rkO * (uGdS.y * rkN));\n#endif");
        }
      });
      return lit(m, 0.08, 0.3); });
  }
  // 풀 재질: 양면으로 그리되 뒷면에서도 법선을 뒤집지 않음(법선이 늘 위라 앞·뒤 밝기가 같음) → 예전 '앞·뒤 두 장'과 똑같이 보이고 삼각형은 절반(12/13 폰 렉)
  function grassSide(mat) {
    mat.side = THREE.DoubleSide;
    return patch(mat, "grass2s", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.split("normal *= faceDirection;").join("")); });
  }
  function grassGeo(nBlade = 7, hMul = 1, wMul = 1) {
    // 잎 하나는 한 장(재질이 양면). 12/23 블라인드 '굵고 납작한 형광 쐐기': 폭을 줄이고 끝으로 가늘게 휘며, 밑은 땅 빛으로 어둡고 끝만 옅게. 잎마다 키·눕는 정도·빛깔이 다르고 포기마다 한 잎은 마른 빛. 삼각형 수는 그대로
    const pos = [], cols = [], nor = [], R = ISLE_SIM.rng(37 + nBlade), pal = [["#42552a", "#6c863f", "#9dac64"], ["#3f542a", "#64803e", "#8fa35c"], ["#48582c", "#768b46", "#a6b06e"]].map(a => a.map(h => new THREE.Color(h))), dry = ["#4a4e2c", "#85884e", "#aeaa70"].map(h => new THREE.Color(h));
    for (let i = 0; i < nBlade; i++) {
      const a = i * (nBlade < 6 ? 1.55 : 0.9) + (i % 2) * 0.4 + (R() - 0.5) * 0.4, r = 0.05 + (i % 3) * 0.055, h = (0.22 + (i % 3) * 0.1) * hMul * (0.98 + R() * 0.3), tw = a + (R() - 0.5) * 1.2, w = 0.022 * wMul * (0.85 + R() * 0.3), ln = 0.8 + R() * 1.4;   // ln = 바깥으로 눕는 정도
      const bx = Math.cos(a) * r, bz = Math.sin(a) * r, sx = -Math.sin(tw) * w, sz = Math.cos(tw) * w, ox = Math.cos(a) * 0.055 * ln, oz = Math.sin(a) * 0.055 * ln;
      const mx = bx + ox * 0.42, mz = bz + oz * 0.42, tx = bx + ox * 1.7, tz = bz + oz * 1.7, C3 = i === 4 ? dry : pal[i % 3];
      const A = [bx - sx, 0, bz - sz], B = [bx + sx, 0, bz + sz], C = [mx - sx * 0.72, h * 0.6, mz - sz * 0.72], D = [mx + sx * 0.72, h * 0.6, mz + sz * 0.72], T = [tx, h * (1.06 - 0.05 * ln), tz];
      for (const tri of [[A, B, D], [A, D, C], [C, D, T]]) for (const q of tri) { pos.push(...q); const c = q === T ? C3[2] : (q === C || q === D) ? C3[1] : C3[0]; cols.push(c.r, c.g, c.b); const l = Math.hypot(ox * 0.6, 1, oz * 0.6); nor.push(ox * 0.6 / l, 1 / l, oz * 0.6 / l); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    return g;
  }
  // 작은 꽃: 줄기 + 꽃잎 다섯 장(흰색 → 개체 색으로 물듦) + 노란 꽃술
  function flowerGeo() {
    const pos = [], cols = [], put = (a, b, c, col) => { pos.push(...a, ...b, ...c); const k = new THREE.Color(col); for (let i = 0; i < 3; i++) cols.push(k.r, k.g, k.b); };   // 한 장(재질 양면)
    put([-0.012, 0, 0], [0.012, 0, 0], [0, 0.26, 0], "#6f9a50");
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = a + 0.75; put([0, 0.26, 0], [Math.cos(a) * 0.075, 0.275, Math.sin(a) * 0.075], [Math.cos(b) * 0.075, 0.275, Math.sin(b) * 0.075], "#ffffff"); }
    put([-0.02, 0.285, -0.02], [0.02, 0.285, -0.02], [0, 0.285, 0.025], "#ffd24a");
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    const n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
    return g;
  }
  function pebbleGeo() {   // 폰: 조약돌 하나 면 8개(500개라 삼각형 2만 → 8천)
    const parts = [], R = ISLE_SIM.rng(55);
    for (let i = 0; i < (LOW ? 2 : 4); i++) { const rr = 0.05 + R() * 0.06, g = LOW ? new THREE.OctahedronGeometry(rr, 0) : new THREE.IcosahedronGeometry(rr, 0); g.scale(1, 0.55, 1.2); g.translate((R() - 0.5) * 0.5, 0.02, (R() - 0.5) * 0.5); const k = 0.3 + R() * 0.35; parts.push(colorGeo(g, new THREE.Color(k, k * 0.96, k * 0.9))); }
    const m = join(parts); m.computeVertexNormals(); return m;
  }
  // 발밑 30m 안쪽을 따라다니는 빽빽한 풀·꽃·조약돌: 개체 자리를 카메라 둘레로 되감아 쓰고, 높이는 지도에서 읽음
  function lowSun(mat) {
    return patch(mat, "lowsun", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse *= mix(0.34, 1.0, smoothstep(0.12, 0.42, dot(directionalLights[0].direction, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));\n reflectedLight.directSpecular *= 0.16;\n#endif"); });   // 12/23 노을: 풀은 그림자를 받지 않아 온통 주황으로 타오르던 것 → 해가 낮으면 곧은 빛을 줄임. 또 해를 마주 보면 거친 면도 스치는 반사가 1 가까이 올라가 잎이 해 색 한 가지로 칠해지므로 반사 몫을 줄임
  }
  function nearPatch(world, field, geo, n, S, o) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    if (o.twoSide) lowSun(grassSide(mat));
    patch(mat, "near" + o.ch + o.sway + S + (o.cut || 0), sh => {
      Object.assign(sh.uniforms, { uTime: SWAY_TIME, uF: { value: field }, uS: { value: S }, uMap: { value: world.MAP }, uN: { value: world.N }, uClr: CLEAR, uClrR: CLEAR_R });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
        uniform float uTime, uS, uMap, uN; uniform sampler2D uF;
        ${CLEAR_GLSL}
        vec3 fAt(vec2 w){ vec2 f = clamp((w + uMap * 0.5) / uMap * (uN - 1.0), 0.0, uN - 1.001); vec2 i = floor(f), u = f - i;
          vec3 a = texture2D(uF, (i + vec2(0.5, 0.5)) / uN).rgb, b = texture2D(uF, (i + vec2(1.5, 0.5)) / uN).rgb, c = texture2D(uF, (i + vec2(0.5, 1.5)) / uN).rgb, d = texture2D(uF, (i + vec2(1.5, 1.5)) / uN).rgb;
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }`)
        .replace("#include <begin_vertex>", `
          vec2 ip = instanceMatrix[3].xz;
          vec2 wp = cameraPosition.xz + mod(ip - cameraPosition.xz + uS * 0.5, uS) - uS * 0.5;
          vec3 fm = fAt(wp);
          float hs = fract(sin(dot(ip, vec2(12.9898, 78.233))) * 43758.5453);
          float dC = length(wp - cameraPosition.xz) / (uS * 0.5);
          float sc = (${o.s0.toFixed(2)} + hs * ${o.s1.toFixed(2)}) * smoothstep(0.4, 0.8, fm.${o.ch}) * (1.0 - smoothstep(0.72, 0.98, dC))${o.cut ? ` * smoothstep(${o.cut.toFixed(1)}, ${(o.cut + 1.5).toFixed(1)}, dC * uS * 0.5)` : ""};
          sc *= smoothstep(0.35, 1.0, length(vec3(wp.x, fm.r + 0.15, wp.y) - cameraPosition));   // 12/23 엎드리거나 쓰러졌을 때 눈앞 풀잎이 화면을 가로지르는 거대한 쐐기로 보이던 것(서 있을 땐 그대로)
          float ang = hs * 6.2831, ca = cos(ang), sa = sin(ang);
          vec3 transformed = vec3(position.x * ca + position.z * sa, position.y, -position.x * sa + position.z * ca) * sc;
          vColor.rgb *= mix(vec3(1.0), vec3(1.14, 1.02, 0.76), smoothstep(0.55, 0.9, sin(wp.x * 0.11) * sin(wp.y * 0.13 + 1.0) * 0.5 + 0.5) * 0.8);   // 누런 풀밭 얼룩(땅 색과 같은 자리)
          float ph = wp.x * 0.13 + wp.y * 0.17, hy = max(0.0, transformed.y);
          float sw = sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7) * 0.3;
          transformed.x += sw * ${o.sway.toFixed(3)} * hy * hy; transformed.z += cos(uTime * 1.1 + ph) * ${(o.sway * 0.6).toFixed(3)} * hy * hy;
          transformed *= clrK(wp, 0.0);
          transformed.xz += wp - ip; transformed.y += fm.r - 0.03;`);
    });
    const R = ISLE_SIM.rng(world.seed + 400 + n), m = new THREE.InstancedMesh(geo, mat, n), mx = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      mx.makeTranslation(R() * S, 0, R() * S); m.setMatrixAt(i, mx);
      if (o.colors) { col.set(o.colors[Math.floor(R() * o.colors.length)]); m.setColorAt(i, col); }
      else if (o.vary) { const k = 0.85 + R() * 0.35; col.setRGB(k * (0.92 + R() * 0.2), k, k * (0.78 + R() * 0.24)); m.setColorAt(i, col); }
    }
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    return m;
  }

  function instanced(geo, mat, list, setup, shadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    const o = new THREE.Object3D();
    list.forEach((it, i) => { setup(o, it); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.count = list.length;
    m.castShadow = shadow; m.receiveShadow = true;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    return m;
  }
  // 먼 모양이 있는 개체(야자·나무·덤불·바위): 그루마다 거리로 고름(12/13 폰 렉). 예전엔 72m 칸 통째로 고르고 그림자도 칸 통째(가까운 칸이면 멀리 있는 그루까지 고급 모양·그림자).
  // 매 장면(사진기가 움직였을 때만) 화면 안 칸의 그루를 가까운 것/먼 것 두 묶음에 옮겨 적음 → 그리기 호출은 종류마다 2번(+그림자 1번).
  // 그림자는 가까운(그림자 거리 안) 그루만, 가벼운 모양으로 따로 그림(화면엔 안 그림, 그림자 맵에만).
  const LODS = [];
  function lodSet(root, geo, mat, list, setup, o) {
    const n = list.length, MX = new Float32Array(n * 16), XZ = new Float32Array(n * 2), CO = o.color ? new Float32Array(n * 3) : null, obj = new THREE.Object3D(), col = new THREE.Color();
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    let maxS = 1;
    list.forEach((it, i) => { setup(obj, it); obj.updateMatrix(); obj.matrix.toArray(MX, i * 16); XZ[i * 2] = obj.position.x; XZ[i * 2 + 1] = obj.position.z; maxS = Math.max(maxS, obj.scale.x, obj.scale.y, obj.scale.z); if (CO) { o.color(it, col); col.toArray(CO, i * 3); } });
    const CS = 40, cmap = new Map(), cells = [];   // 거르기용 칸(작을수록 화면 밖을 잘 버림)
    for (let i = 0; i < n; i++) { const k = Math.floor(XZ[i * 2] / CS) + "," + Math.floor(XZ[i * 2 + 1] / CS); let c = cmap.get(k); if (!c) { cmap.set(k, c = { idx: [], x: 0, z: 0, r: 0 }); cells.push(c); } c.idx.push(i); }
    const rad = geo.boundingSphere.radius * maxS + Math.abs(geo.boundingSphere.center.y) * maxS;
    for (const c of cells) { for (const i of c.idx) { c.x += XZ[i * 2]; c.z += XZ[i * 2 + 1]; } c.x /= c.idx.length; c.z /= c.idx.length; for (const i of c.idx) c.r = Math.max(c.r, Math.hypot(XZ[i * 2] - c.x, XZ[i * 2 + 1] - c.z)); c.r += rad; c.y = 0; }
    const mk = (g, castS) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, n)); m.count = 0; m.frustumCulled = false; m.castShadow = castS; m.receiveShadow = !castS && o.recv !== false; m.userData.cat = o.cat; if (CO) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3); root.add(m); return m; };
    const near = mk(geo, false), far = o.farGeo ? mk(o.farGeo, false) : null;
    far && (far.userData.cat = o.cat + "-far");
    let shadow = null;
    if (o.shadow) {   // 그림자 전용: 화면 그리기에선 개수 0(호출 없음), 그림자 맵에만
      shadow = mk(o.shadowGeo || o.farGeo || geo, true); shadow.receiveShadow = false; shadow.userData.cat = o.cat + "-sh";
      let keep = 0; shadow.onBeforeRender = () => { keep = shadow.count; shadow.count = 0; }; shadow.onAfterRender = () => { shadow.count = keep; };
    }
    const S = { near, far, shadow, cells, MX, XZ, CO, n, lod: o.lod || 0, max: o.max || 0, sd: o.sd || 0, dirty: true, shX: 1e9, shZ: 1e9 };
    LODS.push(S);
    // 물건 받침과 겹친 그루 숨김용(예전 InstancedMesh 와 같은 꼴)
    const hider = { setMatrixAt(i, m) { m.toArray(MX, i * 16); S.dirty = true; S.shX = 1e9; }, instanceMatrix: {} };
    const where = new Map(); list.forEach((it, i) => where.set(it, [hider, i, null]));
    return where;
  }
  const _lf = { fr: null, m: null, sp: null, v: null, last: null };
  function lodUpdate(cam) {
    if (!_lf.fr) { _lf.fr = new THREE.Frustum(); _lf.m = new THREE.Matrix4(); _lf.sp = new THREE.Sphere(); _lf.v = new THREE.Vector3(); _lf.last = new Float32Array(7).fill(1e9); }
    cam.updateMatrixWorld();
    const e = cam.matrixWorld.elements, L = _lf.last, cx = e[12], cy = e[13], cz = e[14];
    // 사진기가 거의 그대로면(1m·약 3도 안) 다시 고르지 않음(칸 거르기에 넉넉한 여유가 있어 그 사이 돌아봐도 빈 곳이 안 생김) → 묶음 다시 올리기를 줄임
    const moved = Math.abs(cx - L[0]) + Math.abs(cy - L[1]) + Math.abs(cz - L[2]) > 1 || Math.abs(e[8] - L[3]) + Math.abs(e[9] - L[4]) + Math.abs(e[10] - L[5]) > 0.06 || L[6] !== DQ.k * 1000 + DQ.max;
    let any = moved; for (const S of LODS) if (S.dirty) any = true;
    if (!any) return;
    L[0] = cx; L[1] = cy; L[2] = cz; L[3] = e[8]; L[4] = e[9]; L[5] = e[10]; L[6] = DQ.k * 1000 + DQ.max;
    _lf.fr.setFromProjectionMatrix(_lf.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const cp = (a, i, b, j, n) => { for (let q = 0; q < n; q++) a[i + q] = b[j + q]; };   // 12/25: 그루마다 subarray 조각을 새로 만들던 것(돌아볼 때마다 수천 개 → 쓰레기 치우느라 멈칫)
    for (const S of LODS) {
      S.dirty = false;
      const lod2 = (S.lod * DQ.k) ** 2, maxD = Math.min(S.max > 0 ? S.max * DQ.k : 1e9, DQ.max > 0 ? DQ.max : 1e9), max2 = maxD * maxD;
      const nm = S.near.instanceMatrix.array, fm = S.far ? S.far.instanceMatrix.array : null, nc = S.CO ? S.near.instanceColor.array : null, fc = S.CO && S.far ? S.far.instanceColor.array : null;
      const MX = S.MX, CO = S.CO; let kn = 0, kf = 0;
      for (const c of S.cells) {
        const dc = Math.hypot(c.x - cx, c.z - cz);
        if (dc - c.r > maxD) continue;
        if (!_lf.fr.intersectsSphere(_lf.sp.set(_lf.v.set(c.x, cy, c.z), c.r + 60))) continue;   // 칸 높이는 모름 → 넉넉히(+60m)
        const all = dc + c.r < Math.sqrt(lod2) || !fm;
        for (const i of c.idx) {
          const dx = S.XZ[i * 2] - cx, dz = S.XZ[i * 2 + 1] - cz, d2 = dx * dx + dz * dz;
          if (d2 > max2) continue;
          if (all || d2 < lod2) { cp(nm, kn * 16, MX, i * 16, 16); if (nc) cp(nc, kn * 3, CO, i * 3, 3); kn++; }
          else { cp(fm, kf * 16, MX, i * 16, 16); if (fc) cp(fc, kf * 3, CO, i * 3, 3); kf++; }
        }
      }
      const up = (m, k) => { m.count = k; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, k * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, k * 3); m.instanceColor.needsUpdate = true; } };
      up(S.near, kn); if (S.far) up(S.far, kf);
      // 그림자: 사진기 둘레(그림자 거리 안) 그루 전부(뒤쪽 그루 그림자도 앞에 드리우므로 화면 안 거르기 없음), 2m 넘게 움직였을 때만
      if (S.shadow && (Math.hypot(cx - S.shX, cz - S.shZ) > 2 || S.shK !== DQ.k)) {
        S.shX = cx; S.shZ = cz; S.shK = DQ.k;
        const sd = S.sd * DQ.k, sd2 = sd * sd, sm = S.shadow.instanceMatrix.array; let ks = 0;
        for (const c of S.cells) { if (Math.hypot(c.x - cx, c.z - cz) - c.r > sd) continue; for (const i of c.idx) { const dx = S.XZ[i * 2] - cx, dz = S.XZ[i * 2 + 1] - cz; if (dx * dx + dz * dz < sd2) { cp(sm, ks * 16, MX, i * 16, 16); ks++; } } }
        up(S.shadow, ks);
      }
    }
  }
  // 넓게 흩어진 개체를 칸으로 나눠 그림: 화면 밖 칸은 안 그려지고, 먼 칸은 숨기거나(hide) 가벼운 모양(farGeo)으로, 그림자는 가까운 칸만
  const CELLS = [];
  function chunked(root, geo, mat, list, setup, o = {}) {
    if (o.farGeo) return lodSet(root, geo, mat, list, setup, o);
    const CS = o.cell || 64, map = new Map(), where = new Map(), col = new THREE.Color();
    for (const it of list) { const k = Math.floor(it.x / CS) + "," + Math.floor(it.z / CS); let a = map.get(k); if (!a) map.set(k, a = []); a.push(it); }
    for (const sub of map.values()) {
      const m = instanced(geo, mat, sub, setup, !!o.shadow); let far = null;
      if (o.farGeo) { far = instanced(o.farGeo, mat, sub, setup, false); far.visible = false; root.add(far); }
      if (o.recv === false) m.receiveShadow = false;
      sub.forEach((it, i) => { where.set(it, [m, i, far]); if (o.color) { o.color(it, col); m.setColorAt(i, col); if (far) far.setColorAt(i, col); } });
      m.userData.cat = o.cat || "cell"; if (far) far.userData.cat = (o.cat || "cell") + "-far";
      const bs = m.boundingSphere; CELLS.push({ m, far, x: bs.center.x, z: bs.center.z, r: bs.radius, hide: o.hide || 0, lod: o.lod || 0, shadow: !!o.shadow, sd: o.sd || 0, max: o.max || 0 });
      root.add(m);
    }
    return where;
  }
  // 화질 단계별 거리 배율(12/13 BK '렉이 심하다'): DQ.k = 숨김·먼 모양·그림자 거리 배율, DQ.max = 이보다 먼 칸은 아예 안 그림(0 = 끝없음)
  const DQ = { k: 1, max: 0 };
  function cellsUpdate(cx, cz) {
    for (const c of CELLS) { const d = Math.hypot(c.x - cx, c.z - cz) - c.r;
      const out = (DQ.max > 0 && d > DQ.max) || (c.max > 0 && d > c.max * DQ.k);   // 덤불·나무는 아주 멀면 안 그림(안개 속)
      if (c.far) { const near = d < c.lod * DQ.k; c.m.visible = near && !out; c.far.visible = !near && !out; } else if (c.hide) c.m.visible = d < c.hide * DQ.k; else c.m.visible = !out;
      if (c.shadow) c.m.castShadow = d < c.sd * DQ.k; }
  }

  // ───────── 건물들 ─────────
  function stdMat(col, rough = 0.85, extra = {}) { return new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: 0, ...extra }); }
  const MATS = {};
  function M(key, f) { if (!MATS[key]) { const v = f(); if (v && typeof v === "object") { v.userData = Object.assign(v.userData || {}, { _shared: 1 }); } MATS[key] = v; } return MATS[key]; }
  function shadowAll(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; }
  function plankTex() {   // 마루·잔교 널: 실사 낡은 널빤지(밝게 올림). 받기 전·가장 낮은 화질은 그린 널
    return M("plankTex", () => { const R = ISLE_SIM.rng(104); const t = canvasTex(LOW ? 256 : 512, (g, s) => {
      const u = s / 128;
      g.fillStyle = "#8a6a48"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 9; i++) {
        const x = i * s / 9, v = 112 + Math.floor(R() * 36);
        g.fillStyle = `rgb(${v},${Math.floor(v * 0.78)},${Math.floor(v * 0.55)})`; g.fillRect(x + u, 0, s / 9 - u, s);
        g.fillStyle = "rgba(40,25,10,0.5)"; g.fillRect(x, 0, u, s);
        for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(60,40,20,0.25)"; g.fillRect(x + 2 * u + R() * (s / 9 - 4 * u), R() * s, u, (10 + R() * 30) * u); }
      }
    });
    photos(["planks"], t.image.width, ([A]) => repaint(t, (d, s) => { for (let i = 0; i < s * s * 4; i += 4) { d[i] = Math.min(255, A.d[i] * 1.62 + 4); d[i + 1] = Math.min(255, A.d[i + 1] * 1.5 + 2); d[i + 2] = Math.min(255, A.d[i + 2] * 1.22); } }));
    t.repeat.set(2, 2); return t; });
  }
  // 12/22 집 나무 부품(문짝·덧문·창틀·기둥·처마 판·집 옆 통): 단색 상자 → 실사 나뭇결 한 장(tex/town/planks·paintwood 밝기, 새 파일 0)을 같이 씀.
  //  무늬 한 장을 세 칸으로: u 0~0.5 = 세로 널 넷(문짝 앞뒤) · 0.5~0.75 = 덧문 살(위아래 띠·옆 틀 포함) · 0.75~1 = 긴 나뭇결(위아래로 이어 붙음).
  //  칠 색은 꼭짓점 색. 무늬에서 칠이 벗겨진 자리(붉은 기가 도는 나무색)는 칠 색을 안 입힘(trimM 셰이더) → 어떤 색 문이든 벗겨진 곳은 바랜 나무.
  function trimTex() {
    return M("trimTex", () => { const R = ISLE_SIM.rng(131), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
      const louv = (lx, v) => {   // 덧문 살 밝기: 옆 틀·위아래 띠는 평평, 살은 위(윗살 그늘)가 어둡고 아래 끝이 밝음
        if (lx < 0.13 || lx > 0.87 || v < 0.065 || v > 0.935) return (lx > 0.11 && lx < 0.89 && v > 0.05 && v < 0.95) ? 0.62 : (lx < 0.12 && (Math.abs(v - 0.2) < 0.028 || Math.abs(v - 0.8) < 0.028)) ? 0.2 : 0.98;   // 왼쪽 틀에 무쇠 돌쩌귀 둘
        const f = ((v - 0.065) / 0.87 * 13) % 1; return f < 0.14 ? 0.42 : 0.6 + 0.5 * (f - 0.14) / 0.86;
      };
      const t = canvasTex(LOW ? 256 : 512, (g, s) => {   // 사진을 받기 전·가장 낮은 화질: 그린 널 이음·살·결
        const im = g.createImageData(s, s), d = im.data;
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4; let k;
          if (x < s / 2) { const b = (x / (s / 8)) % 1; k = (b < 0.04 ? 0.5 : 0.86 + 0.08 * Math.sin(Math.floor(x / (s / 8)) * 2.7)) + (R() - 0.5) * 0.06; }
          else if (x < s * 0.75) k = louv((x - s / 2) / (s / 4), y / s) * 0.9;
          else k = 0.84 + 0.1 * Math.sin(x * 0.9 + Math.sin(y * 0.02) * 3) + (R() - 0.5) * 0.05;
          d[i] = d[i + 1] = d[i + 2] = clamp(k, 0, 1) * 235; d[i + 3] = 255; }
        g.putImageData(im, 0, 0);
      });
      photos(["planks", "paintwood"], t.image.width, ([A, B]) => repaint(t, (d, s) => {
        let bm = 0; for (let i = 0; i < s * s * 4; i += 4) bm += B.d[i] - B.d[i + 2]; const base = bm / (s * s * 255), bw = s / 9;
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
          const i = (y * s + x) * 4, v = y / s; let xs, k, mk = 1, wear = 0;
          if (x < s / 2) { xs = Math.floor(x * 8 / 9); const b = (x / (s / 8)) % 1; k = clamp(Math.pow(lumAt(A, (y * s + xs) * 4), 0.62), 0.5, 1.3) * 0.9 * (b < 0.035 || b > 0.975 ? 0.55 : 1);
            wear = clamp((v - 0.84) / 0.16, 0, 1) * 0.3 + clamp(1 - Math.min(b, 1 - b) / 0.08, 0, 1) * 0.12; }   // 문 아래(발길)·널 이음 가장자리는 더 벗겨짐
          else if (x < s * 0.75) { const lx = (x - s / 2) / (s / 4); xs = Math.floor(bw * 4.15 + lx * bw * 0.7); k = clamp(Math.pow(lumAt(A, (y * s + xs) * 4), 0.4), 0.7, 1.2) * louv(lx, v) * 0.93; mk = 0.7; }
          else { const lx = (x - s * 0.75) / (s / 4); xs = Math.floor(bw * 6.14 + lx * bw * 0.74); k = clamp(Math.pow(lumAt(A, (y * s + xs) * 4), 0.6), 0.55, 1.25) * 0.92; mk = 0; }   // 결 칸은 벗겨짐 없음(가는 기둥에 늘어난 흰 점으로 보였음)
          const j = (y * s + xs) * 4, jb = (((y + (x >> 1)) % s) * s + (x * 2 + 37) % s) * 4, jb2 = (((y * 2 + 91) % s) * s + (x + 150) % s) * 4;
          const pe = Math.max((B.d[jb] - B.d[jb + 2]) / 255, ((B.d[jb2] - B.d[jb2 + 2]) / 255) * 0.85) - base;
          const m = clamp((pe - 0.07 + wear) / 0.09, 0, 1) * 0.9 * mk, w = (A.d[j] + A.d[j + 1] + A.d[j + 2]) / 3 * 0.4, g0 = Math.min(255, k * 228);
          d[i] = g0 * (1 - m) + Math.min(255, A.d[j] + w + 70) * m; d[i + 1] = g0 * (1 - m) + Math.min(255, A.d[j + 1] + w + 62) * m; d[i + 2] = g0 * (1 - m) + Math.min(255, A.d[j + 2] + w + 46) * m;
        }
      }));
      return t; });
  }
  function trimM() {
    return M("trimM", () => patch(lit(stdMat(0xffffff, 0.8, { map: trimTex(), vertexColors: true }), 0.07, 0.18), "trimwear", sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", `#if defined( USE_COLOR )
        { float wm = smoothstep(0.012, 0.045, diffuseColor.r - diffuseColor.b);   // 벗겨진 자리 = 나무색 그대로(밝기만 따라감)
          float ao = clamp(0.5 + max(vColor.r, max(vColor.g, vColor.b)) * 0.6, 0.5, 1.0);
          diffuseColor.rgb *= mix(vColor.rgb, vec3(ao), wm); }
        #endif`);
    }));
  }
  // 나무 부품 상자: 면마다 결이 긴 쪽으로 흐르게 무늬 좌표를 미터로 매김(결 칸). kind 'door'·'louv' 는 앞뒤 면만 그 칸 전체.
  //  col = 색 또는 (c, x, y, z) 함수(상자 가운데 기준 좌표). 꼭짓점 색 + 무늬 좌표가 든 모양을 돌려줌
  let _tbN = 0;
  function trimBox(w, h, d, col, kind, flip) {
    const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) {
      const [a, b] = dims[f], sp = (kind === "door" || kind === "louv") && f >= 4, o1 = ((++_tbN * 0.6180339) % 1), o2 = ((_tbN * 0.754877) % 1);
      for (let i = f * 4; i < f * 4 + 4; i++) { const u = U.getX(i), v = U.getY(i);
        if (sp) U.setXY(i, kind === "door" ? 0.004 + 0.492 * u : flip ? 0.744 - 0.238 * u : 0.506 + 0.238 * u, v);
        else { const along = b >= a ? v * b : u * a, ac = b >= a ? u : v, wd = Math.min(1, Math.min(a, b) / 0.24) * 0.17; U.setXY(i, 0.815 + o1 * (0.17 - wd) + ac * wd, along / 1.5 + o2); } }
    }
    return cg(g, col);
  }
  // 드럼통(집 옆·섬 곳곳): 띠 두 줄이 불룩하고 뚜껑이 테 안으로 들어간 모양. 밑면은 땅에 닿아 안 보이므로 뺌. rows = 옆면 단 수(폰은 1: 띠는 무늬·색으로)
  //  uvSide(i01, y01) · uvLid(cos, sin) 으로 무늬 좌표를 정함
  function drumGeo(r, h, seg, ribs, uvSide, uvLid, recess = true) {
    const ys = ribs > 1 ? [0, 0.012, 0.3, 0.335, 0.37, 0.63, 0.665, 0.7, 0.988, 1] : ribs ? [0, 0.3, 0.335, 0.37, 0.63, 0.665, 0.7, 1] : [0, 1], rr = ribs > 1 ? [0.985, 1, 1, 1.045, 1, 1, 1.045, 1, 1, 0.985] : ribs ? [1, 1, 1.045, 1, 1, 1.045, 1, 1] : [1, 1];
    const pos = [], uv = [], idx = [], n = ys.length;
    for (let j = 0; j < n; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pos.push(Math.cos(a) * r * rr[j], ys[j] * h, Math.sin(a) * r * rr[j]); uv.push(...uvSide(i / seg, ys[j])); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    // 테 안쪽 턱 + 들어간 뚜껑(recess 끔 = 평평한 뚜껑)
    const b0 = pos.length / 3, rt = r * rr[n - 1], rl = r * 0.94, yl = h - 0.03, rings = recess ? [[rt, h, 0.99], [rl, h - 0.004, 0.94], [rl, yl, 0.92]] : [[rt, h, 0.99]];
    for (const [rad, yy, k] of rings) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pos.push(Math.cos(a) * rad, yy, Math.sin(a) * rad); uv.push(...uvLid(Math.cos(a) * k, Math.sin(a) * k)); }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = b0 + j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const c0 = pos.length / 3, lr = b0 + (rings.length - 1) * (seg + 1); pos.push(0, recess ? yl : h, 0); uv.push(...uvLid(0, 0));
    for (let i = 0; i < seg; i++) idx.push(c0, lr + i + 1, lr + i);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    const N = g.attributes.normal; for (let j = 0; j < n + rings.length; j++) { const a = j * (seg + 1), b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }   // 이음매 법선 맞춤
    return g;
  }
  // 소품 상자: 결 무늬(grainTex, 결이 세로)가 면마다 긴 쪽으로 흐르게, 크기는 미터로(무늬 한 장 = 0.8m). 예전엔 면마다 무늬 한 장을 통째로 늘려 붙였음
  let _gbN = 0;
  function grainBox(w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) { const [a, b] = dims[f], o1 = (++_gbN * 0.6180339) % 1, o2 = (_gbN * 0.754877) % 1;
      for (let i = f * 4; i < f * 4 + 4; i++) { const u = U.getX(i), v = U.getY(i); if (b >= a) U.setXY(i, u * a / 0.8 + o1, v * b / 0.8 + o2); else U.setXY(i, v * b / 0.8 + o1, u * a / 0.8 + o2); } }
    return g;
  }
  // 울타리 살: 끝이 뾰족한 널(오각형을 두께만큼 밀어냄, 삼각형 16). 무늬 좌표는 미터
  function picketGeo(w, h, t, tip) {
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, h / 2 - tip); sh.lineTo(0, h / 2); sh.lineTo(-w / 2, h / 2 - tip); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, steps: 1 }); g.translate(0, 0, -t / 2);
    const U = g.attributes.uv, o = (++_gbN * 0.6180339) % 1; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) / 0.8 + o, U.getY(i) / 0.8 + o * 0.7);
    return g;
  }
  // 한 면짜리 모양의 뒷면(삼각형 방향·법선 뒤집음): 양면 재질 없이 앞뒤를 다 그릴 때
  function backFace(g) {
    const b = g.clone(), n = b.attributes.position.count;
    for (const k of Object.keys(b.attributes)) { const A = b.attributes[k], sz = A.itemSize, arr = A.array; for (let i = 0; i < n; i += 3) for (let c = 0; c < sz; c++) { const t = arr[(i + 1) * sz + c]; arr[(i + 1) * sz + c] = arr[(i + 2) * sz + c]; arr[(i + 2) * sz + c] = t; } if (k === "normal") for (let i = 0; i < arr.length; i++) arr[i] = -arr[i]; }
    return b;
  }
  // 벽 재질(12/22 다시): 칠한 널빤지 벽(실사 나뭇결·널 이음, 칠이 벗겨져 낡은 나무가 드러난 자리) 또는 회벽(실사 미장 결 + 가는 금).
  //  무늬 한 장이 벽 WALL_TILE(m) 을 덮게 벽 무늬 좌표를 미터로 매김(wallUV·roomWallGeo) → 가까이서도 결이 또렷. 둥근 얼룩·타원은 없음.
  //  땅에 닿는 곳의 흙때·빗물 줄은 건물 낡음 셰이더(weather)가 월드 좌표로 그림(무늬에 굽지 않음: 이어 붙는 무늬라서)
  const WALL_TILE = 2.2;
  function wallTex(col, kind) {
    return M("wall" + col + kind, () => {
      const c = new THREE.Color(col), plank = kind === "plank", cr = c.r * 255, cg2 = c.g * 255, cb = c.b * 255;
      const R = ISLE_SIM.rng(11 + kind.length * 3 + Math.round(cr) + Math.round(cg2) * 3);
      const rgb = (k, a = 1) => `rgba(${Math.round(Math.min(255, cr * k))},${Math.round(Math.min(255, cg2 * k))},${Math.round(Math.min(255, cb * k))},${a})`;
      const t = canvasTex(LOW ? 256 : 512, (g, s) => {   // 사진을 받기 전·가장 낮은 화질: 그린 널 줄눈 / 잔 알갱이
        const u = s / 256;
        g.fillStyle = rgb(0.93); g.fillRect(0, 0, s, s);
        if (plank) { const n = 9, hgt = s / n;
          for (let i = 0; i < n; i++) {
            g.fillStyle = rgb(0.86 + R() * 0.14); g.fillRect(0, i * hgt, s, hgt);
            for (let k = 0; k < 24; k++) { g.fillStyle = rgb(R() < 0.5 ? 0.74 : 1.08, 0.3); g.fillRect(R() * s, i * hgt + R() * hgt, (20 + R() * 90) * u, u); }
            g.fillStyle = "rgba(34,24,16,0.6)"; g.fillRect(0, i * hgt, s, 1.5 * u); g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(0, i * hgt + 1.5 * u, s, u);
          }
        } else for (let i = 0; i < 2600; i++) { g.fillStyle = rgb(0.84 + R() * 0.24, 0.22); g.fillRect(R() * s, R() * s, 2 * u, 2 * u); }
      });
      const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
      if (plank) photos(["planks", "paintwood"], t.image.width, ([A, B]) => repaint(t, (d, s) => {
        const o1 = Math.floor(s * (0.31 + R() * 0.2)), o2 = Math.floor(s * (0.55 + R() * 0.2)), bm = [0, 0, 0];
        for (let i = 0; i < s * s * 4; i += 4) { bm[0] += B.d[i]; bm[2] += B.d[i + 2]; } const base = (bm[0] - bm[2]) / (s * s * 255);   // 칠 바탕의 붉은 기(벗겨진 곳은 이보다 훨씬 붉음)
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
          const i = (y * s + x) * 4, j = (x * s + y) * 4, j2 = (((x + o2) % s) * s + (y + o1) % s) * 4;   // 사진을 90° 돌려 널이 가로로 눕게
          const k = Math.min(1.2, Math.pow(lumAt(A, j), 0.7)) * clamp(Math.pow(lumAt(B, j), 0.8), 0.82, 1.14) * 0.97;
          const pe = Math.max((B.d[j] - B.d[j + 2]) / 255, ((B.d[j2] - B.d[j2 + 2]) / 255) * 0.8) - base, m = clamp((pe - 0.08) / 0.10, 0, 1) * 0.62;   // 칠이 벗겨진 자리(반쯤 비치게: 얼룩처럼 튀지 않게)
          const w = (A.d[j] + A.d[j + 1] + A.d[j + 2]) / 3 * 0.35;   // 드러난 나무: 햇볕에 바랜 회갈색
          d[i] = Math.min(255, cr * k) * (1 - m) + Math.min(255, A.d[j] * 1.0 + w + 52) * m;
          d[i + 1] = Math.min(255, cg2 * k) * (1 - m) + Math.min(255, A.d[j + 1] * 1.0 + w + 48) * m;
          d[i + 2] = Math.min(255, cb * k) * (1 - m) + Math.min(255, A.d[j + 2] * 1.0 + w + 42) * m;
        }
      }));
      else photos(["plaster"], t.image.width, ([A]) => repaint(t, (d, s) => {
        for (let i = 0; i < s * s * 4; i += 4) {
          const k = clamp(Math.pow(lumAt(A, i), 2.4), 0.72, 1.18) * (0.955 + R() * 0.05);
          d[i] = Math.min(255, cr * k); d[i + 1] = Math.min(255, cg2 * k); d[i + 2] = Math.min(255, cb * k);
        }
      }, (g, s) => {   // 가는 금(이어 붙는 가장자리를 넘어가도 이어지게 아홉 번 그림)
        const u = s / 256; g.lineCap = "round";
        for (let n = 0; n < 3; n++) {
          let x = R() * s, y = R() * s, a = 1.2 + R() * 0.8; const pts = [[x, y]];
          for (let k = 0; k < 9 + R() * 8; k++) { a += (R() - 0.5) * 1.1; x += Math.cos(a) * (5 + R() * 9) * u; y += Math.sin(a) * (5 + R() * 9) * u; pts.push([x, y]); }
          for (const [w, st] of [[2.0 * u, "rgba(255,255,255,0.08)"], [0.7 * u, "rgba(38,32,26,0.30)"]]) { g.strokeStyle = st; g.lineWidth = w;
            for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0] + ox, q[1] + oy + (w > u ? u : 0)) : g.moveTo(q[0] + ox, q[1] + oy + (w > u ? u : 0))); g.stroke(); } }
        }
      }));
      return t; });
  }
  // 통짜 벽 상자·박공의 무늬 좌표를 미터로(가로 = 벽을 따라, 세로 = 높이). y0 = 그 모양의 바닥 높이
  function wallUV(g, y0 = 0) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + y0, z = P.getZ(i), nx = N ? Math.abs(N.getX(i)) : 0, nz = N ? Math.abs(N.getZ(i)) : 1;
      if (nz > 0.5) U.setXY(i, x / WALL_TILE + 0.5, y / WALL_TILE); else if (nx > 0.5) U.setXY(i, z / WALL_TILE + 0.5, y / WALL_TILE); else U.setXY(i, x / WALL_TILE, z / WALL_TILE); }
    return g;
  }
  // 맞배지붕: 기울인 판 두 장(기와 줄이 보이게) + 용마루
  function gableRoof(g, w, d, ov, pk, mat, ridgeMat, edgeMat, edgeGeo) {
    const eb = edgeGeo || ((a, b, c) => new THREE.BoxGeometry(a, b, c));
    const run = d / 2 + ov, rise = pk + 0.1, L = Math.hypot(run, rise), th = Math.atan2(rise, run);
    for (const sd of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + ov * 2, 0.16, L + 0.1), mat);
      if (sd < 0) { const U = slab.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setY(i, 1 - U.getY(i)); }   // 12/22 기와 줄이 양쪽 다 처마 쪽으로 겹치게
      slab.position.set(0, (pk - 0.1) / 2, sd * run / 2); slab.rotation.x = sd * th; g.add(slab);
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + ov * 2 + 0.1, 0.2, 0.36), ridgeMat || mat); ridge.position.y = pk + 0.06; g.add(ridge);
    if (edgeMat) for (const sd of [-1, 1]) {   // 12/15 처마 판(빗물받이 자리) + 박공 끝 널(지붕 두께가 보이게). 무늬 없는 재질이라 합치면 그리기 호출 그대로
      const eg = new THREE.Group(); eg.position.set(0, (pk - 0.1) / 2, sd * run / 2); eg.rotation.x = sd * th; g.add(eg);
      const fa = new THREE.Mesh(eb(w + ov * 2 + 0.06, 0.24, 0.07), edgeMat); fa.position.set(0, -0.1, sd * (L / 2 + 0.06)); eg.add(fa);
      for (const sx of [-1, 1]) { const bb = new THREE.Mesh(eb(0.07, 0.26, L + 0.16), edgeMat); bb.position.set(sx * (w / 2 + ov + 0.035), -0.08, 0); eg.add(bb); }
    }
  }
  // ───────── 들어갈 수 있는 집(12/14): 벽 조각·창틀·방 안 살림 ─────────
  // 벽 조각(상자)마다 무늬 좌표를 집 전체 기준으로 다시 매겨 통짜 벽과 같은 무늬가 이어지게
  function roomWallGeo(p) {
    const rm = p.room, { T, DW, DH, WW, SILL, WTOP, LF } = rm, w = p.w, d = p.d, h = p.h, list = [];
    const box = (x0, x1, y0, y1, z0, z1) => {
      if (x1 - x0 < 0.005 || y1 - y0 < 0.005 || z1 - z0 < 0.005) return;
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (Math.abs(N.getZ(i)) > 0.5) U.setXY(i, x / WALL_TILE + 0.5, y / WALL_TILE); else if (Math.abs(N.getX(i)) > 0.5) U.setXY(i, z / WALL_TILE + 0.5, y / WALL_TILE); else U.setXY(i, x / WALL_TILE, z / WALL_TILE); }   // 12/22 미터 단위(무늬 한 장 = WALL_TILE)
      list.push(g);
    };
    // ax 'x': 앞뒤 벽(x 로 a~b, z 는 z0~z1) / 'z': 옆 벽(z 로 a~b, x 는 z0~z1)
    const wall = (ax, a, b, t0, t1, ws) => {
      const put = (u0, u1, y0, y1) => ax === "x" ? box(u0, u1, y0, y1, t0, t1) : box(t0, t1, y0, y1, u0, u1);
      let u = a;
      for (const wn of ws.slice().sort((q, r) => q.u - r.u)) { const w0 = wn.u - WW / 2, w1 = wn.u + WW / 2; put(u, w0, 0, h); put(w0, w1, 0, LF + SILL); put(w0, w1, LF + WTOP, h); u = w1; }
      put(u, b, 0, h);
    };
    const on = k => rm.wins.filter(x => x.s === k);
    wall("x", -w / 2, w / 2, -d / 2, -d / 2 + T, on("b"));
    wall("z", -d / 2 + T, d / 2 - T, w / 2 - T, w / 2, on("r"));
    wall("z", -d / 2 + T, d / 2 - T, -w / 2, -w / 2 + T, on("l"));
    wall("x", -w / 2, -DW / 2, d / 2 - T, d / 2, on("f").filter(x => x.u < 0));
    wall("x", DW / 2, w / 2, d / 2 - T, d / 2, on("f").filter(x => x.u > 0));
    box(-DW / 2, DW / 2, LF + DH, h, d / 2 - T, d / 2);   // 문 위
    return join(list);
  }
  // 창틀(유리 없이 뚫림) + 덧문(벽 조각 안에 들어갈 때만) + 안쪽 창턱
  function roomWindows(g, p, trim) {
    const rm = p.room, { T, WW, SILL, WTOP, LF, DW } = rm, w = p.w, d = p.d, cy = LF + (SILL + WTOP) / 2, wh = WTOP - SILL;
    const TW = trimM(), shC = new THREE.Color(p.roof || "#3d6f8a"), iron = "#2b2d2f";   // 12/22 창틀·덧문: 나뭇결 무늬 + 덧문 살 + (PC) 돌쩌귀
    const frameC = (c, x, y) => c.set(trim).multiplyScalar(0.9 + 0.1 * smooth(-0.5, 0.5, y));
    for (const wn of rm.wins) {
      const wg = new THREE.Group();
      const bars = [[0, wh / 2 + 0.05, WW + 0.14, 0.1, 0.1], [0, -wh / 2 - 0.06, WW + 0.2, 0.12, 0.16], [-WW / 2 - 0.05, 0, 0.1, wh + 0.1, 0.1], [WW / 2 + 0.05, 0, 0.1, wh + 0.1, 0.1]];
      for (const [x, y, ww, hh, dd] of bars) { const t = new THREE.Mesh(trimBox(ww, hh, dd, frameC), TW); t.position.set(x, y, 0.02); wg.add(t); }
      const sill = new THREE.Mesh(trimBox(WW + 0.1, 0.05, T + 0.12, trim), TW); sill.position.set(0, -wh / 2 - 0.02, -T / 2); wg.add(sill);
      // 덧문: 창 옆 벽이 0.5m 넘게 남을 때만(문 구멍·모서리를 넘지 않게)
      const len = wn.s === "f" || wn.s === "b" ? w : d, lo = wn.s === "f" ? (wn.u < 0 ? -w / 2 : DW / 2) : -len / 2, hi = wn.s === "f" ? (wn.u < 0 ? -DW / 2 : w / 2) : len / 2;
      const flip = wn.s === "b" || wn.s === "r" ? -1 : 1;   // 돌려 놓은 창틀(뒤·오른쪽 벽)은 틀의 왼쪽이 집 쪽 반대
      for (const sd of [-1, 1]) { const uu = wn.u + sd * flip * (WW / 2 + 0.27); if (uu - 0.22 < lo + 0.05 || uu + 0.22 > hi - 0.05) continue; const sh2 = new THREE.Mesh(trimBox(0.42, wh + 0.04, 0.05, shC, "louv", sd < 0), TW); sh2.position.set(sd * (WW / 2 + 0.27), 0, 0.04); wg.add(sh2); }
      const [x, z, ry] = wn.s === "f" ? [wn.u, d / 2 + 0.03, 0] : wn.s === "b" ? [wn.u, -d / 2 - 0.03, Math.PI] : wn.s === "r" ? [w / 2 + 0.03, wn.u, Math.PI / 2] : [-w / 2 - 0.03, wn.u, -Math.PI / 2];
      wg.position.set(x, cy, z); wg.rotation.y = ry; g.add(wg);
    }
  }
  // 방 안 살림(선반·탁자·의자·상자·깔개): 꼭짓점 색 한 덩어리. 장소마다 한 덩어리로 합쳐 가까울 때만 그림(build)
  function roomInterior(p) {
    const rm = p.room, list = [], R = ISLE_SIM.rng((Math.round(p.x * 31 + p.z * 17) >>> 0) + 9);
    const wd = "#8a6a48", wd2 = "#a58460", wdD = "#5c4632", LF = rm.LF;
    const B = (w, h, d, x, y, z, col, ry) => { const g = grainBox(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); list.push(cg(g, col)); };
    const C = (r0, r1, h, x, y, z, col, seg = 8) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(x, y, z); list.push(cg(g, col)); };
    const T = rm.T, iw = p.w - 2 * T, id = p.d - 2 * T;
    // 깔개(방 가운데, 문 쪽 길 위)
    const rug = new THREE.Color(p.roof || "#8a3f3f").lerp(new THREE.Color("#e8dcc0"), 0.35);
    B(Math.min(2.2, iw * 0.55), 0.012, Math.min(1.6, id * 0.5), 0, LF + 0.006, 0.05, rug);
    B(Math.min(2.2, iw * 0.55) - 0.25, 0.014, Math.min(1.6, id * 0.5) - 0.25, 0, LF + 0.008, 0.05, rug.clone().multiplyScalar(0.75));
    for (const f of rm.furn) {
      const y = LF;
      if (f.k === "shelf") {
        for (const sx of [-1, 1]) B(0.06, f.h, f.hd * 2, f.x + sx * (f.hw - 0.03), y + f.h / 2, f.z, wdD);
        B(f.hw * 2, f.h, 0.03, f.x, y + f.h / 2, f.z - f.hd + 0.015, wd);
        for (let k = 0; k < 4; k++) B(f.hw * 2 - 0.08, 0.04, f.hd * 2, f.x, y + 0.08 + k * (f.h - 0.12) / 3, f.z, wd2);
        for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { if (R() < 0.3) continue; const xx = f.x - f.hw + 0.18 + j * (f.hw * 2 - 0.36) / 2, yb = y + 0.1 + k * (f.h - 0.12) / 3;
          if (R() < 0.5) C(0.07, 0.08, 0.2, xx, yb + 0.1, f.z, ["#3f6f8a", "#b8743a", "#d9cfb8", "#6b8a4a"][Math.floor(R() * 4)], 7);
          else B(0.22, 0.16, 0.2, xx, yb + 0.08, f.z, ["#c9b48a", "#a0522d", "#e8dcc0"][Math.floor(R() * 3)]); }
      } else if (f.k === "table") {
        B(f.hw * 2, 0.07, f.hd * 2, f.x, y + f.h - 0.035, f.z, wd2);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(0.07, f.h - 0.07, 0.07, f.x + sx * (f.hw - 0.08), y + (f.h - 0.07) / 2, f.z + sz * (f.hd - 0.08), wdD);
        // 탁자 위: 그릇·병·지도
        C(0.12, 0.08, 0.07, f.x - 0.2, y + f.h + 0.035, f.z + 0.05, "#e8dcc0", 9); C(0.04, 0.05, 0.24, f.x + 0.25, y + f.h + 0.12, f.z - 0.08, "#3f8a6f", 7); B(0.36, 0.005, 0.26, f.x + 0.05, y + f.h + 0.003, f.z + 0.1, "#efe3c6", 0.3);
        // 의자 둘(탁자 양옆, 벽 쪽)
        for (const sz of [-1, 1]) { const cx = f.x, cz = f.z + sz * (f.hd + 0.3); B(0.4, 0.05, 0.4, cx, y + 0.45, cz, wd); for (const a of [-1, 1]) for (const b of [-1, 1]) B(0.05, 0.45, 0.05, cx + a * 0.17, y + 0.225, cz + b * 0.17, wdD); B(0.4, 0.42, 0.05, cx, y + 0.68, cz + sz * 0.18, wd); }
      } else if (f.k === "crate") {
        const crate = (s, x, yy, z, ry) => { B(s, s, s, x, yy + s / 2, z, "#a07a4c", ry); for (const k of [-1, 1]) B(s + 0.02, 0.07, s + 0.02, x, yy + s / 2 + k * (s / 2 - 0.05), z, "#6e5238", ry); };
        crate(f.hw * 2, f.x, y, f.z, 0);
        if (f.stack) crate(f.hw * 2 - 0.15, f.x + 0.03, y + f.hw * 2, f.z - 0.02, 0.3);
      }
    }
    // 벽에 기댄 자루 하나·바닥 통 하나(문 길·창 앞 피해서 선반 반대편 뒤 모서리)
    const sx = rm.sx, bx = -sx * (iw / 2 - 0.35), bz = -id / 2 + 0.35;
    if (!rm.furn.some(f => Math.abs(f.x - bx) < f.hw + 0.35 && Math.abs(f.z - bz) < f.hd + 0.35)) C(0.26, 0.24, 0.7, bx, LF + 0.35, bz, "#3f6f8a", 10);
    const geo = join(list);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationY(p.rot).setPosition(p.x, p.y - 0.15, p.z));
    return geo;
  }
  // 바랜 칠(12/23): 집 벽·지붕의 원색을 햇볕과 소금기에 바랜 색으로 눌러 풀·돌·총의 사진 같은 색과 한 벌이 되게 함. 색 이름(집마다 다른 색)은 남김
  const FADED = new Map();
  function faded(hex, to, k) {
    const id = hex + to + k; let v = FADED.get(id);
    if (!v) { const a = new THREE.Color(hex), b = new THREE.Color(to), l = (a.r * 0.3 + a.g * 0.59 + a.b * 0.11) / Math.max(0.01, b.r * 0.3 + b.g * 0.59 + b.b * 0.11); FADED.set(id, v = "#" + a.lerp(b.multiplyScalar(Math.min(1.25, l)), k).getHexString()); }
    return v;
  }
  // 벽의 흙때·빗물 자국: 벽 무늬 세로 좌표가 땅에서 잰 높이라(WALL_TILE) 그것만으로 밑동은 흙빛, 위에서 내린 옅은 물줄기. 무늬를 더 읽지 않음
  function wallAge(mat) {
    return patch(mat, "wallage1", sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
        #ifdef USE_MAP
        { float hy = vMapUv.y * ${WALL_TILE.toFixed(2)}, wx = vMapUv.x * ${WALL_TILE.toFixed(2)};
          float wv = sin(wx * 5.1) * 0.5 + sin(wx * 12.7 + 1.3) * 0.3 + sin(wx * 27.0 + hy * 2.0) * 0.2, lm0 = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          float mud = 1.0 - smoothstep(0.12, 0.95 + wv * 0.35, hy), run = smoothstep(0.35, 0.95, wv) * smoothstep(0.6, 2.6, hy);
          diffuseColor.rgb = mix(diffuseColor.rgb, lm0 * vec3(0.62, 0.52, 0.38), mud * 0.62);
          diffuseColor.rgb *= 1.0 - run * 0.16; }
        #endif`);
    });
  }
  // ───────── 빨래(12/24 비평 '색종이 같은 빨강·파랑·노랑 네모가 집마다 같은 순서') ─────────
  // 물 빠진 여섯 색 × 세 모양(줄에 걸쳐 접힌 수건 · 두 어깨를 집은 셔츠 · 허리를 집은 바지). 모양은 그물 자체로 오림(투명 자르기 없음 → 건물 그림자 묶음에 그대로 들어감).
  // 천 무늬 한 장(밝기만: 올·접힌 그늘·솔기·단추·단)을 온 섬이 같이 쓰고 색은 꼭짓점 색 → 섬 전체 그리기 호출 +1
  const DYES = ["#ddd8ca", "#687480", "#b4806f", "#97a58d", "#d0b886", "#aab6ba"];
  function clothTex() {   // 네 칸: 왼위 수건 · 오른위 셔츠 몸통 · 왼아래 바지 · 오른아래 소매
    return M("clothTex" + (LOW ? 1 : 0), () => canvasTex(LOW ? 256 : 512, (g, s) => {
      const R = ISLE_SIM.rng(151), C = 256; g.scale(s / 512, s / 512);
      const line = (pts, col, lw, dash) => { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); g.setLineDash([]); };
      for (let k = 0; k < 4; k++) { const w = C, h = C;
        g.save(); g.translate((k % 2) * C, k > 1 ? C : 0); g.beginPath(); g.rect(0, 0, w, h); g.clip();
        g.fillStyle = "#ebe9e4"; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9; i++) { const x = R() * w, q = 8 + R() * 22, d = 0.05 + R() * 0.12, dx = (R() - 0.5) * 60, gr = g.createLinearGradient(x - q, 0, x + q, 0); gr.addColorStop(0, "rgba(40,42,52,0)"); gr.addColorStop(0.45, `rgba(40,42,52,${d})`); gr.addColorStop(0.65, "rgba(255,255,255,0.28)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.save(); g.transform(1, 0, dx / h, 1, 0, 0); g.fillStyle = gr; g.fillRect(x - q, 0, q * 2, h); g.restore(); }   // 접힌 그늘(살짝 기움)
        for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, r = 16 + R() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r), a = 0.03 + R() * 0.05; gr.addColorStop(0, i % 2 ? `rgba(255,255,250,${a * 1.6})` : `rgba(90,78,58,${a})`); gr.addColorStop(1, "rgba(128,120,110,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }   // 고르지 않게 바랜 자리
        const DK = "rgba(52,50,54,0.5)", LT = "rgba(255,255,255,0.75)", ST = "rgba(60,56,56,0.42)";
        if (k === 0) { g.fillStyle = "rgba(58,60,72,0.34)"; g.fillRect(0, 188, w, 7); g.fillRect(0, 200, w, 20); g.fillRect(0, 225, w, 7); g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(0, 207, w, 4); for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.5 ? "rgba(70,66,66,0.10)" : "rgba(255,255,255,0.18)"; g.fillRect(R() * w, R() * 184, 2, 3); } line([[5, 0], [5, h]], ST, 2); line([[w - 5, 0], [w - 5, h]], ST, 2); g.fillStyle = DK; for (let x = 0; x < w; x += 5) g.fillRect(x, h - 9, 2, 9); }
        if (k === 1) { line([[128, 22], [128, h]], DK, 2.5); line([[118, 26], [118, h]], ST, 1.4, [4, 3]); line([[138, 26], [138, h]], ST, 1.4, [4, 3]); for (let y = 46; y < 250; y += 40) { g.fillStyle = "rgba(40,36,36,0.55)"; g.beginPath(); g.arc(128.8, y + 1.2, 4.4, 0, 7); g.fill(); g.fillStyle = "#f6f3ea"; g.beginPath(); g.arc(128, y, 3.6, 0, 7); g.fill(); }
          g.fillStyle = "rgba(60,58,64,0.16)"; g.fillRect(166, 74, 50, 58); line([[166, 74], [166, 126], [191, 134], [216, 126], [216, 74], [166, 74]], DK, 2); line([[166, 82], [216, 82]], ST, 1.4, [4, 3]); line([[82, 2], [96, 30], [128, 44], [160, 30], [174, 2]], DK, 3); line([[70, 2], [88, 38], [126, 56]], ST, 2); line([[186, 2], [168, 38], [130, 56]], ST, 2); line([[0, h - 12], [w, h - 12]], ST, 2, [5, 3]); line([[0, h - 3], [w, h - 3]], DK, 5); }
        if (k === 2) { g.fillStyle = "rgba(50,50,58,0.26)"; g.fillRect(0, 0, w, 19); line([[0, 20], [w, 20]], DK, 2.5); for (const x of [30, 84, 172, 226]) { g.fillStyle = "rgba(48,46,52,0.42)"; g.fillRect(x - 4, 0, 8, 25); } g.fillStyle = "#e9e4d6"; g.beginPath(); g.arc(131, 10, 4, 0, 7); g.fill(); line([[128, 18], [128, 74]], DK, 2.4); line([[139, 20], [138, 58], [128, 70]], ST, 1.6, [4, 3]);
          line([[22, 24], [54, 34], [66, 24]], DK, 2.2); line([[234, 24], [202, 34], [190, 24]], DK, 2.2); for (const x of [66, 190]) { const gr = g.createLinearGradient(x - 26, 0, x + 26, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.30)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x - 26, 60, 52, 180); } line([[4, 20], [4, h]], ST, 2); line([[w - 4, 20], [w - 4, h]], ST, 2); line([[0, h - 13], [w, h - 13]], ST, 2, [5, 3]); line([[0, h - 2], [w, h - 2]], DK, 4); }   // 바지: 허리단·고리·앞트임·주머니·앞줄 바램·단
        if (k === 3) { line([[0, h - 15], [w, h - 15]], ST, 3, [8, 5]); line([[0, h - 3], [w, h - 3]], DK, 6); line([[3, 0], [3, h]], DK, 5); }
        if (!LOW) { g.fillStyle = "rgba(40,40,44,0.055)"; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1); g.fillStyle = "rgba(255,255,255,0.07)"; for (let x = 0; x < w; x += 2) g.fillRect(x, 0, 1, h); }
        g.fillStyle = LT; g.globalAlpha = 0.25; g.fillRect(0, 0, w, 2); g.globalAlpha = 1; g.restore(); }
    }));
  }
  // 천 한 장: 줄 = y 0, 집게 자리에서 매달려 가운데가 처지고 아래로 갈수록 골이 깊어짐. kind 0 수건 · 1 셔츠 · 2 바지
  const CLOTH = [{ w: 0.46, pin: 0.19 }, { w: 0.8, pin: 0.2 }, { w: 0.48, pin: 0.17 }];
  function clothGeo(kind, dye) {
    const lo = LOW || PHOTO_OFF;
    return M("clothG" + kind + "_" + dye + (lo ? "L" : ""), () => {
      const list = [], base = new THREE.Color(DYES[dye]), pin = CLOTH[kind].pin, ph = dye * 1.7 + kind;
      const fold = (x, d) => (Math.sin(x * 34 + ph) * 0.5 + Math.sin(x * 61 + ph * 2.1 + d * 2) * 0.24 + Math.sin(x * 17 - d * 3.2 + ph) * 0.5);   // 세로 골
      // sheet: (u, v) → [x, 줄에서 내려온 거리, 앞뒤 자리, 무늬 u, 무늬 v]
      const sheet = (nx, ny, cell, at) => {
        const pos = [], uv = [], col = [], idx = [], c = new THREE.Color(), cu = (cell % 2) * 0.5, cv = cell > 1 ? 0 : 0.5;
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
          const [x, d, z, tu, tv] = at(i / nx, j / ny), k = Math.min(1, d / 0.5), f = fold(x, d), dp = Math.min(Math.abs(x - pin), Math.abs(x + pin));
          const drag = 0.012 * Math.sin(dp * 70 + d * 6) * Math.exp(-dp * 9) * Math.exp(-d * 5), inn = Math.max(0, 1 - (x / pin) * (x / pin)), sag = (0.028 * inn + 0.03 * Math.max(0, Math.abs(x) - pin)) * Math.exp(-d * 2);
          pos.push(x * (1 - 0.05 * k), -d - sag - 0.012 * Math.sin(x * 23 + ph) * k, z + f * (0.005 + 0.026 * k) + drag);
          uv.push(cu + 0.004 + tu * 0.492, cv + 0.496 - tv * 0.492);
          c.copy(base).multiplyScalar(0.86 + 0.14 * f * (0.35 + 0.65 * k) - 0.05 * k); col.push(c.r, c.g, c.b);   // 골 그늘
          if (i < nx && j < ny) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
        g.setIndex(idx); g.computeVertexNormals(); list.push(g.toNonIndexed());
      };
      if (kind === 0) {   // 수건: 앞자락 0.62 · 줄 너머 뒷자락 0.34
        sheet(lo ? 6 : 14, lo ? 3 : 7, 0, (u, v) => [(u - 0.5) * 0.46, v * 0.62, 0.012 + 0.012 * v, u, 0.05 + v * 0.95]);
        sheet(lo ? 6 : 10, lo ? 1 : 4, 0, (u, v) => [(0.5 - u) * 0.45, v * 0.34, -0.012 - 0.03 * v, u, 0.45 + v * 0.55]);
      } else if (kind === 1) {   // 셔츠: 몸통(목 파임·어깨 기울기) + 늘어진 반소매 둘
        const topY = x => 0.075 * Math.pow(Math.max(0, 1 - (x / 0.1) * (x / 0.1)), 0.7) + 0.05 * smooth(0.14, 0.26, Math.abs(x));
        const half = d => 0.262 - 0.018 * smooth(0.1, 0.4, d) + 0.012 * smooth(0.45, 0.7, d);
        sheet(lo ? 8 : 16, lo ? 4 : 9, 1, (u, v) => { const q = (u - 0.5) * 2, x0 = q * 0.262, t = topY(x0), d = t + v * (0.68 - t + 0.018 * Math.cos(q * 3)); return [q * half(d), d, 0, u, d / 0.7]; });
        for (const sd of [-1, 1]) sheet(lo ? 2 : 4, lo ? 2 : 4, 3, (u, v) => {   // u = 위(어깨)→아래(겨드랑이), v = 몸통→소맷부리
          const w = sd > 0 ? u : 1 - u, ax = 0.255, ay = 0.048 + 0.20 * w, bx = 0.405 - 0.075 * w, by = 0.235 + 0.105 * w;
          return [sd * (ax + (bx - ax) * v), ay + (by - ay) * v + 0.02 * v * (1 - v), -0.004 - 0.02 * v + 0.02 * Math.sin(w * 3.1) * v, w, v]; });
      } else {   // 바지: 허리는 붙고 가랑이 아래로 두 다리가 갈라짐
        for (const sd of [-1, 1]) sheet(lo ? 3 : 7, lo ? 4 : 10, 2, (u, v) => {
          const d = v * 0.9, split = smooth(0.27, 0.34, d), out = 0.2 + 0.035 * smooth(0, 0.3, d) - 0.03 * smooth(0.4, 0.9, d), inn = split * (0.012 + 0.05 * (d - 0.27)), q = sd > 0 ? u : 1 - u, x = sd * (inn + (out - inn) * q);
          return [x, d, split * 0.022 * Math.sin(q * Math.PI) * (1 + sd * 0.3) + sd * 0.012 * split, 0.5 + sd * q * 0.5, v]; });
      }
      return join(list);
    });
  }
  // 두 기둥(z ± 1) 사이 처진 줄 + 빨래 셋(집마다 모양·색·자리가 다름) + 나무 집게
  const clothMat = () => M("clothM" + (LOW ? 1 : 0), () => lit(stdMat(0xffffff, 0.94, { map: clothTex(), vertexColors: true, side: THREE.DoubleSide }), 0.09, 0.12));
  function laundry(g, x, z, seed, TW) {
    const R = ISLE_SIM.rng(seed), sagY = s => 1.84 - 0.09 * (1 - s * s), lo = LOW || PHOTO_OFF;
    const line = new THREE.Mesh(M("lineG2" + (lo ? "L" : ""), () => { const n = lo ? 4 : 10, pts = []; for (let i = 0; i <= n; i++) { const s = i / n * 2 - 1; pts.push(new THREE.Vector3(0, sagY(s), s)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.007, 3, false); }), M("rope", () => stdMat("#c9b48a", 0.9)));
    line.position.set(x, 0, z); g.add(line);
    const mat = clothMat();
    const sets = [[0, 1, 2], [2, 1, 0], [1, 0, 2], [2, 0, 1], [0, 2, 1], [0, 1, 0], [2, 1, 2], [1, 2, 0]], set = sets[Math.floor(R() * sets.length)];
    let dye = Math.floor(R() * 6); const step = R() < 0.5 ? 1 : 5, wide = set.reduce((a, k) => a + CLOTH[k].w, 0), gap = Math.max(0.01, (1.86 - wide) / 4);
    let at = -0.93 + gap * (0.6 + R() * 0.8);
    for (const k of set) {
      const s = at + CLOTH[k].w / 2, cl = new THREE.Mesh(clothGeo(k, dye), mat), y = sagY(s), flip = R() < 0.4; at += CLOTH[k].w + gap;
      cl.rotation.y = flip ? -Math.PI / 2 : Math.PI / 2; cl.rotation.order = "YXZ"; cl.rotation.z = (flip ? 1 : -1) * Math.atan(0.18 * s); cl.position.set(x, y, z + s); g.add(cl);
      for (const e of [-1, 1]) { const pz = s + e * CLOTH[k].pin, pn = new THREE.Mesh(M("clPin", () => trimBox(0.03, 0.075, 0.014, "#b8955f")), TW); pn.position.set(x, sagY(pz) - 0.008, z + pz); pn.rotation.x = e * 0.08; g.add(pn); }
      dye = (dye + step) % 6;
    }
  }
  function hut(p0) {
    const p = Object.assign({}, p0, { wall: faded(p0.wall || "#d8d0bf", "#cbbfa6", 0.5), roof: p0.roof ? faded(p0.roof, "#6f6a60", 0.68) : p0.roof });
    const g = new THREE.Group();
    const w = p.w, d = p.d, h = p.h;
    const R = ISLE_SIM.rng(Math.round(p.x * 13 + p.z * 7) >>> 0);
    const kind = R() < 0.55 ? "plank" : "plaster";
    const wallM = M("wallM" + (p.wall || "") + kind, () => wallAge(lit(stdMat(0xffffff, 0.9, { map: wallTex(p.wall || "#d8d0bf", kind), side: THREE.DoubleSide }), 0.07, 0.15)));
    const rm = p.room;   // 들어갈 수 있는 집(12/14): 두께 있는 벽 조각(문·창 구멍) + 바닥·천장. 수치는 island-sim.js addRoom 과 같음
    const wall = new THREE.Mesh(rm ? roomWallGeo(p) : wallUV(new THREE.BoxGeometry(w, h, d), h / 2), wallM);
    if (!rm) wall.position.y = h / 2; g.add(wall);
    // 지붕: 처마를 넉넉히(그늘이 벽에 지게) + 처마 판
    const ov = 0.6;
    const roofG = new THREE.Group(); roofG.position.y = h + 0.1; g.add(roofG);
    const tin = R() < 0.5;   // 절반은 녹슨 골함석 지붕
    const slate = tin && (Math.round(p.x * 5 + p.z * 3) & 1) === 0;   // 12/22 함석 집의 절반은 골 시멘트(슬레이트) 지붕: 시골 마을에 가장 흔한 지붕
    const roofMat = slate ? M("roofSlateM", () => lit(stdMat("#ffffff", 0.92, { map: sheetTex("slate", 3.6, 1.7) }), 0.06, 0.2)) : tin ? M("roofTinM" + (p.roof || ""), () => lit(stdMat(new THREE.Color(p.roof || "#7b4a3a").lerp(new THREE.Color("#8a8f8c"), 0.45).multiplyScalar(1.5), 0.6, { metalness: 0.25, map: roofTex("tin") }), 0.06, 0.25)) : M("roofM" + (p.roof || ""), () => lit(stdMat(new THREE.Color(p.roof || "#7b4a3a").multiplyScalar(1.9), 0.8, { map: roofTex("tile") }), 0.06, 0.25));
    // 12/22 나무 부품은 모두 나뭇결 무늬 재질 하나(trimM, 꼭짓점 색): 기둥·처마 띠·처마 판·문틀·창틀·문짝·덧문·집 옆 통·긴 의자 → 그리기 호출 1
    const TW = trimM(), woodC = "#9a7650", whiteC = "#f4efe4", iron = "#2b2d2f";
    const postC = (c, x, y) => c.set(woodC).multiplyScalar(0.82 + 0.18 * smooth(-h / 2, -h / 2 + 0.9, y) - 0.14 * smooth(h / 2 - 0.5, h / 2, y));   // 기둥: 밑동은 흙때, 처마 밑은 그늘
    gableRoof(roofG, w, d, ov, h * 0.42 + 0.45, roofMat, null, TW, (a, b, c) => trimBox(a, b, c, (cc, x, y) => cc.set(woodC).multiplyScalar(0.8 + 0.2 * smooth(-0.13, 0.13, y))));
    // 윤곽 단차: 돌 기단 · 모서리 기둥 · 처마 밑 띠 · 문 위 차양(버팀목) · 굴뚝
    const beam = TW;
    const stoneM = M("stoneTexM", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex() })));
    const add = (geo, mat, x, y, z, rx) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; g.add(m); return m; };
    add(new THREE.BoxGeometry(w + 0.24, 0.5, d + 0.24), stoneM, 0, 0.2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(trimBox(0.2, h, 0.2, postC), beam, sx * (w / 2 + 0.02), h / 2, sz * (d / 2 + 0.02));
    for (const sz of [-1, 1]) add(trimBox(w + 0.2, 0.2, 0.14, (c, x, y) => c.set(woodC).multiplyScalar(0.72 + 0.2 * smooth(0.1, -0.1, y))), beam, 0, h - 0.1, sz * (d / 2 + 0.04));
    const cy = rm ? Math.max(0, rm.LF + rm.DH + 0.2 - 2.42) : 0;   // 문이 높아진 만큼 차양도 위로
    add(new THREE.BoxGeometry(2.1, 0.08, 1.15), roofMat, 0, 2.42 + cy, d / 2 + 0.5, 0.3);
    for (const sx of [-0.9, 0.9]) add(trimBox(0.07, 0.07, 1.0, woodC), beam, sx, 2.05 + cy, d / 2 + 0.36, -0.75);
    if (R() < 0.6) { add(new THREE.BoxGeometry(0.55, 1.5, 0.55), stoneM, w * 0.28, h + h * 0.21 + 0.6, -d * 0.18); add(new THREE.BoxGeometry(0.7, 0.12, 0.7), stoneM, w * 0.28, h + h * 0.21 + 1.38, -d * 0.18); }
    const gable = new THREE.Shape(); gable.moveTo(-d / 2, 0); gable.lineTo(0, h * 0.42 + 0.3); gable.lineTo(d / 2, 0);
    const gg = new THREE.ShapeGeometry(gable); { const U = gg.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) / WALL_TILE + 0.5, (U.getY(i) + h) / WALL_TILE); }   // 벽 무늬가 박공까지 같은 크기로 이어짐
    for (const sx of [-1, 1]) { const gm = new THREE.Mesh(gg, wallM); gm.rotation.y = Math.PI / 2; gm.position.set(sx * w / 2, h, 0); g.add(gm); }
    const trim = TW, wood = M("trimWood", () => stdMat("#8c6a48", 0.8));
    const inside = M("inside", () => new THREE.MeshBasicMaterial({ color: "#14100c" }));
    const glass = M("glass", () => stdMat("#263c48", 0.15, { metalness: 0.6, emissive: "#0d2430", emissiveIntensity: 0.5 }));
    // 문 구멍(안이 어두운 실내) + 문틀 + 열린 문짝 + 디딤돌
    if (!rm) { const hole = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.04), inside); hole.position.set(0, 1.0, d / 2 + 0.005); g.add(hole); }
    const dw = rm ? rm.DW : 1.0, dTop = rm ? rm.LF + rm.DH : 2.0, dBot = rm ? rm.LF - 0.05 : -0.1;
    for (const [x, y, ww, hh] of [[-dw / 2 - 0.06, (dBot + dTop) / 2 + 0.01, 0.12, dTop - dBot + 0.12], [dw / 2 + 0.06, (dBot + dTop) / 2 + 0.01, 0.12, dTop - dBot + 0.12], [0, dTop + 0.1, dw + 0.24, 0.14]]) { const t = new THREE.Mesh(trimBox(ww, hh, rm ? rm.T + 0.08 : 0.12, (c, x2, y2) => c.set(whiteC).multiplyScalar(hh > 1 ? 0.84 + 0.16 * smooth(-hh / 2, -hh / 2 + 0.7, y2) : 0.92)), trim); t.position.set(x, y, rm ? d / 2 - rm.T / 2 : d / 2 + 0.04); g.add(t); }
    const lw = dw - 0.04, lh = dTop - dBot - 0.05, la = rm ? 1.35 : 1.1;   // 문짝: 밖으로 활짝(창·문 길을 가리지 않게)
    // 12/22 문짝: 단색 판 → 세로 널 넷(무늬) + 안쪽 가로 띠장 셋·빗댄 버팀(PC) + 바깥 무쇠 돌쩌귀 띠 둘·손잡이. 두께는 판 0.06 에 덧댄 것 ±0.035 안
    const doorC = new THREE.Color(p.roof || "#5a3b28"), leaf = new THREE.Group(), lp = (geo, x, y, z, rz) => { const m = new THREE.Mesh(geo, TW); m.position.set(x, y, z); if (rz) m.rotation.z = rz; leaf.add(m); };
    lp(trimBox(lw, lh, 0.06, (c, x, y) => c.copy(doorC).multiplyScalar(0.86 + 0.14 * smooth(-lh / 2, -lh / 2 + 0.6, y)), "door"), 0, 0, 0);
    const ledC = (c, x, y) => c.copy(doorC).multiplyScalar(0.78 + 0.2 * smooth(-0.05, 0.05, y)), yl = lh / 2 - 0.22;
    for (const yy of [-yl, 0, yl]) lp(trimBox(lw - 0.05, 0.11, 0.024, ledC), 0, yy, -0.042);
    if (!LOW) for (const yy of [-yl / 2, yl / 2]) { const bx = lw - 0.16, by = yl - 0.12; lp(trimBox(Math.hypot(bx, by), 0.09, 0.02, ledC), 0, yy, -0.04, -Math.atan2(by, bx)); }
    for (const yy of [-lh * 0.33, lh * 0.33]) lp(trimBox(0.34, 0.055, 0.012, iron), -lw / 2 + 0.17, yy, 0.036);
    lp(trimBox(0.03, 0.15, 0.03, iron), lw / 2 - 0.09, -0.02, 0.045); if (!LOW) { lp(trimBox(0.055, 0.22, 0.008, "#3a3c3e"), lw / 2 - 0.09, -0.02, 0.034); lp(trimBox(0.03, 0.13, 0.03, iron), lw / 2 - 0.09, -0.02, -0.045); }
    if (!rm) { leaf.position.set(dw / 2 + 0.02 + lw / 2 * Math.cos(la), dBot + 0.03 + lh / 2, d / 2 + lw / 2 * Math.sin(la)); leaf.rotation.y = -la; g.add(leaf); }   // 들어가는 집의 문짝은 여닫힘(island-door.js)
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.6), M("stoneTexM", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex() })))); step.position.set(0, 0.09, d / 2 + 0.35); g.add(step);
    // 창: 틀 + 십자 살 + 덧문
    const win = (x, z, ry) => {
      const wg = new THREE.Group();
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.75, 0.04), glass); wg.add(gl);
      for (const [xx, yy, ww, hh] of [[0, 0.42, 0.98, 0.1], [0, -0.42, 1.02, 0.12], [-0.45, 0, 0.09, 0.84], [0.45, 0, 0.09, 0.84], [0, 0, 0.05, 0.75], [0, 0, 0.8, 0.05]]) { const t = new THREE.Mesh(trimBox(ww, hh, 0.08, whiteC), trim); t.position.set(xx, yy, 0.03); wg.add(t); }
      for (const sx of [-1, 1]) { const sh2 = new THREE.Mesh(trimBox(0.42, 0.82, 0.05, new THREE.Color(p.roof || "#3d6f8a"), "louv", sx < 0), trim); sh2.position.set(sx * 0.72, 0, 0.04); wg.add(sh2); }
      wg.position.set(x, h * 0.58, z); wg.rotation.y = ry; g.add(wg);
    };
    if (rm) roomWindows(g, p, whiteC);
    else {
    if (w >= 3.8) { win(-w * 0.3, d / 2 + 0.03, 0); win(w * 0.3, d / 2 + 0.03, 0); } else win(-w * 0.28, d / 2 + 0.03, 0);
    win(0, -d / 2 - 0.03, Math.PI);
    win(w / 2 + 0.03, 0, Math.PI / 2);
    }
    if (rm) {   // 안: 널마루 + 천장 판 + 들보(바깥에서 문·창으로 보이는 정도만, 살림은 roomInterior 에서 가까울 때만)
      const T = rm.T, iw = w - 2 * T, id = d - 2 * T;
      const floor = new THREE.Mesh(new THREE.BoxGeometry(iw, 0.06, id), M("floorM", () => lit(stdMat(0xffffff, 0.85, { map: plankTex() }), 0.08, 0.1))); floor.position.set(0, rm.LF - 0.03, 0); g.add(floor);
      const ceil = new THREE.Mesh(new THREE.BoxGeometry(iw, 0.06, id), M("ceilM", () => lit(stdMat("#b9966c", 0.85, { map: plankTex() }), 0.08, 0.1))); ceil.position.set(0, h - 0.03, 0); g.add(ceil);   // 12/22 천장 = 마루 널 무늬를 어둡게(같은 묶음, 그리기 호출 0)
      for (let i = 1; i < Math.max(2, Math.round(iw / 1.4)); i++) { const b = new THREE.Mesh(trimBox(0.14, 0.16, id, "#7a5c40"), TW); b.position.set(-iw / 2 + i * iw / Math.max(2, Math.round(iw / 1.4)), h - 0.14, 0); g.add(b); }
    }
    // 집 둘레 소품 3~5개: 상자 더미·통·빨랫줄·의자·그물 바구니
    const n = 3 + Math.floor(R() * 3);
    const crateMat = M("crateM", () => stdMat(0xffffff, 0.85, { map: crateTex() }));
    const spots = [[-w / 2 - 0.7, d / 2 - 0.3], [w / 2 + 0.7, d / 2 - 0.5], [-w / 2 - 0.8, -d / 2 + 0.4], [w / 2 + 0.6, -d / 2 + 0.6], [w * 0.3, d / 2 + 1.2]];
    for (let i = 0; i < n; i++) {
      const [x, z] = spots[i];
      const k = Math.floor(R() * 5);
      if (k === 0) { for (let j = 0; j < 2 + Math.floor(R() * 2); j++) { const c = new THREE.Mesh(M("crG" + (PHOTO_OFF || LOW ? 0 : 2), () => PHOTO_OFF || LOW ? new THREE.BoxGeometry(0.6, 0.6, 0.6) : crateGeo(false).scale(0.3, 0.3, 0.3)), crateMat); c.position.set(x + (j % 2) * 0.3, 0.3 + (j > 1 ? 0.6 : 0), z + (j === 1 ? 0.55 : 0)); c.rotation.y = R() * 0.5; g.add(c); } }
      else if (k === 1) {   // 12/22 드럼통 둘: 단색 원통 → 불룩한 띠 둘 + 들어간 뚜껑, 바랜 칠·녹(무늬), 띠 아래 그늘·바닥 녹(꼭짓점 색)
        const dg = M("brG", () => drumGeo(0.3, 0.85, 12, 0, (u, v) => [u * 2, 0.262 + v * 0.732], (cx, cz) => [0.125 + cx * 0.118, 0.125 + cz * 0.118], !LOW)), dm = col => M("drumM" + col, () => lit(stdMat(col, 0.6, { metalness: 0.3, map: barrelTex() }), 0.06, 0.2));
        const b = new THREE.Mesh(dg, dm("#4f86a8")); b.position.set(x, 0, z); g.add(b); const b2 = new THREE.Mesh(dg, dm("#b8603a")); b2.position.set(x + 0.62, 0, z + 0.1); b2.rotation.y = 1.3; g.add(b2); }
      else if (k === 2) {
        const pole = M("poleG", () => new THREE.CylinderGeometry(0.04, 0.05, 1.9, 6));
        const p1 = new THREE.Mesh(pole, wood), p2 = new THREE.Mesh(pole, wood);
        p1.position.set(x, 0.95, z - 1); p2.position.set(x, 0.95, z + 1); g.add(p1, p2);
        laundry(g, x, z, Math.round(p.x * 31 + p.z * 17 + i * 7) >>> 0, TW);
      } else if (k === 3) { for (const sz of [-0.13, 0, 0.13]) { const bench = new THREE.Mesh(M("bnG" + sz, () => trimBox(1.3, 0.07, 0.118, (c, px, py) => c.set(sz ? "#a98860" : "#96764f").multiplyScalar(0.7 + 0.3 * smooth(-0.03, 0.03, py)))), TW); bench.position.set(x, 0.455, z + sz); g.add(bench); }   // 12/22 긴 의자: 통판 → 널 셋(틈) + 다리
        for (const sx of [-0.5, 0.5]) { const l = new THREE.Mesh(M("bnL", () => trimBox(0.08, 0.42, 0.32, (c, px, py) => c.set("#7a5c40").multiplyScalar(0.7 + 0.3 * smooth(-0.21, 0.1, py)))), TW); l.position.set(x + sx, 0.21, z); g.add(l); } }
      else { const bk = new THREE.Mesh(M("bkG", () => new THREE.CylinderGeometry(0.38, 0.3, 0.45, 12, 1, true)), M("bkM", () => stdMat("#b08a52", 0.95, { side: THREE.DoubleSide }))); bk.position.set(x, 0.23, z); g.add(bk); const net = new THREE.Mesh(M("netG", () => new THREE.SphereGeometry(0.32, 8, 6, 0, Math.PI * 2, 0, 1.2)), M("netM", () => stdMat("#5f7a6a", 1))); net.position.set(x, 0.3, z); g.add(net); }
    }
    g.position.set(p.x, p.y - 0.15, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  function lighthouse(p) {
    const g = new THREE.Group();
    const stripe = canvasTex(64, (c, s) => {
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? "#b8423a" : "#eee8dc"; c.fillRect(0, i * s / 4, s, s / 4); }
      for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(70,50,40,${Math.random() * 0.12})`; c.fillRect(Math.random() * s, Math.random() * s, 2, 3 + Math.random() * 6); }
    });
    stripe.wrapT = THREE.RepeatWrapping; stripe.repeat.set(3, 1);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.6, 17, 20, 1), stdMat(0xffffff, 0.8, { map: stripe }));
    tower.position.y = 8.5; g.add(tower);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.6, 1.0, 10), M("stoneTexM", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex() })))); base.position.y = 0.3; g.add(base);
    const gal = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.25, 20), stdMat("#3b3b3d", 0.6, { metalness: 0.4 })); gal.position.y = 17.1; g.add(gal);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), M("rail", () => stdMat("#2f2f31", 0.6))); r.position.set(Math.cos(a) * 2.5, 17.65, Math.sin(a) * 2.5); g.add(r); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.05, 4, 24), M("rail", () => stdMat("#2f2f31", 0.6))); ring.rotation.x = Math.PI / 2; ring.position.y = 18.1; g.add(ring);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.9, 10), new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffcf70", emissiveIntensity: 0.9, roughness: 0.2, transparent: true, opacity: 0.85 }));
    lamp.position.y = 18.3; g.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.6, 10), stdMat("#7c2f2a", 0.6)); cap.position.y = 20.0; g.add(cap);
    g.position.set(p.x, p.y - 0.4, p.z);
    return shadowAll(g);
  }
  function radioTower(p) {
    const g = new THREE.Group();
    const steel = M("steel", () => stdMat("#9aa3a8", 0.5, { metalness: 0.5 }));
    const red = M("tred", () => stdMat("#b8433a", 0.6, { metalness: 0.3 }));
    const Ht = 24, segs = 8;
    const wAt = y => 1.6 - y / Ht * 1.15;
    for (let s = 0; s < segs; s++) {
      const y0 = s * Ht / segs, y1 = (s + 1) * Ht / segs, w0 = wAt(y0), w1 = wAt(y1);
      const mat = s >= segs - 2 && s % 2 === 1 ? red : steel;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4, b = a + Math.PI / 2;
        const P0 = new THREE.Vector3(Math.cos(a) * w0 * 1.41, y0, Math.sin(a) * w0 * 1.41);
        const P1 = new THREE.Vector3(Math.cos(a) * w1 * 1.41, y1, Math.sin(a) * w1 * 1.41);
        const Q1 = new THREE.Vector3(Math.cos(b) * w1 * 1.41, y1, Math.sin(b) * w1 * 1.41);
        for (const [A, B, th] of [[P0, P1, 0.09], [P0, Q1, 0.04]]) {
          const len = A.distanceTo(B);
          const bar = new THREE.Mesh(new THREE.BoxGeometry(th, len, th), mat);
          bar.position.copy(A).add(B).multiplyScalar(0.5);
          bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
          g.add(bar);
        }
      }
    }
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, 1.0), stdMat("#dfe3e4", 0.4, { side: THREE.DoubleSide }));
    dish.rotation.x = -Math.PI / 2.4; dish.position.set(0.6, 18, 0.6); g.add(dish);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4, 5), steel); mast.position.y = Ht + 2; g.add(mast);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: "#ff4030" }));
    light.position.y = Ht + 4.1; light.name = "blink"; g.add(light);
    g.position.set(p.x, p.y - 0.3, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  function pier(p) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 4.1), stdMat(0xffffff, 0.85, { map: plankTex() }));
    // 12/24 '6각 단색 말뚝 + 곧은 막대 밧줄' → 나뭇결 입힌 둥근 말뚝(물때로 아래가 검고, 위는 볕에 바램) + 말뚝마다 감고 늘어진 꼰 밧줄. 자리·굵기 그대로
    const TW = PHOTO_OFF ? M("post", () => stdMat("#5c4632", 0.9)) : trimM(), sg = LOW ? 8 : 10, strip = (u, v) => [Math.round(u * sg) % 2 ? 0.975 : 0.825, v * 5.3];   // 결은 세로(무늬 폭을 두 면마다 접어 씀)
    const deckY = p.y, tone = (c, x, y) => c.set("#8a7459").multiplyScalar(0.42 + 0.58 * smooth(-0.6, 1.0, y) + 0.12 * smooth(1.6, 2.4, y));
    const postGeo = (x, z, r0, r1, y0, y1) => { const q = new THREE.CylinderGeometry(r1, r0, y1 - y0 - 0.03, sg, 1, true), k = new THREE.CylinderGeometry(r1 * 0.8, r1, 0.03, sg, 1); q.translate(x, (y0 + y1) / 2 - 0.015, z); k.translate(x, y1 - 0.015, z); return [q, k].map((t, i) => cg(t, i ? (c, a, b, d) => c.set("#a08a6c").multiplyScalar(0.75 + 0.3 * Math.abs(Math.sin(Math.hypot(a - x, d - z) * 60))) : tone, i ? (u, v) => [0.84 + u * 0.05, v * 0.1] : (u, v) => [strip(u)[0], v * (y1 - y0) / 1.5])); };
    const wood = [];
    for (let s = -1; s < 9; s++) {
      const x = p.x + p.ox * s * 4, z = p.z + p.oz * s * 4;
      const d = deck.clone(); d.position.set(x, p.y - 0.12, z); d.rotation.y = p.rot; g.add(d);
      for (const side of [-1, 1]) {
        wood.push(...postGeo(x + p.oz * side * 1.5, z - p.ox * side * 1.5, 0.18, 0.16, p.y - 7.6, p.y + 0.4));
        if (s >= 0) wood.push(...postGeo(x + p.oz * side * 1.55, z - p.ox * side * 1.55, 0.115, 0.108, p.y, p.y + 1.02));
      }
    }
    { const w = new THREE.Mesh(join(wood), TW); g.add(w); }
    // 밧줄 난간: 말뚝 사이가 살짝 늘어지고, 말뚝에 두 번 감김
    { const ropeT = M("pierRope", () => { const t = canvasTex(64, (c, s) => { c.fillStyle = "#8f7f5e"; c.fillRect(0, 0, s, s); for (let i = -1; i < 5; i++) { const y = i * s / 4; let gr = c.createLinearGradient(0, y, s * 0.12, y + s / 4); gr.addColorStop(0, "#4a3f2b"); gr.addColorStop(0.35, "#b5a27a"); gr.addColorStop(0.65, "#a8966f"); gr.addColorStop(1, "#4a3f2b"); c.fillStyle = gr; c.beginPath(); c.moveTo(0, y); c.lineTo(s, y + s / 4); c.lineTo(s, y + s / 2); c.lineTo(0, y + s / 4); c.fill(); } }); return t; });
      const rm = M("pierRopeM", () => stdMat(0xffffff, 0.92, { map: ropeT })), seg = LOW ? 5 : 9, rs = LOW ? 4 : 6, list = [];
      const at = (s, side, y) => new THREE.Vector3(p.x + p.oz * side * 1.55 + p.ox * s * 4, p.y + y, p.z - p.ox * side * 1.55 + p.oz * s * 4);
      const tube = (pts, r, closed) => { const cv = new THREE.CatmullRomCurve3(pts, !!closed), L = cv.getLength(), q = new THREE.TubeGeometry(cv, closed ? 10 : seg, r, rs, !!closed), U = q.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getY(i), U.getX(i) * L / 0.16); list.push(q.toNonIndexed()); };
      for (const side of [-1, 1]) for (let s = 0; s < 9; s++) {
        if (s < 8) { const a = at(s, side, 0.88), b = at(s + 1, side, 0.88), m1 = at(s + 0.28, side, 0.80), m2 = at(s + 0.72, side, 0.80); tube([a, m1, m2, b], 0.026); }
        else { const a = at(s, side, 0.88); tube([a, at(s + 0.35, side, 0.82), at(s + 1, side, 0.88)], 0.026); }
        if (!LOW) for (const k of [0, 1]) { const c = at(s, side, 0.86 + k * 0.045), ring = []; for (let j = 0; j < 8; j++) ring.push(new THREE.Vector3(c.x + Math.cos(j / 8 * 6.283) * 0.125, c.y + 0.012 * Math.sin(j / 8 * 6.283 + k), c.z + Math.sin(j / 8 * 6.283) * 0.125)); tube(ring, 0.023, true); }
      }
      g.add(new THREE.Mesh(join(list), rm)); }
    // 끝에 매인 작은 배
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.5, 4.6, 8, 1, false, 0, Math.PI), stdMat("#2f6f8a", 0.7, { side: THREE.DoubleSide }));
    hull.rotation.z = Math.PI / 2; hull.rotation.y = 0; hull.position.y = 0.4; boat.add(hull);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 1.5), stdMat("#d9c7a0")); seat.position.y = 0.35; boat.add(seat);
    boat.position.set(p.x + p.ox * 30 + p.oz * 3.2, -0.15, p.z + p.oz * 30 - p.ox * 3.2);
    boat.rotation.y = Math.atan2(p.ox, p.oz) + Math.PI / 2;
    boat.name = "boat";
    if (!PHOTO_OFF) { shadowAll(boat); g.userData.boat = boat; } else g.add(boat);   // 12/24: 새 배로 바꿀 수 있게 따로 둠(build 가 장면에 넣음)
    return shadowAll(g);
  }
  function warehouse(p) {
    const g = new THREE.Group();
    const tin = sheetTex("tingate", 1, 1);   // 12/22 소금창고 벽: 코드로 그린 줄무늬 128칸 → 바랜 푸른 골함석(벗겨진 칠·녹)
    const rm = p.room;   // 12/14: 들어감. 벽 조각 + 열어 둔 미닫이문 + 바닥·천장
    const body = new THREE.Mesh(rm ? roomWallGeo(p) : new THREE.BoxGeometry(p.w, p.h, p.d), stdMat(0xffffff, 0.6, { map: tin, metalness: 0.3, side: rm ? THREE.DoubleSide : THREE.FrontSide }));
    if (!rm) body.position.y = p.h / 2; g.add(body);
    if (rm) {
      const trim = M("trim", () => stdMat("#f4efe4", 0.7)), beam = M("trimWood", () => stdMat("#8c6a48", 0.8)), T = rm.T, iw = p.w - 2 * T, id = p.d - 2 * T;
      roomWindows(g, p, "#f4efe4");
      for (const [x, y, ww, hh] of [[-rm.DW / 2 - 0.06, (rm.LF + rm.LF + rm.DH) / 2, 0.12, rm.DH + 0.1], [rm.DW / 2 + 0.06, (rm.LF + rm.LF + rm.DH) / 2, 0.12, rm.DH + 0.1], [0, rm.LF + rm.DH + 0.07, rm.DW + 0.24, 0.14]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, T + 0.08), M("whTrim", () => stdMat("#3d4a50", 0.6, { metalness: 0.3 }))); t.position.set(x, y, p.d / 2 - T / 2); g.add(t); }
      const floor = new THREE.Mesh(new THREE.BoxGeometry(iw, 0.06, id), M("floorM", () => lit(stdMat(0xffffff, 0.85, { map: plankTex() }), 0.08, 0.1))); floor.position.set(0, rm.LF - 0.03, 0); g.add(floor);
      const ceil = new THREE.Mesh(new THREE.BoxGeometry(iw, 0.06, id), beam); ceil.position.set(0, p.h - 0.03, 0); g.add(ceil);
      const base = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.2, 0.5, p.d + 0.2), M("stoneTexM", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex() })))); base.position.y = 0.2; g.add(base);
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.6), M("stoneTexM", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex() })))); step.position.set(0, 0.09, p.d / 2 + 0.35); g.add(step);
    }
    const roofG = new THREE.Group(); roofG.position.y = p.h; g.add(roofG);
    gableRoof(roofG, p.w, p.d, 0.5, 1.6, M("roofSlateM", () => lit(stdMat("#ffffff", 0.92, { map: sheetTex("slate", 3.6, 1.7) }), 0.06, 0.2)), null, M("whTrim", () => stdMat("#3d4a50", 0.6, { metalness: 0.3 })));
    const gsh = new THREE.Shape(); gsh.moveTo(-p.d / 2, 0); gsh.lineTo(0, 1.5); gsh.lineTo(p.d / 2, 0);
    for (const sx of [-1, 1]) { const gsg = new THREE.ShapeGeometry(gsh); { const U = gsg.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) / WALL_TILE + 0.5, (U.getY(i) + p.h) / WALL_TILE); } const gm = new THREE.Mesh(gsg, M("whGable", () => stdMat("#ffffff", 0.6, { map: tin, metalness: 0.2, side: THREE.DoubleSide }))); gm.rotation.y = Math.PI / 2; gm.position.set(sx * p.w / 2, p.h, 0); g.add(gm); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.1), stdMat("#3d4a50", 0.6, { metalness: 0.3 })); door.position.set(rm ? -rm.DW / 2 - 1.75 : 0, 1.6 + (rm ? 0.05 : 0), p.d / 2 + 0.05 + (rm ? 0.06 : 0)); g.add(door);   // 들어가는 창고: 미닫이문을 왼쪽으로 열어 둠
    // 간판(우리 이름)
    const sText = (c, s) => { c.save(); c.scale(1, 2.6 / 0.9); c.globalAlpha = 0.82; c.fillStyle = "#22404f"; c.font = `800 ${s * 0.2}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("소금창고", s / 2, s / 2 / (2.6 / 0.9)); c.restore(); };   // 글자가 판 비율(2.6×0.9m)에서 바르게 보이게
    const sign = canvasTex(256, (c, s) => { c.fillStyle = "#dcdad2"; c.fillRect(0, 0, s, s); sText(c, s); });
    if (typeof Image !== "undefined" && !PHOTO_OFF) { const im = new Image(); im.onload = () => { const s = sign.image.width, c = sign.image.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, s, s); sText(c, s); c.globalCompositeOperation = "multiply"; c.drawImage(im, 0, 0, s, s); c.globalCompositeOperation = "source-over"; sign.needsUpdate = true; }; im.src = "tex/town/signplate_512.jpg?v=1"; }   // 12/22 낡은 함석 간판(BK·GPT 그림): 글자 위에 벗겨짐·녹물이 겹침
    sign.wrapS = sign.wrapT = THREE.ClampToEdgeWrapping;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), stdMat(0xffffff, 0.8, { map: sign })); sg.position.set(0, p.h - 0.72, p.d / 2 + 0.11); g.add(sg);
    g.position.set(p.x, p.y - 0.2, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  function rockMesh(seed, s, col) {
    const m = new THREE.Mesh(rockGeo(seed), rockMaterial());
    m.scale.setScalar(s);
    return m;
  }
  function cave(p) {
    const g = new THREE.Group();
    const fx = Math.cos(p.rot), fz = -Math.sin(p.rot);
    for (const s of [-1, 1]) {
      const r = rockMesh(40 + s, 1, 0); r.scale.set(2.2, 4.5, 2.2); r.position.set(fx * s * 3.4, -0.7, fz * s * 3.4); g.add(r);
    }
    const top = rockMesh(45, 1, 0); top.scale.set(5.8, 1.8, 3.2); top.rotation.y = -p.rot; top.position.set(0, 5.2, 0); g.add(top);
    const top2 = rockMesh(47, 1, 0); top2.scale.set(4, 2.4, 3.5); top2.rotation.y = -p.rot + 0.5; top2.position.set(-fz * 3, 4.2, fx * 3); g.add(top2);
    const back = rockMesh(49, 1, 0); back.scale.set(4.5, 5.8, 3); back.position.set(-fz * 6.5, -0.2, fx * 6.5); back.rotation.y = p.rot; g.add(back);
    g.position.set(p.x, p.y, p.z);
    return shadowAll(g);
  }
  function well(p) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 1.0, 14, 1, true), M("stoneTexM2", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex(), side: THREE.DoubleSide })))); ring.position.y = 0.5; g.add(ring);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.0, 14), new THREE.MeshBasicMaterial({ color: "#0d3340" })); water.rotation.x = -Math.PI / 2; water.position.y = 0.3; g.add(water);
    for (const s of [-1, 1]) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), M("post", () => stdMat("#5c4632", 0.9))); po.position.set(s * 1.05, 1.1, 0); g.add(po); }
    const rf = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.9, 4), M("wellRoof", () => stdMat("#c98a66", 0.8, { map: roofTex("tile") }))); rf.rotation.y = Math.PI / 4; rf.position.y = 2.6; g.add(rf);
    g.position.set(p.x, p.y, p.z);
    return shadowAll(g);
  }
  function rack(p) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 0.1), M("post", () => stdMat("#5c4632", 0.9))); po.position.set(s * 1.4, 0.85, 0); g.add(po); }
    const net = canvasTex(64, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = "rgba(60,70,60,0.9)"; c.lineWidth = 2; for (let i = 0; i <= s; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, s); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(s, i); c.stroke(); } });
    net.repeat.set(3, 1.5);
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.3), new THREE.MeshStandardMaterial({ map: net, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, forceSinglePass: true, roughness: 1 }));
    nm.position.y = 0.95; g.add(nm);
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }

  // ───────── 새 장소(12/13 섬 1.7배): 돌깨는 골 기중기 틀 · 구름재 관측동 · 바람 기둥 ─────────
  function gantry(p) {
    const g = new THREE.Group(), wood = M("post", () => stdMat("#5c4632", 0.9)), steel = M("steel", () => stdMat("#9aa3a8", 0.5, { metalness: 0.5 }));
    for (const s of [-1, 1]) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.6, 0.5), wood); po.position.set(s * 3.4, 3.1, 0); g.add(po);
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.18), wood); br.position.set(s * 2.75, 5.3, 0); br.rotation.z = s * 0.75; g.add(br); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.45, 0.5), wood); beam.position.y = 6.3; g.add(beam);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 4), steel); chain.position.set(0.8, 4.9, 0); g.add(chain);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 4, 8, 4.4), steel); hook.position.set(0.8, 3.5, 0); g.add(hook);
    const blk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.0), M("stoneTexM", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex() })))); blk.position.set(0.8, 2.75, 0); g.add(blk);
    g.position.set(p.x, p.y - 0.2, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  function obsDome(p) {
    const g = new THREE.Group();
    const wallM = M("wallM#e9e4d8plaster", () => lit(stdMat(0xffffff, 0.9, { map: wallTex("#e9e4d8", "plaster"), side: THREE.DoubleSide }), 0.07, 0.15));
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 3.4, 20), wallM); base.position.y = 1.7; g.add(base); { const U = base.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 9, U.getY(i) * 3.4 / WALL_TILE); }   // 둘레 20m 에 무늬 9장
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M("domeM", () => stdMat("#d8dde0", 0.35, { metalness: 0.45 }))); dome.position.y = 3.4; g.add(dome);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 3.3), M("inside", () => new THREE.MeshBasicMaterial({ color: "#14100c" }))); slit.position.set(0, 5.6, 1.4); slit.rotation.x = 0.55; g.add(slit);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.25, 20), M("trimWood", () => stdMat("#8c6a48", 0.8))); ring.position.y = 3.45; g.add(ring);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.12), M("inside", () => new THREE.MeshBasicMaterial({ color: "#14100c" }))); door.position.set(0, 1.05, 3.22); g.add(door);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.7), M("stoneTexM", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex() })))); step.position.set(0, 0.1, 3.5); g.add(step);
    g.position.set(p.x, p.y - 0.15, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  function weatherMast(p) {
    const g = new THREE.Group(), steel = M("steel", () => stdMat("#9aa3a8", 0.5, { metalness: 0.5 })), red = M("tred", () => stdMat("#b8433a", 0.6, { metalness: 0.3 }));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 9, 6), steel); pole.position.y = 4.5; g.add(pole);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.04), steel); arm.position.set(Math.cos(a) * 0.45, 8.6, Math.sin(a) * 0.45); arm.rotation.y = -a; g.add(arm);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), red); cup.position.set(Math.cos(a) * 0.9, 8.6, Math.sin(a) * 0.9); cup.rotation.z = Math.PI / 2; g.add(cup); }
    const vane = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.04), red); vane.position.set(0.5, 7.8, 0); g.add(vane);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 7, 3), steel); w.position.set(s * 1.4, 3.4, t * 1.4); w.rotation.set(t * 0.42, 0, -s * 0.42); g.add(w); }
    g.position.set(p.x, p.y - 0.2, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  // 귤나무(12/22 블라인드 '단색 저폴리 잎 덩어리 + 주황 점이 야자·덤불 옆에서 튐'): 낮게 갈라지는 줄기·가지 + 어두운 속심 덩어리(가림 그대로) + 겉을 덮는 잎 무리 카드(덤불과 같은 무늬 treeTex) + 잎 사이에 반쯤 묻힌 둥근 귤.
  //  전체 크기는 예전 그대로(잎 가운데 높이 1.45·반지름 ~1·높이 0.7~2.3) → 가림선·사진기 밀어내기(crowns) 그대로. InstancedMesh 하나 그대로(재질만 잎 카드 재질 citrusMat).
  //  무늬 왼쪽 반(막힌 회색 얼룩 × 재질 2배 ≈ 0.55) = 줄기·속심·열매 → 줄기·열매는 꼭짓점 색을 K 배 올려 둠. 오른쪽 반 = 잎 무리 카드(한 장, 재질 양면).
  //  삼각형: PC 824 → 1060(줄기 28 + 가지 32 + 속심 100 + 귤 10알 560 + 카드 170장 340), 폰 284 → 364(10 + 18 + 80 + 귤 6알 120 + 카드 68장 136)
  function citrusGeo(lite) {
    const R = ISLE_SIM.rng(17), V = THREE.Vector3, parts = [], K = 1.8, up = new V(0, 1, 0);
    const bark = (c, x, y, z) => c.set("#7a5a3c").multiplyScalar((0.55 + 0.5 * smooth(-0.1, 1.0, y)) * (0.82 + 0.3 * Math.abs(Math.sin(Math.atan2(z, x) * 4 + y * 3.1))) * K);
    const limb = (ax, ay, az, bx, by, bz, r0, r1, seg) => { const A = new V(ax, ay, az), B = new V(bx, by, bz), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), seg, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, B.clone().sub(A).normalize())); g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); parts.push(cg(g, bark, (u, v) => [LU.bark[0] + (1 - Math.abs(u * 2 - 1)) * (LU.bark[1] - LU.bark[0]), 20.1 + v * 0.14])); };
    // 잎 덩어리(가운데 x·y·z, 반지름): 셋이 둘레, 하나가 위, PC 는 하나 더
    const lumps = [[0.42, 1.38, 0.1, 0.55], [-0.3, 1.42, 0.36, 0.56], [-0.16, 1.36, -0.44, 0.54], [0.05, 1.78, -0.02, 0.52], [0.3, 1.5, -0.4, 0.42]].slice(0, lite ? 4 : 5), SY = 0.8;
    if (lite) limb(0, -0.12, 0, 0, 0.62, 0, 0.15, 0.11, 5);
    else { limb(0, -0.12, 0, 0.04, 0.3, 0.02, 0.155, 0.125, 7); limb(0.04, 0.3, 0.02, 0, 0.64, 0, 0.125, 0.105, 7); }
    lumps.forEach(([x, y, z, r], i) => { if (i === 3 || (lite && i > 2)) return; limb(0, 0.58, 0, x * 0.62, y - 0.26, z * 0.62, 0.075, 0.04, lite ? 3 : 4); });   // 낮게 갈라진 가지(잎 밑으로 보임)
    const cols = ["#3f6636", "#4a743a", "#395d33", "#557e3f", "#608746"].map(h => new THREE.Color(h)), young = new THREE.Color("#839c52");
    // 속심: 잎보다 확실히 어두운 덩어리(틈으로만 보임). 빛 법선은 나무 가운데에서 바깥쪽(각이 안 보임)
    const cores = lumps.map(([x, y, z, r], i) => { let g = new THREE.IcosahedronGeometry(r * 0.72, 0); jitter(g, 0.08, 170 + i); g.scale(1, SY, 1); g.translate(x, y, z); g = cg(g, (c, vx, vy) => c.copy(cols[i % 5]).multiplyScalar(0.44 + 0.26 * smooth(0.8, 2.2, vy))); return coreUV(g, R); });   // 12/23 잎 바닥 무늬
    cores.forEach(g => { const P = g.attributes.position, N = g.attributes.normal, d = new V(); for (let j = 0; j < P.count; j++) { d.set(P.getX(j) * 0.7, P.getY(j) - 1.35 + 0.75, P.getZ(j) * 0.7).normalize(); N.setXYZ(j, d.x, d.y, d.z); } parts.push(g); });
    const inside = (px, py, pz, skip, k) => lumps.some(([x, y, z, r], i) => i !== skip && Math.hypot(px - x, (py - y) / SY, pz - z) < r * k);
    // 잎 무리 카드: 반은 덩어리 겉에 눕고(잎 면이 보임) 반은 밖으로 솟음(둥근 윤곽을 깸). 다른 덩어리 속에 묻히는 자리는 버림(다 겉에서 보이게)
    const LC = cardSet(), d = new V(), t = new V(), c0 = new V(), fa = new V(), cc = new THREE.Color();
    const total = lite ? 68 : 170, lie = Math.round(total * 0.58), wsum = lumps.reduce((s, l) => s + l[3] * l[3], 0); let made = 0;
    const put = (i, out) => {   // d = 덩어리 가운데에서 본 방향(미리 넣어 둠)
      const [x, y, z, r] = lumps[i], j = made, k = r * (out ? 0.98 + R() * 0.2 : 0.86 + R() * 0.14), hs = (lite ? 0.3 : 0.19) * (out ? 1 : 1.12) + R() * 0.13;
      c0.set(x + d.x * k, y + d.y * k * SY, z + d.z * k); if (inside(c0.x, c0.y, c0.z, i, 0.82)) return;
      t.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize();
      if (out) fa.copy(t).addScaledVector(d, (R() - 0.5) * 0.7).normalize(); else fa.copy(d).addScaledVector(t, 0.2 + R() * 0.45).normalize();
      cc.copy(cols[(i + j) % 5]).multiplyScalar(0.86 + R() * 0.28); if (R() < 0.12) cc.lerp(young, 0.45);
      LC.add(c0, fa, t, hs, 0, j % 5 === 0 ? 0 : 2, (q, c) => { const o = Math.hypot(q.x - x, (q.y - y) / SY, q.z - z) / r; c.copy(cc).multiplyScalar((0.56 + 0.56 * smooth(0.75, 2.25, q.y)) * (0.66 + 0.40 * smooth(0.75, 1.3, o))); },
        (q, n) => n.set(q.x * 0.7, q.y - 1.35 + 0.75, q.z * 0.7), out ? 0.35 : 0.2);   // 위쪽으로 기운 법선(덤불처럼 위에서 받는 빛, 아래·속은 꼭짓점 색으로 어둡게)
      made++;
    };
    const fib = (j, n, tw) => { const yy = 1 - 1.9 * (j + 0.5) / n, ang = j * 2.39996 + tw, rr = Math.sqrt(Math.max(0, 1 - yy * yy)); d.set(Math.cos(ang) * rr, yy, Math.sin(ang) * rr); };
    lumps.forEach(([x, y, z, r], i) => {   // 눕는 카드: 덩어리 겉(다른 덩어리에 안 묻힌 곳)에 고르게(빈 데로 속심이 통째로 보이지 않게)
      const want = i === lumps.length - 1 ? lie - made : Math.round(lie * r * r / wsum), end = made + want; let ok = 0;
      for (let j = 0; j < 120; j++) { fib(j, 120, 0); if (!inside(x + d.x * r * 0.93, y + d.y * r * 0.93 * SY, z + d.z * r * 0.93, i, 0.82)) ok++; }
      const n = Math.max(want, Math.round(want * 120 / Math.max(1, ok)));
      for (let j = 0; j < n && made < end; j++) { fib(j, n, R() * 0.4); put(i, false); } });
    for (let tries = 0; made < total && tries < 4000; tries++) { const yy = -0.85 + R() * 1.85, az = R() * 6.283, rr = Math.sqrt(Math.max(0, 1 - yy * yy)); d.set(Math.cos(az) * rr, yy, Math.sin(az) * rr); put(tries % lumps.length, true); }   // 솟는 카드: 나머지 장수만큼
    parts.push(LC.geo());
    // 귤: 작고 둥근 알(위는 밝고 아래·나무 쪽은 짙게, 알마다 익은 정도가 다름, 꼭지 쪽은 풀빛)이 덩어리 겉 아래쪽 잎 사이에 반쯤 묻힘
    const ripe = new THREE.Color("#dc8428"), deep = new THREE.Color("#9a4a1b"), green = new THREE.Color("#8f9c3a"), stem = new THREE.Color("#4d5a26");
    for (let i = 0, tries = 0, nF = lite ? 6 : 10; i < nF && tries < 200; tries++) {
      const [x, y, z, r] = lumps[(i + tries) % lumps.length], yy = -0.6 + R() * 0.95, az = R() * 6.283, rr = Math.sqrt(1 - yy * yy), rad = (lite ? 0.07 : 0.064) + R() * 0.018, un = R() < 0.25 ? 0.5 : R() * 0.12;   // 넷 중 하나는 덜 익은 알
      const fx = x + Math.cos(az) * rr * r * 1.2, fy = y + yy * r * SY * 1.18 - 0.03, fz = z + Math.sin(az) * rr * r * 1.2;   // 12/23 새 잎이 커져 열매가 묻힘 → 조금 바깥으로
      if (inside(fx, fy, fz, -1, 0.97) || Math.hypot(fx, fz) < 0.45) continue;
      const g = lite ? new THREE.IcosahedronGeometry(rad, 0) : new THREE.SphereGeometry(rad, 7, 5), ox = fx, oz = fz, ol = Math.hypot(ox, oz) || 1, u0 = LU.flat, v0 = 20 + R();
      g.scale(1, 0.9, 1); g.translate(fx, fy, fz);
      const f = cg(g, (c, vx, vy, vz) => { const h = (vy - fy) / (rad * 0.9), k = smooth(-1, 0.9, h), o = ((vx - fx) * ox + (vz - fz) * oz) / (ol * rad);
        c.copy(deep).lerp(ripe, k).lerp(green, un).multiplyScalar((0.8 + 0.2 * Math.max(-1, Math.min(1, o))) * 1.35); if (!lite && h > 0.97) c.lerp(stem, 0.75); }, () => [u0, v0]);
      const P = f.attributes.position, N = f.attributes.normal; for (let j = 0; j < P.count; j++) { d.set(P.getX(j) - fx, (P.getY(j) - fy) / 0.9, P.getZ(j) - fz).normalize(); N.setXYZ(j, d.x, d.y, d.z); }
      parts.push(f); i++;
    }
    return join(parts);
  }
  function baleGeo() { const g = new THREE.CylinderGeometry(0.75, 0.75, 1.2, 14); g.rotateZ(Math.PI / 2); g.translate(0, 0.72, 0); return cg(g, "#d8bf6a"); }

  // ───────── 우리 총 색: 나무·금속 재질을 무기마다 우리 도장으로 바꿈(실총 그대로 읽히지 않게) ─────────
  const PAINT = {
    pistol: { wood: "#2f3a40", metal: "#c9b27a" },
    smg: { wood: "#e0803a", metal: "#30363c" },
    rifle: { wood: "#2f7a72", metal: "#d8c9a0" },
    carbine: { wood: "#c8b48a", metal: "#3b4a3e" },
    shotgun: { wood: "#8a3b2e", metal: "#e6e0d0" },
    sniper: { wood: "#3c5a78", metal: "#b9bfc4" },
    revolver: { wood: "#9b6a4e", metal: "#d8d2c4" },
    battle: { wood: "#5b7f78", metal: "#3a3f43" },
    marksman: { wood: "#a98f63", metal: "#33383a" },
    lmg: { wood: "#4c5a44", metal: "#3d4246" },
    autopistol: { wood: "#3a3532", metal: "#8f9a9c" },
    twin: { wood: "#7a4a30", metal: "#b8b0a0" },
  };
  function paintGun(root, wid) {
    const P = PAINT[wid]; if (!P) return;
    const wood = M("pw" + wid, () => stdMat(P.wood, 0.55, { metalness: 0.1 }));
    const metal = M("pm" + wid, () => stdMat(P.metal, 0.4, { metalness: 0.5 }));
    root.traverse(o => {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
      const hx = o.material.color ? o.material.color.getHex() : 0;
      if (hx === 0x5a3720 || hx === 0x3c2416) o.material = wood;
      else if (hx === 0x5b626c) o.material = metal;
    });
  }
  // 소총 '파도'에 우리 부품: 위 손잡이 고리 + 총구 물결 덮개
  function addRifleParts(root, len) {
    const g = new THREE.Group();
    const teal = M("rp1", () => stdMat("#3fd0c4", 0.4, { metalness: 0.3, emissive: "#0d4a46", emissiveIntensity: 0.4 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035 * len / 0.86, 0.008, 6, 14), teal); ring.position.set(0, 0.07, -len * 0.05); g.add(ring);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.07, 10), teal); cap.rotation.x = Math.PI / 2; cap.position.set(0, 0.025, -len * 0.5); g.add(cap);
    root.add(g);
    return g;
  }

  // ───────── 물건 받침대 ─────────
  const AMMO_COL = { light: "#e0b24a", heavy: "#5aa0d8", shell: "#d0553c", arrow: "#c9a873" };
  let _glowDisc = null;
  function glowDiscTex() {   // 가운데 밝고 바깥으로 사라지는 원(받침 둘레 빛)
    if (_glowDisc) return _glowDisc;
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.3, "rgba(255,255,255,0.6)"); gr.addColorStop(0.62, "rgba(255,255,255,0.16)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _glowDisc = new THREE.CanvasTexture(c); _glowDisc.colorSpace = THREE.SRGBColorSpace; return _glowDisc;
  }
  // 12/21 BK '혼자 할 때 곳곳의 물건 사실감': 떠서 도는 물건 + 육각 받침 → 땅에 실제 크기로 놓인 물건 + 밑 그늘(접지 그림자) + 옅은 등급 빛.
  //  물건 모양은 island.js restylePickup 이 종류마다 한 번 만든 본을 복사해 넣음(여기선 빈 묶음). 그늘·빛 원·빛기둥은 island.js 가 모아서 한 번에 그림
  let _blobDisc = null;
  function blobDiscTex() {   // 접지 그늘: 가운데 짙고 가장자리로 사라지는 흰 원(색은 인스턴스 색 = 검정)
    if (_blobDisc) return _blobDisc;
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,0.85)"); gr.addColorStop(0.45, "rgba(255,255,255,0.6)"); gr.addColorStop(0.8, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _blobDisc = new THREE.CanvasTexture(c); _blobDisc.colorSpace = THREE.SRGBColorSpace; return _blobDisc;
  }
  function pickupMesh(p) {
    const S = ISLE_SIM, g = new THREE.Group();
    const tierCol = p.kind === "weapon" ? S.TIERS[p.tier || 0].color : p.kind === "ammo" ? AMMO_COL[p.ammo] : p.kind === "vest" ? "#7fb2ff" : p.kind === "bandage" ? "#9be8c8" : p.kind === "smoke" ? "#cfd8e2" : "#ffd36b";
    // 접지 그늘(물건 크기에 맞춰 island.js 가 늘림)
    const ped = new THREE.Mesh(M("pickBlobGeo", () => { const q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); return q; }), M("pickBlobMat", () => new THREE.MeshBasicMaterial({ color: "#000000", map: blobDiscTex(), transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 })));
    ped.position.y = 0.05; ped.renderOrder = 1; g.add(ped);   // 땅 그물(삼각형)과 높이 함수의 몇 cm 차이에 묻히지 않게 살짝 띄움
    // 바닥에 옅게 번지는 등급 빛 원(무기는 조금 더 크게) — r3 '디버그 표시 같음' 이후 각진 테두리 없이
    const ringMat = new THREE.MeshBasicMaterial({ color: tierCol, map: glowDiscTex(), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const ring = new THREE.Mesh(M("pedGlow", () => { const q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); return q; }), ringMat); ring.position.y = 0.055; ring.renderOrder = 1;
    ring.scale.setScalar(p.kind === "weapon" ? 1.3 : 0.95); g.add(ring);
    // 빛기둥: 가늘고 옅게(가까이 오면 사라짐, island.js updatePickups)
    const beamMat = new THREE.MeshBasicMaterial({ color: tierCol, transparent: true, opacity: p.kind === "weapon" ? 0.32 : 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(M("beamGeo", () => { const b = new THREE.CylinderGeometry(0.025, 0.04, 1, 6, 1, true); b.translate(0, 0.5, 0); return b; }), beamMat);
    beam.scale.set(1, p.kind === "weapon" ? 3.6 : 1.5, 1); beam.position.y = 0.05; g.add(beam);
    const item = new THREE.Group(); g.add(item);
    g.position.set(p.x, p.y, p.z);
    g.userData = { item, beam, ring, ped, rim: null, phase: Math.random() * 6 };
    return g;
  }

  // 한 묶음(줍는 물건 등) 안의 메시를 재질마다 하나로 합침: 총 한 자루가 조각 10여 개 → 재질 수만큼(12/13 폰 렉). 묶음 자체의 돌기·흔들림은 그대로
  function mergeByMat(grp) {
    if (!grp) return grp;
    grp.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert(), buckets = new Map(), gone = [], mm = new THREE.Matrix4();
    grp.traverse(c => {
      if (!c.isMesh || c.isInstancedMesh || c.isSkinnedMesh || Array.isArray(c.material) || c.morphTargetInfluences || !c.visible) return;
      for (let q = c.parent; q && q !== grp; q = q.parent) if (!q.visible) return;
      let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv" && !(k === "color" && c.material.vertexColors)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(mm.multiplyMatrices(inv, c.matrixWorld));
      const key = c.material.uuid + "|" + Object.keys(g.attributes).sort().join(",") + "|" + c.castShadow;
      let b = buckets.get(key); if (!b) buckets.set(key, b = { mat: c.material, list: [], cast: c.castShadow, recv: c.receiveShadow, order: c.renderOrder });
      b.list.push(g); gone.push(c);
    });
    if (gone.length <= buckets.size) return grp;   // 줄 것이 없음
    for (const c of gone) c.parent.remove(c);
    for (const b of buckets.values()) {
      const geo = b.list.length > 1 ? join(b.list) : b.list[0]; if (!geo) continue;
      const m = new THREE.Mesh(geo, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.renderOrder = b.order; grp.add(m);
    }
    return grp;
  }

  // ───────── 밀물 벽: 땅을 따라 선 반투명 청록 막(높이 12m, 위로 갈수록 투명) + 발치 빛 선·거품 한 줄 ─────────
  const ZONE_U = { value: null };   // 지형이 읽음: 경계 밖 땅을 물색으로 덮기
  function makeZoneWall(world) {
    const SEG = 384, HGT = 12, HALF = 1.1;
    const mk = (vs, fs) => {
      const pos = new Float32Array((SEG + 1) * 2 * 3), uv = new Float32Array((SEG + 1) * 2 * 2), idx = [];
      for (let i = 0; i <= SEG; i++) { uv.set([i / SEG, 0, i / SEG, 1], i * 4); if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { uTime: { value: 0 }, uR: { value: 100 } },
        vertexShader: "varying vec2 vUv; varying vec3 vWp; void main(){ vUv = uv; vWp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: fs });
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; return m;
    };
    const wall = mk(null, `varying vec2 vUv; varying vec3 vWp; uniform float uTime, uR;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float y = vUv.y, xm = vUv.x * uR * 6.2831;
        float rip = n(vec2(xm * 0.35, y * 5.0 - uTime * 0.5));                  // 아주 옅은 물결 무늬
        // 12/23 10차 채점 '형광 하늘색 판이 건물을 자른다': 물빛을 바다 회청으로 낮추고 위로 빨리 옅어지게, 멀리서는 더 옅게(경계선은 땅의 띠가 알려 줌). 가까이 가면 진해짐
        float nearK = 1.0 - smoothstep(10.0, 55.0, distance(cameraPosition, vWp));
        float a = pow(1.0 - y, 2.4) * mix(0.20, 0.38, nearK) + (rip - 0.5) * 0.10 * pow(1.0 - y, 2.0);
        vec3 c = mix(vec3(0.10, 0.34, 0.40), vec3(0.58, 0.72, 0.74), y * 0.6 + rip * 0.35);
        gl_FragColor = vec4(c, clamp(a, 0.0, 0.6));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`);
    wall.renderOrder = 5;
    const band = mk(null, `varying vec2 vUv; uniform float uTime, uR;
      void main(){
        float d = (vUv.y - 0.5) * ${(HALF * 2).toFixed(2)};                     // 안쪽(-) ~ 바깥(+) 거리(m)
        float xm = vUv.x * uR * 6.2831;
        float core = smoothstep(0.32, 0.26, abs(d));                            // 0.6m 굵은 청록 선
        float foam = smoothstep(0.16, 0.08, abs(d + 0.46 + sin(xm * 1.7 + uTime * 2.0) * 0.05)) * (0.7 + 0.3 * sin(xm * 6.0 - uTime * 3.0));   // 안쪽 흰 거품 한 줄
        float glow = pow(max(0.0, 1.0 - abs(d) / ${HALF.toFixed(2)}), 2.0) * 0.35;
        vec3 c = mix(vec3(0.16, 0.66, 0.68), vec3(1.0), clamp(foam, 0.0, 1.0));
        float a = max(max(core * 0.86, foam * 0.92), glow);
        gl_FragColor = vec4(c * 1.1, clamp(a, 0.0, 0.97));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`);
    // 12/15 밤 BK(듀오 화면): 나무 줄기 위에 짧은 청록 가로줄이 떠 보임 = 이 띠. polygonOffsetFactor 는 비스듬히 보이는 면일수록
    //  깊이를 크게 당겨서, 멀리 언덕 비탈에 눕힌 띠가 앞 나무를 뚫고 한두 줄 픽셀로 새어 나왔다 → 기울기 몫은 0, 고정 몫만 조금(땅에서 0.16m 띄움은 그대로)
    band.material.polygonOffset = true; band.material.polygonOffsetFactor = 0; band.material.polygonOffsetUnits = -4; band.renderOrder = 4;
    let lastR = -1, lastX = 1e9, lastZ = 1e9;
    const update = (t, z) => {
      wall.material.uniforms.uTime.value = band.material.uniforms.uTime.value = t;
      wall.material.uniforms.uR.value = band.material.uniforms.uR.value = z.r;
      if (ZONE_U.value) ZONE_U.value.set(z.x, z.z, z.r);
      if (Math.abs(z.r - lastR) < 0.05 && Math.abs(z.x - lastX) < 0.05 && Math.abs(z.z - lastZ) < 0.05) return;
      lastR = z.r; lastX = z.x; lastZ = z.z;
      const pw = wall.geometry.attributes.position.array, pb = band.geometry.attributes.position.array;
      for (let i = 0; i <= SEG; i++) {
        const a = i / SEG * Math.PI * 2, c = Math.cos(a), s2 = Math.sin(a), r = Math.max(0.1, z.r);
        const g0 = Math.max(0.02, ISLE_SIM.heightAt(world, z.x + c * r, z.z + s2 * r));
        pw.set([z.x + c * r, g0 - 0.3, z.z + s2 * r, z.x + c * r, g0 + HGT, z.z + s2 * r], i * 6);
        for (let k = 0; k < 2; k++) { const rr = Math.max(0.1, z.r + (k ? HALF : -HALF)), x = z.x + c * rr, zz = z.z + s2 * rr; pb.set([x, Math.max(0.05, ISLE_SIM.heightAt(world, x, zz) + 0.16), zz], (i * 2 + k) * 3); }
      }
      wall.geometry.attributes.position.needsUpdate = band.geometry.attributes.position.needsUpdate = true;
    };
    return { wall, band, update };
  }

  // ───────── 먼 섬 윤곽 두 겹 + 수평선 안개 두 겹(거리감) ─────────
  function farScene(world, V, opts = {}) {
    const g = new THREE.Group(), R = ISLE_SIM.rng(world.seed + 900), pos = [], col = [], idx = [], nz = ISLE_SIM.makeNoise(world.seed + 901);
    const sL = Math.hypot(V.sun[0], V.sun[1], V.sun[2]) || 1, sn = V.sun.map(c => c / sL);
    const haze = new THREE.Color(V.far[0]), base = new THREE.Color("#3f6068").lerp(haze, V === VARIANTS.day ? 0 : 0.25);
    for (let k = 0; k < 11; k++) {
      const far = k % 2, dist = far ? 1080 + R() * 220 : 680 + R() * 140, ang = k / 11 * 6.283 + R() * 0.4;
      const W = (far ? 420 : 220) + R() * 280, Hh = (far ? 90 : 38) + R() * (far ? 90 : 50);
      const top = base.clone().lerp(haze, far ? 0.74 : 0.42), foot = base.clone().lerp(haze, far ? 0.93 : 0.74);
      // 12/23 블라인드 '납작한 산 그림': 능선·골짜기가 있는 낮은 돋을새김으로 만들고 해 쪽 면은 밝게, 골은 어둡게(칠은 꼭짓점 색 한 번, 그리기 1회 그대로)
      const p1 = R() * 6, p2 = R() * 6, p3 = R() * 50, Mn = opts.mobile ? 40 : 72, Rn = opts.mobile ? 6 : 10, v0 = pos.length / 3, P = [];
      const ca = Math.cos(ang), sa = Math.sin(ang);
      for (let i = 0; i <= Mn; i++) {
        const t = i / Mn, off = (t - 0.5) * W, env = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.8);
        const rd = 1 - Math.abs(nz.n2(t * 5.5 + p3, k * 3.1)) * 1.1, sm = nz.n2(t * 21 + p3, k * 7.7);
        const hh = Hh * env * Math.max(0.12, 0.5 + 0.2 * Math.sin(t * 7 + p1) + 0.34 * rd + 0.05 * Math.sin(t * 17 + p2) + 0.07 * sm);
        for (let r = 0; r <= Rn; r++) {
          const q = r / Rn, gul = nz.n2(t * 13 + p3 + q * 0.9, q * 1.6 + k * 5), gu2 = nz.n2(t * 34 + p3, q * 4 + k * 2);
          const dep = (1 - q) * Hh * 1.15 + (gul * 0.34 + gu2 * 0.12) * Hh * Math.sin(Math.PI * Math.min(1, q * 1.05)) * env, D2 = dist - dep;
          P.push(ca * D2 - sa * off, -2 + (hh + 2) * Math.pow(q, 1.12), sa * D2 + ca * off);
        }
      }
      const at = (i, r) => { const o = (Math.min(Mn, Math.max(0, i)) * (Rn + 1) + Math.min(Rn, Math.max(0, r))) * 3; return [P[o], P[o + 1], P[o + 2]]; };
      for (let i = 0; i <= Mn; i++) for (let r = 0; r <= Rn; r++) {
        const a = at(i - 1, r), b = at(i + 1, r), c = at(i, r - 1), d = at(i, r + 1), o = at(i, r);
        let nx = (b[1] - a[1]) * (d[2] - c[2]) - (b[2] - a[2]) * (d[1] - c[1]), ny = (b[2] - a[2]) * (d[0] - c[0]) - (b[0] - a[0]) * (d[2] - c[2]), nw = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
        const L = Math.hypot(nx, ny, nw) || 1; nx /= L; ny /= L; nw /= L;
        if (nx * -ca + nw * -sa < 0) { nx = -nx; ny = -ny; nw = -nw; }   // 늘 섬 쪽(보는 쪽)을 향하게
        const li = Math.max(-1, Math.min(1, nx * sn[0] + ny * sn[1] + nw * sn[2])), q = r / Rn, am = far ? 0.10 : 0.24;
        const cc = foot.clone().lerp(top, Math.pow(q, 0.8)), f = 1 + am * (li - 0.25) * (0.35 + 0.65 * q) + (far ? 0.012 : 0.035) * nz.n2(i * 0.9, r * 1.7 + k * 9);
        pos.push(o[0], o[1], o[2]); col.push(cc.r * f, cc.g * f, cc.b * f);
        if (i < Mn && r < Rn) { const u = v0 + i * (Rn + 1) + r; idx.push(u, u + Rn + 1, u + Rn + 2, u, u + Rn + 2, u + 1); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    const isles = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
    isles.frustumCulled = false; isles.visible = !!V.far[1]; g.add(isles);   // 비안개: 먼 섬은 안개에 묻혀 안 그림(빗줄기 그리기 1회와 맞바꿈)
    const grad = M("hazeTex", () => { const t = canvasTex(64, (c, s) => { const gr = c.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,1)"); c.clearRect(0, 0, s, s); c.fillStyle = gr; c.fillRect(0, 0, s, s); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; });
    for (const [r, hgt, op] of [[960, 90, 0.62], [560, 26, 0.36]]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hgt, 48, 1, true), new THREE.MeshBasicMaterial({ map: grad, color: haze, transparent: true, opacity: op, depthWrite: false, fog: false, side: THREE.BackSide }));
      ring.position.y = hgt / 2 - 1; ring.renderOrder = 2; ring.frustumCulled = false; g.add(ring);
    }
    return g;
  }

  // ───────── 충돌 등록: island-sim.js 의 addBox/addCyl·buildGrid 와 같은 모양 그대로 ─────────
  function regCol(world, c) {
    world.colliders.push(c);
    const gr = world.grid;
    if (gr) {
      const idx = world.colliders.length - 1, r = c.br + 0.6, MAP = world.MAP, { CS, GN, cells } = gr;
      const i0 = Math.floor((c.x - r + MAP / 2) / CS), i1 = Math.floor((c.x + r + MAP / 2) / CS), j0 = Math.floor((c.z - r + MAP / 2) / CS), j1 = Math.floor((c.z + r + MAP / 2) / CS);
      for (let j = Math.max(0, j0); j <= Math.min(GN - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GN - 1, i1); i++) cells[j * GN + i].push(idx);
    }
    return c;
  }
  function colBox(world, x, z, hw, hd, rot, y0, y1, tag) { return regCol(world, { t: "box", x, z, hw, hd, rot: rot || 0, cos: Math.cos(rot || 0), sin: Math.sin(rot || 0), y0, y1, tag, br: Math.hypot(hw, hd) }); }
  function colCyl(world, x, z, r, y0, y1, tag) { return regCol(world, { t: "cyl", x, z, r, y0, y1, tag, br: r }); }

  // ───────── 장소 소품 배치(씨앗마다 같은 자리). 큰 것은 충돌 등록 ─────────
  const SPEC = { crate: 1.5, barrel: 0.5, fence: 0.3, lamp: 0.3, boat: 1.7, salt: 1.3, sack: 0.8, planks: 1.1, net: 0.8, buoy: 0.4, drift: 0.9, line: 1.3, slab: 0.5, bench: 0.8, fish: 1.1, drum: 0.8, panel: 1.1, rock: 1.0, bush: 0.8 };
  const BLOB = { crate: [1.7, 1.7], barrel: [0.75, 0.75], boat: [2.5, 1.2], salt: [1.6, 1.6], sack: [1.0, 1.0], planks: [1.5, 0.8], lamp: [0.4, 0.4], drum: [1.0, 1.0], panel: [1.3, 0.9], bench: [0.9, 0.5], fish: [1.5, 0.4], net: [0.9, 0.9], rock: [1.3, 1.3], bush: [1.1, 1.1], fence: [1.4, 0.3], line: [1.7, 0.3] };
  // 총알 모양: 그린 소품 모양을 따라감(island-sim.js rayShot). 움직임 충돌체는 그대로
  function shotShape(type, it) {
    const S = ISLE_SIM, c = it.c, { x, y, z, rot, s } = it, cr = Math.cos(rot), sr = Math.sin(rot);
    const L = (lx, lz) => [x + lx * cr + lz * sr, z - lx * sr + lz * cr];
    const ell = (lx, ly, lz, rh, ry) => { const p = L(lx, lz); return { t: "ell", x: p[0], y: y + ly, z: p[1], rx: rh, ry, rz: rh }; };
    const box = (lx, lz, hw, hd, y0, y1) => { const p = L(lx, lz); return S.shapeBox(p[0], p[1], hw, hd, rot, y + y0, y + y1); };
    const cyl = (r, y0, y1) => ({ t: "cyl", x, z, r, y0: y + y0, y1: y + y1 });
    if (type === "rock") { c.sh = S.rockShape(x, y, z, s, it.sq, rot); c.y1 = y + s * (1.5 * it.sq - 0.3); }
    else if (type === "barrel") c.y1 = y + 1.07;
    else if (type === "crate") c.sh = S.crateShape(c, y, s);
    else if (type === "boat") c.sh = [{ t: "ell", x, y: y - 0.12, z, rx: 2.15, ry: 0.86, rz: 0.8, c: cr, s: sr }];   // 엎어 둔 배: 반 원통(반지름 0.8)이 양 끝으로 좁아짐
    else if (type === "fish") c.sh = [box(-1.2, 0, 0.06, 0.06, -0.5, 1.7), box(1.2, 0, 0.06, 0.06, -0.5, 1.7), box(0, 0, 1.25, 0.04, 1.61, 1.69)];   // 생선 말리는 틀: 기둥·윗막대(매단 생선 사이는 비침)
    else if (type === "sack") c.sh = [ell(-0.3, 0.22, 0, 0.4, 0.27), ell(0.38, 0.22, 0.12, 0.4, 0.27), ell(0.02, 0.59, 0.06, 0.36, 0.25), ell(0.1, 0.21, -0.5, 0.36, 0.25)];
    else if (type === "planks") c.sh = [box(0, 0, 1.2, 0.42, -0.5, 0.33)];
    else if (type === "fence") c.sh = [box(-1.15, 0, 0.06, 0.06, -0.5, 1.03), box(1.15, 0, 0.06, 0.06, -0.5, 1.03), box(0, -0.03, 1.2, 0.035, 0.24, 0.32), box(0, -0.03, 1.2, 0.035, 0.7, 0.78)];
    else if (type === "lamp") c.sh = [cyl(0.09, -0.5, 3.1), box(0.62, 0, 0.13, 0.13, 2.62, 3.0)];
    else if (type === "drum") c.sh = [cyl(0.7, -0.5, 0.08), cyl(0.39, -0.5, 1.1), cyl(0.7, 0.98, 1.08)];
    else if (type === "salt") c.sh = [cyl(1.15 * s, -0.5, 0.33 * s), cyl(0.78 * s, -0.5, 0.66 * s), cyl(0.4 * s, -0.5, 0.98 * s)];
    else if (type === "panel") c.sh = [box(0, -0.35, 1.0, 0.18, 0.56, 0.76), box(0, 0, 1.0, 0.18, 0.74, 0.96), box(0, 0.35, 1.0, 0.18, 0.94, 1.14), box(-0.85, 0.45, 0.05, 0.05, -0.5, 0.56), box(0.85, 0.45, 0.05, 0.05, -0.5, 0.56), box(-0.85, -0.45, 0.05, 0.05, -0.5, 1.12), box(0.85, -0.45, 0.05, 0.05, -0.5, 1.12)];
    else if (type === "tree") {   // 넓은잎 나무: 줄기(treeGeo limb 둘), 잎 덩어리는 덤불처럼 지나감
      const q = (lx, ly, lz) => { const p = L(lx * s, lz * s); return [p[0], y + ly * s, p[1]]; };
      const a = q(0, -0.3, 0), b = q(0.15, 1.6, 0.05), d = q(0.05, 3.2, -0.1);
      c.sh = [S.shapeSeg(a[0], a[1], a[2], b[0], b[1], b[2], 0.3 * s), S.shapeSeg(b[0], b[1], b[2], d[0], d[1], d[2], 0.22 * s)];
    }
  }
  function planDecor(world) {
    if (world.__decor) return world.__decor;
    const S = ISLE_SIM, R = S.rng(world.seed + 777), plan = sitePlan(world);
    const D = { inst: {}, crate: [], barrel: [], rock: [], bush: [], signs: [], blobs: [], solid: [] };
    const taken = [];
    const clear = (x, z, r) => {
      if (world.range && S.inRange(world, x, z, r + 1.5)) return false;   // 사격장 쏘는 길은 비워 둠
      for (const c of world.colliders) if (Math.hypot(x - c.x, z - c.z) < c.br + r) return false;
      for (const t of taken) if (Math.hypot(x - t[0], z - t[1]) < t[2] + r) return false;
      return true;
    };
    const SOLID = { crate: 1, barrel: 1, boat: 1, salt: 1, sack: 1, planks: 1, fence: 1, lamp: 1, fish: 1, drum: 1, panel: 1, rock: 1 };
    const put = (type, x, z, o = {}) => {
      const s = o.s || 1, r = SPEC[type] * s, h = S.heightAt(world, x, z);
      if (!o.force) {
        if (h < (o.water ? -1.2 : 0.7)) return null;
        if (S.slopeAt(world, x, z) > (o.slope || 0.42)) return null;
        if (!clear(x, z, r + (o.gap != null ? o.gap : 0.35))) return null;
        if (SOLID[type] && !o.onPath && plan.path(x, z) > 0.45) return null;
        if (plan.inHouse(x, z, 0.3)) return null;
        if (SOLID[type] && (world.rooms || []).some(rm => Math.hypot(x - rm.out[0], z - rm.out[1]) < 1.9 + r)) return null;   // 들어가는 집 문 앞은 비워 둠
      }
      const y = o.y != null ? o.y : (o.water ? Math.max(h, -0.14) : h), rot = o.rot != null ? o.rot : R() * 6.283;
      const it = { x, y, z, rot, s, tint: o.tint || null, c: null };
      if (type === "crate") it.c = colBox(world, x, z, s, s, rot, y - 0.5, y + s * 2, "crate");
      else if (type === "barrel") it.c = colCyl(world, x, z, 0.42, y - 0.3, y + 1.15, "barrel");
      else if (type === "boat") it.c = colBox(world, x, z, 2.0, 0.7, rot, y - 0.5, y + 0.85, "boat");
      else if (type === "salt") it.c = colCyl(world, x, z, 1.0 * s, y - 0.5, y + 1.05 * s, "salt");
      else if (type === "sack") it.c = colCyl(world, x, z, 0.7, y - 0.5, y + 0.78, "sack");
      else if (type === "planks") it.c = colBox(world, x, z, 1.2, 0.5, rot, y - 0.5, y + 0.7, "planks");
      else if (type === "fence") it.c = colBox(world, x, z, 1.2, 0.08, rot, y - 0.5, y + 1.0, "fence");
      else if (type === "lamp") it.c = colCyl(world, x, z, 0.14, y - 0.5, y + 3.3, "lamp");
      else if (type === "fish") it.c = colBox(world, x, z, 1.25, 0.12, rot, y, y + 1.6, "rack");
      else if (type === "drum") it.c = colCyl(world, x, z, 0.7, y - 0.5, y + 1.1, "drum");
      else if (type === "panel") it.c = colBox(world, x, z, 1.0, 0.6, rot, y - 0.5, y + 1.15, "panel");
      else if (type === "rock") { it.sq = 0.55 + R() * 0.35; it.c = colCyl(world, x, z, s * 0.95, y - 1, y + s * 1.3, "rock"); }
      if (it.c) shotShape(type, it);
      taken.push([x, z, r]);
      const list = D[type] && Array.isArray(D[type]) ? D[type] : (D.inst[type] || (D.inst[type] = []));
      list.push(it);
      if (it.c) D.solid.push({ type, it, r });
      const b = BLOB[type];
      if (b && o.y == null && !o.water) D.blobs.push([x, z, b[0] * s, b[1] * s, rot, type === "bush" ? 0.9 : 1]);
      return it;
    };
    const around = (cx, cz, type, n, r0, r1, o) => { let k = 0; for (let t = 0; t < n * 12 && k < n; t++) { const a = R() * 6.283, d = r0 + R() * (r1 - r0); if (put(type, cx + Math.cos(a) * d, cz + Math.sin(a) * d, typeof o === "function" ? o() : (o || {}))) k++; } return k; };
    const dirRot = (dx, dz) => Math.atan2(-dz, dx);        // 물체의 긴 쪽(x)을 (dx,dz) 로
    const cr = () => ({ s: 0.42 + R() * 0.26 });
    const huts = world.props.filter(p => p.k === "hut");
    const nearHut = lm => huts.reduce((b, h) => (!b || Math.hypot(h.x - lm.x, h.z - lm.z) < Math.hypot(b.x - lm.x, b.z - lm.z)) ? h : b, null);
    const BUOY = ["#ffffff", "#ffd9a0", "#bfe8ff"];
    for (const lm of world.landmarks) {
      const out = Math.atan2(lm.z, lm.x), ox = Math.cos(out), oz = Math.sin(out), px = -oz, pz = ox;
      // 표지판: 섬 안쪽에서 들어오는 길목
      for (let t = 0; t < 8; t++) {
        const d = lm.id === "pier" ? 5 + t : lm.r * 0.95 + t, sx = lm.x - ox * d + px * (3 + t * 0.7), sz = lm.z - oz * d + pz * (3 + t * 0.7);
        if (S.heightAt(world, sx, sz) > 0.8 && clear(sx, sz, 0.6) && !plan.inHouse(sx, sz, 0.5)) { D.signs.push({ x: sx, y: S.heightAt(world, sx, sz), z: sz, rot: Math.atan2(-ox, -oz), name: lm.name, id: lm.id }); taken.push([sx, sz, 0.6]); D.blobs.push([sx, sz, 0.5, 0.5, 0, 1]); break; }
      }
      if (lm.id === "lighthouse") {
        const hut = nearHut(lm);
        for (let i = -4; i <= 4; i++) { if (i === 0) continue; const a = out + i * 0.225; put("fence", lm.x + Math.cos(a) * 10.8, lm.z + Math.sin(a) * 10.8, { rot: dirRot(-Math.sin(a), Math.cos(a)), gap: -0.2, slope: 0.9 }); }
        for (let i = 0; i < 3; i++) put("lamp", lm.x - ox * (5.5 + i * 4.5) + px * (i % 2 ? 2.2 : -2.2), lm.z - oz * (5.5 + i * 4.5) + pz * (i % 2 ? 2.2 : -2.2), { onPath: true, gap: 0 });
        if (hut) {
          const d0 = loc(hut, 0, hut.d / 2 + 1.2);
          for (let i = 0; i < 8; i++) { const t = i / 7, k = 3.9 / Math.hypot(d0[0] - lm.x, d0[1] - lm.z); put("slab", d0[0] + (lm.x + (d0[0] - lm.x) * k - d0[0]) * t + (R() - 0.5) * 0.3, d0[1] + (lm.z + (d0[1] - lm.z) * k - d0[1]) * t + (R() - 0.5) * 0.3, { gap: -0.3, s: 0.8 + R() * 0.4 }); }
          const l0 = loc(hut, -hut.w / 2 - 2.2, 0); put("line", l0[0], l0[1], { rot: hut.rot - Math.PI / 2 });
        }
        around(lm.x, lm.z, "crate", 4, 4, 12, cr); around(lm.x, lm.z, "barrel", 3, 4, 12); around(lm.x, lm.z, "bench", 2, 5, 9, () => ({ rot: dirRot(px, pz) }));
        around(lm.x, lm.z, "sack", 2, 4, 11); around(lm.x, lm.z, "planks", 1, 5, 11); around(lm.x, lm.z, "buoy", 3, 4, 11, () => ({ tint: BUOY[Math.floor(R() * 3)] }));
        around(lm.x, lm.z, "net", 1, 4, 10); around(lm.x, lm.z, "drift", 3, 8, 15); around(lm.x, lm.z, "bush", 5, 7, 15, () => ({ s: 0.6 + R() * 0.6 })); around(lm.x, lm.z, "rock", 3, 8, 15, () => ({ s: 0.45 + R() * 0.45 }));
      } else if (lm.id === "pier") {
        const bx = lm.x - ox * 9, bz = lm.z - oz * 9;
        // 부두 위(널 높이 1.75): 한쪽으로 붙여 지나갈 길을 남김
        [[6, 1], [13, -1], [20, 1], [27, -1]].forEach(([d, sd], i) => put(i % 2 ? "crate" : "barrel", lm.x + ox * d + px * sd * 1.0, lm.z + oz * d + pz * sd * 1.0, { force: true, y: 1.75, s: i % 2 ? 0.45 : 1, rot: Math.atan2(-ox, -oz) }));
        put("net", lm.x + ox * 31 + px * 0.6, lm.z + oz * 31 + pz * 0.6, { force: true, y: 1.75 }); put("buoy", lm.x + ox * 17 - px * 1.1, lm.z + oz * 17 - pz * 1.1, { force: true, y: 1.75 }); put("buoy", lm.x + ox * 2 + px * 1.1, lm.z + oz * 2 + pz * 1.1, { force: true, y: 1.75, tint: BUOY[1] });
        for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1, d = 9 + i * 5 + R() * 2; put("buoy", lm.x + ox * d + px * sd * (4.5 + R() * 4), lm.z + oz * d + pz * sd * (4.5 + R() * 4), { force: true, water: true, y: -0.16, tint: BUOY[i % 3] }); }
        around(bx, bz, "salt", 6, 3, 15, () => ({ s: 0.75 + R() * 0.55 })); around(bx, bz, "sack", 6, 3, 15); around(bx, bz, "crate", 5, 3, 15, cr); around(bx, bz, "barrel", 5, 3, 15);
        around(lm.x, lm.z, "boat", 3, 5, 18); around(bx, bz, "net", 4, 3, 16); around(bx, bz, "fish", 3, 4, 15); around(bx, bz, "planks", 3, 4, 15);
        around(bx, bz, "lamp", 3, 3, 13, { onPath: true }); around(lm.x, lm.z, "drift", 5, 5, 20, { water: true }); around(bx, bz, "fence", 3, 8, 16); around(lm.x, lm.z, "buoy", 4, 4, 16, () => ({ tint: BUOY[Math.floor(R() * 3)] }));
      } else if (lm.id === "village") {
        const vh = huts.filter(h => Math.hypot(h.x - lm.x, h.z - lm.z) < 30);
        vh.forEach((h, i) => {
          for (const lz of [-h.d / 2 + 1.2, -h.d / 2 + 3.6]) { const q = loc(h, -(h.w / 2 + 2.3), lz); put("fence", q[0], q[1], { rot: h.rot - Math.PI / 2, gap: -0.2, onPath: true }); }
          if (i % 2 === 0) { const q = loc(h, h.w / 2 + 2.0, 0); put("line", q[0], q[1], { rot: h.rot - Math.PI / 2 }); }
        });
        for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.5; put("lamp", lm.x + Math.cos(a) * 7.6, lm.z + Math.sin(a) * 7.6, { onPath: true, gap: 0, rot: -a }); }
        for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.9; put("bench", lm.x + Math.cos(a) * 3.4, lm.z + Math.sin(a) * 3.4, { rot: dirRot(-Math.sin(a), Math.cos(a)), gap: 0 }); }
        for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; put("slab", lm.x + Math.cos(a) * 2.0, lm.z + Math.sin(a) * 2.0, { gap: -0.4, s: 0.8 + R() * 0.3 }); }
        around(lm.x, lm.z, "slab", 6, 4, 9, { gap: -0.2 });
        around(lm.x, lm.z, "sack", 4, 5, 24); around(lm.x, lm.z, "crate", 6, 5, 24, cr); around(lm.x, lm.z, "barrel", 6, 5, 24); around(lm.x, lm.z, "boat", 1, 8, 24);
        around(lm.x, lm.z, "net", 3, 5, 24); around(lm.x, lm.z, "fish", 2, 6, 22); around(lm.x, lm.z, "planks", 2, 6, 24); around(lm.x, lm.z, "bush", 6, 8, 26, () => ({ s: 0.6 + R() * 0.6 })); around(lm.x, lm.z, "buoy", 2, 5, 22, () => ({ tint: BUOY[Math.floor(R() * 3)] }));
      } else if (lm.id === "radio") {
        for (let i = 0; i < 16; i++) { if (i % 4 === 3) continue; const a = i / 16 * 6.283; put("fence", lm.x + Math.cos(a) * 6.3, lm.z + Math.sin(a) * 6.3, { rot: dirRot(-Math.sin(a), Math.cos(a)), gap: -0.25, slope: 1.2, onPath: false }); }
        const o6 = { slope: 0.7 };
        around(lm.x, lm.z, "drum", 3, 3, 10, o6); around(lm.x, lm.z, "panel", 3, 3, 11, () => ({ slope: 0.6, rot: 2.2 + R() * 0.3 })); around(lm.x, lm.z, "crate", 4, 3, 11, () => ({ ...cr(), slope: 0.7 })); around(lm.x, lm.z, "barrel", 4, 3, 11, o6);
        around(lm.x, lm.z, "lamp", 2, 3, 6, { slope: 0.8, onPath: true }); around(lm.x, lm.z, "planks", 2, 3, 11, o6); around(lm.x, lm.z, "sack", 2, 3, 11, o6); around(lm.x, lm.z, "rock", 5, 7, 14, () => ({ s: 0.45 + R() * 0.6, slope: 1.2 })); around(lm.x, lm.z, "slab", 6, 2.5, 6, { slope: 0.8, gap: -0.2 });
      } else if (lm.id === "farm") {
        // 귤밭 둘레 울타리(입구 둘) · 헛간 앞 살림 · 농기구 대신 상자·자루·통
        const fx = Math.cos(lm.face), fz = -Math.sin(lm.face), ux = Math.sin(lm.face), uz = Math.cos(lm.face);
        for (let i = 0; i < 9; i++) { if (i === 4) continue; const q = [lm.x - fx * (2 + i * 2.4) - ux * 1.2, lm.z - fz * (2 + i * 2.4) - uz * 1.2]; put("fence", q[0], q[1], { rot: dirRot(fx, fz), gap: -0.2, slope: 0.6 }); }
        for (let i = 0; i < 6; i++) { if (i === 3) continue; const q = [lm.x - fx * 22 - ux * (2 + i * 2.4), lm.z - fz * 22 - uz * (2 + i * 2.4)]; put("fence", q[0], q[1], { rot: dirRot(ux, uz), gap: -0.2, slope: 0.6 }); }
        const by = [lm.x + ux * 9 + fx * 4, lm.z + uz * 9 + fz * 4];
        around(by[0], by[1], "crate", 4, 2, 7, cr); around(by[0], by[1], "sack", 5, 2, 8); around(by[0], by[1], "barrel", 3, 2, 8); around(by[0], by[1], "planks", 2, 3, 9);
        around(lm.x, lm.z, "lamp", 2, 5, 12, { onPath: true }); around(lm.x, lm.z, "bench", 1, 4, 10); around(lm.x, lm.z, "bush", 6, 12, 24, () => ({ s: 0.6 + R() * 0.6 }));
      } else if (lm.id === "quarry") {
        const o6 = { slope: 1.0 };
        around(lm.x, lm.z, "rock", 16, lm.r * 0.85, lm.r * 1.45, () => ({ s: 0.7 + R() * 1.3, slope: 1.6 })); around(lm.x, lm.z, "crate", 5, 3, 13, () => ({ ...cr(), slope: 0.7 }));
        around(lm.x, lm.z, "drum", 3, 3, 13, o6); around(lm.x, lm.z, "planks", 4, 3, 13, o6); around(lm.x, lm.z, "barrel", 3, 3, 13, o6); around(lm.x, lm.z, "lamp", 3, 4, 12, { slope: 0.8, onPath: true }); around(lm.x, lm.z, "slab", 8, 2, 12, { slope: 0.8, gap: -0.2 });
      } else if (lm.id === "obs") {
        for (let i = 0; i < 18; i++) { if (i % 6 === 2) continue; const a = i / 18 * 6.283; put("fence", lm.x + Math.cos(a) * 9.2, lm.z + Math.sin(a) * 9.2, { rot: dirRot(-Math.sin(a), Math.cos(a)), gap: -0.25, slope: 1.2 }); }
        const o6 = { slope: 0.8 };
        around(lm.x, lm.z, "panel", 3, 4, 9, () => ({ slope: 0.7, rot: lm.face + 0.2 })); around(lm.x, lm.z, "drum", 2, 4, 8, o6); around(lm.x, lm.z, "crate", 3, 4, 8, () => ({ ...cr(), slope: 0.8 }));
        around(lm.x, lm.z, "lamp", 2, 4, 8, { slope: 0.8, onPath: true }); around(lm.x, lm.z, "bench", 1, 4, 8, o6); around(lm.x, lm.z, "rock", 6, 10, 16, () => ({ s: 0.45 + R() * 0.6, slope: 1.2 }));
      } else if (lm.id === "cave") {
        const o6 = { slope: 0.7 };
        around(lm.x, lm.z, "rock", 10, 6, 15, () => ({ s: 0.5 + R() * 0.9, slope: 1.3 })); around(lm.x, lm.z, "crate", 4, 3, 12, () => ({ ...cr(), slope: 0.7 })); around(lm.x, lm.z, "barrel", 3, 3, 12, o6);
        around(lm.x, lm.z, "lamp", 3, 4, 10, { slope: 0.8 }); around(lm.x, lm.z, "sack", 3, 3, 12, o6); around(lm.x, lm.z, "drift", 4, 4, 14, o6); around(lm.x, lm.z, "planks", 2, 4, 12, o6);
        around(lm.x, lm.z, "net", 1, 4, 11, o6); around(lm.x, lm.z, "boat", 1, 6, 14, { slope: 0.5 }); around(lm.x, lm.z, "bush", 6, 6, 15, () => ({ s: 0.6 + R() * 0.7, slope: 0.9 })); around(lm.x, lm.z, "slab", 5, 2, 7, { slope: 0.8, gap: -0.2 });
      }
    }
    // 마을 집 둘레에 낡은 살림 몇 개 더(있던 종류만 써서 그리는 횟수 그대로, 맨 끝에 놓아 앞선 배치는 안 바뀜)
    { const v = world.landmarks.find(l => l.id === "village"); if (v) { around(v.x, v.z, "barrel", 3, 5, 13); around(v.x, v.z, "planks", 2, 5, 13); around(v.x, v.z, "sack", 2, 5, 12); }
      // 멀리서도 읽히는 살림 더미: 큰 상자 + 붙여 세운 드럼통 둘셋 + 자루(낱개가 아니라 무리로)
      for (const lm of world.landmarks) { if (lm.id === "pier") continue; let k = 0;
        for (let t = 0; t < 40 && k < (lm.id === "village" ? 3 : 1); t++) { const a = R() * 6.283, d = lm.r * (0.3 + R() * 0.5), x = lm.x + Math.cos(a) * d, z = lm.z + Math.sin(a) * d, ro = R() * 6.283, cs = Math.cos(ro), sn = Math.sin(ro);
          if (!clear(x, z, 3.2) || plan.path(x, z) > 0.2 || plan.inHouse(x, z, 2.6) || S.slopeAt(world, x, z) > 0.22 || !put("crate", x, z, { s: 0.95, rot: ro, slope: 0.3 })) continue; k++;
          const F = { force: true }; put("barrel", x + cs * 1.5, z - sn * 1.5, F); put("barrel", x + cs * 1.55 + sn * 0.9, z - sn * 1.55 + cs * 0.9, F); put("barrel", x - sn * 1.5, z - cs * 1.5, F); put("sack", x - cs * 1.75, z + sn * 1.75, F); } } }
    // 넓은잎 나무(초록·누런·붉은 기): 안쪽 풀밭에 무리 지어. 줄기만 충돌
    { const TR = S.rng(world.seed + 781), tz = S.makeNoise(world.seed + 782), TINT = ["#5e8142", "#668844", "#567640", "#6f8247", "#618240", "#688547", "#5a7c43", "#6d8446", "#638644", "#7b854d", "#757d48", "#72874b"]; let nt = 0;   // 누런 기가 도는 초록은 4그루에 1그루(12/23 겨자색·갈색 나무가 땅과 따로 놀던 것을 초록 안에서만 달라지게)
      for (let t = 0; t < 4200 && nt < 230; t++) {
        const a = TR() * 6.283, d = Math.sqrt(TR()) * world.ISLAND_R * 0.86, x = Math.cos(a) * d, z = Math.sin(a) * d, h = S.heightAt(world, x, z);
        if (h < 3.0 || h > 15 || S.slopeAt(world, x, z) > 0.4 || tz.n2(x * 0.035, z * 0.035) < 0.05 || plan.path(x, z) > 0.2) continue;
        let nearLm = false; for (const lm of world.landmarks) if (Math.hypot(x - lm.x, z - lm.z) < lm.r + 3) nearLm = true;
        const sc = 0.8 + TR() * 0.6;
        if (nearLm || !clear(x, z, 1.6)) continue;
        const it = { x, y: h, z, rot: TR() * 6.283, s: sc, tint: TINT[Math.floor(TR() * TINT.length)], c: colCyl(world, x, z, 0.34 * sc, h - 0.5, h + 3.6 * sc, "tree") };
        shotShape("tree", it); (D.inst.tree || (D.inst.tree = [])).push(it); taken.push([x, z, 1.2]); D.solid.push({ type: "tree", it, r: 0.4 }); D.blobs.push([x, z, 2.3 * sc, 2.3 * sc, 0, 1]); nt++;
      }
      // 장소 가장자리에도 넓은잎 나무 몇 그루(집 옆에 긴 그림자를 드리움). 길·집·받침은 피함
      const LR = S.rng(world.seed + 791), AUT = [9, 10, 11];
      for (const lm of world.landmarks) { if (lm.id === "pier") continue; let k = 0;
        for (let t = 0; t < 60 && k < (lm.id === "village" ? 6 : 3); t++) { const a = LR() * 6.283, d = lm.r * (0.45 + LR() * 0.6), x = lm.x + Math.cos(a) * d, z = lm.z + Math.sin(a) * d, h = S.heightAt(world, x, z), sc = 0.95 + LR() * 0.5, ti = k === 0 ? AUT[Math.floor(LR() * 3)] : Math.floor(LR() * TINT.length), ro = LR() * 6.283;
          if (h < 1.6 || S.slopeAt(world, x, z) > 0.4 || plan.path(x, z) > 0.15 || plan.inHouse(x, z, 2.2) || !clear(x, z, 2.0)) continue;
          const it = { x, y: h, z, rot: ro, s: sc, tint: TINT[ti], c: colCyl(world, x, z, 0.34 * sc, h - 0.5, h + 3.6 * sc, "tree") };
          shotShape("tree", it); (D.inst.tree || (D.inst.tree = [])).push(it); taken.push([x, z, 1.2]); D.solid.push({ type: "tree", it, r: 0.4 }); D.blobs.push([x, z, 2.3 * sc, 2.3 * sc, 0, 1]); k++; } }
    }
    // 섬 둘레 바닷가: 떠밀려온 나무·부표
    let nd = 0;
    for (let t = 0; t < 1800 && nd < 150; t++) { const a = R() * 6.283, d = world.ISLAND_R * (0.8 + R() * 0.3), x = Math.cos(a) * d, z = Math.sin(a) * d, h = S.heightAt(world, x, z); if (h < 0.15 || h > 1.5) continue; if (put(nd % 9 === 8 ? "buoy" : "drift", x, z, { water: true, s: 0.7 + R() * 0.8, tint: BUOY[nd % 3] })) nd++; }
    // 섬 주인 표지판 자리(12/29): 다 놓은 뒤 무전탑 앞 빈자리(놓인 것·난수는 그대로, 부딪힘 없음 = 다른 표지판과 같음)
    { const lm = world.landmarks.find(l => l.id === "radio"), s = lm && D.signs.find(q => q.id === "radio");
      if (s) { const out = Math.atan2(lm.z, lm.x); let ok = false;
        for (let d = 7; d < 15 && !ok; d += 1) for (const da of [0.5, -0.5, 0.25, -0.25, 0.8, -0.8, 1.1, -1.1]) { const a = out + Math.PI + da, x = lm.x + Math.cos(a) * d, z = lm.z + Math.sin(a) * d;
          if (Math.hypot(x - s.x, z - s.z) < 2.6 || S.slopeAt(world, x, z) > 0.5 || !clear(x, z, 1.3) || plan.path(x, z) > 0.5) continue;
          s.o = { x, y: S.heightAt(world, x, z) - 0.08, z, rot: Math.atan2(x - lm.x, z - lm.z) }; ok = true; break; } } }
    return (world.__decor = D);
  }
  // 넓은잎 나무: 굽은 줄기 + 가지 셋 + 잎 덩어리(잎은 밝게 두고 개체 색으로 초록·누런·붉은 기를 입힘)
  // 넓은잎 나무(12/23 블라인드 '각진 덩어리 + 만화 잎'): 줄기(uv.y<0 = 잎 색 안 탐, 실제 껍질 무늬) + 잎 뭉치 5개. 뭉치는 속심 덩어리 없이 가지 카드만: 겉(바깥 보기) · 속(어두움) · 밑(아래 보기) · 뭉치 사이를 메우는 카드.
  //  뭉치 자리·크기는 그대로(윤곽·그림자 거의 같음). 빛깔은 뭉치·나무 속이 어둡고 겉·위가 밝음, 법선은 나무 가운데에서 바깥(한 덩어리로 부드러운 빛). 삼각형은 예전보다 적음(PC 1268 → 770, 폰 약 850 → 334, 멀리 약 320 → 176)
  function treeGeo(far) {
    const R = ISLE_SIM.rng(61), parts = [], V = THREE.Vector3, up = new V(0, 1, 0), bark = (c, x, y, z) => c.set("#7a6248").multiplyScalar(0.9 + 0.16 * R()), sides = far ? 4 : LOW ? 6 : 8, tri = u => { const k = u * (sides === 8 ? 2 : sides / 2); return 1 - Math.abs(k - Math.floor(k) - 0.5) * 2; };
    const limb = (ax, ay, az, bx, by, bz, r0, r1) => { const A = new V(ax, ay, az), B = new V(bx, by, bz), L = A.distanceTo(B), v0 = R() * 5, g = new THREE.CylinderGeometry(r1, r0, L + (r0 > 0.2 ? 0.14 : 0), sides, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, B.clone().sub(A).normalize())); g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); parts.push(cg(g, bark, (u, v) => [LU.bark[0] + tri(u) * (LU.bark[1] - LU.bark[0]) * (r0 > 0.2 ? 1 : 0.5), -1 - v0 - v * L * 0.3])); };
    limb(0, -0.3, 0, 0.15, 1.6, 0.05, 0.36, 0.26); limb(0.15, 1.6, 0.05, 0.05, 3.2, -0.1, 0.26, 0.2);
    const blobs = [[1.7, 4.7, 0.5, 1.3], [-1.6, 5.0, 0.9, 1.28], [-0.3, 4.8, -1.8, 1.25], [0.2, 6.2, 0.1, 1.4], [1.5, 3.1, -0.8, 0.8]];
    blobs.forEach(([x, y, z, r], i) => i < 4 ? limb(0.05, 3.2, -0.1, x * 0.9, y - r * 0.3, z * 0.9, 0.17, 0.07) : limb(0.12, 1.9, 0.05, x * 0.9, y - 0.2, z * 0.9, 0.11, 0.05));
    const LC = cardSet(), d = new V(), t = new V(), c0 = new V(), fa = new V(), pick = () => R() < 0.8 ? 0 : 1, SQ = 0.8;
    blobs.forEach(([x, y, z, r], bi) => {
      const big = r > 1, cy = bi === 4 ? 3.1 : 4.7;
      const norm = (q, n) => n.set((q.x - x) / r * 0.7 + (big ? q.x * 0.22 : 0), (q.y - y) / r * 0.8 + (q.y - cy) * 0.18 + 0.28, (q.z - z) / r * 0.7 + (big ? q.z * 0.22 : 0));
      const put = (hs, kk, bend) => { const w = 0.9 + R() * 0.2; LC.add(c0, fa, t, hs, 0, pick(), (q, c) => { const o = Math.hypot(q.x - x, (q.y - y) / SQ, q.z - z) / r, h = (q.y - y) / r; const m = kk * (0.48 + 0.56 * smooth(0.45, 1.2, o)) * (0.76 + 0.32 * smooth(-0.8, 0.7, h)) * (big ? 0.86 + 0.16 * smooth(4, 7, q.y) : 0.9); c.setRGB(m * w, m, m * (2 - w) * 0.98); }, norm, bend); };
      // 겉: 고르게 덮되 셋 중 하나는 밖으로 솟아 윤곽을 깸
      const n = Math.round((far ? 11 : LOW ? 19 : 50) * (big ? 1 : 0.55));
      for (let j = 0; j < n; j++) {
        const yy = 1 - 1.8 * (j + 0.5) / n, ang = j * 2.39996 + R() * 0.6, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), out = j % 3 === 2; d.set(Math.cos(ang) * rr, yy, Math.sin(ang) * rr);
        t.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize(); if (out) fa.copy(t).addScaledVector(d, (R() - 0.5) * 0.9).normalize(); else fa.copy(d).addScaledVector(t, 0.2 + R() * 0.7).normalize();
        const hs = r * (far ? 0.62 : LOW ? 0.46 : 0.32) * (0.78 + R() * 0.44), rad = r * (out ? 0.92 + R() * 0.16 : 0.74 + R() * 0.26); c0.set(x + d.x * rad, y + d.y * rad * SQ, z + d.z * rad); put(hs, 0.86 + R() * 0.3, out ? 0.4 : 0.25);
      }
      // 속: 어두운 카드(틈으로 하늘이 덜 새고 깊이가 보이게)
      for (let j = 0, m = far ? 2 : LOW ? 4 : (big ? 9 : 5); j < m; j++) { const ang = j * 2.39996 + R(), dd = r * 0.35 * Math.sqrt((j + 0.5) / m); d.set(R() - 0.5, R() - 0.3, R() - 0.5).normalize(); fa.copy(d); t.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize();
        c0.set(x + Math.cos(ang) * dd, y + (R() - 0.6) * r * 0.5, z + Math.sin(ang) * dd); put(r * (far ? 0.7 : 0.52), 0.62, 0.3); }
      // 밑: 아래에서 올려다보면 잎 무리와 가지가 보이게
      for (let j = 0, m = far ? 0 : LOW ? 2 : (big ? 8 : 4); j < m; j++) { const ang = j * 2.39996 + R(), dd = r * 0.7 * Math.sqrt((j + 0.5) / m); fa.set((R() - 0.5) * 0.8, -1, (R() - 0.5) * 0.8).normalize(); t.set(R() - 0.5, 0, R() - 0.5).cross(fa).normalize();
        c0.set(x + Math.cos(ang) * dd, y - r * (0.36 + R() * 0.16), z + Math.sin(ang) * dd); put(r * (LOW ? 0.5 : 0.38), 0.8, 0.25); }
      // 뭉치 사이: 위 뭉치와 옆 뭉치를 잇는 카드(동글동글 떨어져 보이지 않게)
      if (bi < 3 && !far) for (let j = 0, m = LOW ? 3 : 8; j < m; j++) { const k = 0.3 + 0.4 * R(), tx = 0.2, ty = 6.2, tz = 0.1; c0.set(x + (tx - x) * k + (R() - 0.5) * 1.1, y + (ty - y) * k + (R() - 0.5) * 0.7, z + (tz - z) * k + (R() - 0.5) * 1.1); fa.set(c0.x + (R() - 0.5), 0.5 + R(), c0.z + (R() - 0.5)).normalize(); t.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(fa).normalize(); put(r * (LOW ? 0.46 : 0.32), 0.95, 0.3); }
    });
    // 12/23 11차 '가지가 톱으로 자른 듯 줄기 겉에 붙음': 가지 밑동에 굵은 목(줄기 속에서 시작해 가지 굵기로 가늘어짐). 맨 뒤에 둬서 잎 자리(난수)는 그대로
    if (!far) blobs.forEach(([x, y, z, r], i) => { const a = i < 4 ? [0.05, 3.2, -0.1, 0.17, 0.07] : [0.12, 1.9, 0.05, 0.11, 0.05], b = [x * 0.9, y - (i < 4 ? r * 0.3 : 0.2), z * 0.9]; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(), k1 = 0.50 / L, k2 = 0.95 / L, P = k => [a[0] + d.x * k, a[1] - 0.10 * (1 - k / k2) + d.y * k, a[2] + d.z * k], q = P(k1), w = P(k2), p0 = P(0);
      limb(p0[0], p0[1] - 0.08, p0[2], q[0], q[1], q[2], a[3] * 1.95, a[3] * 1.32); limb(q[0], q[1], q[2], w[0], w[1], w[2], a[3] * 1.32, a[3] * 0.86); });
    parts.push(LC.geo());
    return join(parts);
  }
  // 소품 모양(꼭짓점 색 + 결 무늬 하나를 같이 씀)
  function propGeos() {
    const wd = "#8a6a48", wd2 = "#a58460", wdD = "#5c4632", iron = "#34383a";
    const B = (w, h, d, x, y, z, col, ry, rx) => { const g = grainBox(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); return cg(g, col); };
    const C = (r0, r1, h, x, y, z, col, seg = 8) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(x, y, z); return cg(g, col); };
    const Sp = (r, sx, sy, sz, x, y, z, col) => { const g = new THREE.SphereGeometry(r, 8, 6); g.scale(sx, sy, sz); g.translate(x, y, z); return cg(g, col); };
    const G = {};
    // 12/22 울타리: 납작한 흰 판 → 끝이 뾰족한 널(살마다 빛깔·키가 다름), 밑동은 흙때·위는 볕에 바램(꼭짓점 색), 결은 세로. 기둥·가로대 자리·크기 그대로(총알 모양 그대로)
    { const gnd = (tone, y0, y1) => (c, x, y) => c.set(tone).multiplyScalar(0.62 + 0.38 * smooth(y0, y0 + 0.4, y) + 0.06 * smooth(y1 - 0.25, y1, y));
      G.fence = join([B(0.1, 1.15, 0.1, -1.15, 0.57, 0, gnd(wdD, 0, 1.15)), B(0.1, 1.15, 0.1, 1.15, 0.57, 0, gnd(wdD, 0, 1.15)), B(2.4, 0.08, 0.05, 0, 0.4, -0.03, wd), B(2.4, 0.08, 0.05, 0, 0.86, -0.03, wd),
        ...[0, 1, 2, 3, 4, 5, 6].map(i => { const hh = 0.98 + (i * 7 % 3) * 0.05, g = picketGeo(0.15, hh, 0.03, 0.06); g.rotateZ((i % 2 ? 0.012 : -0.016) * (1 + i % 3)); g.translate(-0.99 + i * 0.33, 0.52, 0.02); return cg(g, gnd(["#d9d2c0", "#c2b8a0", "#e2dccb", "#cfc6b0"][(i * 3) % 4], 0.03, 1.0)); })]); }
    const post = (c, x, y) => c.set(Math.floor(y / 0.4) % 2 ? "#a58460" : "#8f7252").multiplyScalar(y < 0.5 ? 0.75 : 1);
    G.lamp = join([C(0.06, 0.09, 3.2, 0, 1.6, 0, post), C(0.16, 0.2, 0.25, 0, 0.12, 0, "#8a8378"), C(0.1, 0.1, 0.06, 0, 1.2, 0, "#3fa8a0"), B(0.7, 0.06, 0.06, 0.33, 3.12, 0, wd), B(0.24, 0.3, 0.24, 0.62, 2.92, 0, "#fff0b8"), B(0.32, 0.05, 0.32, 0.62, 3.09, 0, iron), B(0.3, 0.04, 0.3, 0.62, 2.76, 0, iron)]);
    { const g = new THREE.CylinderGeometry(0.8, 0.8, 4.2, 10, 8, false, 0, Math.PI); g.rotateZ(Math.PI / 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - Math.pow(Math.min(1, Math.abs(p.getX(i)) / 2.1), 2.2) * 0.82; p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); }
      g.computeVertexNormals();
      G.boat = join([cg(g, (c, x, y) => c.set(y < 0.16 ? "#efe9d8" : y < 0.22 ? "#b8423a" : "#2f7f96")), B(2.2, 0.07, 0.07, 0, 0.8, 0, "#1f4a5c"), B(0.5, 0.05, 1.2, 0.9, 0.03, 0, wd)]); }
    { const g = new THREE.ConeGeometry(1.3, 1.15, 12, 4); jitter(g, 0.1, 5); g.translate(0, 0.57, 0); g.computeVertexNormals(); G.salt = join([cg(g, (c, x, y) => c.set("#c9d2d8").lerp(new THREE.Color("#ffffff"), smooth(0.05, 0.8, y)))]); }
    G.buoy = join([Sp(0.32, 1, 1, 1, 0, 0.3, 0, (c, x, y) => c.set(y > 0.38 ? "#e0492f" : y > 0.22 ? "#ffffff" : "#e0492f")), C(0.03, 0.03, 0.5, 0, 0.8, 0, iron, 5), Sp(0.07, 1, 1, 1, 0, 1.06, 0, "#ffd24a")]);
    G.sack = join([Sp(0.45, 1, 0.6, 0.72, -0.3, 0.25, 0, "#b79b6a"), Sp(0.45, 1, 0.6, 0.72, 0.38, 0.25, 0.12, "#a88c5c"), Sp(0.42, 1, 0.6, 0.72, 0.02, 0.62, 0.06, "#c2a878"), Sp(0.4, 0.72, 0.6, 1, 0.1, 0.24, -0.5, "#b09462")]);
    G.planks = join([0, 1, 2, 3, 4, 5].map(i => B(2.4, 0.1, 0.27, 0, 0.05 + Math.floor(i / 2) * 0.11, i % 2 ? 0.15 : -0.15, [wd, wd2, "#96754f"][i % 3], (i % 3 - 1) * 0.05)).concat([B(0.3, 0.1, 1.0, 0.7, 0.38, 0, wd2, 0.2)]));
    G.net = join([Sp(0.7, 1, 0.28, 1, 0, 0.14, 0, "#4a6a5a"), Sp(0.45, 1, 0.4, 1, 0.2, 0.3, 0.1, "#3f5a4c"), ...[0, 1, 2, 3, 4].map(i => Sp(0.1, 1, 1, 1, Math.cos(i * 1.4) * 0.5, 0.26, Math.sin(i * 1.4) * 0.5, i % 2 ? "#f08a3a" : "#f4efe0"))]);
    { const g = new THREE.CylinderGeometry(0.07, 0.13, 2.4, 6, 5); g.rotateZ(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + 0.1 + 0.1 * Math.sin(x * 1.3)); p.setZ(i, p.getZ(i) + 0.16 * Math.sin(x * 0.9 + 1)); } g.computeVertexNormals();
      G.drift = join([cg(g, (c, x) => c.set("#b9ad9c").multiplyScalar(0.85 + 0.2 * Math.sin(x * 5) ** 2)), B(0.06, 0.55, 0.06, 0.4, 0.3, 0.2, "#a89c8a", 0, 0.7), B(0.05, 0.4, 0.05, -0.5, 0.22, -0.1, "#a89c8a", 0, -0.8)]); }
    G.line = join([C(0.04, 0.05, 2.0, -1.5, 1, 0, wdD, 6), C(0.04, 0.05, 2.0, 1.5, 1, 0, wdD, 6), B(3.0, 0.018, 0.018, 0, 1.92, 0, "#d8c9a0"), ...["#f4f1e8", "#e8b04a", "#4aa3c8", "#e86a5a"].map((c, i) => B(0.5, 0.56 + (i % 2) * 0.12, 0.02, -1.0 + i * 0.66, 1.62 - (i % 2) * 0.06, 0, c, 0, (i - 1.5) * 0.08))]);
    { const g = new THREE.CylinderGeometry(0.48, 0.54, 0.08, 7); g.translate(0, 0.035, 0); G.slab = join([cg(g, (c, x, y, z) => c.set("#a39a8c").multiplyScalar(0.9 + 0.12 * Math.sin(x * 9 + z * 7)))]); }
    // 12/22 블라인드 '벤치가 단색 상자': 통판 → 틈 있는 널 셋(앉는 곳) + 등받이 살 둘 + 무쇠 다리틀. 널마다 빛깔이 다르고 밑면·한쪽 끝이 어둡게(꼭짓점 색). 크기·자리는 그대로(72 → 132 삼각형, 그리기 호출 그대로)
    { const slat = (tone, y0, h, flip) => (c, x, y) => c.set(tone).multiplyScalar((0.6 + 0.4 * smooth(y0 - h * 0.5, y0 + h * 0.5, y)) * (0.86 + 0.14 * smooth(-0.65, 0.65, flip * x))), fe = (c, x, y) => c.set(iron).multiplyScalar(0.75 + 0.7 * smooth(0, 0.95, y));
      G.bench = join([B(1.3, 0.045, 0.116, 0, 0.468, -0.128, slat("#a98860", 0.468, 0.045, 1)), B(1.3, 0.045, 0.116, 0, 0.468, 0, slat("#96764f", 0.468, 0.045, -1)), B(1.3, 0.045, 0.116, 0, 0.468, 0.128, slat("#b08f66", 0.468, 0.045, 1)),
        B(1.3, 0.11, 0.035, 0, 0.7, -0.178, slat("#9c7c54", 0.7, 0.11, -1), 0, -0.1), B(1.3, 0.11, 0.035, 0, 0.85, -0.193, slat("#ab8a62", 0.85, 0.11, 1), 0, -0.1),
        ...[-0.52, 0.52].flatMap(x => [B(0.05, 0.445, 0.05, x, 0.222, 0.15, fe), B(0.05, 0.92, 0.05, x, 0.46, -0.21, fe), B(0.045, 0.04, 0.36, x, 0.425, 0, fe)])]); }
    G.fish = join([B(0.1, 1.7, 0.1, -1.2, 0.85, 0, wdD), B(0.1, 1.7, 0.1, 1.2, 0.85, 0, wdD), B(2.5, 0.07, 0.07, 0, 1.65, 0, wd), B(2.5, 0.06, 0.06, 0, 1.05, 0, wd),
      ...[0, 1, 2, 3, 4, 5, 6].map(i => B(0.1, 0.36, 0.035, -0.9 + i * 0.3, 1.42, 0, i % 2 ? "#c4d2d6" : "#93a8b0")), ...[0, 1, 2, 3, 4, 5].map(i => B(0.1, 0.32, 0.035, -0.75 + i * 0.3, 0.84, 0, i % 2 ? "#93a8b0" : "#d8c9a0"))]);
    G.drum = join([C(0.7, 0.7, 0.1, 0, 0.05, 0, wd2, 14), C(0.7, 0.7, 0.1, 0, 1.05, 0, wd, 14), C(0.38, 0.38, 0.92, 0, 0.55, 0, "#26292c", 12), C(0.08, 0.08, 1.16, 0, 0.58, 0, iron, 6)]);
    G.panel = join([B(2, 0.06, 1.2, 0, 0.85, 0, "#1d3a66", 0, -0.5), B(2.08, 0.04, 1.28, 0, 0.83, 0, "#9aa3a8", 0, -0.5), B(0.06, 0.56, 0.06, -0.85, 0.28, 0.45, "#7c8488"), B(0.06, 0.56, 0.06, 0.85, 0.28, 0.45, "#7c8488"), B(0.06, 1.12, 0.06, -0.85, 0.56, -0.45, "#7c8488"), B(0.06, 1.12, 0.06, 0.85, 0.56, -0.45, "#7c8488")]);
    return G;
  }
  // 표지판: 장소 이름(우리 이름만)을 한 장 무늬에 모아 한 번에 그림
  function signMesh(signs) {
    if (!signs.length) return null;
    const n = signs.length, H = Math.max(512, n * 100 + 12) > 512 ? 1024 : 512, tex = canvasTex(H, (c, h) => { const s = 512; c.scale(h / s, 1);   // 표지판이 여섯 개를 넘으면 세로가 모자라 아래쪽 이름이 잘리던 것 → 두 배 장
     
      c.fillStyle = "#5c4632"; c.fillRect(0, 0, s, H);
      signs.forEach((sg, k) => {
        const y = k * 100;
        c.fillStyle = "#e9dfc6"; c.fillRect(4, y + 4, s - 8, 92);
        for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(90,70,40,${0.05 + (i * 37 % 10) / 100})`; c.fillRect((i * 131) % s, y + 6 + (i * 53) % 86, 40 + (i * 17) % 80, 1); }
        c.strokeStyle = "#2b4a5a"; c.lineWidth = 5; c.strokeRect(10, y + 10, s - 20, 80);
        c.fillStyle = "#2b4a5a"; c.font = "bold 54px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(sg.name, s / 2, y + 52);
      });
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const parts = [];
    signs.forEach((sg, k) => {
      const v0 = 1 - (k * 100 + 100) / H, v1 = 1 - (k * 100) / H, m = new THREE.Matrix4().makeRotationY(sg.rot).setPosition(sg.x, sg.y, sg.z);
      const solid = g => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.005); return g; };
      for (const sd of [1, -1]) { const b = new THREE.PlaneGeometry(2.1, 0.55); const uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0)); if (sd < 0) b.rotateY(Math.PI); b.translate(0, 1.75, sd * 0.035); parts.push(b.toNonIndexed().applyMatrix4(m)); }
      parts.push(solid(new THREE.BoxGeometry(2.14, 0.59, 0.06).translate(0, 1.75, 0)).toNonIndexed().applyMatrix4(m));
      for (const sx of [-0.8, 0.8]) parts.push(solid(new THREE.BoxGeometry(0.1, 2.1, 0.1).translate(sx, 1.05, -0.02)).toNonIndexed().applyMatrix4(m));
    });
    const mesh = new THREE.Mesh(join(parts), lit(stdMat(0xffffff, 0.85, { map: tex })));
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }
  // 섬 주인 표지판(12/29): 무전탑 앞 두 줄. 결과 화면의 그림도 이 함수로 그림
  function drawOwner(c, w, h, name) {
    c.fillStyle = "#5c4632"; c.fillRect(0, 0, w, h); c.fillStyle = "#e9dfc6"; c.fillRect(w * 0.012, h * 0.03, w * 0.976, h * 0.94);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(90,70,40,${0.04 + (i * 37 % 10) / 110})`; c.fillRect((i * 131) % w, h * 0.04 + (i * 53) % (h * 0.9), 50 + (i * 17) % 120, 1); }
    c.strokeStyle = "#2b4a5a"; c.lineWidth = h * 0.028; c.strokeRect(w * 0.028, h * 0.075, w * 0.944, h * 0.85);
    c.fillStyle = "#2b4a5a"; c.textAlign = "center"; c.textBaseline = "middle"; const F = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    c.font = `700 ${h * 0.17}px ${F}`; c.fillText(document.documentElement.lang === "en" ? "ISLAND KEEPER" : "섬 주인", w / 2, h * 0.29);
    let px = h * 0.36; do { c.font = `900 ${px}px ${F}`; px *= 0.94; } while (c.measureText(name).width > w * 0.88 && px > 8);
    c.fillText(name, w / 2, h * 0.63);
  }
  function ownerSignMesh(at, name) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 208; drawOwner(cv.getContext("2d"), 512, 208, name);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const parts = [], W0 = 2.5, H0 = 1.015, Y = 1.72;
    for (const sd of [1, -1]) { const b = new THREE.PlaneGeometry(W0, H0); if (sd < 0) b.rotateY(Math.PI); b.translate(0, Y, sd * 0.04); parts.push(b.toNonIndexed()); }
    const solid = g => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.004, 0.5); return g.toNonIndexed(); };
    parts.push(solid(new THREE.BoxGeometry(W0 + 0.04, H0 + 0.04, 0.07).translate(0, Y, 0)));
    for (const sx of [-1, 1]) parts.push(solid(new THREE.BoxGeometry(0.12, 2.9, 0.12).translate(sx * (W0 / 2 + 0.075), 0.95, 0)));   // 기둥은 판 양옆(앞뒤 어디서도 테두리를 안 가림)
    const m = new THREE.Mesh(join(parts), lit(stdMat(0xffffff, 0.85, { map: tex }))); m.position.set(at.x, at.y, at.z); m.rotation.y = at.rot; m.castShadow = m.receiveShadow = true; m.name = "owner-sign";
    return m;
  }
  // 움직이지 않는 건물들을 재질별로 한 덩어리로 합침(그리는 횟수 줄이기)
  // 같은 모양으로 그려지는 재질은 하나로 셈(따로 만든 같은 색 재질이 각각 그리기 호출이 되던 것, 12/13 폰 렉)
  function matSig(m, noColor) {
    const c = x => (x && x.isColor ? x.getHexString() : "");
    return [m.type, noColor ? "*" : c(m.color), c(m.emissive), m.emissiveIntensity, m.roughness, m.metalness, ...["map", "bumpMap", "normalMap", "emissiveMap", "alphaMap", "roughnessMap", "aoMap"].map(k => m[k] ? m[k].uuid : ""), m.bumpScale, m.envMapIntensity, m.fog, m.wireframe, m.side, m.vertexColors, m.transparent, m.opacity, m.alphaTest, m.depthWrite, m.flatShading,
      m.customProgramCacheKey ? m.customProgramCacheKey() : ""].join("|");
  }
  function bake(root, groups, ql0) {
    const buckets = new Map(), gone = [];
    for (const grp of groups) {
      grp.updateMatrixWorld(true);
      grp.traverse(c => {
        if (!c.isMesh || c.isInstancedMesh || c.name === "blink" || Array.isArray(c.material)) return;
        let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv" && !(k === "color" && c.material.vertexColors)) g.deleteAttribute(k);
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        g.applyMatrix4(c.matrixWorld);
        const mt = c.material;
        const flat = mt.isMeshStandardMaterial && !mt.map && !mt.transparent && !mt.userData.patches && (!mt.emissive || mt.emissive.getHex() === 0) && !mt.bumpMap && !mt.normalMap;
        const tint = !flat && mt.isMeshStandardMaterial && !mt.transparent && !mt.vertexColors;
        let key;
        if (ql0 && !mt.transparent && !(mt.alphaTest > 0)) {
          // 12/19 10차 3번: 약한 기기(qual 0)에서 불투명 건물 조각을 면 방향별 2메시로 통합(평균 색+발광 반영, bake 그리기 호출 34 → 3)
          let tr = 1, tg = 1, tb = 1;
          if (mt.map && mt.map.image) {
            if (!mt.map.userData._avg) {
              try {
                const im = mt.map.image, c2 = document.createElement("canvas"); c2.width = c2.height = 4;
                const g2 = c2.getContext("2d"); g2.drawImage(im, 0, 0, 4, 4);
                const d2 = g2.getImageData(0, 0, 4, 4).data;
                let sr = 0, sg = 0, sb = 0; for (let j = 0; j < d2.length; j += 4) { sr += d2[j]; sg += d2[j + 1]; sb += d2[j + 2]; }
                const inv = 1 / ((d2.length / 4) * 255);
                mt.map.userData._avg = [Math.pow(sr * inv, 2.2), Math.pow(sg * inv, 2.2), Math.pow(sb * inv, 2.2)];
              } catch (e) { mt.map.userData._avg = [0.65, 0.65, 0.65]; }
            }
            [tr, tg, tb] = mt.map.userData._avg;
          }
          const n = g.attributes.position.count, cc = new Float32Array(n * 3), src = g.attributes.color, k = mt.color || { r: 1, g: 1, b: 1 };
          const er = mt.emissive ? mt.emissive.r * (mt.emissiveIntensity != null ? mt.emissiveIntensity : 1) * 0.5 : 0;
          const eg = mt.emissive ? mt.emissive.g * (mt.emissiveIntensity != null ? mt.emissiveIntensity : 1) * 0.5 : 0;
          const eb = mt.emissive ? mt.emissive.b * (mt.emissiveIntensity != null ? mt.emissiveIntensity : 1) * 0.5 : 0;
          for (let i = 0; i < n; i++) { cc[i * 3] = Math.min(1, k.r * tr * (src ? src.getX(i) : 1) + er); cc[i * 3 + 1] = Math.min(1, k.g * tg * (src ? src.getY(i) : 1) + eg); cc[i * 3 + 2] = Math.min(1, k.b * tb * (src ? src.getZ(i) : 1) + eb); }
          g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
          key = "q0f|" + mt.side;
        } else if (ql0 && mt.transparent) {
          const n = g.attributes.position.count, cc = new Float32Array(n * 3), k = mt.color || { r: 0.5, g: 0.6, b: 0.7 };
          for (let i = 0; i < n; i++) { cc[i * 3] = k.r; cc[i * 3 + 1] = k.g; cc[i * 3 + 2] = k.b; }
          g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
          key = "q0tr";
        } else if (flat || tint) {
          const n = g.attributes.position.count, cc = new Float32Array(n * 3), src = g.attributes.color, k = mt.color;
          for (let i = 0; i < n; i++) { cc[i * 3] = k.r * (src ? src.getX(i) : 1); cc[i * 3 + 1] = k.g * (src ? src.getY(i) : 1); cc[i * 3 + 2] = k.b * (src ? src.getZ(i) : 1); }
          g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
          key = flat ? "flat|" + mt.side + "|" + Math.round(mt.roughness * 10) + "|" + Math.round(mt.metalness * 3) + "|" + mt.flatShading : "tint|" + matSig(mt, true);
        } else key = matSig(mt) + (g.attributes.color ? "c" : "");
        let b = buckets.get(key);
        if (!b) {
          let bm = mt;
          if (ql0 && key.startsWith("q0f|")) bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.08, side: mt.side });
          else if (ql0 && key === "q0tr") bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
          else if (flat) bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: Math.round(mt.roughness * 10) / 10, metalness: Math.round(mt.metalness * 3) / 3, side: mt.side, flatShading: mt.flatShading });
          else if (tint) { bm = mt.clone(); bm.color.set(0xffffff); bm.vertexColors = true; }
          else if (mt.isMeshStandardMaterial && !mt.transparent) bm = mt.clone();
          if (bm !== mt) {   // 낡음 셰이더(12/15): 원래 재질(다른 곳과 함께 씀)은 건드리지 않게 덧붙임 목록을 새로
            bm.userData = { ...mt.userData, patches: (mt.userData.patches || []).slice() };
            if (bm.userData.patches.length) { const list = bm.userData.patches; bm.onBeforeCompile = sh => { for (const q of list) q.fn(sh); }; bm.customProgramCacheKey = () => list.map(q => q.key).join("|"); }
            weather(bm);
          }
          buckets.set(key, b = { mat: bm, list: [] });
        }
        b.list.push(g); gone.push(c);
      });
    }
    for (const c of gone) c.parent.remove(c);
    const shList = { f: [], d: [] };
    for (const b of buckets.values()) {
      const m = new THREE.Mesh(b.list.length > 1 ? join(b.list) : b.list[0], b.mat);
      m.castShadow = true; m.receiveShadow = true; m.userData.cat = "bake"; root.add(m);
      if (!b.mat.transparent && !(b.mat.alphaTest > 0) && !b.mat.alphaMap) {   // 그림자는 아래 한 덩어리가 대신 그림
        m.castShadow = false;
        const pg = new THREE.BufferGeometry(); pg.setAttribute("position", m.geometry.attributes.position);
        shList[b.mat.side === THREE.DoubleSide ? "d" : "f"].push(pg);
      }
    }
    // 건물 그림자: 재질과 상관없으니 모양만 모아 한(양면/앞면 둘) 번에 그림(약한 기기 ql0 은 그림자 끔이므로 생략)
    if (!ql0) for (const k of ["f", "d"]) {
      if (!shList[k].length) continue;
      const sm = new THREE.InstancedMesh(join(shList[k]), new THREE.MeshBasicMaterial({ side: k === "d" ? THREE.DoubleSide : THREE.FrontSide }), 1);
      sm.setMatrixAt(0, new THREE.Matrix4()); sm.castShadow = true; sm.receiveShadow = false; sm.frustumCulled = false; sm.userData.cat = "bake-sh";
      let keep = 1; sm.onBeforeRender = () => { keep = sm.count; sm.count = 0; }; sm.onAfterRender = () => { sm.count = keep; };
      root.add(sm);
    }
    for (const grp of groups) root.add(grp);
  }

  // ───────── 12/24 소품 다시 만들기(BK '배경 소품을 좀 더 정교하게') ─────────
  // Blender 로 짓고 한 장 무늬에 구운 소품(tools/isle_props): 배·부두 배·소금 더미·마대·그물·부표·생선 틀·널 더미·전선 드럼·갓등·태양광 판·우물 + 소금장터 부두의 통발·뭍에 올린 배. 재질 하나, 종류마다 그리기 1번(예전과 같음).
  // 받기 전·못 받으면 예전 코드 소품이 그대로 서 있고, 다 받아(모양 + 무늬) 셰이더까지 준비된 뒤에만 한꺼번에 바뀜. 충돌·총알 모양은 그대로. 낮은 화질(qual 0)은 안 씀.
  const KIT = { p: null, geos: null, map: null, nrm: null };
  function kitLoad(mobile, renderer) {
    if (KIT.p) return KIT.p;
    const V = "?v=20261224_look9", X = window.THREE_EXT, TL = new THREE.TextureLoader();
    const tex = (n, srgb) => TL.loadAsync("models/island/" + n + V).then(t => { t.flipY = false; t.anisotropy = mobile ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
    KIT.p = Promise.all([new X.GLTFLoader().loadAsync("models/island/props.glb" + V), tex(mobile ? "props_c_1024.webp" : "props_c_2048.webp", true), mobile ? null : tex("props_n_1024.webp", false)]).then(([g, map, nrm]) => {
      const G = {};
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (!o.isMesh) return; const lo = o.name.endsWith("_l"), name = lo ? o.name.slice(0, -2) : o.name; if (lo !== !!mobile && G[name]) return;   // 폰 = 가벼운 모양(_l)이 있으면 그것
        const out = new THREE.BufferGeometry();
        for (const k of ["position", "normal", "uv"]) { const a = o.geometry.getAttribute(k), n = a.itemSize, d = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) { d[i * n] = a.getX(i); d[i * n + 1] = a.getY(i); if (n > 2) d[i * n + 2] = a.getZ(i); } out.setAttribute(k, new THREE.BufferAttribute(d, n)); }
        out.setIndex(new THREE.BufferAttribute(new Uint16Array(o.geometry.index.array), 1)); out.applyMatrix4(o.matrixWorld); G[name] = out; });
      if (renderer) for (const t of [map, nrm]) if (t) try { renderer.initTexture(t); } catch (e) {}
      KIT.map = map; KIT.nrm = nrm; KIT.geos = G; return KIT;
    }).catch(e => { console.warn("props", e); KIT.p = null; return null; });   // 다음 판에 다시 받아 봄
    return KIT.p;
  }
  function kitMat(mobile) {   // 법선·거칠기 한 장(빨강 = 법선 x, 초록 = 거칠기, 파랑 = 법선 y). 폰은 색 무늬만
    const m = lit(stdMat(0xffffff, mobile ? 0.86 : 1), 0.07, 0.16);
    if (!mobile) patch(m, "kitnr", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", "\n#ifdef USE_NORMALMAP_TANGENTSPACE\n" + "{ vec2 nr = texture2D(normalMap, vNormalMapUv).rb * 2.0 - 1.0; normal = normalize(tbn * vec3(nr * normalScale, sqrt(max(0.05, 1.0 - dot(nr, nr))))); }" + "\n#endif\n"); });   // 소품 그림이 오기 전에 번역돼도 깨지지 않게
    return m;
  }
  // swaps = [[InstancedMesh, 종류]], adds = [{ old: 예전 묶음, type, list, setup, cast }] → 받은 뒤 한꺼번에 바꿈
  // 12/25 나눠 짓는 동안(root 가 아직 장면에 안 붙음) 모델이 도착하면 '이미 다음 판'으로 잘못 알고 버리지 않게: 다 지어 붙을 때까지 기다렸다가 함
  function onRoot(root, f, n = 0) { if (root.parent) f(); else if (root.userData.making && n < 400) setTimeout(() => onRoot(root, f, n + 1), 100); }
  function kitApply(root, opts, swaps, adds) {
    const mob = !!opts.mobile, mat = kitMat(mob), hold = new THREE.InstancedMesh(new THREE.BufferGeometry(), mat, 1); hold.visible = false; hold.setColorAt(0, new THREE.Color(1, 1, 1)); hold.receiveShadow = true; hold.userData.cat = "kit"; root.add(hold);   // 안 보이는 자리: 안개·화질 손질이 이 재질에도 걸리게 미리 끼워 둠
    const go = () => {
      const G = KIT.geos;
      for (const [m, type] of swaps) if (G[type]) { const old = m.geometry; m.geometry = G[type]; m.material = mat; m.computeBoundingSphere(); old.dispose(); if (!m.instanceColor) m.setColorAt(0, new THREE.Color(1, 1, 1)); }
      for (const a of adds) if (G[a.type]) { const m = instanced(G[a.type], mat, a.list, a.setup, true); a.list.forEach((p, i) => m.setColorAt(i, new THREE.Color(...(a.tint ? a.tint(p) : [1, 1, 1])))); m.userData.cat = "kit-" + a.type; root.add(m); if (a.old && a.old.parent) { a.old.parent.remove(a.old); a.old.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } }
      root.remove(hold);
    };
    const maps = () => { mat.map = KIT.map; if (KIT.nrm && !mob) { mat.normalMap = mat.roughnessMap = KIT.nrm; mat.normalScale.set(1, -1); } mat.needsUpdate = true; hold.geometry = KIT.geos.sack; };
    if (KIT.geos) { maps(); go(); return; }
    kitLoad(mob, opts.renderer).then(k => {
      if (!k) return;   // 못 받음
      onRoot(root, () => {   // 이미 다음 판이면 안 함
      maps(); let sc = root; while (sc.parent) sc = sc.parent;
      const r = opts.renderer, c = opts.camera, done = () => { if (root.parent) go(); };
      if (r && r.compileAsync && c) r.compileAsync(hold, c, sc).then(done, done); else done();
      });
    });
  }

  // ───────── 다 모아서 ─────────
  // 12/25 섬 만들기를 잘게 나눔: 약한 폰은 이 한 덩어리가 몇 초 동안 화면을 굳혔음. buildSteps = 사이사이 쉬어 갈 자리(yield)가 있는 같은 일, build = 한 번에 끝까지(만드는 순서·난수·결과는 똑같음)
  function build(world, opts) { const g = buildSteps(world, opts); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
  function* buildSteps(world, opts) {
    THREE = window.THREE;
    if (!CLEAR.value) CLEAR.value = new THREE.Vector4(0, 0, 0, 0);
    if (!BODIES.value) BODIES.value = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0));   // 12/15 덤불 눌림 균일값(THREE 가 준비된 뒤 만듦)
    freeOwn(); LOW = !!opts.mobile; PHOTO_OFF = !!(opts && opts.qual === 0); LEANW = !!opts.lean;
    if (!PHOTO_OFF) for (const a of PHOTO_WAIT.splice(0)) photoPx(a[0], a[1], a[2]);
    if (world.tide && window.ISLE_TIDE) return window.ISLE_TIDE.build(world, opts, { makeSky, makeWater, farScene, lit, weather, patch, pickupMesh, heightTexture, VARIANTS, WET_U, ZONE_U, WEATHER_U, SEA_T, own: t => (OWN.push(t), t),
      palm: (lean, seed, far) => palmGeo(lean, seed, far), tree: far => treeGeo(far), bush: (seed, far) => bushGeo(seed, far), leafMat: () => leafMat(opts.mobile), palmMat: () => leafSoft(lit(addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, map: palmTex(), alphaTest: 0.35 }), 0.0012), 0.14, 0.3), !opts.mobile, 0.5) });   // 12/27 밀물전 맵(모래언덕 마을·절벽 계단마을·멈춘 조선소)
    if (world.arena && window.ISLE_ARENA) return window.ISLE_ARENA.build(world, opts, { makeSky, makeWater, makeZoneWall, farScene, lit, weather, patch, pickupMesh, makeRain, blobTex, heightTexture, VARIANTS, WET_U, ZONE_U, WEATHER_U, leafMat, LU });   // 12/19 결투장 새 맵(학교 옥상·목욕탕)
    if (world.town && window.ISLE_TOWN) { const A = [world, opts, { makeSky, makeWater, makeZoneWall, farScene, lit, weather, patch, pickupMesh, makeRain, blobTex, heightTexture, VARIANTS, WET_U, ZONE_U, WEATHER_U, leafMat, LU, clothGeo, clothMat, kitApply, onRoot }], N = window.ISLE_TOWN; return N.buildSteps ? yield* N.buildSteps(...A) : N.build(...A); }   // 12/16 소금장터(island-town.js)
    const S = ISLE_SIM, root = new THREE.Group(); root.userData.making = true;
    const vid = VARIANTS[opts.variant] ? opts.variant : "day", V = VARIANTS[vid];
    const sunDir = new THREE.Vector3(...V.sun).normalize();
    const fog = new THREE.FogExp2(V.fog[0], V.fog[1]);   // 한낮 0.0036: 섬이 넓어져 조금 옅게(먼 장소가 보이게). 비안개도 120m 사격이 되게 island.js 가 위를 막음
    ZONE_U.value = new THREE.Vector3(0, 0, 9999);
    WET_U.value = V.wet;
    const QL0 = opts && opts.qual === 0; RND = opts.renderer || null;
    const sky = makeSky(sunDir, V); root.add(sky); yield;
    if (!QL0) root.add(farScene(world, V, opts));
    yield;
    const plan = sitePlan(world); yield;
    const terrain = yield* makeTerrain(world, opts); root.add(terrain); yield;
    CELLS.length = 0; LODS.length = 0; _lf.last && _lf.last.fill(1e9); const camXZ = { x: 0, z: 0, t: -1 }, SD = opts.mobile ? 30 : 60, LODD = opts.mobile ? 24 : 48, HIDE = opts.mobile ? 45 : 70;
    sky.onBeforeRender = (r, sc, cam) => { if (cam.isPerspectiveCamera) { camXZ.x = cam.position.x; camXZ.z = cam.position.z; } };   // 하늘은 늘 그려짐(지형은 이제 칸마다 잘림)
    const water = makeWater(world, sunDir, fog, V); root.add(water); yield;
    const rain = V.rain ? makeRain(opts.mobile) : null; if (rain) root.add(rain);
    const P = world.props, D = planDecor(world); yield;
    WEATHER_U.uHt.value = heightTexture(world); WEATHER_U.uHtMap.value = world.MAP; yield;
    const by = k => P.filter(p => p.k === k);
    const blobs = D.blobs.slice();
    // 야자수 3가지 기울기
    const palmMat = leafSoft(lit(addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, map: palmTex(), alphaTest: 0.35 }), 0.0012), 0.14, 0.3), !opts.mobile, 0.5);
    const palms = by("palm"); yield;
    if (QL0) {
      chunked(root, palmGeo(0.25, 8), palmMat, palms, (o, p) => { o.position.set(p.x, p.y - 0.2, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); }, { cell: 120, shadow: false, sd: 0, cat: "palm", farGeo: palmGeo(0.25, 8, true), lod: LODD + 6, max: 145 });
    } else {
      for (const [lean, vi] of [[0.1, 0], [0.25, 1], [0.4, 2]]) {
        yield;
        const list = palms.filter(p => (p.lean < 0.22 ? 0 : p.lean < 0.32 ? 1 : 2) === vi);
        chunked(root, palmGeo(lean, 7 + vi), palmMat, list, (o, p) => { o.position.set(p.x, p.y - 0.2, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); }, { cell: 72, shadow: true, sd: SD, cat: "palm", farGeo: palmGeo(lean, 7 + vi, true), lod: LODD + 6 });
      }
    }
    for (const p of palms) blobs.push([p.x, p.z, 1.3 * p.s, 1.3 * p.s, 0, 1, 0.02]);   // 끝 값 = 판을 땅에서 띄우는 높이: 5cm 면 줄기 밑동에 검은 테가 둘러져 보였음
    yield;
    const bushMat = leafSoft(grassSide(lit(addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, map: treeTex(), alphaTest: 0.4 }), 0.01), 0.08, 0.3)), !opts.mobile, LU.card, LU.fade);   // 12/21 잎 카드 한 장(양면, 법선 그대로) + 부드러운 가장자리
    clearZone(bushMat, 0.9); bodyGap(bushMat); cardNear(bushMat, opts.mobile ? 0.62 : 0.55, opts.mobile ? 1.2 : 1.0);
    const kindShift = (sh, n) => { sh.vertexShader = sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      #ifdef USE_INSTANCING
        if (uv.x > ${LU.card.toFixed(3)} && uv.y > 0.0) vMapUv.y += floor(fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(12.9898, 78.233))) * 4375.85) * ${n.toFixed(1)}) / 3.0;
      #endif`); };   // 그루마다 다른 잎 칸(그리기 묶음은 하나)
    patch(bushMat, "bushbright2", sh => { kindShift(sh, 3); sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= 2.0;"); });
    const bushes = by("bush").concat(D.bush);
    // 12/15 덤불마다 빛깔 조금씩(누런 초록 ↔ 푸른 초록, 밝기): 자리로 정한 값이라 늘 같음. 그리기 호출 그대로(인스턴스 색)
    const hueTint = (c, x, z, amt) => { const a = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, h = (a - Math.floor(a)) * 2 - 1, b = Math.sin(x * 3.1 - z * 1.7) * 0.5 + 0.5; return c.setRGB(1 + h * 0.06 * amt, 1 + 0.02 * amt * b, 1 - h * 0.09 * amt).multiplyScalar(0.9 + 0.18 * b); };
    chunked(root, bushGeo(21), bushMat, bushes, (o, p) => { o.position.set(p.x, p.y - 0.15, p.z); o.rotation.set(0, p.rot, 0); o.scale.set(p.s, p.s * (0.8 + (p.rot % 1) * 0.5), p.s); }, { color: (p, c) => hueTint(c, p.x, p.z, 1), cell: QL0 ? 110 : 48, shadow: !opts.mobile && !QL0, sd: QL0 ? 0 : SD * 0.6, farGeo: bushGeo(21, true), lod: LODD, cat: "bush", max: QL0 ? 140 : (opts.mobile ? 95 : 170) });   // 폰·약한 기기는 덤불 그림자 없음
    yield;
    const treeMat = leafSoft(grassSide(lit(addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, map: treeTex(), alphaTest: 0.4 }), 0.0012), 0.09, 0.3)), !opts.mobile, LU.card, LU.fade);
    patch(treeMat, "treeleaf2", sh => { kindShift(sh, 2); sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= 2.3;");
      sh.vertexShader = sh.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\n if (uv.y < 0.0) vColor.rgb = color.rgb;\n vTrk = vec4(position, uv.y < 0.0 ? 1.0 : 0.0);").replace("#include <common>", "#include <common>\nvarying vec4 vTrk;");
      // 12/15 줄기 음영: 밑동은 어둡고(흙·그늘) 세로 나무껍질 골, 위쪽 가지는 조금 밝게. 셰이더만(그리기 호출 0)
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vTrk;").replace("#include <map_fragment>\n diffuseColor.rgb *= 2.3;", `#include <map_fragment>
 diffuseColor.rgb *= 2.3;
 if (vTrk.w > 0.5) { float ang = atan(vTrk.z, vTrk.x); float gr = sin(ang * 9.0 + sin(vTrk.y * 2.3) * 1.4) * 0.5 + 0.5;
   diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(-0.3, 1.3, vTrk.y)) * (0.90 + 0.12 * smoothstep(0.25, 0.85, gr)) * (1.0 + 0.10 * smoothstep(2.0, 4.0, vTrk.y)); }`); });   // 줄기는 잎 색(가을 물)을 안 탐
    for (const p of by("bush")) blobs.push([p.x, p.z, 1.75 * p.s, 1.75 * p.s, 0, 0.9]);   // 12/23 11차 '길 위 덤불이 떠 보임': 그늘이 덤불보다 작아 안 보였음
    const rockMat = rockMaterial(); yield;
    const rocks = by("rock").concat(D.rock);
    if (QL0) {
      [0, 1].forEach(v => chunked(root, rockGeo(31 + v), rockMat, rocks.filter(p => ISLE_SIM.rockVar(p.x, p.z) === v), (o, p) => { o.position.set(p.x, p.y - p.s * 0.35, p.z); o.rotation.set(0, p.rot, 0); o.scale.set(p.s, p.s * p.sq * 1.2, p.s); }, { cell: 120, shadow: false, sd: 0, cat: "rock", farGeo: rockGeo(31 + v, true), lod: LODD + 30, max: 145 }));   // 12/26 낮은 화질도 두 모양(총알이 막히는 모양과 같아야 함)
    } else {
      [0, 1].forEach(v => chunked(root, rockGeo(31 + v), rockMat, rocks.filter(p => ISLE_SIM.rockVar(p.x, p.z) === v), (o, p) => { o.position.set(p.x, p.y - p.s * 0.35, p.z); o.rotation.set(0, p.rot, 0); o.scale.set(p.s, p.s * p.sq * 1.2, p.s); }, { cell: 64, shadow: true, sd: SD, cat: "rock", farGeo: rockGeo(31 + v, true), lod: LODD + 30 }));
    }
    for (const p of by("rock")) if (p.y > 0.2) blobs.push([p.x, p.z, 1.3 * p.s, 1.3 * p.s, 0, 1]);
    yield;
    // 풀: 섬 전체에 듬성듬성 + 발밑 30m 는 빽빽하게(따라다님), 꽃·조약돌
    const grassList = [];
    const R = S.rng(world.seed + 5);
    const nGrass = opts.mobile ? 9000 : 22000;   // 섬 넓이 2.9배(먼 칸은 숨기므로 그리는 양은 그대로)
    for (let k = 0; k < nGrass * 3 && grassList.length < nGrass; k++) {
      const a = R() * 6.28, d = Math.sqrt(R()) * world.ISLAND_R;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, h = S.heightAt(world, x, z);
      if (h < 2.0 || S.slopeAt(world, x, z) > 0.5 || plan.path(x, z) > 0.3 || plan.inHouse(x, z, 0.6)) continue;
      grassList.push({ x, y: h, z, r: R() * 6.28, s: 0.8 + R() * 0.9 });   // 가장 큰 것도 0.7m(허리 아래)
    }
    yield;
    const grassMat = addSway(grassSide(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), 0.6);
    lowSun(grassMat);
    clearZone(grassMat, 0.2);
    patch(grassMat, "eyeclear", sh => { sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", "#ifdef USE_INSTANCING\n transformed *= smoothstep(0.35, 1.0, length(instanceMatrix[3].xyz + vec3(0.0, 0.2, 0.0) - cameraPosition));\n#endif\n#include <project_vertex>"); });   // 12/23 눈앞 풀(위 nearPatch 와 같은 까닭)
    chunked(root, grassGeo(QL0 ? 4 : (LOW ? 7 : 10), 1, QL0 ? 1.55 : (LOW ? 1 : 0.58)), grassMat, grassList, (o, p) => { o.position.set(p.x, p.y - 0.05, p.z); o.rotation.set(0, p.r, 0); o.scale.setScalar(p.s); }, { cell: QL0 ? 110 : 44, recv: false, hide: HIDE, cat: "grass" });
    yield;
    const field = fieldTexture(world); yield;
    root.add(nearPatch(world, field, grassGeo(QL0 ? 3 : (LOW ? 5 : 7), 0.9, QL0 ? 1.5 : (LOW ? 1 : 0.6)), QL0 ? 900 : (opts.mobile ? 2700 : 9500), opts.mobile ? 36 : 58, { ch: "g", s0: 0.7, s1: 0.55, sway: 0.5, vary: true, twoSide: true }));
    if (!QL0) {
      root.add(nearPatch(world, field, flowerGeo(), opts.mobile ? 350 : 1100, opts.mobile ? 40 : 58, { ch: "g", s0: 0.7, s1: 0.5, sway: 0.3, cut: 2.5, twoSide: true, colors: ["#ffb3c7", "#ffe07a", "#ff9fb5", "#ffd24a", "#ffc0d8", "#ffb070"] }));
      root.add(nearPatch(world, field, pebbleGeo(), opts.mobile ? 500 : 1000, opts.mobile ? 36 : 50, { ch: "b", s0: 0.45, s1: 0.7, sway: 0, vary: true }));
    }
    yield;
    // 나무 상자·드럼통(흩어진 것 + 장소에 더 놓은 것)
    const crateMat = lit(new THREE.MeshStandardMaterial({ map: crateTex(), roughness: 0.85 }), 0.06, 0.2);
    const crates = by("crate").concat(D.crate), barrels = by("barrel").concat(D.barrel);
    // 비탈에서는 지형 기울기에 맞춰 눕힘(밑이 뜨거나 묻히지 않게)
    const tUp = new THREE.Vector3(0, 1, 0), tN = new THREE.Vector3(), tQ = new THREE.Quaternion(), tQy = new THREE.Quaternion();
    const tilt = (o, x, z, rot) => { const e = 0.7, hx = S.heightAt(world, x + e, z) - S.heightAt(world, x - e, z), hz = S.heightAt(world, x, z + e) - S.heightAt(world, x, z - e); tN.set(-hx, 2 * e, -hz).normalize(); tQ.setFromUnitVectors(tUp, tN); tQy.setFromAxisAngle(tUp, rot || 0); o.quaternion.copy(tQ).multiply(tQy); return tN; };
    const crateMesh = instanced(QL0 ? new THREE.BoxGeometry(2, 2, 2) : crateGeo(!!opts.mobile || (opts.qual != null && opts.qual < 2)), crateMat, crates, (o, p) => { const onG = Math.abs(p.y - S.heightAt(world, p.x, p.z)) < 0.01; if (onG) { const n = tilt(o, p.x, p.z, p.rot); o.position.set(p.x + n.x * p.s, p.y + n.y * p.s - 0.06, p.z + n.z * p.s); } else { o.rotation.set(0, p.rot, 0); o.position.set(p.x, p.y + p.s - 0.02, p.z); } o.scale.setScalar(p.s); });
    root.add(crateMesh);
    const barrelMat = lit(new THREE.MeshStandardMaterial({ color: "#c7624a", roughness: 0.6, metalness: 0.3, map: barrelTex() }), 0.06, 0.2);
    const barrelMesh = instanced(drumGeo(0.42, 1.15, opts.mobile || QL0 ? 12 : 14, opts.mobile || QL0 ? 0 : 1, (u, v) => [u * 2, 0.262 + v * 0.732], (cx, cz) => [0.125 + cx * 0.118, 0.125 + cz * 0.118], !opts.mobile && !QL0).translate(0, -0.575, 0), barrelMat, barrels, (o, p) => { const sk = Math.abs(p.y - S.heightAt(world, p.x, p.z)) < 0.01 ? Math.min(0.25, S.slopeAt(world, p.x, p.z) * 0.42) : 0; o.position.set(p.x, p.y + 0.5 - sk, p.z); o.rotation.set(0, p.rot || 0, 0); o.scale.setScalar(1); });   // 12/15: 비탈 드럼통은 아래쪽 가장자리가 뜨지 않게 기울기만큼 묻음
    const bc = new THREE.Color(), BC = ["#ffffff", "#7fb0d8", "#ffffff", "#e8d07a", "#9fd0a0"];
    barrels.forEach((p, i) => barrelMesh.setColorAt(i, bc.set(BC[i % BC.length])));
    root.add(barrelMesh);
    for (const p of by("crate")) blobs.push([p.x, p.z, 1.7 * p.s, 1.7 * p.s, p.rot, 1]);
    for (const p of by("barrel")) blobs.push([p.x, p.z, 0.75, 0.75, 0, 1]);
    // 장소 소품(종류마다 한 번에 그림)
    const hide = [];   // 물건 받침과 겹친 큰 소품은 첫 장에서 치움
    const meshOf = { crate: crateMesh, barrel: barrelMesh }, idxOf = new Map();
    D.crate.forEach((it, i) => idxOf.set(it, by("crate").length + i)); D.barrel.forEach((it, i) => idxOf.set(it, by("barrel").length + i));
    const UPRIGHT = { fence: 1, lamp: 1, line: 1, fish: 1, buoy: 1 };
    yield;
    const PG = propGeos(), propMat = lit(stdMat(0xffffff, 0.85, { vertexColors: true, map: grainTex() }), 0.07, 0.2);
    const CAST = opts.mobile ? { boat: 1, salt: 1 } : { boat: 1, salt: 1, sack: 1, planks: 1, fence: 1, lamp: 1, line: 1, bench: 1, fish: 1, drum: 1, panel: 1 };
    const tc = new THREE.Color(), VR = S.rng(world.seed + 778); let treeWhere = null;
    const SKIP_Q0 = { drift: 1, buoy: 1, fish: 1, bench: 1, lamp: 1, line: 1, planks: 1, sack: 1, panel: 1, slab: 1, net: 1 };
    for (const type of Object.keys(D.inst)) {
      yield;
      const list = D.inst[type];
      const lay = !UPRIGHT[type];
      if (type === "tree") {   // 나무는 칸으로 나눠: 가까운 칸만 잎 다 그리고 그림자, 먼 칸은 가벼운 모양
        const cmap = new Map(), hc = new THREE.Color(); for (const p of list) cmap.set(p, tc.set(p.tint || "#ffffff").multiplyScalar(0.88 + VR() * 0.24).multiply(hueTint(hc, p.x, p.z, 0.8)).clone());   // 12/15 빛깔도 조금씩(난수 순서는 그대로)
        treeWhere = chunked(root, treeGeo(), treeMat, list, (o, p) => { o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); }, { cell: QL0 ? 120 : 56, shadow: !QL0, sd: QL0 ? 0 : SD, farGeo: treeGeo(true), lod: LODD + 8, color: (p, c) => c.copy(cmap.get(p)), cat: "tree", max: QL0 ? 145 : (opts.mobile ? 220 : 300) });
        continue;
      }
      if (QL0 && SKIP_Q0[type]) continue;   // 12/19 10차 3번: 약한 기기 전용 비엄폐 작은 장식 소품 생략(벽·상자·드럼·나무·풀·덤불은 100% 유지)
      const m = instanced(PG[type], propMat, list, (o, p) => { o.position.set(p.x, p.y - (lay ? 0.03 : 0.12), p.z); if (lay && p.y === S.heightAt(world, p.x, p.z)) tilt(o, p.x, p.z, p.rot); else o.rotation.set(0, p.rot, 0); o.scale.setScalar(type === "salt" || type === "drift" || type === "slab" ? p.s : 1); }, !!CAST[type]);
      list.forEach((p, i) => { const k = 0.88 + VR() * 0.24; m.setColorAt(i, p.tint ? tc.set(p.tint) : tc.setRGB(k, k, k)); idxOf.set(p, i); });
      meshOf[type] = m; root.add(m);
    }
    for (const sd of D.solid) { if (sd.type === "tree" && treeWhere) { const w = treeWhere.get(sd.it); if (w) hide.push({ mesh: w[0], i: w[1], far: w[2], it: sd.it, r: sd.r }); } else if (meshOf[sd.type]) hide.push({ mesh: meshOf[sd.type], i: idxOf.get(sd.it), it: sd.it, r: sd.r }); }
    if (!QL0) { const sg = signMesh(D.signs); if (sg) root.add(sg); }
    const oAt = QL0 ? null : D.signs.find(s => s.id === "radio"); let oMesh = null;
    const setOwner = name => {   // name: 글자 = 그 이름 · "" = 빈자리 · null = 표지판 없음
      if (oMesh) { root.remove(oMesh); oMesh.geometry.dispose(); oMesh.material.map.dispose(); oMesh.material.dispose(); oMesh = null; }
      if (name == null || !oAt || !oAt.o) return;
      oMesh = ownerSignMesh(oAt.o, name || (document.documentElement.lang === "en" ? "Vacant" : "빈자리")); root.add(oMesh); oMesh.updateWorldMatrix(true, false);   // 섬은 자리 계산을 멈춰 둔 묶음이라 직접
    };
    // 장소(재질별로 합쳐서 그림)
    const blinkers = [], groups = [], kitAdds = [];
    for (const p of P) {
      let m = null;
      if (p.k !== "palm" && p.k !== "bush" && p.k !== "rock" && p.k !== "crate" && p.k !== "barrel") yield;
      if (p.k === "hut") { m = hut(p); blobs.push([p.x, p.z, p.w / 2 + 1.0, p.d / 2 + 1.0, p.rot, 1.2]); }
      else if (p.k === "lighthouse") { m = lighthouse(p); blobs.push([p.x, p.z, 5, 5, 0, 1.2]); }
      else if (p.k === "radio") { m = radioTower(p); blinkers.push(m.getObjectByName("blink")); blobs.push([p.x, p.z, 3, 3, 0, 1]); }
      else if (p.k === "pier") { m = pier(p); const b = m.userData.boat; if (b) { root.add(b); kitAdds.push({ old: b, type: "boat2", list: [p], setup: o => { o.position.set(b.position.x, 0.14, b.position.z); o.rotation.set(0, b.rotation.y, 0); } }); } }
      else if (p.k === "warehouse") { m = warehouse(p); blobs.push([p.x, p.z, p.w / 2 + 1.2, p.d / 2 + 1.2, p.rot, 1.2]); }
      else if (p.k === "cave") { m = cave(p); blobs.push([p.x, p.z, 6, 6, 0, 1]); }
      else if (p.k === "well") { m = well(p); if (!QL0) { root.add(m); kitAdds.push({ old: m, type: "well", list: [p], setup: (o, q) => { o.position.set(q.x, q.y - 0.03, q.z); o.rotation.set(0, 0, 0); } }); m = null; } blobs.push([p.x, p.z, 1.9, 1.9, 0, 1]); }
      else if (p.k === "rack") { m = rack(p); blobs.push([p.x, p.z, 1.6, 0.4, p.rot, 0.8]); }
      else if (p.k === "gantry") { m = gantry(p); blobs.push([p.x, p.z, 4.0, 0.8, p.rot, 1]); }
      else if (p.k === "obsdome") { m = obsDome(p); blobs.push([p.x, p.z, 4.2, 4.2, 0, 1.2]); }
      else if (p.k === "mast") { m = weatherMast(p); blobs.push([p.x, p.z, 0.8, 0.8, 0, 1]); }
      if (m) groups.push(m);
    }
    yield; bake(root, groups, QL0); yield;
    if (!QL0) { const sw = []; for (const t of ["boat", "salt", "sack", "net", "buoy", "fish", "planks", "drum", "lamp", "panel"]) if (meshOf[t]) sw.push([meshOf[t], t]); kitApply(root, opts, sw, kitAdds); }
    // 방 안 살림(12/14): 장소마다 한 덩어리, 가까울 때만 그림(폰 35m · PC 55m). 그림자는 안 드리움(지붕 그늘 안)
    const inner = [];
    { const IN = opts.mobile ? 35 : 55, byLm = new Map();
      for (const p of P) if (p.room) { let lm = null, ld = 1e9; for (const l of world.landmarks) { const dd = Math.hypot(l.x - p.x, l.z - p.z); if (dd < ld) { ld = dd; lm = l; } } (byLm.get(lm) || byLm.set(lm, []).get(lm)).push(p); }
      const im = M("innerM", () => lit(stdMat(0xffffff, 0.85, { vertexColors: true, map: grainTex() }), 0.1, 0.1));
      for (const [lm, list] of byLm) {
        yield;
        const mesh = new THREE.Mesh(join(list.map(roomInterior)), im);
        mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.cat = "interior"; mesh.visible = false;
        mesh.geometry.computeBoundingSphere(); root.add(mesh);
        inner.push({ mesh, hs: list.map(p => [p.x, p.z]), IN });
      }
    }
    yield;
    // 귤나무·짚단·잘라 둔 돌(새 장소, 종류마다 한 번에)
    { const ct = by("citrus"); if (ct.length) {   // 12/22 귤나무: 잎 카드 재질(덤불과 같은 무늬·가장자리 처리, 차 눌림은 없음). 그리기 호출 그대로 1번, 그루마다 빛깔 조금씩(인스턴스 색)
        const citrusMat = leafSoft(grassSide(lit(addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, map: treeTex(), alphaTest: 0.4 }), 0.003), 0.08, 0.3)), !opts.mobile, LU.card, LU.fade);
        patch(citrusMat, "bushbright", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= 2.0;"); });
        const cm = instanced(citrusGeo(!!opts.mobile), citrusMat, ct, (o, p) => { o.position.set(p.x, p.y - 0.05, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); }), tc = new THREE.Color();
        ct.forEach((p, i) => cm.setColorAt(i, hueTint(tc, p.x, p.z, 0.6))); cm.instanceColor.needsUpdate = true; root.add(cm); }
      for (const p of ct) blobs.push([p.x, p.z, 1.1 * p.s, 1.1 * p.s, 0, 1]);
      const bl = by("bale"); if (bl.length) root.add(instanced(baleGeo(), propMat, bl, (o, p) => { o.position.set(p.x, p.y - 0.1, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(1); }));
      for (const p of bl) blobs.push([p.x, p.z, 1.0, 0.8, p.rot, 1]);
      const bk = by("block"); if (bk.length) root.add(instanced(new THREE.BoxGeometry(2, 2, 2).translate(0, 1, 0), M("stoneTexM", () => lit(stdMat("#ffffff", 0.95, { map: stoneTex() }))), bk, (o, p) => { o.position.set(p.x, p.y - 0.25, p.z); o.rotation.set(0, p.rot, 0); o.scale.set(p.w, (p.h + 0.25) / 2, p.d); }));
      for (const p of bk) blobs.push([p.x, p.z, p.w + 0.3, p.d + 0.3, p.rot, 1]); }
    yield;
    // 접지 그림자: 밑동마다 둥근 어두운 판(지형 기울기에 맞춰 눕힘, 약한 기기 qual 0 은 생략)
    if (!QL0) {
      const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ map: blobTex(), color: "#0c1208", transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), q = new THREE.Quaternion(), qy = new THREE.Quaternion();
      const bm = instanced(g, mat, blobs, (o, b) => {
        const e = 0.8, hx = S.heightAt(world, b[0] + e, b[1]) - S.heightAt(world, b[0] - e, b[1]), hz = S.heightAt(world, b[0], b[1] + e) - S.heightAt(world, b[0], b[1] - e);
        nrm.set(-hx, 2 * e, -hz).normalize(); q.setFromUnitVectors(up, nrm); qy.setFromAxisAngle(up, b[4] || 0);
        o.quaternion.copy(q).multiply(qy);
        o.position.set(b[0], S.heightAt(world, b[0], b[1]) + (b[6] || 0.05), b[1]); o.scale.set(b[2] * 2 * (b[5] > 1 ? 1 : 1), 1, b[3] * 2);
      }, false);
      bm.receiveShadow = false; bm.renderOrder = 0;
      root.add(bm);
    }
    const zone = makeZoneWall(world); root.add(zone.wall, zone.band);
    let hidden = false, warmed = false;
    const warmSun = () => {   // 해 빛을 노을 쪽 따뜻한 색으로(세기는 island.js 것 그대로)
      warmed = true;
      if (root.parent) root.parent.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.color.set(V.light.sun); });
    };
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    function update(t, st) {
      if (!hidden && st.pickups) {
        hidden = true;
        for (const h of hide) for (const p of st.pickups) {
          if (Math.hypot(p.x - h.it.x, p.z - h.it.z) > h.r + 0.9) continue;
          h.mesh.setMatrixAt(h.i, zero); h.mesh.instanceMatrix.needsUpdate = true; if (h.far) { h.far.setMatrixAt(h.i, zero); h.far.instanceMatrix.needsUpdate = true; }
          const c = h.it.c; if (c) { c.y0 = c.y1 = -999; c.hw = c.hd = c.r = c.br = 0; c.sh = null; c.gr = 0; }
          break;
        }
      }
      if (opts.camera) { lodUpdate(opts.camera); camXZ.x = opts.camera.position.x; camXZ.z = opts.camera.position.z; }
      if (t - camXZ.t > 0.25 || t < camXZ.t) { camXZ.t = t; for (const q of inner) q.mesh.visible = q.hs.some(h => Math.hypot(h[0] - camXZ.x, h[1] - camXZ.z) < q.IN); cellsUpdate(camXZ.x, camXZ.z); if (MENU.on) terrain.userData.lod(0, 0, 1.6); else terrain.userData.lod(camXZ.x, camXZ.z, Math.max(0.75, DQ.k)); }   // 칸 보이기·그림자·먼 모양 바꾸기는 0.25초마다
      if (!warmed) warmSun();
      SWAY_TIME.value = t;
      sky.material.uniforms.uTime.value = t;
      water.material.uniforms.uTime.value = t;
      if (rain) { rain.material.uniforms.uTime.value = t; if (opts.camera) rain.material.uniforms.uCam.value.copy(opts.camera.position); }
      zone.update(t, st.zone);
      for (const b of blinkers) if (b) b.visible = (t % 1.6) < 0.8;
    }
    // 섬은 움직이지 않음: 행렬을 한 번만 계산하고 매 장면 갱신(수천 개 순회)을 건너뜀(12/13 폰 렉 — CPU)
    root.updateMatrixWorld(true);
    root.traverse(o => { o.matrixAutoUpdate = false; });
    root.matrixWorldAutoUpdate = false;
    // 12/15 BK '시작 화면 섬 외곽선이 흔들려요': 첫 화면 사진기가 섬을 돌면 땅 칸의 먼 모양 단계가 0.25초마다 바뀌어 물가 윤곽이 튐
    //  → 첫 화면에서는 섬 가운데 기준으로 한 번 정한 단계를 그대로 씀(돌아도 안 바뀜). 판이 시작되면 원래대로.
    const MENU = { on: false };
    function setMenu(b) { b = !!b; if (b !== MENU.on) { MENU.on = b; camXZ.t = -1; water.material.uniforms.uCalm.value = b ? 1 : 0; } }
    function setDist(k, max) { DQ.k = k; DQ.max = max || 0; camXZ.t = -1; }   // 다음 update 에서 바로 다시 계산
    // 12/21 BK '메이저 FPS 지도 수준': 미니맵용 항공사진 한 장 — 잠깐 거리 제한을 풀어 섬 전체 나무·덤불·땅을 다 보이게, 하늘·비·밀물 벽은 숨김. 돌려놓는 함수를 돌려줌
    function mapShot(cam) {
      const k0 = DQ.k, m0 = DQ.max, sv = [sky.visible, rain ? rain.visible : false, zone.wall.visible, zone.band.visible];
      DQ.k = 30; DQ.max = 0; if (_lf.last) _lf.last.fill(1e9);
      lodUpdate(cam); cellsUpdate(0, 0); terrain.userData.lod(0, 0, 6);
      for (const q of inner) q.mesh.visible = false;
      sky.visible = false; if (rain) rain.visible = false; zone.wall.visible = zone.band.visible = false;
      return () => {
        DQ.k = k0; DQ.max = m0; if (_lf.last) _lf.last.fill(1e9); camXZ.t = -1;
        sky.visible = sv[0]; if (rain) rain.visible = sv[1]; zone.wall.visible = sv[2]; zone.band.visible = sv[3];
        if (opts.camera) lodUpdate(opts.camera);
      };
    }
    // 12/15 잎 덩어리(타원체) 목록: 3인칭 운전 사진기가 야자·나무 잎 속에 들지 않게 island.js 가 앞으로 당김. 16m 칸으로 나눔
    const crowns = (() => {
      const CS = 16, cells = new Map(), add = (x, y, z, rx, ry) => { const k = Math.floor(x / CS) + "," + Math.floor(z / CS); let a = cells.get(k); if (!a) cells.set(k, a = []); a.push({ x, y, z, rx, ry }); };
      for (const p of P) {
        if (p.k === "palm") { const L = p.lean * 7 * p.s; add(p.x + Math.cos(p.rot) * L, p.y - 0.2 + 6.6 * p.s, p.z - Math.sin(p.rot) * L, 4.1 * p.s, 1.9 * p.s); }   // palmGeo: 줄기 끝(lean·7)에서 잎 3~4.2m, 위 1.3·아래 ~2.5 처짐
        else if (p.k === "citrus") add(p.x, p.y - 0.05 + 1.45 * p.s, p.z, 1.05 * p.s, 0.85 * p.s);
      }
      for (const it of D.inst.tree || []) { const c = Math.cos(it.rot), s = Math.sin(it.rot); add(it.x + (0.1 * c) * it.s, it.y + 5.0 * it.s, it.z - (0.1 * s) * it.s, 2.7 * it.s, 2.0 * it.s); }   // treeGeo 잎 덩어리 다섯(높이 3.1~6.2, 둘레 ~2.3)
      return { CS, near(x, z) { const out = [], i = Math.floor(x / CS), j = Math.floor(z / CS); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const c = cells.get(a + "," + b); if (c) for (const q of c) out.push(q); } return out; } };
    })();
    // 12/15: 차 ↔ 사진기 사이 덤불·풀 낮추기(island.js 가 3인칭 운전 때만 켬, r=0 끔)
    function setClear(ax, az, bx, bz, r) { (CLEAR.value || (CLEAR.value = new THREE.Vector4())).set(ax, az, bx, bz); CLEAR_R.value = r || 0; }
    const bodies = () => BODIES.value;   // 덤불 잎을 비켜 그릴 병사 자리(island.js 가 매 장면 채움)
    setTimeout(() => { root.userData.making = false; }, 0);
    return { root, setOwner, sunDir, fog, update, pickupMesh, sky, water, terrain, setDist, setMenu, crowns, setClear, bodies, variant: vid, look: V.light, rain, mapShot };
  }
  // 12/15 비안개 빗줄기: 선 한 묶음(그리기 1회). 위치는 꼭짓점 셰이더가 시간·사진기로 계산(매 장면 CPU 0, 새로 만드는 것 없음).
  // 사진기 둘레 36m 상자 안에서 떨어지며 돌고 돎. 폰 520줄 · PC 1400줄. 가까울수록 진하고 멀면 옅게(앞을 가리지 않게 아주 가늘고 흐림)
  function makeRain(mobile) {
    const n = mobile ? 520 : 1400, pos = new Float32Array(n * 6), R = ISLE_SIM.rng(4242);
    for (let i = 0; i < n; i++) { const x = R(), y = R(), z = R(); pos.set([x, y, z, x, y, z], i * 6); }   // 두 끝은 같은 자리(위 끝은 aEnd 로 늘림). 12/24: 끝점 y 를 1e-4 다르게 두었더니 상자를 돌아 나올 때 한 끝만 넘어가 22m 짜리 선이 번쩍였음
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const ends = new Float32Array(n * 2); for (let i = 0; i < n; i++) ends[i * 2 + 1] = 1; g.setAttribute("aEnd", new THREE.BufferAttribute(ends, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() } },
      vertexShader: `attribute float aEnd; uniform float uTime; uniform vec3 uCam; varying float vA;
        void main(){
          const float B = 36.0, HH = 22.0;
          vec3 s = position;
          float y = mod(s.y * HH - uTime * (15.0 + s.x * 4.0), HH) - HH * 0.45;
          vec2 xz = mod(s.xz * B - uCam.xz + B * 0.5, B) - B * 0.5;
          vec3 w = vec3(uCam.x + xz.x, uCam.y + y, uCam.z + xz.y);
          w += vec3(0.10, 1.0, 0.04) * aEnd * 0.75;                     // 빗줄기 길이(살짝 비스듬)
          float d = length(xz);
          vA = (1.0 - smoothstep(6.0, 18.0, d)) * (0.55 + 0.45 * smoothstep(1.5, 4.0, d)) * (0.35 + 0.65 * aEnd);   // 눈앞 1.5m 안은 옅게(조준을 안 가림)
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(0.84, 0.88, 0.93, vA * 0.42); }`,
    });
    const m = new THREE.LineSegments(g, mat); m.frustumCulled = false; m.renderOrder = 3; m.userData.cat = "rain";
    return m;
  }

  return { build, buildSteps, drawOwner, pickupMesh, paintGun, addRifleParts, mergeByMat, trimM, trimBox, VARIANTS, VARIANT_IDS };
})();
