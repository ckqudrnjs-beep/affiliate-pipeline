// ZERO TO EQUITY 사건 카드 그림: 128×80 작은 캔버스에 점 단위로 그리고 CSS 로 크게 늘려 보여 준다.
// window.drawCard(canvas, kind, t) / window.CARD_KINDS[kind] = { ko, color }
// 외부 그림 파일 없이 코드로만 그림(저작권 걱정 없음). 고정 배경은 종류별로 한 번만 그려 저장하고, 움직이는 부분만 매번 그린다.
(function () {
  const W = 128, H = 80, OL = "#14101c";
  let g = null;

  // ---------- 그리기 도구 ----------
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const P = (x, y, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); };
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbHex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const memo = new Map();
  function shade(hex, k) { const key = hex + "s" + k; let v = memo.get(key); if (!v) { v = rgbHex(hexRgb(hex).map((c) => c * k)); memo.set(key, v); } return v; }
  function mix(a, b, k) { const key = a + b + k; let v = memo.get(key); if (!v) { const A = hexRgb(a), B = hexRgb(b); v = rgbHex(A.map((c, i) => c + (B[i] - c) * k)); memo.set(key, v); } return v; }
  const lt = (c, k) => mix(c, "#ffffff", k);
  const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const bay = (x, y) => (B4[y & 3][x & 3] + 0.5) / 16;
  function hash(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function rng(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

  // 글자 지도 스프라이트: 1px 테두리·오른쪽/아래 그늘 자동 (scene.js 와 같은 방식)
  function spr(rows, pal, ox, oy, opt = {}) {
    const h = rows.length, w = rows[0].length;
    const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? rows[y][x] || "." : ".");
    if (opt.outline !== false) {
      const oc = opt.outline || OL;
      for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
        if (at(x, y) !== ".") continue;
        if (at(x - 1, y) !== "." || at(x + 1, y) !== "." || at(x, y - 1) !== "." || at(x, y + 1) !== ".") P(ox + x, oy + y, oc);
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (!ch || ch === "." || !pal[ch]) continue;
      const edge = at(x + 1, y) === "." || at(x, y + 1) === ".";
      P(ox + x, oy + y, edge && opt.shade !== false ? shade(pal[ch], 0.78) : pal[ch]);
    }
  }
  // 3단 명암 상자(테두리 포함)
  function box(x, y, w, h, c, o = {}) {
    if (o.outline !== false) R(x - 1, y - 1, w + 2, h + 2, o.outline || OL);
    R(x, y, w, h, c);
    R(x, y, w, 1, lt(c, 0.28)); R(x, y, 1, h, lt(c, 0.16));
    R(x, y + h - 1, w, 1, shade(c, 0.68)); R(x + w - 1, y + 1, 1, h - 1, shade(c, 0.68));
  }
  function dith(x, y, w, h, c, lvl) { // lvl 0~1
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (bay(xx, yy) < lvl) P(xx, yy, c);
  }
  function grad(x, y, w, h, cols) {
    const n = cols.length - 1;
    for (let yy = 0; yy < h; yy++) {
      const pos = (yy / (h - 1)) * n, i = Math.min(n - 1, Math.floor(pos)), fr = pos - i;
      const a = cols[i], b = cols[i + 1];
      if (fr < 0.06) { R(x, y + yy, w, 1, a); continue; }
      if (fr > 0.94) { R(x, y + yy, w, 1, b); continue; }
      R(x, y + yy, w, 1, a);
      for (let xx = x; xx < x + w; xx++) if (bay(xx, y + yy) < fr) P(xx, y + yy, b);
    }
  }
  function glow(cx, cy, rx, ry, c, str) {
    for (let y = Math.max(0, cy - ry | 0); y < Math.min(H, cy + ry); y++) for (let x = Math.max(0, cx - rx | 0); x < Math.min(W, cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 1 && (1 - d) * str > bay(x, y)) P(x, y, c);
    }
  }
  function line(x0, y0, x1, y1, c) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) { P(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  function sparkle(x, y, s, c = "#fffbe0") {
    if (s <= 0) return;
    P(x, y, c);
    if (s >= 2) { P(x - 1, y, c); P(x + 1, y, c); P(x, y - 1, c); P(x, y + 1, c); }
    if (s >= 3) { P(x - 2, y, mix(c, "#ffd45a", 0.5)); P(x + 2, y, mix(c, "#ffd45a", 0.5)); P(x, y - 2, mix(c, "#ffd45a", 0.5)); P(x, y + 2, mix(c, "#ffd45a", 0.5)); }
  }

  function disc(cx, cy, r, c) { for (let y = -Math.floor(r); y <= r; y++) { const w = Math.sqrt(Math.max(0, r * r - y * y)); R(Math.round(cx - w), cy + y, Math.round(w * 2) + 1, 1, c); } }
  function flower(x, y, c) { P(x, y - 1, c); P(x - 1, y, c); P(x + 1, y, c); P(x, y + 1, c); P(x, y, "#fff4a0"); }
  function floorBand(y, c) { R(0, y, W, H - y, c); R(0, y, W, 1, lt(c, 0.3)); R(0, y + 1, W, 1, shade(c, 0.6)); dith(0, y + 3, W, H - y - 3, shade(c, 0.75), 0.25); }
  function clock(cx, cy, t, spd = 1) {
    disc(cx, cy, 5, OL); disc(cx, cy, 4, "#f4f0e4"); P(cx, cy - 3, "#5a5060"); P(cx + 3, cy, "#5a5060"); P(cx, cy + 3, "#5a5060"); P(cx - 3, cy, "#5a5060");
    const a = (t / 1000) * spd * Math.PI / 2;
    line(cx, cy, cx + 2, cy - 1, "#2a2030"); line(cx, cy, cx + Math.round(Math.sin(a) * 3), cy - Math.round(Math.cos(a) * 3), "#c03040");
  }

  // ---------- 3×5 글자 ----------
  const FONT = {
    A: ".#.#.#####.##.#", B: "##.#.###.#.###.", C: ".###..#..#...##", D: "##.#.##.##.###.", E: "####..##.#..###", G: ".###..#.##.#.##",
    H: "#.##.#####.##.#", I: "###.#..#..#.###", K: "#.##.###.#.##.#", L: "#..#..#..#..###", M: "#######.##.##.#", N: "#.########.##.#",
    O: ".#.#.##.##.#.#.", P: "##.#.###.#..#..", R: "##.#.###.#.##.#", S: ".###...#...###.", T: "###.#..#..#..#.", U: "#.##.##.##.####",
    V: "#.##.##.##.#.#.", W: "#.##.########.#", X: "#.##.#.#.#.##.#", Y: "#.##.#.#..#..#.", 0: "####.##.##.####", 1: ".#.##..#..#.###",
    2: "##...#.#.#..###", 3: "##...#.#...###.", 4: "#.##.####..#..#", 5: "####..##...###.", 6: ".###..####.####", 7: "###..#.#..#..#.",
    8: "####.#####.####", 9: "####.####..###.", "!": ".#..#..#.....#.", "$": ".####..#..####.", "%": "#.#..#.#.#..#.#", "+": "....#.###.#....",
    "-": "......###......", ".": ".............#.", " ": "...............",
    F: "####..##.#..#..", J: "..#..#..##.#.#.", Q: ".#.#.##.###..##", Z: "###..#.#.#..###", "?": "##...#.#.....#.", ":": "....#.....#....", "/": "..#..#.#.#..#.."
  };
  function text(str, x, y, c, s = 1, sh) {
    for (let i = 0; i < str.length; i++) {
      const gl = FONT[str[i]] || FONT[" "];
      for (let k = 0; k < 15; k++) if (gl[k] === "#") {
        const gx = x + i * 4 * s + (k % 3) * s, gy = y + ((k / 3) | 0) * s;
        if (sh) R(gx + s, gy + s, s, s, sh);
        R(gx, gy, s, s, c);
      }
    }
  }
  const textW = (str, s = 1) => str.length * 4 * s - s;

  // ---------- 주인공(scene.js 의 BODY 지도) ----------
  const BODY = [
    "....HHHHH.....", "...HHHHHHH....", "..HHHHHHHHH...", "..HSSSSSSSH...", "..SSESSSESS...", "..SSSSSSSSS...", "...SSMMMSS....",
    "....SSSSS.....", "...TTTLTTTT...", "..TTTTLTTTTT..", ".TTTTTLTTTTTT.", ".TT.TTLTTT.TT.", ".TT.TTTTTT.TT.", ".SS.TTTTTT.SG.",
    "....BBBBBB....", "....BBBBBB....", "....BB..BB....", "....BB..BB....", "....BB..BB....", "...KKK..KKK..."
  ];
  const ME = { H: "#2d2420", S: "#f0c29b", T: "#e9e9ef", L: "#e9e9ef", B: "#3f5f92", K: "#3a3030", G: "#e9b78f" };
  const tmp = document.createElement("canvas"); tmp.width = 48; tmp.height = 48;
  const tctx = tmp.getContext("2d");
  // o: pal, mood(0~2), blink, eyes('closed'|'glasses'|'wide'), mouth('open'), armL/armR(down|up|out|front), noLegs, long, scale
  function person(x, y, o = {}) {
    if (o.scale === 2) {
      const sv = g; g = tctx; tctx.clearRect(0, 0, 48, 48);
      person(12, 10, Object.assign({}, o, { scale: 1 }));
      g = sv; g.drawImage(tmp, 0, 0, 48, 48, x - 24, y - 20, 96, 96);
      return;
    }
    const rows = BODY.map((r) => r.slice());
    const mood = o.mood === undefined ? 1 : o.mood;
    let mouth = mood === 0 ? ["...SSSSSSS....", "....SMMMS....."] : mood === 2 ? ["...SMSSSMS....", "....SMMMS....."] : ["...SSMMMSS....", "....SSSSS....."];
    if (o.mouth === "open") mouth = ["...SSMMMSS....", "....SMMMS....."];
    if (o.mouth === "grin") mouth = ["...MSSSSM....", "....MMMMM....."];
    rows[6] = mouth[0]; rows[7] = mouth[1];
    if (o.eyes === "glasses") rows[4] = "..SEEEEEEES...";
    else if (o.eyes === "closed") rows[4] = "..SMMSSSMMS...";
    else if (o.eyes === "wide") { rows[3] = "..HSESSSESH..."; }
    else if (o.blink) rows[4] = "..SSSSSSSSS...";
    const pal = Object.assign({}, ME, { E: "#1d1620", M: mood === 0 ? "#7a3b2e" : "#b5523f", W: "#f1f1f1" }, o.pal || {});
    if (o.eyes === "glasses") pal.E = "#08080e";
    const G = [];
    for (let r = 0; r < 19; r++) G.push(Array(22).fill("."));
    const put = (c, r, ch) => { const rr = r + 5, cc = c + 4; if (G[rr] && cc >= 0 && cc < 22) G[rr][cc] = ch; };
    for (let r = 0; r < 14; r++) for (let c = 0; c < 14; c++) if (rows[r][c] !== ".") put(c, r, rows[r][c]);
    if (o.long) for (let r = 2; r <= 9; r++) { put(1, r, "H"); put(11, r, "H"); if (r >= 4 && r <= 8) { put(2, r, "H"); put(10, r, "H"); } }
    const clearArm = (s) => { for (const r of [11, 12, 13]) for (const c of s === "L" ? [1, 2] : [11, 12]) put(c, r, "."); };
    const arm = (s, k) => {
      if (!k || k === "down") return;
      clearArm(s);
      if (k === "up") {
        const cols = s === "L" ? [0, 1] : [12, 13];
        for (let r = 2; r <= 9; r++) for (const c of cols) put(c, r, "T");
        for (const r of [0, 1]) for (const c of cols) put(c, r, "S");
      } else if (k === "out") {
        if (s === "R") { for (let c = 12; c <= 15; c++) { put(c, 10, "T"); put(c, 11, "T"); } for (const c of [16, 17]) { put(c, 10, "S"); put(c, 11, "S"); } }
        else { for (let c = -2; c <= 1; c++) { put(c, 10, "T"); put(c, 11, "T"); } for (const c of [-4, -3]) { put(c, 10, "S"); put(c, 11, "S"); } }
      } else if (k === "front") {
        if (s === "L") { put(1, 11, "T"); put(2, 11, "T"); put(2, 12, "T"); put(3, 12, "T"); for (let c = 3; c <= 6; c++) put(c, 13, "S"); }
        else { put(11, 11, "T"); put(12, 11, "T"); put(10, 12, "T"); put(11, 12, "T"); for (let c = 7; c <= 10; c++) put(c, 13, "S"); }
      }
    };
    arm("L", o.armL); arm("R", o.armR);
    if (!o.noLegs) spr(rows.slice(14), pal, x, y + 14);
    spr(G.map((r) => r.join("")), pal, x - 4, y - 5);
  }

  // 2배 크기로 그리기: fn(ox, oy) 안에서 그린 것을 (x, y) 기준으로 두 배로 늘린다
  const big = document.createElement("canvas"); big.width = 72; big.height = 60;
  const bctx = big.getContext("2d");
  function at2(x, y, fn) {
    const sv = g; g = bctx; bctx.clearRect(0, 0, 72, 60);
    fn(28, 18);
    g = sv; g.drawImage(big, 0, 0, 72, 60, x - 56, y - 36, 144, 120);
  }

  // ---------- 공통 소품 ----------
  const GOLD = { L: "#fff0a0", Y: "#f5c542", D: "#c48a1a" };
  const COIN = ["..LLL..", ".LYYYY.", "LYYDYYY", "LYDLYYD", "LYYDYYD", ".YYYYD.", "..DDD.."];
  const coin = (x, y) => spr(COIN, GOLD, x, y, { shade: false });
  function coinStack(x, y, n) { // y = 바닥
    for (let i = 0; i < n; i++) { const yy = y - i * 2; R(x - 1, yy - 2, 10, 4, OL); R(x, yy - 1, 8, 1, "#ffe27a"); R(x, yy, 8, 1, "#b5821a"); P(x + 2, yy, "#e0a830"); P(x + 5, yy, "#e0a830"); }
    const ty = y - n * 2 - 1;
    spr([".LLLLLL.", "LYYYYYYD", ".DDDDDD."], GOLD, x, ty - 1, { shade: false });
  }
  const HEART = [".RR.RR.", "RLRRRRR", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."];
  const heart = (x, y, c = "#ff4d7a") => spr(HEART, { R: c, L: lt(c, 0.7) }, x, y, { shade: false });
  function steam(x, y, t, c = "#e8e4f0") {
    const f = (t / 250) | 0;
    for (let i = 0; i < 3; i++) { const k = (f + i) % 3; P(x + ((i + f) % 2), y - i * 2 - k, i === 2 ? mix(c, "#000000", 0.3) : c); }
  }
  function mug(x, y, c) { spr(["MMMMM..", "MLLLMHH", "MMMMM.H", "MMMMMHH", ".MMM..."], { M: c, L: "#5a2e14", H: c }, x, y); }
  function bill(x, y, w, h) { box(x, y, w, h, "#6fbf5f"); R(x + 2, y + 2, w - 4, h - 4, "#5aa64c"); R(x + (w >> 1) - 2, y + 2, 4, h - 4, "#cfe8b0"); P(x + 3, y + 3, "#2f6a2f"); }
  function billStack(x, y, w, n) {
    for (let i = 0; i < n; i++) { const yy = y - i * 3; R(x - 1, yy - 1, w + 2, 5, OL); R(x, yy, w, 3, "#6fbf5f"); R(x, yy, w, 1, "#a8e08a"); R(x, yy + 2, w, 1, "#3f8a3f"); R(x + (w >> 1) - 2, yy, 4, 3, "#e8dca8"); }
  }

  // ---------- 장면 ----------
  const S = {};

  S.money = {
    bg() {
      grad(0, 0, W, H, ["#0c2219", "#1a4029", "#2f5a2c"]);
      glow(64, 36, 70, 44, "#3f6a30", 0.9); glow(64, 38, 44, 28, "#8a8a36", 0.7); glow(64, 40, 24, 16, "#e0bc52", 0.55);
      for (let a = 0; a < 12; a++) { const an = a * Math.PI / 6 + 0.2; for (let r = 18; r < 70; r += 1) if (bay(r, a) < 0.35) P(64 + Math.cos(an) * r, 38 + Math.sin(an) * r * 0.62, "#4c7a34"); }
      R(0, 63, W, 17, "#3a2414"); R(0, 63, W, 1, "#8a5a30"); R(0, 64, W, 1, "#6a4426"); R(0, 70, W, 1, "#2a180c"); R(0, 76, W, 1, "#2a180c");
      dith(0, 65, W, 15, "#2a180c", 0.18);
      billStack(10, 58, 24, 5); billStack(94, 58, 24, 7);
      coinStack(36, 61, 3); coinStack(84, 61, 5);
      bill(47, 26, 15, 16); bill(58, 23, 15, 18); bill(69, 28, 13, 14);
      // 지갑
      R(41, 37, 46, 27, OL); R(42, 38, 44, 25, "#7a4a2a"); R(42, 38, 44, 1, "#b07a44"); R(42, 39, 1, 24, "#94603a");
      R(42, 60, 44, 3, "#52301a"); R(85, 39, 1, 24, "#52301a");
      for (let x = 44; x < 84; x += 2) { P(x, 40, "#c89a6a"); P(x, 58, "#a87a4a"); }
      R(60, 44, 27, 12, OL); R(61, 45, 26, 10, "#94603a"); R(61, 45, 26, 1, "#c08850"); R(61, 54, 26, 1, "#5a341c");
      spr([".LL.", "LYYD", "LYYD", ".DD."], GOLD, 64, 47, { shade: false });
      coin(28, 64); coin(97, 66); coin(16, 68);
    },
    fg(t) {
      const f = (t / 125) | 0;
      const SP = [[24, 22], [102, 20], [40, 14], [88, 34], [20, 46], [110, 44]];
      SP.forEach(([x, y], i) => sparkle(x, y, [0, 1, 2, 3, 2, 1, 0, 0][(f + i * 3) % 8]));
      const fw = [7, 5, 3, 1, 3, 5][(f >> 1) % 6], cy = 8 + ((f >> 2) % 2);
      if (fw === 7) coin(61, cy);
      else if (fw === 1) spr(["L", "Y", "Y", "Y", "Y", "Y", "D"], GOLD, 64, cy, { shade: false });
      else spr(Array.from({ length: 7 }, (_, r) => (r === 0 ? "." + "L".repeat(fw - 2) + "." : r === 6 ? "." + "D".repeat(fw - 2) + "." : "L" + "Y".repeat(fw - 2) + "D")), GOLD, 64 - (fw >> 1), cy, { shade: false });
    }
  };

  S.scam = {
    bg() {
      grad(0, 0, W, H, ["#0c0814", "#1c1026", "#2c1430"]);
      for (let y = 2; y < 64; y += 5) { R(0, y, W, 1, "#100816"); const off = (y / 5) % 2 ? 0 : 6; for (let x = off; x < W; x += 12) R(x, y + 1, 1, 4, "#100816"); }
      dith(0, 0, W, 64, "#3a1c2e", 0.12);
      glow(104, 18, 46, 34, "#4a0e1c", 0.9); glow(104, 18, 24, 18, "#8a1a2a", 0.6);
      // 벽 전단지
      box(6, 10, 20, 26, "#e8e0c8"); text("100", 9, 13, "#d02030"); text("%", 21, 13, "#d02030");
      R(9, 21, 14, 1, "#8a8070"); R(9, 24, 12, 1, "#8a8070"); R(9, 27, 14, 1, "#8a8070"); text("$$", 13, 30, "#2a8a3a");
      P(25, 35, "#0c0814"); P(24, 35, "#0c0814"); P(25, 34, "#0c0814");
      box(30, 16, 14, 18, "#e8d070"); text("!!!", 31, 19, "#d02030"); R(32, 26, 10, 1, "#9a8040"); R(32, 29, 8, 1, "#9a8040");
      box(100, 34, 14, 16, "#b8c8e0"); R(102, 37, 10, 1, "#5a6a8a"); R(102, 40, 8, 1, "#5a6a8a"); text("$", 105, 43, "#d02030");
      R(0, 66, W, 14, "#120c16"); R(0, 66, W, 1, "#3a2434");
      dith(10, 70, 40, 6, "#5a1020", 0.25); dith(70, 72, 30, 5, "#3a0c18", 0.3);
    },
    fg(t) {
      const f = (t / 125) | 0;
      at2(54, 26, (x, y) => {
      person(x, y, { mood: 2, eyes: "glasses", mouth: "grin", armR: "up", armL: "out", pal: { H: "#1a1214", S: "#d9a77f", T: "#6b5a3a", L: "#3a2a20", B: "#2a2430", K: "#141014" } });
      spr(["...AAAAA...", "..AAAAAAA..", "..BBBBBBB..", "AAAAAAAAAAA"], { A: "#2a2230", B: "#8a1a2a" }, x + 1, y - 3, { shade: false });
      // 휴대폰(빛이 깜빡임)
      box(x + 12, y - 9, 5, 8, "#20202c");
      R(x + 13, y - 8, 3, 5, f % 4 < 2 ? "#5af0a8" : "#3ac0e0");
      // 내미는 전단
      box(x - 21, y + 3, 17, 15, "#f4ecd0");
      text("100%", x - 20, y + 5, "#d02030");
      text("$$$", x - 18, y + 11, "#2a8a3a");
      });
      // 빨간 경고 삼각형
      const on = f % 6 < 4;
      if (f % 4 < 2) dith(72, 4, 18, 18, "#2a8a7a", 0.18);
      if (on) glow(112, 14, 16, 14, "#d02030", 0.5);
      spr(["......R......", ".....RRR.....", ".....RRR.....", "....RRWRR....", "....RRWRR....", "...RRRWRRR...", "...RRRWRRR...", "..RRRRRRRRR..", "..RRRRWRRRR..", ".RRRRRRRRRRR.", "RRRRRRRRRRRRR"],
        { R: on ? "#ff3b3b" : "#9a1a22", W: on ? "#fff4d0" : "#d0a080" }, 106, 7, { shade: false });
    }
  };

  const CODE = [[0, 5, "#ff79c6", 8], [2, 4, "#8be9fd", 12], [4, 7, "#50fa7b", 6], [4, 3, "#f1fa8c", 14], [2, 2, "#ff79c6", 0], [2, 6, "#bd93f9", 10],
    [4, 4, "#8be9fd", 16], [6, 5, "#50fa7b", 8], [4, 2, "#ff79c6", 0], [0, 8, "#6272a4", 18], [0, 5, "#ff79c6", 10], [2, 9, "#f1fa8c", 9]];
  S.tech = {
    bg() {
      grad(0, 0, W, H, ["#060a18", "#0b142e", "#121d40"]);
      glow(14, 34, 26, 40, "#0c2e4e", 0.9); glow(114, 34, 26, 40, "#0c2e4e", 0.9); glow(64, 34, 44, 30, "#10304a", 0.7);
      for (const rx of [3, 103]) {
        R(rx - 1, 5, 24, 58, OL); R(rx, 6, 22, 56, "#1a1e2e"); R(rx, 6, 22, 1, "#3a4260");
        for (let k = 0; k < 9; k++) { const uy = 8 + k * 6; R(rx + 2, uy, 18, 5, "#262c42"); R(rx + 2, uy, 18, 1, "#3a4260"); R(rx + 2, uy + 4, 18, 1, "#141826"); for (let vx = rx + 10; vx < rx + 19; vx += 2) P(vx, uy + 2, "#101420"); }
      }
      R(0, 61, W, 19, "#1c2033"); R(0, 61, W, 1, "#3e4668"); R(0, 62, W, 1, "#2a3050"); dith(0, 66, W, 14, "#141828", 0.3);
      glow(64, 62, 46, 6, "#20456a", 0.7);
      // 노트북
      R(33, 11, 62, 43, OL); R(34, 12, 60, 41, "#2e3346"); R(34, 12, 60, 1, "#4c5470"); R(34, 12, 1, 41, "#3c4260"); R(93, 13, 1, 40, "#1e2232");
      R(37, 15, 54, 35, "#0a1420"); R(37, 15, 54, 1, OL);
      P(63, 13, "#5a6488");
      R(27, 53, 74, 8, OL); R(28, 54, 72, 6, "#9aa4b8"); R(28, 54, 72, 1, "#d0d8e8"); R(28, 59, 72, 1, "#5a6478"); R(99, 55, 1, 4, "#6a7488");
      for (let kx = 32; kx < 96; kx += 3) { P(kx, 55, "#6a7488"); P(kx + 1, 55, "#6a7488"); P(kx, 57, "#6a7488"); P(kx + 1, 57, "#6a7488"); }
      R(56, 58, 16, 1, "#7a8498");
      mug(104, 55, "#c84a4a");
    },
    fg(t) {
      const f = (t / 125) | 0, s = ((t / 700) | 0) % CODE.length;
      for (let i = 0; i < 10; i++) {
        const [ind, a, c, b] = CODE[(s + i) % CODE.length], yy = 18 + i * 3;
        P(39, yy, "#2a3a5a"); P(40, yy, "#2a3a5a");
        R(43 + ind * 2, yy, a * 2, 1, c);
        if (b) R(43 + ind * 2 + a * 2 + 2, yy, Math.min(b * 2, 44 - ind * 2 - a * 2), 1, "#c8d0e0");
      }
      if (f % 6 < 3) R(43, 48, 3, 1, "#f8f8f2");
      // 서버 불빛
      for (const [ri, rx] of [[0, 3], [1, 103]]) for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) {
        const h = hash(ri * 31 + k * 7 + j, (f >> 1) + k * j);
        const c = h < 0.45 ? (j === 2 ? "#ffb84a" : "#4af0a0") : h < 0.6 ? "#4ad8ff" : "#1c3a2c";
        P(rx + 3 + j * 2, 10 + k * 6, c);
      }
      steam(106, 53, t);
    }
  };

  S.media = {
    bg() {
      grad(0, 0, W, H, ["#1a0a26", "#44164a", "#7e2a66"]);
      glow(64, 40, 64, 44, "#9a3a7a", 0.6); glow(64, 40, 34, 30, "#c25a92", 0.4);
      const r = rng(7);
      for (let i = 0; i < 9; i++) { const bx = r() * W, by = r() * H, br = 3 + r() * 5; glow(bx, by, br, br, i % 2 ? "#e07ab0" : "#f0a0c8", 0.8); }
      // 폰
      R(39, 3, 50, 76, OL); R(40, 4, 48, 74, "#1c1a26"); R(40, 4, 48, 1, "#4a4660"); R(40, 4, 1, 74, "#3a3650"); R(87, 5, 1, 73, "#0e0c14");
      R(43, 9, 42, 62, OL);
      const sc = ["#ffe0e8", "#ffc4d6", "#f6a4c0"];
      g.save(); g.beginPath(); g.rect(44, 10, 40, 60); g.clip(); grad(44, 10, 40, 60, sc); glow(64, 30, 20, 16, "#fff0f4", 0.6); g.restore();
      R(58, 6, 12, 1, "#3a3650"); P(71, 6, "#4a8af0");
      R(58, 74, 12, 1, "#5a5670");
      // 손
      spr(["..SSSS", ".SSSSS", "SSSSSS", "SSSSS."], { S: "#f0c29b" }, 34, 52);
      spr(["SSSS..", "SSSSS.", "SSSSSS", ".SSSSS"], { S: "#f0c29b" }, 88, 50);
    },
    fg(t) {
      const f = (t / 125) | 0, blink = t % 3000 < 150;
      g.save(); g.beginPath(); g.rect(44, 10, 40, 60); g.clip();
      person(50, 30, { scale: 2, mood: 2, blink, armR: "up" });
      g.restore();
      // 화면 UI
      for (const [cx, cy, dx, dy] of [[46, 12, 1, 1], [81, 12, -1, 1], [46, 67, 1, -1], [81, 67, -1, -1]]) { R(cx, cy, 1, 1, "#ffffff"); P(cx + dx, cy, "#ffffff"); P(cx + dx * 2, cy, "#ffffff"); P(cx, cy + dy, "#ffffff"); P(cx, cy + dy * 2, "#ffffff"); }
      R(48, 13, 19, 7, "#2a1020");
      if (f % 8 < 5) spr([".RR.", "RRRR", "RRRR", ".RR."], { R: "#ff2a3a" }, 49, 14, { outline: false, shade: false });
      text("REC", 54, 14, "#ffffff");
      R(73, 14, 7, 4, "#2a1020"); R(74, 15, 4, 2, "#5af08a"); P(80, 15, "#2a1020"); P(80, 16, "#2a1020");
      // 하트가 떠오름
      for (let i = 0; i < 6; i++) {
        const sp = 0.018 + (i % 3) * 0.004, yy = 78 - ((t * sp + i * 15) % 74);
        const xx = (i % 2 ? 96 : 12) + ((i * 7) % 14) + Math.round(Math.sin(t / 300 + i) * 2);
        heart(xx, yy, ["#ff4d7a", "#ff7aa8", "#ff2a5a"][i % 3]);
      }
      text("+99", 96, 4, "#ffffff", 1, "#5a1030");
    }
  };

  const ECG = [0, 0, 0, 0, 0, 1, 0, -1, -6, 5, 2, 0, 0, 0, -1, -2, -1, 0, 0, 0, 0, 0];
  S.health = {
    bg() {
      grad(0, 0, W, H, ["#12242a", "#1c363c", "#284a4e"]);
      for (let y = 6; y < 62; y += 8) R(0, y, W, 1, "#1a3036");
      for (let x = 0; x < W; x += 16) R(x, 0, 1, 62, "#1a3036");
      glow(110, 22, 30, 22, "#1e5a44", 0.8);
      R(0, 62, W, 18, "#1a2a2e"); R(0, 62, W, 1, "#3a5458");
      for (let x = 0; x < W; x += 8) for (let y = 63; y < H; y += 4) if (((x >> 3) + (y >> 2)) % 2) R(x, y, 8, 4, "#203236");
      // 링거
      R(9, 4, 2, 58, OL); R(10, 4, 1, 58, "#a8b4bc"); R(6, 4, 9, 1, "#a8b4bc");
      box(5, 6, 9, 12, "#b8e0f0"); R(6, 11, 7, 6, "#8ac8e8"); R(9, 18, 1, 6, "#d0e8f0");
      line(9, 24, 24, 46, "#c8dce8");
      // 침대
      box(14, 34, 4, 30, "#c8d0d8"); box(86, 44, 4, 20, "#c8d0d8");
      R(17, 47, 70, 10, OL); R(18, 48, 68, 8, "#e8eef2"); R(18, 55, 68, 1, "#b0bcc4");
      R(17, 57, 70, 4, OL); R(18, 58, 68, 2, "#8a96a0");
      box(19, 41, 18, 8, "#f8fbfc");
      R(33, 43, 54, 14, OL); R(34, 44, 52, 12, "#7fa8d0"); R(34, 44, 52, 1, "#b0d0ec"); R(34, 46, 52, 1, "#e8f2fa"); R(34, 55, 52, 1, "#5a80a8");
      for (let x = 44; x < 84; x += 10) { line(x, 48, x + 4, 54, "#6a92bc"); }
      for (const wx of [20, 80]) { R(wx, 61, 4, 3, OL); R(wx + 1, 62, 2, 1, "#5a6470"); }
      // 심전도 모니터
      R(110, 34, 2, 28, OL); R(110, 34, 1, 28, "#7a8a94"); box(103, 60, 16, 2, "#7a8a94");
      R(95, 9, 30, 26, OL); R(96, 10, 28, 24, "#2a3238"); R(96, 10, 28, 1, "#4a5660");
      R(98, 12, 24, 14, "#03140c"); for (let x = 98; x < 122; x += 4) for (let y = 12; y < 26; y += 4) P(x, y, "#0a2a1a");
      text("72", 99, 28, "#5af08a");
    },
    fg(t) {
      const f = (t / 125) | 0, off = f % ECG.length;
      for (let i = 0; i < 24; i++) {
        const k = (i + off) % ECG.length, v = ECG[k], v2 = ECG[(k + 1) % ECG.length];
        const c = i > 20 ? "#d0ffe0" : i > 14 ? "#5af08a" : "#2a9a5a";
        P(98 + i, 19 + v, c); if (Math.abs(v2 - v) > 1) for (let yy = Math.min(v, v2); yy <= Math.max(v, v2); yy++) P(98 + i, 19 + yy, c);
      }
      const beat = (f % ECG.length) < 3;
      spr(beat ? [".RR.RR.", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."] : ["RR.RR", "RRRRR", ".RRR.", "..R.."], { R: "#ff4a5a" }, beat ? 110 : 111, 28, { outline: false, shade: false });
      // 누운 주인공 머리
      const blink = t % 4000 < 150;
      spr(["..HHHHH..", ".HHHHHHH.", "HHHHHHHHH", "HSSSSSSSH", blink ? "SSSSSSSSS" : "SMMSSSMMS", "SSSSSSSSS", ".SSSMSSS.", "..SSSSS.."],
        { H: "#2d2420", S: "#e8c2a0", M: "#7a3b2e" }, 23, 35);
      R(23, 43, 11, 1, "#7fa8d0");
      const z = (f >> 2) % 3;
      if (z > 0) text("Z", 36, 30 - z, "#cfe0f0");
    }
  };

  S.people = {
    bg() {
      grad(0, 0, W, H, ["#2a1410", "#4a2418", "#6e3a1e"]);
      glow(64, 16, 70, 44, "#8a4a24", 0.8); glow(64, 16, 36, 24, "#c8743a", 0.6); glow(64, 14, 14, 10, "#ffc070", 0.6);
      // 창문
      R(7, 8, 30, 24, OL); R(8, 9, 28, 22, "#7a4a2a"); R(10, 11, 24, 18, "#1a1a3a"); grad(10, 11, 24, 18, ["#1a1a3a", "#2a2a5a"]);
      R(21, 11, 2, 18, "#7a4a2a"); R(10, 19, 24, 2, "#7a4a2a"); P(13, 13, "#fff4c0"); P(29, 15, "#fff4c0"); P(16, 24, "#d0d8ff");
      // 액자
      box(94, 12, 22, 17, "#c8903a"); R(97, 15, 16, 11, "#f0e0c0"); spr(["H..H", "S..S"], { H: "#3a2a20", S: "#f0c29b" }, 101, 19, { outline: false });
      R(100, 23, 4, 2, "#5a8ad0"); R(106, 23, 4, 2, "#e8706a");
      // 전등
      R(63, 0, 2, 7, "#2a1a14"); spr(["...SSSS...", "..SSSSSS..", ".SSSSSSSS.", "SSSSSSSSSS"], { S: "#e8a040" }, 59, 7); R(62, 11, 4, 1, "#fff4c0");
      // 식탁
      R(0, 59, W, 21, OL); R(0, 60, W, 20, "#5a3218"); R(0, 60, W, 1, "#a06a34"); R(0, 61, W, 2, "#7a4824"); R(0, 64, W, 1, "#2a160a"); dith(0, 65, W, 15, "#3a1e0e", 0.35);
      for (let x = 10; x < W; x += 28) R(x, 61, 8, 1, "#8a5a2c");
      mug(50, 55, "#e8e0d0"); mug(70, 55, "#6aa8d8");
      R(4, 57, 16, 3, OL); R(5, 57, 14, 2, "#f0e8d8"); spr(["CC.CC", "CCCCC"], { C: "#d89a4a" }, 8, 55, { outline: false });
    },
    fg(t) {
      const blink = t % 3600 < 150, blink2 = (t + 1300) % 4100 < 150;
      person(22, 32, { scale: 2, mood: 2, blink, noLegs: true, armR: "front" });
      person(78, 32, { scale: 2, mood: 2, blink: blink2, noLegs: true, long: true, armL: "front", pal: { H: "#7a3e22", S: "#f3c6a0", T: "#e8706a", L: "#e8706a" } });
      const b = ((t / 500) | 0) % 2;
      heart(61, 26 - b, "#ff5a7a");
      if (b) { sparkle(57, 24, 2); sparkle(71, 30, 2); } else sparkle(66, 21, 1);
      steam(52, 52, t); steam(72, 52, t + 300);
    }
  };

  const GD = { L: "#ffe8a0", M: "#e0b050", D: "#a07020" };
  S.legal = {
    bg() {
      grad(0, 0, W, H, ["#120804", "#22120a", "#3a2212"]);
      for (let x = 0; x < W; x += 16) { R(x, 0, 1, 66, "#1a0c06"); R(x + 1, 0, 1, 66, "#4a2c18"); R(x + 3, 6, 10, 26, "#2c180c"); R(x + 3, 6, 10, 1, "#1a0c06"); R(x + 3, 31, 10, 1, "#4a2c18"); }
      R(0, 0, W, 4, "#4a2a14"); R(0, 4, W, 1, "#1a0c06");
      glow(64, 30, 46, 32, "#6a4416", 0.85); glow(64, 26, 24, 18, "#a8782a", 0.5);
      R(0, 64, W, 16, OL); R(0, 65, W, 15, "#2a160c"); R(0, 65, W, 1, "#6a4024"); dith(0, 67, W, 13, "#1a0c06", 0.3);
      // 저울 기둥·받침
      R(62, 12, 5, 42, OL); R(63, 12, 3, 41, GD.M); R(63, 12, 1, 41, GD.L); R(65, 12, 1, 41, GD.D);
      spr(["..LL..", ".LMMD.", ".MMMD.", "..DD.."], GD, 61, 7);
      spr(["....LLLLLL....", "...LMMMMMMD...", "LLLMMMMMMMMDDD", "MMMMMMMMMMMMMD", "DDDDDDDDDDDDDD"], GD, 58, 53);
      // 서류 더미
      for (let i = 0; i < 3; i++) { box(6 + i * 2, 46 - i * 4, 24, 16, i === 2 ? "#f4eedc" : "#d8d0b8"); }
      for (let k = 0; k < 4; k++) R(13, 41 + k * 3, 14 - (k % 2) * 4, 1, "#8a8070");
      spr([".RR.", "RRRR", "RRRR", ".RR."], { R: "#c0202a" }, 24, 50);
      // 받침 나무
      box(92, 62, 28, 5, "#7a4424");
    },
    fg(t) {
      const f = (t / 125) | 0, k = [0, 1, 1, 0, -1, -1][(f >> 2) % 6];
      line(40, 17 + k, 88, 17 - k, GD.M); line(40, 16 + k, 88, 16 - k, GD.L); line(40, 18 + k, 88, 18 - k, GD.D);
      spr(["LL", "DD"], GD, 63, 15);
      const pan = (cx, cy, load) => {
        line(cx, cy - 16, cx - 7, cy, "#c8a060"); line(cx, cy - 16, cx + 7, cy, "#c8a060");
        if (load === "coin") { coin(cx - 3, cy - 6); }
        else { box(cx - 4, cy - 6, 8, 6, "#f4eedc"); R(cx - 3, cy - 4, 5, 1, "#8a8070"); }
        spr(["DMMMMMMMMMMMMMD", ".LMMMMMMMMMMMD.", "..DDDDDDDDDDD.."], GD, cx - 7, cy);
      };
      pan(40, 33 + k, "coin"); pan(88, 33 - k, "doc");
      // 의사봉
      const down = (f % 8) >= 6;
      if (down) {
        R(108, 59, 18, 2, OL); R(108, 59, 18, 1, "#a06a3a");
        box(96, 53, 12, 8, "#7a3e1e"); R(98, 53, 2, 8, "#c8903a"); R(104, 53, 2, 8, "#c8903a");
        for (const [x, y] of [[92, 52], [90, 57], [110, 54], [94, 48]]) sparkle(x, y, 2, "#fff4c0");
      } else {
        for (let i = -1; i <= 2; i++) line(103 + i, 44, 121 + i, 58, OL);
        line(104, 44, 121, 57, "#c0844a"); line(105, 44, 122, 57, "#8a5428");
        box(96, 36, 12, 8, "#7a3e1e"); R(98, 36, 2, 8, "#c8903a"); R(104, 36, 2, 8, "#c8903a");
      }
    }
  };

  const CAND = [56, 52, 54, 47, 49, 43, 39, 41, 33, 29, 31, 21];
  S.invest = {
    bg() {
      grad(0, 0, W, H, ["#06101e", "#0b1a2e", "#10243e"]);
      for (let y = 6; y < 62; y += 8) for (let x = 0; x < W; x += 2) P(x, y, "#16304a");
      for (let x = 4; x < W; x += 12) for (let y = 0; y < 62; y += 2) P(x, y, "#132a42");
      glow(100, 20, 40, 26, "#0e3a2a", 0.8);
      let pc = 60;
      for (let i = 0; i < CAND.length - 1; i++) {
        const c = CAND[i], x = 8 + i * 8, up = c < pc, top = Math.min(c, pc), bot = Math.max(c, pc);
        const col = up ? "#3ad870" : "#e8484a";
        R(x + 1, top - 3, 1, bot - top + 7, shade(col, 0.7));
        R(x - 1, top - 1, 5, bot - top + 3, OL); R(x, top, 3, bot - top + 1, col); R(x, top, 1, bot - top + 1, lt(col, 0.35));
        pc = c;
      }
      for (let i = 0; i < CAND.length - 1; i++) line(9 + i * 8, CAND[i] - 1, 17 + i * 8, CAND[i + 1] - 1, "#9affb8");
      // 책상
      R(0, 62, W, 18, OL); R(0, 63, W, 17, "#1e1a2a"); R(0, 63, W, 1, "#3e3a56"); dith(0, 66, W, 14, "#141020", 0.3);
      coinStack(8, 70, 4); coinStack(20, 72, 2); coin(30, 66);
      // 서류가방
      R(98, 46, 10, 2, OL); R(97, 47, 2, 5, OL); R(107, 47, 2, 5, OL); R(99, 47, 8, 1, "#6a3a1c");
      box(86, 51, 34, 22, "#8a5228"); R(86, 60, 34, 2, "#5a3016"); box(94, 58, 5, 5, "#f5c542"); box(107, 58, 5, 5, "#f5c542");
    },
    fg(t) {
      const f = (t / 125) | 0, last = CAND[CAND.length - 1] - (f % 4 < 2 ? 0 : 2), pc = CAND[CAND.length - 2], x = 8 + (CAND.length - 1) * 8;
      R(x + 1, last - 3, 1, pc - last + 6, "#2a9a50");
      R(x - 1, last - 1, 5, pc - last + 3, OL); R(x, last, 3, pc - last + 1, "#5affa0"); R(x, last, 1, pc - last + 1, "#c8ffe0");
      line(x - 7, pc - 1, x + 1, last - 1, "#9affb8");
      const ay = 4 + ((f >> 2) % 2);
      spr(["....G....", "...GGG...", "..GGGGG..", ".GGGGGGG.", "GGGGGGGGG", "...GGG...", "...GGG...", "...GGG..."], { G: "#4af080" }, 110, ay);
      sparkle(114, ay - 3, [0, 1, 2, 3, 2, 1][f % 6]);
      sparkle(36, 64, [3, 2, 1, 0, 0, 0, 0, 0][(f + 4) % 8]);
    }
  };

  S.work = {
    bg() {
      grad(0, 0, W, H, ["#2a1a3a", "#8a3a4a", "#f09048"]);
      glow(98, 52, 26, 18, "#ffc070", 0.9); glow(98, 54, 12, 8, "#fff0b0", 0.9);
      // 건물 실루엣·비계
      const r = rng(3);
      for (let x = 30; x < W; x += 14) { const h = 14 + r() * 22; R(x, 64 - h, 12, h, "#3a1e30"); for (let yy = 64 - h + 3; yy < 62; yy += 5) for (let xx = x + 2; xx < x + 11; xx += 4) if (r() < 0.4) R(xx, yy, 2, 2, "#e8a050"); }
      for (let x = 84; x < 114; x += 6) R(x, 34, 1, 30, "#5a3a30"); for (let y = 34; y < 64; y += 6) R(84, y, 30, 1, "#5a3a30");
      // 크레인
      R(18, 10, 5, 54, "#1a1222"); for (let y = 12; y < 64; y += 4) { P(19, y, "#3a2a3a"); P(21, y + 2, "#3a2a3a"); }
      R(8, 9, 90, 3, "#1a1222"); for (let x = 24; x < 96; x += 4) P(x, 10, "#3a2a3a");
      R(14, 4, 10, 6, "#1a1222"); R(17, 13, 6, 5, "#1a1222"); P(19, 15, "#f0c060");
      // 땅
      R(0, 64, W, 16, "#4a3020"); R(0, 64, W, 1, "#7a5030"); dith(0, 66, W, 14, "#3a2416", 0.3); dith(0, 68, W, 12, "#6a4a30", 0.08);
      // 고깔
      for (const cx of [10, 112]) spr(["...O...", "..OOO..", "..WWW..", ".OOOOO.", ".WWWWW.", "OOOOOOO", "DDDDDDD"], { O: "#f07a24", W: "#f4f0e8", D: "#3a2a20" }, cx, 57);
    },
    fg(t) {
      const f = (t / 125) | 0, sw = [0, 1, 1, 0, -1, -1][(f >> 1) % 6];
      line(92, 12, 92 + sw, 22, "#1a1222");
      spr(["IIIIIIIIIII", "....III....", "IIIIIIIIIII"], { I: "#8a2a2a" }, 86 + sw, 23);
      const blink = t % 3400 < 150;
      at2(50, 24, (x, y) => {
      person(x, y, { mood: 1, blink, armL: "front", armR: "front", pal: { T: "#f08a24", L: "#3a5a8a", B: "#3a4a6a", K: "#2a1a14" } });
      R(x + 1, y + 10, 1, 2, "#f2e04a"); R(x + 11, y + 10, 1, 2, "#f2e04a");
      spr(["...AAAAA...", "..AAAAAAA..", ".AAAAAAAAA.", "AAAAAAAAAAA"], { A: "#f2c230" }, x + 1, y - 2);
      P(x + 5, y - 1, "#fff2a8");
      box(x + 1, y + 9, 12, 8, "#c8904a"); R(x + 6, y + 9, 2, 8, "#e8d0a0"); R(x + 2, y + 13, 4, 1, "#8a5a2a");
      const d = (f >> 1) % 6;
      if (d < 4) { P(x + 12, y + 3 + d, "#9fd8ff"); P(x + 12, y + 4 + d, "#d0f0ff"); }
      });
    }
  };

  S.study = {
    bg() {
      grad(0, 0, W, H, ["#08081a", "#10102a", "#1a1a3a"]);
      // 창
      R(9, 7, 32, 26, OL); R(10, 8, 30, 24, "#3a3456"); grad(12, 10, 26, 20, ["#0a0a24", "#1c1c46"]);
      R(24, 10, 2, 20, "#3a3456"); R(12, 19, 26, 2, "#3a3456");
      spr([".MM", "MM.", "MM.", ".MM"], { M: "#f3efd0" }, 15, 12, { outline: false, shade: false });
      for (const [sx, sy] of [[30, 12], [34, 15], [28, 25], [16, 26], [35, 27]]) P(sx, sy, "#c8d0ff");
      // 책장
      R(96, 4, 30, 46, OL); R(97, 5, 28, 44, "#3a2418");
      const r = rng(11);
      for (let sh = 0; sh < 3; sh++) { const by = 6 + sh * 14; let bx = 98; while (bx < 122) { const w = 2 + ((r() * 3) | 0), h = 9 + ((r() * 4) | 0); R(bx, by + 13 - h, w, h, ["#8a3a4a", "#3a6a8a", "#5a8a4a", "#c8a04a", "#7a4a8a"][(r() * 5) | 0]); bx += w + 1; } R(97, by + 13, 28, 1, "#5a3a24"); }
      // 책상
      R(0, 57, W, 23, OL); R(0, 58, W, 22, "#4a2e1c"); R(0, 58, W, 1, "#8a5a32"); R(0, 59, W, 1, "#6a4228"); R(0, 63, W, 1, "#2a180c"); dith(0, 64, W, 16, "#2a180c", 0.3);
      // 쌓인 책
      const BK = ["#c04a4a", "#4a7ac0", "#5aa060", "#d0a040"];
      for (let i = 0; i < 4; i++) { box(6 + (i % 2) * 2, 52 - i * 5, 22, 4, BK[i]); R(8 + (i % 2) * 2, 53 - i * 5, 18, 1, "#f0e8d8"); }
      // 스탠드
      box(88, 54, 12, 3, "#3a8a5a"); line(93, 54, 86, 34, OL); line(94, 54, 87, 34, "#5a6a6a");
      spr(["....GGGGG...", "..GGGGGGGGG.", ".GGGGGGGGGGG", "GGGGGGGGGGGG"], { G: "#3a9a6a" }, 76, 28);
    },
    fg(t) {
      const f = (t / 125) | 0, flick = hash(f, 3) < 0.08;
      const lc = flick ? "#a08a50" : "#f0d080";
      for (let y = 33; y < 58; y++) { const k = (y - 33) / 25, x0 = 76 - k * 26, x1 = 88 + k * 14; for (let x = x0 | 0; x < x1; x++) if (bay(x, y) < 0.2 - k * 0.08) P(x, y, lc); }
      R(77, 32, 10, 1, flick ? "#c8b070" : "#fff8d0");
      const blink = t % 3000 < 150;
      person(44, 44, { mood: 1, blink, noLegs: true, armL: "front", armR: "front" });
      // 펼친 책
      spr(["PPPPPPPPP.PPPPPPPPP", "PLLLLLLPP.PPLLLLLLP", "PPPPPPPPPSPPPPPPPPP", "PLLLLLPPPSPPPLLLLLP", "PPPPPPPPPSPPPPPPPPP"], { P: "#f4eedc", L: "#9a9080", S: "#c0b8a0" }, 42, 55);
      if ((f >> 3) % 4 === 0) spr(["..PP", ".PPP", "PPPP"], { P: "#ffffff" }, 50, 51);
      mug(108, 52, "#e8e0d0"); steam(110, 50, t);
    }
  };

  S.community = {
    bg() {
      grad(0, 0, W, H, ["#2c2050", "#b05a78", "#f4a874"]);
      // 빵집
      R(1, 14, 60, 51, OL); R(2, 15, 58, 50, "#e8d4b0"); R(2, 15, 58, 1, "#fff0d0"); R(59, 16, 1, 49, "#b8a080");
      box(12, 16, 38, 7, "#5a3a24"); R(20, (17) + 1, 20, 1, "#ffe8b0"); R(20, (17) + 3, 18, 1, "#ffe8b0");
      for (let x = 2; x < 60; x += 6) { R(x, 24, 3, 6, "#d84040"); R(x + 3, 24, 3, 6, "#f8f0e8"); }
      for (let x = 2; x < 60; x += 3) P(x + 1, 30, x % 6 < 3 ? "#d84040" : "#f8f0e8");
      R(0, 24, 62, 1, OL);
      R(6, 34, 26, 18, OL); R(7, 35, 24, 16, "#fff0c0"); glow(19, 43, 14, 10, "#ffd890", 0.7);
      spr([".BBBB.", "BBBBBB", "DDDDDD"], { B: "#d89040", D: "#a06020" }, 10, 44); spr(["BBBBBBB", "DDDDDDD"], { B: "#e0a050", D: "#a06020" }, 20, 45);
      R(7, 48, 24, 1, "#a08060");
      box(40, 38, 12, 26, "#7a4a2a"); P(49, 51, "#f5c542");
      // 무료급식소
      R(66, 18, 62, 47, OL); R(67, 19, 61, 46, "#8a4a3a");
      for (let y = 21; y < 64; y += 4) { R(67, y, 61, 1, "#6a3428"); for (let x = 67 + ((y >> 2) % 2) * 4; x < W; x += 8) R(x, y, 1, 4, "#6a3428"); }
      box(76, 22, 40, 9, "#2a4a3a"); R(80, (24) + 1, 12, 1, "#fff4d0"); R(80, (24) + 3, 12, 1, "#fff4d0"); heart(104, 23, "#ff6a7a");
      R(72, 34, 20, 14, OL); R(73, 35, 18, 12, "#ffd890"); R(82, 35, 1, 12, "#8a4a3a");
      // 보도
      R(0, 64, W, 16, "#5a4a5a"); R(0, 64, W, 1, "#8a7a8a"); for (let x = 0; x < W; x += 10) R(x, 65, 1, 15, "#4a3a4a"); dith(0, 70, W, 10, "#4a3a4a", 0.2);
      // 탁자와 솥
      box(78, 54, 46, 4, "#c8b090"); R(80, 58, 2, 6, OL); R(120, 58, 2, 6, OL);
      box(84, 44, 16, 10, "#8a96a8"); R(82, 46, 2, 2, OL); R(100, 46, 2, 2, OL); R(85, 44, 14, 1, "#d0d8e0");
    },
    fg(t) {
      const f = (t / 125) | 0;
      // 꼬마 전구
      for (let x = 4; x < W; x += 8) { const y = 6 + Math.round(Math.sin(x / 20) * 2); P(x, y - 1, "#3a2a3a"); P(x, y, (x / 8 + f) % 3 === 0 ? "#fff4a0" : "#c8a050"); }
      for (let x = 0; x < W; x += 2) P(x, 5 + Math.round(Math.sin(x / 20) * 2) - 1, "#3a2a3a");
      const bl = (o) => (t + o) % 3600 < 150;
      person(26, 45, { mood: 2, blink: bl(0), armR: "front" });
      spr(["BBBB", "BTTB", "BBBB"], { B: "#c89060", T: "#e8b070" }, 34, 56);
      person(52, 45, { mood: 2, blink: bl(900), armR: "out", pal: { H: "#c8c8d0", T: "#8a5a9a", L: "#8a5a9a", B: "#5a4a6a", S: "#e8b898" } });
      spr(["WWWWWW", ".WWWW."], { W: "#f4f0e8" }, 69, 55);
      person(104, 40, { mood: 2, blink: bl(2100), noLegs: true, armL: "front", pal: { H: "#4a2a20", T: "#f0f0f0", L: "#e05050" } });
      R(102, 53, 18, 1, "#c8b090");
      for (let i = 0; i < 3; i++) steam(87 + i * 4, 42, t + i * 400, "#f4f0f8");
    }
  };

  const KEY = ["..LLLL..............", ".LYYYYD.............", "LYD..DYD............", "LY....YLLLLLLLLLLLL.", "LY....YYYYYYYYYYYYYD",
    "LYD..DYDDDDDDYYDYYD.", ".DYYYYD......YD.YD..", "..DDDD.......D..D..."];
  S.housing = {
    bg() {
      grad(0, 0, W, H, ["#120e18", "#1e1828", "#2c2238"]);
      for (let y = 4; y < 66; y += 8) for (let x = ((y >> 3) % 2) * 6; x < W; x += 12) { P(x, y, "#3a2e4a"); P(x - 1, y + 1, "#2e2440"); P(x + 1, y + 1, "#2e2440"); P(x, y + 2, "#2e2440"); }
      R(0, 66, W, 14, "#3a2a22"); R(0, 66, W, 1, "#6a4a36"); for (let y = 69; y < H; y += 4) R(0, y, W, 1, "#2a1e18"); for (let x = 7; x < W; x += 19) R(x, 67, 1, 13, "#2a1e18");
      // 문 틀과 문
      R(39, 7, 50, 60, OL); R(40, 8, 48, 58, "#5a3a24"); R(40, 8, 48, 1, "#8a5a34");
      R(43, 11, 42, 55, OL);
      R(85, 11, 3, 55, "#ffe8a0"); glow(87, 38, 8, 28, "#c8a050", 0.7);
      R(44, 12, 40, 54, "#8a5a34"); R(44, 12, 40, 1, "#b07a44"); R(44, 12, 1, 54, "#9a6a3a"); R(83, 12, 1, 54, "#5a3a20");
      for (const [px, py, ph] of [[48, 26, 16], [48, 46, 16], [66, 26, 16], [66, 46, 16]]) { R(px, py, 14, ph, "#7a4c2a"); R(px, py, 14, 1, "#5a3a20"); R(px, py, 1, ph, "#5a3a20"); R(px, py + ph - 1, 14, 1, "#a87444"); R(px + 13, py, 1, ph, "#a87444"); }
      box(57, 16, 15, 7, "#d8b048"); text("301", 59, 17, "#3a2410");
      spr([".LL.", "LYYD", "LYYD", ".DD."], GOLD, 77, 40, { shade: false });
      // 바닥 빛
      for (let y = 66; y < H; y++) { const k = (y - 66) / 14; for (let x = 86 | 0; x < 86 + 4 + k * 30; x++) if (bay(x, y) < 0.5 - k * 0.3) P(x, y, "#c8a050"); }
      box(46, 66, 36, 3, "#8a3a3a");
    },
    fg(t) {
      const f = (t / 125) | 0, bob = ((t / 400) | 0) % 2;
      person(14, 46, { mood: 2, blink: t % 3200 < 150, armR: "up" });
      sparkle(31, 38, [0, 1, 2, 1][f % 4]);
      spr(KEY, GOLD, 100, 30 + bob, { shade: false });
      R(100, 26, 1, 1, "#00000000");
      const sp = [[98, 26], [122, 30], [110, 44], [96, 40]];
      sp.forEach(([x, y], i) => sparkle(x, y + bob, [0, 1, 2, 3, 2, 1][(f + i * 2) % 6]));
    }
  };

  // 기회: 네잎클로버 + 별똥별 (도박 그림 없음)
  const CLV = [[-6, -6], [6, -6], [-6, 6], [6, 6]];
  S.luck = {
    bg() {
      grad(0, 0, W, H, ["#070720", "#18164a", "#3a2a6e"]);
      glow(64, 72, 84, 40, "#4a3a8a", 0.7);
      const r = rng(9);
      for (let i = 0; i < 46; i++) P(r() * W, r() * 50, r() < 0.3 ? "#ffffff" : "#7a7ac0");
      disc(108, 12, 6, "#fff4c8"); disc(110, 10, 5, "#0c0b2a");
      for (let x = 0; x < W; x++) {
        const h1 = 56 + Math.round(Math.sin(x / 14) * 3); R(x, h1, 1, H - h1, "#1c3428");
        const h2 = 63 + Math.round(Math.sin(x / 9 + 1) * 2 + Math.abs(x - 64) / 18); R(x, h2, 1, H - h2, "#2e6a3a"); P(x, h2, "#5aaa52");
      }
      dith(0, 68, W, 12, "#1e4a2a", 0.35);
      for (const [fx, fy, c] of [[22, 70, "#ffe0f0"], [40, 74, "#fff4a0"], [92, 72, "#ffe0f0"], [110, 69, "#c8e0ff"]]) flower(fx, fy, c);
      glow(64, 36, 32, 28, "#3a6a6a", 0.55);
      // 줄기
      line(63, 44, 59, 68, OL); line(67, 44, 63, 68, OL); line(64, 44, 60, 68, "#2a6a2a"); line(65, 44, 61, 68, "#3a8a3a"); line(66, 44, 62, 68, "#2a6a2a");
      // 잎
      for (const [dx, dy] of CLV) disc(64 + dx, 36 + dy, 7.5, OL);
      for (const [dx, dy] of CLV) disc(64 + dx, 36 + dy, 6.5, "#2a8a3a");
      for (const [dx, dy] of CLV) { disc(63 + dx, 35 + dy, 5, "#3fb04e"); disc(62 + dx, 34 + dy, 2, "#8ae890"); }
      for (const [dx, dy] of CLV) { line(64, 36, 64 + dx * 1.4, 36 + dy * 1.4, "#24743a"); line(64 + dx * 1.6, 36 + dy * 1.6, 64 + dx * 1.85, 36 + dy * 1.85, OL); }
      disc(64, 36, 2, "#9af0a0");
    },
    fg(t) {
      const f = (t / 125) | 0, p = (t % 3200) / 3200;
      if (p < 0.5) {
        const k = p / 0.5, sx = 124 - k * 96, sy = 3 + k * 24;
        for (let i = 13; i >= 0; i--) {
          if (i > 8 && bay(i, f) > 0.5) continue;
          R(sx + i * 2, sy - i * 0.7, i < 2 ? 2 : 1, 1, i < 2 ? "#ffffff" : i < 5 ? "#fff0a0" : i < 9 ? "#c8a0ff" : "#6a5aa8");
        }
        sparkle(sx, sy, 2);
      }
      const gl = (f >> 2) % 2;
      [[46, 22], [84, 22], [48, 52], [80, 50], [64, 15], [90, 36]].forEach(([x, y], i) => sparkle(x, y, [0, 1, 2, 3, 2, 1, 0, 0][(f + i * 3) % 8]));
      if (gl) { P(64, 36, "#ffffff"); }
      person(14, 46, { mood: 2, blink: t % 3400 < 150, armR: "up" });
    }
  };

  S.crisis_cold = {
    bg() {
      grad(0, 0, W, H, ["#03050e", "#0a1226", "#162644"]);
      const r = rng(5);
      for (let x = 0; x < W; x += 16) { const h = 18 + r() * 26; R(x, 62 - h, 15, h, "#0a0e1c"); for (let yy = 62 - h + 3; yy < 60; yy += 5) for (let xx = x + 2; xx < x + 14; xx += 4) if (r() < 0.2) R(xx, yy, 2, 2, "#4a5a7a"); }
      // 가로등
      R(104, 10, 2, 54, "#1a2234"); R(98, 9, 10, 2, "#1a2234"); R(97, 11, 5, 2, "#c8e8ff");
      glow(99, 18, 26, 22, "#1a3a6a", 0.8); glow(99, 14, 10, 8, "#5a8ac8", 0.6);
      for (let y = 13; y < 64; y++) { const k = (y - 13) / 50; for (let x = 99 - k * 18; x < 99 + k * 18; x++) if (bay(x | 0, y) < 0.16) P(x, y, "#3a5a8a"); }
      // 눈 쌓인 바닥
      R(0, 62, W, 18, "#c8d8ee"); R(0, 62, W, 1, "#f0f8ff"); dith(0, 66, W, 14, "#8aa0c8", 0.3);
      for (let x = 0; x < W; x += 22) spr([".WWWWW.", "WWWWWWW"], { W: "#e0ecfa" }, x + 6, 60, { outline: false });
      // 상자
      R(9, 41, 36, 23, OL); R(10, 42, 34, 21, "#8a6a42"); R(10, 42, 34, 1, "#b08a5a"); R(43, 43, 1, 20, "#5a4228"); R(26, 42, 2, 21, "#6a5032");
      R(8, 39, 12, 3, "#9a7a4a"); R(8, 39, 38, 2, "#e8f2ff"); R(10, 38, 30, 1, "#ffffff");
      for (let x = 0; x < W; x++) if (bay(x, 0) < 0.4) P(x, 0, "#dff0ff");
    },
    fg(t) {
      const f = (t / 125) | 0, sh = f % 2;
      at2(60 + sh * 2, 26, (x, y) => {
      person(x, y, { mood: 0, eyes: "closed", armL: "front", armR: "front", pal: { S: "#d8c4c8", T: "#7b8190", L: "#7b8190", B: "#3e4350", K: "#2a2622", H: "#5b5048" } });
      R(x + 3, y + 8, 8, 2, "#c84040"); R(x + 9, y + 10, 2, 3, "#c84040");
      R(x + 4, y, 6, 1, "#f0f8ff"); P(x + 3, y + 1, "#f0f8ff");
      const br = (f >> 2) % 3;
      if (br < 2) spr(br ? [".WW.", "WWWW", ".WW."] : ["WW", "WW"], { W: "#e8f4ff" }, x + 13, y + 5 - br, { outline: false, shade: false });
      });
      const r = rng(17);
      for (let i = 0; i < 70; i++) {
        const sp = 0.5 + r(), x0 = r() * 160, y0 = r() * 90, big = r() < 0.15;
        const yy = (y0 + t * 0.03 * sp) % 90 - 5, xx = ((x0 - t * 0.018 * sp) % 160 + 160) % 160 - 16 + Math.sin(t / 400 + i) * 1.5;
        if (big) R(xx, yy, 2, 2, "#ffffff"); else P(xx, yy, sp > 1 ? "#ffffff" : "#a8c0e0");
      }
    }
  };

  const CRASH = [[20, 18], [28, 14], [36, 16], [44, 11], [52, 13], [58, 12], [64, 22], [70, 20], [76, 30], [82, 28], [90, 38], [98, 40], [106, 44]];
  S.crisis_crash = {
    bg() {
      grad(0, 0, W, H, ["#1a0204", "#3a060a", "#5a0a10"]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x + y) >> 2) % 4 === 0 && bay(x, y) < 0.12) P(x, y, "#6a1018");
      glow(64, 30, 70, 36, "#7a0e16", 0.6);
      R(13, 3, 102, 58, OL); R(14, 4, 100, 56, "#2a2630"); R(14, 4, 100, 1, "#4a4656"); R(113, 5, 1, 55, "#16141c");
      R(17, 7, 94, 47, OL); R(18, 8, 92, 45, "#0e0a14");
      for (let x = 18; x < 110; x += 8) for (let y = 8; y < 53; y += 2) P(x, y, "#2a0c14");
      for (let y = 12; y < 53; y += 8) for (let x = 18; x < 110; x += 2) P(x, y, "#2a0c14");
      R(30, 61, 6, 3, OL); R(92, 61, 6, 3, OL);
      R(0, 64, W, 16, "#140408");
    },
    fg(t) {
      const f = (t / 125) | 0;
      for (let i = 0; i < CRASH.length - 1; i++) { const [a, b] = CRASH[i], [c, d] = CRASH[i + 1]; line(a, b + 1, c, d + 1, "#5a0a10"); line(a, b, c, d, i < 5 ? "#ffb0a0" : "#ff3b3b"); line(a, b - 1, c, d - 1, i < 5 ? "#ffd0c0" : "#ff6a5a"); }
      const ay = 30 + (f % 4 < 2 ? 0 : 1);
      spr(["RRR....", "RRRR...", ".RRRR..", "..RRRR.R", "...RRRRR", "....RRRR", "...RRRRR"], { R: "#ff2a2a" }, 98, ay);
      if (f % 6 < 4) text("-42%", 40, 26, "#ff3b3b", 2, "#3a0008");
      if (f % 8 < 5) { R(20, 9, 19, 7, "#d01c24"); R(22, (10) + 1, 12, 1, "#ffffff"); R(22, (10) + 3, 12, 1, "#ffffff"); }
      R(18, 46, 92, 7, "#c01820"); R(18, 46, 92, 1, "#ff5a5a"); R(90, 46, 20, 7, "#ffffff"); R(92, (47) + 1, 12, 1, "#c01820"); R(92, (47) + 3, 12, 1, "#c01820");
      g.save(); g.beginPath(); g.rect(18, 46, 71, 7); g.clip();
      const msg = "KOSPI -42% CRASH  PANIC SELL  ", tw = msg.length * 4, sx = 89 - ((t / 40) % tw);
      text(msg, sx, 47, "#ffffff"); text(msg, sx + tw, 47, "#ffffff");
      g.restore();
      // 소파와 놀란 주인공
      at2(4, 46, (x, y) => person(x, y, { mood: 0, mouth: "open", eyes: "wide", noLegs: true, armL: "up", armR: "up", pal: { S: "#e8b49a" } }));
      if (f % 4 < 2) { P(2, 40, "#ffffff"); P(1, 38, "#ffffff"); P(36, 40, "#ffffff"); P(37, 38, "#ffffff"); }
      R(0, 70, W, 10, OL); R(0, 71, W, 9, "#3a1418"); R(0, 71, W, 1, "#6a2a30"); dith(0, 73, W, 7, "#2a0c10", 0.35);
      if (f % 8 === 0) dith(0, 0, W, 64, "#ff2a2a", 0.06);
    }
  };

  S.crisis_lawsuit = {
    bg() {
      grad(0, 0, W, H, ["#08060e", "#140c1e", "#22142e"]);
      const r = rng(23);
      for (let i = 0; i < 9; i++) glow(r() * W, r() * 22, 14 + r() * 14, 7 + r() * 5, i % 2 ? "#2a2240" : "#3a2e52", 0.9);
      R(0, 66, W, 14, "#100a16"); R(0, 66, W, 1, "#2a2038");
      box(6, 68, 18, 8, "#c8bca0"); R(8, 70, 12, 1, "#8a8070"); box(100, 70, 20, 7, "#d8ccb0"); R(102, 72, 14, 1, "#8a8070");
      // 봉투
      R(29, 21, 70, 44, OL); R(30, 22, 68, 42, "#efe4c8"); R(30, 22, 68, 1, "#fff8e8"); R(97, 23, 1, 41, "#b8a888"); R(30, 63, 68, 1, "#b8a888");
      line(30, 63, 60, 42, "#c8b898"); line(98, 63, 68, 42, "#c8b898");
      for (let i = 0; i <= 22; i++) { const y = 22 + i; line(30 + Math.round(i * 34 / 23), y, 98 - Math.round(i * 34 / 23), y, i === 22 ? "#a89878" : "#e4d8b8"); }
      line(30, 22, 63, 44, "#a89878"); line(98, 22, 65, 44, "#a89878");
      spr(["..RRRRR..", ".RRLRRRR.", "RRLRRRRRD", "RRRRWRRRD", "RRRRWRRRD", "RRRRRRRRD", "RRRRWRRRD", ".RRRRRRD.", "..DDDDD.."], { R: "#c0202a", L: "#ff7a7a", D: "#7a1018", W: "#ffe8e0" }, 60, 40, { shade: false });
    },
    fg(t) {
      const f = (t / 125) | 0, flash = f % 20 === 0 || f % 20 === 2;
      if (flash) dith(0, 0, W, H, "#b8a8ff", 0.18);
      // 번개
      const bolt = (x, y, c) => spr(["..YYYY", ".YYYY.", ".YYY..", "YYYYYY", "..YYY.", "..YY..", ".YY...", ".Y...."], { Y: c }, x, y, { shade: false });
      bolt(108, 4, flash ? "#ffffff" : "#ffd84a");
      if (flash || f % 20 === 1) { const bx = 16; line(bx, 0, bx + 4, 8, "#ffffff"); line(bx + 4, 8, bx - 2, 14, "#ffffff"); line(bx - 2, 14, bx + 6, 26, "#ffffff"); line(bx + 6, 26, bx + 2, 34, "#e0d8ff"); }
      // 빨간 도장
      const sy = 51;
      R(43, sy, 43, 11, "#d0202a"); R(44, sy + 1, 41, 9, "#f6ecd4"); R(45, sy + 2, 39, 7, "#d0202a"); R(46, sy + 3, 37, 5, "#f6ecd4");
      R(51, (sy + 3) + 1, 24, 1, "#c0101a"); R(51, (sy + 3) + 3, 21, 1, "#c0101a");
      P(47, sy + 2, "#f6ecd4"); P(82, sy + 8, "#f6ecd4"); if (f % 2) P(60, sy, "#efe4c8");
      // 비
      const r = rng(41);
      for (let i = 0; i < 40; i++) { const sp = 0.8 + r() * 0.6, x0 = r() * 150, y0 = r() * 90; const yy = (y0 + t * 0.12 * sp) % 90 - 6, xx = ((x0 - yy * 0.4) % 150 + 150) % 150 - 10; P(xx, yy, "#6a6a9a"); P(xx - 0.4, yy + 1, "#6a6a9a"); P(xx - 0.8, yy + 2, "#8a8aba"); }
    }
  };

  // ---------- 추가 카드(인생 사건) ----------
  const SUIT = { T: "#2e3a5a", L: "#e8e8f0", B: "#263048", K: "#141018" };
  const DAD = { H: "#b8b8c4", S: "#e8b898", T: "#7a8a5a", L: "#7a8a5a", B: "#4a4a52" };
  const MOM = { H: "#6a5a62", S: "#f0c4a4", T: "#d07a8a", L: "#d07a8a", B: "#5a4a5a" };
  const GF = { H: "#3a2018", S: "#f3c6a0", T: "#e86a8a", L: "#e86a8a", B: "#4a3a6a" };

  S.interview = {
    bg() {
      grad(0, 0, W, H, ["#16203a", "#243456", "#34486e"]);
      for (let x = 6; x < W; x += 12) R(x, 0, 1, 62, "#1e2c4a");
      glow(92, 26, 42, 24, "#3a5a8a", 0.6);
      box(70, 5, 44, 9, "#d8dde8"); R(74, (7) + 1, 32, 1, "#2a3a6a"); R(74, (7) + 3, 27, 1, "#2a3a6a");
      floorBand(62, "#3a3248");
      // 의자
      box(16, 26, 24, 22, "#4a3c5a"); R(18, 28, 20, 1, "#6a5a7a");
      box(12, 50, 32, 4, "#5a4a6a"); R(14, 55, 2, 9, OL); R(40, 55, 2, 9, OL);
      // 서류철
      box(48, 58, 10, 4, "#e8e0c8");
    },
    fg(t) {
      const f = (t / 125) | 0;
      const IV = [{ H: "#1a1414", T: "#3a3a48", L: "#e8e8f0" }, { H: "#5a4030", T: "#6a4a5a", L: "#e8e8f0" }, { H: "#a0a0aa", T: "#2e3a4a", L: "#e8e8f0" }];
      IV.forEach((pal, i) => person(66 + i * 20, 30, { noLegs: true, mood: 1, blink: (t + i * 900) % 3300 < 150, eyes: i === 2 ? "glasses" : undefined, armL: "front", armR: "front", long: i === 1, pal }));
      box(58, 43, 68, 4, "#8a6040"); R(58, 48, 68, 15, OL); R(59, 48, 66, 14, "#5a3c26"); R(59, 48, 66, 1, "#3a2414"); dith(59, 50, 66, 12, "#4a3020", 0.3);
      for (let i = 0; i < 3; i++) { box(68 + i * 20, 40, 9, 3, "#f4f0e4"); R(70 + i * 20, 41, 5, 1, "#5a6a8a"); }
      // 펜으로 적는 면접관
      const w = (f >> 1) % 4; box(84 + w, 41, 6, 2, "#f8f8f0"); line(88 + w, 41, 91 + w, 37, "#2a2a3a");
      clock(48, 12, t, 0.6);
      at2(18, 22, (x, y) => {
        person(x, y, { mood: 1, blink: t % 2800 < 150, armL: "front", armR: "front", pal: SUIT });
        P(x + 6, y + 9, "#c03040"); R(x + 6, y + 10, 1, 3, "#c03040");
        const d = (f >> 1) % 6; if (d < 4) { P(x + 12, y + 2 + d, "#9fd8ff"); P(x + 12, y + 3 + d, "#d8f0ff"); }
      });
    }
  };

  S.office = {
    bg() {
      grad(0, 0, W, H, ["#b8cce0", "#98b4d0", "#7a98b8"]);
      R(3, 3, 122, 30, OL); R(4, 4, 120, 28, "#5a6a7a"); grad(5, 5, 118, 26, ["#6ab0e8", "#b8e0f8"]);
      const r = rng(13);
      for (let x = 5; x < 123; x += 9) { const h = 8 + r() * 16; R(x, 31 - h, 8, h, "#8aaed0"); for (let yy = 31 - h + 2; yy < 30; yy += 3) for (let xx = x + 1; xx < x + 7; xx += 3) P(xx, yy, "#d8ecfa"); }
      for (let x = 34; x < 123; x += 30) R(x, 5, 2, 26, "#5a6a7a");
      // 칸막이와 동료
      spr(["..HHHH..", ".HHHHHH.", ".HSSSSH.", ".SSSSSS."], { H: "#3a2a24", S: "#f0c29b" }, 98, 30);
      spr(["..HHHH..", ".HHHHHH.", ".HHHHHH.", "..HHHH.."], { H: "#7a4a2a" }, 6, 30);
      R(0, 34, W, 16, OL); R(0, 35, W, 14, "#7a8aa0"); R(0, 35, W, 1, "#a8b8cc"); for (let x = 30; x < W; x += 32) R(x, 35, 1, 14, "#5a6a80");
      dith(0, 37, W, 12, "#6a7a90", 0.3);
      // 책상
      R(0, 56, W, 24, OL); R(0, 57, W, 23, "#c8ac80"); R(0, 57, W, 1, "#e8d0a8"); R(0, 60, W, 1, "#9a805a"); dith(0, 62, W, 18, "#a88c60", 0.3);
      // 모니터
      box(10, 24, 42, 28, "#2a2e3a"); R(13, 27, 36, 22, "#eef4fa");
      for (let y = 27; y < 49; y += 4) R(13, y, 36, 1, "#b8c8d8"); for (let x = 13; x < 49; x += 9) R(x, 27, 1, 22, "#b8c8d8");
      R(13, 27, 36, 4, "#3a7a5a");
      box(28, 52, 6, 4, "#3a3e4a"); box(22, 55, 18, 2, "#3a3e4a");
      box(5, 22, 6, 6, "#f8e060"); box(46, 21, 6, 6, "#7ae0f0");
      // 서류
      for (let i = 0; i < 3; i++) box(100 + i, 50 - i * 2, 18, 4, "#f4f0e4");
      box(44, 63, 36, 5, "#3a3e4a"); for (let x = 46; x < 78; x += 3) P(x, 65, "#6a6e7a");
    },
    fg(t) {
      const f = (t / 125) | 0, c = (t / 500 | 0) % 12;
      R(13 + (c % 4) * 9 + 1, 31 + ((c / 4) | 0) * 4 + 1, 8, 3, "#ffe070");
      if (f % 4 < 2) R(14 + (c % 4) * 9, 31 + ((c / 4) | 0) * 4 + 3, 2, 1, "#2a2a3a");
      at2(62, 24, (x, y) => person(x, y, { noLegs: true, mood: 1, blink: t % 3200 < 150, armL: "front", armR: "front", pal: { T: "#e9e9ef", L: "#3a6aa0" } }));
      if (f % 2) { P(50 + (f * 7) % 26, 64, "#e8e8f0"); }
      mug(86, 51, "#4a8ad0"); steam(88, 49, t);
      clock(116, 10, t, 1);
    }
  };

  S.parents = {
    bg() {
      grad(0, 0, W, H, ["#3a2418", "#5a3420", "#7a4a2a"]);
      for (let y = 4; y < 50; y += 8) for (let x = ((y >> 3) % 2) * 8; x < W; x += 16) { P(x, y, "#8a5a34"); P(x + 1, y + 1, "#6a4024"); }
      glow(64, 20, 60, 34, "#9a5a2a", 0.7); glow(64, 18, 26, 16, "#d8904a", 0.45);
      // 가족사진
      box(50, 5, 28, 19, "#c8903a"); R(53, 8, 22, 13, "#f0e0c0");
      spr(["HH.HH.HH", "SS.SS.SS", "TT.TT.TT"], { H: "#4a3a30", S: "#f0c29b", T: "#7a8ab0" }, 56, 12, { outline: false });
      // 벽
      R(0, 48, W, 4, "#4a2a16");
      R(0, 52, W, 28, "#6a4426"); R(0, 52, W, 1, "#a07040"); dith(0, 56, W, 24, "#5a361c", 0.3);
      // 밥상
      R(22, 50, 84, 8, OL); R(23, 51, 82, 6, "#a06a38"); R(23, 51, 82, 1, "#d09a5a"); R(23, 56, 82, 1, "#6a4020");
      R(28, 58, 4, 10, OL); R(96, 58, 4, 10, OL); R(29, 58, 2, 9, "#7a4a24"); R(97, 58, 2, 9, "#7a4a24");
      // 찌개
      R(55, 41, 18, 10, OL); R(56, 42, 16, 8, "#5a3a3a"); R(56, 42, 16, 2, "#e86a3a"); R(57, 44, 14, 1, "#c8502a"); R(53, 44, 2, 2, OL); R(73, 44, 2, 2, OL);
      // 밥·반찬
      for (const bx of [36, 82]) { spr([".WWWWW.", "WWWWWWW", "BBBBBBB", ".BBBBB."], { W: "#fbf8f0", B: "#e8e0d0" }, bx, 45); }
      spr(["GGGG", "DDDD"], { G: "#5aa04a", D: "#e8e0d0" }, 46, 48); spr(["RRRR", "DDDD"], { R: "#d8502a", D: "#e8e0d0" }, 76, 48);
      spr(["YYY", "DDD"], { Y: "#f0d060", D: "#e8e0d0" }, 68, 52, { outline: false });
    },
    fg(t) {
      const b = ((t / 500) | 0) % 2;
      at2(6, 24, (x, y) => person(x, y, { noLegs: true, mood: 2, blink: t % 3600 < 150, eyes: "glasses", armR: "front", pal: DAD }));
      at2(94, 24, (x, y) => person(x, y, { noLegs: true, mood: 2, blink: (t + 1500) % 3900 < 150, long: true, armL: "front", pal: MOM }));
      steam(60, 39, t); steam(64, 38, t + 300); steam(68, 39, t + 600);
      heart(61, 26 - b, "#ff6a8a");
      if (b) { sparkle(56, 24, 2); sparkle(72, 30, 1); } else sparkle(70, 22, 2);
    }
  };

  S.date = {
    bg() {
      grad(0, 0, W, H, ["#0a0a24", "#22184a", "#5a2a5e"]);
      const r = rng(19);
      for (let i = 0; i < 30; i++) P(r() * W, r() * 30, r() < 0.3 ? "#ffffff" : "#8a8ac8");
      for (let x = 0; x < W; x += 7) { const h = 4 + r() * 10; R(x, 58 - h, 6, h, "#1a1030"); if (r() < 0.6) P(x + 2, 58 - h + 2, "#ffd890"); }
      // 관람차 다리
      line(100, 28, 88, 60, "#3a2a5a"); line(100, 28, 112, 60, "#3a2a5a"); line(101, 28, 113, 60, "#2a1a4a");
      // 가로등
      R(10, 20, 2, 44, "#2a2040"); R(6, 18, 10, 3, "#2a2040"); R(7, 21, 8, 1, "#fff0c0");
      glow(11, 30, 20, 18, "#6a4a6a", 0.7);
      floorBand(62, "#3a2e4a");
      for (let x = 0; x < W; x += 14) R(x, 66, 8, 1, "#4e425e");
    },
    fg(t) {
      const f = (t / 125) | 0, a0 = t / 2600;
      const cx = 100, cy = 28, rr = 20;
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; P(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, "#8a6ab8"); }
      for (let i = 0; i < 8; i++) { const a = a0 + i / 8 * Math.PI * 2, ex = cx + Math.cos(a) * rr, ey = cy + Math.sin(a) * rr; line(cx, cy, ex, ey, "#5a4a8a"); R(ex - 1, ey, 3, 3, OL); R(ex - 1, ey, 3, 2, ["#ff7aa8", "#7ae0f0", "#ffe070", "#9aff9a"][(i + (f >> 2)) % 4]); }
      R(cx - 1, cy - 1, 3, 3, "#ffe8a0");
      at2(30, 24, (x, y) => person(x, y, { mood: 2, blink: t % 3500 < 150, armR: "out", pal: { T: "#4a6ab0", L: "#4a6ab0" } }));
      at2(68, 24, (x, y) => person(x, y, { mood: 2, blink: (t + 1700) % 3900 < 150, long: true, armL: "out", pal: GF }));
      const pulse = ((t / 400) | 0) % 2;
      heart(61, 12 - pulse, pulse ? "#ff5a8a" : "#ff7aa8");
      for (let i = 0; i < 3; i++) { const yy = 30 - ((t * 0.012 + i * 9) % 26); heart(50 + i * 12, yy, "#ff9ac0"); }
    }
  };

  S.wedding = {
    bg() {
      grad(0, 0, W, H, ["#fbeef0", "#f2d6de", "#e2b8c8"]);
      glow(64, 34, 40, 30, "#ffffff", 0.6);
      floorBand(62, "#e8dccc");
      for (let y = 62; y < H; y++) { const k = (y - 62) / 18, hw = 10 + k * 16; R(64 - hw, y, hw * 2, 1, y === 62 ? "#e05a6a" : "#c83a4a"); }
      // 기둥
      box(22, 30, 6, 32, "#f8f4ee"); box(100, 30, 6, 32, "#f8f4ee");
      // 꽃 아치
      for (let i = 0; i <= 40; i++) {
        const a = Math.PI * i / 40, x = 64 - Math.cos(a) * 39, y = 32 - Math.sin(a) * 24;
        disc(x, y, 2.5, i % 3 ? "#5aa05a" : "#3a8a4a");
      }
      for (let i = 0; i <= 20; i++) {
        const a = Math.PI * i / 20, x = 64 - Math.cos(a) * 39, y = 32 - Math.sin(a) * 24;
        const c = ["#ff9ab8", "#ffffff", "#ffd0e0", "#f86a8a"][i % 4];
        disc(x, y, 1.5, c); P(x, y, "#fff4a0");
      }
      // 장식 깃발
      for (let x = 2; x < W; x += 8) spr(["CCC", ".C."], { C: ["#ffb0c8", "#fff4c0", "#b0e0ff"][(x >> 3) % 3] }, x, 2 + Math.round(Math.sin(x / 16) * 2), { outline: false });
    },
    fg(t) {
      const f = (t / 125) | 0;
      at2(34, 22, (x, y) => {
        person(x, y, { mood: 2, blink: t % 3400 < 150, armR: "front", pal: { H: "#2a1e1a", T: "#1e1e2a", L: "#f4f4f8", B: "#1e1e2a", K: "#101014" } });
        R(x + 5, y + 8, 3, 1, OL);
      });
      at2(66, 22, (x, y) => {
        person(x, y, { mood: 2, blink: (t + 1600) % 3800 < 150, long: true, armL: "front", pal: { H: "#4a2a1a", T: "#fbf8ff", L: "#fbf8ff", B: "#fbf8ff", K: "#e0d8ec" } });
        for (let i = 0; i < 6; i++) { R(x + 2 - (i >> 1), y + 14 + i, 10 + (i >> 1) * 2, 1, i === 5 ? "#d8d0e4" : "#fbf8ff"); P(x + 1 - (i >> 1), y + 14 + i, OL); P(x + 12 + (i >> 1), y + 14 + i, OL); }
        dith(x - 1, y - 2, 15, 12, "#ffffff", 0.35);
        spr([".PWP.", "PWPWP", ".GGG.", "..G.."], { P: "#ff8ab0", W: "#ffffff", G: "#5aa05a" }, x + 1, y + 11, { shade: false });
      });
      heart(61, 28 + (((t / 500) | 0) % 2), "#ff5a7a");
      for (let i = 0; i < 14; i++) {
        const sp = 0.016 + (i % 4) * 0.004, yy = ((t * sp + i * 23) % 86) - 6, xx = (i * 37) % 124 + Math.round(Math.sin(t / 380 + i) * 3);
        P(xx, yy, i % 3 ? "#ff8ab0" : "#ffffff"); P(xx + 1, yy, "#ffc0d8");
      }
      sparkle(26, 20, [0, 1, 2, 1][f % 4]); sparkle(102, 18, [2, 1, 0, 1][f % 4]);
    }
  };

  S.phone_scam = {
    bg() {
      grad(0, 0, W, H, ["#12060e", "#2a0c22", "#44123a"]);
      glow(64, 40, 56, 40, "#5a1238", 0.7);
      R(43, 5, 42, 72, OL); R(44, 6, 40, 70, "#1c1a26"); R(44, 6, 40, 1, "#4a4660"); R(83, 7, 1, 69, "#0e0c14");
      R(46, 11, 36, 58, OL); grad(47, 12, 34, 56, ["#1a2448", "#2a1a48", "#3a1238"]);
      R(58, 8, 12, 1, "#3a3650");
      disc(64, 26, 8, "#5a5470"); disc(64, 24, 3.5, "#3a3650"); R(59, 29, 10, 4, "#3a3650");
      R(51, (39) + 1, 24, 1, "#ffffff"); R(51, (39) + 3, 21, 1, "#ffffff");
      R(50, 46, 28, 1, "#4a4a6a");
      disc(55, 59, 4.5, OL); disc(55, 59, 3.5, "#e83a4a"); disc(73, 59, 4.5, OL); disc(73, 59, 3.5, "#3ad070");
      R(53, 59, 5, 1, "#ffffff"); R(71, 58, 5, 1, "#ffffff"); R(73, 57, 1, 4, "#ffffff");
      spr(["..SSSS", ".SSSSS", "SSSSSS", "SSSSS."], { S: "#f0c29b" }, 38, 58);
      spr(["SSSS..", "SSSSS.", "SSSSSS", ".SSSSS"], { S: "#f0c29b" }, 84, 56);
    },
    fg(t) {
      const f = (t / 125) | 0, ring = f % 8;
      if (f % 2) { text("?", 63, 22, "#ff5a7a"); }
      else text("?", 63, 22, "#ffffff");
      for (let k = 0; k < 3; k++) if (ring > k * 2 && ring < 7) {
        const o = 4 + k * 4, c = k === 2 ? "#8a3a6a" : "#ff6aa0";
        for (let yy = -4 - k; yy <= 4 + k; yy++) { const xo = Math.round(Math.sqrt(Math.max(0, (6 + k) * (6 + k) - yy * yy)) * 0.5); P(40 - o + xo - 4, 24 + yy, c); P(88 + o - xo + 4, 24 + yy, c); }
      }
      // 낚싯바늘(피싱)
      const sw = Math.round(Math.sin(t / 420) * 4), hx = 108 + sw;
      line(106, 0, hx, 30, "#c8c8d8");
      spr(["..H.", "..H.", "..H.", "H.H.", "HHH."], { H: "#d8d8e8" }, hx - 2, 30, { shade: false });
      bill(hx - 6, 37, 12, 8);
      // 경고 삼각형
      const on = f % 6 < 4;
      spr(["...R...", "..RWR..", "..RWR..", ".RRWRR.", ".RRRRR.", "RRRWRRR", "RRRRRRR"], { R: on ? "#ff3b5a" : "#8a1a2a", W: "#fff4d0" }, 12, 8, { shade: false });
    }
  };

  const PIG = [".....DD.......", "...PPPPPPPP...", ".EPPPPPPPPPPP.", "PPPPPPPPPPKPPN", "PPPPPPPPPPPPNN", "PPPPPPPPPPPPP.", ".PPPPPPPPPPP..", "..PP.....PP..."];
  S.bank = {
    bg() {
      grad(0, 0, W, H, ["#0c2a2a", "#16403e", "#245a54"]);
      for (let x = 0; x < W; x += 16) { R(x, 0, 2, 48, "#1a4a46"); R(x + 2, 0, 1, 48, "#0e302e"); }
      box(36, 3, 56, 7, "#d8c070"); R(56, (4) + 1, 12, 1, "#1a3a34"); R(56, (4) + 3, 12, 1, "#1a3a34");
      // 창구
      R(5, 13, 58, 36, OL); R(6, 14, 56, 34, "#1e3a40"); grad(7, 15, 54, 32, ["#3a6a74", "#2a5058"]);
      // 번호판
      box(72, 14, 30, 14, "#1a1a20"); R(74, 16, 26, 10, "#0a0606");
      // 카운터
      R(0, 48, W, 32, OL); R(0, 49, W, 6, "#e8e0d0"); R(0, 49, W, 1, "#ffffff"); R(0, 54, W, 1, "#a89880");
      R(0, 55, W, 25, "#8a6a4a"); R(0, 55, W, 1, "#5a4028"); dith(0, 58, W, 22, "#6a4e34", 0.3);
      for (let x = 10; x < W; x += 30) { R(x, 60, 20, 14, "#7a5a3c"); R(x, 60, 20, 1, "#5a4028"); R(x, 73, 20, 1, "#a07a54"); }
      // 통장
      box(14, 44, 14, 4, "#3a7a5a"); R(14, 45, 14, 1, "#f0e8d0");
      coinStack(108, 48, 3);
    },
    fg(t) {
      const f = (t / 125) | 0, n = 17 + (((t / 2200) | 0) % 9), fresh = t % 2200 < 300;
      if (!fresh || f % 2) text("0" + n, 76, 17, "#ff4a3a", 2);
      person(26, 26, { noLegs: true, mood: 2, blink: t % 3300 < 150, armR: "front", pal: { T: "#2a6a6a", L: "#f0f0f0", H: "#2a1e1a" } });
      for (let i = 0; i < 3; i++) line(12 + i * 18, 46, 22 + i * 18, 16, "rgba(220,255,255,0.25)");
      R(5, 47, 58, 2, "#c8c0b0");
      // 돼지저금통과 떨어지는 동전
      spr(PIG, { P: "#f4a0b4", N: "#e07890", D: "#3a1a24", E: "#e07890", K: OL }, 80, 40);
      const ph = (t % 1600) / 1600;
      if (ph < 0.6) coin(83, 22 + ph / 0.6 * 14); else sparkle(86, 38, 2);
    }
  };

  S.moving = {
    bg() {
      grad(0, 0, W, H, ["#6ab8ec", "#a8dcf8", "#e0f0ff"]);
      const r = rng(29);
      for (let x = 0; x < W; x += 18) { const h = 16 + r() * 18; R(x, 56 - h, 16, h, "#a8c0d8"); for (let yy = 56 - h + 3; yy < 54; yy += 5) for (let xx = x + 2; xx < x + 15; xx += 4) R(xx, yy, 2, 2, "#d8e8f4"); }
      R(0, 56, W, 4, "#b8b8bc"); R(0, 56, W, 1, "#e0e0e4");
      floorBand(60, "#6a6a72");
      for (let x = 4; x < W; x += 20) R(x, 70, 10, 1, "#e8e8d0");
      // 트럭
      box(78, 24, 47, 32, "#f4f4f8"); R(78, 34, 47, 3, "#3a8ad0"); R(92, (42) + 1, 12, 1, "#3a8ad0"); R(92, (42) + 3, 12, 1, "#3a8ad0");
      box(64, 36, 13, 20, "#3a8ad0"); R(66, 38, 8, 7, "#a8e0f8"); R(66, 38, 8, 1, "#e8f8ff");
      for (const wx of [70, 110]) { disc(wx, 57, 5, OL); disc(wx, 57, 4, "#2a2a30"); disc(wx, 57, 1.5, "#a8a8b0"); }
      // 상자
      const bx = (x, y, w, h) => { box(x, y, w, h, "#c8945a"); R(x + (w >> 1) - 1, y, 2, h, "#e8d098"); R(x, y + 2, w, 1, "#a87444"); };
      bx(4, 46, 18, 14); bx(6, 33, 14, 12); bx(24, 50, 12, 10);
      spr(["..GG..", ".GGGG.", "GGGGGG", ".GGGG.", "..PP..", ".PPPP.", ".PPPP."], { G: "#4aa04a", P: "#c86a3a" }, 26, 36);
    },
    fg(t) {
      const f = (t / 125) | 0, bob = ((t / 260) | 0) % 2;
      for (let i = 0; i < 3; i++) { const cx = ((t * 0.006 + i * 50) % 170) - 30; spr([".WWW.", "WWWWW", ".WWW."], { W: "#ffffff" }, cx, 6 + i * 6, { outline: false, shade: false }); R(cx + 4, 7 + i * 6, 4, 2, "#ffffff"); }
      at2(38, 21 + bob, (x, y) => {
        person(x, y, { mood: 1, blink: t % 3000 < 150, armL: "front", armR: "front", pal: { T: "#e86a3a", L: "#e86a3a" } });
        box(x + 1, y + 9, 12, 8, "#c8945a"); R(x + 6, y + 9, 2, 8, "#e8d098");
        const d = (f >> 1) % 6; if (d < 4) P(x + 13, y + 2 + d, "#9fd8ff");
      });
      const p = (f % 8); if (p < 5) disc(124, 54 - p, 1 + p * 0.5, p < 3 ? "#c8c8d0" : "#e0e0e8");
    }
  };

  const OMR = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 5; r++) OMR.push([70 + c * 10, 62 + r * 3, (c * 3 + r * 2) % 4]);
  S.exam = {
    bg() {
      grad(0, 0, W, H, ["#1e2a24", "#2a3a30", "#3a4a3a"]);
      R(6, 3, 76, 30, "#7a5a3a"); R(5, 2, 78, 32, OL); R(6, 3, 76, 30, "#8a6a42"); R(8, 5, 72, 26, "#2a4a3a"); dith(8, 5, 72, 26, "#34584a", 0.2);
      text("D-1", 14, 9, "#f8f4e8", 2); R(48, (10) + 1, 12, 1, "#ffe070"); R(48, (10) + 3, 12, 1, "#ffe070");
      R(48, 18, 28, 1, "#c8d8c8"); R(48, 22, 20, 1, "#c8d8c8"); R(48, 26, 24, 1, "#c8d8c8");
      R(10, 33, 70, 2, "#c8b890");
      // 책상
      R(0, 54, W, 26, OL); R(0, 55, W, 25, "#b08c5c"); R(0, 55, W, 1, "#e0c08a"); dith(0, 58, W, 22, "#9a7a4c", 0.3);
      box(66, 58, 44, 19, "#f8f4e8"); R(66, 58, 44, 2, "#e07a8a");
      for (const [x, y] of OMR) { R(x, y, 4, 1, "#e8a0a8"); P(x + 5, y, "#c8c0b0"); }
      box(16, 64, 16, 6, "#5a7ac8"); R(17, 66, 14, 1, "#f0e8d0");
      box(38, 68, 8, 4, "#f0f0f4"); R(38, 68, 3, 4, "#4a7ad8");
    },
    fg(t) {
      const f = (t / 125) | 0, k = ((t / 350) | 0) % (OMR.length + 4);
      for (let i = 0; i < Math.min(k, OMR.length); i++) { const [x, y] = OMR[i]; R(x, y, 4, 1, "#1a1a24"); }
      const [px, py] = OMR[Math.min(k, OMR.length - 1)];
      const wig = f % 2;
      line(px + 3 + wig, py - 1, px + 10 + wig, py - 10, "#f0c040"); line(px + 4 + wig, py - 1, px + 11 + wig, py - 10, "#c8901a");
      P(px + 2 + wig, py, "#2a2a2a"); R(px + 10 + wig, py - 12, 2, 2, "#ff8a9a");
      clock(112, 12, t, 2);
      at2(24, 27, (x, y) => {
        person(x, y, { noLegs: true, mood: 0, blink: t % 2600 < 150, armR: "front", armL: "front" });
        R(x + 2, y + 3, 9, 1, "#f04040"); P(x + 11, y + 3, "#f04040"); P(x + 12, y + 4, "#c02a2a");
        const d = (f >> 1) % 6; if (d < 4) { P(x + 1, y + 3 + d, "#9fd8ff"); }
      });
    }
  };

  const DOG = ["..E..E..........", ".EBBBE..........", ".BBBBB..........", "BBKBBBB.........", "NBBBBBBBBBBBBB..", ".WWBBBBBBBBBBBB.", "..WWWWBBBBBBBBB.", "...WWWWWWWBBBB..", "...BB.BB..BB.BB.", "...WW.WW..WW.WW."];
  S.pet = {
    bg() {
      grad(0, 0, W, H, ["#f4dcb4", "#ecc898", "#d8aa78"]);
      R(84, 6, 36, 28, OL); R(85, 7, 34, 26, "#f8f0e0"); grad(87, 9, 30, 22, ["#8ad0f8", "#d0f0ff"]); R(101, 9, 2, 22, "#f8f0e0"); R(87, 19, 30, 2, "#f8f0e0");
      disc(110, 14, 3, "#fff4b0");
      glow(102, 46, 30, 20, "#fff0c8", 0.5);
      // 소파
      box(2, 34, 40, 14, "#6a8ac8"); box(2, 46, 44, 10, "#5a7ab8"); box(0, 40, 6, 16, "#4a6aa8");
      box(10, 38, 10, 8, "#f0c860");
      floorBand(58, "#b07a4a");
      for (let y = 62; y < H; y += 5) R(0, y, W, 1, "#8a5a34");
      for (let y = 0; y < 10; y++) { const hw = 34 - Math.abs(y - 5) * 3; R(76 - hw, 64 + y, hw * 2, 1, y % 3 ? "#d8705a" : "#e8907a"); }
      // 밥그릇
      spr(["RRRRRRR", ".RRRRR."], { R: "#e84a4a" }, 112, 62); R(113, 61, 5, 1, "#c88a4a");
    },
    fg(t) {
      const f = (t / 125) | 0, hop = [0, 1, 2, 1][(f >> 1) % 4], wag = (f % 2);
      at2(16, 22, (x, y) => person(x, y, { mood: 2, blink: t % 3000 < 150, armR: "out", mouth: "grin" }));
      at2(68, 42 - hop * 2, (x, y) => {
        spr(DOG, { E: "#a8602a", B: "#e0943e", K: OL, N: OL, W: "#fff0dc" }, x, y);
        spr(wag ? ["T.", "TT", ".T"] : [".T", "TT", "T."], { T: "#e0943e" }, x + 15, y + 2);
        if ((f >> 2) % 2) P(x + 1, y + 6, "#ff7a8a");
      });
      const b = ((t / 500) | 0) % 2;
      heart(58, 22 - b, "#ff5a7a");
      const bx = 104 + Math.round(Math.sin(t / 500) * 3);
      disc(bx, 70, 3, OL); disc(bx, 70, 2, "#f04a8a"); P(bx - 1, 69, "#ffb0d0");
    }
  };

  // ---------- 공통 마감(비네트·테두리) ----------
  let vig = null;
  function makeVig() {
    vig = document.createElement("canvas"); vig.width = W; vig.height = H;
    const sv = g; g = vig.getContext("2d");
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - 63.5) / 66, dy = (y - 39.5) / 44, d = dx * dx + dy * dy;
      if (d > 0.62) { const k = Math.min(1, (d - 0.62) * 1.5); if (k > bay(x, y)) P(x, y, "rgba(8,4,16,0.5)"); }
    }
    R(0, 0, W, 1, OL); R(0, H - 1, W, 1, OL); R(0, 0, 1, H, OL); R(W - 1, 0, 1, H, OL);
    g = sv;
  }
  const cache = {};
  function bgOf(kind) {
    if (cache[kind]) return cache[kind];
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const sv = g; g = c.getContext("2d");
    S[kind].bg();
    g = sv;
    return (cache[kind] = c);
  }

  window.CARD_KINDS = {
    money: { ko: "돈", color: "#f5c542" },
    scam: { ko: "사기", color: "#ff3b3b" },
    tech: { ko: "기술", color: "#4fc3f7" },
    media: { ko: "미디어", color: "#ff6fae" },
    health: { ko: "건강", color: "#5af08a" },
    people: { ko: "사람", color: "#ffb366" },
    legal: { ko: "법", color: "#e0b050" },
    invest: { ko: "투자", color: "#4af080" },
    work: { ko: "일", color: "#f2a23a" },
    study: { ko: "공부", color: "#9fa8ff" },
    community: { ko: "이웃", color: "#f7a072" },
    housing: { ko: "집", color: "#d9b38c" },
    luck: { ko: "기회", color: "#7ae08a" },
    crisis_cold: { ko: "한파", color: "#9fd8ff" },
    crisis_crash: { ko: "폭락", color: "#ff4d4d" },
    crisis_lawsuit: { ko: "소송", color: "#ff7a45" },
    interview: { ko: "면접", color: "#7fb0ff" },
    office: { ko: "회사", color: "#6fa8dc" },
    parents: { ko: "부모님", color: "#f0a8a0" },
    date: { ko: "연애", color: "#ff8ab0" },
    wedding: { ko: "결혼", color: "#fff0c8" },
    phone_scam: { ko: "보이스피싱", color: "#ff4f8a" },
    bank: { ko: "은행", color: "#5ac8b0" },
    moving: { ko: "이사", color: "#d8a868" },
    exam: { ko: "시험", color: "#a8b4ff" },
    pet: { ko: "반려동물", color: "#ffb070" }
  };

  window.drawCard = function (canvas, kind, t) {
    if (!canvas) return;
    if (!S[kind]) kind = "luck";
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    if (!vig) makeVig();
    const bg = bgOf(kind);
    const sv = g; g = ctx;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bg, 0, 0);
    S[kind].fg(+t || 0);
    ctx.drawImage(vig, 0, 0);
    g = sv;
  };
})();
