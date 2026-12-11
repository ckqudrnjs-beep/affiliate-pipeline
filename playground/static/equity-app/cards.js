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

  // ---------- 3×5 글자 ----------
  const FONT = {
    A: ".#.#.#####.##.#", B: "##.#.###.#.###.", C: ".###..#..#...##", D: "##.#.##.##.###.", E: "####..##.#..###", G: ".###..#.##.#.##",
    H: "#.##.#####.##.#", I: "###.#..#..#.###", K: "#.##.###.#.##.#", L: "#..#..#..#..###", M: "#######.##.##.#", N: "#.########.##.#",
    O: ".#.#.##.##.#.#.", P: "##.#.###.#..#..", R: "##.#.###.#.##.#", S: ".###...#...###.", T: "###.#..#..#..#.", U: "#.##.##.##.####",
    V: "#.##.##.##.#.#.", W: "#.##.########.#", X: "#.##.#.#.#.##.#", Y: "#.##.#.#..#..#.", 0: "####.##.##.####", 1: ".#.##..#..#.###",
    2: "##...#.#.#..###", 3: "##...#.#...###.", 4: "#.##.####..#..#", 5: "####..##...###.", 6: ".###..####.####", 7: "###..#.#..#..#.",
    8: "####.#####.####", 9: "####.####..###.", "!": ".#..#..#.....#.", "$": ".####..#..####.", "%": "#.#..#.#.#..#.#", "+": "....#.###.#....",
    "-": "......###......", ".": ".............#.", " ": "..............."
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
      box(12, 16, 38, 7, "#5a3a24"); text("BAKERY", 20, 17, "#ffe8b0");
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
      box(76, 22, 40, 9, "#2a4a3a"); text("SOUP", 80, 24, "#fff4d0"); heart(104, 23, "#ff6a7a");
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

  const SYM = {
    7: ["RRRRRRRR", "RRRRRRRR", "......RR", ".....RR.", "....RR..", "...RR...", "...RR...", "..RR....", "..RR...."],
    c: ["....GG..", "...G.G..", "..G...G.", ".G....G.", "RR...RR.", "RRR.RRR.", "RRR.RRR.", ".R...R..", "........"],
    b: ["...YY...", "..YYYY..", ".YYYYYY.", ".YYYYYY.", ".YYYYYY.", "YYYYYYYY", "YYYYYYYY", "...YY...", "........"]
  };
  const SYMPAL = { R: "#e82a3a", G: "#3aa04a", Y: "#f5c542" };
  S.luck = {
    bg() {
      grad(0, 0, W, H, ["#10061c", "#200e38", "#341654"]);
      glow(64, 36, 64, 44, "#4a2276", 0.75); glow(64, 30, 36, 26, "#7a3aa0", 0.45);
      R(0, 64, W, 16, OL); R(0, 65, W, 15, "#1a6a3a"); R(0, 65, W, 1, "#3a9a5a"); dith(0, 67, W, 13, "#145a30", 0.4);
      // 슬롯머신
      R(31, 5, 66, 59, OL); R(32, 6, 64, 57, "#c0303a"); R(32, 6, 64, 1, "#ff7a7a"); R(32, 6, 1, 57, "#e05050"); R(95, 7, 1, 56, "#801a24"); R(32, 62, 64, 1, "#801a24");
      box(36, 9, 56, 9, "#f5c542"); text("LUCKY", 54, 11, "#801a24");
      R(38, 21, 52, 20, OL); R(39, 22, 50, 18, "#2a1020");
      for (const rx of [40, 57, 74]) { R(rx, 23, 14, 16, "#f8f4ec"); R(rx, 23, 14, 2, "#c8c0b0"); R(rx, 37, 14, 2, "#c8c0b0"); }
      R(44, 46, 40, 10, OL); R(45, 47, 38, 8, "#2a1020"); R(45, 47, 38, 1, "#140810");
      coin(52, 48); coin(62, 49); coin(70, 48);
      R(40, 58, 48, 3, "#a02a34");
      // 레버
      R(98, 30, 4, 6, OL); R(99, 31, 3, 4, "#8a8a9a"); R(101, 14, 3, 20, OL); R(102, 14, 1, 20, "#c8c8d8");
      spr([".RRR.", "RLRRR", "RRRRR", ".RRR."], { R: "#e82a3a", L: "#ff9a9a" }, 100, 9);
      // 주사위
      const die = (x, y, pips) => {
        R(x - 1, y - 1, 14, 14, OL); R(x, y, 12, 3, "#ffffff"); R(x, y + 3, 12, 9, "#e8e4f0"); R(x + 11, y, 1, 12, "#b8b0c8"); R(x, y + 11, 12, 1, "#b8b0c8");
        for (const [a, b] of pips) R(x + a, y + b, 2, 2, a === 5 && b === 6 && pips.length === 1 ? "#d02030" : "#1a1420");
      };
      die(8, 56, [[2, 4], [5, 6], [8, 8]]); die(106, 58, [[5, 6]]);
    },
    fg(t) {
      const f = (t / 125) | 0, ph = f % 24, spin = ph < 8;
      const order = ["7", "c", "b"];
      g.save(); g.beginPath(); g.rect(40, 25, 48, 12); g.clip();
      [40, 57, 74].forEach((rx, i) => {
        if (spin && ph < 3 + i * 2) {
          const off = (f * 5 + i * 3) % 12;
          spr(SYM[order[(f + i) % 3]], SYMPAL, rx + 3, 26 + off - 12, { outline: false, shade: false });
          spr(SYM[order[(f + i + 1) % 3]], SYMPAL, rx + 3, 26 + off, { outline: false, shade: false });
          for (let k = 0; k < 4; k++) R(rx + 2, 25 + ((k * 3 + f) % 12), 10, 1, "#d8d0c8");
        } else spr(SYM["7"], SYMPAL, rx + 3, 27, { outline: false, shade: false });
      });
      g.restore();
      // 테두리 전구
      const bulbs = [];
      for (let x = 34; x <= 94; x += 6) { bulbs.push([x, 3]); }
      for (let y = 9; y <= 60; y += 6) { bulbs.push([29, y]); bulbs.push([98, y]); }
      bulbs.forEach(([x, y], i) => { const on = (i + f) % 3 === 0 || (!spin && f % 2 === 0); R(x, y, 2, 2, on ? "#fff4a0" : "#7a5a30"); });
      if (!spin) { sparkle(46, 22, (f % 3) + 1); sparkle(80, 40, ((f + 1) % 3) + 1); sparkle(64, 20, ((f + 2) % 3) + 1); }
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
      if (f % 8 < 5) { R(20, 9, 19, 7, "#d01c24"); text("LIVE", 22, 10, "#ffffff"); }
      R(18, 46, 92, 7, "#c01820"); R(18, 46, 92, 1, "#ff5a5a"); R(90, 46, 20, 7, "#ffffff"); text("NEWS", 92, 47, "#c01820");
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
      text("LAWSUIT", 51, sy + 3, "#c0101a");
      P(47, sy + 2, "#f6ecd4"); P(82, sy + 8, "#f6ecd4"); if (f % 2) P(60, sy, "#efe4c8");
      // 비
      const r = rng(41);
      for (let i = 0; i < 40; i++) { const sp = 0.8 + r() * 0.6, x0 = r() * 150, y0 = r() * 90; const yy = (y0 + t * 0.12 * sp) % 90 - 6, xx = ((x0 - yy * 0.4) % 150 + 150) % 150 - 10; P(xx, yy, "#6a6a9a"); P(xx - 0.4, yy + 1, "#6a6a9a"); P(xx - 0.8, yy + 2, "#8a8aba"); }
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
    luck: { ko: "운", color: "#b98cff" },
    crisis_cold: { ko: "한파", color: "#9fd8ff" },
    crisis_crash: { ko: "폭락", color: "#ff4d4d" },
    crisis_lawsuit: { ko: "소송", color: "#ff7a45" }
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
