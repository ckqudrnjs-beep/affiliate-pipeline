/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 바닥부터 60일 — 동네 지도(위에서 내려다본 16px 타일 마을).
// 외부 그림 파일 없이 코드로만 그린다. 공개 API: window.Town.open(opts) / Town.close() / Town.set(opts) / Town.isOpen()
// opts: { housingId, timeOfDay(0 아침 ~ 1 밤), outfitTier(0~4), onEnter(placeId), onClose(), onStep(), places }
// places: ["bank","market",...] (켜진 곳 목록) 또는 [{id:"bank", enabled:false, label:"은행(휴무)"}, ...]
(function () {
  "use strict";
  if (window.Town) return;

  // ---------- 기본 ----------
  const T = 16, MW = 40, MH = 28, WPX = MW * T, HPX = MH * T;
  const INK = "#1a1424";
  const hexRgb = (h) => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbHex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, k) => { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A.map((v, i) => v + (B[i] - v) * k)); };
  const lit = (c, k = 0.3) => mix(c, "#fff4d8", k);
  const dk = (c, k = 0.35) => mix(c, "#24183a", k);
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function hash(x, y, k = 0) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 제한 팔레트(3~4단 명암)
  const K = {
    grass: ["#2f6a45", "#4b8f4c", "#6aac55", "#93c96a"],
    pave: ["#8a7f72", "#ab9f8d", "#c4b9a5", "#dcd3c0"],
    side: ["#6f707c", "#9496a2", "#b0b2bc", "#cfd0d8"],
    road: ["#2f2f3c", "#3b3b48", "#474755"],
    dirt: ["#8b6644", "#ad8758", "#c8a676"],
    water: ["#22488a", "#2f66b4", "#4b8ad6", "#a6d8f6"],
    wood: ["#4e3222", "#71492f", "#97653f", "#bf8b58"],
    brick: ["#6e3330", "#94473b", "#b55f48", "#cf7f60"],
    roofR: ["#6e2a30", "#9a3c3a", "#c25a48", "#e07e5e"],
    roofG: ["#244e44", "#33705a", "#4c9070", "#72b386"],
    roofB: ["#2a3d68", "#3a5590", "#5374b0", "#7c9ccc"],
    glass: ["#233c66", "#38609a", "#78aee0", "#d2ecfa"],
    white: ["#9a9cb0", "#c9cad8", "#e8e8f0", "#ffffff"],
    cream: ["#a8916f", "#cdb791", "#e6d6b2", "#f6ecd2"],
    metal: ["#454b5a", "#636a7a", "#868d9e", "#b0b6c4"],
    rust: ["#5e3220", "#8a4a2a", "#b46a3c", "#d48f58"],
    gold: ["#94661a", "#d6a632", "#f6d872", "#fff2b8"],
    red: ["#7e2030", "#c23440", "#e86058", "#ff9a86"],
    blue: ["#1e3466", "#2f5aa8", "#5486d6", "#9cc4f2"],
    green: ["#1f5a3a", "#2f8a52", "#4fb46c", "#8edc94"],
    yellow: ["#a2781a", "#e0b028", "#f8d850", "#fff0a0"],
    leaf: ["#183a2c", "#2a6040", "#3f8a4a", "#69b257", "#9bd477"],
    pine: ["#132c2a", "#1f4a3c", "#2c6a4c", "#46905a", "#70b26a"],
    pink: ["#5a2a44", "#b0577a", "#e08aa6", "#f7b8cc", "#ffe2ec"]
  };
  const SHADOW = "rgba(18,12,40,0.42)";

  const PLACE_KO = {
    home: "현재 집", bank: "은행", office: "회사", market: "시장", scrapyard: "고물상", community: "동사무소",
    hospital: "병원", library: "도서관", cafe: "카페", jobcenter: "인력소", park: "공원"
  };
  const HOUSE_KO = { street_box: "박스집", goshiwon: "고시원", oneroom: "원룸", officetel: "오피스텔", penthouse: "펜트하우스" };

  // 건물 자리(타일 좌표). 문은 건물 맨 아래 줄 안쪽 칸(밟을 수 있음).
  const BLD = [
    { id: "office", x: 1, y: 1, w: 8, h: 7, doors: [[4, 7], [5, 7]] },
    { id: "bank", x: 11, y: 3, w: 6, h: 5, doors: [[13, 7], [14, 7]] },
    { id: "hospital", x: 19, y: 2, w: 7, h: 6, doors: [[22, 7]] },
    { id: "library", x: 28, y: 3, w: 8, h: 5, doors: [[31, 7], [32, 7]] },
    { id: "home", x: 1, y: 16, w: 5, h: 5, doors: [[3, 20]] },
    { id: "market", x: 8, y: 16, w: 8, h: 5, doors: [[11, 20], [12, 20]] },
    { id: "community", x: 18, y: 16, w: 6, h: 5, doors: [[20, 20]] },
    { id: "cafe", x: 26, y: 16, w: 5, h: 5, doors: [[28, 20]] },
    { id: "jobcenter", x: 33, y: 16, w: 6, h: 5, doors: [[35, 20]] },
    { id: "scrapyard", x: 1, y: 22, w: 9, h: 6, doors: [[5, 22]] }
  ];
  const PARK_GATE = [[24, 22], [25, 22]];
  const POND = { x: 29, y: 24, w: 6, h: 3 };

  // ---------- 상태 ----------
  let S = null; // 열려 있는 동안의 모든 상태
  let G, BLK, PL, DOOR, TREES, LAMPS, WATER, WINDOWS, SIGNS = [], CANDIDATES, CAT_CANDS;
  let staticCv = null, glowCv = null, canopy = {};

  // ---------- 지도 만들기 ----------
  const idx = (x, y) => y * MW + x;
  const inMap = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
  function buildMap() {
    G = []; BLK = new Uint8Array(MW * MH); PL = new Array(MW * MH).fill(null); DOOR = new Array(MW * MH).fill(null);
    TREES = []; LAMPS = []; WATER = []; WINDOWS = [];
    for (let y = 0; y < MH; y++) {
      const row = [];
      for (let x = 0; x < MW; x++) {
        let g = "g";
        if (y >= 8 && y <= 11) g = "p"; else if (y === 12 || y === 15) g = "s"; else if (y === 13 || y === 14) g = "r"; else if (y >= 16 && y <= 21) g = "p";
        row.push(g);
      }
      G.push(row);
    }
    const block = (x, y, g) => { if (!inMap(x, y)) return; BLK[idx(x, y)] = 1; if (g) G[y][x] = g; };
    for (const b of BLD) {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { BLK[idx(x, y)] = 1; PL[idx(x, y)] = b.id; if (b.id === "scrapyard") G[y][x] = "d"; }
      for (const [x, y] of b.doors) { BLK[idx(x, y)] = 0; DOOR[idx(x, y)] = b.id; }
    }
    // 공원: 위·왼쪽 산울타리, 문 두 칸, 안쪽 흙길과 연못
    for (let x = 18; x < MW; x++) block(x, 22, "h");
    for (let y = 23; y < MH; y++) block(18, y, "h");
    for (let y = 23; y < MH; y++) for (let x = 19; x < MW; x++) PL[idx(x, y)] = "park";
    for (const [x, y] of PARK_GATE) { BLK[idx(x, y)] = 0; DOOR[idx(x, y)] = "park"; G[y][x] = "d"; PL[idx(x, y)] = "park"; }
    for (let x = 20; x <= 38; x++) G[23][x] = "d";
    for (let y = 23; y < MH; y++) { G[y][24] = "d"; G[y][25] = "d"; }
    for (let x = 25; x <= 38; x++) G[27][x] = "d";
    for (let y = 23; y <= 27; y++) G[y][38] = "d";
    for (let y = POND.y; y < POND.y + POND.h; y++) for (let x = POND.x; x < POND.x + POND.w; x++) { block(x, y, "w"); WATER.push([x, y]); }
    // 가운데 작은 쉼터(흙길)
    for (let y = 22; y < MH; y++) { G[y][12] = "d"; G[y][13] = "d"; }
    for (let x = 10; x <= 16; x++) G[27][x] = "d";
    // 북쪽 마당 울타리(뒤쪽 마당은 구경만)
    for (const x of [0, 9, 10, 17, 18, 26, 27, 36, 37, 38, 39]) block(x, 7, "f");
    // 나무
    const tr = [[0, 2, 0], [0, 5, 1], [9, 2, 1], [10, 5, 0], [12, 1, 0], [15, 1, 1], [17, 2, 0], [18, 5, 2], [26, 1, 1], [27, 5, 0], [29, 1, 0], [33, 1, 1],
      [36, 1, 0], [38, 3, 1], [37, 6, 0], [11, 24, 0], [16, 26, 1], [10, 26, 2], [17, 23, 0], [0, 24, 1], [0, 27, 0],
      [20, 25, 2], [21, 27, 0], [27, 24, 0], [36, 25, 1], [39, 24, 0], [22, 23, 1]];
    for (const [x, y, v] of tr) { block(x, y); TREES.push({ x, y, v, ph: hash(x, y, 3) * 6.28 }); }
    // 가로등
    for (const [x, y] of [[2, 12], [12, 12], [20, 12], [30, 12], [37, 12], [3, 15], [12, 15], [21, 15], [29, 15], [36, 15], [11, 22], [16, 22], [28, 25], [36, 23], [14, 24]]) { block(x, y); LAMPS.push({ x, y }); }
    // 소품(막힘)
    for (const [x, y] of [[10, 9], [18, 9], [27, 9], [37, 9]]) block(x, y, "P"); // 화분
    for (const [x, y] of [[26, 26], [35, 27], [15, 24], [21, 24]]) block(x, y, "B"); // 벤치
    for (const [x, y] of [[22, 26], [23, 26], [10, 23]]) block(x, y, "F"); // 꽃밭
    block(16, 12, "S"); // 버스 정류장 표지
    block(39, 21, "V"); // 자판기
    // NPC 목적지 후보
    CANDIDATES = []; CAT_CANDS = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (BLK[idx(x, y)] || DOOR[idx(x, y)]) continue;
      const g = G[y][x];
      if (g === "p" || g === "s" || (g === "d" && y > 21) || (PL[idx(x, y)] === "park" && g === "g")) CANDIDATES.push([x, y]);
      if (y >= 21 && g !== "r") CAT_CANDS.push([x, y]);
    }
  }
  const walkable = (x, y) => inMap(x, y) && !BLK[idx(x, y)];

  // ---------- 그리기 도구 ----------
  let c = null;
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  function dith(x, y, w, h, col, ph = 0) { c.fillStyle = col; for (let j = 0; j < h; j++) for (let i = (j + ph) & 1; i < w; i += 2) c.fillRect(x + i, y + j, 1, 1); }
  function box(x, y, w, h, col) { R(x, y, w, 1, col); R(x, y + h - 1, w, 1, col); R(x, y, 1, h, col); R(x + w - 1, y, 1, h, col); }
  function ell(cx, cy, rx, ry, col, dither) {
    for (let j = -ry; j <= ry; j++) {
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / ((ry + 0.5) * (ry + 0.5)))));
      if (dither && Math.abs(j) === ry) dith(cx - hw, cy + j, hw * 2, 1, col, j & 1); else R(cx - hw, cy + j, hw * 2, 1, col);
    }
  }
  function mk(w, h) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; }
  function withCtx(ctx, fn) { const old = c; c = ctx; try { fn(); } finally { c = old; } }

  // 글자 스프라이트(도트 글꼴을 1비트로 다듬어 흐림 없음)
  const TXT = new Map();
  function textSpr(str, fg, sh, size = 12, bold = true) {
    const key = [str, fg, sh, size, bold, S && S.fontOk].join("|");
    if (TXT.has(key)) return TXT.get(key);
    const font = (bold ? "bold " : "") + size + "px Galmuri11, monospace";
    const m = mk(4, 4).getContext("2d"); m.font = font;
    const w = Math.ceil(m.measureText(str).width) + 4, h = size + 6;
    const cv = mk(w, h), g = cv.getContext("2d");
    g.font = font; g.textBaseline = "top"; g.fillStyle = "#fff"; g.fillText(str, 2, 2);
    const d = g.getImageData(0, 0, w, h).data;
    let x0 = w, x1 = -1, y0 = h, y1 = -1; const on = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) { on[y * w + x] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) { const e = { cv: mk(1, 1), w: 1, h: 1 }; TXT.set(key, e); return e; }
    const ow = x1 - x0 + 2, oh = y1 - y0 + 2, out = mk(ow, oh), o = out.getContext("2d");
    for (let pass = 0; pass < 2; pass++) {
      if (pass === 0 && !sh) continue;
      o.fillStyle = pass ? fg : sh;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (on[y * w + x]) o.fillRect(x - x0 + (pass ? 0 : 1), y - y0 + (pass ? 0 : 1), 1, 1);
    }
    const e = { cv: out, w: ow, h: oh }; TXT.set(key, e); return e;
  }
  // 간판: 가운데 cx, 위 y. 판 색 bg[어두움,바탕,밝음], 글자 fg
  function sign(cx, y, text, bg, fg, o = {}) {
    const t = textSpr(text, fg, o.sh === undefined ? dk(bg[1], 0.55) : o.sh, o.size || 12);
    const icon = o.icon ? 10 : 0;
    const w = t.w + 8 + icon, h = Math.max(15, t.h + 6), x = Math.round(cx - w / 2);
    R(x - 1, y - 1, w + 2, h + 2, INK);
    R(x, y, w, h, bg[1]); R(x, y, w, 1, bg[2]); R(x, y + h - 1, w, 1, bg[0]); R(x + w - 1, y + 1, 1, h - 1, bg[0]);
    if (o.bolts) { P(x + 1, y + 2, bg[2]); P(x + w - 2, y + 2, bg[0]); }
    if (o.icon) o.icon(x + 4, y + Math.round(h / 2) - 4);
    c.drawImage(t.cv, x + 4 + icon, y + Math.round((h - t.h) / 2));
    if (staticCv && c.canvas === staticCv) SIGNS.push([x - 1, y - 1, w + 2, h + 2]);
    return { x, y, w, h };
  }

  // ---------- 땅 ----------
  function drawGround() {
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const X = x * T, Y = y * T, g = G[y][x];
      const base = g === "h" || g === "f" || g === "P" || g === "B" || g === "F" ? (y >= 8 && y <= 21 ? "p" : "g") : g === "S" ? "s" : g === "V" ? "p" : g === "w" ? "w" : g;
      if (base === "g") tileGrass(X, Y, x, y);
      else if (base === "p") tilePave(X, Y, x, y);
      else if (base === "s") tileSide(X, Y, x, y);
      else if (base === "r") tileRoad(X, Y, x, y);
      else if (base === "d") tileDirt(X, Y, x, y);
      else if (base === "w") tileWater(X, Y, x, y);
    }
    // 길 가장자리: 풀이 살짝 넘어옴
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const g = G[y][x]; if (!(g === "p" || g === "d" || g === "s")) continue;
      const X = x * T, Y = y * T;
      const isG = (xx, yy) => inMap(xx, yy) && G[yy][xx] === "g";
      if (isG(x, y - 1)) for (let i = 0; i < 16; i++) { const k = hash(X + i, Y, 9); R(X + i, Y, 1, 1 + (k > 0.6 ? 1 : 0) + (k > 0.92 ? 1 : 0), k > 0.5 ? K.grass[1] : K.grass[2]); }
      if (isG(x, y + 1)) { R(X, Y + 15, 16, 1, dk(g === "d" ? K.dirt[0] : K.pave[0], 0.2)); }
      if (isG(x - 1, y)) for (let j = 0; j < 16; j++) { const k = hash(X, Y + j, 11); R(X, Y + j, 1 + (k > 0.55 ? 1 : 0), 1, K.grass[1]); }
      if (isG(x + 1, y)) for (let j = 0; j < 16; j++) { const k = hash(X + 15, Y + j, 12); if (k > 0.45) P(X + 15, Y + j, K.grass[1]); }
    }
  }
  function tileGrass(X, Y, x, y) {
    const park = PL[idx(x, y)] === "park";
    const g = K.grass, big = hash(x >> 1, y >> 1, 5);
    R(X, Y, 16, 16, g[1]);
    if (big > 0.62) dith(X, Y, 16, 16, g[2], 0);
    for (let i = 0; i < 10; i++) { const a = hash(x, y, i * 3 + 1), b = hash(x, y, i * 3 + 2); P(X + ((a * 16) | 0), Y + ((b * 16) | 0), i & 1 ? g[0] : g[2]); }
    for (let i = 0; i < 3; i++) { // 풀포기
      const a = hash(x, y, 40 + i), b = hash(x, y, 50 + i); const tx = X + 1 + ((a * 13) | 0), ty = Y + 2 + ((b * 12) | 0);
      P(tx, ty, g[3]); P(tx + 2, ty, g[3]); P(tx + 1, ty + 1, g[2]); P(tx, ty + 1, g[0]); P(tx + 2, ty + 1, g[0]);
    }
    const f = hash(x, y, 77);
    if (f < (park ? 0.35 : 0.07)) { // 들꽃
      const col = [K.white[3], K.yellow[2], K.pink[3], "#c9b8ff"][(hash(x, y, 78) * 4) | 0];
      const fx = X + 3 + ((hash(x, y, 79) * 9) | 0), fy = Y + 3 + ((hash(x, y, 80) * 9) | 0);
      P(fx, fy - 1, col); P(fx - 1, fy, col); P(fx + 1, fy, col); P(fx, fy + 1, col); P(fx, fy, K.yellow[1]); P(fx, fy + 2, g[0]);
    }
  }
  function tilePave(X, Y, x, y) {
    const k = K.pave;
    c.save(); c.beginPath(); c.rect(X, Y, 16, 16); c.clip();
    for (let r = 0; r < 2; r++) {
      const yy = Y + r * 8, row = (Y >> 3) + r, off = row & 1 ? 4 : 0;
      for (let xx = X - ((X + off) % 8); xx < X + 16; xx += 8) {
        const sx = xx, si = Math.floor((sx + off) / 8), hv = hash(si, row, 21);
        const col = hv < 0.45 ? k[1] : hv < 0.85 ? k[2] : mix(k[1], k[2], 0.5);
        R(sx, yy, 8, 8, col); R(sx, yy, 8, 1, k[3]); R(sx, yy, 1, 8, lit(col, 0.12)); R(sx, yy + 7, 8, 1, k[0]); R(sx + 7, yy, 1, 8, k[0]);
        if (hv > 0.93) { P(sx + 3, yy + 3, k[0]); P(sx + 4, yy + 4, k[0]); }
      }
    }
    c.restore();
  }
  function tileSide(X, Y, x, y) {
    const k = K.side;
    R(X, Y, 16, 16, k[2]);
    for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) {
      const sx = X + q * 8, sy = Y + r * 8, hv = hash(x * 2 + q, y * 2 + r, 31);
      const col = hv < 0.5 ? k[2] : k[1];
      R(sx, sy, 8, 8, col); R(sx, sy, 7, 1, k[3]); R(sx + 7, sy, 1, 8, k[0]); R(sx, sy + 7, 8, 1, k[0]);
    }
    if (y === 12) { R(X, Y + 13, 16, 1, k[3]); R(X, Y + 14, 16, 2, k[0]); }
    if (y === 15) { R(X, Y, 16, 1, k[0]); R(X, Y + 1, 16, 1, k[3]); }
  }
  function tileRoad(X, Y, x, y) {
    const k = K.road;
    R(X, Y, 16, 16, k[1]);
    for (let i = 0; i < 14; i++) P(X + ((hash(x, y, i) * 16) | 0), Y + ((hash(x, y, i + 20) * 16) | 0), i & 1 ? k[0] : k[2]);
    if (y === 13) R(X, Y + 1, 16, 1, "#8c8c98");
    if (y === 14) R(X, Y + 14, 16, 1, "#8c8c98");
    const cross = x === 6 || x === 7 || x === 24 || x === 25;
    if (cross) { for (let i = 1; i < 16; i += 5) R(X + i, Y + (y === 13 ? 3 : 0), 3, 13, "#dcdce4"); }
    else { if (y === 13) R(X, Y + 14, 16, 1, K.yellow[1]); if (y === 14) R(X, Y + 1, 16, 1, K.yellow[1]); }
  }
  function tileDirt(X, Y, x, y) {
    const k = K.dirt;
    R(X, Y, 16, 16, k[1]);
    for (let i = 0; i < 12; i++) P(X + ((hash(x, y, i + 3) * 16) | 0), Y + ((hash(x, y, i + 33) * 16) | 0), i % 3 ? k[0] : k[2]);
    for (let i = 0; i < 2; i++) { const px = X + 2 + ((hash(x, y, 90 + i) * 12) | 0), py = Y + 2 + ((hash(x, y, 95 + i) * 12) | 0); P(px, py, K.pave[3]); P(px + 1, py, K.pave[2]); P(px, py + 1, k[0]); P(px + 1, py + 1, k[0]); }
  }
  function tileWater(X, Y, x, y) {
    const k = K.water, isW = (xx, yy) => inMap(xx, yy) && G[yy][xx] === "w";
    R(X, Y, 16, 16, k[1]);
    for (let i = 0; i < 3; i++) { const a = hash(x, y, 60 + i), b = hash(x, y, 70 + i); R(X + ((a * 11) | 0), Y + 3 + ((b * 10) | 0), 4, 1, k[2]); }
    if (!isW(x, y - 1)) { R(X, Y, 16, 3, K.pave[2]); R(X, Y, 16, 1, K.pave[3]); R(X, Y + 3, 16, 3, k[0]); }
    if (!isW(x, y + 1)) { R(X, Y + 14, 16, 2, K.pave[2]); R(X, Y + 15, 16, 1, K.pave[0]); R(X, Y + 13, 16, 1, k[2]); }
    if (!isW(x - 1, y)) { R(X, Y, 3, 16, K.pave[2]); R(X, Y, 1, 16, K.pave[3]); R(X + 3, Y + 3, 2, 13, k[0]); }
    if (!isW(x + 1, y)) { R(X + 13, Y, 3, 16, K.pave[1]); R(X + 15, Y, 1, 16, K.pave[0]); }
  }

  // ---------- 소품 ----------
  function drawHedge(X, Y, x, y) {
    const g = K.grass, isH = (xx, yy) => inMap(xx, yy) && G[yy][xx] === "h";
    const l = isH(x - 1, y), r = isH(x + 1, y);
    if (!l && !r) { // 세로 줄은 둥근 덤불을 이어 놓은 모양
      ell(X + 9, Y + 13, 7, 2, SHADOW, true);
      ell(X + 8, Y + 6, 8, 8, INK);
      ell(X + 8, Y + 6, 7, 7, K.leaf[2]);
      ell(X + 6, Y + 3, 4, 3, K.leaf[3]); P(X + 5, Y + 1, K.leaf[4]); P(X + 7, Y + 2, K.leaf[4]);
      R(X + 3, Y + 10, 10, 2, K.leaf[1]);
      for (let i = 0; i < 5; i++) P(X + 3 + ((hash(x, y, i + 140) * 10) | 0), Y + 2 + ((hash(x, y, i + 150) * 9) | 0), i & 1 ? K.leaf[4] : K.leaf[1]);
      if (hash(x, y, 160) > 0.5) { P(X + 10, Y + 4, K.pink[3]); P(X + 4, Y + 8, K.white[3]); }
      return;
    }
    dith(X, Y + 13, 16, 3, SHADOW, 0);
    R(X + (l ? 0 : 1), Y - 3, 16 - (l ? 0 : 1) - (r ? 0 : 1), 16, INK);
    R(X + (l ? 0 : 2), Y - 2, 16 - (l ? 0 : 2) - (r ? 0 : 2), 14, K.leaf[2]);
    R(X + (l ? 0 : 2), Y - 2, 16 - (l ? 0 : 2) - (r ? 0 : 2), 4, K.leaf[3]);
    R(X + (l ? 0 : 2), Y + 8, 16 - (l ? 0 : 2) - (r ? 0 : 2), 4, K.leaf[1]);
    for (let i = 0; i < 9; i++) { const a = hash(x, y, i + 100), b = hash(x, y, i + 120); P(X + 2 + ((a * 12) | 0), Y - 1 + ((b * 10) | 0), i & 1 ? K.leaf[4] : K.leaf[1]); }
    if (isH(x, y + 1)) R(X + (l ? 0 : 2), Y + 11, 16 - (l ? 0 : 2) - (r ? 0 : 2), 5, K.leaf[2]);
    if (isH(x, y - 1)) R(X + (l ? 0 : 2), Y - 3, 16 - (l ? 0 : 2) - (r ? 0 : 2), 2, K.leaf[2]);
  }
  function drawFence(X, Y) {
    dith(X, Y + 12, 16, 2, SHADOW);
    const w = K.white;
    R(X, Y + 4, 16, 3, INK); R(X, Y + 5, 16, 1, w[2]);
    R(X, Y + 9, 16, 3, INK); R(X, Y + 10, 16, 1, w[1]);
    for (const px of [1, 6, 11]) {
      R(px + X - 1, Y + 1, 5, 12, INK); R(px + X, Y + 2, 3, 10, w[2]); R(px + X + 2, Y + 3, 1, 9, w[0]); P(px + X + 1, Y + 1, w[3]); R(px + X, Y + 2, 1, 1, w[3]);
    }
  }
  function drawPlanter(X, Y) {
    dith(X + 2, Y + 14, 13, 2, SHADOW);
    R(X + 1, Y + 6, 14, 9, INK); R(X + 2, Y + 7, 12, 7, K.wood[2]); R(X + 2, Y + 7, 12, 1, K.wood[3]); R(X + 2, Y + 12, 12, 2, K.wood[1]);
    for (let i = 0; i < 5; i++) { const fx = X + 3 + i * 2 + (i & 1), fy = Y + 3 + (i & 1) * 2; R(fx - 1, fy, 3, 4, K.leaf[2]); P(fx, fy, [K.red[2], K.yellow[2], K.pink[3], K.red[2], K.white[3]][i]); P(fx, fy - 1, K.leaf[3]); }
  }
  function drawBench(X, Y) {
    dith(X + 1, Y + 12, 15, 2, SHADOW);
    R(X + 1, Y + 4, 14, 9, INK);
    for (let i = 0; i < 3; i++) { R(X + 2, Y + 5 + i * 3, 12, 2, i === 0 ? K.wood[3] : K.wood[2]); }
    R(X + 2, Y + 12, 2, 2, K.metal[0]); R(X + 12, Y + 12, 2, 2, K.metal[0]);
  }
  function drawFlowerbed(X, Y, x, y) {
    R(X, Y + 2, 16, 13, INK); R(X + 1, Y + 3, 14, 11, K.dirt[0]); R(X + 1, Y + 3, 14, 1, K.dirt[1]);
    for (let i = 0; i < 6; i++) {
      const fx = X + 3 + (i % 3) * 4 + (((i / 3) | 0) * 2), fy = Y + 5 + ((i / 3) | 0) * 5;
      R(fx - 1, fy + 1, 3, 2, K.leaf[2]);
      const col = [K.red[2], K.yellow[2], K.pink[3], "#b89cff"][(hash(x, y, i) * 4) | 0];
      P(fx, fy - 1, col); P(fx - 1, fy, col); P(fx + 1, fy, col); P(fx, fy, K.yellow[3]);
    }
  }
  function drawBusStop(X, Y) {
    dith(X + 6, Y + 13, 5, 2, SHADOW);
    R(X + 7, Y - 6, 3, 20, INK); R(X + 8, Y - 5, 1, 18, K.metal[2]);
    R(X + 3, Y - 14, 11, 10, INK); R(X + 4, Y - 13, 9, 8, K.blue[1]); R(X + 4, Y - 13, 9, 1, K.blue[3]);
    R(X + 5, Y - 11, 7, 4, K.white[3]); P(X + 6, Y - 7, INK); P(X + 10, Y - 7, INK); R(X + 6, Y - 10, 2, 1, K.blue[2]); R(X + 9, Y - 10, 2, 1, K.blue[2]);
  }
  function drawVending(X, Y) {
    dith(X + 14, Y - 6, 2, 20, SHADOW);
    R(X + 1, Y - 10, 14, 25, INK); R(X + 2, Y - 9, 12, 23, K.red[1]); R(X + 2, Y - 9, 12, 2, K.red[3]); R(X + 12, Y - 7, 2, 21, K.red[0]);
    R(X + 3, Y - 6, 8, 10, K.glass[3]); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) R(X + 4 + i * 2 + i, Y - 5 + j * 5, 2, 3, [K.yellow[2], K.blue[2], K.green[2]][i]);
    R(X + 3, Y + 7, 8, 3, INK); P(X + 12, Y - 2, K.yellow[2]);
    WINDOWS.push({ x: X + 3, y: Y - 6, w: 8, h: 10, lit: true, col: "#e8f6ff" });
  }

  // ---------- 건물 도구 ----------
  function dropShadow(x, y, w, h) { R(x + w + 1, y + 6, 4, h - 6, "rgba(18,12,40,0.26)"); R(x + w + 1, y + 6, 2, h - 6, "rgba(18,12,40,0.14)"); }
  function roofFlat(x, y, w, h, k) {
    R(x - 1, y - 1, w + 2, h + 1, INK);
    R(x, y, w, h, k[2]); R(x, y, w, 1, k[3]);
    R(x + 3, y + 3, w - 6, h - 5, k[1]);
    R(x + 3, y + 3, w - 6, 2, k[0]); R(x + 3, y + 3, 2, h - 5, k[0]);
    R(x, y + h - 2, w, 2, k[1]); R(x, y + h - 1, w, 1, k[0]);
    for (let i = 0; i < (w * h) / 60; i++) P(x + 6 + hash(x, i, 1) * (w - 10), y + 6 + hash(y, i, 2) * (h - 11), k[0]);
  }
  function roofGable(x, y, w, h, k) {
    const r = Math.round(h * 0.35);
    R(x - 2, y - 1, w + 4, h + 2, INK);
    R(x - 1, y, w + 2, r, k[1]);
    for (let yy = y + 2; yy < y + r; yy += 3) R(x - 1, yy, w + 2, 1, k[0]);
    R(x - 1, y + r, w + 2, h - r, k[2]);
    R(x - 1, y + r, w + 2, 2, k[3]); R(x - 1, y + r + 2, w + 2, 1, k[1]);
    for (let yy = y + r + 6, n = 0; yy < y + h - 1; yy += 4, n++) {
      R(x - 1, yy, w + 2, 1, k[1]);
      for (let xx = x + (n & 1 ? 2 : 5); xx < x + w; xx += 6) R(xx, yy - 3, 1, 3, k[1]);
    }
    R(x - 1, y + h - 1, w + 2, 1, k[0]);
  }
  function roofCorr(x, y, w, h, k) { // 골함석 지붕
    R(x - 1, y - 1, w + 2, h + 1, INK);
    R(x, y, w, h, k[1]);
    for (let xx = x; xx < x + w; xx += 4) { R(xx, y, 1, h, k[2]); R(xx + 2, y, 1, h, k[0]); }
    R(x, y, w, 1, k[3]); R(x, y + h - 2, w, 2, k[0]);
  }
  function wall(x, y, w, h, k, kind) {
    R(x - 1, y, w + 2, h + 1, INK);
    R(x, y, w, h, k[1]);
    if (kind === "brick") {
      for (let yy = y + 3, n = 0; yy < y + h - 3; yy += 4, n++) { R(x, yy, w, 1, k[0]); for (let xx = x + (n & 1 ? 4 : 0); xx < x + w; xx += 8) R(xx, yy - 3, 1, 3, k[0]); }
      for (let i = 0; i < w * h / 40; i++) P(x + hash(x, i, 7) * w, y + hash(y, i, 8) * h, k[2]);
    } else if (kind === "stone") {
      for (let yy = y + 5, n = 0; yy < y + h - 3; yy += 6, n++) { R(x, yy, w, 1, k[0]); for (let xx = x + (n & 1 ? 6 : 0); xx < x + w; xx += 12) R(xx, yy - 5, 1, 5, k[0]); R(x, yy + 1, w, 1, k[2]); }
    } else if (kind === "siding") {
      for (let yy = y + 3; yy < y + h - 3; yy += 3) R(x, yy, w, 1, k[0]);
    } else if (kind === "plank") {
      for (let xx = x + 3; xx < x + w; xx += 5) R(xx, y, 1, h, k[0]);
      for (let i = 0; i < w * h / 50; i++) P(x + hash(x, i, 7) * w, y + hash(y, i, 8) * h, k[2]);
    } else { // concrete
      for (let i = 0; i < w * h / 30; i++) P(x + hash(x, i, 7) * w, y + hash(y, i, 8) * h, i & 1 ? k[0] : k[2]);
    }
    R(x, y, w, 2, dk(k[1], 0.45)); // 처마 그늘
    R(x, y + h - 3, w, 3, k[0]); R(x, y + h - 3, w, 1, k[2]); // 바닥 기단
  }
  function win(x, y, w, h, o = {}) {
    const f = o.frame || K.white[2], gl = o.glass || K.glass;
    R(x - 1, y - 1, w + 2, h + 2, INK);
    R(x, y, w, h, f);
    R(x + 1, y + 1, w - 2, h - 2, gl[1]);
    R(x + 1, y + 1, w - 2, 1, gl[0]);
    P(x + 2, y + 2, gl[3]); P(x + 3, y + 2, gl[2]); P(x + 2, y + 3, gl[2]);
    if (h > 7) { P(x + w - 3, y + h - 3, gl[2]); }
    if (o.cross && w >= 8) { R(x + (w >> 1), y + 1, 1, h - 2, f); }
    if (o.crossH && h >= 8) { R(x + 1, y + (h >> 1), w - 2, 1, f); }
    if (o.sill !== false) { R(x - 1, y + h, w + 2, 2, INK); R(x - 1, y + h, w + 2, 1, lit(f, 0.2)); }
    if (o.curtain) { R(x + 1, y + 1, 2, h - 2, o.curtain); R(x + w - 3, y + 1, 2, h - 2, o.curtain); }
    WINDOWS.push({ x: x + 1, y: y + 1, w: w - 2, h: h - 2, lit: o.lit !== undefined ? o.lit : hash(x, y, 404) > 0.28, col: o.nightCol });
  }
  function archWin(x, y, w, h, o = {}) {
    win(x, y + 3, w, h - 3, o);
    R(x - 1 + 1, y - 1, w - 2 + 2 - 2, 1, INK); R(x, y, w, 3, o.frame || K.white[2]); R(x + 1, y + 1, w - 2, 2, (o.glass || K.glass)[0]);
    P(x - 1, y + 1, INK); P(x + w, y + 1, INK); P(x, y, INK); P(x + w - 1, y, INK);
  }
  function door(x, y, w, h, kind, closed) {
    R(x - 1, y - 1, w + 2, h + 1, INK);
    if (kind === "glass") {
      R(x, y, w, h, K.metal[2]); R(x + 1, y + 1, w - 2, h - 1, K.glass[1]); R(x + 1, y + 1, w - 2, 2, K.glass[0]);
      if (w > 12) R(x + (w >> 1), y, 1, h, K.metal[2]);
      P(x + 2, y + 4, K.glass[3]); P(x + 3, y + 3, K.glass[3]); P(x + 2, y + 5, K.glass[2]);
      WINDOWS.push({ x: x + 1, y: y + 1, w: w - 2, h: h - 1, lit: true });
    } else if (kind === "metal") {
      R(x, y, w, h, K.metal[1]); for (let yy = y + 2; yy < y + h; yy += 3) R(x, yy, w, 1, K.metal[0]); R(x, y, w, 1, K.metal[3]);
    } else {
      R(x, y, w, h, K.wood[1]); R(x + 1, y + 1, w - 2, h - 1, K.wood[2]); R(x + 1, y + 1, w - 2, 1, K.wood[3]);
      if (w > 12) R(x + (w >> 1), y + 1, 1, h - 1, K.wood[0]);
      R(x + 2, y + 3, w > 12 ? (w >> 1) - 4 : w - 4, 4, K.glass[2]);
      if (w > 12) R(x + (w >> 1) + 2, y + 3, (w >> 1) - 4, 4, K.glass[2]);
      P(x + w - 3, y + (h >> 1) + 1, K.gold[2]); if (w > 12) P(x + (w >> 1) - 2, y + (h >> 1) + 1, K.gold[2]);
    }
    // 문턱 매트
    R(x - 1, y + h, w + 2, 2, dk(K.pave[0], 0.2));
    if (closed) {
      dith(x, y, w, h, "rgba(20,16,36,0.55)");
      const bx = x + (w >> 1) - 7, by = y + 3;
      R(bx - 1, by - 1, 16, 9, INK); R(bx, by, 14, 7, K.cream[2]);
      R(bx + 2, by + 2, 10, 1, K.red[1]); R(bx + 2, by + 4, 10, 1, K.red[1]);
    }
  }
  function awning(x, y, w, h, a, b) {
    R(x - 1, y - 1, w + 2, h + 3, INK);
    for (let xx = 0; xx < w; xx += 4) R(x + xx, y, Math.min(4, w - xx), h, (xx / 4) & 1 ? b : a);
    R(x, y, w, 1, "rgba(255,255,255,0.35)");
    for (let xx = 0; xx < w; xx += 4) { R(x + xx, y + h, 2, 2, (xx / 4) & 1 ? b : a); R(x + xx + 2, y + h, 2, 1, (xx / 4) & 1 ? b : a); }
    dith(x, y + h + 2, w, 3, "rgba(18,12,40,0.35)");
  }
  function isClosed(id) { return S && S.disabled.has(id); }

  // ---------- 건물들 ----------
  function drawBuildings() {
    const B = {}; for (const b of BLD) B[b.id] = b;
    const px = (b) => [b.x * T, b.y * T, b.w * T, b.h * T];

    // 회사(유리 빌딩)
    { const [x, y, w, h] = px(B.office); dropShadow(x, y, w, h);
      roofFlat(x, y, w, 30, K.metal);
      for (const [ax, ay] of [[x + 10, y + 8], [x + 30, y + 8], [x + 100, y + 9]]) { R(ax - 1, ay - 1, 14, 12, INK); R(ax, ay, 12, 10, K.white[1]); R(ax, ay, 12, 1, K.white[3]); ell(ax + 6, ay + 5, 3, 3, K.metal[1]); P(ax + 6, ay + 5, K.metal[3]); }
      R(x + 56, y + 8, 30, 14, INK); R(x + 57, y + 9, 28, 12, K.metal[1]); R(x + 58, y + 10, 26, 2, K.metal[3]); // 옥상 계단실
      wall(x, y + 30, w, h - 30, K.metal, "concrete");
      R(x + 4, y + 33, w - 8, 52, K.glass[0]);
      for (let r = 0; r < 4; r++) for (let q = 0; q < 8; q++) {
        const wx = x + 6 + q * 15, wy = y + 35 + r * 12;
        R(wx, wy, 13, 10, K.glass[1]); R(wx, wy, 13, 1, K.glass[2]); P(wx + 1, wy + 1, K.glass[3]); P(wx + 2, wy + 1, K.glass[3]); P(wx + 1, wy + 2, K.glass[2]);
        WINDOWS.push({ x: wx, y: wy, w: 13, h: 10, lit: hash(q, r, 9) > 0.35, col: hash(q, r, 8) > 0.6 ? "#cfe6ff" : null });
      }
      R(x + 4, y + 87, w - 8, 3, K.metal[3]);
      sign(x + w / 2, y + 88, "회사", K.blue, K.white[3], { icon: (ix, iy) => { R(ix + 2, iy, 4, 1, K.wood[3]); P(ix + 2, iy + 1, K.wood[3]); P(ix + 5, iy + 1, K.wood[3]); R(ix, iy + 2, 8, 6, K.wood[3]); R(ix, iy + 2, 8, 1, K.cream[3]); R(ix, iy + 5, 8, 1, K.wood[1]); P(ix + 3, iy + 5, K.gold[2]); P(ix + 4, iy + 5, K.gold[2]); } });
      R(x + 44, y + 102, 40, 3, INK); R(x + 45, y + 102, 38, 2, K.metal[3]); // 차양
      door(x + 50, y + 106, 28, 21, "glass", isClosed("office"));
      for (const q of [x + 12, x + 102]) { R(q, y + 104, 14, 2, INK); }
    }
    // 은행(돌기둥)
    { const [x, y, w, h] = px(B.bank); dropShadow(x, y, w, h);
      roofFlat(x, y, w, 20, K.cream);
      wall(x, y + 20, w, h - 20, K.cream, "stone");
      // 박공(삼각 지붕머리)
      const cx = x + w / 2;
      for (let j = 0; j < 12; j++) { R(cx - 4 - j * 3 - 1, y + 14 + j, 8 + j * 6 + 2, 1, INK); R(cx - 4 - j * 3, y + 14 + j, 8 + j * 6, 1, j < 2 ? K.cream[3] : K.cream[2]); }
      R(x - 1, y + 26, w + 2, 4, INK); R(x, y + 26, w, 3, K.cream[3]); R(x, y + 28, w, 1, K.cream[1]);
      sign(cx, y + 31, "은행", K.blue, K.gold[2], { icon: (ix, iy) => { ell(ix + 3, iy + 4, 3, 3, K.gold[1]); R(ix + 2, iy + 2, 2, 4, K.gold[3]); } });
      for (const q of [x + 6, x + 24, x + 64, x + 82]) { R(q - 1, y + 48, 10, 32, INK); R(q, y + 48, 8, 30, K.cream[3]); R(q + 2, y + 50, 1, 26, K.white[3]); R(q + 6, y + 49, 2, 29, K.cream[1]); R(q - 1, y + 48, 10, 3, K.cream[2]); R(q - 1, y + 74, 10, 3, K.cream[1]); }
      win(x + 15, y + 54, 7, 12, { frame: K.cream[3], crossH: true });
      win(x + 74, y + 54, 7, 12, { frame: K.cream[3], crossH: true });
      door(x + 34, y + 58, 28, 21, "wood", isClosed("bank"));
      R(x + 33, y + 55, 30, 2, K.gold[1]);
    }
    // 병원
    { const [x, y, w, h] = px(B.hospital); dropShadow(x, y, w, h);
      roofFlat(x, y, w, 26, K.white);
      const rx = x + w / 2, ry = y + 13; ell(rx, ry, 9, 8, K.white[3]); R(rx - 2, ry - 6, 4, 12, K.red[1]); R(rx - 6, ry - 2, 12, 4, K.red[1]); R(rx - 2, ry - 6, 4, 1, K.red[3]);
      wall(x, y + 26, w, h - 26, K.white, "siding");
      R(x, y + 52, w, 4, K.red[1]); R(x, y + 52, w, 1, K.red[3]); R(x, y + 55, w, 1, K.red[0]);
      for (let q = 0; q < 6; q++) { if (q === 2 || q === 3) continue; win(x + 8 + q * 17, y + 31, 11, 12, { cross: true }); win(x + 8 + q * 17, y + 60, 11, 12, { cross: true }); }
      sign(x + w / 2, y + 33, "병원", [K.white[1], K.white[3], K.white[3]], K.red[1], { sh: K.red[0], icon: (ix, iy) => { R(ix + 2, iy, 3, 8, K.red[1]); R(ix, iy + 2, 7, 3, K.red[1]); } });
      R(x + 40, y + 70, 32, 3, INK); R(x + 41, y + 70, 30, 2, K.white[3]);
      door(x + 46, y + 75, 20, 20, "glass", isClosed("hospital"));
    }
    // 도서관(벽돌 + 초록 박공)
    { const [x, y, w, h] = px(B.library); dropShadow(x, y, w, h);
      roofGable(x, y, w, 32, K.roofG);
      wall(x, y + 32, w, h - 32, K.brick, "brick");
      for (const q of [x + 8, x + 26, x + 88, x + 106]) archWin(q, y + 38, 13, 18, { frame: K.cream[3], cross: true, curtain: "#e8d6a0" });
      sign(x + w / 2, y + 34, "도서관", K.wood, K.cream[3], { icon: (ix, iy) => { R(ix, iy + 1, 3, 7, K.red[2]); R(ix + 3, iy, 3, 8, K.blue[2]); R(ix + 6, iy + 2, 2, 6, K.yellow[2]); } });
      R(x + 44, y + 54, 40, 2, K.cream[3]);
      door(x + 50, y + 58, 28, 21, "wood", isClosed("library"));
      R(x + 46, y + 56, 2, 23, K.cream[2]); R(x + 80, y + 56, 2, 23, K.cream[2]);
    }
    drawHome(...px(B.home));
    // 시장
    { const [x, y, w, h] = px(B.market); dropShadow(x, y, w, h);
      roofCorr(x, y, w, 24, K.blue);
      wall(x, y + 24, w, h - 24, K.cream, "concrete");
      sign(x + w / 2, y + 16, "시장", K.red, K.yellow[3], { icon: (ix, iy) => { ell(ix + 3, iy + 4, 3, 3, K.yellow[2]); P(ix + 3, iy, K.green[2]); P(ix + 4, iy + 1, K.green[2]); } });
      // 왼쪽 가게: 과일
      awning(x + 3, y + 36, 42, 8, K.red[1], K.white[3]);
      R(x + 4, y + 50, 40, 20, K.wood[0]);
      for (let q = 0; q < 3; q++) { const bx = x + 5 + q * 13; R(bx - 1, y + 60, 13, 10, INK); R(bx, y + 61, 11, 8, K.wood[2]); R(bx, y + 61, 11, 1, K.wood[3]);
        const fc = [K.red[2], K.yellow[2], K.green[2]][q]; for (let i = 0; i < 4; i++) { R(bx + 1 + i * 2.5, y + 57 + (i & 1), 3, 3, fc); P(bx + 1 + i * 2.5, y + 57 + (i & 1), lit(fc, 0.5)); } }
      // 오른쪽 가게: 채소·생선
      awning(x + 83, y + 36, 42, 8, K.blue[1], K.white[3]);
      R(x + 84, y + 50, 40, 20, K.wood[0]);
      for (let q = 0; q < 3; q++) { const bx = x + 85 + q * 13; R(bx - 1, y + 60, 13, 10, INK); R(bx, y + 61, 11, 8, q === 1 ? K.white[2] : K.wood[2]);
        if (q === 1) { R(bx + 2, y + 63, 7, 2, K.metal[2]); P(bx + 8, y + 63, K.metal[0]); R(bx + 2, y + 66, 7, 2, K.metal[2]); }
        else { ell(bx + 5, y + 58, 4, 2, q ? K.green[3] : K.green[2]); P(bx + 4, y + 57, K.green[3]); } }
      // 가운데 입구(아치 + 등)
      R(x + 47, y + 40, 34, 40, INK); R(x + 48, y + 41, 32, 39, "#2a2234");
      for (let i = 0; i < 4; i++) { const lx = x + 52 + i * 8; R(lx, y + 41, 1, 3, K.metal[0]); R(lx - 1, y + 44, 3, 4, K.red[2]); P(lx, y + 45, K.yellow[3]); WINDOWS.push({ x: lx - 1, y: y + 44, w: 3, h: 4, lit: true, col: "#ffb070" }); }
      R(x + 48, y + 60, 32, 20, "#3a3044"); for (let i = 0; i < 6; i++) R(x + 50 + i * 5, y + 66, 3, 2, ["#c25a48", "#e0b028", "#4fb46c"][i % 3]);
      if (isClosed("market")) { R(x + 48, y + 52, 32, 28, K.metal[1]); for (let yy = y + 54; yy < y + 80; yy += 3) R(x + 48, yy, 32, 1, K.metal[0]); }
    }
    // 동사무소
    { const [x, y, w, h] = px(B.community); dropShadow(x, y, w, h);
      roofFlat(x, y, w, 24, K.roofB);
      wall(x, y + 24, w, h - 24, K.cream, "concrete");
      R(x, y + 26, w, 3, K.blue[1]); R(x, y + 26, w, 1, K.blue[3]);
      sign(x + 40, y + 32, "동사무소", K.blue, K.white[3]);
      win(x + 6, y + 54, 12, 12, { cross: true }); win(x + 54, y + 54, 12, 12, { cross: true }); win(x + 70, y + 54, 12, 12, { cross: true });
      door(x + 34, y + 59, 14, 20, "glass", isClosed("community"));
      // 깃대
      R(x + 86, y + 6, 3, 60, INK); R(x + 87, y + 7, 1, 58, K.metal[3]); P(x + 87, y + 5, K.gold[2]);
      R(x + 74, y + 8, 13, 10, INK); R(x + 75, y + 9, 11, 8, K.white[3]); R(x + 78, y + 11, 5, 2, K.red[1]); R(x + 78, y + 13, 5, 2, K.blue[1]);
    }
    // 카페
    { const [x, y, w, h] = px(B.cafe); dropShadow(x, y, w, h);
      roofFlat(x, y, w, 24, K.wood);
      wall(x, y + 24, w, h - 24, K.wood, "plank");
      sign(x + w / 2, y + 26, "카페", K.green, K.cream[3], { icon: (ix, iy) => { R(ix, iy + 3, 6, 5, K.white[3]); R(ix + 6, iy + 4, 2, 2, K.white[3]); P(ix + 2, iy + 1, K.white[2]); P(ix + 3, iy, K.white[2]); } });
      awning(x + 2, y + 44, w - 4, 6, K.green[1], K.cream[3]);
      // 큰 창 안: 따뜻한 실내
      R(x + 5, y + 56, 22, 18, INK); R(x + 6, y + 57, 20, 16, "#ffd9a0"); R(x + 6, y + 57, 20, 4, "#e7b878"); R(x + 8, y + 66, 16, 2, K.wood[1]); P(x + 11, y + 64, K.white[3]); P(x + 18, y + 64, K.red[2]);
      WINDOWS.push({ x: x + 6, y: y + 57, w: 20, h: 16, lit: true, col: "#ffcf80" });
      win(x + 54, y + 56, 20, 14, { frame: K.wood[3], cross: true, lit: true, nightCol: "#ffcf80" });
      door(x + 34, y + 58, 13, 21, "wood", isClosed("cafe"));
      // 화분
      for (const q of [x + 28, x + 49]) { R(q - 1, y + 70, 6, 8, INK); R(q, y + 74, 4, 3, K.rust[2]); R(q, y + 70, 4, 4, K.leaf[3]); P(q + 1, y + 70, K.leaf[4]); }
    }
    // 인력소
    { const [x, y, w, h] = px(B.jobcenter); dropShadow(x, y, w, h);
      roofCorr(x, y, w, 24, K.rust);
      wall(x, y + 24, w, h - 24, K.metal, "concrete");
      for (let i = 0; i < 5; i++) { const sx = x + 8 + i * 19; R(sx, y + 28, 1, 6 + (i & 1) * 4, K.rust[1]); } // 녹물 자국
      sign(x + 36, y + 30, "인력소", K.yellow, INK, { sh: K.yellow[0] });
      win(x + 6, y + 50, 12, 12, { cross: true });
      door(x + 32, y + 59, 14, 20, "metal", isClosed("jobcenter"));
      // 게시판
      R(x + 54, y + 48, 36, 24, INK); R(x + 55, y + 49, 34, 22, K.wood[2]); R(x + 55, y + 49, 34, 1, K.wood[3]);
      for (let i = 0; i < 6; i++) { const nx = x + 57 + (i % 3) * 11, ny = y + 51 + ((i / 3) | 0) * 10; R(nx, ny, 9, 8, i === 4 ? K.yellow[3] : K.white[3]); R(nx + 1, ny + 2, 6, 1, K.metal[1]); R(nx + 1, ny + 4, 5, 1, K.metal[1]); P(nx + 4, ny, K.red[1]); }
      R(x + 6, y + 70, 10, 6, INK); R(x + 7, y + 71, 8, 4, K.yellow[2]); R(x + 7, y + 71, 8, 1, K.yellow[3]); // 안전모
    }
    drawScrapyard(...px(B.scrapyard));
  }

  function drawHome(x, y, w, h) {
    const hid = (S && S.housingId) || "street_box", closed = isClosed("home");
    const label = "현재 집";
    if (hid === "street_box") {
      // 담벼락 아래 박스집
      R(x - 1, y - 1, w + 2, 44, INK); R(x, y, w, 42, K.pave[1]);
      for (let yy = y + 5, n = 0; yy < y + 42; yy += 6, n++) { R(x, yy, w, 1, K.pave[0]); for (let xx = x + (n & 1 ? 6 : 0); xx < x + w; xx += 12) R(xx, yy - 5, 1, 5, K.pave[0]); }
      R(x, y, w, 3, K.pave[3]);
      R(x + 8, y + 16, 12, 16, K.cream[3]); R(x + 9, y + 18, 9, 1, K.metal[1]); R(x + 9, y + 20, 7, 1, K.metal[1]); // 붙은 종이
      dith(x, y + 42, w, 3, SHADOW);
      sign(x + w / 2, y + 26, label, K.cream, INK, { sh: K.cream[0] });
      // 파란 방수포 지붕 + 박스
      R(x + 17, y + 47, 46, 30, INK);
      R(x + 18, y + 48, 44, 10, K.blue[2]); R(x + 18, y + 48, 44, 2, K.blue[3]); R(x + 18, y + 56, 44, 2, K.blue[1]);
      R(x + 18, y + 58, 44, 18, K.cream[1]); R(x + 18, y + 58, 44, 1, K.cream[2]); R(x + 40, y + 58, 1, 18, K.cream[0]);
      R(x + 22, y + 62, 10, 1, K.cream[0]); R(x + 46, y + 66, 10, 1, K.cream[0]);
      R(x + 33, y + 64, 14, 15, "#2a2234"); R(x + 33, y + 64, 14, 2, K.cream[0]);
      if (closed) dith(x + 33, y + 64, 14, 15, "rgba(20,16,36,0.6)");
      // 쇼핑카트
      R(x + 64, y + 62, 13, 9, INK); for (let i = 0; i < 4; i++) R(x + 65 + i * 3, y + 63, 1, 7, K.metal[3]); R(x + 65, y + 63, 11, 1, K.metal[3]); P(x + 66, y + 73, INK); P(x + 74, y + 73, INK);
      R(x + 4, y + 70, 10, 6, INK); R(x + 5, y + 71, 8, 4, K.white[2]); R(x + 5, y + 72, 8, 1, K.metal[1]); // 신문지 더미
      return;
    }
    dropShadow(x, y, w, h);
    const D = 32, dw = 14, dh = 18, dx = x + D, dy = y + h - dh - 1;
    if (hid === "goshiwon") {
      roofFlat(x + 8, y, w - 16, 18, K.metal);
      R(x + 14, y + 5, 10, 8, INK); R(x + 15, y + 6, 8, 6, K.white[2]); // 물탱크
      wall(x + 8, y + 18, w - 16, h - 18, K.cream, "concrete");
      for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) win(x + 12 + q * 15, y + 22 + r * 13, 7, 8, { sill: false });
      sign(x + w / 2, y + 43, label, K.white, K.blue[1], { sh: K.white[0] });
      door(dx, dy, dw + 2, dh, "glass", closed);
    } else if (hid === "oneroom") {
      roofGable(x, y, w, 26, K.roofR);
      wall(x, y + 26, w, h - 26, K.brick, "brick");
      win(x + 6, y + 29, 14, 11, { cross: true, curtain: "#f2c6d0" }); win(x + 60, y + 29, 14, 11, { cross: true, curtain: "#cfe0f6" });
      R(x + 4, y + 41, 18, 2, INK); R(x + 58, y + 41, 18, 2, INK); for (let i = 0; i < 5; i++) { R(x + 5 + i * 4, y + 41, 1, 4, K.metal[2]); R(x + 59 + i * 4, y + 41, 1, 4, K.metal[2]); } // 난간
      sign(x + w / 2, y + 43, label, K.wood, K.cream[3]);
      door(dx, dy, dw + 2, dh, "wood", closed);
      win(x + 8, y + 62, 10, 10, { cross: true });
    } else if (hid === "officetel") {
      roofFlat(x, y, w, 18, K.metal);
      wall(x, y + 18, w, h - 18, K.white, "concrete");
      R(x + 3, y + 20, w - 6, 26, K.glass[0]);
      for (let r = 0; r < 2; r++) for (let q = 0; q < 5; q++) { const wx = x + 5 + q * 15, wy = y + 22 + r * 12; R(wx, wy, 13, 10, K.glass[1]); R(wx, wy, 13, 1, K.glass[2]); P(wx + 1, wy + 1, K.glass[3]); WINDOWS.push({ x: wx, y: wy, w: 13, h: 10, lit: hash(q, r, 31) > 0.3 }); }
      sign(x + w / 2, y + 45, label, K.metal, K.white[3]);
      door(dx - 3, dy, dw + 8, dh, "glass", closed);
    } else { // penthouse
      roofFlat(x, y, w, 20, K.white);
      R(x + 6, y + 5, 22, 10, INK); R(x + 7, y + 6, 20, 8, K.water[2]); R(x + 8, y + 7, 6, 1, K.water[3]); // 옥상 수영장
      for (const q of [x + 50, x + 64]) { R(q, y + 4, 8, 10, INK); R(q + 1, y + 5, 6, 8, K.leaf[3]); P(q + 2, y + 6, K.leaf[4]); }
      wall(x, y + 20, w, h - 20, K.white, "stone");
      R(x, y + 21, w, 2, K.gold[1]);
      for (let q = 0; q < 2; q++) win(x + 6 + q * 52, y + 28, 16, 16, { cross: true, crossH: true, frame: K.gold[2] });
      sign(x + w / 2, y + 44, label, [K.gold[0], "#2a2234", K.gold[1]], K.gold[2], { sh: "#000" });
      door(dx - 3, dy, dw + 8, dh, "glass", closed);
      R(dx - 6, dy - 3, dw + 14, 2, K.gold[2]);
    }
  }

  function drawScrapyard(x, y, w, h) {
    // 바닥(흙)은 이미 깔림. 울타리 + 고물 더미 + 창고
    const k = K.metal, closed = isClosed("scrapyard");
    const gateX = 5 * T, top = y;
    // 고물 더미
    const pile = (px, py, pw, seed) => {
      const r = rng(seed);
      dith(px - 2, py + 10, pw + 6, 3, SHADOW);
      for (let i = 0; i < pw * 1.6; i++) {
        const ix = px + r() * pw, iy = py + 2 + r() * 10 - (1 - Math.abs((ix - px) / pw - 0.5) * 2) * 8;
        const col = [k[1], k[2], K.rust[1], K.rust[2], K.cream[1], K.blue[1], k[3]][(r() * 7) | 0];
        const sw = 2 + ((r() * 4) | 0), shh = 2 + ((r() * 3) | 0);
        R(ix - 1, iy - 1, sw + 2, shh + 2, INK); R(ix, iy, sw, shh, col); R(ix, iy, sw, 1, lit(col, 0.35));
      }
    };
    pile(x + 6, y + 30, 36, 7); pile(x + 48, y + 36, 30, 11); pile(x + 14, y + 62, 28, 19);
    // 폐타이어
    for (const [tx, ty] of [[x + 54, y + 66], [x + 64, y + 68], [x + 59, y + 60]]) { ell(tx, ty, 5, 3, INK); ell(tx, ty, 4, 2, "#2c2a34"); R(tx - 1, ty - 1, 3, 2, K.dirt[0]); }
    // 묶은 종이박스
    R(x + 86, y + 58, 20, 16, INK); R(x + 87, y + 59, 18, 14, K.cream[1]); R(x + 87, y + 59, 18, 2, K.cream[2]); R(x + 95, y + 59, 1, 14, K.cream[0]); R(x + 87, y + 65, 18, 1, K.rust[0]);
    // 창고
    R(x + 96, y + 20, 44, 34, INK); R(x + 97, y + 21, 42, 12, K.rust[2]); for (let xx = x + 97; xx < x + 139; xx += 4) R(xx, y + 21, 1, 12, K.rust[3]);
    R(x + 97, y + 33, 42, 20, K.metal[1]); R(x + 97, y + 33, 42, 2, K.metal[0]); R(x + 112, y + 38, 12, 15, "#2a2234"); win(x + 101, y + 38, 8, 7, { sill: false });
    // 저울
    R(x + 70, y + 26, 16, 10, INK); R(x + 71, y + 27, 14, 6, K.metal[2]); R(x + 71, y + 27, 14, 1, K.metal[3]); R(x + 76, y + 33, 4, 3, K.metal[0]);
    // 양옆·아래 울타리(위에서 본 판자)
    R(x - 1, y + 14, 3, h - 14, INK); R(x, y + 14, 1, h - 14, k[2]);
    R(x + w - 2, y + 14, 3, h - 14, INK); R(x + w - 1, y + 14, 1, h - 14, k[2]);
    R(x, y + h - 3, w, 3, INK); R(x, y + h - 2, w, 1, k[2]);
    // 앞 울타리(함석판) — 문 칸은 비움
    for (let xx = x; xx < x + w; xx += 8) {
      if (xx >= gateX && xx < gateX + 16) continue;
      const hv = hash(xx, 3, 5), col = hv < 0.33 ? k[2] : hv < 0.66 ? K.blue[1] : K.rust[2];
      R(xx, top, 8, 14, INK); R(xx + 1, top + 1, 6, 12, col); R(xx + 1, top + 1, 6, 1, lit(col, 0.4));
      for (let j = top + 3; j < top + 13; j += 3) R(xx + 1, j, 6, 1, dk(col, 0.25));
    }
    dith(x, top + 14, w, 2, SHADOW);
    // 문기둥
    R(gateX - 2, top - 6, 4, 20, INK); R(gateX - 1, top - 5, 2, 18, K.wood[2]);
    R(gateX + 14, top - 6, 4, 20, INK); R(gateX + 15, top - 5, 2, 18, K.wood[2]);
    if (closed) { R(gateX + 1, top + 2, 14, 10, INK); R(gateX + 2, top + 3, 12, 8, k[1]); R(gateX + 2, top + 6, 12, 1, k[0]); }
    sign(x + 32, top + 1, "고물상", K.white, K.red[1], { sh: K.white[0] });
  }

  // 공원 문(아치) — 앞뒤 순서가 있어서 움직이는 층에서 그림
  function drawParkArch(g) {
    withCtx(g, () => {
      const x = 24 * T, y = 22 * T;
      for (const q of [x - 7, x + 33]) { R(q - 1, y - 9, 8, 25, INK); R(q, y - 8, 6, 23, K.cream[2]); R(q, y - 8, 6, 2, K.cream[3]); R(q + 4, y - 6, 2, 21, K.cream[0]); }
      R(x - 9, y - 14, 50, 7, INK); R(x - 8, y - 13, 48, 5, K.wood[2]); R(x - 8, y - 13, 48, 1, K.wood[3]); R(x - 8, y - 9, 48, 1, K.wood[0]);
      sign(x + 16, y - 24, "공원", K.green, K.cream[3], { icon: (ix, iy) => { ell(ix + 3, iy + 3, 3, 3, K.leaf[4]); R(ix + 3, iy + 5, 1, 3, K.wood[1]); } });
      if (isClosed("park")) { R(x, y + 4, 32, 3, INK); R(x + 1, y + 5, 30, 1, K.red[2]); }
    });
  }

  function drawStatic() {
    staticCv = mk(WPX, HPX);
    withCtx(staticCv.getContext("2d"), () => {
      WINDOWS = []; SIGNS = [];
      drawGround();
      // 나무 그늘
      for (const t of TREES) { const X = t.x * T, Y = t.y * T; ell(X + 10, Y + 13, 10, 3, SHADOW, true); }
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        const g = G[y][x], X = x * T, Y = y * T;
        if (g === "h") drawHedge(X, Y, x, y);
        else if (g === "f") drawFence(X, Y);
        else if (g === "P") drawPlanter(X, Y);
        else if (g === "B") drawBench(X, Y);
        else if (g === "F") drawFlowerbed(X, Y, x, y);
        else if (g === "S") drawBusStop(X, Y);
        else if (g === "V") drawVending(X, Y);
      }
      // 나무 기둥
      for (const t of TREES) { const X = t.x * T, Y = t.y * T; R(X + 5, Y + 3, 6, 11, INK); R(X + 6, Y + 3, 4, 10, K.wood[2]); R(X + 9, Y + 3, 1, 10, K.wood[0]); P(X + 7, Y + 7, K.wood[0]); R(X + 5, Y + 12, 6, 2, K.wood[1]); }
      for (const l of LAMPS) { const X = l.x * T, Y = l.y * T; ell(X + 8, Y + 13, 4, 1, SHADOW); R(X + 5, Y + 11, 6, 4, INK); R(X + 6, Y + 11, 4, 3, K.metal[1]); }
      drawBuildings();
    });
  }

  // ---------- 나무 수관(미리 그린 조각) ----------
  function makeCanopy(seed, pal) {
    const W = 32, H = 28, cv = mk(W, H), g = cv.getContext("2d"), r = rng(seed);
    const blobs = [[16, 16, 11], [9, 15, 7], [23, 15, 7], [16, 9, 8], [11, 9, 6], [21, 9, 6], [16, 20, 8]].map(([x, y, rr]) => [x + (r() - 0.5) * 2, y + (r() - 0.5) * 2, rr + (r() - 0.5) * 1.5]);
    const inside = new Int8Array(W * H).fill(-1), tone = new Int8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = -1, bh = -1e9;
      blobs.forEach(([bx, by, br], i) => { const d = Math.hypot(x + 0.5 - bx, y + 0.5 - by); if (d <= br) { const hgt = (br - d) - by * 0.25; if (hgt > bh) { bh = hgt; best = i; } } });
      if (best < 0) continue;
      inside[y * W + x] = best;
      const [bx, by, br] = blobs[best];
      const nx = (x + 0.5 - bx) / br, ny = (y + 0.5 - by) / br;
      let l = -0.6 * nx - 0.8 * ny + (hash(x, y, seed) - 0.5) * 0.5 - (y / H) * 0.5;
      tone[y * W + x] = l > 0.55 ? (((x + y) & 1) && l < 0.75 ? 3 : 4) : l > 0.15 ? 3 : l > -0.35 ? 2 : 1;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (inside[i] >= 0) {
        // 덩어리 경계 아래쪽은 어둡게(겹친 그늘)
        let t = tone[i]; const up = y > 0 ? inside[i - W] : -1;
        if (up >= 0 && up !== inside[i] && t > 1) t -= 1;
        g.fillStyle = pal[t]; g.fillRect(x, y, 1, 1);
      } else {
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < W && yy < H && inside[yy * W + xx] >= 0; });
        if (nb) { g.fillStyle = pal[0]; g.fillRect(x, y, 1, 1); }
      }
    }
    return cv;
  }

  // ---------- 사람 스프라이트 ----------
  const HEAD_D = ["..HHHHHH..", ".HhhHHHHH.", "HhHHHHHHHD", "HHSSSSSSHD", "HSESSSSESD", "HSrSSSSrsD", "..sSSSSs.."];
  const HEAD_U = ["..HHHHHH..", ".HhhHHHHH.", "HhHHHHHHHD", "HHHHHHHHHD", "HHHhHHHHHD", "DHHHHHHHDD", "..sSSSSs.."];
  const HEAD_R = ["..HHHHH...", ".HhhHHHH..", "HhHHHHHHH.", "HHHHHSSSS.", "DHHHSSSES.", "DHHHSSrSs.", ".DDsSSSs.."];
  const BODY_D = [[".tTTTTTTU.", "tTTTTTTTUU", "STTTTTTTUs"], [".tTTTTTTU.", "tTTTTTTTUU", "tTTTTTTTUs"], [".tTTTTTTU.", "tTTTTTTTUU", "STTTTTTTUU"]];
  const BODY_U = [[".UTTTTTTU.", "UTTTTTTTUU", "STTTTTTTUs"], [".UTTTTTTU.", "UTTTTTTTUU", "UTTTTTTTUs"], [".UTTTTTTU.", "UTTTTTTTUU", "STTTTTTTUU"]];
  const BODY_R = [["...tTTU...", "..tTTTTU..", "..tTSTTU.."], ["...tTTU...", "..tTTTTU..", "..STTTTU.."], ["...tTTU...", "..tTTTTU..", "..tTTTTUS."]];
  const LEGS_DU = [[".BBBBBBBn.", "..BBnBBn..", "..BB..Bn..", "..KK..KK.."], [".BBBBBBBn.", "..BBnBBn..", "..BB..KK..", "..KK......"], [".BBBBBBBn.", "..BBnBBn..", "..KK..Bn..", "......KK.."]];
  const LEGS_R = [["...BBBn...", "...BBBn...", "...BBnn...", "...KKKK..."], ["..BBBBn...", "..BB..Bn..", ".BB....Bn.", ".KK....KK."], ["..BBBBn...", "..Bn..BB..", ".Bn....BB.", ".KK....KK."]];
  const SPRC = new Map();
  function compile(rows, pal, flip) {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const cv = mk(w + 2, h + 2), g = cv.getContext("2d");
    const at = (x, y) => { if (y < 0 || y >= h || x < 0 || x >= w) return null; const ch = rows[y][flip ? w - 1 - x : x]; return ch && ch !== "." && pal[ch] ? pal[ch] : null; };
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      const col = at(x, y);
      if (col) { g.fillStyle = col; g.fillRect(x + 1, y + 1, 1, 1); }
      else if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) { g.fillStyle = INK; g.fillRect(x + 1, y + 1, 1, 1); }
    }
    return cv;
  }
  const OUTFIT = [
    { T: "#7b8190", B: "#454a58", K: "#3a3430", H: "#5b5048", patch: "#a37a48" },
    { T: "#ecebf2", B: "#3f5f92", K: "#4a3a3a", H: "#2d2420" },
    { T: "#7fb2e5", B: "#283a66", K: "#3b2a22", H: "#2d2420" },
    { T: "#2e3a59", B: "#1e2436", K: "#1d1816", H: "#1a1412", collar: "#f1f1f1" },
    { T: "#23222c", B: "#17161e", K: "#0f0d0e", H: "#1a1412", collar: "#f1f1f1", tie: "#c0392b", G: "#f5c542" }
  ];
  function charSprites(o) {
    const key = JSON.stringify(o);
    if (SPRC.has(key)) return SPRC.get(key);
    const pal = {
      H: o.H, h: mix(o.H, "#ffffff", 0.32), D: mix(o.H, INK, 0.4), S: o.skin || "#f2c6a0", s: "#d69a7c", E: "#2a1a24", r: "#f3a08c",
      T: o.T, t: lit(o.T, 0.3), U: dk(o.T, 0.35), B: o.B, n: dk(o.B, 0.4), K: o.K, A: o.cap || o.H, a: dk(o.cap || o.H, 0.3),
      W: o.collar || o.T, L: o.tie || o.T, Q: o.patch || o.T, G: o.G || "#f2c6a0"
    };
    const capify = (rows, dir) => {
      if (!o.cap) return rows;
      rows = rows.slice();
      rows[0] = rows[0].replace(/[Hh]/g, "A"); rows[1] = rows[1].replace(/[Hh]/g, "A");
      if (dir === "d") rows[2] = "HaaaaaaaaD"; else if (dir === "r") rows[2] = rows[2].slice(0, 9) + "a";
      return rows;
    };
    const dressFront = (body) => {
      body = body.slice();
      if (o.collar) { body[0] = ".tTWWWWTU."; body[1] = body[1].slice(0, 4) + (o.tie ? "LL" : "WW") + body[1].slice(6); }
      if (o.tie) body[2] = body[2].slice(0, 4) + "L" + body[2].slice(5);
      if (o.patch) body[1] = body[1].slice(0, 2) + "Q" + body[1].slice(3);
      if (o.G) body[2] = "G" + body[2].slice(1);
      return body;
    };
    const out = { down: [], up: [], right: [], left: [] };
    for (let f = 0; f < 3; f++) {
      const d = capify(HEAD_D, "d").concat(dressFront(BODY_D[f]), LEGS_DU[f]);
      const u = capify(HEAD_U, "u").concat(BODY_U[f], LEGS_DU[f]);
      const r = capify(HEAD_R, "r").concat(BODY_R[f], LEGS_R[f]);
      out.down.push(compile(d, pal)); out.up.push(compile(u, pal)); out.right.push(compile(r, pal)); out.left.push(compile(r, pal, true));
    }
    SPRC.set(key, out); return out;
  }
  const WALKSEQ = [1, 0, 2, 0];
  function drawChar(g, spr, dir, moving, dist, px, py, tm, ph) {
    const set = spr[dir], fi = moving ? WALKSEQ[Math.floor(dist / 5) % 4] : 0;
    const cv = set[fi], x = Math.round(px + 2), y = Math.round(py - 3);
    // 그림자
    g.fillStyle = "rgba(18,12,40,0.35)"; g.fillRect(x + 2, y + 15, 8, 2); g.fillRect(x + 3, y + 17, 6, 1);
    const bob = moving && fi !== 0 ? -1 : 0;
    if (!moving && ((tm * 0.0011 + ph) % 1.4) < 0.5) { // 숨쉬기: 상체가 1px 내려앉음
      g.drawImage(cv, 0, 11, 12, 5, x, y + 11, 12, 5);
      g.drawImage(cv, 0, 0, 12, 11, x, y + 1, 12, 11);
    } else g.drawImage(cv, x, y + bob);
  }

  // 고양이·비둘기·오리·자동차 스프라이트
  let CAT, BIRD, DUCK, CARS;
  function buildCritters() {
    const cp = { O: "#e3913f", o: "#a85a24", E: "#2a1a24", w: "#fff2dc", p: "#f3a08c" };
    const cw1 = ["........o.o", "o.......OOO", ".o.....OOEO", "..OOoOoOOOw", "..OOOOOOOw.", "..O.O..O.O."];
    const cw2 = ["........o.o", ".o......OOO", "o......OOEO", "..OOoOoOOOw", "..OOOOOOOw.", "...O.O.O.O."];
    const cs1 = ["......o.o..", "......OOO..", "......OEO..", "....OOOOw..", "o..OOoOOw..", ".ooOOOOOO.."];
    const cs2 = ["......o.o..", "......OOO..", "......OEO..", "....OOOOw..", "...OOoOOw..", "ooOOOOOOO.."];
    CAT = { r: [compile(cw1, cp), compile(cw2, cp)], l: [compile(cw1, cp, true), compile(cw2, cp, true)], sr: [compile(cs1, cp), compile(cs2, cp)], sl: [compile(cs1, cp, true), compile(cs2, cp, true)] };
    const bp = { G: "#8d93a8", g: "#5d6378", W: "#c4cad6", E: "#2a1a2a", b: "#e0a060", k: "#e08a6a", N: "#6fa89a" };
    const b1 = ["...GG.", "...GEb", "gGGNG.", ".gWGG.", "..k.k."], b2 = ["......", "gGG...", ".gWGGG", "...GEb", "..k.k."];
    const f1 = ["W.....W", ".W...W.", "..GEG..", "...g..."], f2 = [".......", "WWGEGWW", "..ggg..", "......."];
    BIRD = { r: [compile(b1, bp), compile(b2, bp)], l: [compile(b1, bp, true), compile(b2, bp, true)], fly: [compile(f1, bp), compile(f2, bp)] };
    const dp = { W: "#f4f4f0", w: "#c8c8d4", E: "#2a1a2a", Y: "#f0a040" };
    const d1 = ["....WW.", "....WEY", "wWWWWW.", ".wwwww."];
    DUCK = { r: compile(d1, dp), l: compile(d1, dp, true) };
    const car = ["...KKKK.......KKKK....", ".cccccccccccccccccccc.", "cCCCCCCCCCCCCCCCCCCCCc", "RCCwwCCCCCCCCCCwwwCCCY", "RCwWWCCcccccccCWWWwCCY", "CCwWWCCCCCCCCCCWWWwCCC", "CCwWWCCCCCCCCCCWWWwCCC", "RCwWWCCCCCCCCCCWWWwCCY", "RCCddCCCCCCCCCCdddCCCY", "dCCCCCCCCCCCCCCCCCCCCd", ".dddddddddddddddddddd.", "...KKKK.......KKKK...."];
    CARS = ["#d8443c", "#f2f2f4", "#3f78c8", "#f2c230"].map((col) => {
      const p = { C: col, c: lit(col, 0.45), d: dk(col, 0.4), K: "#1e1c26", W: "#4a6a9a", w: "#a8d4f4", R: "#ff5a50", Y: "#fff4b0" };
      return { r: compile(car, p), l: compile(car, p, true) };
    });
  }
  function makeGlow() {
    const W = 72, H = 44; glowCv = mk(W, H); const g = glowCv.getContext("2d");
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - W / 2 + 0.5) / (W / 2), (y - H / 2 + 0.5) / (H / 2));
      if (d > 1) continue;
      const band = d < 0.3 ? 0.7 : d < 0.58 ? 0.48 : d < 0.82 ? 0.26 : ((x + y) & 1 ? 0.12 : 0);
      if (!band) continue;
      g.fillStyle = `rgba(255,170,70,${band})`; g.fillRect(x, y, 1, 1);
    }
  }

  // ---------- 길찾기(A*) ----------
  function tileCost(x, y) {
    const g = G[y][x];
    if (g === "r") return (x === 6 || x === 7 || x === 24 || x === 25) ? 1 : 3; // 횡단보도를 좋아함
    if (g === "g" && PL[idx(x, y)] !== "park") return 1.3;
    return 1;
  }
  function astar(sx, sy, tx, ty, canWalk) {
    if (!canWalk(tx, ty)) return null;
    if (sx === tx && sy === ty) return [];
    const N = MW * MH, gs = new Float32Array(N).fill(1e9), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = []; // [f, i]
    const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const s = idx(sx, sy), t = idx(tx, ty);
    gs[s] = 0; push(Math.abs(sx - tx) + Math.abs(sy - ty), s);
    while (heap.length) {
      const [, i] = pop(); if (closed[i]) continue; closed[i] = 1;
      if (i === t) break;
      const x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (!inMap(nx, ny)) continue;
        const ni = idx(nx, ny); if (closed[ni] || !canWalk(nx, ny)) continue;
        // 방향을 덜 바꾸는 길을 살짝 선호
        const pi = came[i], turn = pi >= 0 && ((pi % MW) - x !== -dx || (((pi / MW) | 0) - y) !== -dy) ? 0.05 : 0;
        const ng = gs[i] + tileCost(nx, ny) + turn;
        if (ng < gs[ni]) { gs[ni] = ng; came[ni] = i; push(ng + Math.abs(nx - tx) + Math.abs(ny - ty), ni); }
      }
    }
    if (came[t] < 0) return null;
    const path = []; let k = t; while (k !== s) { path.push([k % MW, (k / MW) | 0]); k = came[k]; }
    return path.reverse();
  }
  function nearestWalkable(tx, ty) {
    for (let r = 1; r < 8; r++) {
      let best = null, bd = 1e9;
      for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) {
        if (!walkable(x, y)) continue; const d = Math.abs(x - tx) + Math.abs(y - ty) + (Math.abs(x - S.p.tx) + Math.abs(y - S.p.ty)) * 0.01;
        if (d < bd) { bd = d; best = [x, y]; }
      }
      if (best) return best;
    }
    return null;
  }

  // ---------- 시간대 색 ----------
  const TINTS = [[0, "#ffe0c4"], [0.18, "#fff2e4"], [0.36, "#ffffff"], [0.52, "#fff0d8"], [0.62, "#ffcc96"], [0.72, "#ffa86e"], [0.8, "#8c72a6"], [0.88, "#4a5294"], [1, "#3a447e"]];
  function tintAt(t) {
    t = clamp(t, 0, 1);
    for (let i = 1; i < TINTS.length; i++) if (t <= TINTS[i][0]) { const [a, ca] = TINTS[i - 1], [b, cb] = TINTS[i]; return mix(ca, cb, (t - a) / (b - a || 1)); }
    return TINTS[TINTS.length - 1][1];
  }
  const nightAt = (t) => clamp((t - 0.66) / 0.22, 0, 1);
  const todLabel = (t) => t < 0.2 ? "아침" : t < 0.5 ? "낮" : t < 0.75 ? "저녁" : "밤";

  // ---------- 화면(오버레이) ----------
  const CSS = `
  .town-ov{position:fixed;inset:0;z-index:40;background:#0d0b16;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;font-family:"Galmuri11","Malgun Gothic",monospace;animation:town-in .22s steps(4) both}
  @keyframes town-in{from{opacity:0}to{opacity:1}}
  .town-ov canvas{position:absolute;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges;cursor:pointer}
  .town-top{position:absolute;left:8px;right:8px;top:8px;display:flex;align-items:center;gap:10px;padding:6px 8px 6px 12px;background:rgba(22,18,36,.92);border:2px solid #e9d8a6;box-shadow:0 3px 0 #0a0814,inset 0 0 0 2px #3a2f52;color:#f4ecd8;pointer-events:auto}
  .town-place{font-weight:700;font-size:15px;color:#ffd86a;text-shadow:1px 1px 0 #000;white-space:nowrap;min-width:6em}
  .town-place small{font-weight:400;font-size:13px;color:#cfc4e6;margin-left:6px}
  .town-hint{flex:1;font-size:13px;color:#b9b0d0;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .town-tod{font-size:13px;color:#9fd0f5;white-space:nowrap}
  .town-close{font-family:inherit;font-size:13px;font-weight:700;background:#c94b4b;color:#fff;border:2px solid #1a1424;padding:5px 10px;cursor:pointer;box-shadow:inset -2px -2px 0 #8e2a30,inset 2px 2px 0 #ef7a6e,0 2px 0 #0a0814;white-space:nowrap}
  .town-close:hover{background:#dd5a5a}.town-close:active{transform:translateY(2px);box-shadow:inset -2px -2px 0 #8e2a30}
  .town-foot{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:none;padding:5px 10px;font-size:11px;color:#f4ecd8;background:rgba(22,18,36,.85);border:2px solid #3a2f52;white-space:nowrap;pointer-events:none}
  .town-foot{font-size:13px}
  @media (max-width:640px){.town-hint{display:none}.town-foot{display:block;font-size:13px}.town-tod{display:none}.town-place{font-size:14px;min-width:0;flex:1}.town-place small{font-size:12px}.town-close{min-height:44px;min-width:56px}}
  `;
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  function parsePlaces(arr) {
    const disabled = new Set(), labels = {};
    if (!Array.isArray(arr)) return { disabled, labels };
    const ids = Object.keys(PLACE_KO);
    if (arr.every((v) => typeof v === "string")) { for (const id of ids) if (!arr.includes(id)) disabled.add(id); return { disabled, labels }; }
    for (const v of arr) {
      if (typeof v === "string") continue;
      if (!v || !v.id) continue;
      if (v.enabled === false || v.disabled === true) disabled.add(v.id);
      if (v.label) labels[v.id] = v.label;
    }
    return { disabled, labels };
  }

  function open(opts = {}) {
    if (S) close();
    // 감독관 2회 3번: 하루 정산 영수증·떠 있는 숫자가 지도 위에 남지 않게 치운다
    { const rc = document.getElementById("receipt"); if (rc) rc.remove(); if (window.FX && FX.dropFloats) FX.dropFloats(); }
    const ov = el("div", "town-ov");
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "동네 지도");
    if (!document.getElementById("town-style")) { const st = el("style"); st.id = "town-style"; st.textContent = CSS; document.head.appendChild(st); }
    const cv = el("canvas");
    const top = el("div", "town-top");
    const place = el("div", "town-place", "동네");
    const hint = el("div", "town-hint", "클릭해서 이동 · 문 앞에 서면 들어가기");
    const tod = el("div", "town-tod");
    const btn = el("button", "town-close", "닫기 ✕"); btn.type = "button";
    // 휴대폰(손가락)에는 '눌러서', 마우스에는 '클릭해서' (비평 1라운드 지적 5)
    const touch = (window.matchMedia && matchMedia("(pointer: coarse)").matches) || window.innerWidth <= 640;
    const foot = el("div", "town-foot", touch ? "눌러서 이동 · 문 앞에 서면 들어가기" : "클릭해서 이동 · 문 앞에 서면 들어가기");
    if (touch) hint.textContent = "눌러서 이동 · 문 앞에 서면 들어가기";
    top.append(place, hint, tod, btn); ov.append(cv, top, foot);
    document.body.appendChild(ov);

    const pp = parsePlaces(opts.places);
    S = {
      opts, ov, cv, ctx: cv.getContext("2d"), placeEl: place, todEl: tod,
      housingId: opts.housingId || "street_box", t: clamp(+opts.timeOfDay || 0, 0, 1), outfit: clamp(opts.outfitTier | 0, 0, 4),
      disabled: pp.disabled, labels: pp.labels, fontOk: false,
      scale: 2, vw: 0, vh: 0, camX: 0, camY: 0, hover: null, keys: new Set(), raf: 0, last: 0, tm: 0, target: null,
      enteredAt: null, steps: 0
    };
    buildMap();
    buildCritters();
    makeGlow();
    canopy = { 0: [makeCanopy(11, K.leaf), makeCanopy(23, K.leaf)], 1: [makeCanopy(7, K.pine), makeCanopy(19, K.pine)], 2: [makeCanopy(5, K.pink), makeCanopy(5, K.pink)] };
    drawStatic();
    // 사람들
    const home = BLD.find((b) => b.id === "home");
    S.p = mkWalker(home.doors[0][0], home.doors[0][1] + 1, charSprites(OUTFIT[S.outfit]), 5.2);
    S.p.dir = "down";
    const NPCS = [
      { H: "#c9c4cc", T: "#8e5aa8", B: "#4a3f5e", K: "#3a2e2e" },
      { H: "#2a2024", T: "#f2f2f2", B: "#2e3550", K: "#1e1a1a", collar: "#f2f2f2", tie: "#3f78c8" },
      { H: "#6b4426", T: "#4fa86a", B: "#3d5a8a", K: "#e8e8e8", cap: "#e04848" },
      { H: "#d1a040", T: "#e07a3c", B: "#3a3a48", K: "#2a2222" },
      { H: "#2a2024", T: "#3d6fc0", B: "#6b5a44", K: "#3a2e2e", cap: "#f2c230" },
      { H: "#3a2a24", T: "#f2d24a", B: "#556070", K: "#40302a", skin: "#e8b48c" }
    ];
    const r = rng(99);
    S.npcs = NPCS.map((o, i) => {
      const [x, y] = CANDIDATES[(r() * CANDIDATES.length) | 0];
      const w = mkWalker(x, y, charSprites(o), 2.2 + r() * 0.8); w.wait = 0.5 + r() * 2; w.ph = r() * 3; return w;
    });
    // 고양이
    S.cat = mkWalker(14, 21, null, 1.7); S.cat.wait = 3; S.cat.face = "r";
    // 비둘기
    S.birds = []; for (let i = 0; i < 5; i++) { const b = { hx: 300 + r() * 120, hy: 140 + r() * 40 }; b.x = b.hx; b.y = b.hy; b.state = "ground"; b.t = r(); b.face = r() < 0.5 ? "r" : "l"; b.peck = 0; S.birds.push(b); }
    // 오리
    S.ducks = [0, 1].map((i) => ({ x: (POND.x + 1 + i * 2.5) * T, y: (POND.y + 1) * T + i * 6, vx: (i ? -1 : 1) * 6, ph: i * 2 }));
    // 자동차
    S.cars = [{ lane: 0, x: 40, v: 58, kind: 0 }, { lane: 0, x: 380, v: 50, kind: 2 }, { lane: 1, x: 220, v: 62, kind: 1 }, { lane: 1, x: 560, v: 46, kind: 3 }].map((o) => Object.assign(o, { cur: o.v, dir: o.lane ? -1 : 1 }));
    S.onResize = () => resize();
    S.onKeyDown = (e) => onKey(e, true); S.onKeyUp = (e) => onKey(e, false);
    S.onBlur = () => S && S.keys.clear();
    window.addEventListener("resize", S.onResize);
    window.addEventListener("keydown", S.onKeyDown);
    window.addEventListener("keyup", S.onKeyUp);
    window.addEventListener("blur", S.onBlur);
    cv.addEventListener("pointerdown", onPointerDown);
    cv.addEventListener("pointermove", onPointerMove);
    cv.addEventListener("pointerleave", () => { if (S) S.hover = null; });
    btn.addEventListener("click", () => { const cb = S && S.opts.onClose; close(); cb && cb(); });
    resize();
    updateTod();
    // 글꼴이 늦게 오면 간판을 다시 그림
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load("bold 12px Galmuri11"), document.fonts.load("12px Galmuri11")]).then(() => {
        if (!S || S.fontOk) return; S.fontOk = true; TXT.clear(); drawStatic();
      }).catch(() => {});
    }
    S.last = performance.now();
    S.raf = requestAnimationFrame(loop);
    return Town;
  }

  function close() {
    if (!S) return;
    cancelAnimationFrame(S.raf);
    window.removeEventListener("resize", S.onResize);
    window.removeEventListener("keydown", S.onKeyDown);
    window.removeEventListener("keyup", S.onKeyUp);
    window.removeEventListener("blur", S.onBlur);
    S.ov.remove();
    S = null;
  }

  function set(o = {}) {
    if (!S) return;
    let redraw = false;
    if (o.timeOfDay !== undefined) { S.t = clamp(+o.timeOfDay, 0, 1); updateTod(); }
    if (o.outfitTier !== undefined) { S.outfit = clamp(o.outfitTier | 0, 0, 4); S.p.spr = charSprites(OUTFIT[S.outfit]); }
    if (o.housingId !== undefined && o.housingId !== S.housingId) { S.housingId = o.housingId; redraw = true; }
    if (o.places !== undefined) { const pp = parsePlaces(o.places); S.disabled = pp.disabled; S.labels = pp.labels; redraw = true; }
    for (const k of ["onEnter", "onClose", "onStep"]) if (o[k]) S.opts[k] = o[k];
    if (redraw) drawStatic();
  }
  function updateTod() { if (S) S.todEl.textContent = todLabel(S.t); }

  function resize() {
    if (!S) return;
    const W = window.innerWidth, H = window.innerHeight;
    S.scale = Math.max(2, Math.floor(Math.min(W / 380, H / 250)));
    S.vw = Math.ceil(W / S.scale); S.vh = Math.ceil(H / S.scale);
    S.cv.width = S.vw; S.cv.height = S.vh;
    S.cv.style.width = S.vw * S.scale + "px"; S.cv.style.height = S.vh * S.scale + "px";
    S.ctx.imageSmoothingEnabled = false;
  }

  // ---------- 걷는 것들 ----------
  function mkWalker(tx, ty, spr, speed) { return { tx, ty, px: tx * T, py: ty * T, fx: tx, fy: ty, k: 1, path: [], dir: "down", spr, speed, dist: 0, moving: false, wait: 0, ph: 0 }; }
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function startStep(w, nx, ny) {
    w.fx = w.tx; w.fy = w.ty; w.tx = nx; w.ty = ny; w.k = 0; w.moving = true;
    w.dir = nx > w.fx ? "right" : nx < w.fx ? "left" : ny > w.fy ? "down" : "up";
  }
  function advance(w, dt) { // 이번 칸 이동이 끝나면 true
    if (w.k >= 1) return false;
    const d = w.speed * dt; w.k = Math.min(1, w.k + d); w.dist += d * T;
    w.px = (w.fx + (w.tx - w.fx) * w.k) * T; w.py = (w.fy + (w.ty - w.fy) * w.k) * T;
    return w.k >= 1;
  }

  function heldDir() {
    const k = S.keys;
    if (k.has("ArrowUp") || k.has("KeyW")) return "up";
    if (k.has("ArrowDown") || k.has("KeyS")) return "down";
    if (k.has("ArrowLeft") || k.has("KeyA")) return "left";
    if (k.has("ArrowRight") || k.has("KeyD")) return "right";
    return null;
  }
  function overlayOnTop() {
    const e = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    return !e || S.ov.contains(e);
  }
  function onKey(e, down) {
    if (!S) return;
    const t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    const code = e.code;
    const MOVE = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"];
    if (!down) { S.keys.delete(code); return; }
    if (!overlayOnTop()) { S.keys.clear(); return; } // 게임 모달이 위에 있음
    if (code === "Escape") { e.preventDefault(); const cb = S.opts.onClose; close(); cb && cb(); return; }
    if (MOVE.includes(code)) { e.preventDefault(); S.keys.add(code); S.p.path = []; S.target = null; }
  }
  function screenToTile(e) {
    const r = S.cv.getBoundingClientRect();
    const wx = (e.clientX - r.left) / S.scale + S.camX, wy = (e.clientY - r.top) / S.scale + S.camY;
    return [Math.floor(wx / T), Math.floor(wy / T)];
  }
  function placeAtTile(x, y) { if (!inMap(x, y)) return null; return DOOR[idx(x, y)] || PL[idx(x, y)]; }
  function onPointerMove(e) { if (!S) return; const [x, y] = screenToTile(e); S.hover = placeAtTile(x, y); }
  function onPointerDown(e) {
    if (!S) return;
    e.preventDefault();
    const [x, y] = screenToTile(e);
    if (!inMap(x, y)) return;
    S.hover = placeAtTile(x, y);
    let goal = null;
    const pid = PL[idx(x, y)];
    if (DOOR[idx(x, y)]) goal = [x, y];
    else if (pid && pid !== "park" && BLK[idx(x, y)]) { // 건물을 누르면 그 문으로
      const b = BLD.find((q) => q.id === pid);
      goal = b.doors.slice().sort((a, c2) => Math.abs(a[0] - x) - Math.abs(c2[0] - x))[0];
    } else if (walkable(x, y)) goal = [x, y];
    else goal = nearestWalkable(x, y);
    if (!goal) return;
    const p = S.p;
    const from = p.moving ? [p.tx, p.ty] : [p.tx, p.ty];
    if (goal[0] === from[0] && goal[1] === from[1] && !p.moving) { maybeEnter(true); return; }
    const path = astar(from[0], from[1], goal[0], goal[1], walkable);
    if (!path) return;
    p.path = path; S.target = { x: goal[0], y: goal[1], t: 0 };
    S.keys.clear();
  }
  function maybeEnter(force) {
    const p = S.p, id = DOOR[idx(p.tx, p.ty)];
    if (!id) { S.enteredAt = null; return; }
    if (S.disabled.has(id)) { flashMsg(placeName(id) + " — 지금은 닫혀 있어요"); return; }
    const key = p.tx + "," + p.ty;
    if (!force && S.enteredAt === key) return;
    S.enteredAt = key;
    S.target = null;
    const cb = S.opts.onEnter;
    if (!cb || S.entering) return;
    // 여러 손가락으로 동시에 눌러도 한 번만 들어간다
    S.entering = true;
    const st = S;
    setTimeout(() => { st.entering = false; if (S === st) cb(id); }, 0);
  }
  function placeName(id) {
    if (!id) return "";
    if (S.labels[id]) return S.labels[id];
    if (id === "home") return "현재 집";
    return PLACE_KO[id] || id;
  }
  function flashMsg(m) { S.flash = { m, t: 1.6 }; }

  // ---------- 갱신 ----------
  function updatePlayer(dt) {
    const p = S.p;
    if (p.moving) {
      if (advance(p, dt)) {
        p.moving = false; S.steps++;
        if (S.steps % 2 === 0 && S.opts.onStep) { try { S.opts.onStep(); } catch (e) { /* 소리 실패 무시 */ } }
        if (!DOOR[idx(p.tx, p.ty)]) S.enteredAt = null;
        // 계속 갈지 결정
        const hd = heldDir();
        const cont = p.path.length > 0 || (hd && walkable(p.tx + DIRV[hd][0], p.ty + DIRV[hd][1]));
        if (!cont) { if (S.target && S.target.x === p.tx && S.target.y === p.ty) S.target = null; maybeEnter(false); }
      }
    }
    if (!p.moving) {
      if (p.path.length) { const [nx, ny] = p.path.shift(); if (walkable(nx, ny)) startStep(p, nx, ny); else { p.path = []; S.target = null; } }
      else {
        const hd = heldDir();
        if (hd) { const nx = p.tx + DIRV[hd][0], ny = p.ty + DIRV[hd][1]; p.dir = hd; if (walkable(nx, ny)) startStep(p, nx, ny); }
      }
    }
  }
  function npcWalkable(x, y) { const d = DOOR[idx(x, y)]; return walkable(x, y) && (!d || d === "park"); }
  function updateNpc(n, dt) {
    if (n.moving) { if (advance(n, dt)) n.moving = false; else return; }
    if (n.wait > 0) { n.wait -= dt; return; }
    if (n.path.length) {
      const [nx, ny] = n.path[0];
      const p = S.p;
      if ((nx === p.tx && ny === p.ty) || (nx === p.fx && ny === p.fy && p.moving)) { n.wait = 0.35; n.blocked = (n.blocked || 0) + 1; if (n.blocked > 5) { n.path = []; n.blocked = 0; } return; }
      n.blocked = 0; n.path.shift(); startStep(n, nx, ny); return;
    }
    // 새 목적지
    for (let i = 0; i < 6; i++) {
      const [x, y] = CANDIDATES[(Math.random() * CANDIDATES.length) | 0];
      if (Math.abs(x - n.tx) + Math.abs(y - n.ty) > 18) continue;
      const path = astar(n.tx, n.ty, x, y, npcWalkable);
      if (path && path.length) { n.path = path; break; }
    }
    n.wait = 1 + Math.random() * 3;
  }
  function updateCat(dt) {
    const k = S.cat;
    if (k.moving) { if (advance(k, dt)) k.moving = false; else { if (k.dir === "left") k.face = "l"; if (k.dir === "right") k.face = "r"; return; } }
    if (k.wait > 0) { k.wait -= dt; return; }
    if (k.path.length) { const [nx, ny] = k.path.shift(); startStep(k, nx, ny); return; }
    for (let i = 0; i < 6; i++) {
      const [x, y] = CAT_CANDS[(Math.random() * CAT_CANDS.length) | 0];
      if (Math.abs(x - k.tx) + Math.abs(y - k.ty) > 9) continue;
      const path = astar(k.tx, k.ty, x, y, npcWalkable); if (path && path.length) { k.path = path; break; }
    }
    k.wait = 3 + Math.random() * 5;
  }
  function updateBirds(dt) {
    const p = S.p, pcx = p.px + 8, pcy = p.py + 8;
    for (const b of S.birds) {
      b.t += dt;
      if (b.state === "ground") {
        const near = Math.hypot(b.x - pcx, b.y - pcy) < 30 || S.npcs.some((n) => Math.hypot(b.x - n.px - 8, b.y - n.py - 8) < 14);
        if (near) { b.state = "fly"; b.vx = (b.x >= pcx ? 1 : -1) * (50 + Math.random() * 30); b.vy = -60 - Math.random() * 30; b.t = 0; continue; }
        if (b.peck > 0) b.peck -= dt;
        if (b.t > 0.6 + (b.hx % 7) * 0.12) {
          b.t = 0; const r = Math.random();
          if (r < 0.45) b.peck = 0.3;
          else if (r < 0.85) { const dx = (Math.random() - 0.5) * 8; b.face = dx > 0 ? "r" : "l"; b.x = clamp(b.x + dx, b.hx - 24, b.hx + 24); b.y = clamp(b.y + (Math.random() - 0.5) * 4, b.hy - 8, b.hy + 8); }
          else b.face = b.face === "r" ? "l" : "r";
        }
      } else if (b.state === "fly") {
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 10 * dt;
        if (b.t > 3) { b.state = "gone"; b.t = 0; }
      } else if (b.state === "gone") {
        if (b.t > 6 + (b.hx % 5)) {
          const ok = Math.hypot(b.hx - pcx, b.hy - pcy) > 70;
          if (ok) { b.state = "land"; b.t = 0; b.x = b.hx - 40; b.y = b.hy - 70; }
        }
      } else if (b.state === "land") {
        const k = Math.min(1, b.t / 1.2); b.x = b.hx - 40 * (1 - k); b.y = b.hy - 70 * (1 - k) * (1 - k); b.face = "r";
        if (k >= 1) { b.state = "ground"; b.t = 0; }
      }
    }
  }
  function updateCars(dt) {
    const chars = [S.p, ...S.npcs, S.cat];
    for (const car of S.cars) {
      const row = 13 + car.lane, front = car.dir > 0 ? car.x + 24 : car.x;
      let stop = false;
      for (const ch of chars) {
        const onRow = ch.ty === row || (ch.moving && ch.fy === row) || Math.abs(ch.py - row * T) < 12;
        if (!onRow) continue;
        const cxp = ch.px + 8, ahead = car.dir > 0 ? cxp - front : front - cxp;
        if (ahead > -6 && ahead < 34) { stop = true; break; }
      }
      // 앞차와 거리
      for (const o of S.cars) { if (o === car || o.lane !== car.lane) continue; const gap = car.dir > 0 ? o.x - (car.x + 24) : car.x - (o.x + 24); if (gap > -4 && gap < 10) stop = true; }
      car.cur += ((stop ? 0 : car.v) - car.cur) * Math.min(1, dt * (stop ? 6 : 1.5));
      car.x += car.cur * car.dir * dt;
      if (car.dir > 0 && car.x > WPX + 40) { car.x = -60 - Math.random() * 160; car.kind = (Math.random() * 4) | 0; }
      if (car.dir < 0 && car.x < -60) { car.x = WPX + 40 + Math.random() * 160; car.kind = (Math.random() * 4) | 0; }
    }
  }
  function updateDucks(dt) {
    const x0 = POND.x * T + 6, x1 = (POND.x + POND.w) * T - 14, y0 = POND.y * T + 6, y1 = (POND.y + POND.h) * T - 10;
    for (const d of S.ducks) {
      d.ph += dt; d.x += d.vx * dt; d.y += Math.sin(d.ph * 0.7) * 2 * dt;
      if (d.x < x0) { d.x = x0; d.vx = Math.abs(d.vx); } if (d.x > x1) { d.x = x1; d.vx = -Math.abs(d.vx); }
      d.y = clamp(d.y, y0, y1);
      if (Math.random() < dt * 0.15) d.vx = -d.vx;
    }
  }

  // ---------- 그리기(매 프레임) ----------
  function loop(now) {
    if (!S) return;
    const dt = Math.min(0.05, (now - S.last) / 1000); S.last = now; S.tm = now;
    updatePlayer(dt);
    for (const n of S.npcs) updateNpc(n, dt);
    updateCat(dt); updateBirds(dt); updateCars(dt); updateDucks(dt);
    if (S.flash) { S.flash.t -= dt; if (S.flash.t <= 0) S.flash = null; }
    render();
    if (S) S.raf = requestAnimationFrame(loop);
  }
  function camera() {
    const p = S.p, topPad = 46 / S.scale;
    let cx = p.px + 8 - S.vw / 2, cy = p.py + 8 - (S.vh + topPad) / 2;
    cx = S.vw >= WPX ? (WPX - S.vw) / 2 : clamp(cx, 0, WPX - S.vw);
    cy = S.vh >= HPX ? (HPX - S.vh) / 2 : clamp(cy, -topPad, HPX - S.vh);
    S.camX = Math.round(cx); S.camY = Math.round(cy);
  }
  function render() {
    camera();
    const g = S.ctx, tm = S.tm / 1000, night = nightAt(S.t);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    g.fillStyle = "#0d0b16"; g.fillRect(0, 0, S.vw, S.vh);
    g.translate(-S.camX, -S.camY);
    g.drawImage(staticCv, 0, 0);
    // 물결
    withCtx(g, () => {
      for (const [x, y] of WATER) {
        const X = x * T, Y = y * T;
        for (let i = 0; i < 2; i++) {
          const ph = (tm * 0.6 + hash(x, y, i) * 5) % 3;
          if (ph < 1.6) { const yy = Y + 5 + ((hash(x, y, i + 9) * 7) | 0), xx = X + 2 + ((ph * 5) | 0) + ((hash(x, y, i + 4) * 4) | 0); R(xx, yy, 3 + ((ph * 2) | 0) % 2, 1, K.water[3]); }
        }
        if (((tm * 3 + hash(x, y, 7) * 20) | 0) % 9 === 0) P(X + 4 + ((hash(x, y, 8) * 8) | 0), Y + 6 + ((hash(x, y, 6) * 6) | 0), "#ffffff");
      }
      for (const d of S.ducks) {
        const x = Math.round(d.x), y = Math.round(d.y);
        R(x - 1, y + 5, 10, 1, K.water[2]); if ((tm * 2 + d.ph) % 2 < 1) R(d.vx > 0 ? x - 3 : x + 9, y + 4, 2, 1, K.water[3]);
        g.drawImage(d.vx > 0 ? DUCK.r : DUCK.l, x, y + Math.round(Math.sin(tm * 2 + d.ph) * 0.6));
      }
    });
    // 깊이 순서로 그릴 것들
    const items = [];
    const p = S.p;
    items.push({ y: p.py + 16, f: () => { withCtx(g, () => { const x = Math.round(p.px), y = Math.round(p.py) + 12, a = (Math.sin(tm * 4) + 1) / 2;
      const col = a > 0.5 ? "#ffe680" : "#f2c84a"; R(x + 3, y, 10, 1, col); R(x + 3, y + 4, 10, 1, col); R(x + 1, y + 1, 2, 1, col); R(x + 13, y + 1, 2, 1, col); R(x + 1, y + 3, 2, 1, col); R(x + 13, y + 3, 2, 1, col); P(x, y + 2, col); P(x + 15, y + 2, col); }); drawChar(g, p.spr, p.dir, p.moving, p.dist, p.px, p.py, S.tm, 0); } });
    for (const n of S.npcs) items.push({ y: n.py + 16, f: () => drawChar(g, n.spr, n.dir, n.moving, n.dist, n.px, n.py, S.tm, n.ph) });
    const cat = S.cat;
    items.push({ y: cat.py + 15, f: () => {
      const x = Math.round(cat.px + 2), y = Math.round(cat.py + 6);
      g.fillStyle = "rgba(18,12,40,0.3)"; g.fillRect(x + 2, y + 7, 9, 1);
      const spr = cat.moving ? CAT[cat.face][Math.floor(cat.dist / 4) % 2] : CAT["s" + cat.face][(tm % 2.4) < 0.4 ? 1 : 0];
      g.drawImage(spr, x, y);
      if (!cat.moving && Math.hypot(cat.px - p.px, cat.py - p.py) < 20) withCtx(g, () => { const hx = x + 5, hy = y - 6 - Math.round((tm * 2) % 2); P(hx, hy, K.red[2]); P(hx + 2, hy, K.red[2]); R(hx, hy + 1, 3, 1, K.red[2]); P(hx + 1, hy + 2, K.red[2]); });
    } });
    for (const b of S.birds) {
      if (b.state === "ground") items.push({ y: b.y + 5, f: () => { g.fillStyle = "rgba(18,12,40,0.3)"; g.fillRect(Math.round(b.x) + 1, Math.round(b.y) + 6, 5, 1); g.drawImage(BIRD[b.face][b.peck > 0 ? 1 : 0], Math.round(b.x), Math.round(b.y)); } });
    }
    for (const t of TREES) items.push({ y: t.y * T + 15, f: () => {
      const cvs = canopy[t.v][(t.x + t.y) & 1], X = t.x * T - 8, Y = t.y * T - 20;
      const sw = Math.round(Math.sin(tm * 1.3 + t.ph) * 1.1);
      g.drawImage(cvs, 0, 12, 32, 16, X, Y + 12, 32, 16);
      g.drawImage(cvs, 0, 0, 32, 12, X + sw, Y, 32, 12);
    } });
    for (const l of LAMPS) items.push({ y: l.y * T + 14, f: () => withCtx(g, () => {
      const X = l.x * T, Y = l.y * T;
      R(X + 6, Y - 14, 4, 26, INK); R(X + 7, Y - 13, 2, 25, K.metal[2]); R(X + 7, Y - 13, 1, 25, K.metal[3]);
      R(X + 3, Y - 19, 10, 6, INK); R(X + 4, Y - 18, 8, 3, K.metal[1]); R(X + 5, Y - 15, 6, 2, night > 0.1 ? "#fff2b0" : K.white[2]);
    }) });
    for (const car of S.cars) {
      const y = (13 + car.lane) * T + 1;
      items.push({ y: y + 14, f: () => { const spr = CARS[car.kind][car.dir > 0 ? "r" : "l"]; g.fillStyle = "rgba(18,12,40,0.35)"; g.fillRect(Math.round(car.x) + 2, y + 13, 22, 2); g.drawImage(spr, Math.round(car.x), y); } });
    }
    items.push({ y: 22 * T + 17, f: () => drawParkArch(g) });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.f();
    // 날아가는 비둘기
    for (const b of S.birds) if (b.state === "fly" || b.state === "land") g.drawImage(BIRD.fly[Math.floor(b.t * 10) % 2], Math.round(b.x), Math.round(b.y));

    // 시간대 색(곱하기)
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "multiply"; g.fillStyle = tintAt(S.t); g.fillRect(0, 0, S.vw, S.vh);
    g.globalCompositeOperation = "source-over";
    g.translate(-S.camX, -S.camY);
    // 불빛
    const eve = clamp((S.t - 0.6) / 0.15, 0, 1);
    if (eve > 0) {
      g.globalAlpha = eve;
      for (const w of WINDOWS) {
        if (!w.lit) continue;
        g.fillStyle = w.col || "#ffd47a"; g.fillRect(w.x, w.y, w.w, w.h);
        g.fillStyle = "#fff3c4"; g.fillRect(w.x, w.y, w.w, 1);
        if (w.h > 6) { g.fillStyle = "rgba(160,100,60,0.5)"; g.fillRect(w.x, w.y + w.h - 2, w.w, 2); }
      }
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = eve * 0.28;
      for (const w of WINDOWS) if (w.lit) { g.fillStyle = "#ffb050"; g.fillRect(w.x - 1, w.y + w.h + 1, w.w + 2, 4); }
      g.globalAlpha = 0.85 * night + 0.25 * eve;
      for (const l of LAMPS) g.drawImage(glowCv, l.x * T + 8 - 36, l.y * T + 4 - 22);
      g.globalAlpha = night;
      for (const car of S.cars) {
        const y = (13 + car.lane) * T + 4, fx = car.dir > 0 ? car.x + 24 : car.x;
        g.fillStyle = "rgba(255,230,160,0.35)";
        for (let i = 0; i < 18; i++) { const sp = 1 + (i >> 2); g.fillRect(Math.round(fx + car.dir * i) - (car.dir < 0 ? 1 : 0), y + 4 - sp, 1, sp * 2 + 1); }
      }
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      for (const l of LAMPS) { g.fillStyle = "#fff6cc"; g.fillRect(l.x * T + 5, l.y * T - 15, 6, 2); }
      g.globalAlpha = eve * 0.62; // 간판에 불이 들어옴
      for (const [sx, sy, sw, sh] of SIGNS) g.drawImage(staticCv, sx, sy, sw, sh, sx, sy, sw, sh);
      g.globalAlpha = 1;
    }
    g.globalAlpha = 1;
    // 목적지 표시 · 문 화살표
    withCtx(g, () => {
      if (S.target) {
        const X = S.target.x * T, Y = S.target.y * T, o = Math.round((tm * 4) % 2);
        const col = "#ffe680";
        for (const [cx2, cy2, sx, sy] of [[X - o, Y - o, 1, 1], [X + 15 + o, Y - o, -1, 1], [X - o, Y + 15 + o, 1, -1], [X + 15 + o, Y + 15 + o, -1, -1]]) {
          R(cx2 - (sx < 0 ? 3 : 0), cy2 - (sy < 0 ? 0 : 0), 4, 1, INK); R(cx2, cy2 - (sy < 0 ? 3 : 0), 1, 4, INK);
          R(cx2 - (sx < 0 ? 2 : 0) + (sx > 0 ? 0 : 0), cy2 + (sy > 0 ? 0 : 0), 3, 1, col); R(cx2, cy2 - (sy < 0 ? 2 : 0), 1, 3, col);
        }
      }
      const near = nearPlace();
      const show = new Set(); if (S.hover) show.add(S.hover); if (near) show.add(near.id);
      for (const id of show) {
        const doors = id === "park" ? PARK_GATE : (BLD.find((b) => b.id === id) || {}).doors; if (!doors) continue;
        if (doors.some((d) => d[0] === S.p.tx && d[1] === S.p.ty)) continue;
        const dx = doors.reduce((a, d) => a + d[0], 0) / doors.length * T + 8, dy = doors[0][1] * T + 3;
        const bob = Math.round(Math.sin(tm * 5) * 1.5), closed = S.disabled.has(id);
        const col = closed ? K.metal[3] : K.yellow[2];
        const ax = Math.round(dx), ay = Math.round(dy - 12 + bob);
        R(ax - 4, ay - 1, 9, 2, INK); R(ax - 3, ay, 7, 1, col);
        for (let j = 0; j < 4; j++) { R(ax - 4 + j, ay + 1 + j, 9 - j * 2, 1, INK); R(ax - 3 + j, ay + 1 + j, Math.max(1, 7 - j * 2), 1, col); }
      }
    });
    // 위쪽 이름표
    const label = topLabel();
    if (label !== S.lastLabel) { S.lastLabel = label; S.placeEl.innerHTML = label; }
  }
  function nearPlace() {
    const p = S.p;
    let best = null;
    const all = BLD.map((b) => ({ id: b.id, doors: b.doors })).concat([{ id: "park", doors: PARK_GATE }]);
    for (const q of all) for (const [x, y] of q.doors) { const d = Math.abs(x - p.tx) + Math.abs(y - p.ty); if (d <= 2 && (!best || d < best.d)) best = { id: q.id, d }; }
    return best;
  }
  function topLabel() {
    if (S.flash) return esc(S.flash.m);
    const id = S.hover || (nearPlace() || {}).id || (S.p && PL[idx(S.p.tx, S.p.ty)]);
    if (!id) return "동네 <small>" + todLabel(S.t) + "</small>";
    const extra = id === "home" ? (HOUSE_KO[S.housingId] || "") : "";
    const closed = S.disabled.has(id) ? "지금은 닫힘" : (DOOR[idx(S.p.tx, S.p.ty)] === id ? "들어가는 중" : "");
    return esc(placeName(id)) + (extra || closed ? " <small>" + esc([extra, closed].filter(Boolean).join(" · ")) + "</small>" : "");
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  const Town = {
    open, close, set,
    isOpen: () => !!S,
    places: Object.keys(PLACE_KO),
    // 테스트·디버그용: 지금 위치와 문 칸 목록
    _debug: () => S && { player: [S.p.tx, S.p.ty], moving: S.p.moving, doors: BLD.map((b) => [b.id, b.doors]).concat([["park", PARK_GATE]]), scale: S.scale, cam: [S.camX, S.camY] }
  };
  window.Town = Town;
})();
