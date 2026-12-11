// ZERO TO EQUITY 도트 장면: 192×60(PC 는 위로 하늘·천장을 늘려 192×78) 작은 캔버스에 점 단위로 그리고 크게 늘려 보여 준다.
// 사는 곳(5단계)·옷·표정·가진 자산·고양이가 그림에 보이고, 숨쉬기·눈 깜빡임·창문 불빛이 움직인다.
// 4차: 행동 포즈(sceneAct)·동전 튐(sceneCoins)·시간 따라 하늘·이사 컷신(sceneMove)·대박/폭망(sceneBoom).
// 외부 그림 파일 없이 코드로만 그림(저작권 걱정 없음).
(function () {
  const W = 192, GROUND = 51, PX = 100;
  let TOP = 0, H = 60;
  let vis, vcx, buf, cx, offA, offB;
  let st = null, house = "street_box", frame = 0, raf = 0, lastDraw = 0, lastT = 0;
  let act = null, move = null, boom = null, banner = null;
  let parts = [], floats = [];
  let todCur = null;
  const now = () => performance.now();
  const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 그리기 도구 ----------
  const rect = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const px = (x, y, c) => rect(x, y, 1, 1, c);
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbHex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  function shade(hex, k) { return rgbHex(hexRgb(hex).map((v) => v * k)); }
  function mix(a, b, k) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A.map((v, i) => v + (B[i] - v) * k)); }
  // 글자 지도 스프라이트: 테두리·오른쪽 그늘 자동
  function sprite(rows, pal, ox, oy, opt = {}) {
    const h = rows.length, w = rows[0].length;
    const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? rows[y][x] || "." : ".");
    if (opt.outline !== false) {
      const oc = opt.outline || "#14101c";
      for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
        if (at(x, y) !== ".") continue;
        if (at(x - 1, y) !== "." || at(x + 1, y) !== "." || at(x, y - 1) !== "." || at(x, y + 1) !== ".") px(ox + x, oy + y, oc);
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (!ch || ch === "." || !pal[ch]) continue;
      const edge = at(x + 1, y) === "." || at(x, y + 1) === ".";
      px(ox + x, oy + y, edge && opt.shade !== false ? shade(pal[ch], 0.78) : pal[ch]);
    }
  }
  function rng(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

  // ---------- 시간 따라 하늘 (AP 쓴 만큼 아침→낮→노을→밤, 밤→아침은 앞으로 넘어감) ----------
  const TK = [0, 0.3, 0.62, 0.9, 1.0, 1.25];
  const TSKY = [
    ["#4b5aa6", "#a49ccc", "#f6b89a"],
    ["#2f7ad6", "#5ea6ea", "#b4dcf6"],
    ["#36256e", "#a8457a", "#f39a45"],
    ["#0b0f22", "#151a36", "#22264a"],
    ["#0b0f22", "#151a36", "#22264a"],
    ["#4b5aa6", "#a49ccc", "#f6b89a"]
  ];
  const TDAY = [0.75, 1, 0.45, 0, 0, 0.75];
  const TTINT = [[255, 170, 150, 0.07], [0, 0, 0, 0], [255, 110, 40, 0.12], [8, 12, 40, 0.34], [8, 12, 40, 0.34], [255, 170, 150, 0.07]];
  let TOD = { t: 0, sky: TSKY[0], day: 0.75, dark: 0.25, tint: TTINT[0] };
  function todAt(t) {
    let i = 0;
    while (i < TK.length - 2 && t > TK[i + 1]) i++;
    const k = Math.max(0, Math.min(1, (t - TK[i]) / (TK[i + 1] - TK[i])));
    const day = TDAY[i] + (TDAY[i + 1] - TDAY[i]) * k;
    return {
      t,
      sky: TSKY[i].map((c, j) => mix(c, TSKY[i + 1][j], k)),
      day,
      dark: 1 - day,
      tint: TTINT[i].map((v, j) => v + (TTINT[i + 1][j] - v) * k)
    };
  }
  function todGoal() {
    let mx = 12;
    try { if (typeof window.apMax === "function") mx = window.apMax() || 12; } catch (_) {}
    const ap = st && typeof st.ap === "number" ? st.ap : mx;
    return Math.max(0, Math.min(1, 1 - ap / mx));
  }
  function updateTod(dt) {
    let g = todGoal();
    if (todCur === null) todCur = g;
    if (g < todCur - 0.001) g += 1.25; // 새 날: 밤 → 새벽 → 아침으로 앞으로 흐른다
    const d = g - todCur;
    todCur += Math.sign(d) * Math.min(Math.abs(d), dt * 0.0009);
    if (todCur >= 1.25) todCur -= 1.25;
    TOD = todAt(todCur);
  }
  // 깨끗한 4px 계단 띠(바둑판 섞기 없음 → 크게 늘려도 줄무늬가 안 생김)
  function skyFill(x, y, w, h) {
    const s = TOD.sky;
    for (let yy = y; yy < y + h; yy += 4) {
      const k = Math.min(1, (yy - y + 2) / h);
      rect(x, yy, w, Math.min(4, y + h - yy), k < 0.5 ? mix(s[0], s[1], k * 2) : mix(s[1], s[2], (k - 0.5) * 2));
    }
  }
  function stars(n, seed, x, y, w, h) {
    const k = Math.round(n * Math.max(0, (TOD.dark - 0.35) / 0.65));
    for (let i = 0; i < k; i++) { const r = rng(seed + i); px(x + ((r() * w) | 0), y + ((r() * h) | 0), i % 3 ? "#7d86b8" : "#d7dcff"); }
  }
  const SUN = ["..YYY..", ".YYYYY.", "YYYYYYY", "YYYYYYY", "YYYYYYY", ".YYYYY.", "..YYY.."];
  function sunMoon(big) {
    const t = TOD.t;
    if (t < 0.86) {
      const p = t / 0.86;
      const x = 14 + p * 160, y = 36 - Math.sin(p * Math.PI) * (30 + TOP * 0.6);
      const c = t < 0.45 ? mix("#fff0b8", "#fffbe6", Math.min(1, t / 0.3)) : mix("#fffbe6", "#ff9a3c", Math.min(1, (t - 0.45) / 0.3));
      if (big) sprite(["...YYY...", ".YYYYYYY.", ".YYYYYYY.", "YYYYYYYYY", "YYYYYYYYY", "YYYYYYYYY", ".YYYYYYY.", ".YYYYYYY.", "...YYY..."], { Y: c }, x | 0, y | 0, { outline: false, shade: false });
      else sprite(SUN, { Y: c }, x | 0, y | 0, { outline: false, shade: false });
    }
    if (t > 0.8 && t < 1.15) sprite([".MMM", "MM..", "MM..", "MM..", ".MMM"], { M: "#f3efd0" }, 158, 6 - (TOP >> 1), { outline: false, shade: false });
  }
  // 도시: 낮엔 밝은 회청색·창문 반사, 밤엔 어둡고 불빛
  function city(y0, h, seed, base, lit, winC, clip, dayBase) {
    const r = rng(seed);
    const b = mix(base, dayBase || mix(base, "#7d8db5", 0.6), TOD.day);
    const wc = mix(winC, "#c9def2", TOD.day);
    const L = lit * (0.25 + 0.75 * TOD.dark) + 0.08 * TOD.day;
    let x = -2;
    if (clip) { cx.save(); cx.beginPath(); cx.rect(clip[0], clip[1], clip[2], clip[3]); cx.clip(); }
    while (x < W) {
      const bw = 7 + ((r() * 12) | 0), bh = (h * (0.35 + r() * 0.65)) | 0;
      rect(x, y0 + h - bh, bw, bh, b);
      rect(x, y0 + h - bh, bw, 1, shade(b, 1.35));
      for (let wy = y0 + h - bh + 2; wy < y0 + h - 1; wy += 3)
        for (let wx = x + 1; wx < x + bw - 1; wx += 2) {
          const on = r() < L;
          const flick = on && ((wx * 7 + wy * 13 + (frame >> 4)) % 97 === 0);
          if (on && !flick) px(wx, wy, wc);
        }
      x += bw + 1;
    }
    if (clip) cx.restore();
  }
  function windowSky(x, y, w, h, seed) {
    cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip();
    skyFill(x, y, w, h);
    stars(10, seed, x + 2, y + 1, w - 4, Math.min(10, h - 2));
    sunMoon(false);
    cx.restore();
  }

  // ---------- 사람 ----------
  const BODY = [
    "....HHHHH.....",
    "...HHHHHHH....",
    "..HHHHHHHHH...",
    "..HSSSSSSSH...",
    "..SSESSSESS...",
    "..SSSSSSSSS...",
    "...SSMMMSS....",
    "....SSSSS.....",
    "...TTTLTTTT...",
    "..TTTTLTTTTT..",
    ".TTTTTLTTTTTT.",
    ".TT.TTLTTT.TT.",
    ".TT.TTTTTT.TT.",
    ".SS.TTTTTT.SG.",
    "....BBBBBB....",
    "....BBBBBB....",
    "....BB..BB....",
    "....BB..BB....",
    "....BB..BB....",
    "...KKK..KKK..."
  ];
  const LEGS_WALK = [
    ["....BBBBBB....", "....BBBBBB....", "...BB...BB....", "..BB.....BB...", "..BB.....BB...", ".KKK.....KKK.."],
    ["....BBBBBB....", "....BBBBBB....", ".....BBBB.....", ".....BBBB.....", ".....BBBB.....", "....KKKKKK...."]
  ];
  const OUTFIT = [
    { T: "#7b8190", L: "#7b8190", B: "#3e4350", K: "#2a2622", H: "#5b5048", G: "#e9b78f", patch: "#a37a48" },
    { T: "#e9e9ef", L: "#e9e9ef", B: "#3f5f92", K: "#3a3030", H: "#2d2420", G: "#e9b78f" },
    { T: "#7fb2e5", L: "#f4f6fb", B: "#283a66", K: "#2b1f1a", H: "#2d2420", G: "#e9b78f" },
    { T: "#2e3a59", L: "#f1f1f1", B: "#1e2436", K: "#120f0e", H: "#1a1412", G: "#e9b78f" },
    { T: "#1b1a22", L: "#c0392b", B: "#121118", K: "#0b0a0a", H: "#1a1412", G: "#f5c542" }
  ];
  const PADX = 4, PADY = 5;
  // opt: outfit, mood(0~2), tired, pose(down|up|outR|outL|front|rightUp|slump), walk(0/1), eyes('closed'), mouth('open'), noLegs, pal(덮어쓰기), dy
  function person(x, opt = {}) {
    const outfit = opt.outfit || 0, o = OUTFIT[outfit];
    const tired = !!opt.tired, mood = opt.mood === undefined ? 1 : opt.mood;
    const rows = BODY.map((r) => r.slice());
    const blink = frame % 46 < 2;
    let mouth = mood === 0 ? ["...SSSSSSS....", "....SMMMS....."] : mood === 2 ? ["...SMSSSMS....", "....SMMMS....."] : ["...SSMMMSS....", "....SSSSS....."];
    if (opt.mouth === "open") mouth = ["...SSMMMSS....", "....SMMMS....."];
    rows[6] = mouth[0];
    rows[7] = mouth[1];
    if (blink || tired || opt.eyes === "closed") rows[4] = "..SSSSSSSSS...";
    if (tired && opt.eyes !== "closed") rows[4] = "..SSMMSMMSS...";
    if (opt.eyes === "closed") rows[4] = "..SMMSSSMMS...";
    if (outfit === 4) { rows[8] = "...TTWLWTTT..."; rows[9] = "..TTTWLWTTTT.."; }
    if (outfit === 3) { rows[8] = "...TTLLLTTT..."; rows[9] = "..TTTTLTTTTT.."; }
    const pal = Object.assign({ H: o.H, S: "#f0c29b", E: "#1d1620", M: mood === 0 ? "#7a3b2e" : "#b5523f", T: o.T, L: o.L, W: "#f1f1f1", B: o.B, K: o.K, G: o.G }, opt.pal || {});
    const pose = opt.pose || "down";
    const bob = opt.walk !== undefined ? opt.walk : tired || pose === "slump" ? 1 : (frame >> 3) % 2;
    const dy = (opt.dy || 0) + (pose === "slump" ? 2 : 0);
    // 윗몸을 여백 있는 격자에 옮겨 팔 모양을 바꾼다
    const G = [];
    for (let r = 0; r < 14 + PADY; r++) G.push(Array(14 + PADX * 2).fill("."));
    const put = (c, r, ch) => { const rr = r + PADY, cc = c + PADX; if (G[rr] && cc >= 0 && cc < G[rr].length) G[rr][cc] = ch; };
    for (let r = 0; r < 14; r++) for (let c = 0; c < 14; c++) if (rows[r][c] !== ".") put(c, r, rows[r][c]);
    const clearArm = (s) => { for (const r of [11, 12, 13]) for (const c of s === "L" ? [1, 2] : [11, 12]) put(c, r, "."); };
    const armUp = (s) => {
      clearArm(s);
      const cols = s === "L" ? [0, 1] : [12, 13];
      for (let r = 2; r <= 9; r++) for (const c of cols) put(c, r, "T");
      for (const r of [0, 1]) for (const c of cols) put(c, r, "S");
    };
    const outR = (yo = 0) => { clearArm("R"); for (let c = 12; c <= 15; c++) { put(c, 10 + yo, "T"); put(c, 11 + yo, "T"); } for (const c of [16, 17]) { put(c, 10 + yo, "S"); put(c, 11 + yo, "S"); } };
    const outL = (yo = 0) => { clearArm("L"); for (let c = -2; c <= 1; c++) { put(c, 10 + yo, "T"); put(c, 11 + yo, "T"); } for (const c of [-4, -3]) { put(c, 10 + yo, "S"); put(c, 11 + yo, "S"); } };
    if (pose === "up") { armUp("L"); armUp("R"); }
    else if (pose === "rightUp") armUp("R");
    else if (pose === "outR") outR(opt.armY || 0);
    else if (pose === "outL") outL(opt.armY || 0);
    else if (pose === "front") {
      clearArm("L"); clearArm("R");
      put(1, 11, "T"); put(2, 11, "T"); put(11, 11, "T"); put(12, 11, "T");
      put(2, 12, "T"); put(3, 12, "T"); put(10, 12, "T"); put(11, 12, "T");
      for (let c = 3; c <= 10; c++) put(c, 13, "S");
    }
    const yU = GROUND - 20 + bob + dy;
    if (!opt.noLegs) {
      const legs = opt.legs !== undefined ? LEGS_WALK[opt.legs] : rows.slice(14);
      sprite(legs, pal, x, GROUND - 6, {});
    }
    sprite(G.map((r) => r.join("")), pal, x - PADX, yU - PADY, {});
    if (o.patch && pose !== "front") { px(x + 8, yU + 11, o.patch); px(x + 9, yU + 11, o.patch); px(x + 8, yU + 12, o.patch); }
    if (tired && !opt.noZ) {
      const z = (frame >> 3) % 3;
      if (z > 0) px(x + 13, GROUND - 23 - z, "#cfd6e6");
      if (z > 1) px(x + 15, GROUND - 26 - z, "#cfd6e6");
    }
    if (opt.hat) hat(x, yU, opt.hat);
    return yU;
  }
  const HATS = { hard: ["#f2c230", "#c99a1c"], helmet: ["#e04848", "#9a2c2c"], cap: ["#2f9e6a", "#1f6e48"] };
  function hat(x, yU, kind) {
    const [a, b] = HATS[kind] || HATS.hard;
    sprite(["...AAAAA...", "..AAAAAAA..", ".AAAAAAAAA.", kind === "cap" ? "BBBBBBBBBBB" : "AAAAAAAAAAA"], { A: a, B: b }, x + 1, yU - 1, { shade: false });
    if (kind === "helmet") { rect(x + 3, yU + 3, 7, 1, "#9fd4ff"); }
    if (kind === "hard") px(x + 6, yU, "#fff2a8");
  }

  // ---------- 고양이(박스집에서 만난 길고양이가 계속 따라온다) ----------
  function cat(x, walking) {
    const tail = (frame >> 2) % 4 < 2;
    const legs = walking ? ((frame >> 1) % 2 ? "K.K..K.K" : ".K.K.K.." ) : ".K.K.K.K";
    sprite([tail ? ".......K" : "......K.", "K.K...K.", "KKKK.KK.", "KYKK.K..", "KKKKKK..", ".KKKKK..", legs], { K: "#3b3534", Y: "#e6d35a" }, x | 0, GROUND - 7, { shade: false });
  }

  // ---------- 가진 자산 소품 ----------
  function props(owned, x) {
    if (owned.includes("micro_saas")) {
      sprite(["CCCCCCC", "CDDDDDC", "CDDDDDC", "CCCCCCC", "AAAAAAAAA"].map((r) => r.padEnd(9, ".")), { C: "#262b38", D: frame % 20 < 10 ? "#4fd1e8" : "#3cb6cc", A: "#8b93a6" }, x, GROUND - 5);
      x += 12;
    }
    if (owned.includes("vlog")) {
      sprite(["..CCCR", "..CDCC", "..CCCC", "...P..", "..P.P.", ".P...P", "P....."], { C: "#1f222b", D: "#6aa8ff", R: frame % 12 < 6 ? "#ff4a4a" : "#5a1f1f", P: "#8a90a0" }, x, GROUND - 7);
      x += 9;
    }
    if (owned.includes("ebook_course")) {
      sprite(["GGGGG.", "PPPPPP", "OOOOO."], { G: "#4cbf6b", P: "#a66cf0", O: "#f08a3c" }, x, GROUND - 3);
      x += 9;
    }
    if (owned.includes("kiosk")) {
      sprite(["WWWWW", "WDDDW", "WDDDW", "WWWWW", "WKKKW", "WWWWW", "W...W", "W...W"], { W: "#e3e7ef", D: "#3fa9f5", K: "#9aa3b5" }, x, GROUND - 8);
      x += 8;
    }
    if (owned.includes("angel_syndicate")) {
      sprite(["FFFFFFFF", "F.....GF", "F...GG.F", "F.GG...F", "FG.....F", "FFFFFFFF"], { F: "#c89b3c", G: "#3fdc84" }, x, GROUND - 26, { shade: false });
    }
  }

  // ---------- 다섯 집 ----------
  const SKYROOM = { street_box: 1, penthouse: 1 };
  const ROOMS = {
    street_box() {
      skyFill(0, -TOP, W, GROUND + TOP);
      stars(16, 3, 0, -TOP, W, 18 + TOP);
      sunMoon(false);
      city(14, 37, 7, "#141834", 0.16, "#e8c76a", null, "#6f7ea6");
      city(24, 27, 19, "#1c2142", 0.22, "#f0d27a", null, "#5d6a90");
      rect(0, GROUND, W, H - GROUND, "#2a2b33");
      for (let x = 0; x < W; x += 12) rect(x, GROUND, 1, H - GROUND, "#33343e");
      rect(0, GROUND, W, 1, "#4a4c58");
      // 가로등과 빛(어두울 때만 켜짐)
      const lampOn = TOD.dark > 0.4;
      rect(30, 16, 2, GROUND - 16, "#3b3f4e");
      rect(30, 15, 9, 2, "#3b3f4e");
      rect(37, 17, 4, 2, lampOn ? (frame % 60 < 57 ? "#ffe9a0" : "#8a7a4a") : "#8f8a78");
      if (lampOn) for (let y = 19; y < GROUND; y++) for (let x = 39 - (y - 19) / 2; x < 39 + (y - 19) / 2; x++) if (((x | 0) + y) % 3 === 0) px(x, y, "#3b3a3a");
      // 박스집
      sprite([
        "..PPPPPPPPPPPPPPPPPPP..",
        ".PPPPPPPPPPPPPPPPPPPPP.",
        "BBBBBBBBBBBBBBBBBBBBBBB",
        "BBBBBdBBBBBBBBBBdBBBBBB",
        "BBBBBBBBBBBBBBBBBBBBBBB",
        "BBBBBBBBBBBDDDDBBBBBBBB",
        "BBBBBBBBBBBDDDDBBBBBBBB",
        "BBBBBBBBBBBDDDDBBBBBBBB"
      ], { P: "#8c6a3a", B: "#b48848", d: "#8a6532", D: "#5a3f22" }, 52, GROUND - 8);
      sprite(["GGGG", "GggG", "GGGG", "GGGG"], { G: "#4d5566", g: "#323845" }, 80, GROUND - 4);
      rect(40, GROUND + 3, 10, 1, "#3d4860");
      if (lampOn) px(43 + ((frame >> 3) % 4), GROUND + 3, "#ffe9a0");
      else px(43 + ((frame >> 3) % 4), GROUND + 3, TOD.sky[2]);
    },
    goshiwon() {
      rect(0, 0, W, GROUND, "#3b3a45");
      for (let x = 0; x < W; x += 6) rect(x, 0, 1, GROUND, "#423f4c");
      rect(0, GROUND, W, H - GROUND, "#5b4636");
      for (let x = 0; x < W; x += 8) rect(x, GROUND, 1, H - GROUND, "#4f3c2f");
      windowSky(18, 8, 22, 16, 5);
      city(10, 14, 5, "#232a52", 0.3, "#e8c76a", [18, 8, 22, 16]);
      rect(17, 7, 24, 1, "#c8c2b4"); rect(17, 24, 24, 2, "#c8c2b4"); rect(17, 7, 1, 18, "#c8c2b4"); rect(40, 7, 1, 18, "#c8c2b4"); rect(28, 7, 1, 18, "#c8c2b4");
      sprite(["WWWWWWWWWWWWWWWWWWWWWWWWW", "PPPBBBBBBBBBBBBBBBBBBBBBB", "FFFFFFFFFFFFFFFFFFFFFFFFF", "F.......................F", "F.......................F"], { W: "#f0ede6", P: "#cfc9bf", B: "#6c7fb0", F: "#7a5c43" }, 60, GROUND - 5);
      rect(98, GROUND - 12, 26, 2, "#9a7a5a"); rect(99, GROUND - 10, 2, 10, "#7a5c43"); rect(121, GROUND - 10, 2, 10, "#7a5c43");
      rect(116, GROUND - 19, 1, 7, "#2b2b30"); rect(113, GROUND - 20, 6, 2, "#2b2b30"); rect(114, GROUND - 18, 4, 1, "#ffe3a0");
      rect(102, GROUND - 15, 6, 3, "#c94f4f"); rect(103, GROUND - 16, 6, 1, "#e5d27a");
      rect(130, 10, 50, 1, "#9b9b9b");
      sprite(["TTTT", "TTTT", "TTTT"], { T: "#e0a0a0" }, 138, 11, { outline: false });
      sprite(["SSS", "SSS", "S.S"], { S: "#7fa0d0" }, 152, 11, { outline: false });
      rect(176, 6, 12, GROUND - 6, "#6b5646"); px(178, 28, "#d9c27a"); rect(180, 12, 6, 3, "#e9e2d0");
    },
    oneroom() {
      rect(0, 0, W, GROUND, "#5e4c5a");
      rect(0, GROUND - 6, W, 6, "#4d3e4a");
      rect(0, GROUND, W, H - GROUND, "#8a6342");
      for (let x = 0; x < W; x += 10) rect(x, GROUND, 1, H - GROUND, "#7a5638");
      windowSky(14, 6, 46, 26, 40);
      city(16, 16, 11, "#202c56", 0.38, "#f1d57d", [14, 6, 46, 26]);
      rect(13, 5, 48, 1, "#e9e2d8"); rect(13, 32, 48, 2, "#e9e2d8"); rect(36, 6, 1, 26, "#e9e2d8");
      rect(9, 4, 6, 30, "#c25d5d"); rect(59, 4, 6, 30, "#c25d5d"); rect(10, 4, 1, 30, "#a84848"); rect(63, 4, 1, 30, "#a84848");
      sprite(["P.................................", "PWWWW.............................", "PWWWWBBBBBBBBBBBBBBBBBBBBBBBBBBBBB", "PBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB", "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF", "F................................F"], { P: "#7a5638", W: "#f4f1ea", B: "#e0a85a", F: "#6a4a30" }, 16, GROUND - 6);
      sprite(["FFFFFFF", "FFFFFFF", "FFFFFhF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFhF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF"], { F: "#dfe5ee", h: "#8f98aa" }, 176, GROUND - 16);
      sprite([".WWW.", "WWWWW", "WWKWW", "WWWWW", ".WWW."], { W: "#f3efe4", K: "#2b2b2b" }, 128, 10);
      px(130, 11 + ((frame >> 5) % 2), "#c0392b");
      rect(118, GROUND, 34, 2, "#b7584a");
      sprite(["..GG..", ".GGGG.", "GGGGGG", ".GGGG.", "..PP..", ".PPPP.", ".PPPP."], { G: "#3fa45a", P: "#b8693c" }, 160, GROUND - 7);
    },
    officetel() {
      rect(0, 0, W, GROUND, "#1c2233");
      windowSky(6, 3, 120, 40, 90);
      city(10, 33, 23, "#17204a", 0.5, "#f4d67e", [6, 3, 120, 40]);
      city(20, 23, 47, "#1f2a5c", 0.55, "#ffe28a", [6, 3, 120, 40]);
      for (const x of [5, 45, 85, 125]) rect(x, 2, 2, 42, "#aab4c8");
      rect(5, 2, 122, 2, "#aab4c8"); rect(5, 42, 122, 2, "#aab4c8");
      rect(0, GROUND - 4, W, 4, "#2a3146");
      rect(0, GROUND, W, H - GROUND, "#c9d1dc");
      for (let x = 0; x < W; x += 16) rect(x, GROUND, 1, H - GROUND, "#b3bccb");
      px(((frame >> 1) % W), GROUND + 4, "#eef2f7");
      rect(134, GROUND - 13, 54, 2, "#e8ecf2"); rect(136, GROUND - 11, 2, 11, "#8d97aa"); rect(184, GROUND - 11, 2, 11, "#8d97aa");
      sprite(["MMMMMMMMMM", "MDDDDDDDDM", "MDDDDDDDDM", "MDDDDDDDDM", "MMMMMMMMMM", "....MM...."], { M: "#20232c", D: frame % 30 < 15 ? "#3ab3ff" : "#3aa0e8" }, 140, GROUND - 20);
      sprite(["MMMMMMMMMM", "MDDDDDDDDM", "MDDDDDDDDM", "MDDDDDDDDM", "MMMMMMMMMM", "....MM...."], { M: "#20232c", D: "#9b7cf6" }, 155, GROUND - 20);
      sprite(["..CCCC..", "..CCCC..", "..CCCC..", "CCCCCCCC", "...PP...", "..P..P.."], { C: "#2c3142", P: "#6c7388" }, 171, GROUND - 6);
    },
    penthouse() {
      skyFill(0, -TOP, W, GROUND + TOP);
      stars(18, 70, 0, -TOP, W, 16 + TOP);
      sunMoon(true);
      city(22, 29, 41, "#2a1838", 0.28, "#ffd88a", null, "#8f86b0");
      city(32, 19, 77, "#1e1028", 0.33, "#ffe3a0", null, "#766d98");
      for (const x of [0, 48, 96, 144, 191]) rect(x, -TOP, 1, GROUND + TOP, "#f6d77a");
      rect(0, GROUND, W, H - GROUND, "#2b2522"); rect(0, GROUND, W, 1, "#d4a843");
      for (let x = 4; x < W; x += 14) rect(x, GROUND + 3, 6, 1, "#3a312b");
      sprite(["WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "WWWccccccccccccccccccccccccWWW", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "G..........................G.."], { W: "#efe8dc", c: "#d8cdb8", G: "#c89b3c" }, 10, GROUND - 6);
      rect(70, -TOP, 1, 5 + TOP, "#c89b3c"); sprite(["Y.Y.Y", "YYYYY", ".Y.Y."], { Y: frame % 24 < 12 ? "#ffe9a0" : "#ffd36a" }, 68, 5, { shade: false });
      sprite(["..GGGG..", ".GGGGGG.", "GGGGGGGG", "GGGGGGGG", ".GGGGGG.", "...PP...", "..PPPP..", "..PPPP..", "..PPPP.."], { G: "#2f8f4e", P: "#c89b3c" }, 176, GROUND - 9);
    }
  };

  // 방 배경을 ctx 에 그린다(PC 는 위쪽 TOP 줄을 하늘·천장으로 늘림) + 시간대 빛
  function paintBG(ctx, id) {
    const prev = cx;
    cx = ctx;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.imageSmoothingEnabled = false;
    cx.clearRect(0, 0, W, H);
    cx.translate(0, TOP);
    (ROOMS[id] || ROOMS.street_box)();
    cx.setTransform(1, 0, 0, 1, 0, 0);
    if (TOP && !SKYROOM[id]) cx.drawImage(cx.canvas, 0, TOP, W, 1, 0, 0, W, TOP);
    const [r, g, b, a] = TOD.tint;
    if (a > 0.005) { cx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${(SKYROOM[id] ? a : a * 0.6).toFixed(3)})`; cx.fillRect(0, 0, W, H); }
    cx = prev;
  }

  // ---------- 작은 숫자 글꼴(3×5) ----------
  const FONT = {
    0: ["###", "#.#", "#.#", "#.#", "###"], 1: [".#.", "##.", ".#.", ".#.", "###"], 2: ["###", "..#", "###", "#..", "###"],
    3: ["###", "..#", ".##", "..#", "###"], 4: ["#.#", "#.#", "###", "..#", "..#"], 5: ["###", "#..", "###", "..#", "###"],
    6: ["###", "#..", "###", "#.#", "###"], 7: ["###", "..#", ".#.", ".#.", ".#."], 8: ["###", "#.#", "###", "#.#", "###"],
    9: ["###", "#.#", "###", "..#", "###"], "+": ["...", ".#.", "###", ".#.", "..."], "-": ["...", "...", "###", "...", "..."],
    ",": [".", ".", ".", "#", "#"], "₩": ["#...#", "#####", "#.#.#", "#####", ".#.#."], " ": ["..", "..", "..", "..", ".."]
  };
  function textRows(s) {
    const rows = ["", "", "", "", ""];
    [...s].forEach((ch, i) => { const g = FONT[ch] || FONT[" "]; for (let r = 0; r < 5; r++) rows[r] += (i ? "." : "") + g[r]; });
    return rows;
  }
  const fmt = (n) => (n < 0 ? "-" : "+") + "₩" + Math.round(Math.abs(n)).toLocaleString("en-US");

  // ---------- 픽셀 글꼴(갈무리) 글자를 또렷하게: 반투명 가장자리를 잘라 낸다 ----------
  const textCache = {};
  function crispText(s, color) {
    const ready = !document.fonts || document.fonts.check("12px Galmuri11");
    const key = s + "|" + color + "|" + ready;
    if (textCache[key]) return textCache[key];
    const c = document.createElement("canvas"), g = c.getContext("2d");
    g.font = "12px Galmuri11, monospace";
    c.width = Math.ceil(g.measureText(s).width) + 2;
    c.height = 15;
    g.font = "12px Galmuri11, monospace";
    g.textBaseline = "top";
    g.fillStyle = color;
    g.fillText(s, 1, 1);
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : 0;
    g.putImageData(id, 0, 0);
    if (ready) textCache[key] = c;
    return c;
  }

  // ---------- 입자(동전·불꽃·물방울·비) ----------
  function addPart(p) { parts.push(Object.assign({ born: now(), life: 1200, g: 0, vx: 0, vy: 0 }, p)); if (parts.length > 220) parts.splice(0, parts.length - 220); }
  const COINF = [["YYY", "YWY", "YYO"], ["YY", "WY", "YO"], ["Y", "W", "O"], ["YY", "YW", "OY"]];
  function drawParts(t, dt) {
    parts = parts.filter((p) => t - p.born < p.life);
    for (const p of parts) {
      const age = t - p.born;
      if (p.delay && age < p.delay) continue;
      p.vy += p.g * dt / 1000;
      p.x += p.vx * dt / 1000;
      p.y += p.vy * dt / 1000;
      if (p.floor !== undefined && p.y > p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.6; }
      const fade = p.life - age < 220 && ((age >> 6) & 1);
      if (fade) continue;
      if (p.type === "coin") sprite(COINF[((age >> 6) + p.seed) % 4], { Y: "#ffcf4a", W: "#fff6c8", O: "#c98a1c" }, p.x | 0, p.y | 0, { shade: false });
      else if (p.type === "spark") { px(p.x, p.y, p.c || "#fff6c8"); if (age < p.life / 2) { px(p.x - 1, p.y, p.c2 || "#ffcf4a"); px(p.x + 1, p.y, p.c2 || "#ffcf4a"); px(p.x, p.y - 1, p.c2 || "#ffcf4a"); px(p.x, p.y + 1, p.c2 || "#ffcf4a"); } }
      else if (p.type === "drop") { rect(p.x, p.y, 1, 2, p.c || "#8fd3ff"); }
      else if (p.type === "rain") { px(p.x, p.y, "#9aa3b5"); px(p.x - 1, p.y + 1, "#7d8597"); px(p.x - 2, p.y + 2, "#5d6577"); }
      else if (p.type === "steam") { px(p.x + Math.sin((age + p.seed * 50) / 120) * 1.2, p.y, "#e9eef6"); }
      else if (p.type === "bubble") { sprite([".W.", "W.W", ".W."], { W: "#e9f6ff" }, p.x | 0, p.y | 0, { outline: false, shade: false }); }
      else if (p.type === "dust") { px(p.x, p.y, "#a89a86"); }
    }
  }
  function drawFloats(t) {
    floats = floats.filter((f) => t - f.born < 1500);
    for (const f of floats) {
      const age = t - f.born;
      if (age > 1150 && (age >> 6) & 1) continue;
      const dy = f.neg ? Math.min(10, (age / 90) | 0) : -Math.min(12, (age / 70) | 0);
      const rows = textRows(f.s);
      const w = rows[0].length;
      let x = Math.round(f.x - w / 2);
      x = Math.max(2, Math.min(W - w - 2, x));
      sprite(rows, { "#": f.neg ? "#ff6b6b" : "#ffcf4a" }, x, f.y + dy, { shade: false });
    }
  }

  // ---------- 지금 모습(옷·표정) ----------
  const TIER = { street_box: 0, goshiwon: 1, oneroom: 2, officetel: 3, penthouse: 4 };
  function who(id) {
    const tierIdx = TIER[id] || 0;
    let nw = 0;
    try { nw = typeof calcNetWorth === "function" ? calcNetWorth() : 0; } catch (_) {}
    const wealthIdx = nw >= 100000000 ? 4 : nw >= 20000000 ? 3 : nw >= 3000000 ? 2 : nw >= 300000 ? 1 : 0;
    const s = st || {};
    const mood = s.mental < 20 || s.stamina < 15 ? 0 : s.mental >= 60 && s.stamina >= 50 ? 2 : 1;
    return { tierIdx, outfit: Math.max(tierIdx, wealthIdx), mood, tired: s.stamina < 15 };
  }
  const walkLeg = (t) => ((t / 130) | 0) % 2;

  // ---------- 행동 애니메이션 ----------
  const ACT_DUR = { beg: 1600, scrap: 1700, delivery: 1500, convenience: 1600, construction: 1600, office: 1600, eat: 1500, wash: 1500, sleep: 1800, study: 1600, luck: 1700, buy: 1400 };
  const Z = ["####", "..#.", ".#..", "####"];
  function drawAct(a, t, me) {
    const age = t - a.t0, p = age / a.dur, k = a.kind;
    const base = { outfit: me.outfit, mood: me.mood, tired: false };
    if (k === "beg") {
      sprite(["CCCCCCCCCC", "CcccCCcccC", "CCCCCCCCCC", "CccCCcccCC", "CCCCCCCCCC", ".P......P.", ".P......P."], { C: "#b48848", c: "#5a3f22", P: "#8c6a3a" }, PX - 16, GROUND - 7);
      const yU = person(PX, Object.assign(base, { pose: "outR", mood: 0, armY: 1 }));
      sprite(["WWWW", "WRRW", "WWWW", ".WW."], { W: "#f1ede2", R: "#d24a3a" }, PX + 15, yU + 8);
      if (p > 0.35 && p < 0.6) { const q = (p - 0.35) / 0.25; sprite(COINF[(age >> 6) % 4], { Y: "#ffcf4a", W: "#fff6c8", O: "#c98a1c" }, PX + 16, (yU - 14 + q * 20) | 0, { shade: false }); }
      if (p >= 0.6 && !a.sp) { a.sp = 1; for (let i = 0; i < 4; i++) addPart({ type: "spark", x: PX + 17, y: yU + 7, vx: (i - 1.5) * 18, vy: -30, life: 400 }); }
      return;
    }
    if (k === "scrap") {
      const x = -34 + p * 250;
      const cxp = x - 26, lg = walkLeg(age);
      sprite(["...WWWW...........", "..WWWWWW.CCCCC....", ".CCCCCCCCCdCCCC...", ".CCdCCCCCCCCCCCC..", ".WWWWWWWCCCCCCCC..", "GGGGGGGGGGGGGGGGGG", "G................G", "GGGGGGGGGGGGGGGGGG"], { C: "#d9a75a", d: "#8a6532", W: "#e9e6dc", G: "#8d97aa" }, cxp | 0, GROUND - 12);
      const spoke = lg ? [".K.", "KgK", ".K."] : ["K.K", ".g.", "K.K"];
      sprite(spoke, { K: "#2a2622", g: "#8d97aa" }, (cxp + 2) | 0, GROUND - 3, {});
      sprite(spoke, { K: "#2a2622", g: "#8d97aa" }, (cxp + 13) | 0, GROUND - 3, {});
      for (let i = 0; i < 9; i++) px(cxp + 18 + i, GROUND - 9 + (i >> 2), "#6c7388");
      if ((age / 130 | 0) !== a.lastStep) { a.lastStep = age / 130 | 0; if (window.FX && FX.step && a.lastStep % 2 === 0 && x > -10 && x < W) FX.step(); addPart({ type: "dust", x: x + 4, y: GROUND - 1, vx: -12, vy: -8, life: 300 }); }
      person(x | 0, Object.assign(base, { legs: lg, walk: lg, noZ: true }));
      return;
    }
    if (k === "delivery") {
      const sx = (-44 + p * p * 0.35 * 270 + p * 0.65 * 270) | 0;
      for (let i = 0; i < 3; i++) rect(sx - 8 - i * 7 - ((age >> 5) % 3), GROUND - 12 + i * 3, 5, 1, "#d7e3f4");
      const yU = person(sx + 3, Object.assign(base, { pose: "outR", noLegs: true, walk: 0, dy: -1, hat: "helmet", noZ: true }));
      sprite(["RRRRRRR.", "RYYYYYR.", "RYRRRYR.", "RRRRRRR."], { R: "#e0603a", Y: "#ffd34a" }, sx - 6, yU + 2);
      sprite([
        "....................KK",
        "....................K.",
        "...................K..",
        "..BBBBBBBBBBBBBBBBBK..",
        ".BBBBBBBBBBBBBBBBBBB..",
        "..BBBB.........BBBBB..",
        "..BBB...........BBB..."
      ], { B: "#3f9bd8", K: "#2a2622" }, sx - 2, GROUND - 10);
      const wl = (age >> 6) % 2 ? [".KK.", "KgKK", "KKgK", ".KK."] : [".KK.", "KKgK", "KgKK", ".KK."];
      sprite(wl, { K: "#1d1a20", g: "#8d97aa" }, sx - 1, GROUND - 4, {});
      sprite(wl, { K: "#1d1a20", g: "#8d97aa" }, sx + 14, GROUND - 4, {});
      if ((age >> 6) !== a.puff) { a.puff = age >> 6; addPart({ type: "dust", x: sx - 3, y: GROUND - 3, vx: -25, vy: -6, life: 260 }); }
      return;
    }
    if (k === "convenience") {
      const yU = person(PX, Object.assign(base, { pose: "front", hat: "cap", pal: { T: "#2f9e6a", L: "#2f9e6a" } }));
      sprite(["CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC", "DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD", "DddddddddddddddddddddddddddddddD", "DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD", "DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD", "DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD"], { C: "#e8ecf2", D: "#4c86c6", d: "#f2c230" }, PX - 9, GROUND - 6);
      sprite(["KKKKKK", "KggggK", "KKKKKK", "KKKKKK"], { K: "#2c3142", g: "#6be08a" }, PX + 17, GROUND - 10);
      const cyc = (age % 500) / 500;
      const ix = PX - 8 + cyc * 26;
      const cols = ["#e04848", "#ffd34a", "#6fd3ff", "#a66cf0"];
      sprite(["II", "II"], { I: cols[((age / 500) | 0) % 4] }, ix | 0, GROUND - 8);
      if (cyc > 0.45 && cyc < 0.6) { rect(PX + 6, GROUND - 9, 1, 3, "#ff3b3b"); rect(PX + 4, GROUND - 8, 5, 1, "#ff3b3b"); }
      return;
    }
    if (k === "construction") {
      sprite(["..RRRRRR..", ".RrRRrRRR.", "RRRRRRRRRR", "RrRRRrRRrR"], { R: "#b8553a", r: "#8a3a28" }, PX + 18, GROUND - 4);
      const ph = ((age / 220) | 0) % 2;
      const yU = person(PX, Object.assign(base, { pose: ph ? "outR" : "rightUp", hat: "hard", armY: ph ? 2 : 0 }));
      if (ph) {
        rect(PX + 16, yU + 8, 1, 6, "#7a5638");
        sprite(["MMMM"], { M: "#8d97aa" }, PX + 15, yU + 13);
        if (a.ph !== ph) { for (let i = 0; i < 5; i++) addPart({ type: "spark", x: PX + 18, y: GROUND - 5, vx: (Math.random() - 0.3) * 60, vy: -40 - Math.random() * 40, g: 160, life: 380 }); if (window.FX && FX.step) FX.step(); }
      } else {
        rect(PX + 13, yU - 9, 1, 6, "#7a5638");
        sprite(["MMMM"], { M: "#8d97aa" }, PX + 12, yU - 10);
      }
      a.ph = ph;
      return;
    }
    if (k === "office") {
      cat(64);
      rect(PX - 22, GROUND - 9, 20, 2, "#9a7a5a"); rect(PX - 21, GROUND - 7, 2, 7, "#7a5c43"); rect(PX - 5, GROUND - 7, 2, 7, "#7a5c43");
      const scr = ["MMMMMMMMMMM", "MDDDDDDDDDM", "MDDDDDDDDDM", "MDDDDDDDDDM", "MDDDDDDDDDM", "MDDDDDDDDDM", "MMMMMMMMMMM"];
      sprite(scr, { M: "#20232c", D: "#1b3550" }, PX - 21, GROUND - 18);
      const off = (age / 120) | 0;
      for (let i = 0; i < 5; i++) { const len = 2 + ((i * 7 + off * 3) % 6); rect(PX - 20, GROUND - 17 + i, len, 1, ["#6fd3ff", "#6be08a", "#ffcf4a", "#f4ecd8", "#a66cf0"][(i + off) % 5]); }
      rect(PX - 23, GROUND - 11, 14, 2, "#8b93a6");
      person(PX, Object.assign(base, { pose: "outL", armY: (age >> 6) % 2 }));
      return;
    }
    if (k === "eat") {
      const chew = (age >> 7) % 2;
      const yU = person(PX, Object.assign(base, { pose: "front", mouth: chew ? "open" : undefined, mood: 2 }));
      for (let i = 0; i < 5; i++) px(PX + 8 + i, yU + 9 - i, "#c89b3c");
      for (let i = 0; i < 5; i++) px(PX + 10 + i, yU + 9 - i, "#c89b3c");
      sprite([".nnnnnn.", "RRRRRRRR", "RWRRWRRW", ".RRRRRR."], { n: "#f2d27a", R: "#d24a3a", W: "#f1ede2" }, PX + 3, yU + 10);
      if ((age / 180 | 0) !== a.st) { a.st = age / 180 | 0; addPart({ type: "steam", x: PX + 4 + Math.random() * 7, y: yU + 7, vy: -14, life: 700, seed: a.st }); }
      return;
    }
    if (k === "wash") {
      rect(PX + 6, -TOP, 2, GROUND - 28 + TOP, "#8d97aa");
      sprite(["SSSSSSS", ".sssss."], { S: "#aab4c8", s: "#6c7388" }, PX + 4, GROUND - 28);
      const yU = person(PX, Object.assign(base, { pose: (age >> 7) % 2 ? "up" : "front", eyes: "closed", mood: 2, armY: 0 }));
      if ((age / 40 | 0) !== a.dr) { a.dr = age / 40 | 0; addPart({ type: "drop", x: PX + 4 + Math.random() * 7, y: GROUND - 26, vy: 90, g: 120, life: 500, floor: GROUND - 1 }); }
      if ((age / 160 | 0) !== a.bb) { a.bb = age / 160 | 0; addPart({ type: "bubble", x: PX - 2 + Math.random() * 16, y: yU + 2 + Math.random() * 12, vy: -10, vx: (Math.random() - 0.5) * 8, life: 600 }); }
      if (p > 0.7 && !a.sp) { a.sp = 1; for (let i = 0; i < 6; i++) addPart({ type: "spark", x: PX - 3 + Math.random() * 20, y: yU + Math.random() * 18, life: 500, c: "#ffffff", c2: "#8fd3ff" }); }
      return;
    }
    if (k === "sleep") {
      sprite(["MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM"], { M: "#7a5c8a" }, PX - 8, GROUND - 1, {});
      const br = (age >> 9) % 2;
      const o = OUTFIT[me.outfit];
      sprite([
        "..HHHH..........................",
        ".HHHHHH.....................",
        ".HSSSSH.QQQQQQQQQQQQQQQQQQ..",
        "WWSeeSSQQQQQQQQQQQQQQQQQQQQ.",
        "WWSSSSSQQqQQQQQQQQQQqQQQQQQQ",
        "WWWWWWWQQQQQQQQQQQQQQQQQQQQQ"
      ].map((r) => r.padEnd(28, ".").slice(0, 28)), { H: o.H, S: "#f0c29b", e: "#7a3b2e", W: "#f4f1ea", Q: br ? "#6c7fb0" : "#6779aa", q: "#4f5f8c" }, PX - 6, GROUND - 7 - br);
      cat(PX - 18);
      for (let i = 0; i < 3; i++) {
        const zt = ((age + i * 500) % 1500) / 1500;
        if (zt < 0.85) sprite(Z, { "#": "#e9eef6" }, PX - 2 + i * 2 + ((zt * 10) | 0), (GROUND - 12 - zt * 22) | 0, { shade: false });
      }
      return;
    }
    if (k === "study") {
      const yU = person(PX, Object.assign(base, { pose: "front", mood: 1 }));
      sprite([".WWWWBWWWW.", "WwwWWBWwwWW", "WWWWWBWWWWW", "WwwWWBWWwwW", "CCCCCCCCCCC"], { W: "#f4f1ea", w: "#8f98aa", B: "#c9c2b4", C: "#3f5f92" }, PX + 1, yU + 8);
      if (p > 0.5) {
        const on = ((age >> 7) % 2) || p > 0.75;
        sprite([".YYY.", "YYYYY", "YYWYY", ".YYY.", ".GGG."], { Y: on ? "#ffe24a" : "#a89a3c", W: "#ffffff", G: "#8d97aa" }, PX + 5, yU - 10);
        if (on) { px(PX + 2, yU - 10, "#ffe24a"); px(PX + 12, yU - 10, "#ffe24a"); px(PX + 7, yU - 13, "#ffe24a"); }
        if (!a.sp) { a.sp = 1; if (window.FX && FX.click) FX.click(); }
      }
      return;
    }
    if (k === "luck") {
      const yU = person(PX, Object.assign(base, { pose: p > 0.8 ? "up" : "front", mood: 2 }));
      const bx = PX - 3, by = yU - 16;
      sprite(["FFFFFFFFFFFFFFFFFFF", "F.....F.....F.....F", "F.....F.....F.....F", "F.....F.....F.....F", "F.....F.....F.....F", "F.....F.....F.....F", "FFFFFFFFFFFFFFFFFFF"], { F: "#c89b3c" }, bx, by, { shade: false });
      const SYM = [["#####", "...#.", "..#..", ".#...", ".#..."], [".#.#.", "#####", ".#.#.", "#####", ".#.#."], ["..#..", ".###.", "#####", ".###.", "..#.."]];
      const SC = ["#ff4a4a", "#6be08a", "#ffd34a"];
      const r = rng(Math.floor(a.t0));
      const final = [0, 1, 2].map(() => (r() * 3) | 0);
      for (let i = 0; i < 3; i++) {
        rect(bx + 1 + i * 6, by + 1, 5, 5, "#f4f1ea");
        const stopAt = 0.4 + i * 0.15;
        const s = p > stopAt ? final[i] : ((age / 70) | 0) % 3;
        sprite(SYM[s], { "#": SC[s] }, bx + 1 + i * 6, by + 1, { outline: false, shade: false });
      }
      if ((age / 150 | 0) !== a.sp) { a.sp = age / 150 | 0; addPart({ type: "spark", x: PX - 8 + Math.random() * 30, y: yU - 18 + Math.random() * 30, life: 300 }); }
      return;
    }
    if (k === "buy") {
      const yU = person(PX, Object.assign(base, { pose: p > 0.2 ? "outR" : "down", mood: 2, armY: 1 }));
      if (!a.out) { a.out = 1; for (let i = 0; i < 4; i++) addPart({ type: "coin", x: PX + 6, y: yU + 6, vx: 50 + i * 22, vy: -60 - i * 10, g: 200, life: 800, seed: i }); }
      if (p > 0.2 && ((p > 0.3) || ((age >> 5) & 1))) {
        sprite(["..h..h..", "..hhhh..", "BBBBBBBB", "BBBBBBBB", "BBBLLBBB", "BBBLLBBB", "BBBBBBBB"], { h: "#6c4a30", B: "#e07a9a", L: "#ffe24a" }, PX + 14, yU + 10);
      }
      if (p > 0.45 && !a.sp) { a.sp = 1; for (let i = 0; i < 5; i++) addPart({ type: "spark", x: PX + 14 + Math.random() * 10, y: yU + 6 + Math.random() * 10, life: 450 }); }
      return;
    }
    person(PX, base);
  }

  // ---------- 그리기 ----------
  function actors(t, id) {
    const me = who(id);
    const a = act && t - act.t0 < act.dur ? act : null;
    if (!a) act = null;
    const b = boom && t - boom.t0 < boom.dur ? boom : null;
    if (!a || !["office", "sleep"].includes(a.kind)) props((st && st.ownedAssets) || [], 122);
    const showCat = (st && st.day >= 3) || me.tierIdx > 0;
    if (b) {
      if (showCat) cat(88);
      person(PX, { outfit: me.outfit, mood: b.kind === "boom" ? 2 : 0, pose: b.kind === "boom" ? "up" : "slump", eyes: b.kind === "bust" ? "closed" : undefined, mouth: b.kind === "boom" ? "open" : undefined, walk: b.kind === "boom" ? (((t - b.t0) >> 7) % 2) : 1 });
      if (b.kind === "bust") sprite(["..GGGG....", ".GGGGGGGG.", "GGGGGGGGGG", ".GGGGGGGG."], { G: "#5d6577" }, PX + 2, GROUND - 32);
      return;
    }
    if (a) {
      if (showCat && !["office", "sleep"].includes(a.kind)) cat(a.kind === "scrap" || a.kind === "delivery" ? 88 : 84);
      drawAct(a, t, me);
      return;
    }
    if (showCat) cat(88);
    person(PX, { outfit: me.outfit, mood: me.mood, tired: me.tired });
    if (st && st.hygiene < 25) for (let i = 0; i < 3; i++) px(101 + ((frame >> 2) + i * 5) % 12, GROUND - 22 - ((frame + i * 3) % 6), "#8f9a6a");
  }

  // 이사 컷신: 0~650 걸어 나감 → 650~1050 화면 밀기 → 1050~1650 새 집으로 걸어 들어옴(고양이 따라옴)
  function drawMove(t) {
    const m = move, age = t - m.t0;
    const me = who(m.to);
    const legs = walkLeg(age);
    const stepTick = (age / 160) | 0;
    if (stepTick !== m.lastStep) { m.lastStep = stepTick; if (window.FX && FX.step && (age < 650 || (age > 1050 && age < 1650))) FX.step(); }
    if (age < 650) {
      paintBG(cx, m.from);
      cx.translate(0, TOP);
      const q = age / 650, x = PX + q * 104;
      cat(88 + Math.max(0, q - 0.15) * 120, true);
      person(x | 0, { outfit: who(m.from).outfit, mood: 2, legs, walk: legs });
    } else if (age < 1050) {
      const q = (age - 650) / 400;
      const s = Math.round(((1 - Math.cos(q * Math.PI)) / 2) * W / 2) * 2;
      paintBG(offA.getContext("2d"), m.from);
      paintBG(offB.getContext("2d"), m.to);
      cx.drawImage(offA, -s, 0);
      cx.drawImage(offB, W - s, 0);
      rect(W - s - 1, 0, 2, H, "#0a0814");
      cx.translate(0, TOP);
    } else {
      paintBG(cx, m.to);
      cx.translate(0, TOP);
      const q = Math.min(1, (age - 1050) / 600);
      const x = -16 + q * (PX + 16);
      cat(Math.min(88, -30 + Math.min(1, (age - 1050) / 680) * 118), q < 1);
      if (q < 1) person(x | 0, { outfit: me.outfit, mood: 2, legs, walk: legs });
      else person(PX, { outfit: me.outfit, mood: 2, pose: "up", walk: 0 });
    }
  }

  function drawBanner(t) {
    const b = banner, age = t - b.t0;
    if (age > b.dur) { banner = null; return; }
    const tc = crispText(b.text, "#ffe9a0"), td = crispText(b.text, "#14101c");
    const w = tc.width + 10, h = 17;
    const x = Math.max(2, Math.min(W - w - 2, Math.round(98 - w / 2)));
    const drop = Math.min(1, age / 240);
    let y = Math.round(-h + (h + 3) * (Math.floor(drop * 4) / 4));
    if (b.dur - age < 240) y = Math.round(3 - (h + 3) * (Math.floor(((240 - (b.dur - age)) / 240) * 4) / 4));
    rect(x - 1, y - 1, w + 2, h + 2, "#14101c");
    rect(x, y, w, h, "#2a2140");
    rect(x, y, w, 1, "#ffcf4a"); rect(x, y + h - 1, w, 1, "#ffcf4a"); rect(x, y, 1, h, "#ffcf4a"); rect(x + w - 1, y, 1, h, "#ffcf4a");
    rect(x + 1, y + h, w, 1, "#0a0814");
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.drawImage(td, x + 4 + ox, y + 2 + oy);
    cx.drawImage(tc, x + 4, y + 2);
    if ((age >> 7) % 2) { px(x + 2, y + 2, "#fff6c8"); px(x + w - 3, y + h - 3, "#fff6c8"); }
  }

  function draw() {
    if (!vcx || !st) return;
    const t = now();
    const dt = Math.min(100, lastT ? t - lastT : 16);
    lastT = t;
    frame = Math.floor(t / 125);
    updateTod(dt);
    cx = buf.getContext("2d");
    cx.imageSmoothingEnabled = false;
    if (move && t - move.t0 >= move.dur) move = null;
    if (move) drawMove(t);
    else {
      paintBG(cx, house);
      cx.translate(0, TOP);
      actors(t, house);
    }
    drawParts(t, dt);
    drawFloats(t);
    cx.setTransform(1, 0, 0, 1, 0, 0);
    // 잠·폭망은 장면 어둡게, 대박은 번쩍
    if (act && act.kind === "sleep" && !move) { cx.fillStyle = "rgba(10,14,40,0.28)"; cx.fillRect(0, 0, W, H); }
    let sx = 0, sy = 0;
    if (boom) {
      const age = t - boom.t0;
      if (age > boom.dur) boom = null;
      else if (boom.kind === "boom") {
        if (age < 260 && !reduced) { cx.fillStyle = `rgba(255,255,255,${[0.9, 0.65, 0.4, 0.15][(age / 65) | 0] || 0})`; cx.fillRect(0, 0, W, H); }
      } else {
        cx.fillStyle = "rgba(40,44,58,0.3)"; cx.fillRect(0, 0, W, H);
        if (age < 900 && !reduced) { const m = Math.ceil(2 * (1 - age / 900)); sx = ((age >> 5) % 2 ? 1 : -1) * m; sy = ((age >> 6) % 2 ? 1 : -1) * (m > 1 ? 1 : 0); }
      }
    }
    if (banner) drawBanner(t);
    vcx.setTransform(1, 0, 0, 1, 0, 0);
    vcx.imageSmoothingEnabled = false;
    vcx.fillStyle = "#0a0814";
    vcx.fillRect(0, 0, W, H);
    vcx.drawImage(buf, sx, sy);
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (ts - lastDraw < 33) return;
    lastDraw = ts;
    draw();
  }

  function pickTop() { return window.innerWidth >= 900 ? 18 : 0; }
  function sizeCanvases() {
    TOP = pickTop();
    H = 60 + TOP;
    for (const c of [vis, buf, offA, offB]) if (c && c.height !== H) { c.width = W; c.height = H; }
  }

  window.renderScene = function (state, housingId) {
    st = state;
    house = housingId || house;
    const host = document.getElementById("scene");
    if (!host) return "";
    if (!vis || !host.contains(vis)) {
      vis = document.createElement("canvas");
      vis.setAttribute("aria-label", "지금 사는 곳과 내 모습");
      host.innerHTML = "";
      host.appendChild(vis);
      vcx = vis.getContext("2d");
      buf = buf || document.createElement("canvas");
      offA = offA || document.createElement("canvas");
      offB = offB || document.createElement("canvas");
      sizeCanvases();
      if (document.fonts && document.fonts.load) document.fonts.load("12px Galmuri11").catch(() => {});
      if (!raf) raf = requestAnimationFrame(loop);
      window.addEventListener("resize", () => { const old = H; sizeCanvases(); if (H !== old) draw(); });
    }
    draw();
    return null;
  };

  // ---------- 공개 API (장면이 아직 없으면 아무것도 안 함) ----------
  window.sceneAct = function (kind) {
    if (!vcx || move) return 0;
    const dur = ACT_DUR[kind] || 1500;
    act = { kind: ACT_DUR[kind] ? kind : "office", t0: now(), dur };
    return dur;
  };

  window.sceneCoins = function (amount) {
    if (!vcx) return;
    const a = Number(amount) || 0;
    if (!a) return;
    const neg = a < 0;
    const n = Math.max(3, Math.min(20, Math.ceil(Math.log10(Math.abs(a) + 1) * 2.5)));
    const hx = PX + 6, hy = GROUND - 24;
    for (let i = 0; i < n; i++) {
      if (neg) addPart({ type: "coin", x: hx - 2 + Math.random() * 6, y: hy + 8, vx: (i % 2 ? 1 : -1) * (50 + Math.random() * 60), vy: -40 - Math.random() * 30, g: 60, life: 800 + Math.random() * 300, seed: i });
      else addPart({ type: "coin", x: hx, y: hy, vx: (Math.random() - 0.5) * 110, vy: -70 - Math.random() * 70, g: 240, life: 1100 + Math.random() * 300, floor: GROUND - 3, seed: i });
    }
    const stack = floats.filter((f) => now() - f.born < 600).length;
    floats.push({ s: fmt(a), x: PX + 7, y: GROUND - 30 - stack * 7 - (neg ? 6 : 0), neg, born: now() });
  };

  window.sceneMove = function (fromId, toId, nameKo) {
    if (!vcx) return 0;
    act = null;
    move = { from: fromId || house, to: toId || house, t0: now(), dur: 1800 };
    if (toId) house = toId;
    if (nameKo) banner = { text: String(nameKo), t0: now() + 950, dur: 1700 };
    draw();
    return 1800;
  };

  window.sceneBoom = function (kind, amount) {
    if (!vcx) return 0;
    const k = kind === "bust" ? "bust" : "boom";
    boom = { kind: k, t0: now(), dur: 1500 };
    act = null;
    if (k === "boom") {
      const n = 30 + Math.min(20, Math.floor(Math.log10(Math.abs(Number(amount) || 0) + 1) * 2));
      for (let i = 0; i < n; i++) addPart({ type: "coin", x: Math.random() * (W - 4), y: -TOP - 6 - Math.random() * 30, vx: (Math.random() - 0.5) * 20, vy: 40 + Math.random() * 50, g: 120, life: 1500, delay: Math.random() * 500, floor: GROUND - 3 + ((Math.random() * 4) | 0), seed: i });
      for (let i = 0; i < 10; i++) addPart({ type: "spark", x: 20 + Math.random() * 150, y: -TOP + Math.random() * (40 + TOP), life: 400 + Math.random() * 600, delay: Math.random() * 700 });
    } else {
      for (let i = 0; i < 70; i++) addPart({ type: "rain", x: Math.random() * (W + 30), y: -TOP - Math.random() * 60, vx: -45, vy: 150 + Math.random() * 40, life: 1500, delay: Math.random() * 600 });
    }
    if (amount) window.sceneCoins(k === "bust" ? -Math.abs(amount) : Math.abs(amount));
    return 1500;
  };
})();
