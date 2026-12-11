// ZERO TO EQUITY 도트 장면: 192×60 작은 캔버스에 점 단위로 그리고 크게 늘려 보여 준다.
// 사는 곳(5단계)·옷·표정·가진 자산·고양이가 그림에 보이고, 숨쉬기·눈 깜빡임·창문 불빛이 움직인다.
// 외부 그림 파일 없이 코드로만 그림(저작권 걱정 없음).
(function () {
  const W = 192, H = 60, GROUND = 51;
  let cv, cx, st = null, house = "street_box", frame = 0, timer = null;

  // ---------- 그리기 도구 ----------
  const rect = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const px = (x, y, c) => rect(x, y, 1, 1, c);
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("");
  }
  // 두 색을 바둑판으로 섞은 띠(도트 그라데이션)
  function band(y0, y1, cA, cB) {
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / Math.max(1, y1 - y0 - 1);
      for (let x = 0; x < W; x++) {
        const th = [0, 0.5, 0.25, 0.75][(x & 1) + ((y & 1) << 1)];
        px(x, y, t > th ? cB : cA);
      }
    }
  }
  function sky(stops) {
    const h = stops.length - 1, seg = Math.ceil(GROUND / h);
    for (let i = 0; i < h; i++) band(i * seg, Math.min(GROUND, (i + 1) * seg), stops[i], stops[i + 1]);
  }
  // 글자 지도 스프라이트: 테두리·오른쪽 그늘 자동
  function sprite(rows, pal, ox, oy, opt = {}) {
    const h = rows.length, w = rows[0].length;
    const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? rows[y][x] : ".");
    if (opt.outline !== false) {
      const oc = opt.outline || "#14101c";
      for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
        if (at(x, y) !== ".") continue;
        if (at(x - 1, y) !== "." || at(x + 1, y) !== "." || at(x, y - 1) !== "." || at(x, y + 1) !== ".") px(ox + x, oy + y, oc);
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (ch === "." || !pal[ch]) continue;
      const edge = at(x + 1, y) === "." || at(x, y + 1) === ".";
      px(ox + x, oy + y, edge && opt.shade !== false ? shade(pal[ch], 0.78) : pal[ch]);
    }
  }
  function rng(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
  function city(y0, h, seed, base, lit, winC, clip) {
    const r = rng(seed);
    let x = -2;
    if (clip) { cx.save(); cx.beginPath(); cx.rect(clip[0], clip[1], clip[2], clip[3]); cx.clip(); }
    while (x < W) {
      const bw = 7 + ((r() * 12) | 0), bh = (h * (0.35 + r() * 0.65)) | 0;
      rect(x, y0 + h - bh, bw, bh, base);
      rect(x, y0 + h - bh, bw, 1, shade(base, 1.35));
      for (let wy = y0 + h - bh + 2; wy < y0 + h - 1; wy += 3)
        for (let wx = x + 1; wx < x + bw - 1; wx += 2) {
          const on = r() < lit;
          const flick = on && ((wx * 7 + wy * 13 + (frame >> 4)) % 97 === 0);
          if (on && !flick) px(wx, wy, winC);
        }
      x += bw + 1;
    }
    if (clip) cx.restore();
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
  const OUTFIT = [
    { T: "#7b8190", L: "#7b8190", B: "#3e4350", K: "#2a2622", H: "#5b5048", G: "#e9b78f", patch: "#a37a48" },
    { T: "#e9e9ef", L: "#e9e9ef", B: "#3f5f92", K: "#3a3030", H: "#2d2420", G: "#e9b78f" },
    { T: "#7fb2e5", L: "#f4f6fb", B: "#283a66", K: "#2b1f1a", H: "#2d2420", G: "#e9b78f" },
    { T: "#2e3a59", L: "#f1f1f1", B: "#1e2436", K: "#120f0e", H: "#1a1412", G: "#e9b78f" },
    { T: "#1b1a22", L: "#c0392b", B: "#121118", K: "#0b0a0a", H: "#1a1412", G: "#f5c542" }
  ];
  function person(x, outfit, mood, tired) {
    const o = OUTFIT[outfit];
    const rows = BODY.map((r) => r.slice());
    const blink = frame % 46 < 2;
    const mouth = mood === 0 ? ["...SSSSSSS....", "....SMMMS....."] : mood === 2 ? ["...SMSSSMS....", "....SMMMS....."] : ["...SSMMMSS....", "....SSSSS....."];
    rows[6] = mouth[0];
    rows[7] = mouth[1];
    if (blink || tired) rows[4] = "..SSSSSSSSS...";
    if (tired) rows[4] = "..SSMMSMMSS...";
    if (outfit === 4) { rows[8] = "...TTWLWTTT..."; rows[9] = "..TTTWLWTTTT.."; }
    if (outfit === 3) { rows[8] = "...TTLLLTTT..."; rows[9] = "..TTTTLTTTTT.."; }
    const pal = { H: o.H, S: "#f0c29b", E: "#1d1620", M: mood === 0 ? "#7a3b2e" : "#b5523f", T: o.T, L: o.L, W: "#f1f1f1", B: o.B, K: o.K, G: o.G };
    const bob = tired ? 1 : (frame >> 3) % 2;
    // 다리는 그대로, 윗몸만 1px 숨쉬기
    sprite(rows.slice(14), pal, x, GROUND - 6, {});
    sprite(rows.slice(0, 14), pal, x, GROUND - 20 + bob, {});
    if (o.patch) { px(x + 8, GROUND - 9 + bob, o.patch); px(x + 9, GROUND - 9 + bob, o.patch); px(x + 8, GROUND - 8 + bob, o.patch); }
    if (tired) {
      const z = (frame >> 3) % 3;
      cx.fillStyle = "#cfd6e6";
      cx.font = "5px monospace";
      if (z > 0) px(x + 13, GROUND - 23 - z, "#cfd6e6");
      if (z > 1) px(x + 15, GROUND - 26 - z, "#cfd6e6");
    }
  }

  // ---------- 고양이(박스집에서 만난 길고양이가 계속 따라온다) ----------
  function cat(x) {
    const tail = (frame >> 2) % 4 < 2;
    sprite([
      tail ? ".......K" : "......K.",
      "K.K...K.",
      "KKKK.KK.",
      "KYKK.K..",
      "KKKKKK..",
      ".KKKKK..",
      ".K.K.K.K"
    ], { K: "#3b3534", Y: "#e6d35a" }, x, GROUND - 7, { shade: false });
  }

  // ---------- 가진 자산 소품 ----------
  function props(owned, x) {
    if (owned.includes("micro_saas")) {
      sprite(["CCCCCCC", "CDDDDDC", "CDDDDDC", "CCCCCCC", "AAAAAAAAA"].map((r) => r.padEnd(9, ".")), { C: "#262b38", D: frame % 20 < 10 ? "#4fd1e8" : "#3cb6cc", A: "#8b93a6" }, x, GROUND - 5);
      x += 12;
    }
    if (owned.includes("vlog")) {
      sprite(["..CCCR", "..CDCC", "..CCCC", "...P..", "..P.P.", ".P...P", "P.....P".slice(0, 6)], { C: "#1f222b", D: "#6aa8ff", R: frame % 12 < 6 ? "#ff4a4a" : "#5a1f1f", P: "#8a90a0" }, x, GROUND - 7);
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
  const ROOMS = {
    street_box() {
      sky(["#0b0f22", "#151a36", "#22264a"]);
      for (let i = 0; i < 14; i++) { const r = rng(3 + i); px((r() * W) | 0, (r() * 18) | 0, i % 3 ? "#7d86b8" : "#d7dcff"); }
      city(14, 37, 7, "#141834", 0.16, "#e8c76a");
      city(24, 27, 19, "#1c2142", 0.22, "#f0d27a");
      rect(0, GROUND, W, H - GROUND, "#2a2b33");
      for (let x = 0; x < W; x += 12) rect(x, GROUND, 1, H - GROUND, "#33343e");
      rect(0, GROUND, W, 1, "#4a4c58");
      // 가로등과 빛
      rect(30, 16, 2, GROUND - 16, "#3b3f4e");
      rect(30, 15, 9, 2, "#3b3f4e");
      rect(37, 17, 4, 2, frame % 60 < 57 ? "#ffe9a0" : "#8a7a4a");
      for (let y = 19; y < GROUND; y++) for (let x = 39 - (y - 19) / 2; x < 39 + (y - 19) / 2; x++) if (((x | 0) + y) % 3 === 0) px(x, y, "#3b3a3a");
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
      // 웅덩이에 비친 가로등
      rect(40, GROUND + 3, 10, 1, "#3d4860"); px(43 + ((frame >> 3) % 4), GROUND + 3, "#ffe9a0");
    },
    goshiwon() {
      rect(0, 0, W, GROUND, "#3b3a45");
      for (let x = 0; x < W; x += 6) rect(x, 0, 1, GROUND, "#423f4c");
      rect(0, GROUND, W, H - GROUND, "#5b4636");
      for (let x = 0; x < W; x += 8) rect(x, GROUND, 1, H - GROUND, "#4f3c2f");
      // 작은 창
      rect(18, 8, 22, 16, "#1a2040"); city(10, 14, 5, "#232a52", 0.3, "#e8c76a", [18, 8, 22, 16]);
      rect(17, 7, 24, 1, "#c8c2b4"); rect(17, 24, 24, 2, "#c8c2b4"); rect(17, 7, 1, 18, "#c8c2b4"); rect(40, 7, 1, 18, "#c8c2b4"); rect(28, 7, 1, 18, "#c8c2b4");
      // 좁은 침대
      sprite(["WWWWWWWWWWWWWWWWWWWWWWWWW", "PPPBBBBBBBBBBBBBBBBBBBBBB", "FFFFFFFFFFFFFFFFFFFFFFFFF", "F.......................F", "F.......................F"], { W: "#f0ede6", P: "#cfc9bf", B: "#6c7fb0", F: "#7a5c43" }, 60, GROUND - 5);
      // 책상과 스탠드
      rect(98, GROUND - 12, 26, 2, "#9a7a5a"); rect(99, GROUND - 10, 2, 10, "#7a5c43"); rect(121, GROUND - 10, 2, 10, "#7a5c43");
      rect(116, GROUND - 19, 1, 7, "#2b2b30"); rect(113, GROUND - 20, 6, 2, "#2b2b30"); rect(114, GROUND - 18, 4, 1, "#ffe3a0");
      rect(102, GROUND - 15, 6, 3, "#c94f4f"); rect(103, GROUND - 16, 6, 1, "#e5d27a");
      // 빨랫줄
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
      // 큰 창 + 커튼
      rect(14, 6, 46, 26, "#152040");
      for (let i = 0; i < 10; i++) { const r = rng(40 + i); px(16 + ((r() * 42) | 0), 8 + ((r() * 8) | 0), "#9fb0ff"); }
      city(16, 16, 11, "#202c56", 0.38, "#f1d57d", [14, 6, 46, 26]);
      rect(13, 5, 48, 1, "#e9e2d8"); rect(13, 32, 48, 2, "#e9e2d8"); rect(36, 6, 1, 26, "#e9e2d8");
      rect(9, 4, 6, 30, "#c25d5d"); rect(59, 4, 6, 30, "#c25d5d"); rect(10, 4, 1, 30, "#a84848"); rect(63, 4, 1, 30, "#a84848");
      // 침대
      sprite(["P.................................", "PWWWW.............................", "PWWWWBBBBBBBBBBBBBBBBBBBBBBBBBBBBB", "PBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB", "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF", "F................................F"], { P: "#7a5638", W: "#f4f1ea", B: "#e0a85a", F: "#6a4a30" }, 16, GROUND - 6);
      // 냉장고, 시계, 러그, 화분
      sprite(["FFFFFFF", "FFFFFFF", "FFFFFhF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFhF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF", "FFFFFFF"], { F: "#dfe5ee", h: "#8f98aa" }, 176, GROUND - 16);
      sprite([".WWW.", "WWWWW", "WWKWW", "WWWWW", ".WWW."], { W: "#f3efe4", K: "#2b2b2b" }, 128, 10);
      px(130, 11 + ((frame >> 5) % 2), "#c0392b");
      rect(118, GROUND, 34, 2, "#b7584a");
      sprite(["..GG..", ".GGGG.", "GGGGGG", ".GGGG.", "..PP..", ".PPPP.", ".PPPP."], { G: "#3fa45a", P: "#b8693c" }, 160, GROUND - 7);
    },
    officetel() {
      rect(0, 0, W, GROUND, "#1c2233");
      rect(6, 3, 120, 40, "#0c1430");
      for (let i = 0; i < 16; i++) { const r = rng(90 + i); px(8 + ((r() * 116) | 0), 4 + ((r() * 10) | 0), "#aebcff"); }
      city(10, 33, 23, "#17204a", 0.5, "#f4d67e", [6, 3, 120, 40]);
      city(20, 23, 47, "#1f2a5c", 0.55, "#ffe28a", [6, 3, 120, 40]);
      for (const x of [5, 45, 85, 125]) rect(x, 2, 2, 42, "#aab4c8");
      rect(5, 2, 122, 2, "#aab4c8"); rect(5, 42, 122, 2, "#aab4c8");
      rect(0, GROUND - 4, W, 4, "#2a3146");
      rect(0, GROUND, W, H - GROUND, "#c9d1dc");
      for (let x = 0; x < W; x += 16) rect(x, GROUND, 1, H - GROUND, "#b3bccb");
      px(((frame >> 1) % W), GROUND + 4, "#eef2f7");
      // 책상, 모니터 2대, 의자
      rect(134, GROUND - 13, 54, 2, "#e8ecf2"); rect(136, GROUND - 11, 2, 11, "#8d97aa"); rect(184, GROUND - 11, 2, 11, "#8d97aa");
      sprite(["MMMMMMMMMM", "MDDDDDDDDM", "MDDDDDDDDM", "MDDDDDDDDM", "MMMMMMMMMM", "....MM...."], { M: "#20232c", D: frame % 30 < 15 ? "#3ab3ff" : "#3aa0e8" }, 140, GROUND - 20);
      sprite(["MMMMMMMMMM", "MDDDDDDDDM", "MDDDDDDDDM", "MDDDDDDDDM", "MMMMMMMMMM", "....MM...."], { M: "#20232c", D: "#9b7cf6" }, 155, GROUND - 20);
      sprite(["..CCCC..", "..CCCC..", "..CCCC..", "CCCCCCCC", "...PP...", "..P..P.."], { C: "#2c3142", P: "#6c7388" }, 171, GROUND - 6);
    },
    penthouse() {
      sky(["#3a1f6b", "#8a3a8a", "#e0644a", "#f6a93b", "#ffd27a"]);
      rect(150, 30, 14, 8, "#fff1b0"); rect(152, 28, 10, 12, "#fff1b0");
      city(22, 29, 41, "#2a1838", 0.28, "#ffd88a");
      city(32, 19, 77, "#1e1028", 0.33, "#ffe3a0");
      for (const x of [0, 48, 96, 144, 191]) rect(x, 0, 1, GROUND, "#f6d77a");
      rect(0, GROUND, W, H - GROUND, "#2b2522"); rect(0, GROUND, W, 1, "#d4a843");
      for (let x = 4; x < W; x += 14) rect(x, GROUND + 3, 6, 1, "#3a312b");
      // 소파
      sprite(["WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "WWWccccccccccccccccccccccccWWW", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "G..........................G.."], { W: "#efe8dc", c: "#d8cdb8", G: "#c89b3c" }, 10, GROUND - 6);
      // 샹들리에
      rect(70, 0, 1, 5, "#c89b3c"); sprite(["Y.Y.Y", "YYYYY", ".Y.Y."], { Y: frame % 24 < 12 ? "#ffe9a0" : "#ffd36a" }, 68, 5, { shade: false });
      sprite(["..GGGG..", ".GGGGGG.", "GGGGGGGG", "GGGGGGGG", ".GGGGGG.", "...PP...", "..PPPP..", "..PPPP..", "..PPPP.."], { G: "#2f8f4e", P: "#c89b3c" }, 176, GROUND - 9);
    }
  };

  function draw() {
    if (!cx || !st) return;
    cx.clearRect(0, 0, W, H);
    (ROOMS[house] || ROOMS.street_box)();
    const tierIdx = { street_box: 0, goshiwon: 1, oneroom: 2, officetel: 3, penthouse: 4 }[house] || 0;
    const nw = typeof calcNetWorth === "function" ? calcNetWorth() : 0;
    const wealthIdx = nw >= 100000000 ? 4 : nw >= 20000000 ? 3 : nw >= 3000000 ? 2 : nw >= 300000 ? 1 : 0;
    const outfit = Math.max(tierIdx, wealthIdx);
    const mood = st.mental < 20 || st.stamina < 15 ? 0 : st.mental >= 60 && st.stamina >= 50 ? 2 : 1;
    const tired = st.stamina < 15;
    props(st.ownedAssets || [], 122);
    person(100, outfit, mood, tired);
    if (st.hygiene < 25) for (let i = 0; i < 3; i++) px(101 + ((frame >> 2) + i * 5) % 12, GROUND - 22 - ((frame + i * 3) % 6), "#8f9a6a");
    if (st.day >= 3 || tierIdx > 0) cat(88);
    frame++;
  }

  window.renderScene = function (state, housingId) {
    st = state;
    house = housingId;
    const host = document.getElementById("scene");
    if (!host) return "";
    if (!cv || !host.contains(cv)) {
      cv = document.createElement("canvas");
      cv.width = W;
      cv.height = H;
      cv.setAttribute("aria-label", "지금 사는 곳과 내 모습");
      host.innerHTML = "";
      host.appendChild(cv);
      cx = cv.getContext("2d");
      if (!timer) timer = setInterval(draw, 125);
    }
    draw();
    return null;
  };
})();
