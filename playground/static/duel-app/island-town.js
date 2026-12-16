/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 12/16 BK: 새 지도 '소금장터' 그리기(island-world.js build 가 world.town 이면 여기로 넘김).
// 건물·길·소품 모양은 코드로, 겉면은 실사 무늬(tex/town/*.jpg, Poly Haven CC0: 색·울퉁불퉁·거칠기+그늘 세 장).
// 같은 재질은 칸(3×3)마다 한 덩어리로 합쳐 그림(그리기 호출 수 고정). 되풀이 소품은 InstancedMesh. 매 장면 새로 만드는 것 없음.
window.ISLE_TOWN = (() => {
  "use strict";
  let THREE, H;
  const S = () => window.ISLE_SIM;
  // 무늬 한 장이 덮는 길이(m)
  const TILE = { plaster: 2.6, brick: 2.2, concrete: 3.2, paintwood: 1.6, corrugated: 2.0, rooftile: 2.4, asphalt: 4.5, pavers: 2.2, cobble: 2.6, shutter: 2.0, planks: 1.8, inwall: 2.6, infloor: 2.0, yard: 3.4 };
  // 재질: 무늬 묶음 · 그늘 올림 · 테두리 빛 · 금속
  const MDEF = {
    plaster: ["plaster", 0.07, 0.18], brick: ["brick", 0.07, 0.18], concrete: ["concrete", 0.07, 0.16], paintwood: ["paintwood", 0.08, 0.16],
    corrugated: ["corrugated", 0.07, 0.2, 0.45], rooftile: ["rooftile", 0.06, 0.2], asphalt: ["asphalt", 0.05, 0.08], pavers: ["pavers", 0.06, 0.1],
    cobble: ["cobble", 0.06, 0.1], shutter: ["shutter", 0.08, 0.16, 0.4], planks: ["planks", 0.08, 0.14], inwall: ["plaster", 0.26, 0.06], infloor: ["planks", 0.16, 0.05], yard: ["concrete", 0.06, 0.08],
  };
  const texCache = {};
  function loadTex(name, kind, tier, srgb) {
    const sz = kind === "r" ? (tier >= 1024 ? "512" : "512") : (tier >= 1024 ? "1k" : "512");
    const key = name + kind + tier;
    if (texCache[key]) return texCache[key];
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = tier >= 1024 ? 8 : 2;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => {
      if (tier < 512) {   // 가장 낮은 단계: 512 를 256 으로 줄여 씀(메모리·대역)
        const c = document.createElement("canvas"); c.width = c.height = 256; c.getContext("2d").drawImage(img, 0, 0, 256, 256); t.image = c;
      } else t.image = img;
      t.needsUpdate = true;
    };
    img.src = "tex/town/" + name + "_" + kind + "_" + sz + ".jpg?v=20261216";
    return (texCache[key] = t);
  }
  function makeMats(tier) {
    const M = {};
    for (const k in MDEF) {
      const [set, lift, rim, metal] = MDEF[k], arm = loadTex(set, "r", tier, false);
      const m = new THREE.MeshStandardMaterial({ map: loadTex(set, "d", tier, true), normalMap: loadTex(set, "n", tier, false), roughnessMap: arm, aoMap: arm, aoMapIntensity: 0.85, vertexColors: true, roughness: 1, metalness: metal ? metal : 0 });
      if (metal) m.metalnessMap = arm;
      if (k === "asphalt" || k === "cobble" || k === "pavers" || k === "yard") m.normalScale.set(1.2, 1.2);
      M[k] = H.lit(m, lift, rim);
      const CC = { concrete: [0.84, 0.9, 1.3], yard: [0.84, 0.9, 1.3], pavers: [0.78, 1.1, 1.8], paintwood: [0.95, 0.97, 1.08] }[k];   // 무늬 본색 바로잡기(콘크리트 올리브빛·보도 황토빛 → 회색)
      if (CC) m.color.setRGB(CC[0], CC[1], CC[2]);
      if (k !== "asphalt" && k !== "pavers" && k !== "cobble" && k !== "yard" && k !== "infloor" && k !== "inwall") H.weather(M[k]);
    }
    M.metal = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.35, normalMap: loadTex("shutter", "n", Math.min(tier, 512), false), normalScale: new THREE.Vector2(0.25, 0.25) }), 0.07, 0.2);
    M.glass = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.75 }), 0.05, 0.35);
    M.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, roughnessMap: loadTex("asphalt", "r", Math.min(tier, 512), false), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    M.paint.map = loadTex("asphalt", "d", Math.min(tier, 512), true);   // 칠도 아스팔트 결이 비치게(흰색 × 아스팔트 결을 밝게)
    H.patch(M.paint, "paintlift", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = vec3(0.5) + 0.9 * sampledDiffuseColor.rgb; "); });
    M.leaf = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.1, 0.32);
    M.awning = H.lit(new THREE.MeshStandardMaterial({ map: awningTex(), vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.1, 0.2);
    M.sign = H.lit(new THREE.MeshStandardMaterial({ map: null, roughness: 0.6, vertexColors: true }), 0.12, 0.1);
    return M;
  }
  function awningTex() {
    const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d");
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f2eee6" : "#ffffff"; g.fillRect(i * 16, 0, 16, 64); }
    g.fillStyle = "rgba(0,0,0,0.08)"; for (let k = 0; k < 400; k++) g.fillRect(Math.random() * 128, Math.random() * 64, 1, 1);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // 간판 그림판: 가게 이름(지어낸 이름) 20개를 한 장에
  const SIGN_COL = [["#1f4f8a", "#ffffff"], ["#b8322a", "#fff6e0"], ["#f2d24b", "#1d1d1d"], ["#2c6b45", "#ffffff"], ["#f4efe4", "#a2281f"], ["#3a3a3a", "#ffd34a"], ["#e86f2c", "#ffffff"], ["#6b3a8a", "#ffffff"]];
  function signAtlas(names) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const g = c.getContext("2d");
    const cw = 256, ch = 64;
    names.forEach((n, i) => {
      const x = (i % 4) * cw, y = Math.floor(i / 4) * ch, [bg, fg] = SIGN_COL[i % SIGN_COL.length];
      g.fillStyle = bg; g.fillRect(x, y, cw, ch);
      g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, cw - 10, ch - 10);
      g.fillStyle = fg; g.font = "bold 38px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(n, x + cw / 2, y + ch / 2 + 2, cw - 24);
      g.fillStyle = "rgba(0,0,0,0.10)"; for (let k = 0; k < 120; k++) g.fillRect(x + Math.random() * cw, y + Math.random() * ch, 2, 1);   // 바랜 때
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  // ───────── 모양 쌓기(자리·법선·무늬·색) ─────────
  function GB() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0; }
  GB.prototype.tri4 = function (P, N, U, C) {   // P: 네 점(바깥에서 볼 때 반시계), N: 법선, U: 네 무늬 자리, C: 네 색 또는 한 색
    const v = this.v;
    for (let k = 0; k < 4; k++) { const p = P[k]; this.p.push(p[0], p[1], p[2]); this.n.push(N[0], N[1], N[2]); this.u.push(U[k][0], U[k][1]); const c = C[k] && C[k].length ? C[k] : C; this.c.push(c[0], c[1], c[2]); }
    this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); this.v += 4;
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
  // 네 점 면: 무늬는 월드 좌표(이웃 조각과 이어짐). mode 'wall' = 세로면(u 가로, v 높이) · 'flat' = 바닥(축 ax) · 'unit' = 면마다 0~1
  function face(g, P, tile, col, o) {
    let n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0])));
    const U = [];
    if (o && o.unit) { const a = o.unit; U.push([0, 0], [a[0], 0], [a[0], a[1]], [0, a[1]]); }
    else if (Math.abs(n[1]) < 0.7) {   // 세로면
      const tx = n[2], tz = -n[0], tl = Math.hypot(tx, tz) || 1;
      for (const p of P) U.push([(p[0] * tx + p[2] * tz) / tl / tile + (o && o.uo || 0), p[1] / tile]);
    } else {
      const ax = o && o.ax || [1, 0], az = [-ax[1], ax[0]];
      for (const p of P) U.push([(p[0] * ax[0] + p[2] * ax[1]) / tile, (p[0] * az[0] + p[2] * az[1]) / tile]);
    }
    let C = col;
    if (o && o.ao != null && Math.abs(n[1]) < 0.7) C = P.map(p => p[1] < o.ao + 0.05 ? [col[0] * 0.72, col[1] * 0.72, col[2] * 0.72] : col);   // 땅 닿는 아래 모서리 어둡게
    if (o && o.grad) C = P.map(p => { const k = p[1] > o.grad[0] ? 1 : 0; return [col[0] + o.grad[1][0] * k, col[1] + o.grad[1][1] * k, col[2] + o.grad[1][2] * k]; });
    g.tri4(P, n, U, C);
  }
  // 상자(가운데 cx,cy,cz · 반 크기 · y축 회전 rot: 시뮬레이션 L() 과 같은 방향). skip: 안 그릴 면 '+x-x+y-y+z-z'
  function box(g, cx, cy, cz, hx, hy, hz, rot, tile, col, o = {}) {
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
    const W = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const sk = o.skip || "", ax = [c, -s];
    const F = (key, pts) => { if (sk.includes(key)) return; face(g, pts, tile, o.cols && o.cols[key] || col, { ...o, ax: o.ax || ax }); };
    F("+z", [W(-hx, -hy, hz), W(hx, -hy, hz), W(hx, hy, hz), W(-hx, hy, hz)]);
    F("-z", [W(hx, -hy, -hz), W(-hx, -hy, -hz), W(-hx, hy, -hz), W(hx, hy, -hz)]);
    F("+x", [W(hx, -hy, hz), W(hx, -hy, -hz), W(hx, hy, -hz), W(hx, hy, hz)]);
    F("-x", [W(-hx, -hy, -hz), W(-hx, -hy, hz), W(-hx, hy, hz), W(-hx, hy, -hz)]);
    F("+y", [W(-hx, hy, hz), W(hx, hy, hz), W(hx, hy, -hz), W(-hx, hy, -hz)]);
    F("-y", [W(-hx, -hy, -hz), W(hx, -hy, -hz), W(hx, -hy, hz), W(-hx, -hy, hz)]);
  }
  function cyl(g, cx, y0, cz, r, h, seg, col, tile, o = {}) {   // 세로 원기둥(위 뚜껑 포함)
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p0 = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r];
      const q = [p1, p0, [p0[0], y0 + h, p0[2]], [p1[0], y0 + h, p1[2]]];
      const n0 = [Math.cos(a0), 0, Math.sin(a0)], n1 = [Math.cos(a1), 0, Math.sin(a1)];
      const v = g.v; for (const [p, nn, uu] of [[q[0], n1, [(i + 1) / seg * 2, 0]], [q[1], n0, [i / seg * 2, 0]], [q[2], n0, [i / seg * 2, h / tile]], [q[3], n1, [(i + 1) / seg * 2, h / tile]]]) { g.p.push(...p); g.n.push(...nn); g.u.push(...uu); g.c.push(col[0], col[1], col[2]); }
      g.i.push(v, v + 1, v + 2, v, v + 2, v + 3); g.v += 4;
      if (!o.open) { const v2 = g.v, top = y0 + h; for (const p of [[cx, top, cz], [p1[0], top, p1[2]], [p0[0], top, p0[2]]]) { g.p.push(...p); g.n.push(0, 1, 0); g.u.push(p[0] / tile, p[2] / tile); g.c.push(col[0], col[1], col[2]); } g.i.push(v2, v2 + 1, v2 + 2); g.v += 3; }
    }
  }
  const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  const hex = (h, k = 1) => { const n = parseInt(h.slice(1), 16); return [lin((n >> 16 & 255) / 255) * k, lin((n >> 8 & 255) / 255) * k, lin((n & 255) / 255) * k]; };   // sRGB → 선형(THREE.Color 와 같음)
  const WHITE = [1, 1, 1];

  // 칸(3×3)마다 재질별 묶음
  function Bins(T) {
    const X0 = -150, Z0 = -140, CW = 300 / 3, CH = 270 / 3, map = new Map();
    return {
      CW, CH, X0, Z0,
      get(mat, x, z, layer = "core") {
        const one = layer === "ground", ci = one ? 1 : Math.max(0, Math.min(2, Math.floor((x - X0) / CW))), cj = one ? 1 : Math.max(0, Math.min(2, Math.floor((z - Z0) / CH)));   // 땅은 한 덩어리(늘 보임)
        const k = layer + "|" + mat + "|" + ci + "," + cj;
        let b = map.get(k); if (!b) map.set(k, b = { g: new GB(), mat, layer, ci, cj }); return b.g;
      },
      all() { return map; },
    };
  }

  // ───────── 건물 ─────────
  const PLASTER = ["#f1ece2", "#e9e1cf", "#dfe7e2", "#d9e2ea", "#efd9c6", "#e6e2d6", "#d8d4c8", "#f0e6c8"].map(h => hex(h));
  const BRICK = ["#ffffff", "#f0e4dc", "#e4dcd8", "#ffe9df"].map(h => hex(h));
  const CONC = ["#f2f2ee", "#e6e4dc", "#dcdcd8", "#ece6da"].map(h => hex(h));
  const FRAME = ["#f4f2ec", "#2e3c36", "#5a3a28", "#3c4a5c", "#e8e2d2", "#7a2e24"].map(h => hex(h));
  const SHUT = ["#c9cdcf", "#8fa0a6", "#6f8a76", "#a9b2b8", "#4f6a86"].map(h => hex(h));
  function skinCol(b) { return b.skin === "brick" ? BRICK[b.tint % BRICK.length] : b.skin === "concrete" ? CONC[b.tint % CONC.length] : PLASTER[b.tint % PLASTER.length]; }
  function hash(n) { const a = Math.sin(n * 127.1) * 43758.5453; return a - Math.floor(a); }

  function buildTownMeshes(world, opts, M, root, signTex) {
    const T = world.town, G = ISLE_SIM.TOWN.G, B = Bins(T), LOW = !!opts.mobile;
    const L = (b, lx, lz) => { const c = Math.cos(b.rot), s = Math.sin(b.rot); return [b.x + lx * c + lz * s, b.z - lx * s + lz * c]; };
    const signs = new GB();
    // 바깥 벽 무늬 아래 단(콘크리트 걸레받이)·층 띠·처마 돌림띠
    function facadeTrim(b, top, flat, gap) {   // gap: 앞면 걸레받이를 비울 [가운데, 반폭](문·가게 앞)
      const tr = B.get("concrete", b.x, b.z, "trim"), core = B.get("concrete", b.x, b.z), hw = b.w / 2, hd = b.d / 2, cc = CONC[(b.tint + 1) % CONC.length];
      for (const sd of [1, -1]) {   // 앞·뒤
        const segs = sd > 0 && gap ? [[-hw + 0.02, gap[0] - gap[1]], [gap[0] + gap[1], hw - 0.02]] : [[-hw + 0.02, hw - 0.02]];
        for (const [u0, u1] of segs) { if (u1 - u0 < 0.1) continue; const q = L(b, (u0 + u1) / 2, sd * (hd + 0.03)); box(core, q[0], G + 0.2, q[1], (u1 - u0) / 2, 0.22, 0.04, b.rot, TILE.concrete, cc, { skip: "-y", ao: G }); }
        if (b.skin !== "brick") for (let y = G + 3.1; y < top - 1.0; y += 3.1) { const q2 = L(b, 0, sd * (hd + 0.05)); box(tr, q2[0], y, q2[1], hw - 0.02, 0.07, 0.05, b.rot, TILE.concrete, cc, { skip: "-y" }); }
        if (flat) { const q3 = L(b, 0, sd * (hd + 0.08)); box(core, q3[0], top + 0.02, q3[1], hw + 0.02, 0.12, 0.09, b.rot, TILE.concrete, cc); }
      }
    }
    // 창(막힌 건물 겉): 유리 + 틀 + 아래 턱 + 가끔 실외기·방범창
    function fakeWindow(b, u, y0, ww, wh, sd, R, side) {
      const hd = b.d / 2, hw = b.w / 2, fcol = FRAME[Math.floor(R * 6) % FRAME.length];
      const P = (lu, lz) => side ? L(b, sd * lz, lu) : L(b, lu, sd * lz);
      const rot = b.rot + (side ? (sd > 0 ? Math.PI / 2 : -Math.PI / 2) : (sd > 0 ? 0 : Math.PI));
      const base = side ? hw : hd;
      const gl = B.get("glass", b.x, b.z), q = P(u, base + 0.01);
      const blind = R > 0.72, gc = blind ? hex("#d9cfb8") : hex("#3a4a55");
      box(gl, q[0], y0 + wh / 2, q[1], ww / 2, wh / 2, 0.01, rot, 1, gc, { skip: "-z+x-x+y-y", unit: [1, 1], grad: [y0 + wh * 0.55, blind ? [0.05, 0.05, 0.04] : [0.22, 0.3, 0.36]] });
      const fr = B.get("paintwood", b.x, b.z, "trim");
      const f = (du, dy, hu, hy) => { const p = P(u + du, base + 0.05); box(fr, p[0], y0 + dy, p[1], hu, hy, 0.05, rot, TILE.paintwood, fcol, { skip: "-z" }); };
      f(-ww / 2 - 0.04, wh / 2, 0.05, wh / 2 + 0.05); f(ww / 2 + 0.04, wh / 2, 0.05, wh / 2 + 0.05); f(0, wh + 0.04, ww / 2 + 0.09, 0.05); f(0, wh * 0.5, 0.025, wh / 2);   // 가운데 살
      const s = P(u, base + 0.08); box(B.get("concrete", b.x, b.z, "trim"), s[0], y0 - 0.05, s[1], ww / 2 + 0.14, 0.05, 0.09, rot, TILE.concrete, CONC[0], {});
      if (R < 0.16 && y0 > G + 2) { const a = P(u + (R < 0.08 ? -0.2 : 0.2), base + 0.25); acUnit(b, a, y0 - 0.65, rot); }
      else if (R > 0.9) { const gr = B.get("metal", b.x, b.z, "trim"); for (let k = -2; k <= 2; k++) { const p = P(u + k * ww / 5, base + 0.12); box(gr, p[0], y0 + wh / 2, p[1], 0.012, wh / 2, 0.012, rot, 1, hex("#3a3d40"), { skip: "-y+y" }); } }
    }
    function acUnit(b, p, y, rot) {
      const g = B.get("metal", b.x, b.z, "trim");
      box(g, p[0], y + 0.3, p[1], 0.38, 0.3, 0.16, rot, 1, hex("#e6e8e6"), {});
      const c = Math.cos(rot), s = Math.sin(rot), f = [p[0] + 0.165 * s, p[1] + 0.165 * c];
      box(g, f[0], y + 0.3, f[1], 0.22, 0.22, 0.005, rot, 1, hex("#55595c"), { skip: "-z" });   // 팬 망
    }
    function drainPipe(b, lu, top) {
      const p = L(b, lu, b.d / 2 + 0.07), g = B.get("metal", b.x, b.z, "trim");
      box(g, p[0], (G + top) / 2, p[1], 0.05, (top - G) / 2, 0.05, b.rot, 1, hex("#9aa0a0"), { skip: "-y" });
    }
    // 가게 앞(막힌 건물): 셔터 또는 유리 진열창 + 간판 + 차양
    function shopFront(b, R, room, sy = G + 3.15, sh = 0.36) {
      const hd = b.d / 2, ow = Math.min(b.w - 1.0, 4.6), rot = b.rot;
      if (!room) {
        if (R < 0.5) {   // 내린 셔터
          const q = L(b, 0, hd + 0.02), sc = SHUT[Math.floor(R * 10) % SHUT.length];
          box(B.get("shutter", b.x, b.z), q[0], G + 1.3, q[1], ow / 2, 1.3, 0.02, rot, TILE.shutter, sc, { skip: "-z-y", ao: G });
          const hq = L(b, 0, hd + 0.14); box(B.get("metal", b.x, b.z), hq[0], G + 2.75, hq[1], ow / 2 + 0.08, 0.16, 0.14, rot, 1, sc);
        } else {   // 진열창 + 유리문
          const q = L(b, 0, hd + 0.01);
          box(B.get("glass", b.x, b.z), q[0], G + 1.5, q[1], ow / 2, 1.2, 0.01, rot, 1, hex("#2c3a40"), { skip: "-z+x-x+y-y", grad: [G + 1.8, [0.2, 0.26, 0.3]] });
          const fr = B.get("metal", b.x, b.z, "trim"), fc = hex("#4a4f52");
          for (const du of [-ow / 2, -0.5, 0.5, ow / 2]) { const p = L(b, du, hd + 0.04); box(fr, p[0], G + 1.35, p[1], 0.04, 1.35, 0.04, rot, 1, fc, { skip: "-y" }); }
          const t = L(b, 0, hd + 0.04); box(fr, t[0], G + 2.72, t[1], ow / 2 + 0.04, 0.04, 0.04, rot, 1, fc); box(fr, t[0], G + 0.35, t[1], ow / 2, 0.35, 0.045, rot, 1, hex("#5a5f60"), { skip: "-y" });
        }
      }
      if (b.sign) {   // 간판
        const i = Math.max(0, ISLE_TOWN_SIGNS_DEF.indexOf(b.sign)), sw = Math.min(b.w - 0.8, 4.2), q = L(b, 0, hd + 0.08);
        box(B.get("paintwood", b.x, b.z), q[0], sy, q[1], sw / 2 + 0.06, sh, 0.07, rot, TILE.paintwood, hex("#2a2a2a"), { skip: "-z" });
        const f = L(b, 0, hd + 0.155), c = Math.cos(rot), s = Math.sin(rot), u0 = (i % 4) / 4, v0 = 1 - (Math.floor(i / 4) + 1) / 16;
        const W = (lx, ly) => [f[0] + lx * c, sy + ly, f[1] - lx * s], hh = sh - 0.06;
        signs.tri4([W(-sw / 2, -hh), W(sw / 2, -hh), W(sw / 2, hh), W(-sw / 2, hh)], [s, 0, c], [[u0, v0], [u0 + 0.25, v0], [u0 + 0.25, v0 + 1 / 16], [u0, v0 + 1 / 16]], WHITE);
      }
      if (!room && R > 0.35 && R < 0.8) {   // 차양(줄무늬 천)
        const aw = Math.min(b.w - 0.6, 5.0), col = hex(["#c8402e", "#2f6fa8", "#3c8a52", "#d89a2a", "#7a4a8e"][Math.floor(R * 50) % 5]);
        const c = Math.cos(rot), s = Math.sin(rot), base = L(b, 0, hd);
        const W = (lx, ly, lz) => [base[0] + lx * c + lz * s, ly, base[1] - lx * s + lz * c];
        const g = B.get("awning", b.x, b.z), y1 = G + 2.85, y0 = G + 2.35, dz = 1.25;
        face(g, [W(-aw / 2, y1, 0.02), W(aw / 2, y1, 0.02), W(aw / 2, y0, dz), W(-aw / 2, y0, dz)].reverse(), 1, col, { unit: [aw / 0.9, 1] });
        face(g, [W(-aw / 2, y0, dz), W(aw / 2, y0, dz), W(aw / 2, y0 - 0.22, dz), W(-aw / 2, y0 - 0.22, dz)], 1, col, { unit: [aw / 0.9, 0.3] });
      }
    }
    // 맞배지붕(용마루는 로컬 x 방향)
    function gable(b, top, pk, ov, mat, col) {
      const hw = b.w / 2 + ov, hd = b.d / 2 + ov, yr = top + 0.1 + pk, ye = top - ov * pk / (b.d / 2) * 0.6;
      const c = Math.cos(b.rot), s = Math.sin(b.rot), W = (lx, y, lz) => [b.x + lx * c + lz * s, y, b.z - lx * s + lz * c];
      const g = B.get(mat, b.x, b.z), tile = TILE[mat], sl = Math.hypot(hd, yr - ye);
      for (const sd of [1, -1]) {
        const P = sd > 0 ? [W(-hw, ye, hd), W(hw, ye, hd), W(hw, yr, 0), W(-hw, yr, 0)] : [W(hw, ye, -hd), W(-hw, ye, -hd), W(-hw, yr, 0), W(hw, yr, 0)];
        face(g, P, tile, col, { unit: [b.w / tile * (sd > 0 ? 1 : -1) + 0.001, sl / tile] });
        const U = P.map(p => [p[0], p[1] - 0.1, p[2]]).reverse();   // 아래면
        face(B.get("concrete", b.x, b.z), U, TILE.concrete, hex("#9a948a"), { unit: [1, 1] });
        const E = sd > 0 ? [W(-hw, ye - 0.1, hd), W(hw, ye - 0.1, hd), W(hw, ye, hd), W(-hw, ye, hd)] : [W(hw, ye - 0.1, -hd), W(-hw, ye - 0.1, -hd), W(-hw, ye, -hd), W(hw, ye, -hd)];
        face(B.get("paintwood", b.x, b.z), E, TILE.paintwood, hex("#3a3530"), {});   // 처마 끝
      }
      // 박공(삼각 벽)
      const sk = B.get(b.skin, b.x, b.z), scol = skinCol(b);
      for (const sx of [1, -1]) {
        const x = sx * b.w / 2, P0 = W(x, top, sx * b.d / 2), P1 = W(x, top, -sx * b.d / 2), P2 = W(x, yr - 0.05, 0);
        const n = norm(cross(sub(P1, P0), sub(P2, P0))), tx = n[2], tz = -n[0];
        const v = sk.v; for (const p of [P0, P1, P2]) { sk.p.push(...p); sk.n.push(...n); sk.u.push((p[0] * tx + p[2] * tz) / TILE[b.skin], p[1] / TILE[b.skin]); sk.c.push(...scol); }
        sk.i.push(v, v + 1, v + 2); sk.v += 3;
        const e0 = W(x + sx * ov, ye - 0.1, sx * hd), e1 = W(x + sx * ov, yr, 0);
        box(B.get("paintwood", b.x, b.z, "trim"), (e0[0] + e1[0]) / 2, (ye + yr) / 2, (e0[2] + e1[2]) / 2, 0.04, 0.02, 0.02, b.rot, 1, hex("#3a3530"), {});
      }
      const rq = W(0, yr + 0.02, 0); box(g, rq[0], yr + 0.04, rq[2], hw, 0.08, 0.16, b.rot, tile, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8], { skip: "-y" });   // 용마루
    }
    function flatRoof(b, top, parapetH) {
      const hw = b.w / 2, hd = b.d / 2, g = B.get("concrete", b.x, b.z);
      box(g, b.x, top + 0.01, b.z, hw, 0.01, hd, b.rot, TILE.concrete, hex("#bdb8ae"), { skip: "-y-x+x-z+z" });
      if (parapetH > 0) {
        const sk = B.get(b.skin, b.x, b.z), col = skinCol(b), cap = B.get("concrete", b.x, b.z, "trim");
        for (const [lx, lz, phw, phd] of [[0, hd - 0.1, hw, 0.1], [0, -hd + 0.1, hw, 0.1], [-hw + 0.1, 0, 0.1, hd - 0.2], [hw - 0.1, 0, 0.1, hd - 0.2]]) {
          const q = L(b, lx, lz); box(sk, q[0], top + parapetH / 2, q[1], phw, parapetH / 2, phd, b.rot, TILE[b.skin], col, { skip: "-y" });
          box(cap, q[0], top + parapetH + 0.03, q[1], phw + 0.03, 0.03, phd + 0.03, b.rot, TILE.concrete, CONC[1], { skip: "-y" });
        }
      }
      const R = hash(b.seed + 3);
      if (R < 0.35 && b.w > 5) { const q = L(b, (R - 0.17) * b.w, -hd * 0.3); cyl(B.get("metal", b.x, b.z, "trim"), q[0], top, q[1], 0.6, 1.3, 10, hex(R < 0.18 ? "#4f7fb0" : "#e8e4da"), 2); }   // 물탱크
      else if (R < 0.6) acUnit(b, L(b, b.w * 0.2, 0), top, b.rot);
    }
    // 막힌 건물(둘레·보통)
    for (const b of T.bl) {
      if (b.kind === "room") continue;
      const top = G + b.h, hw = b.w / 2, hd = b.d / 2, col = skinCol(b), sk = B.get(b.skin, b.x, b.z), R = hash(b.seed);
      box(sk, b.x, (G - 0.1 + top) / 2, b.z, hw, (top - G + 0.1) / 2, hd, b.rot, TILE[b.skin], col, { skip: "-y+y", ao: G, uo: hash(b.seed + 1) * 7 });
      const dU = (R - 0.5) * (b.w - 2.2);
      facadeTrim(b, top, b.roof !== "gable", b.shop && !b.closed ? [0, Math.min(b.w - 1.0, 4.6) / 2 + 0.05] : [dU, 0.62]);
      if (b.roof === "gable") gable(b, top, b.pk, 0.4, hash(b.seed + 5) < 0.3 ? "corrugated" : "rooftile", hash(b.seed + 5) < 0.3 ? hex(["#a85a3a", "#5c7a8a", "#8a8a82"][b.tint % 3]) : hex(["#ffffff", "#e8ded6", "#d6dbe0"][b.tint % 3]));
      else flatRoof(b, top, b.kind === "roof" ? 0 : 0.55);
      const nf = Math.max(1, Math.floor((b.h - 0.4) / 3.1));
      // 앞면: 1층 가게 또는 문 + 위층 창
      if (b.shop && !b.closed) shopFront(b, R, false);
      else { const dq = L(b, dU, hd + 0.02), dr = b.rot; box(B.get("paintwood", b.x, b.z), dq[0], G + 1.08, dq[1], 0.5, 1.05, 0.02, dr, TILE.paintwood, FRAME[b.tint % FRAME.length], { skip: "-z-y" }); const st = L(b, dU, hd + 0.25); box(B.get("concrete", b.x, b.z), st[0], G + 0.07, st[1], 0.7, 0.08, 0.25, dr, TILE.concrete, CONC[0], { skip: "-y" }); if (!b.closed || nf === 1) fakeWindow(b, (R < 0.5 ? 1 : -1) * Math.min(1.6, b.w / 2 - 0.9), G + 0.95, 1.1, 1.3, 1, hash(b.seed + 7)); }
      const nw = Math.max(1, Math.floor((b.w - 1.0) / 2.6));
      for (let k = 1; k < nf; k++) for (let i = 0; i < nw; i++) fakeWindow(b, -hw + (i + 0.5) * b.w / nw, G + k * 3.1 + 0.95, 1.15, 1.4, 1, hash(b.seed + k * 13 + i));
      // 뒷면(안마당·골목 쪽): 둘레 건물 뒤는 바깥이라 안 그림
      if (!b.closed) for (let k = 0; k < nf; k++) for (let i = 0; i < nw; i++) if (hash(b.seed + 31 + k * 7 + i) < 0.75) fakeWindow(b, -hw + (i + 0.5) * b.w / nw, G + k * 3.1 + 0.95, 1.0, 1.25, -1, hash(b.seed + 41 + k * 5 + i));
      for (const sx of [1, -1]) if (b.open[sx > 0 ? "r" : "l"]) { const n2 = Math.max(1, Math.floor((b.d - 1.5) / 3)); for (let k = 0; k < nf; k++) for (let i = 0; i < n2; i++) if (hash(b.seed + 51 + k * 3 + i + sx) < 0.7) fakeWindow(b, -hd + (i + 0.5) * b.d / n2, G + k * 3.1 + 0.95, 1.0, 1.25, sx, hash(b.seed + 61 + k + i), true); }
      if (hash(b.seed + 9) < 0.6) drainPipe(b, (hash(b.seed + 9) < 0.3 ? -1 : 1) * (hw - 0.15), top);
      if (b.kind === "roof" && b.stair) {   // 바깥 계단(콘크리트) + 쇠 난간
        const st = b.stair, rl = B.get("metal", b.x, b.z);
        for (let k = 1; k <= st.n; k++) { const lx = st.sx0 + st.sgn * (k - 0.5) * st.run, q = L(b, lx, -hd - 0.55); box(B.get("concrete", b.x, b.z), q[0], G + (k * 0.3 - 0.1) / 2 - 0.05, q[1], st.run / 2 + 0.005, (k * 0.3 + 0.1) / 2, 0.55, b.rot, TILE.concrete, CONC[2], { skip: "-y", ao: G }); }
        const a = L(b, st.sx0 + st.sgn * st.n * st.run / 2, -hd - 1.08);
        const len = st.n * st.run, ang = Math.atan2(st.n * 0.3, len), c = Math.cos(b.rot), s = Math.sin(b.rot);
        // 비스듬한 손잡이(가는 상자 여러 토막)
        for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8, lx = st.sx0 + st.sgn * len * t, q = L(b, lx, -hd - 1.08); box(rl, q[0], G + t * st.n * 0.3 + 0.95, q[1], len / 16 + 0.02, 0.03, 0.03, b.rot, 1, hex("#3c4044"), {}); if (k % 2 === 0) box(rl, q[0], G + t * st.n * 0.3 + 0.48, q[1], 0.025, 0.48, 0.025, b.rot, 1, hex("#3c4044"), { skip: "-y" }); }
        void a; void ang; void c; void s;
      }
      if (b.kind === "roof") for (const c of world.colliders) if (c.tag === "parapet" && Math.abs(c.x - b.x) < b.w && Math.abs(c.z - b.z) < b.w + b.d) { if (Math.hypot(c.x - b.x, c.z - b.z) > Math.hypot(b.w, b.d) / 2 + 0.3) continue; box(B.get(b.skin, b.x, b.z), c.x, (c.y0 + c.y1) / 2, c.z, c.hw, (c.y1 - c.y0) / 2, c.hd, c.rot, TILE[b.skin], col, {}); box(B.get("concrete", b.x, b.z, "trim"), c.x, c.y1 + 0.03, c.z, c.hw + 0.03, 0.03, c.hd + 0.03, c.rot, TILE.concrete, CONC[1], { skip: "-y" }); }
    }
    // 들어가는 집: 벽 조각(창·문 구멍 그대로) · 바닥 · 천장 · 2층 계단 · 지붕
    const inner = [];
    const byRoom = new Map(); world.colliders.forEach(c => { if (c.room != null) (byRoom.get(c.room) || byRoom.set(c.room, []).get(c.room)).push(c); });
    for (const b of T.bl) {
      if (b.kind !== "room") continue;
      const rm = b.room, two = !!rm.fy2, col = skinCol(b), hw = b.w / 2, hd = b.d / 2, R = hash(b.seed);
      const sk = B.get(b.skin, b.x, b.z), iw = B.get("inwall", b.x, b.z), icol = hex(["#f6eee0", "#efe8d8", "#f4e9da", "#ece6da"][b.tint % 4]);
      const cs = byRoom.get(rm.i) || [];
      for (const c of cs) {
        if (c.tag === "wall") {
          const parts = c.sh && c.sh.length ? c.sh : [c];
          for (const p of parts) {
            const y0 = Math.max(G - 0.1, p.y0), y1 = p.y1, pc = Math.cos(p.rot), ps = Math.sin(p.rot);
            const thinZ = p.hd < p.hw || (Math.abs(p.hd - 0.125) < 0.01);
            // 바깥·안 판별: 벽 두께 쪽 면이 집 가운데에서 먼 쪽이면 바깥
            const dx = p.x - b.x, dz = p.z - b.z, lx = dx * Math.cos(b.rot) - dz * Math.sin(b.rot), lz = dx * Math.sin(b.rot) + dz * Math.cos(b.rot);
            const thick = Math.abs(Math.abs(lz) - (hd - 0.125)) < 0.05 ? "z" : Math.abs(Math.abs(lx) - (hw - 0.125)) < 0.05 ? "x" : (thinZ ? "z" : "x");
            const outSign = thick === "z" ? Math.sign(lz) : Math.sign(lx);
            const outKey = (thick === "z" ? (outSign > 0 ? "+z" : "-z") : (outSign > 0 ? "+x" : "-x")), inKey = outKey[0] === "+" ? "-" + outKey[1] : "+" + outKey[1];
            const ex = thick === "z" ? 0.004 : 0, ez = thick === "z" ? 0 : 0.004;   // 조각 이음매 틈(T 이음) 가림: 벽 방향으로 4mm 겹침
            box(sk, p.x, (y0 + y1) / 2, p.z, p.hw + ex, (y1 - y0) / 2, p.hd + ez, p.rot, TILE[b.skin], col, { skip: "-y" + inKey, ao: G, uo: hash(b.seed + 1) * 7 });
            box(iw, p.x, (y0 + y1) / 2, p.z, p.hw + ex, (y1 - y0) / 2, p.hd + ez, p.rot, TILE.inwall, icol, { skip: "+x-x+y-y+z-z".replace(inKey, ""), ao: rm.fy });
            void pc; void ps;
          }
        } else if (c.tag === "floor") {
          box(B.get("infloor", b.x, b.z), c.x, rm.fy - 0.01, c.z, c.hw, 0.01, c.hd, c.rot, TILE.infloor, hex(["#c8a27a", "#b89a80", "#d2b08a"][b.tint % 3]), { skip: "-y+x-x+z-z" });
        } else if (c.tag === "slab") {
          box(B.get("infloor", b.x, b.z), c.x, (c.y0 + c.y1) / 2, c.z, c.hw, (c.y1 - c.y0) / 2, c.hd, c.rot, TILE.infloor, hex("#c4a07c"), { skip: "-y+x-x+z-z" });
          box(iw, c.x, (c.y0 + c.y1) / 2, c.z, c.hw, (c.y1 - c.y0) / 2, c.hd, c.rot, TILE.inwall, icol, { skip: "+y" });
        } else if (c.tag === "stair") {
          box(B.get("concrete", b.x, b.z), c.x, (rm.fy - 0.15 + c.y1) / 2, c.z, c.hw, (c.y1 - rm.fy + 0.15) / 2, c.hd, c.rot, TILE.concrete, CONC[3], { skip: "-y" });
        } else if (c.tag === "rail") {
          const g = B.get("metal", b.x, b.z);
          box(g, c.x, c.y1 - 0.03, c.z, c.hw + 0.01, 0.03, c.hd + 0.01, c.rot, 1, hex("#4a3a2c"), {});
          const n = Math.max(2, Math.round(Math.max(c.hw, c.hd) * 2 / 0.5)), along = c.hw > c.hd;
          for (let k = 0; k <= n; k++) { const t = -1 + 2 * k / n, lx = along ? t * c.hw : 0, lz = along ? 0 : t * c.hd, q = [c.x + lx * c.cos + lz * c.sin, c.z - lx * c.sin + lz * c.cos]; box(g, q[0], (c.y0 + c.y1) / 2, q[1], 0.02, (c.y1 - c.y0) / 2, 0.02, c.rot, 1, hex("#2f3236"), { skip: "-y" }); }
        } else if (c.tag === "roof" && !c.nm) {   // 2층 평지붕 판
          box(B.get("concrete", b.x, b.z), c.x, (c.y0 + c.y1) / 2, c.z, c.hw, (c.y1 - c.y0) / 2, c.hd, c.rot, TILE.concrete, hex("#bdb8ae"), { skip: "-y", cols: { "+x": col, "-x": col, "+z": col, "-z": col } });
          box(iw, c.x, c.y0 - 0.005, c.z, hw - 0.25, 0.005, hd - 0.25, c.rot, TILE.inwall, icol, { skip: "+y+x-x+z-z" });
        }
      }
      if (!two) {   // 1층 천장 + 맞배지붕
        const q = [b.x, b.z]; box(iw, q[0], rm.top - 0.005, q[1], hw - 0.25, 0.005, hd - 0.25, b.rot, TILE.inwall, icol, { skip: "+y+x-x+z-z" });
        gable(b, rm.top, b.pk, 0.5, "rooftile", hex(["#ffffff", "#f0e0d8", "#d8dde4"][b.tint % 3]));
      } else {   // 2층 지붕 둘레 낮은 난간(그림만)
        const top = rm.top + 0.25, cap = B.get("concrete", b.x, b.z, "trim");
        for (const [lx, lz, phw, phd] of [[0, hd - 0.1, hw, 0.1], [0, -hd + 0.1, hw, 0.1], [-hw + 0.1, 0, 0.1, hd - 0.2], [hw - 0.1, 0, 0.1, hd - 0.2]]) { const q = L(b, lx, lz); box(sk, q[0], top + 0.25, q[1], phw, 0.25, phd, b.rot, TILE[b.skin], col, { skip: "-y" }); box(cap, q[0], top + 0.53, q[1], phw + 0.03, 0.03, phd + 0.03, b.rot, TILE.concrete, CONC[1], { skip: "-y" }); }
      }
      facadeTrim(b, two ? rm.top + 0.25 : rm.top, false, [0, rm.DW / 2 + 0.14]);
      // 문틀 + 문턱
      { const fr = B.get("paintwood", b.x, b.z, "trim"), fcol = FRAME[(b.tint + 2) % FRAME.length];
        for (const sx of [-1, 1]) { const q = L(b, sx * (rm.DW / 2 + 0.05), hd + 0.03); box(fr, q[0], rm.fy + rm.DH / 2 - 0.08, q[1], 0.07, rm.DH / 2 + 0.07, 0.05, b.rot, TILE.paintwood, fcol, { skip: "-z" }); }
        const t = L(b, 0, hd + 0.03); box(fr, t[0], rm.fy + rm.DH + 0.05, t[1], rm.DW / 2 + 0.12, 0.07, 0.05, b.rot, TILE.paintwood, fcol, { skip: "-z" });
        const s = L(b, 0, hd + 0.2); box(B.get("concrete", b.x, b.z), s[0], G + 0.07, s[1], rm.DW / 2 + 0.3, 0.08, 0.22, b.rot, TILE.concrete, CONC[0], { skip: "-y" }); }
      // 창틀(구멍 안쪽 테두리) + 아래 턱
      for (const wn of rm.wins) {
        const y0 = wn.f ? rm.fy2 + 0.95 : rm.fy + rm.SILL, y1 = wn.f ? rm.fy2 + 2.0 : rm.fy + rm.WTOP, ww = rm.WW;
        const side = wn.s === "l" || wn.s === "r", sd = wn.s === "f" || wn.s === "r" ? 1 : -1, base = side ? hw : hd;
        const P = (lu, ln) => side ? L(b, sd * ln, lu) : L(b, lu, sd * ln), rot = b.rot + (side ? (sd > 0 ? Math.PI / 2 : -Math.PI / 2) : (sd > 0 ? 0 : Math.PI));
        const fr = B.get("paintwood", b.x, b.z, "trim"), fcol = FRAME[(b.tint + 3) % FRAME.length];
        for (const du of [-1, 1]) { const q = P(wn.u + du * (ww / 2 + 0.05), base + 0.02); box(fr, q[0], (y0 + y1) / 2, q[1], 0.06, (y1 - y0) / 2 + 0.06, 0.045, rot, TILE.paintwood, fcol, {}); }
        const tq = P(wn.u, base + 0.02); box(fr, tq[0], y1 + 0.05, tq[1], ww / 2 + 0.11, 0.06, 0.045, rot, TILE.paintwood, fcol, {});
        const sq = P(wn.u, base + 0.06); box(B.get("concrete", b.x, b.z, "trim"), sq[0], y0 - 0.04, sq[1], ww / 2 + 0.16, 0.04, 0.1, rot, TILE.concrete, CONC[0], {});
        if (hash(b.seed + wn.u * 7 + (wn.f ? 3 : 0)) < 0.45) {   // 열어 둔 덧문(벽에 붙음)
          const sc = FRAME[(b.tint + 1) % FRAME.length];
          for (const du of [-1, 1]) { const q = P(wn.u + du * (ww / 2 + 0.36), base + 0.05); box(B.get("paintwood", b.x, b.z, "trim"), q[0], (y0 + y1) / 2, q[1], 0.27, (y1 - y0) / 2, 0.025, rot, TILE.paintwood, sc, {}); }
        }
      }
      if (b.shop) shopFront(b, R, true, two ? G + 3.0 : rm.top - 0.42, 0.27);
      if (hash(b.seed + 9) < 0.6) drainPipe(b, (hash(b.seed + 9) < 0.3 ? -1 : 1) * (hw - 0.15), two ? rm.top + 0.25 : rm.top);
      // 방 안 살림(가까울 때만)
      const fg = new GB(), pg = new GB();
      const RL = (lx, lz) => L(b, lx, lz);
      for (const f of rm.furn) {
        const q = RL(f.x, f.z), y0 = f.up ? rm.fy2 : rm.fy;
        if (f.k === "shelf") { for (const sx of [-1, 1]) { const e = RL(f.x, f.z + sx * f.hd); box(fg, e[0], y0 + f.h / 2, e[1], f.hw, f.h / 2, 0.03, b.rot, TILE.planks, hex("#a07a58"), {}); } for (let k = 0; k < 4; k++) box(fg, q[0], y0 + 0.1 + k * 0.5, q[1], f.hw, 0.02, f.hd, b.rot, TILE.planks, hex("#b08a66"), {}); for (let k = 0; k < 3; k++) { const p = RL(f.x, f.z + (k - 1) * 0.3); box(pg, p[0], y0 + 0.62 + k * 0.5, p[1], 0.14, 0.11, 0.12, b.rot, 1, hex(["#c84a3a", "#e8d29a", "#4f7fb0"][k]), { unit: [1, 1] }); } }
        else if (f.k === "table") { box(fg, q[0], y0 + f.h - 0.03, q[1], f.hw, 0.03, f.hd, b.rot, TILE.planks, hex("#9a6e4a"), {}); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = RL(f.x + sx * (f.hw - 0.06), f.z + sz * (f.hd - 0.06)); box(fg, p[0], y0 + (f.h - 0.06) / 2, p[1], 0.03, (f.h - 0.06) / 2, 0.03, b.rot, TILE.planks, hex("#7a5a3e"), { skip: "-y" }); } }
        else if (f.k === "counter") { box(pg, q[0], y0 + f.h / 2, q[1], f.hw, f.h / 2, f.hd, b.rot, TILE.paintwood, hex("#6f8a76"), { skip: "-y" }); box(fg, q[0], y0 + f.h + 0.02, q[1], f.hw + 0.04, 0.025, f.hd + 0.04, b.rot, TILE.planks, hex("#b8946e"), {}); }
        else { box(fg, q[0], y0 + f.h / 2, q[1], f.hw, f.h / 2, f.hd, b.rot, TILE.planks, hex("#c8a074"), { skip: "-y" }); }
      }
      for (const fy of two ? [rm.fy, rm.fy2] : [rm.fy]) { const cy = fy === rm.fy ? rm.ceil1 : rm.top; const q = RL(-rm.sx * 0.6, -0.4); box(pg, q[0], cy - 0.04, q[1], 0.22, 0.03, 0.22, b.rot, 1, hex("#fff4d8", 1.6), {}); }   // 천장 등
      inner.push({ x: b.x, z: b.z, fg, pg });
    }
    // 둘레 길 끝 벽 + 철문
    for (const e of T.ends) {
      const g = B.get("concrete", e.x, e.z), cc = CONC[2];
      box(g, e.x, G + 1.75, e.z, e.hw, 1.85, e.hd, 0, TILE.concrete, cc, { skip: "-y", ao: G });
      box(B.get("concrete", e.x, e.z, "trim"), e.x, G + 3.65, e.z, e.hw + 0.05, 0.06, e.hd + 0.06, 0, TILE.concrete, CONC[0], { skip: "-y" });
      if (e.gate) { const along = e.hw > e.hd, gw = Math.min(5, (along ? e.hw : e.hd) - 1); box(B.get("shutter", e.x, e.z), e.x + (along ? 0 : (e.x < 0 ? 0.32 : -0.32)), G + 1.4, e.z + (along ? (e.z < 0 ? 0.32 : -0.32) : 0), along ? gw : 0.02, 1.4, along ? 0.02 : gw, 0, TILE.shutter, SHUT[3], { skip: "-y" }); }
    }
    return { B, inner, signs };
  }

  // ───────── 땅: 아스팔트 길 · 보도(연석) · 장터 자갈 · 안마당 콘크리트 · 포구 둑 ─────────
  function buildGround(world, M, B) {
    const T = world.town, G = ISLE_SIM.TOWN.G;
    const flat = (mat, r, y, col, layer) => { const cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2, g = B.get(mat, cx, cz, layer || "ground"); face(g, [[r[0], y, r[3]], [r[1], y, r[3]], [r[1], y, r[2]], [r[0], y, r[2]]], TILE[mat], col, { ax: [1, 0] }); };
    // 길: 칸에 맞춰 잘라 깔기(칸 넘는 긴 길은 나눔)
    const split = (r, fn) => { const xs = [r[0]], zs = [r[2]]; for (let x = B.X0 + B.CW; x < r[1]; x += B.CW) if (x > r[0]) xs.push(x); xs.push(r[1]); for (let z = B.Z0 + B.CH; z < r[3]; z += B.CH) if (z > r[2]) zs.push(z); zs.push(r[3]); for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) fn([xs[i], xs[i + 1], zs[j], zs[j + 1]]); };
    for (const s of T.streets) split(s, r => flat("asphalt", r, G - 0.04, hex("#d8d8d8")));
    split(T.square, r => flat("cobble", r, G, hex("#e8e2d8")));
    split(T.quay, r => flat("pavers", r, G, hex("#d6d2ca")));
    // 구역: 보도(살짝 높음) + 연석 + 안마당·골목 콘크리트
    for (const bk of T.blocks) {
      const [x0, x1, z0, z1] = bk;
      split(bk, r => flat("pavers", r, G + 0.06, hex("#ece6dc")));
      const kc = CONC[1], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (const [ex, ez, hx, hz] of [[cx, z0 + 0.09, (x1 - x0) / 2, 0.09], [cx, z1 - 0.09, (x1 - x0) / 2, 0.09], [x0 + 0.09, cz, 0.09, (z1 - z0) / 2], [x1 - 0.09, cz, 0.09, (z1 - z0) / 2]]) split([ex - hx, ex + hx, ez - hz, ez + hz], r => { const g = B.get("concrete", (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, "ground"); box(g, (r[0] + r[1]) / 2, G + 0.005, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, 0.065, (r[3] - r[2]) / 2, 0, TILE.concrete, kc, { skip: "-y" }); });
    }
    for (const y of T.yards) flat("yard", y.r, G + 0.075, hex("#cfc9bd"));
    for (const a of T.al) flat("yard", a.r, G + 0.075, hex("#c6c0b4"));
    // 포구 둑 끝: 콘크리트 갓돌 + 바다 쪽 벽 + 계류 기둥 + 폐타이어 방현재
    { const zq = T.quay[3], g = B.get("concrete", 0, zq, "core");
      for (let x = T.quay[0]; x < T.quay[1]; x += 20) { const x1 = Math.min(T.quay[1], x + 20); box(B.get("concrete", (x + x1) / 2, zq), (x + x1) / 2, G - 3.2, zq + 0.25, (x1 - x) / 2, 3.25, 0.25, 0, TILE.concrete, hex("#b8b4aa"), { skip: "-y-z", ao: -9 }); box(B.get("concrete", (x + x1) / 2, zq), (x + x1) / 2, G + 0.08, zq - 0.2, (x1 - x) / 2, 0.08, 0.2, 0, TILE.concrete, CONC[0], { skip: "-y" }); }
      void g; }
    // 길 칠: 가운데 노란 점선 · 가장자리 흰 선 · 장터 앞 건널목
    const P = new GB();
    const stripe = (x0, x1, z0, z1, col) => face(P, [[x0, G - 0.035, z1], [x1, G - 0.035, z1], [x1, G - 0.035, z0], [x0, G - 0.035, z0]], 4, col, { ax: [1, 0] });
    const Y = hex("#e8b830"), Wt = hex("#f2f2ee");
    for (const s of T.streets) {
      const v = (s[1] - s[0]) < (s[3] - s[2]), wid = v ? s[1] - s[0] : s[3] - s[2]; if (wid < 8) continue;
      const m = v ? (s[0] + s[1]) / 2 : (s[2] + s[3]) / 2, a = v ? s[2] : s[0], e = v ? s[3] : s[1];
      for (let u = a + 2; u < e - 2; u += 6) { const cross = T.streets.some(o => o !== s && (v ? (u > o[2] - 1 && u < o[3] + 1 && o[1] - o[0] > o[3] - o[2]) : (u > o[0] - 1 && u < o[1] + 1 && o[3] - o[2] > o[1] - o[0]))); if (cross) continue; if (v) stripe(m - 0.08, m + 0.08, u, u + 3, Y); else stripe(u, u + 3, m - 0.08, m + 0.08, Y); }
      for (const sd of [-1, 1]) { const q = m + sd * (wid / 2 - 0.45); if (v) stripe(q - 0.06, q + 0.06, a + 1, e - 1, Wt); else stripe(a + 1, e - 1, q - 0.06, q + 0.06, Wt); }
    }
    for (const [x0, x1, z0, z1, v] of [[-6, 6, -50.5, -47.5, 0], [-6, 6, 18, 21, 0], [-38.5, -35.5, -47, -41, 1], [35.5, 38.5, -47, -41, 1]]) {   // 건널목
      if (!v) for (let x = x0 + 0.3; x < x1 - 0.3; x += 1.0) stripe(x, x + 0.5, z0, z1, Wt); else for (let z = z0 + 0.3; z < z1 - 0.3; z += 1.0) stripe(x0, x1, z, z + 0.5, Wt);
    }
    // 맨홀·빗물받이
    const R = ISLE_SIM.rng(4242), mh = B.get("metal", 0, 0, "ground");
    for (const s of T.streets) { const v = (s[1] - s[0]) < (s[3] - s[2]); for (let k = 0; k < 4; k++) { const x = v ? (s[0] + s[1]) / 2 + (R() - 0.5) * 3 : s[0] + R() * (s[1] - s[0]), z = v ? s[2] + R() * (s[3] - s[2]) : (s[2] + s[3]) / 2 + (R() - 0.5) * 3; cyl(mh, x, G - 0.045, z, 0.38, 0.015, 12, hex("#3a3c3e"), 1); } }
    return P;
  }

  // ───────── 소품 모양(로컬, InstancedMesh 용) ─────────
  function propGeos() {
    const out = {};
    const mk = f => { const g = new GB(); f(g); return g.geo(); };
    out.crate = mk(g => { box(g, 0, 1, 0, 1, 1, 1, 0, 0.9, WHITE, { unit: [1, 1] }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, sx * 0.94, 1, sz * 0.94, 0.08, 1.0, 0.08, 0, 0.9, hex("#d8c8b0"), { skip: "-y" }); });
    out.pallet = mk(g => { for (const lz of [-0.42, 0, 0.42]) box(g, 0, 0.05, lz, 0.6, 0.05, 0.06, 0, 0.8, hex("#c8b090"), {}); for (let k = -4; k <= 4; k++) box(g, k * 0.135, 0.125, 0, 0.055, 0.025, 0.5, 0, 0.8, hex("#d8c0a0"), {}); });
    out.load = mk(g => box(g, 0, 0.5, 0, 0.55, 0.5, 0.45, 0, 1, hex("#e8e4dc"), { unit: [1, 1] }));
    out.barrel = mk(g => { cyl(g, 0, 0, 0, 0.3, 0.9, 14, WHITE, 1); cyl(g, 0, 0.28, 0, 0.312, 0.04, 14, hex("#dddddd"), 1, { open: true }); cyl(g, 0, 0.6, 0, 0.312, 0.04, 14, hex("#dddddd"), 1, { open: true }); });
    out.jersey = mk(g => {   // 콘크리트 방벽: 아래 넓고 위 좁은 단면을 길게 밀어 냄
      const pr = [[0.3, 0], [0.3, 0.08], [0.2, 0.3], [0.09, 0.8], [0, 0.84], [-0.09, 0.8], [-0.2, 0.3], [-0.3, 0.08], [-0.3, 0]], hx = 1.5;
      for (let i = 0; i < pr.length - 1; i++) { const [z0, y0] = pr[i], [z1, y1] = pr[i + 1]; face(g, [[hx, y0, z0], [hx, y1, z1], [-hx, y1, z1], [-hx, y0, z0]], TILE.concrete, WHITE, { ao: 0 }); }
      for (const sx of [1, -1]) for (let i = 1; i < pr.length - 2; i++) { const a = pr[0], q = pr[i], r = pr[i + 1]; const P = sx > 0 ? [[hx, a[1], a[0]], [hx, r[1], r[0]], [hx, q[1], q[0]]] : [[-hx, a[1], a[0]], [-hx, q[1], q[0]], [-hx, r[1], r[0]]]; const n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), v = g.v; for (const pp of P) { g.p.push(...pp); g.n.push(...n); g.u.push(pp[2], pp[1]); g.c.push(1, 1, 1); } g.i.push(v, v + 1, v + 2); g.v += 3; }
      for (const k of [-0.75, 0.75]) box(g, k, 0.45, 0, 0.3, 0.06, 0.19, 0, 1, hex("#e0e0dc"), {});
    });
    const wheels = (g, zs, hw) => { for (const z of zs) for (const sx of [-1, 1]) box(g, sx * hw, 0.36, z, 0.13, 0.36, 0.36, 0, 1, hex("#202224"), {}); };
    out.truck = mk(g => {   // 1톤 트럭: 운전칸(-z) + 짐칸(+z)
      box(g, 0, 1.2, -1.55, 0.86, 0.8, 0.75, 0, 1, WHITE, { skip: "-y" });
      box(g, 0, 1.55, -2.31, 0.78, 0.36, 0.012, 0, 1, hex("#23303a", 0.6), { skip: "+z-y", grad: [1.6, [0.15, 0.2, 0.24]] });   // 앞 유리
      for (const sx of [-1, 1]) box(g, sx * 0.865, 1.55, -1.5, 0.012, 0.3, 0.5, 0, 1, hex("#23303a", 0.6), { skip: "-y" });
      box(g, 0, 0.6, -2.32, 0.8, 0.14, 0.03, 0, 1, hex("#cfcfcf"), {});   // 범퍼
      box(g, 0, 0.66, 0.75, 0.9, 0.1, 1.55, 0, 1, hex("#5a5e60"), {});   // 짐칸 바닥
      for (const sx of [-1, 1]) box(g, sx * 0.86, 0.92, 0.75, 0.04, 0.18, 1.55, 0, 1, WHITE, {});
      box(g, 0, 0.92, 2.28, 0.9, 0.18, 0.03, 0, 1, WHITE, {}); box(g, 0, 1.1, -0.78, 0.9, 0.36, 0.03, 0, 1, hex("#5a5e60"), {});
      box(g, 0, 0.45, -0.4, 0.7, 0.12, 1.8, 0, 1, hex("#2a2c2e"), {});
      wheels(g, [-1.45, 1.4], 0.74);
    });
    out.van = mk(g => {
      box(g, 0, 1.15, 0, 0.9, 0.8, 2.35, 0, 1, WHITE, { skip: "-y" });
      box(g, 0, 1.45, -2.36, 0.8, 0.32, 0.012, 0, 1, hex("#23303a", 0.6), { skip: "+z-y", grad: [1.5, [0.15, 0.2, 0.24]] });
      for (const sx of [-1, 1]) box(g, sx * 0.905, 1.5, -0.9, 0.012, 0.26, 1.1, 0, 1, hex("#23303a", 0.6), { skip: "-y" });
      box(g, 0, 0.55, -2.37, 0.85, 0.13, 0.03, 0, 1, hex("#cfcfcf"), {}); box(g, 0, 0.55, 2.37, 0.85, 0.13, 0.03, 0, 1, hex("#cfcfcf"), {});
      wheels(g, [-1.5, 1.5], 0.78);
    });
    out.stall = mk(g => { box(g, 0, 0.86, 0, 1.4, 0.04, 0.6, 0, 1, WHITE, {}); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, sx * 1.32, 1.15, sz * 0.52, 0.03, 1.15, 0.03, 0, 1, hex("#7a7a74"), { skip: "-y" }); box(g, 0, 0.45, 0, 1.36, 0.4, 0.56, 0, 1, hex("#9a8a70"), { skip: "-y" }); for (let k = -2; k <= 2; k++) box(g, k * 0.5, 0.97, 0, 0.2, 0.08, 0.25, 0, 1, hex(["#c8442e", "#e8c84a", "#7ab04a", "#e88a3a", "#d8d0c0"][k + 2]), {}); });
    out.canopy = mk(g => { const y = 2.3; face(g, [[-1.55, y - 0.25, 0.85], [1.55, y - 0.25, 0.85], [1.55, y + 0.15, 0], [-1.55, y + 0.15, 0]], 1, WHITE, { unit: [3.4, 1] }); face(g, [[1.55, y - 0.25, -0.85], [-1.55, y - 0.25, -0.85], [-1.55, y + 0.15, 0], [1.55, y + 0.15, 0]], 1, WHITE, { unit: [3.4, 1] }); });
    out.pole = mk(g => { cyl(g, 0, -0.2, 0, 0.16, 9.2, 10, WHITE, TILE.concrete); box(g, 0, 8.4, 0, 1.1, 0.06, 0.07, 0, 1, hex("#5a5a56"), {}); for (const x of [-0.9, -0.3, 0.3, 0.9]) cyl(g, x, 8.46, 0, 0.05, 0.16, 6, hex("#dcdcd4"), 1); box(g, 0.2, 6.6, 0.2, 0.16, 0.25, 0.16, 0, 1, hex("#6a6e70"), {}); });
    out.lamp = mk(g => { cyl(g, 0, -0.2, 0, 0.08, 4.4, 8, hex("#4a5054"), 1); box(g, 0.45, 4.15, 0, 0.5, 0.04, 0.04, 0, 1, hex("#4a5054"), {}); box(g, 0.88, 4.05, 0, 0.18, 0.06, 0.12, 0, 1, hex("#5a6064"), {}); box(g, 0.88, 3.98, 0, 0.15, 0.01, 0.1, 0, 1, hex("#fff2c8", 1.4), {}); });
    out.container = mk(g => { box(g, 0, 1.3, 0, 1.22, 1.3, 3.05, 0, 2.0, WHITE, { skip: "-y" }); for (const sz of [-1, 1]) for (const sx of [-1, 1]) box(g, sx * 1.2, 1.3, sz * 3.03, 0.05, 1.3, 0.05, 0, 1, hex("#bbbbbb"), {}); for (const sx of [-0.6, 0.6]) box(g, sx, 1.3, 3.07, 0.025, 1.2, 0.02, 0, 1, hex("#8a8a8a"), {}); });
    out.bin = mk(g => { cyl(g, 0, 0, 0, 0.33, 1.05, 12, WHITE, 1); cyl(g, 0, 1.05, 0, 0.36, 0.08, 12, hex("#cfcfcf"), 1); });
    out.acu = mk(g => { box(g, 0, 0.375, 0, 0.42, 0.375, 0.18, 0, 1, WHITE, { skip: "-y" }); box(g, 0, 0.4, 0.185, 0.27, 0.27, 0.005, 0, 1, hex("#4a4e52"), { skip: "-z" }); });
    out.moto = mk(g => { box(g, 0, 0.7, 0, 0.16, 0.2, 0.7, 0, 1, WHITE, {}); box(g, 0, 0.92, 0.25, 0.14, 0.06, 0.32, 0, 1, hex("#1f1f1f"), {}); for (const z of [-0.62, 0.62]) box(g, 0, 0.3, z, 0.05, 0.3, 0.3, 0, 1, hex("#202224"), {}); box(g, 0, 1.05, -0.62, 0.32, 0.02, 0.02, 0, 1, hex("#3a3a3a"), {}); box(g, 0, 0.85, -0.66, 0.03, 0.2, 0.03, 0, 1, hex("#3a3a3a"), {}); });
    out.planter = mk(g => box(g, 0, 0.35, 0, 1.1, 0.35, 0.45, 0, TILE.concrete, WHITE, { skip: "-y" }));
    out.shrub = mk(g => { const ico = new THREE.IcosahedronGeometry(0.5, 1); const p = ico.attributes.position, n = ico.attributes.normal; for (const ox of [-0.55, 0, 0.55]) { for (let i = 0; i < p.count; i += 3) { const v = g.v; for (let k = 0; k < 3; k++) { const j = i + k, jit = 1 + 0.15 * Math.sin(p.getX(j) * 17 + p.getY(j) * 11 + ox * 5); g.p.push(ox + p.getX(j) * jit * 0.9, 0.95 + p.getY(j) * 0.55, p.getZ(j) * 0.7); g.n.push(n.getX(j), n.getY(j), n.getZ(j)); g.u.push(0, 0); const t = 0.75 + 0.25 * Math.sin(j * 1.7 + ox); g.c.push(0.22 * t, 0.42 * t, 0.16 * t); } g.i.push(v, v + 1, v + 2); g.v += 3; } } });
    out.bollard = mk(g => { cyl(g, 0, 0, 0, 0.22, 0.55, 10, hex("#2c2e30"), 1); cyl(g, 0, 0.55, 0, 0.3, 0.08, 10, hex("#2c2e30"), 1); });
    out.tire = mk(g => { const t = new THREE.TorusGeometry(0.42, 0.14, 6, 12); const p = t.attributes.position, n = t.attributes.normal, ix = t.index; const v0 = g.v; for (let i = 0; i < p.count; i++) { g.p.push(p.getX(i), p.getY(i), p.getZ(i)); g.n.push(n.getX(i), n.getY(i), n.getZ(i)); g.u.push(0, 0); g.c.push(0.12, 0.12, 0.13); } for (let i = 0; i < ix.count; i++) g.i.push(v0 + ix.getX(i)); g.v += p.count; });
    out.boat = mk(g => {   // 작은 고깃배(물 위 그림만)
      box(g, 0, -0.15, 0, 1.2, 0.35, 3.4, 0, 1, WHITE, { skip: "-y" }); box(g, 0, -0.55, 0, 0.8, 0.12, 3.0, 0, 1, hex("#3a3a3a"), {});
      box(g, 0, 0.21, -3.55, 0.7, 0.05, 0.25, 0, 1, WHITE, {});
      box(g, 0, 0.215, 0.2, 1.12, 0.01, 3.2, 0, 1, hex("#9a7a58"), { skip: "-y" });
      box(g, 0, 0.8, 1.2, 0.6, 0.6, 0.7, 0, 1, hex("#f2f2ee"), { skip: "-y" }); box(g, 0, 1.1, 0.48, 0.5, 0.22, 0.01, 0, 1, hex("#2a3a44"), {});
      box(g, 0, 0.05, 3.41, 1.2, 0.08, 0.02, 0, 1, hex("#3a6a9a"), {});
    });
    return out;
  }
  function instancedList(geo, mat, list, setup, shadow) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), o = new THREE.Object3D(), col = new THREE.Color();
    list.forEach((it, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); const c = setup(o, it, col.setRGB(1, 1, 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c || col); });
    m.count = list.length; m.castShadow = !!shadow; m.receiveShadow = true;
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere(); m.userData.cat = "prop";
    return m;
  }

  // ───────── 큰 느티나무(장터 가운데) ─────────
  function bigTree(x, z, G) {
    const g = new GB(), lg = new GB(), R = ISLE_SIM.rng(777);
    cyl(g, x, G + 0.4, z, 0.7, 4.2, 12, hex("#6a5442"), 1.5);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3, l = 2.6; for (let s = 0; s < 4; s++) { const t0 = s / 4, t1 = (s + 1) / 4, r = 0.34 * (1 - t0 * 0.6); const p0 = [x + Math.cos(a) * l * t0, G + 4.2 + t0 * 2.4, z + Math.sin(a) * l * t0]; void t1; box(g, p0[0], p0[1], p0[2], r, 0.35, r, a, 1, hex("#5e4a3a"), {}); } }
    const ico = new THREE.IcosahedronGeometry(1, 2), p = ico.attributes.position;
    const blobs = [[0, 7.6, 0, 3.4], [2.6, 6.9, 0.8, 2.6], [-2.4, 7.0, -0.6, 2.7], [0.6, 6.8, 2.6, 2.5], [-0.8, 6.9, -2.6, 2.5], [1.8, 8.6, -1.6, 2.2], [-1.6, 8.8, 1.4, 2.2], [0.2, 9.6, 0.2, 2.0]];
    for (const [bx, by, bz, br] of blobs) for (let i = 0; i < p.count; i += 3) {
      const v = lg.v, P = [];
      for (let k = 0; k < 3; k++) { const j = i + k, nx = p.getX(j), ny = p.getY(j), nz = p.getZ(j), jit = 1 + 0.22 * (Math.sin(nx * 9.1 + ny * 7.3 + bx) * Math.cos(nz * 8.7 - by)); P.push([x + bx + nx * br * jit, G + by + ny * br * 0.8 * jit, z + bz + nz * br * jit]); }
      const n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), sh = 0.7 + 0.3 * R();
      for (const q of P) { lg.p.push(...q); lg.n.push(...n); lg.u.push(0, 0); lg.c.push(0.2 * sh, 0.36 * sh, 0.13 * sh); }
      lg.i.push(v, v + 1, v + 2); lg.v += 3;
    }
    // 돌 단(0.45m)
    box(g, x, G + 0.22, z, 3.6, 0.23, 3.6, 0, TILE.concrete, hex("#d8d2c6"), { skip: "-y", ao: G });
    box(g, x, G + 0.47, z, 3.65, 0.03, 3.65, 0, TILE.concrete, hex("#e8e2d6"), { skip: "-y" });
    return { trunk: g, leaf: lg };
  }

  // ───────── 마을 밖: 둘레 너머 먼 건물 덩어리(안개 속 윤곽) + 바깥 땅 ─────────
  function outskirts(world, G) {
    const g = new GB(), R = ISLE_SIM.rng(9191);
    const put = (x, z, w, d, h) => box(g, x, G + h / 2 - 0.5, z, w / 2, h / 2 + 0.5, d / 2, 0, 3, hex(["#b8b6ae", "#a8aaa6", "#c4bcb0", "#9ea4a8"][Math.floor(R() * 4)]), { skip: "-y", unit: [1, 1] });
    for (let x = -260; x <= 260; x += 14 + R() * 10) { put(x, -150 - R() * 40, 10 + R() * 10, 10 + R() * 10, 10 + R() * 26); if (R() < 0.6) put(x, -205 - R() * 40, 12 + R() * 12, 12 + R() * 12, 14 + R() * 30); }
    for (const sx of [-1, 1]) for (let z = -140; z <= 110; z += 14 + R() * 10) { put(sx * (152 + R() * 30), z, 10 + R() * 10, 10 + R() * 10, 9 + R() * 22); if (R() < 0.6) put(sx * (200 + R() * 40), z, 12 + R() * 12, 12 + R() * 12, 14 + R() * 26); }
    // 남쪽 바다 건너 방파제 + 등대 대신 붉은 등표(지어낸 것)
    box(g, 30, 0.6, 205, 120, 1.2, 4, 0, 3, hex("#a8a49a"), { skip: "-y", unit: [1, 1] });
    cyl(g, 150, 1.8, 205, 1.4, 7, 10, hex("#c8402e"), 2);
    return g;
  }

  function build(world, opts, helpers) {
    THREE = window.THREE; H = helpers;
    const G = ISLE_SIM.TOWN.G, T = world.town, root = new THREE.Group();
    const vid = H.VARIANTS[opts.variant] ? opts.variant : "day", V = H.VARIANTS[vid];
    // 마을: 해를 조금 높여(골목이 다 그늘에 묻히지 않게) · 안개는 조금 짙게(거리감)
    const sv = V.sun.slice(); if (sv[1] < 0.42) { const k = Math.hypot(sv[0], sv[2]); const t = Math.sqrt(1 - 0.42 * 0.42) / k; sv[0] *= t; sv[2] *= t; sv[1] = 0.42; }
    const sunDir = new THREE.Vector3(...sv).normalize();
    const fog = new THREE.FogExp2(V.fog[0], V.fog[1] * 1.15);
    H.ZONE_U.value = new THREE.Vector3(0, 0, 9999); H.WET_U.value = V.wet;
    const sky = H.makeSky(sunDir, V); root.add(sky);
    root.add(H.farScene(world, V));
    const water = H.makeWater(world, sunDir, fog, V); root.add(water);
    const rain = V.rain ? H.makeRain(opts.mobile) : null; if (rain) root.add(rain);
    H.WEATHER_U.uHt.value = H.heightTexture(world); H.WEATHER_U.uHtMap.value = world.MAP;
    const tier = opts.tex || (opts.mobile ? 512 : 1024);
    const M = makeMats(tier);
    const signTex = signAtlas(ISLE_TOWN_SIGNS_DEF); M.sign.map = signTex; M.sign.needsUpdate = true;
    const { B, inner, signs } = buildTownMeshes(world, opts, M, root, signTex);
    const paint = buildGround(world, M, B);
    // 묶음 → 그물(칸마다). trim 층은 거리로 숨김, ground 는 그림자 안 드리움
    const trims = [], LOW = !!opts.mobile, NOSH = { glass: 1, inwall: 1, infloor: 1 }, LOWNOSH = { awning: 1, metal: 1, paintwood: 1, shutter: 1 };   // 그림자: 벽·지붕만(약한 폰은 더 줄임)
    for (const [, b] of B.all()) {
      if (!b.g.v) continue;
      const mesh = new THREE.Mesh(b.g.geo(), M[b.mat]);
      mesh.receiveShadow = true;
      mesh.castShadow = b.layer === "core" && !NOSH[b.mat] && !(LOW && LOWNOSH[b.mat]);
      mesh.userData.cat = "town-" + b.layer;
      if (b.layer === "trim") { mesh.castShadow = !LOW && (b.mat === "paintwood" || b.mat === "concrete"); trims.push({ mesh, cx: B.X0 + (b.ci + 0.5) * B.CW, cz: B.Z0 + (b.cj + 0.5) * B.CH }); }
      root.add(mesh);
    }
    { const m = new THREE.Mesh(paint.geo(), M.paint); m.receiveShadow = true; root.add(m); }
    if (signs.v) { const m = new THREE.Mesh(signs.geo(), M.sign); m.receiveShadow = true; m.castShadow = false; root.add(m); }
    // 마을 밖 땅(먼 쪽은 안개) + 먼 건물 윤곽
    { const g = new GB(), c = hex("#b0aca4"); for (const r of [[-700, -140, -700, 119], [140, 700, -700, 119], [-140, 140, -700, -130]]) face(g, [[r[0], G - 0.06, r[3]], [r[1], G - 0.06, r[3]], [r[1], G - 0.06, r[2]], [r[0], G - 0.06, r[2]]], 6, c, { ax: [1, 0] });
      const m = new THREE.Mesh(g.geo(), M.yard); m.receiveShadow = false; root.add(m);
      const o = new THREE.Mesh(outskirts(world, G).geo(), M.concrete); o.castShadow = false; o.receiveShadow = false; root.add(o); }
    // 방 안 살림(가까운 집만 그림)
    const inMeshes = [];
    { const cell = new Map(); for (const q of inner) { const k = Math.floor(q.x / 40) + "," + Math.floor(q.z / 40); (cell.get(k) || cell.set(k, []).get(k)).push(q); }
      for (const [, list] of cell) {
        const fg = new GB(), pg = new GB(); for (const q of list) { for (const [src, dst] of [[q.fg, fg], [q.pg, pg]]) { const v0 = dst.v; dst.p.push(...src.p); dst.n.push(...src.n); dst.u.push(...src.u); dst.c.push(...src.c); for (const i of src.i) dst.i.push(i + v0); dst.v += src.v; } }
        const grp = new THREE.Group(); grp.visible = false; grp.userData.cat = "interior";
        if (fg.v) { const m = new THREE.Mesh(fg.geo(), M.planks); m.receiveShadow = true; grp.add(m); }
        if (pg.v) { const m = new THREE.Mesh(pg.geo(), M.paintwood); m.receiveShadow = true; grp.add(m); }
        root.add(grp); inMeshes.push({ grp, hs: list.map(q => [q.x, q.z]) });
      } }
    // 소품
    const PG = propGeos(), it = T.it, by = k => it.filter(o => o.k === k), SH = !LOW;
    const rotY = (o, x, y, z, r) => { o.position.set(x, y, z); o.rotation.set(0, r || 0, 0); };
    const VEH_COL = ["#e8e8e4", "#2f5a8a", "#b8322a", "#d8d0b8", "#3a6a4a", "#8a8c8e"];
    const CONT_COL = ["#e0603e", "#4a86c8", "#56aa76", "#f0b848", "#b0b6ba"];
    root.add(instancedList(PG.crate, M.planks, by("crate"), (o, p) => { rotY(o, p.x, p.y, p.z, p.rot); o.scale.setScalar(p.s); }, true));
    { const pl = by("pallet"), list = []; for (const p of pl) for (let k = 0; k < Math.max(1, Math.min(4, p.n)); k++) list.push({ ...p, y: G + k * 0.15 });
      root.add(instancedList(PG.pallet, M.planks, list, (o, p) => rotY(o, p.x, p.y, p.z, p.rot), SH));
      root.add(instancedList(PG.load, M.concrete, pl, (o, p, c) => { rotY(o, p.x, G + Math.max(1, Math.min(4, p.n)) * 0.15, p.z, p.rot); o.scale.set(1, (0.15 * p.n + 0.45 - Math.max(1, Math.min(4, p.n)) * 0.15) / 1, 1); return c.set(["#e8e2d0", "#c8b48a", "#9aa4a8"][p.n % 3]); }, SH)); }
    root.add(instancedList(PG.barrel, M.metal, by("barrel"), (o, p, c) => { rotY(o, p.x, G, p.z, p.x); return c.set(["#2f5a8a", "#b8462e", "#3a6a4a", "#d8b030"][(Math.abs(Math.round(p.x * 7 + p.z * 3))) % 4]); }, SH));
    root.add(instancedList(PG.jersey, M.concrete, by("jersey"), (o, p) => rotY(o, p.x, G, p.z, p.rot), true));
    root.add(instancedList(PG.truck, M.metal, by("truck"), (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(VEH_COL[p.col % 6]); }, true));
    root.add(instancedList(PG.van, M.metal, by("van"), (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(VEH_COL[(p.col + 2) % 6]); }, true));
    root.add(instancedList(PG.stall, M.paintwood, by("stall"), (o, p) => rotY(o, p.x, G, p.z, p.rot), SH));
    root.add(instancedList(PG.canopy, M.awning, by("stall"), (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(["#c8402e", "#2f6fa8", "#3c8a52", "#d89a2a", "#e8e2d6"][p.col % 5]); }, SH));
    root.add(instancedList(PG.pole, M.concrete, by("pole").map(p => ({ ...p, sd: ((T.poles || []).find(q => q.x === p.x && q.z === p.z) || {}).sd })), (o, p) => rotY(o, p.x, G, p.z, p.sd === "n" || p.sd === "s" ? Math.PI / 2 : 0), true));
    root.add(instancedList(PG.lamp, M.metal, by("lamp"), (o, p) => rotY(o, p.x, G, p.z, p.z > 110 ? Math.PI / 2 : p.x < 0 ? 0 : Math.PI), SH));
    { const cl = [], list = by("container"); for (const p of list) for (let k = 0; k < p.n; k++) cl.push({ ...p, y: G + k * 2.6, c2: (p.col + k * 2) % 5 });
      { const uv = PG.container.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i), u); } }   // 골이 세로로 서게
      root.add(instancedList(PG.container, M.shutter, cl, (o, p, c) => { rotY(o, p.x, p.y, p.z, p.rot); return c.set(CONT_COL[p.c2]); }, true)); }
    root.add(instancedList(PG.bin, M.metal, by("bin"), (o, p, c) => { rotY(o, p.x, G, p.z, 0); return c.set("#3a6a4a"); }, SH));
    root.add(instancedList(PG.acu, M.metal, by("acu"), (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set("#e8eae6"); }, SH));
    root.add(instancedList(PG.moto, M.metal, by("moto"), (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(["#c8322a", "#2f5a8a", "#e8e8e4", "#2a2a2a", "#d8a030"][p.col % 5]); }, SH));
    root.add(instancedList(PG.planter, M.concrete, by("planter"), (o, p) => rotY(o, p.x, G, p.z, p.rot), SH));
    root.add(instancedList(PG.shrub, M.leaf, by("planter"), (o, p) => rotY(o, p.x, G - 0.25, p.z, p.rot), SH));
    // 포구: 계류 기둥 · 폐타이어 · 배
    { const zq = T.quay[3], bl = [], tl = []; for (let x = -128; x <= 128; x += 16) { bl.push({ x, z: zq - 0.5 }); tl.push({ x: x + 8, z: zq + 0.08 }); }
      root.add(instancedList(PG.bollard, M.metal, bl, (o, p) => rotY(o, p.x, G, p.z, 0), SH));
      root.add(instancedList(PG.tire, M.metal, tl, (o, p) => { o.position.set(p.x, G - 0.55, p.z + 0.12); o.rotation.set(0, 0, 0); }, false));
      const R = ISLE_SIM.rng(55), boats = []; for (let k = 0; k < 7; k++) boats.push({ x: -120 + k * 38 + R() * 12, z: zq + 4 + R() * 6, rot: Math.PI / 2 + (R() - 0.5) * 0.4, c: k });
      root.add(instancedList(PG.boat, M.paintwood, boats, (o, p, c) => { o.position.set(p.x, 0.25, p.z); o.rotation.set(0, p.rot, 0); return c.set(["#e8e8e4", "#3a6aa0", "#c8402e", "#e8e8e4", "#3a8a6a", "#e8d8b0", "#e8e8e4"][p.c % 7]); }, SH)); }
    // 어시장 지붕(기둥 + 골함석)
    for (const p of by("fishshed")) {
      const g = new GB(), rg = new GB();
      for (const sx of [-1, -1 / 3, 1 / 3, 1]) for (const sz of [-1, 1]) cyl(g, p.x + sx * 9, G - 0.2, p.z + sz * 5, 0.2, 4.7, 8, CONC[2], TILE.concrete);
      box(rg, p.x, G + 4.55, p.z, 9.6, 0.15, 5.6, 0, TILE.corrugated, hex("#8a9aa0"), {});
      const m1 = new THREE.Mesh(g.geo(), M.concrete), m2 = new THREE.Mesh(rg.geo(), M.corrugated); m1.castShadow = m2.castShadow = true; m1.receiveShadow = m2.receiveShadow = true; root.add(m1, m2);
    }
    // 느티나무
    for (const p of by("bigtree")) { const t = bigTree(p.x, p.z, G); const a = new THREE.Mesh(t.trunk.geo(), M.concrete), b = new THREE.Mesh(t.leaf.geo(), M.leaf); a.castShadow = b.castShadow = true; a.receiveShadow = b.receiveShadow = true; root.add(a, b); }
    // 전깃줄(전봇대 사이) + 빨랫줄: 선 한 묶음
    { const pos = [], poles = T.poles || [], top = G + 8.4;
      const sag = (a, b2, y0, dy, n) => { for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, s0 = 4 * t0 * (1 - t0), s1 = 4 * t1 * (1 - t1); pos.push(a[0] + (b2[0] - a[0]) * t0, y0 - dy * s0, a[1] + (b2[1] - a[1]) * t0, a[0] + (b2[0] - a[0]) * t1, y0 - dy * s1, a[1] + (b2[1] - a[1]) * t1); } };
      for (let i = 0; i < poles.length; i++) { let best = -1, bd = 26; for (let j = 0; j < poles.length; j++) { if (j === i) continue; const d = Math.hypot(poles[j].x - poles[i].x, poles[j].z - poles[i].z); if (d < bd && (poles[j].x > poles[i].x + 0.5 || (Math.abs(poles[j].x - poles[i].x) <= 0.5 && poles[j].z > poles[i].z))) { bd = d; best = j; } } if (best < 0) continue; const a = poles[i], b2 = poles[best]; for (const off of [-0.9, 0.3, 0.9]) { const ns = a.sd === "n" || a.sd === "s", ox = ns ? 0 : off, oz = ns ? off : 0; sag([a.x + ox, a.z + oz], [b2.x + ox, b2.z + oz], top + 0.1, 0.6 + bd * 0.02, 8); } }
      for (const l of by("line")) sag([l.x0, l.z0], [l.x1, l.z1], G + 2.3, 0.3, 8);
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: "#1c1e20", transparent: true, opacity: 0.85 })); lines.userData.cat = "wires"; root.add(lines);
      // 빨래(빨랫줄에 몇 장)
      const cg = new GB(), R = ISLE_SIM.rng(31);
      for (const l of by("line")) { const n = 3 + Math.floor(R() * 4); for (let k = 0; k < n; k++) { const t = (k + 0.7) / (n + 1), x = l.x0 + (l.x1 - l.x0) * t, z = l.z0 + (l.z1 - l.z0) * t, y = G + 2.3 - 0.3 * 4 * t * (1 - t), a = Math.atan2(l.z1 - l.z0, l.x1 - l.x0); box(cg, x, y - 0.35, z, 0.3, 0.35, 0.01, -a, 1, hex(["#f2f2ee", "#8ab0d8", "#e8a0a0", "#f0d890", "#a8c8a0"][Math.floor(R() * 5)]), { unit: [1, 1] }); } }
      if (cg.v) { const m = new THREE.Mesh(cg.geo(), M.awning); m.castShadow = SH; root.add(m); } }
    // 바닥 접지 그림자(차·컨테이너·좌판 밑)
    { const blobs = []; for (const o of it) { if (o.k === "truck") blobs.push([o.x, o.z, 1.2, 2.6, o.rot]); else if (o.k === "van") blobs.push([o.x, o.z, 1.2, 2.7, o.rot]); else if (o.k === "container") blobs.push([o.x, o.z, 1.6, 3.4, o.rot]); else if (o.k === "stall") blobs.push([o.x, o.z, 1.7, 0.9, o.rot]); }
      const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ map: H.blobTex(), color: "#0c0d0e", transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const bm = instancedList(g, mat, blobs, (o, b) => { o.position.set(b[0], G + 0.02, b[1]); o.rotation.set(0, b[4], 0); o.scale.set(b[2] * 2, 1, b[3] * 2); }, false); bm.receiveShadow = false; root.add(bm); }
    const zone = H.makeZoneWall(world); root.add(zone.wall, zone.band);
    // 사진기 위치로 거리 고르기(0.25초마다): 방 안 살림 · 잔 장식
    const camXZ = { x: 0, z: 0, t: -1 }, DQ = { k: 1 };
    let warmed = false;
    function update(t, st) {
      if (opts.camera) { camXZ.x = opts.camera.position.x; camXZ.z = opts.camera.position.z; }
      if (t - camXZ.t > 0.25 || t < camXZ.t) {
        camXZ.t = t;
        const IN = (LOW ? 32 : 52) * Math.max(0.6, DQ.k), TR = MENU.on ? 1e9 : (LOW ? 70 : 140) * Math.max(0.6, DQ.k);
        for (const q of inMeshes) q.grp.visible = !MENU.on && q.hs.some(h => Math.hypot(h[0] - camXZ.x, h[1] - camXZ.z) < IN);
        for (const q of trims) { const dx = Math.max(0, Math.abs(camXZ.x - q.cx) - B.CW / 2), dz = Math.max(0, Math.abs(camXZ.z - q.cz) - B.CH / 2); q.mesh.visible = Math.hypot(dx, dz) < TR; }
      }
      if (!warmed) { warmed = true; if (root.parent) root.parent.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.color.set(V.light.sun); }); }
      sky.material.uniforms.uTime.value = t; water.material.uniforms.uTime.value = t;
      if (rain) { rain.material.uniforms.uTime.value = t; if (opts.camera) rain.material.uniforms.uCam.value.copy(opts.camera.position); }
      zone.update(t, st.zone);
    }
    root.updateMatrixWorld(true);
    root.traverse(o => { o.matrixAutoUpdate = false; });
    root.matrixWorldAutoUpdate = false;
    const MENU = { on: false };
    function setMenu(b) { MENU.on = !!b; camXZ.t = -1; water.material.uniforms.uCalm.value = b ? 1 : 0; }
    function setDist(k) { DQ.k = k; camXZ.t = -1; }
    const crowns = { CS: 16, near() { return []; } };
    // 마을 빛: 적 테두리 조금 밝게(그늘진 골목에서도 보이게), 반구광 조금 올림
    const look = { ...V.light, hemiI: V.light.hemiI * 1.12, rimK: V.light.rimK * 1.25, fillI: V.light.fillI * 1.1 };
    return { root, sunDir, fog, update, pickupMesh: H.pickupMesh, sky, water, terrain: null, setDist, setMenu, crowns, setClear() {}, variant: vid, look, rain, town: true };
  }
  var ISLE_TOWN_SIGNS_DEF = ["소금상회", "갯마을 슈퍼", "바다 철물", "포구 식당", "등대 다방", "갈매기 이발", "파도 세탁", "물결 문구", "해초 약방", "조개 국수", "모래 사진관", "어부 수선", "소라 분식", "썰물 철공", "돛단배 여관", "해풍 정미소", "닻 전파사", "그물 공방", "새벽 빵집", "밀물 꽃집"];
  return { build };
})();
