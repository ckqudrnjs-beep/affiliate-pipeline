/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 사격장 그림(12/26): 바닷가 마을 연습장 — 초가 정자·판자 탁자·현무암 돌담·옹기 장독·징·쇠판·짚 허수아비.
// 새 그림 파일 없음: 이미 있는 나무·돌 사진 무늬(tex/town/planks, tex/gnd_rock) + 코드로 그린 짚·삼베·옷감·쇠·유약 무늬.
// 좌표: 안쪽 묶음 F 는 x = 오른쪽(s), y = 높이, z = -앞(d). 자리·크기는 island-sim.js rangeBuild 의 맞는 판정과 같음.
window.ISLE_RANGE = (() => {
  "use strict";
  let THREE, LO = false;
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  // ───────── 난수·물결 무늬 ─────────
  let seed = 1;
  function R() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  const rr = (a, b) => a + (b - a) * R();
  const rnd = (a, b) => a + (b - a) * Math.random();
  function h3(x, y, z) { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function n3(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    return lerp(lerp(lerp(h3(i, j, k), h3(i + 1, j, k), u), lerp(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), lerp(lerp(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), lerp(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
  }

  // ───────── 무늬 ─────────
  function cvs(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); if (draw) draw(g, w, h); return c; }
  function tx(c, srgb, edge) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = edge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = LO ? 2 : 6; return t; }
  // 높이 그림 → 법선맵
  function nrm(c, k) {
    const w = c.width, h = c.height, s = c.getContext("2d").getImageData(0, 0, w, h).data;
    return tx(cvs(w, h, g => {
      const im = g.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) { const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, y0 = y * w;
        for (let x = 0; x < w; x++) {
          const dx = (s[(y0 + (x + 1) % w) * 4] - s[(y0 + (x + w - 1) % w) * 4]) / 255 * k, dy = (s[(yd + x) * 4] - s[(yu + x) * 4]) / 255 * k, q = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y0 + x) * 4;
          d[i] = (-dx * q * 0.5 + 0.5) * 255; d[i + 1] = (dy * q * 0.5 + 0.5) * 255; d[i + 2] = (q * 0.5 + 0.5) * 255; d[i + 3] = 255;
        } }
      g.putImageData(im, 0, 0);
    }));
  }
  function jpg(path, sz, srgb) {
    const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LO ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const im = new Image();
    im.onload = () => { t.image = sz < 512 ? cvs(256, 256, g => g.drawImage(im, 0, 0, 256, 256)) : im; t.needsUpdate = true; };
    im.src = path; return t;
  }
  const grey = (v, a) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
  function spot(g, x, y, r, stops) { const q = g.createRadialGradient(x, y, 0, x, y, r); for (const [k, c] of stops) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // 번진 얼룩(이어 붙여도 이음새 없음)
  function blot(g, w, h, n, r0, r1, col, a) {
    for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = rr(r0, r1) * w, k = a * rr(0.4, 1);
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue; spot(g, x + ox, y + oy, r, [[0, `rgba(${col},${k})`], [1, `rgba(${col},0)`]]); } }
  }
  function blotIn(g, x0, y0, w, h, n, col, a) { g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); for (let i = 0; i < n; i++) spot(g, x0 + R() * w, y0 + R() * h, rr(0.03, 0.14) * w, [[0, `rgba(${col},${a * rr(0.3, 1)})`], [1, `rgba(${col},0)`]]); g.restore(); }
  // 짚: 올이 세로(v 방향)
  function strawTex(sz) {
    const lines = []; for (let i = 0; i < 1500; i++) lines.push([R(), R(), rr(0.15, 0.6), rr(-0.02, 0.02), rr(0.8, 2.6) / 512, R()]);
    const go = (g, w, hgt) => {
      g.fillStyle = hgt ? "#303030" : "#54462f"; g.fillRect(0, 0, w, w);
      for (const [x, y, l, k, t, b] of lines) {
        g.lineWidth = Math.max(0.8, t * w);
        g.strokeStyle = hgt ? grey(70 + 170 * b, 0.9) : b < 0.16 ? "rgba(74,56,30,.8)" : `rgb(${128 + 72 * b | 0},${114 + 68 * b | 0},${82 + 58 * b | 0})`;
        for (const oy of [0, -w]) for (const ox of [-w, 0, w]) { if (ox && (ox < 0 ? x < 0.97 : x > 0.03)) continue; g.beginPath(); g.moveTo(x * w + ox, y * w + oy); g.quadraticCurveTo((x + k) * w + ox, (y + l / 2) * w + oy, (x + k * 0.4) * w + ox, (y + l) * w + oy); g.stroke(); }
      }
      if (!hgt) { blot(g, w, w, 16, 0.08, 0.25, "60,48,34", 0.28); blot(g, w, w, 10, 0.05, 0.2, "214,200,164", 0.2); }
    };
    return [tx(cvs(sz, sz, g => go(g, sz, 0)), true), nrm(cvs(sz, sz, g => go(g, sz, 1)), 2.2)];
  }
  // 삼베 자루: 굵은 올 + 때
  function burlapTex(sz) {
    const N = 48, hc = cvs(sz, sz, (g, w) => {
      g.fillStyle = "#1c1c1c"; g.fillRect(0, 0, w, w); const p = w / N;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = (i + j) & 1, b = 150 + 95 * h3(q ? j : i, q, 3); g.fillStyle = grey(b, 1); if (q) g.fillRect(i * p - p * 0.25, j * p + p * 0.14, p * 1.5, p * 0.72); else g.fillRect(i * p + p * 0.14, j * p - p * 0.25, p * 0.72, p * 1.5); }
    });
    const c = cvs(sz, sz, (g, w) => {
      g.fillStyle = "#ab9b7c"; g.fillRect(0, 0, w, w); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.62; g.drawImage(hc, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      blot(g, w, w, 22, 0.05, 0.22, "70,52,30", 0.4); blot(g, w, w, 14, 0.04, 0.16, "224,206,168", 0.3); blot(g, w, w, 5, 0.03, 0.08, "44,34,24", 0.5);
    });
    return [tx(c, true), nrm(hc, 1.5)];
  }
  // 옷감 판: 왼쪽 반 = 웃옷(u 0.25 가 앞섶), 오른쪽 반 = 바지·조끼용. 밝은 회색에 한 벌마다 옷 색을 곱함
  function clothTex(sz) {
    const W = sz * 2, H = sz, k = sz / 512, col = cvs(W, H), hgt = cvs(W, H), g = col.getContext("2d"), q = hgt.getContext("2d");
    g.fillStyle = "#cbc7bf"; g.fillRect(0, 0, W, H); q.fillStyle = "#808080"; q.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) { g.fillStyle = grey(y % 4 ? 0 : 255, 0.05); g.fillRect(0, y, W, 1); }
    for (let i = 0; i < 2600; i++) { const x = R() * W, y = R() * H, l = rr(6, 40) * k, v = R(); g.fillStyle = grey(v < 0.5 ? 60 : 250, 0.08); q.fillStyle = grey(v * 255, 0.12); for (const c of [g, q]) if (i & 1) c.fillRect(x, y, l, 1); else c.fillRect(x, y, 1, l); }
    // 구김: 어두운 골 + 밝은 등
    for (let i = 0; i < 190; i++) { const x = R() * W, y = R() * H, a = rr(-0.9, 0.9) + (R() < 0.5 ? PI / 2 : 0), l = rr(30, 110) * k, bx = rr(-8, 8) * k, by = rr(-8, 8) * k; for (const [e, c] of [[0, 30], [2.5, 250]]) for (const cx of [g, q]) { cx.strokeStyle = grey(c, cx === q ? 0.34 : 0.14); cx.lineWidth = 4 * k; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(x, y + e * k); cx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + bx, y + Math.sin(a) * l * 0.5 + by + e * k, x + Math.cos(a) * l, y + Math.sin(a) * l + e * k); cx.stroke(); } }
    const stitch = (x0, y0, x1, y1) => { g.strokeStyle = "rgba(40,36,30,.6)"; g.lineWidth = 1.4 * k; g.setLineDash([5 * k, 4 * k]); g.beginPath(); g.moveTo(x0 * k, y0 * k); g.lineTo(x1 * k, y1 * k); g.stroke(); g.setLineDash([]); };
    const seam = (x0, y0, x1, y1, w) => { for (const [c, s, e] of [[g, "rgba(26,22,18,.62)", 0], [q, "rgba(0,0,0,.8)", 1]]) { c.strokeStyle = s; c.lineWidth = (w + e) * k; c.beginPath(); c.moveTo(x0 * k, y0 * k); c.lineTo(x1 * k, y1 * k); c.stroke(); } };
    const patch = (x, y, w, h, c, a) => { for (const cx of [g, q]) { cx.save(); cx.translate(x * k, y * k); cx.rotate(a); cx.fillStyle = cx === g ? c : "rgba(200,200,200,.8)"; cx.fillRect(-w / 2 * k, -h / 2 * k, w * k, h * k); cx.strokeStyle = cx === g ? "rgba(40,32,24,.75)" : "rgba(40,40,40,.8)"; cx.lineWidth = 2 * k; if (cx === g) cx.setLineDash([6 * k, 5 * k]); cx.strokeRect((-w / 2 + 3) * k, (-h / 2 + 3) * k, (w - 6) * k, (h - 6) * k); cx.restore(); } };
    seam(136, 0, 136, 512, 4); stitch(122, 0, 122, 512); seam(384, 0, 384, 512, 2); seam(0, 150, 512, 150, 2); stitch(0, 157, 512, 157);
    for (let i = 0; i < 5; i++) { const y = 90 + i * 88; for (const [c, s, r, x, e] of [[g, "#2f2a24", 5.5, 129, 0], [g, "rgba(230,220,200,.5)", 1.8, 127.5, -2], [q, "#fff", 6, 129, 0]]) { c.fillStyle = s; c.beginPath(); c.arc(x * k, (y + e) * k, r * k, 0, TAU); c.fill(); } }
    for (const px of [62, 170]) { g.fillStyle = "rgba(0,0,0,.1)"; g.fillRect(px * k, 300 * k, 46 * k, 70 * k); seam(px, 300, px + 46, 300, 4); stitch(px, 370, px + 46, 370); stitch(px, 300, px, 370); stitch(px + 46, 300, px + 46, 370); }
    patch(206, 232, 44, 40, "rgba(150,120,84,.85)", 0.1); patch(330, 330, 70, 58, "rgba(120,132,138,.8)", -0.08);
    seam(700, 0, 700, 512, 2); seam(956, 0, 956, 512, 2); patch(832, 250, 60, 80, "rgba(140,112,82,.85)", 0.05);
    for (let i = 0; i < 7; i++) { g.fillStyle = "rgba(30,24,18,.5)"; g.beginPath(); g.ellipse(rr(520, 1010) * k, rr(20, 500) * k, rr(3, 7) * k, rr(2, 4) * k, R() * 3, 0, TAU); g.fill(); }
    blot(g, W, H, 26, 0.02, 0.1, "84,66,44", 0.42); blot(g, W, H, 14, 0.02, 0.08, "240,236,226", 0.35);
    const f = g.createLinearGradient(0, H * 0.62, 0, H); f.addColorStop(0, "rgba(82,62,40,0)"); f.addColorStop(1, "rgba(82,62,40,.55)"); g.fillStyle = f; g.fillRect(0, H * 0.62, W, H * 0.38);
    return [tx(col, true), nrm(hgt, 2.4)];
  }
  // 쇠 무늬: 왼쪽 반 = 망치 자국 놋쇠, 오른쪽 위 = 총알 맞은 쇠판, 오른쪽 아래 = 녹슨 무쇠(사슬)
  function metalTex(sz) {
    const W = sz * 2, H = sz, col = cvs(W, H), hgt = cvs(W, H), g = col.getContext("2d"), q = hgt.getContext("2d");
    q.fillStyle = "#808080"; q.fillRect(0, 0, W, H); g.fillStyle = "#5a421f"; g.fillRect(0, 0, H, H);
    spot(g, H / 2, H / 2, H / 2, [[0, "#d9b25e"], [0.26, "#b98a3b"], [0.3, "#8a6227"], [0.62, "#b4853a"], [0.86, "#94692c"], [1, "#5a421f"]]);
    for (let i = 0; i < 520; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.48 * H, x = H / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r, s = rr(0.014, 0.03) * H; spot(g, x, y, s, [[0, "rgba(255,224,150,.2)"], [0.75, "rgba(70,44,14,.2)"], [1, "rgba(70,44,14,0)"]]); spot(q, x, y, s, [[0, "rgba(20,20,20,.55)"], [0.75, "rgba(230,230,230,.3)"], [1, "rgba(230,230,230,0)"]]); }
    for (const r of [0.3, 0.44]) for (const [cx, c, w] of [[g, "rgba(58,36,12,.55)", 0.008], [q, "rgba(0,0,0,.7)", 0.012]]) { cx.strokeStyle = c; cx.lineWidth = w * H; cx.beginPath(); cx.arc(H / 2, H / 2, r * H, 0, TAU); cx.stroke(); }
    blotIn(g, 0, 0, H, H, 14, "62,84,62", 0.35); blotIn(g, 0, 0, H, H, 10, "52,32,14", 0.4);
    g.fillStyle = "#6d6a64"; g.fillRect(H, 0, H, H); blotIn(g, H, 0, H, H, 26, "104,72,48", 0.3); blotIn(g, H, 0, H, H, 30, "150,150,146", 0.4); blotIn(g, H, 0, H, H, 20, "40,34,30", 0.4);
    for (let i = 0; i < 26; i++) {
      const x = H + (0.5 + (R() + R() - 1) * 0.44) * H, y = (0.3 + (R() + R() - 1) * 0.25) * H, s = rr(0.02, 0.042) * H;
      for (let j = 0; j < 14; j++) { const a = R() * TAU, l = s * rr(0.8, 2.3); g.strokeStyle = "rgba(196,194,188,.34)"; g.lineWidth = rr(1, 3) * sz / 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      spot(g, x, y, s, [[0, "#4a4844"], [0.3, "#8d8b86"], [0.7, "#c6c4be"], [1, "rgba(190,188,182,0)"]]); spot(q, x, y, s, [[0, "#101010"], [0.55, "#707070"], [0.75, "#e8e8e8"], [1, "rgba(128,128,128,0)"]]);
    }
    g.fillStyle = "#4e4540"; g.fillRect(H, H * 0.62, H, H * 0.38); blotIn(g, H, H * 0.62, H, H * 0.38, 40, "122,68,34", 0.6); blotIn(g, H, H * 0.62, H, H * 0.38, 24, "128,124,118", 0.45);
    return [tx(col, true), nrm(hgt, 2)];
  }
  // 옹기 유약: 흘러내린 잿물 + 손가락으로 훑은 물결무늬 + 어깨 띠
  function glazeTex(sz) {
    const hc = cvs(sz, sz, (g, w) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, w); for (let i = 0; i < 40; i++) { g.fillStyle = grey(R() * 255, 0.1); g.fillRect(0, R() * w, w, rr(1, 5)); } });
    const c = cvs(sz, sz, (g, w) => {
      const f = g.createLinearGradient(0, 0, 0, w); f.addColorStop(0, "#5b331b"); f.addColorStop(0.35, "#6d3d1f"); f.addColorStop(0.75, "#57301a"); f.addColorStop(1, "#7a5334"); g.fillStyle = f; g.fillRect(0, 0, w, w);
      blot(g, w, w, 24, 0.04, 0.18, "28,14,8", 0.5); blot(g, w, w, 18, 0.03, 0.12, "158,96,50", 0.4);
      for (let i = 0; i < 46; i++) { const x = R() * w, l = rr(0.1, 0.45) * w, q = g.createLinearGradient(0, w * 0.2, 0, w * 0.2 + l); q.addColorStop(0, "rgba(30,14,8,.4)"); q.addColorStop(1, "rgba(30,14,8,0)"); g.fillStyle = q; g.fillRect(x, w * 0.2, rr(2, 9) * w / 512, l); }
      for (const [cx, s, lw] of [[g, "rgba(166,110,62,.75)", 5], [hc.getContext("2d"), "rgba(20,20,20,.7)", 6]]) {
        cx.strokeStyle = s; cx.lineWidth = lw * w / 512;
        for (let k = 0; k < 3; k++) { cx.beginPath(); for (let x = 0; x <= w; x += 4) { const y = w * (0.42 + k * 0.022) + Math.sin(x / w * TAU * 5) * w * 0.035; if (x) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.stroke(); }
        for (const y of [0.3, 0.315, 0.6]) { cx.beginPath(); cx.moveTo(0, y * w); cx.lineTo(w, y * w); cx.stroke(); }
      }
      const s = g.createLinearGradient(0, w * 0.82, 0, w); s.addColorStop(0, "rgba(150,128,98,0)"); s.addColorStop(1, "rgba(150,128,98,.6)"); g.fillStyle = s; g.fillRect(0, w * 0.82, w, w * 0.18);
    });
    return [tx(c, true), nrm(hc, 1.6)];
  }
  // 나무에 칠한 그림: 탄착판 과녁(왼쪽 위 3/4 × 9/16)·거리 숫자. 결 따라 벗겨짐
  const NUMS = [10, 20, 30, 50, 75, 100], numUV = i => i < 4 ? [0.75, 0.140625 * i, 1, 0.140625 * (i + 1)] : [0.25 * (i - 4), 0.5625, 0.25 * (i - 3), 0.703125];
  function paintTex(sz) {
    return tx(cvs(sz, sz, (g, w) => {
      const bw = w * 0.75, bh = w * 0.5625, cx = bw / 2, cy = bh / 2, m = bw / 3.2;
      g.strokeStyle = g.fillStyle = "#e9e3d2"; g.lineCap = "round";
      for (const [r, t] of [[1.02, 0.05], [0.74, 0.045], [0.46, 0.045]]) { g.lineWidth = t * m; g.beginPath(); for (let a = 0; a <= 64; a++) { const q = a / 64 * TAU, k = r * m * (1 + 0.012 * Math.sin(q * 3 + r * 9)); if (a) g.lineTo(cx + Math.cos(q) * k, cy + Math.sin(q) * k); else g.moveTo(cx + k, cy); } g.stroke(); }
      g.beginPath(); g.arc(cx, cy, 0.17 * m, 0, TAU); g.fill();
      g.lineWidth = 0.022 * m; for (const [x0, y0, x1, y1] of [[-1.32, 0, -0.3, 0], [0.3, 0, 1.32, 0], [0, -1.1, 0, -0.3], [0, 0.3, 0, 1.1]]) { g.beginPath(); g.moveTo(cx + x0 * m, cy + y0 * m); g.lineTo(cx + x1 * m, cy + y1 * m); g.stroke(); }
      g.textAlign = "center"; g.textBaseline = "middle";
      NUMS.forEach((n, i) => { const [u0, v0, u1, v1] = numUV(i); g.save(); g.translate((u0 + u1) / 2 * w, ((v0 + v1) / 2 + 0.008) * w); g.rotate(rr(-0.03, 0.03)); g.font = `700 ${0.115 * w | 0}px sans-serif`; g.fillText(String(n), -0.02 * w, 0, 0.17 * w); g.font = `700 ${0.05 * w | 0}px sans-serif`; g.fillText("m", (n > 99 ? 0.098 : 0.074) * w, 0.028 * w); g.restore(); });
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${rr(0.15, 0.75)})`; g.fillRect(R() * w, R() * w, rr(0.6, 2.6) * w / 1024, rr(6, 60) * w / 1024); }
      for (let i = 0; i < 90; i++) { const r = rr(4, 18) * w / 1024; g.fillStyle = `rgba(0,0,0,${rr(0.3, 0.8)})`; g.beginPath(); g.ellipse(R() * w, R() * w, r * 0.5, r, 0, 0, TAU); g.fill(); }
      g.globalCompositeOperation = "source-over";
      // 묵은 총알 구멍(뜯긴 나뭇결)
      for (let i = 0; i < 58; i++) { const a = R() * TAU, r = Math.abs(R() + R() - 1) * 1.15 * m, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.9, s = rr(0.011, 0.018) * m; g.fillStyle = "rgba(206,170,120,.75)"; g.beginPath(); g.ellipse(x, y, s * 1.5, s * rr(2, 3.6), 0, 0, TAU); g.fill(); g.fillStyle = "rgba(14,9,6,.96)"; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
    }), true, true);
  }

  // ───────── 정점 모으개 ─────────
  function GB() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0; this.m = null; this.k = null; }
  GB.prototype.vert = function (x, y, z, nx, ny, nz, u, v, r, g, b) {
    if (this.m) { const e = this.m.elements, X = x, Y = y, Z = z, A = nx, B = ny, C = nz; x = e[0] * X + e[4] * Y + e[8] * Z + e[12]; y = e[1] * X + e[5] * Y + e[9] * Z + e[13]; z = e[2] * X + e[6] * Y + e[10] * Z + e[14]; nx = e[0] * A + e[4] * B + e[8] * C; ny = e[1] * A + e[5] * B + e[9] * C; nz = e[2] * A + e[6] * B + e[10] * C; }
    if (this.k) { const q = this.k(x, y, z); r *= q; g *= q; b *= q; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(r, g, b); return this.v++;
  };
  GB.prototype.quad = function (P, N, U, c) { const v = this.v; for (let k = 0; k < 4; k++) this.vert(P[k][0], P[k][1], P[k][2], N[0], N[1], N[2], U[k][0], U[k][1], c[0], c[1], c[2]); this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); };
  GB.prototype.geo = function () {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute("position", new F(this.p, 3)); g.setAttribute("normal", new F(this.n, 3)); g.setAttribute("uv", new F(this.u, 2)); g.setAttribute("color", new F(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  };
  // 휘는 면: P(u,v,out) 를 격자로 찍고 법선은 가까운 점 차이로(이음새 없음)
  function surf(g, nu, nv, P, uvf, col, flip) {
    const a = [0, 0, 0], b = [0, 0, 0], d = [0, 0, 0], q = [0, 0], cc = [1, 1, 1], v0 = g.v, e = 0.004;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, vs = clamp(v, 0.012, 0.988);
      P(u - e, vs, a); P(u + e, vs, b); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      P(u, vs - e, a); P(u, vs + e, b); const wx = b[0] - a[0], wy = b[1] - a[1], wz = b[2] - a[2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = (flip ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1);
      P(u, v, d); uvf(u, v, q, d); if (typeof col === "function") col(u, v, cc, d); else { cc[0] = col[0]; cc[1] = col[1]; cc[2] = col[2]; }
      g.vert(d[0], d[1], d[2], nx * l, ny * l, nz * l, q[0], q[1], cc[0], cc[1], cc[2]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = v0 + j * (nu + 1) + i; if (flip) g.i.push(k, k + nu + 2, k + 1, k, k + nu + 1, k + nu + 2); else g.i.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
  }
  // 층마다 반지름을 주는 통(rings: [y, rx, rz, cx, cz]); wob = 구김 크기
  function loft(g, rings, seg, nv, o) {
    const N = rings.length - 1, pw = o.pw || 1, sd = o.sd || 0, w = o.wob || 0, fr = o.fr || 9;
    const at = (v, k) => { const f = clamp(v, 0, 1) * N, i = Math.min(N - 1, f | 0), t = f - i, p1 = rings[i][k] || 0, p2 = rings[i + 1][k] || 0; if (!k) return lerp(p1, p2, t); const p0 = rings[Math.max(0, i - 1)][k] || 0, p3 = rings[Math.min(N, i + 2)][k] || 0; return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
    surf(g, seg, nv, (u, v, out) => {
      const a = u * TAU, c = Math.cos(a), s = Math.sin(a), y = at(v, 0), ra = Math.max(0, at(v, 1)), rb = Math.max(0, at(v, 2));
      const k = w ? w * Math.min(1, ra * 14) * (n3(c * 1.6 + sd, y * fr, s * 1.6) + 0.5 * n3(c * 3.4, y * fr * 2 + sd, s * 3.4)) : 0;
      out[0] = at(v, 3) + Math.sign(c) * Math.pow(Math.abs(c), pw) * (ra + k); out[1] = y; out[2] = at(v, 4) - Math.sign(s) * Math.pow(Math.abs(s), pw) * (rb + k);
    }, o.uv, o.col);
  }
  // 길을 따라가는 줄(새끼줄·막대): 짚 무늬를 비스듬히 감아 꼬임을 냄
  function rope(g, pts, r, seg, col, uv) {
    const n = pts.length, v0 = g.v; let L = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; if (i) L += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const ax = Math.abs(ty) > 0.8 ? 1 : 0, ay = 1 - ax;
      let ux = -tz * ay, uy = tz * ax, uz = tx * ay - ty * ax; l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
      const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux;
      for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, c = Math.cos(t), s = Math.sin(t), nx = ux * c + wx * s, ny = uy * c + wy * s, nz = uz * c + wz * s; g.vert(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, uv ? uv[0] + (uv[2] - uv[0]) * j / seg : j / seg * 0.12 + L * 1.5, uv ? uv[1] + (uv[3] - uv[1]) * i / (n - 1) : L * 1.1, col[0], col[1], col[2]); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const k = v0 + i * (seg + 1) + j; g.i.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
  }
  // 고리(cx,cy,cz 둘레 r) — 묶은 줄
  function ring(g, cx, cy, cz, r, th, n, seg, col, wav) { const P = []; for (let j = 0; j <= n; j++) { const a = j / n * TAU; P.push([cx + Math.cos(a) * r, cy + (wav || 0) * Math.sin(a * 2 + cy * 40), cz - Math.sin(a) * r]); } rope(g, P, th, seg, col); }
  // 모서리 깎은 상자. ax = 결 방향(0 x,1 y,2 z). 판자 사진에서 한 장씩 잘라 씀
  const STR = [31, 86, 143, 201, 258, 315, 373, 430].map(x => (x + 3) / 512), SW = 51 / 512;
  function plank(g, cx, cy, cz, hx, hy, hz, ax, col, bev, rot) {
    const H = [hx, hy, hz], S = STR[R() * 8 | 0], V0 = R(), T = 2.2, B = LO ? 0 : Math.min(bev === undefined ? 0.008 : bev, hx * 0.5, hy * 0.5, hz * 0.5), sv = g.m;
    if (rot) { g.m = rot.clone().setPosition(cx, cy, cz); if (sv) g.m.premultiply(sv); cx = cy = cz = 0; }
    const C = [cx, cy, cz], end = [col[0] * 0.62, col[1] * 0.6, col[2] * 0.58], edge = [col[0] * 0.8, col[1] * 0.78, col[2] * 0.76];
    const emit = (P, N, f, c) => {
      const a = P[0], b = P[1], d = P[2], x = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), y = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), z = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (x * N[0] + y * N[1] + z * N[2] < 0) P.reverse();
      const v = g.v, o1 = f === ax ? (ax + 1) % 3 : 3 - ax - f, o2 = (ax + 2) % 3, wd = H[o1] * 2, m = wd > 0.3 ? wd / 0.3 : Math.min(1, wd / 0.22);
      for (const p of P) { const tu = f === ax ? S + SW * (0.5 + 0.4 * p[o1] / H[o1]) : S + SW * m * (0.5 + 0.5 * p[o1] / H[o1]), tv = f === ax ? V0 + p[o2] * 0.12 : V0 + p[ax] / T; g.vert(p[0] + C[0], p[1] + C[1], p[2] + C[2], N[0], N[1], N[2], tu, tv, c[0], c[1], c[2]); }
      g.i.push(v, v + 1, v + 2, v, v + 2, v + 3);
    };
    for (let f = 0; f < 3; f++) { const o = (f + 1) % 3, q = (f + 2) % 3;
      for (const s of [-1, 1]) { const N = [0, 0, 0]; N[f] = s; emit([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(e => { const p = [0, 0, 0]; p[f] = s * H[f]; p[o] = e[0] * (H[o] - B); p[q] = e[1] * (H[q] - B); return p; }), N, f, f === ax ? end : col); }
      const o2 = 3 - ax - f; if (B && f !== ax && f < o2) for (const s of [-1, 1]) for (const t of [-1, 1]) { const N = [0, 0, 0]; const a = H[f] < H[o2] ? 0.93 : 0.37; N[f] = s * a; N[o2] = t * (1.3 - a); emit([[1, 0, -1], [0, 1, -1], [0, 1, 1], [1, 0, 1]].map(e => { const p = [0, 0, 0]; p[f] = s * (H[f] - (e[0] ? 0 : B)); p[o2] = t * (H[o2] - (e[1] ? 0 : B)); p[ax] = e[2] * (H[ax] - B); return p; }), N, f, edge); }
    }
    g.m = sv;
  }
  // 통나무(y0→y1), 살짝 울퉁불퉁
  function log(g, x, z, y0, y1, r, seg, col, o = {}) {
    const S = STR[R() * 8 | 0], V = R(), sd = R() * 50, dx = o.dx || 0, dz = o.dz || 0, w = o.w === undefined ? 0.05 : o.w;
    surf(g, seg, o.nv || (LO ? 2 : 5), (u, v, out) => { const a = u * TAU, c = Math.cos(a), s = Math.sin(a), y = lerp(y0, y1, v), q = r * (1 + w * n3(c * 1.3 + sd, y * 2.2, s * 1.3)); out[0] = x + dx * v + c * q; out[1] = y; out[2] = z + dz * v - s * q; }, (u, v, q) => { q[0] = S + SW * (0.5 - 0.5 * Math.cos(u * TAU)); q[1] = V + v * (y1 - y0) / 2.2; }, o.col || col);
    const v0 = g.v; g.vert(x + dx, y1, z + dz, 0, 1, 0, S + SW / 2, V, col[0] * 0.9, col[1] * 0.85, col[2] * 0.8);
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; g.vert(x + dx + Math.cos(a) * r * 0.985, y1, z + dz - Math.sin(a) * r * 0.985, 0, 1, 0, S + SW * (0.5 + 0.4 * Math.cos(a)), V + 0.03 * Math.sin(a), col[0] * 0.75, col[1] * 0.7, col[2] * 0.65); } for (let j = 0; j < seg; j++) g.i.push(v0, v0 + 1 + j, v0 + 2 + j);
  }
  // 짚 다발: 가는 잎을 부채꼴로(dir 1 위, -1 아래)
  function tuft(g, x, y, z, dir, n, len, r0, spread, col) {
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, c = Math.cos(a), s = Math.sin(a), l = len * rr(0.55, 1.1), k = spread * rr(0.3, 1.2), w = rr(0.004, 0.009) * dir, t = rr(0.65, 1.2), u = R(), v = R(), v0 = g.v, sag = dir > 0 ? -0.18 * l * k : 0;
      const bx = x + c * r0, bz = z + s * r0, mx = bx + c * k * l * 0.45, mz = bz + s * k * l * 0.45, X = col[0] * t, Y = col[1] * t, Z = col[2] * t;
      g.vert(bx - s * w, y, bz + c * w, c, 0.4, s, u, v, X * 0.7, Y * 0.7, Z * 0.7); g.vert(bx + s * w, y, bz - c * w, c, 0.4, s, u + 0.02, v, X * 0.7, Y * 0.7, Z * 0.7);
      g.vert(mx + s * w, y + dir * l * 0.55, mz - c * w, c, 0.4, s, u + 0.02, v + 0.1, X, Y, Z); g.vert(mx - s * w, y + dir * l * 0.55, mz + c * w, c, 0.4, s, u, v + 0.1, X, Y, Z);
      g.vert(bx + c * k * l, y + dir * l + sag, bz + s * k * l, c, 0.4, s, u + 0.01, v + 0.2, X * 1.15, Y * 1.15, Z * 1.1);
      g.i.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3, v0 + 3, v0 + 2, v0 + 4);
    }
  }

  function mat(o, lift = 0.06) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.9, metalness: 0 }, o));
    // 그늘이 새까맣게 죽지 않게 바탕을 조금 올림(섬의 다른 물건과 같은 방식)
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.2, 1.0, 0.8) * ${lift.toFixed(3)};`); };
    m.customProgramCacheKey = () => "rg" + lift; return m;
  }

  function build(st, o) {
    THREE = window.THREE; LO = !!o.mobile || !o.qual; seed = 7717;
    const S = window.ISLE_SIM, world = st.world, g = world.range, T = g.things, G = g.G, TS = o.tex || 512, cz = LO ? 256 : 512;
    const root = new THREE.Group(), F = new THREE.Group(); root.name = "range"; F.position.set(g.x, 0, g.z); F.rotation.y = g.yaw; root.add(F);
    const H = (d, s) => S.heightAt(world, g.x + g.ux * d + g.rx * s, g.z + g.uz * d + g.rz * s);
    const V2 = (x, y) => new THREE.Vector2(x, y), M4 = () => new THREE.Matrix4(), K = (a, b) => LO ? a : b, TP = k => T.filter(t => t.k === k);

    const tp = "tex/town/planks_", ts = TS >= 1024 ? "1k" : "512", ver = ".jpg?v=20261216", M = {};
    M.wood = mat({ map: jpg(tp + "d_" + ts + ver, TS, true), normalMap: jpg(tp + "n_" + ts + ver, TS), roughnessMap: jpg(tp + "r_512" + ver, TS), roughness: 1, normalScale: V2(1.1, 1.1) }, 0.1);
    M.stone = mat({ map: jpg("tex/gnd_rock_c_512.jpg", TS, true), roughness: 0.95 });
    // 바위 법선맵 파일은 땅 재질 전용으로 눌러 담은 것이라 못 씀 → 색 사진의 밝기로 만듦
    { const im = new Image(); im.onload = () => { M.stone.normalMap = nrm(cvs(cz, cz, q => q.drawImage(im, 0, 0, cz, cz)), 1.6); M.stone.needsUpdate = true; }; im.src = "tex/gnd_rock_c_512.jpg"; }
    { const [c, n] = strawTex(cz); M.straw = mat({ map: c, normalMap: n, roughness: 0.95, side: THREE.DoubleSide }, 0.11); }
    { const [c, n] = burlapTex(cz); M.burlap = mat({ map: c, normalMap: n, roughness: 1 }, 0.07); }
    { const [c, n] = clothTex(cz); M.cloth = mat({ map: c, normalMap: n, roughness: 0.95, side: THREE.DoubleSide }, 0.07); }
    { const [c, n] = metalTex(cz); M.metal = mat({ map: c, normalMap: n, roughness: 0.46, metalness: 0.35 }, 0.09); }
    { const [c, n] = glazeTex(cz); M.glaze = mat({ map: c, normalMap: n, roughness: 0.36, metalness: 0.02, normalScale: V2(0.8, 0.8) }, 0.07); }
    M.paint = mat({ map: paintTex(TS >= 512 ? 1024 : 512), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.plastic = mat({ map: jpg("tex/town/concrete_d_512" + ver, TS, true), normalMap: jpg("tex/town/concrete_n_512" + ver, TS), roughness: 0.55 });
    M.shade = new THREE.MeshBasicMaterial({ color: 0x0c0a06, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4, alphaMap: tx(cvs(64, 64, c => { c.fillStyle = "#000"; c.fillRect(0, 0, 64, 64); spot(c, 32, 32, 32, [[0, "#c0c0c0"], [0.45, "#6a6a6a"], [1, "#000"]]); }), false, true) });

    // ───────── 안 움직이는 것 ─────────
    const wood = new GB(), straw = new GB(), stone = new GB(), burl = new GB(), paint = new GB(), shade = new GB();
    // 볕에 바랜 회갈색 나무. 한 장마다 밝기·누른 정도가 다름
    const W = (k = 1) => { const b = k * rr(0.78, 1.22), y = rr(-0.12, 0.16); return [2.6 * b * (1 + y * 0.5), 3.2 * b * (1 + y * 0.1), 3.3 * b * (1 - y)]; };
    const ground = (gy, h = 0.35, lo = 0.5) => (x, y) => lerp(lo, 1, sm(-0.05, h, y - gy)), SC = [0.82, 0.8, 0.72];
    // 땅에 닿는 그늘(땅 높이를 따라 깖)
    const blob = (d, s, hs, hd) => { const wide = hs > 1.5, n = wide ? 6 : 2, v0 = shade.v; for (let j = 0; j <= 2; j++) for (let i = 0; i <= n; i++) { const S1 = s + (i / n * 2 - 1) * hs, D1 = d + (j - 1) * hd; shade.vert(S1, H(D1, S1) + 0.02, -D1, 0, 1, 0, wide ? (i === 0 ? 0 : i === n ? 1 : 0.5) : i / n, j / 2, 1, 1, 1); } for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const k = v0 + j * (n + 1) + i; shade.i.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } };
    const lash = (x, y, z, r, n = 3, th = 0.013) => { for (let i = 0; i < n; i++) ring(straw, x, y + (i - (n - 1) / 2) * th * 1.9, z, r, th, K(5, 7), 3, SC, 0.004); };
    const brace = (a, b, r, k) => { const q = STR[R() * 8 | 0]; rope(wood, [a, b], r, K(5, 8), W(k), [q, 0, q + SW, 0.45]); };

    // 정자: 통나무 기둥 다섯(주춧돌) + 도리·장선 + 갈대 자리 천장 + 새끼줄 그물을 덮은 초가지붕
    {
      wood.k = (x, y) => lerp(0.5, 1, sm(G - 0.05, G + 0.5, y)) * lerp(1, 1.25, sm(G + 2.5, G + 3.0, y));
      stone.k = (x, y) => lerp(0.45, 1, sm(G, G + 0.16, y));
      const posts = []; for (const s of [-7.1, 0, 7.1]) for (const d of [-4.1, 1.7]) if (s || d < 0) posts.push([d, s]);
      for (const [d, s] of posts) {
        log(wood, s, -d, G - 0.05, G + 3.02, 0.13, K(8, 14), W(0.92), { w: 0.06, nv: K(3, 6) });
        surf(stone, K(7, 12), K(2, 4), (u, v, q) => { const a = u * TAU, r = v < 0.55 ? 0.27 - 0.03 * v : lerp(0.2535, 0.05, (v - 0.55) / 0.45), k = 1 + 0.12 * n3(Math.cos(a) * 1.4 + s, v * 2, Math.sin(a) * 1.4 + d); q[0] = s + Math.cos(a) * r * k; q[1] = G - 0.12 + Math.min(1, v / 0.55) * 0.24 + Math.max(0, v - 0.55) * 0.03; q[2] = -d - Math.sin(a) * r * k; }, (u, v, q) => { q[0] = u * 0.9 + s; q[1] = v * 0.5; }, [0.62, 0.6, 0.57]);
        blob(d, s, 0.55, 0.55); lash(s, G + 2.72, -d, 0.142, 4);
        for (const q of [-1, 1]) if (Math.abs(s + q * 0.6) < 7.3) brace([s + q * 0.08, G + 2.3, -d], [s + q * 0.62, G + 2.88, -d], 0.045, 0.8);
      }
      const beam = (a, b, y, c, r, alongX) => { wood.m = alongX ? M4().makeRotationZ(-PI / 2).setPosition(a, y, c) : M4().makeRotationX(PI / 2).setPosition(c, y, a); log(wood, 0, 0, 0, b - a, r, r < 0.05 ? K(4, 6) : K(6, 10), W(0.8), { nv: r < 0.05 ? 1 : K(2, 5) }); wood.m = null; };
      beam(-7.75, 7.75, G + 2.93, 4.1, 0.1, true); beam(-7.75, 7.75, G + 2.93, -1.7, 0.1, true); beam(-7.75, 7.75, G + 2.95, 1.2, 0.08, true);
      for (const s of [-7.1, 0, 7.1]) beam(-1.95, 4.4, G + 2.82, s, 0.085, false);
      const nj = K(12, 24); for (let i = 0; i <= nj; i++) beam(-2.16, 4.56, G + 3.055, lerp(-7.5, 7.5, i / nj), 0.036, false);
      // 갈대 자리 천장(높이 = 맞는 판정 +3.1)
      { const y = G + 3.1, n = K(6, 12); for (let i = 0; i < n; i++) { const a = lerp(-7.6, 7.6, i / n), b = lerp(-7.6, 7.6, (i + 1) / n), t = rr(1.25, 1.6); straw.quad([[a, y, -2.2], [b, y, -2.2], [b, y, 4.6], [a, y, 4.6]], [0, -1, 0], [[a / 1.2, 0], [b / 1.2, 0], [b / 1.2, 5], [a / 1.2, 5]], [t, t * 0.94, t * 0.82]); } }
      // 지붕 겉: 둥근 네모 둘레를 따라 돌며 용마루로 모임
      const hx = 7.9, hz = 3.7, c0 = 1.2, per = [], cr = 0.9, X = hx - cr, Z = hz - cr, np = K(24, 54), qc = cr * PI / 2, seg = [2 * X, qc, 2 * Z, qc, 2 * X, qc, 2 * Z, qc], Lp = 4 * X + 4 * Z + 4 * qc;
      for (let i = 0; i <= np; i++) { let t = i / np * Lp, m = 0; while (m < 7 && t > seg[m]) t -= seg[m++]; const s = Math.sin(t / cr) * cr, c = Math.cos(t / cr) * cr; per.push([[-X + t, hz], [X + s, Z + c], [hx, Z - t], [X + c, -Z - s], [X - t, -hz], [-X - s, -Z - c], [-hx, -Z + t], [-X - c, Z + s]][m]); }
      const yk = k => G + 3.44 + 0.86 * Math.pow(1 - Math.pow(clamp(k, 0, 1), 1.75), 0.92);
      const pat = (u, k) => { const f = ((u % 1) + 1) % 1 * np, i = f | 0, t = f - i, A = per[i], B = per[i + 1], a = lerp(A[0], B[0], t), b = lerp(A[1], B[1], t); return [a / hx * (4.3 + 3.6 * k), b * k]; };
      surf(straw, np, K(6, 11), (u, v, q) => {
        const lo = v < 0.2, k = lo ? lerp(0.965, 1, Math.sin(v / 0.2 * PI / 2)) : 1 - (v - 0.2) / 0.8, p = pat(u, k), w = n3(p[0] * 1.6, v * 9, p[1] * 1.6);
        q[0] = p[0] * (1 + 0.004 * w); q[2] = c0 + p[1] * (1 + 0.01 * w); q[1] = lo ? lerp(G + 3.08, G + 3.44, v / 0.2) : yk(k) + 0.05 * w * (1 - Math.abs(k - 0.5)) + 0.05 * (1 - ((v - 0.2) / 0.8 * 5) % 1) - 0.05;
      }, (u, v, q) => { q[0] = u * 24; q[1] = v * 3.4; }, (u, v, c, p) => { const n = 0.5 + 0.5 * n3(p[0] * 0.8, 4, p[2] * 0.8), k = (v < 0.2 ? lerp(0.55, 1, v / 0.2) : 1 - 0.22 * (((v - 0.2) / 0.8 * 5) % 1)) * lerp(0.62, 0.98, n), gr = 0.18 * sm(0.55, 0.9, n3(p[0] * 1.3 + 9, 1, p[2] * 1.3) * 0.5 + 0.5); c[0] = k * (0.98 - gr); c[1] = k * 0.95; c[2] = k * (0.95 - gr); });
      // 처마 끝 짚
      { const n = K(56, 230); for (let i = 0; i < n; i++) { const u = (i + R()) / n, p = pat(u, 0.985), q = pat(u + 0.0011, 0.985), l = rr(0.0, 0.055), t = rr(0.55, 1.05), v0 = straw.v, x = p[0], z = c0 + p[1], dx = (q[0] - x) * 0.9, dz = (q[1] - p[1]) * 0.9, nx = x / hx, nz = p[1] / hz; straw.vert(x - dx, G + 3.16, z - dz, nx, 0.2, nz, u * 24, 0, t * 0.8, t * 0.76, t * 0.62); straw.vert(x + dx, G + 3.16, z + dz, nx, 0.2, nz, u * 24 + 0.05, 0, t * 0.8, t * 0.76, t * 0.62); straw.vert(x + nx * 0.03, G + 3.12 - l, z + nz * 0.03, nx, 0.2, nz, u * 24, 0.3, t, t * 0.95, t * 0.8); straw.i.push(v0, v0 + 2, v0 + 1); } }
      // 지붕을 누르는 새끼줄 그물(바닷바람)
      const top = (x, z) => yk(Math.max(0, (Math.abs(x) - 4.3) / 3.6, Math.abs(z) / hz)) + 0.022;
      const net = (f, n) => rope(straw, Array.from({ length: n + 1 }, (_, i) => f(i / n)), 0.022, 3, [0.72, 0.68, 0.58]);
      const nx = K(6, 10), nz = K(2, 5);
      for (let i = 0; i < nx; i++) { const x = lerp(-6.9, 6.9, i / (nx - 1)); net(t => { const e = t * 1.06 - 0.03, out = Math.max(0, -e, e - 1), z = lerp(-hz, hz, clamp(e, 0, 1)); return [x + 0.05 * n3(x, t * 6, 2), out > 0 ? G + 3.44 - out * 8 : top(x, z), c0 + z + Math.sign(z) * 0.03]; }, K(8, 13)); }
      for (let i = 0; i < nz; i++) { const z = lerp(-3.1, 3.1, i / (nz - 1)); net(t => { const x = lerp(-7.6, 7.6, t); return [x, top(x, z), c0 + z + 0.05 * n3(z * 3, t * 9, 7)]; }, K(9, 17)); }
      rope(straw, Array.from({ length: 12 }, (_, i) => [lerp(-4.7, 4.7, i / 11), G + 4.3 + 0.03 * Math.sin(i * 2.1), c0]), 0.075, K(5, 8), [0.85, 0.8, 0.68]);
      // 뒷벽: 가로 판자 다섯 줄 + 위 막대 + 샛기둥 + 걸어 둔 새끼줄 타래
      for (let r = 0; r < 5; r++) { let x = -7.2; while (x < 7.19) { let e = rr(2.6, 3.8); if (x + e > 6.2) e = 7.2 - x; plank(wood, x + e / 2, G + 0.115 + r * 0.222, 4.3 + rr(-0.008, 0.008), e / 2 - 0.004, 0.106, 0.045 + rr(-0.004, 0.006), 0, W(rr(0.72, 1.02)), 0.01); x += e; } }
      plank(wood, 0, G + 1.125, 4.3, 7.2, 0.025, 0.07, 0, W(0.9)); for (let i = 0; i < 7; i++) plank(wood, -7.05 + i * 2.35, G + 0.55, 4.3, 0.05, 0.56, 0.068, 1, W(0.75));
      blob(-4.3, 0, 7.6, 0.45);
      for (const x of [-3.4, 4.6]) for (let i = 0; i < K(2, 4); i++) { const P = [], r = 0.17 + 0.012 * i, n = K(7, 12); for (let j = 0; j <= n; j++) { const a = j / n * TAU; P.push([x + Math.cos(a) * r * 0.8, G + 0.93 - 0.02 * i + Math.sin(a) * r * 1.15, 4.215 - 0.012 * (i % 3)]); } rope(straw, P, 0.02, 3, SC); }
    }
    // 긴 탁자: 두꺼운 윗판 석 줄 + 앞뒤 막은 판자(맞는 판정이 속 찬 상자라 비워 보이지 않게)
    {
      const y = G + 0.92, z = -0.9; wood.k = ground(G, 0.55, 0.5);
      for (let r = 0; r < 3; r++) { let x = -5.6; for (const e of [[-2.7, 1.3, 5.6], [-1.9, 2.4, 5.6], [-3.1, 0.7, 5.6]][r]) { plank(wood, (x + e) / 2, y - 0.03, z + (r - 1) * 0.28, (e - x) / 2 - 0.003, 0.03, 0.137, 0, W(rr(0.95, 1.2)), 0.007); x = e; } }
      for (const q of [-1, 1]) {
        for (let r = 0; r < 4; r++) { let x = -5.5; while (x < 5.49) { let w = rr(2.2, 3.4); if (x + w > 4.6) w = 5.5 - x; plank(wood, x + w / 2, G + 0.1 + r * 0.205, z + q * 0.355, w / 2 - 0.004, 0.097, 0.018 + rr(0, 0.005), 0, W(rr(0.62, 0.9)), 0.006); x += w; } plank(wood, q * 5.5, G + 0.1 + r * 0.205, z, 0.02, 0.097, 0.36, 2, W(0.75), 0.006); }
        for (let i = 0; i < 6; i++) plank(wood, -5.4 + i * 2.16, G + 0.43, z + q * 0.39, 0.05, 0.43, 0.022, 1, W(0.85));
      }
      // 총 밑에 길게 깐 삼베
      surf(burl, K(16, 40), K(2, 3), (u, v, p) => { p[0] = lerp(-5.32, 5.32, u); p[1] = y + 0.0035 + 0.0025 * Math.max(0, n3(p[0] * 5, 1, v * 3)); p[2] = z - 0.31 + v * 0.62 + 0.012 * n3(p[0] * 2.2, v > 0.5 ? 4 : 9, 1); }, (u, v, q) => { q[0] = u * 21; q[1] = v * 1.25; }, (u, v, c, p) => { const k = 0.72 + 0.16 * n3(p[0] * 1.7, 3, v * 2); c[0] = k; c[1] = k * 0.98; c[2] = k * 0.95; }, true);
      blob(0.9, 0, 6, 0.85);
    }
    // 탄착판: 세로 널판 열두 장 + 기둥 둘 + 뒤 띠장, 앞에 흰 칠 과녁
    for (const t of TP("board")) {
      const n = 12, w = t.w / n, y0 = t.y + 0.35, z = -t.d, a = t.w / 2, zf = z + 0.0605; wood.k = ground(t.y, 0.9, 0.62);
      for (let i = 0; i < n; i++) plank(wood, t.s - a + (i + 0.5) * w, y0 + t.h / 2 + rr(-0.006, 0.006), z + rr(-0.004, 0), w / 2 - 0.003, t.h / 2, 0.056, 1, W(rr(0.72, 1.05)), 0.008);
      for (const q of [0.4, 2]) plank(wood, t.s, y0 + q, z - 0.075, 1.56, 0.06, 0.02, 0, W(0.8));
      for (const q of [-1.5, 1.5]) { log(wood, t.s + q, z - 0.1, t.y - 0.2, t.y + 2.9, 0.07, K(6, 10), W(0.85)); blob(t.d + 0.1, t.s + q, 0.3, 0.3); lash(t.s + q, t.y + 2.82, z - 0.1, 0.078, 3, 0.01); }
      paint.quad([[t.s - a, y0, zf], [t.s + a, y0, zf], [t.s + a, y0 + t.h, zf], [t.s - a, y0 + t.h, zf]], [0, 0, 1], [[0, 0.4375], [0.75, 0.4375], [0.75, 1], [0, 1]], [0.82, 0.8, 0.76]); blob(t.d, t.s, 1.9, 0.5);
    }
    // 거리 팻말
    for (const t of TP("sign")) {
      const z = -t.d, i = NUMS.indexOf(t.m), m = M4().makeRotationZ(rr(-0.045, 0.045)).setPosition(t.s, t.y + 1.12, z); wood.k = ground(t.y, 0.4, 0.5);
      log(wood, t.s, z - 0.06, t.y - 0.2, t.y + 1.42, 0.05, K(6, 9), W(0.8));
      wood.m = m; for (const q of [-1, 1]) plank(wood, rr(-0.015, 0.015), q * 0.103, 0.012, 0.4 + rr(-0.012, 0.012), 0.1, 0.017, 0, W(1.08), 0.007); wood.m = null;
      if (i >= 0) { const u = numUV(i); paint.m = m; paint.quad([[-0.36, -0.2, 0.0305], [0.36, -0.2, 0.0305], [0.36, 0.2, 0.0305], [-0.36, 0.2, 0.0305]], [0, 0, 1], [[u[0], 1 - u[3]], [u[2], 1 - u[3]], [u[2], 1 - u[1]], [u[0], 1 - u[1]]], [0.95, 0.93, 0.88]); paint.m = null; }
      blob(t.d, t.s, 0.26, 0.26); tuft(straw, t.s, t.y - 0.02, z - 0.05, 1, K(4, 9), 0.2, 0.05, 0.7, [0.55, 0.62, 0.32]);
    }
    // 양옆 말뚝 + 처진 새끼줄 + 바랜 천 조각
    for (const side of [-1, 1]) {
      let pv = null;
      for (const t of TP("stake").filter(q => Math.sign(q.s) === side).sort((a, b) => a.d - b.d)) {
        const h = rr(0.86, 1.02), dx = rr(-0.05, 0.05), dz = rr(-0.05, 0.05), c = W(0.8), wc = [c[0] * 1.9, c[1] * 1.95, c[2] * 2.1]; wood.k = ground(t.y, 0.3, 0.5);
        log(wood, t.s, -t.d, t.y - 0.2, t.y + h, 0.052, K(4, 7), c, { dx, dz, nv: K(2, 5), col: (u, v, q) => { const k = sm(0.8, 0.84, v) * (0.75 + 0.25 * n3(u * 9, v * 30, t.d)); for (let e = 0; e < 3; e++) q[e] = lerp(c[e], wc[e], k); } });
        const y = t.y + h * 0.76, e = [t.s + dx * 0.76, y, -t.d + dz * 0.76]; lash(e[0], y, e[2], 0.06, 1, 0.015); blob(t.d, t.s, 0.22, 0.22);
        if (pv) {
          const P = [], n = K(4, 8), sag = rr(0.2, 0.34); for (let i = 0; i <= n; i++) { const q = i / n; P.push([lerp(pv[0], e[0], q) + 0.02 * Math.sin(q * 9), lerp(pv[1], e[1], q) - sag * 4 * q * (1 - q), lerp(pv[2], e[2], q)]); } rope(straw, P, 0.013, 3, SC);
          for (const q of K([3 / 4], [2 / 8, 6 / 8])) { const p = P[Math.round(q * n)], l = rr(0.16, 0.24), k = [[0.95, 0.42, 0.3], [0.5, 0.68, 0.85], [1.25, 1.2, 1.1]][R() * 3 | 0]; for (const fl of [false, true]) surf(burl, 1, 3, (u, v, w) => { w[0] = p[0] + 0.02 * Math.sin(v * 5 + q * 9); w[1] = p[1] - v * l; w[2] = p[2] + (u - 0.5) * 0.07 * (1 - 0.3 * v) + 0.02 * Math.sin(v * 4 + q * 5); }, (u, v, w) => { w[0] = u * 0.12; w[1] = v * 0.4; }, k, fl); }
        }
        pv = e;
      }
    }
    // 돌담: 검은 현무암을 서로 다르게 깎아 쌓고 맨 위는 납작한 돌(장독 자리)
    for (const t of TP("wall")) {
      const z = -t.d; stone.k = (x, y) => lerp(0.4, 1, sm(t.y - 0.05, t.y + 0.4, y));
      const rock = (x, y, zz, a, b, c, flat, in_) => {
        const sd = R() * 90, k = rr(0.13, 0.3), warm = rr(0.9, 1.03), n = K(2, 3), uo = R(), vo = R(), ry = flat ? 0 : rr(-0.08, 0.08), e = [a, b, c], rd = flat ? 0.2 : 0.62, p = [0, 0, 0];
        for (let f = 0; f < 6; f++) {
          const A = f >> 1, s = f & 1 ? 1 : -1, B = (A + 1) % 3, C = (A + 2) % 3; if (A === 1 && s < 0 || in_ && A === 2 && s === in_) continue; // 안 보이는 밑면·담 속 면은 뺌
          surf(stone, n, n, (u, v, q) => { p[A] = s; p[B] = u * 2 - 1; p[C] = v * 2 - 1; const l = Math.hypot(p[0], p[1], p[2]), w = 1 + (flat ? 0.03 : 0.09) * n3(p[0] * 1.6 + sd, p[1] * 1.6, p[2] * 1.6); for (let i = 0; i < 3; i++) p[i] = lerp(p[i], p[i] / l * 1.28, rd) * e[i] * (flat && i === 1 ? 1 : w); if (flat) p[1] = Math.min(p[1], b * 0.985); q[0] = x + p[0] + p[2] * ry; q[1] = y + p[1]; q[2] = zz + p[2] - p[0] * ry; }, (u, v, q, w) => { q[0] = (A === 0 ? w[2] : w[0]) * 1.5 + uo; q[1] = (A === 1 ? w[2] : w[1]) * 1.5 + vo; }, (u, v, q, w) => { const m = sm(0.25, 0.7, n3(w[0] * 2.6, w[1] * 2.6, w[2] * 2.6 + 5)) * 0.5; q[0] = k * warm * (1 - m * 0.2); q[1] = k * (1 + m * 0.25); q[2] = k / warm * (1 - m * 0.4); }, s < 0);
        }
      };
      plank(stone, t.s, t.y + 0.2, z, 2.95, 0.48, 0.2, 0, [0.05, 0.05, 0.05], 0);
      let y = t.y - 0.1; for (const h of [0.3, 0.24, 0.21]) { for (const q of [-1, 1]) { let x = -3.1; while (x < 3.05) { let w = rr(0.3, 0.56) * K(1.75, 1.2); if (x + w > 2.85) w = 3.1 - x; rock(t.s + x + w / 2, y + h / 2, z + q * 0.17, w / 2 * 1.04, h / 2 * 1.1, 0.175, false, -q); x += w; } } y += h; }
      let x = -3.1; for (const w of [0.9, 1, 1.05, 0.95, 1.1, 1.2]) { rock(t.s + x + w / 2, t.y + 0.715, z, w / 2 * 0.985, 0.066, 0.34, true); x += w; }
      blob(t.d, t.s, 3.4, 0.7);
      for (let i = 0; i < K(3, 16); i++) tuft(straw, t.s + rr(-3.1, 3.1), t.y - 0.03, z + (R() < 0.7 ? 1 : -1) * rr(0.33, 0.42), 1, K(4, 7), 0.22, 0.03, 0.6, [0.42, 0.56, 0.24]);
    }
    // 쇠판 틀
    const plates = TP("plate");
    for (const t of TP("frame")) {
      const z = -t.d; wood.k = ground(t.y, 0.4, 0.5);
      for (const q of [-2.9, 2.9]) { log(wood, t.s + q, z, t.y - 0.25, t.y + 2.15, 0.08, K(7, 11), W(0.85)); blob(t.d, t.s + q, 0.36, 0.36); lash(t.s + q, t.y + 2.02, z, 0.1, 4); brace([t.s + q, t.y + 1.35, z - 0.05], [t.s + q, t.y - 0.1, z - 0.8], 0.045, 0.75); }
      wood.m = M4().makeRotationZ(-PI / 2).setPosition(t.s - 3.15, t.y + 2.04, z); log(wood, 0, 0, 0, 6.3, 0.065, K(7, 10), W(0.9), { nv: 8 }); wood.m = null;
      for (const p of plates) for (const e of [-0.72, 0.72]) { const P = []; for (let j = 0; j <= 5; j++) { const a = j / 5 * TAU; P.push([p.s + e * p.r, t.y + 2.04 + Math.cos(a) * 0.072, z + Math.sin(a) * 0.072]); } rope(straw, P, 0.012, 3, SC); }
    }
    // 징 틀 + 걸어 둔 징채
    for (const t of TP("gong")) {
      const z = -t.d; wood.k = ground(t.y, 0.4, 0.5);
      for (const q of [-0.75, 0.75]) { log(wood, t.s + q, z, t.y - 0.25, t.y + 2.25, 0.07, K(8, 12), W(0.72)); plank(wood, t.s + q, t.y + 0.05, z, 0.075, 0.06, 0.42, 2, W(0.7), 0.012); blob(t.d, t.s + q, 0.3, 0.6); for (const e of [-1, 1]) brace([t.s + q, t.y + 0.55, z + e * 0.04], [t.s + q, t.y + 0.06, z + e * 0.36], 0.032, 0.7); lash(t.s + q, t.y + 2.0, z, 0.08, 3, 0.012); }
      plank(wood, t.s, t.y + 2.16, z, 1.02, 0.06, 0.05, 0, W(0.8), 0.014); plank(wood, t.s, t.y + 0.42, z, 0.74, 0.04, 0.03, 0, W(0.7), 0.01);
      for (const e of [-0.16, 0.16]) for (let i = 0; i < 2; i++) { const x = t.s + e + i * 0.025, y = t.y + 2.16; rope(straw, [[x, y + 0.066, z - 0.058], [x, y + 0.066, z + 0.058], [x, y - 0.066, z + 0.058], [x, y - 0.066, z - 0.058], [x, y + 0.066, z - 0.058]], 0.012, K(3, 5), SC); }
      const bx = t.s + 0.77, bz = z + 0.115; brace([bx - 0.02, t.y + 1.72, bz], [bx, t.y + 1.3, bz + 0.01], 0.014, 0.9);
      surf(burl, K(7, 12), K(5, 8), (u, v, q) => { const a = u * TAU, b = v * PI; q[0] = bx + Math.cos(a) * Math.sin(b) * 0.055; q[1] = t.y + 1.25 - Math.cos(b) * 0.07; q[2] = bz + 0.01 - Math.sin(a) * Math.sin(b) * 0.055; }, (u, v, q) => { q[0] = u * 0.6; q[1] = v * 0.4; }, [1.1, 0.5, 0.36]);
    }

    // ───────── 허수아비 ─────────
    const D = st.fighters.filter(f => f.dummy), ND = D.length;
    // 레일(좌우로 가는 둘) + 세워 둔 다섯의 경첩 받침
    for (const f of D) {
      const m = f.dummy, y0 = H(m.d, m.s), z = -m.d; wood.k = ground(y0, 0.12, 0.6);
      if (m.mv) {
        const L = m.mv + 0.55, n = Math.ceil(L * 2 / 1.5), k = Math.ceil(L * 2 / 0.75);
        for (const q of [-0.19, 0.19]) for (let i = 0; i < n; i++) { const a = m.s - L + i * L * 2 / n, b = a + L * 2 / n, ya = H(m.d - q, a), yb = H(m.d - q, b); plank(wood, (a + b) / 2, (ya + yb) / 2 + 0.045, z + q, (b - a) / 2 - 0.004, 0.03, 0.028, 0, W(0.95), 0.006, M4().makeRotationZ(Math.atan2(yb - ya, b - a))); }
        for (let i = 0; i <= k; i++) { const a = m.s - L + i * L * 2 / k; plank(wood, a, H(m.d, a), z, 0.06, 0.028, 0.34 + rr(-0.03, 0.03), 2, W(0.62)); }
        for (const e of [-1, 1]) plank(wood, m.s + e * L, H(m.d, m.s + e * L) + 0.1, z, 0.05, 0.12, 0.27, 2, W(0.85), 0.012);
        for (let i = 0; i < 4; i++) blob(m.d, m.s - L + (i + 0.5) * L / 2, L / 4 + 0.15, 0.42);
      } else {
        for (const q of [-0.09, 0.14]) plank(wood, m.s, y0 + 0.033, z + q, 0.34, 0.033, 0.052, 0, W(0.8), 0.01);
        for (const e of [-1, 1]) plank(wood, m.s + e * 0.27, y0 + 0.028, z, 0.045, 0.028, 0.42, 2, W(0.75), 0.01); blob(m.d, m.s, 0.6, 0.6);
      }
    }
    // 한 몸(발밑 0, 앞 = -z). 어깨 막대에 소매가 늘어져 몸통 판정(반지름 0.36) 안에 듦
    const bHead = new GB(), bTop = new GB(), bPant = new GB(), bVest = new GB(), bStr = new GB(), bHat = new GB(), bWood = new GB(), bCart = new GB();
    {
      const W1 = [2.2, 2.7, 3.0], sc = [1.05, 0.98, 0.8], rc = [0.74, 0.7, 0.6];
      // 머리: 삼베 자루(중심 기준, 반지름 0.2)
      bHead.k = (x, y) => lerp(0.62, 1.02, sm(-0.24, 0.02, y));
      loft(bHead, [[-0.265, 0.118, 0.112], [-0.235, 0.092, 0.088], [-0.196, 0.062, 0.06], [-0.165, 0.11, 0.108], [-0.105, 0.17, 0.168], [-0.02, 0.198, 0.194], [0.07, 0.192, 0.186], [0.14, 0.15, 0.142], [0.182, 0.085, 0.07], [0.196, 0.0, 0.0]], K(10, 18), K(9, 15), { wob: 0.013, fr: 11, sd: 3, uv: (u, v, q) => { q[0] = u * 2; q[1] = v * 1.15; }, col: (u, v, c, p) => { const f = 0.94 + 0.1 * n3(p[0] * 7, p[1] * 7, p[2] * 7); c[0] = f * 1.08; c[1] = f * 1.04; c[2] = f; } });
      loft(bTop, [[0.85, 0.235, 0.18], [0.89, 0.238, 0.182], [0.945, 0.206, 0.158], [0.985, 0.21, 0.162], [1.08, 0.238, 0.178], [1.19, 0.25, 0.185], [1.29, 0.243, 0.17], [1.36, 0.212, 0.138], [1.4, 0.15, 0.108], [1.428, 0.07, 0.066]], K(12, 20), K(8, 13), { wob: 0.024, fr: 14, pw: 0.86, sd: 11, uv: (u, v, q) => { q[0] = u * 0.5; q[1] = lerp(0.02, 0.98, v); }, col: (u, v, c, p) => { c[0] = c[1] = c[2] = lerp(0.7, 1, sm(0.84, 1.02, p[1])) * (0.95 + 0.12 * n3(p[0] * 6, p[1] * 6, p[2] * 6)); } });
      for (const e of [-1, 1]) {
        // 소매
        loft(bTop, [[0.875, 0.062, 0.06, e * 0.292, -0.045], [0.9, 0.064, 0.061, e * 0.292, -0.042], [1.0, 0.058, 0.057, e * 0.296, -0.026], [1.12, 0.063, 0.062, e * 0.295, -0.005], [1.24, 0.072, 0.072, e * 0.272, 0.004], [1.33, 0.074, 0.076, e * 0.225, 0.004], [1.385, 0.05, 0.06, e * 0.16, 0.002]], K(6, 10), K(5, 8), { wob: 0.02, fr: 17, sd: 20 + e, uv: (u, v, q) => { q[0] = 0.76 + u * 0.23; q[1] = lerp(0.1, 0.95, v); }, col: (u, v, c, p) => { c[0] = c[1] = c[2] = lerp(0.68, 1, sm(0.225, 0.29, Math.abs(p[0]) + sm(1.2, 1.35, p[1]) * 0.1)) * (0.94 + 0.12 * n3(p[0] * 9, p[1] * 9, p[2] * 9)); } });
        // 바지 한 갈래
        loft(bPant, [[0.1, 0.066, 0.068, e * 0.118, 0.004], [0.125, 0.071, 0.073, e * 0.118, 0.003], [0.19, 0.06, 0.062, e * 0.118, 0], [0.27, 0.082, 0.085, e * 0.119, -0.004], [0.42, 0.088, 0.092, e * 0.119, -0.012], [0.52, 0.09, 0.095, e * 0.118, -0.01], [0.68, 0.099, 0.106, e * 0.112, 0], [0.82, 0.108, 0.122, e * 0.102, 0.002], [0.93, 0.1, 0.13, e * 0.085, 0]], K(7, 10), K(5, 10), { wob: 0.022, fr: 14, sd: 40 + e * 5, uv: (u, v, q) => { q[0] = 0.5 + (e > 0 ? 0.25 : 0) + u * 0.25; q[1] = lerp(0.02, 0.98, v); }, col: (u, v, c, p) => { c[0] = c[1] = c[2] = lerp(0.58, 1, sm(0.08, 0.35, p[1])) * lerp(1, 0.55, sm(0.7, 0.9, p[1])) * lerp(0.7, 1, sm(0.02, 0.09, Math.abs(p[0]))); } });
        tuft(bStr, e * 0.118, 0.13, 0, -1, K(4, 12), 0.115, 0.04, 0.45, sc); tuft(bStr, e * 0.292, 0.89, -0.044, -1, K(4, 9), 0.12, 0.035, 0.5, sc);
        for (const [y, r, x, z] of [[0.19, 0.067, 0.118, 0], [0.985, 0.064, 0.296, -0.028]]) for (let i = 0; i < K(1, 2); i++) ring(bStr, e * x, y + i * 0.017, z, r, 0.0075, K(5, 8), 3, rc);
      }
      // 허리 새끼줄(두 겹 + 늘어진 매듭)·목 줄·목과 앞섶에서 삐져나온 짚
      for (let i = 0; i < 2; i++) { const P = [], n = K(9, 16); for (let j = 0; j <= n; j++) { const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a); P.push([Math.sign(c) * Math.pow(Math.abs(c), 0.86) * 0.217, 0.95 + i * 0.022 + 0.008 * Math.sin(a * 2 + i), -Math.sign(s) * Math.pow(Math.abs(s), 0.86) * 0.17]); } rope(bStr, P, 0.01, 3, rc); }
      for (const [x, l] of [[-0.02, 0.2], [0.025, 0.15]]) rope(bStr, [[x * 0.4 + 0.05, 0.965, -0.176], [x + 0.05, 0.9, -0.196], [x * 1.4 + 0.05, 0.95 - l, -0.2]], 0.011, K(3, 5), rc);
      for (let i = 0; i < K(1, 2); i++) ring(bStr, 0, 1.415 + i * 0.018, 0, 0.07, 0.0115, K(7, 10), 3, rc);
      tuft(bStr, 0, 1.4, 0, 1, K(6, 16), 0.1, 0.075, 1.5, sc); tuft(bStr, 0, 1.4, 0, -1, K(5, 11), 0.09, 0.08, 1.1, sc);
      if (!LO) for (const [x, y] of [[0.02, 1.2], [-0.13, 1.04]]) tuft(bStr, x, y, -0.178, -1, 5, 0.08, 0.012, 0.5, sc);
      // 바랜 구명조끼: 앞판·등판, 가로로 누빈 결 + 버클 띠
      for (const sd of [0, 1]) surf(bVest, K(5, 9), K(8, 12), (u, v, q) => { const a = (sd ? lerp(0.265, 0.735, u) : lerp(-0.235, 0.235, u)) * TAU, y = lerp(0.965, 1.385, v), t = sm(1.22, 1.4, y), ed = Math.min(sm(-0.02, 0.07, u), sm(-0.02, 0.07, 1 - u), sm(-0.02, 0.05, v), sm(-0.02, 0.05, 1 - v)), br = 0.016 * Math.abs(Math.sin(v * PI * 4)), rx = lerp(0.248, 0.135, t) + 0.012 + (0.03 + br) * ed, rz = lerp(0.188, 0.112, t) + 0.01 + (0.03 + br) * ed, c = Math.cos(a), s = Math.sin(a); q[0] = Math.sign(s) * Math.pow(Math.abs(s), 0.86) * rx; q[2] = Math.sign(c) * Math.pow(Math.abs(c), 0.86) * rz; q[1] = y; }, (u, v, q) => { q[0] = 0.52 + u * 0.2 + sd * 0.24; q[1] = v * 0.4 + 0.3; }, (u, v, c) => { c[0] = c[1] = c[2] = 0.62 + 0.42 * Math.abs(Math.sin(v * PI * 4)); });
      if (!LO) for (const y of [1.07, 1.175]) plank(bVest, 0, y, -0.232, 0.05, 0.014, 0.012, 0, [0.16, 0.16, 0.16], 0.004);
      // 십자 나무
      log(bWood, 0, 0, 0, 1.45, 0.026, K(5, 8), W1, { nv: K(2, 5) }); bWood.m = M4().makeRotationZ(-PI / 2).setPosition(-0.325, 1.345, 0.006); log(bWood, 0, 0, 0, 0.65, 0.02, K(5, 8), W1, { nv: 2 }); bWood.m = null; plank(bWood, 0, 0.075, 0, 0.21, 0.022, 0.05, 0, W1, 0.006);
      // 밀짚모자(머리 중심 기준)
      surf(bHat, K(12, 20), K(6, 10), (u, v, q) => { const a = u * TAU, br = v < 0.5, t = br ? v / 0.5 : (v - 0.5) / 0.5, r = br ? lerp(0.27, 0.15, t) : 0.15 * Math.cos(t * PI / 2 * 0.98) + 0.004, w = br ? 1 - t : 0; q[0] = Math.cos(a) * r * (1 + 0.03 * w * Math.sin(a * 3 + 1)); q[2] = -Math.sin(a) * r * (1 + 0.03 * w * Math.sin(a * 2)); q[1] = 0.098 + (br ? 0.012 * t - 0.03 * w + 0.02 * w * Math.sin(a * 2 + 0.6) + 0.007 * w * Math.sin(a * 7) : 0.012 + 0.125 * Math.sin(t * PI / 2)); }, (u, v, q) => { q[0] = v * 0.7; q[1] = u * 3; }, (u, v, c) => { const k = (0.9 + 0.12 * Math.sin(v * 60)) * (v > 0.5 && v < 0.6 ? 0.38 : 1); c[0] = k * 1.12; c[1] = k * 1.02; c[2] = k * 0.82; });
      tuft(bHat, 0, 0.082, 0, -1, K(6, 16), 0.05, 0.255, 0.7, [1.1, 1, 0.8]);
      // 레일 수레
      for (const q of [-0.14, 0, 0.14]) plank(bCart, 0, 0.115, q, 0.33, 0.016, 0.065, 0, W(0.95), 0.006);
      for (const e of [-0.22, 0.22]) { plank(bCart, e, 0.088, 0, 0.03, 0.02, 0.23, 2, W(0.8), 0.006); for (const q of [-0.19, 0.19]) { bCart.m = M4().makeRotationX(PI / 2).setPosition(e, 0.092, q - 0.02); log(bCart, 0, 0, 0, 0.04, 0.045, K(6, 9), W(0.6), { nv: 1, w: 0 }); bCart.m = null; } }
    }
    const mesh = (b, m, cast, par) => { const e = new THREE.Mesh(b.geo(), m); e.castShadow = !!cast && !o.mobile; e.receiveShadow = true; (par || F).add(e); return e; };
    mesh(wood, M.wood, 1); mesh(straw, M.straw, 1); mesh(stone, M.stone, 1); mesh(burl, M.burlap); mesh(paint, M.paint);
    { const e = mesh(shade, M.shade); e.receiveShadow = false; e.renderOrder = -1; }

    const inst = (b, m, n, cast, par) => { const e = new THREE.InstancedMesh(b.geo ? b.geo() : b, m, n); e.instanceMatrix.setUsage(THREE.DynamicDrawUsage); e.frustumCulled = false; e.castShadow = !!cast && !o.mobile; e.receiveShadow = true; (par || F).add(e); return e; };
    const HATS = [0, 1, 3, 5], VEST = [1, 2, 5], CARTS = D.map((f, i) => f.dummy.mv ? i : -1).filter(i => i >= 0);
    const iHead = inst(bHead, M.burlap, ND, 1, root), iTop = inst(bTop, M.cloth, ND, 1, root), iPant = inst(bPant, M.cloth, ND, 1, root), iStr = inst(bStr, M.straw, ND, 0, root), iWood = inst(bWood, M.wood, ND, 1, root), iHat = inst(bHat, M.straw, HATS.length, 1, root), iVest = inst(bVest, M.cloth, VEST.length, 1, root), iCart = inst(bCart, M.wood, CARTS.length, 0, root), bodyI = [iHead, iTop, iPant, iStr, iWood, iHat, iVest, iCart];
    { // 바랜 일복 색(쪽빛·황토·무명·벽돌·옥색·먹·밤색)
      const c = new THREE.Color();
      ["#5d7590", "#a98a57", "#d3c8b0", "#8d5645", "#6f8f88", "#57565c", "#9a7f63"].forEach((h, i) => { if (i < ND) iTop.setColorAt(i, c.set(h)); });
      ["#8b7a62", "#4f5a68", "#6d6252", "#5b6470", "#a3967d", "#7c6248", "#4d5560"].forEach((h, i) => { if (i < ND) iPant.setColorAt(i, c.set(h)); });
      ["#d4632c", "#c9a13a", "#b8452f"].forEach((h, i) => iVest.setColorAt(i, c.set(h)));
      for (let i = 0; i < ND; i++) iHead.setColorAt(i, c.setScalar(0.86 + 0.24 * h3(i, 2, 9)));
    }
    // 몸짓 상태(미리 만들어 두고 고쳐 쓰기만 함)
    const LIE = 1.47, ds = D.map((f, i) => ({ f, dead: !f.alive, t0: -9, p: 0, pv: 0, r: 0, rv: 0, a: 0, yaw: (h3(i, 5, 1) - 0.5) * 0.36, lean: (h3(i, 7, 3) - 0.5) * 0.07, ht: (h3(i, 9, 4) - 0.5) * 0.3, hy: (h3(i, 3, 8) - 0.5) * 0.7, hat: HATS.indexOf(i), vest: VEST.indexOf(i), cart: CARTS.indexOf(i), sx: 0.97 + 0.07 * h3(i, 1, 1) }));
    const byId = {}; for (const q of ds) byId[q.f.id] = q;
    const _m = M4(), _h = M4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _q = new THREE.Quaternion(), _qq = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, "YXZ"), _o = new THREE.Vector3();

    // ───────── 장독 ─────────
    const jars = TP("jar"), NS = K(8, 13), NSH = NS * 3, gJar = new GB();
    { // 높이 1 · 배 반지름 1 로 만든 옹기 + 뚜껑
      const lathe = (P, sg, uvf, col) => { const n = P.length - 1; surf(gJar, sg, n, (u, v, q) => { const f = clamp(v, 0, 1) * n, i = Math.min(n - 1, f | 0), t = f - i, r = lerp(P[i][1], P[i + 1][1], t), a = u * TAU; q[0] = Math.cos(a) * r; q[1] = lerp(P[i][0], P[i + 1][0], t); q[2] = -Math.sin(a) * r; }, uvf, col); };
      lathe([[0, 0.5], [0.02, 0.58], [0.16, 0.78], [0.3, 0.92], [0.43, 0.985], [0.54, 0.99], [0.65, 0.93], [0.75, 0.78], [0.815, 0.64], [0.835, 0.66], [0.855, 0.675], [0.865, 0.62]], K(8, 18), (u, v, q, p) => { q[0] = u * 2; q[1] = p[1] * 1.02; }, (u, v, c, p) => { c[0] = c[1] = c[2] = lerp(0.5, 1.15, sm(0, 0.35, p[1])) * lerp(1, 0.6, sm(0.78, 0.86, p[1])); });
      lathe([[0.86, 0.73], [0.872, 0.755], [0.89, 0.745], [0.925, 0.58], [0.945, 0.34], [0.95, 0.17], [0.975, 0.15], [0.992, 0.17], [1, 0.13], [1, 0]], K(7, 14), (u, v, q) => { q[0] = u; q[1] = 0.08 + v * 0.16; }, (u, v, c) => { c[0] = c[1] = c[2] = v < 0.1 ? 0.6 : 1.18; });
    }
    const iJar = inst(gJar, M.glaze, jars.length, 1), js = jars.map((t, i) => ({ t, up: -1, k: 1, ry: i * 1.9 })); let jarDirty = true;
    { const c = new THREE.Color(); jars.forEach((t, i) => iJar.setColorAt(i, c.setRGB(0.3 + 0.18 * h3(i, 1, 2), 0.38 + 0.2 * h3(i, 1, 2), 0.46 + 0.2 * h3(i, 4, 2)))); }
    // 옹기 조각: 겉은 유약, 안은 흙빛
    const gSh = new GB(); for (const s of [0, 1]) surf(gSh, 2, 2, (u, v, q) => { const a = u - 0.5; q[0] = Math.sin(a) * (0.8 + 0.4 * v) * (1 - 0.05 * s); q[1] = (v - 0.5) * (1.1 - 0.35 * u) * (1 - 0.04 * s); q[2] = Math.cos(a) - 0.88 - 0.12 * s; }, (u, v, q) => { q[0] = u * (s ? 0.1 : 0.3); q[1] = s ? 0.02 + v * 0.05 : 0.4 + v * 0.25; }, s ? [0.75, 0.66, 0.6] : [0.45, 0.46, 0.5], !!s);
    const iSh = inst(gSh, M.glaze, NSH, 0), sh = []; for (let i = 0; i < NSH; i++) sh.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, wa: 0, wb: 0, s: 0.05, t: 0, on: false, rest: false }); let shN = 0, shLive = false; iSh.visible = false;
    function burst(t) {
      for (let i = 0; i < NS; i++) { const p = sh[shN++ % NSH], a = Math.random() * TAU, v = rnd(0.5, 2.6); p.x = t.s + Math.cos(a) * t.r * 0.8; p.z = -t.d - Math.sin(a) * t.r * 0.8; p.y = t.y + Math.random() * t.h; p.vx = Math.cos(a) * v; p.vz = -Math.sin(a) * v - 0.9; p.vy = rnd(0.6, 3.2); p.a = Math.random() * 6; p.b = Math.random() * 6; p.wa = rnd(-11, 11); p.wb = rnd(-11, 11); p.s = t.r * rnd(0.22, 0.5); p.t = 0; p.on = true; p.rest = false; }
      shLive = true; iSh.visible = true;
    }

    // ───────── 쇠판·사슬 ─────────
    const gPl = new GB();
    { // 가로세로 ±1(반지름을 곱함), 두께 ±0.012
      const ch = 0.1, z = 0.012, P = [[-1 + ch, -1], [1 - ch, -1], [1, -1 + ch], [1, 1 - ch], [1 - ch, 1], [-1 + ch, 1], [-1, 1 - ch], [-1, -1 + ch]];
      for (const s of [1, -1]) { const v = gPl.v; for (const p of P) gPl.vert(p[0], p[1], z * s, 0, 0, s, 0.75 + p[0] * 0.24, 0.7 + p[1] * 0.28, 0.86, 0.92, 1); for (let i = 1; i < 7; i++) if (s > 0) gPl.i.push(v, v + i, v + i + 1); else gPl.i.push(v, v + i + 1, v + i); }
      for (let i = 0; i < 8; i++) { const a = P[i], b = P[(i + 1) % 8], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny); gPl.quad([[a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]], [nx / l, ny / l, 0], [[0.6, 0.1], [0.62, 0.1], [0.62, 0.2], [0.6, 0.2]], [0.9, 0.85, 0.8]); }
    }
    const gLk = new THREE.TorusGeometry(1, 0.3, 3, K(4, 6)); { const n = gLk.attributes.position.count, u = gLk.attributes.uv; for (let i = 0; i < n; i++) u.setXY(i, 0.55 + u.getX(i) * 0.4, 0.05 + u.getY(i) * 0.25); gLk.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.9), 3)); }
    const PY = 1.97; let NL = 0; const ps = plates.map((t, i) => { const L = PY - t.cy - t.r, n = Math.max(2, Math.round(L / K(0.18, 0.08))), q = { t, i, L, n, k0: NL, a: 0, v: 0, w: 0, wv: 0 }; NL += n * 2; return q; });
    const iPl = inst(gPl, M.metal, plates.length, 1), iLk = inst(gLk, M.metal, NL, 0);
    function plateMat(q) {
      const t = q.t; _q.setFromEuler(_e.set(q.a, q.w, 0)); _o.set(0, t.cy - PY, 0).applyQuaternion(_q); _p.set(t.s + _o.x, t.y + PY + _o.y, -t.d + _o.z); _s.set(t.r, t.r, 1); iPl.setMatrixAt(q.i, _m.compose(_p, _q, _s));
      for (let k = 0; k < q.n * 2; k++) { const j = k >> 1; _o.set((k & 1 ? 0.72 : -0.72) * t.r, -(j + 0.5) / q.n * q.L, 0).applyQuaternion(_q); _p.set(t.s + _o.x, t.y + PY + _o.y, -t.d + _o.z); _qq.setFromEuler(_e.set(q.a, q.w + (j & 1 ? PI / 2 : 0), 0)); _s.set(0.017, q.L / q.n * 0.66, 0.017); iLk.setMatrixAt(q.k0 + k, _h.compose(_p, _qq, _s)); }
    }

    // ───────── 징 ─────────
    const gt = TP("gong")[0], GY = 2.1, gGong = new GB(), gGr = new GB(), Go = new THREE.Group(), gs = { a: 0, v: 0, z: 0, zv: 0 };
    { // 배가 볼록한 앞판(+z) + 뒤로 접힌 테 + 속. 반지름 0.365, 중심 높이 1.55
      const y0 = 1.55 - GY, P = [[0, 0.036], [0.09, 0.034], [0.15, 0.014], [0.24, 0.012], [0.31, 0.012], [0.345, 0.008], [0.362, -0.006], [0.365, -0.03], [0.36, -0.085], [0.352, -0.085], [0.35, -0.03], [0.33, -0.008], [0.2, -0.002], [0, 0.004]], n = P.length - 1;
      surf(gGong, K(16, 32), n, (u, v, q) => { const f = clamp(v, 0, 1) * n, i = Math.min(n - 1, f | 0), t = f - i, r = lerp(P[i][0], P[i + 1][0], t), a = u * TAU; q[0] = Math.cos(a) * r; q[1] = y0 + Math.sin(a) * r; q[2] = lerp(P[i][1], P[i + 1][1], t); }, (u, v, q, p) => { q[0] = 0.25 + p[0] * 0.655; q[1] = 0.5 + (p[1] - y0) * 1.31; }, (u, v, c) => { const k = v > 0.7 ? 0.3 : 0.56; c[0] = k; c[1] = k * 0.96; c[2] = k * 1.15; }, true);
      for (const e of [-0.16, 0.16]) { rope(gGr, [[e, 0, 0], [e * 1.02, -0.12, -0.02], [e, y0 + 0.327, -0.045]], 0.012, K(4, 6), SC); const Q = []; for (let j = 0; j <= 6; j++) { const a = j / 6 * TAU; Q.push([e, y0 + 0.327 + Math.cos(a) * 0.026, -0.045 + Math.sin(a) * 0.05]); } rope(gGr, Q, 0.01, 4, SC); }
      Go.position.set(gt.s, gt.y + GY, -gt.d); F.add(Go); mesh(gGong, M.metal, 1, Go); mesh(gGr, M.straw, 0, Go);
    }

    // ───────── 부표 ─────────
    const buoys = TP("buoy"), gBu = new GB();
    { const P = [[-0.42, 0.18], [-0.38, 0.32], [-0.2, 0.405], [0.06, 0.42], [0.3, 0.41], [0.4, 0.36], [0.44, 0.2], [0.5, 0.15], [0.86, 0.11], [0.9, 0.13], [0.94, 0.13], [1.02, 0.1], [1.09, 0.04], [1.1, 0]], n = P.length - 1;
      surf(gBu, K(9, 16), n, (u, v, q) => { const f = clamp(v, 0, 1) * n, i = Math.min(n - 1, f | 0), t = f - i, r = lerp(P[i][1], P[i + 1][1], t), a = u * TAU; q[0] = Math.cos(a) * r; q[1] = lerp(P[i][0], P[i + 1][0], t); q[2] = -Math.sin(a) * r; }, (u, v, q, p) => { q[0] = u * 1.6; q[1] = p[1] * 0.6; }, (u, v, c, p) => { const w = n3(p[0] * 6, p[1] * 6, p[2] * 6), wl = sm(0.12, 0.02, p[1] + 0.04 * w), wh = p[1] > 0.86 ? 1 : 0, k = 0.88 + 0.16 * w; c[0] = lerp(lerp(1.7, 2.1, wh), 0.32, wl) * k; c[1] = lerp(lerp(0.42, 2, wh), 0.36, wl) * k; c[2] = lerp(lerp(0.16, 1.8, wh), 0.24, wl) * k; });
    }
    const iBu = inst(gBu, M.plastic, buoys.length, 0), bs = buoys.map(t => ({ t, r: 0, v: 0 }));

    // ───────── 매 장면(새 물건을 만들지 않음) ─────────
    const spring = (q, a, v, k, c, dt) => { q[v] += (-k * q[a] - c * q[v]) * dt; q[a] += q[v] * dt; };
    let first = true, tm = 0;
    function update(dt, st) {
      dt = Math.min(dt, 0.05); tm += dt; const now = st.time;
      for (let i = 0; i < ND; i++) {
        const q = ds[i], f = q.f; if (q.dead === f.alive) { q.dead = !f.alive; q.t0 = now; }
        const t = now - q.t0, k = clamp(t / (q.dead ? 0.25 : 0.3), 0, 1);
        if (q.dead) q.a = t < 0.25 ? LIE * k * k : LIE - 0.09 * Math.abs(Math.sin((t - 0.25) * 16)) * Math.exp((0.25 - t) * 7);
        else q.a = t < 0.3 ? LIE * (1 - k * k * (3 - 2 * k)) : -0.13 * Math.sin((t - 0.3) * 15) * Math.exp((0.3 - t) * 5);
        spring(q, "p", "pv", 190, 9, dt / 2); spring(q, "r", "rv", 150, 8, dt / 2); spring(q, "p", "pv", 190, 9, dt / 2); spring(q, "r", "rv", 150, 8, dt / 2);
        const ho = f.dummy.mv ? 0.13 : 0.07; // 경첩 높이: 여기를 축으로 넘어감
        _q.setFromEuler(_e.set(q.a + q.p + (q.dead ? 0 : 0.008 * Math.sin(tm * 1.3 + i * 2)), f.yaw + q.yaw, q.r + q.lean * (1 - q.a / LIE)));
        _o.set(0, -ho, 0).applyQuaternion(_q); _p.set(f.x + _o.x, f.y + ho + _o.y, f.z + _o.z); _m.compose(_p, _q, _s.set(q.sx, 1, 1));
        iTop.setMatrixAt(i, _m); iPant.setMatrixAt(i, _m); iStr.setMatrixAt(i, _m); iWood.setMatrixAt(i, _m); if (q.vest >= 0) iVest.setMatrixAt(q.vest, _m);
        _qq.setFromEuler(_e.set(q.p * 0.7, q.hy, q.ht + q.r * 0.8)); _h.compose(_p.set(0, 1.62, 0), _qq, _s.set(1, 1, 1)).premultiply(_m); iHead.setMatrixAt(i, _h); if (q.hat >= 0) iHat.setMatrixAt(q.hat, _h);
        if (q.cart >= 0) iCart.setMatrixAt(q.cart, _h.compose(_p.set(f.x, f.y, f.z), _qq.setFromEuler(_e.set(0, g.yaw, 0)), _s));
      }
      for (let i = 0; i < bodyI.length; i++) bodyI[i].instanceMatrix.needsUpdate = true;
      for (let i = 0; i < js.length; i++) { const j = js[i]; if (j.up !== j.t.up) { j.k = j.up < 0 ? 1 : 0; j.up = j.t.up; jarDirty = true; } if (j.up && j.k < 1) { j.k = Math.min(1, j.k + dt * 5); jarDirty = true; } }
      if (jarDirty) { jarDirty = false; for (let i = 0; i < js.length; i++) { const j = js[i], t = j.t, k = j.up ? j.k * (1 + 0.12 * Math.sin(j.k * PI)) : 0; iJar.setMatrixAt(i, _m.compose(_p.set(t.s, t.y, -t.d), _q.setFromEuler(_e.set(0, j.ry, 0)), _s.set(t.r * k, t.h * k, t.r * k))); } iJar.instanceMatrix.needsUpdate = true; }
      if (shLive) {
        shLive = false;
        for (let i = 0; i < NSH; i++) {
          const p = sh[i];
          if (p.on) {
            p.t += dt; shLive = true;
            if (!p.rest) { p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.wa * dt; p.b += p.wb * dt; const gy = H(-p.z, p.x) + 0.02; if (p.y < gy) { p.y = gy; if (p.vy < -1.6) { p.vy *= -0.24; p.vx *= 0.5; p.vz *= 0.5; p.wa *= 0.5; p.wb *= 0.5; } else { p.rest = true; p.a = -PI / 2 + 0.2 * Math.sin(p.b); } } }
            if (p.t > 3.4) p.on = false;
          }
          const k = p.on ? p.s * clamp((3.4 - p.t) * 2.5, 0, 1) : 0; iSh.setMatrixAt(i, _m.compose(_p.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.a, p.b, 0)), _s.set(k, k, k)));
        }
        iSh.instanceMatrix.needsUpdate = true; if (!shLive) iSh.visible = false;
      }
      // 쇠판·징: 감쇠 진자
      let any = false; for (let i = 0; i < ps.length; i++) { const q = ps[i]; if (first || Math.abs(q.a) + Math.abs(q.v) + Math.abs(q.w) + Math.abs(q.wv) > 0.002) { spring(q, "a", "v", 13.5, 0.9, dt); spring(q, "w", "wv", 40, 1.6, dt); plateMat(q); any = true; } }
      if (any) iPl.instanceMatrix.needsUpdate = iLk.instanceMatrix.needsUpdate = true;
      if (Math.abs(gs.a) + Math.abs(gs.v) + Math.abs(gs.z) + Math.abs(gs.zv) > 0.001) { spring(gs, "a", "v", 17, 0.8, dt); spring(gs, "z", "zv", 90, 3, dt); Go.rotation.x = gs.a; Go.rotation.y = gs.z; Go.updateMatrixWorld(true); }
      for (let i = 0; i < bs.length; i++) { const b = bs[i], t = b.t; spring(b, "r", "v", 14, 1.4, dt); iBu.setMatrixAt(i, _m.compose(_p.set(t.s, 0.05 * Math.sin(tm * 1.4 + i * 3), -t.d), _q.setFromEuler(_e.set(0.07 * Math.sin(tm * 1.1 + i * 2) + b.r, i * 2, 0.08 * Math.sin(tm * 0.83 + i))), _s.set(1, 1, 1))); }
      iBu.instanceMatrix.needsUpdate = true; first = false;
    }
    function event(e, st, fx) {
      if (e.type === "hit" || e.type === "kill") {
        const q = byId[e.tgt]; if (!q) return; const f = q.f;
        if (e.type === "hit") {
          const has = e.x !== undefined, side = has ? (e.x - f.x) * Math.cos(f.yaw) - (e.z - f.z) * Math.sin(f.yaw) : 0, h = has ? clamp((e.y - f.y) / 1.6, 0.2, 1) : 1;
          q.pv = clamp(q.pv + 1.5 * h, -3, 3); q.rv = clamp(q.rv - side * 6 * h, -2.2, 2.2);
          if (has && fx) { fx.spark(e.x, e.y, e.z, "#d8c08a", fx.mobile ? 5 : 11, 1.9, 0.028, 0.75, -5); fx.puff(e.x, e.y, e.z, e.head ? "#c9b48a" : "#cdbf9d", 1, 0.3, 0.4); }
        } else if (fx) fx.spark(f.x, f.y + 1.2, f.z, "#d8c08a", fx.mobile ? 8 : 20, 2.6, 0.032, 0.95, -5);
      } else if (e.type === "rgHit") {
        const t = e.id >= 0 ? T[e.id] : null, n = fx && fx.mobile ? 4 : 8;
        if (e.k === "jar" && t) { burst(t); if (fx) { fx.spark(t.x, t.y + t.h * 0.5, t.z, "#a8835a", n * 2, 2.8, 0.03, 0.7, -8); fx.puff(t.x, t.y + t.h * 0.4, t.z, "#8a6a4c", 2, 0.6, 0.5); } }
        else if (e.k === "plate" && t) { const q = ps[plates.indexOf(t)]; if (!q) return; q.v = clamp(q.v + 1.5 * Math.sqrt(0.24 / t.r), -4.5, 4.5); q.wv = clamp(q.wv + (t.hit || 0) / t.r * 3.2, -5, 5); if (fx) fx.spark(e.x, e.y, e.z, "#ffd9a0", n, 3.2, 0.022, 0.28, -7); }
        else if (e.k === "gong") { gs.v += 1.3; gs.zv += 1.2; if (fx) fx.spark(e.x, e.y, e.z, "#ffd98a", n, 2.6, 0.022, 0.3, -7); }
        else if (e.k === "buoy" && t) { const b = bs[buoys.indexOf(t)]; if (b) b.v += 1.4; if (fx) fx.spark(e.x, e.y, e.z, "#e8f6ff", n, 2.4, 0.05, 0.6, -8); }
        else if (e.k === "board" && fx) fx.spark(e.x, e.y, e.z, "#a8835a", n, 1.8, 0.024, 0.5, -7);
      } else if (e.type === "boom" && e.x !== undefined) for (let i = 0; i < ND; i++) { const q = ds[i], d = Math.hypot(q.f.x - e.x, q.f.z - e.z); if (d < 12) q.pv += (1 - d / 12) * 2.5; }
    }
    update(0, st); root.updateMatrixWorld(true); // 섬 묶음은 행렬 자동 계산을 꺼 두므로 여기서 한 번 계산(움직이는 징만 따로)
    return { root, update, event };
  }
  return { build };
})();
