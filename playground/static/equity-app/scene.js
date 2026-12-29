/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// ZERO TO EQUITY 도트 장면 (5차): 내부 해상도를 두 배(384×120, PC 는 위로 늘려 384×156)로 올려 다시 그림.
// - 사람·고양이는 새 해상도로 직접 찍은 스프라이트(얼굴·머리·손, 3단 명암, 색 테두리).
// - 집 5단계 방은 벽 질감·원근 바닥·가구 그림자·창문 빛줄기·밤 조명이 있는 정적 층(캐시) + 움직이는 층.
// - 시간대: 하늘 띠 + 바깥 도시(낮/밤 두 장 캐시를 섞음) + 방 안은 곱하기 색으로 물들이고 등불은 더하기로 빛남.
// - 행동 연출·입자 코드는 예전 192 좌표를 그대로 쓰고 2배 도구(rect/px/sprite)가 새 캔버스에 맞춰 그린다.
// 외부 그림 파일 없이 코드로만 그림(저작권 걱정 없음). 공개 API: renderScene, sceneAct, sceneCoins, sceneMove, sceneBoom.
(function () {
  // N* = 새(2배) 좌표, 이름 없는 것 = 예전 192 좌표(행동 연출용)
  const NW = 384, NH = 120, NG = 102, WALLB = 92;
  const OW = 192, GROUND = 51, PX = 100;
  let TOP = 0, NTOP = 0, OH = 60, NHT = 120;
  const W = OW;
  let vis, vcx, buf, cx, offA, offB, nearC, maskC;
  let st = null, house = "street_box", frame = 0, raf = 0, lastDraw = 0, lastT = 0, tNow = 0;
  let act = null, move = null, boom = null, banner = null;
  let parts = [], floats = [];
  let todCur = null;
  const now = () => performance.now();
  const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 색 도구 ----------
  const RGB = new Map();
  const hexRgb = (h) => { let v = RGB.get(h); if (!v) { const n = parseInt(h.slice(1, 7), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; RGB.set(h, v); } return v; };
  const rgbHex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  function shade(hex, k) { return rgbHex(hexRgb(hex).map((v) => v * k)); }
  function mix(a, b, k) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A.map((v, i) => v + (B[i] - v) * k)); }
  const INK = "#14101c";
  const lit = (c, k = 0.22) => mix(c, "#fff4d8", k); // 밝은 쪽은 따뜻하게
  const dk = (c, k = 0.3) => mix(c, "#24183a", k); // 어두운 쪽은 차갑게(색 이동 명암)
  function rng(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

  // ---------- 그리기 도구 (새 좌표) ----------
  const nr = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const np = (x, y, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const PAT = new Map();
  function dither(x, y, w, h, c, ph = 0) { // 바둑판 반투명 느낌
    let p = PAT.get(c + ph);
    if (!p) {
      const k = document.createElement("canvas"); k.width = 2; k.height = 2;
      const g = k.getContext("2d"); g.fillStyle = c; g.fillRect(ph, 0, 1, 1); g.fillRect(1 - ph, 1, 1, 1);
      p = cx.createPattern(k, "repeat"); if (PAT.size > 200) PAT.clear(); PAT.set(c + ph, p);
    }
    cx.fillStyle = p; cx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  // 3단 명암 상자 + 색 테두리
  function box(x, y, w, h, c, o = {}) {
    if (o.ol !== false) nr(x - 1, y - 1, w + 2, h + 2, o.olc || mix(c, INK, 0.72));
    nr(x, y, w, h, c);
    nr(x, y, w, 1, lit(c, o.hk || 0.25));
    if (!o.noside) nr(x + w - 1, y + 1, 1, h - 1, dk(c, 0.22));
    nr(x, y + h - 1, w, 1, dk(c, 0.3));
  }
  // 바닥에 닿는 곳의 부드러운 그늘(디더)
  function ao(x, y, w, k = 1) {
    nr(x, y, w, 1, `rgba(12,8,24,${0.38 * k})`);
    dither(x - 1, y + 1, w + 2, 1, `rgba(12,8,24,${0.32 * k})`);
    dither(x + 1, y + 2, w - 2, 1, `rgba(12,8,24,${0.2 * k})`, 1);
  }
  function ellShadow(x, y, rx, ry, a = 0.3) {
    for (let j = -ry; j <= ry; j++) {
      const hw = Math.round(rx * Math.sqrt(1 - (j * j) / ((ry + 0.5) * (ry + 0.5))));
      if (Math.abs(j) === ry) dither(x - hw, y + j, hw * 2, 1, `rgba(12,8,24,${a})`, (j + 8) & 1);
      else nr(x - hw, y + j, hw * 2, 1, `rgba(12,8,24,${a})`);
    }
  }
  function speckle(x, y, w, h, c, n, seed) { const r = rng(seed); for (let i = 0; i < n; i++) np(x + r() * w, y + r() * h, c); }

  // ---------- 글자 지도 스프라이트 → 캐시 캔버스 ----------
  // s=2 는 예전 좌표용(블록마다 1px 밝은 윗변·어두운 오른/아랫변), 테두리는 이웃 색을 어둡게 한 "색 테두리"
  const SPR = new Map();
  function compile(rows, pal, s, opt) {
    const key = s + "|" + (opt.outline === false ? "-" : opt.outline || "o") + (opt.shade === false ? "f" : "s") + rows.join("/") + JSON.stringify(pal);
    let cv = SPR.get(key);
    if (cv) return cv;
    const h = rows.length; let w = 0; for (const r of rows) w = Math.max(w, r.length);
    const pad = opt.outline === false ? 0 : 1;
    const CW = w * s + pad * 2, CH = h * s + pad * 2;
    const g = new Array(CW * CH).fill(null);
    const cell = (x, y) => { if (y < 0 || y >= h || x < 0) return null; const ch = rows[y][x]; return ch && ch !== "." && pal[ch] ? pal[ch] : null; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const col = cell(x, y); if (!col) continue;
      const rgb = hexRgb(col);
      const eR = !cell(x + 1, y), eB = !cell(x, y + 1), eT = !cell(x, y - 1), eL = !cell(x - 1, y);
      for (let sy = 0; sy < s; sy++) for (let sx = 0; sx < s; sx++) {
        let c = rgb;
        if (opt.shade !== false) {
          if (s === 1) { if (eR || eB) c = rgb.map((v) => v * 0.8); }
          else if ((eR && sx === s - 1) || (eB && sy === s - 1)) c = [rgb[0] * 0.74, rgb[1] * 0.74, rgb[2] * 0.8];
          else if ((eT && sy === 0) || (eL && sx === 0 && sy === 0)) c = rgb.map((v) => v + (255 - v) * 0.2);
        }
        g[(pad + y * s + sy) * CW + pad + x * s + sx] = c;
      }
    }
    const out = g.slice();
    if (pad) {
      const fixed = typeof opt.outline === "string" ? hexRgb(opt.outline) : null, ink = hexRgb(INK);
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
        const i = y * CW + x; if (g[i]) continue;
        const up = y > 0 && g[i - CW];
        const n = up || (y < CH - 1 && g[i + CW]) || (x > 0 && g[i - 1]) || (x < CW - 1 && g[i + 1]);
        if (!n) continue;
        out[i] = fixed || n.map((v, j) => v + (ink[j] - v) * (up ? 0.86 : 0.7));
      }
    }
    cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
    const gx = cv.getContext("2d"), id = gx.createImageData(CW, CH), d = id.data;
    for (let i = 0; i < out.length; i++) { const c = out[i]; if (!c) continue; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
    gx.putImageData(id, 0, 0);
    cv._pad = pad;
    if (SPR.size > 900) SPR.clear();
    SPR.set(key, cv);
    return cv;
  }
  function nsp(rows, pal, x, y, opt = {}) { // 새 좌표, 1배
    const c = compile(rows, pal, 1, Object.assign({ shade: false }, opt));
    cx.drawImage(c, Math.round(x) - c._pad, Math.round(y) - c._pad);
  }

  // ---------- 예전 좌표(192) 도구: 2배로 찍는다 ----------
  const rect = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x * 2), Math.round(y * 2), Math.max(1, Math.round(w * 2)), Math.max(1, Math.round(h * 2))); };
  const px = (x, y, c) => rect(x, y, 1, 1, c);
  function sprite(rows, pal, ox, oy, opt = {}) {
    const c = compile(rows, pal, 2, opt);
    cx.drawImage(c, Math.round(ox * 2) - c._pad, Math.round(oy * 2) - c._pad);
  }

  // ---------- 시간 따라 하늘 (AP 쓴 만큼 아침→낮→노을→밤, 밤→아침은 앞으로 넘어감) ----------
  const TK = [0, 0.3, 0.62, 0.9, 1.0, 1.25];
  const TSKY = [
    ["#4e5fae", "#b6a2cf", "#ffc9a1"],
    ["#2c78d8", "#61aaee", "#c3e5fb"],
    ["#33246e", "#ad4679", "#ff9d47"],
    ["#070a1c", "#0f1533", "#1e2552"],
    ["#070a1c", "#0f1533", "#1e2552"],
    ["#4e5fae", "#b6a2cf", "#ffc9a1"]
  ];
  const TDAY = [0.75, 1, 0.45, 0, 0, 0.75];
  // 방·거리(가까운 층)에 곱할 빛 색
  const TMUL = ["#efdbe0", "#ffffff", "#ffb58c", "#525c98", "#525c98", "#efdbe0"];
  let TOD = { t: 0, sky: TSKY[0], day: 0.75, dark: 0.25, mul: TMUL[0], nf: 0 };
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
      mul: mix(TMUL[i], TMUL[i + 1], k),
      nf: Math.max(0, Math.min(1, (1 - day - 0.3) / 0.6)) // 불 켜는 정도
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
    if (g < todCur - 0.001) g += 1.25;
    const d = g - todCur;
    todCur += Math.sign(d) * Math.min(Math.abs(d), dt * 0.0009);
    if (todCur >= 1.25) todCur -= 1.25;
    TOD = todAt(todCur);
  }
  // 하늘: 6px 띠 + 경계 2줄 디더(크게 늘려도 깔끔)
  function skyFill(y, h) {
    const s = TOD.sky, n = Math.ceil(h / 8);
    const col = (k) => (k < 0.5 ? mix(s[0], s[1], k * 2) : mix(s[1], s[2], (k - 0.5) * 2));
    for (let i = 0; i < n; i++) {
      const c = col(i / Math.max(1, n - 1));
      nr(0, y + i * 8, NW, 8, c);
      if (i < n - 1) dither(0, y + i * 8 + 6, NW, 2, col((i + 1) / Math.max(1, n - 1)), i & 1);
    }
  }
  function stars(seed, y, h) {
    const k = Math.round(46 * Math.max(0, (TOD.dark - 0.35) / 0.65));
    const r = rng(seed);
    for (let i = 0; i < k; i++) {
      const x = r() * NW, yy = y + r() * h, big = r() < 0.12, tw = ((frame + i * 7) % 23) < 2;
      if (tw) continue;
      np(x, yy, i % 3 ? "#7d86c0" : "#e2e6ff");
      if (big && !((frame + i) % 11 < 3)) { np(x - 1, yy, "#5b649a"); np(x + 1, yy, "#5b649a"); np(x, yy - 1, "#5b649a"); np(x, yy + 1, "#5b649a"); }
    }
  }
  const GLOW = new Map();
  function glowImg(rx, ry, c) { // 단계진 타원 빛(4겹)
    const key = rx + "," + ry + c;
    let g = GLOW.get(key);
    if (g) return g;
    g = document.createElement("canvas"); g.width = rx * 2; g.height = ry * 2;
    const x = g.getContext("2d"); x.fillStyle = c;
    [1, 0.78, 0.55, 0.32].forEach((f, bi) => {
      x.globalAlpha = 0.2;
      const ryf = ry * f;
      for (let j = -Math.floor(ryf); j < ryf; j++) {
        const hw = Math.round(rx * f * Math.sqrt(Math.max(0, 1 - ((j + 0.5) * (j + 0.5)) / (ryf * ryf))));
        if (bi === 0) { for (let i = rx - hw + ((j + ry) & 1); i < rx + hw; i += 2) x.fillRect(i, ry + j, 1, 1); } // 바깥 띠는 바둑판으로 부드럽게
        else x.fillRect(rx - hw, ry + j, hw * 2, 1);
      }
    });
    GLOW.set(key, g);
    return g;
  }
  function glow(x, y, rx, ry, c, a) { if (a <= 0.01) return; const g = glowImg(rx, ry, c); cx.globalAlpha = Math.min(1, a); cx.drawImage(g, Math.round(x - rx), Math.round(y - ry)); cx.globalAlpha = 1; }
  function sunMoon() {
    const t = TOD.t;
    if (t < 0.88) {
      const p = t / 0.88;
      const x = 26 + p * 330, y = 74 - Math.sin(p * Math.PI) * (62 + NTOP * 0.7);
      const c = t < 0.45 ? mix("#fff0b8", "#fffbe6", Math.min(1, t / 0.3)) : mix("#fffbe6", "#ff8f3a", Math.min(1, (t - 0.45) / 0.3));
      cx.globalCompositeOperation = "lighter";
      glow(x, y, 30, 30, c, 0.35);
      cx.globalCompositeOperation = "source-over";
      for (let j = -7; j <= 7; j++) { const hw = Math.round(Math.sqrt(56 - j * j + 0.5)); nr(x - hw, y + j, hw * 2, 1, c); }
      for (let j = -5; j <= -2; j++) { const hw = Math.round(Math.sqrt(16 - (j + 3) * (j + 3))); nr(x - 4 - hw / 2, y + j, hw, 1, mix(c, "#ffffff", 0.6)); }
    }
    if (t > 0.8 && t < 1.15) {
      const mx = 318, my = 14 - NTOP * 0.6;
      cx.globalCompositeOperation = "lighter"; glow(mx, my, 22, 22, "#8f96d8", 0.35); cx.globalCompositeOperation = "source-over";
      for (let j = -6; j <= 6; j++) { const hw = Math.round(Math.sqrt(40 - j * j + 0.5)); nr(mx - hw, my + j, hw * 2, 1, "#f2eecf"); }
      for (let j = -6; j <= 6; j++) { const hw = Math.round(Math.sqrt(36 - j * j + 0.5)); if (hw > 0) nr(mx - hw + 4, my + j - 1, hw * 2, 1, TOD.sky[0]); }
      np(mx - 4, my + 1, "#d2cdb0"); np(mx - 3, my + 3, "#d2cdb0"); np(mx - 5, my - 2, "#d2cdb0");
    }
  }
  const CLOUD = ["......AAAA..........", "....AAAAAAAA..AAA...", "..AAAAAAAAAAAAAAAAA.", ".AAAAAAAAAAAAAAAAAAA", "BBBBBBBBBBBBBBBBBBBB", ".BBBBBBBBBBBBBBBBBB."];
  const CLOUD2 = ["...AAA.......", ".AAAAAAA.AA..", "AAAAAAAAAAAAA", "BBBBBBBBBBBBB"];
  function clouds(y, h) {
    const t = tNow;
    const A = TOD.t > 0.85 && TOD.t < 1.05 ? "#2b3260" : mix(mix("#ffffff", "#ffc4b0", Math.max(0, (TOD.t - 0.45) / 0.3) * (TOD.t < 0.9 ? 1 : 0)), "#2b3260", TOD.dark * 0.9);
    const B = mix(A, TOD.sky[0], 0.35);
    for (let i = 0; i < 4; i++) {
      const sp = 0.0016 + i * 0.0007;
      const x = ((i * 131 + t * sp) % (NW + 90)) - 60;
      nsp(i % 2 ? CLOUD2 : CLOUD, { A, B }, x, y + ((i * 37) % Math.max(8, h)), { outline: false });
    }
  }
  function birds(y) {
    if (TOD.day < 0.5) return;
    const t = tNow % 26000;
    if (t > 9000) return;
    const bx = -20 + t * 0.048;
    for (let i = 0; i < 3; i++) {
      const x = bx - i * 9, yy = y + i * 4 + Math.sin((t + i * 300) / 300) * 2, f = ((frame + i) >> 1) % 2;
      nsp(f ? ["K.K", ".K."] : [".K.", "K.K"], { K: "#2a2a44" }, x, yy, { outline: false });
    }
  }
  function plane(y) {
    if (TOD.nf < 0.3) return;
    const x = (tNow * 0.012) % (NW + 40) - 20;
    np(x, y, "#9aa0c0"); np(x + 1, y, "#9aa0c0");
    if ((frame % 8) < 2) np(x + 2, y, "#ff5050"); else if ((frame % 8) === 4) np(x - 1, y, "#ffffff");
  }

  // ---------- 도시(낮·밤 두 장을 캐시해 섞음) ----------
  const CITY = {
    far: { seed: 7, minH: 34, maxH: 76, wMin: 14, wMax: 30, day: ["#b4c1dc", "#a1afcf", "#cdd7ea"], night: ["#1b2147", "#161b3c", "#262d5a"], win: [1, 1, 3, 3], dayWin: "#c9d6ec", lit: ["#c9a85e", "#8e9ad0", "#d8bd76"], p: 0.22 },
    mid: { seed: 19, minH: 24, maxH: 58, wMin: 18, wMax: 38, day: ["#8b9ac0", "#7787b0", "#a6b3d2"], night: ["#141936", "#10142c", "#1f2548"], win: [2, 2, 4, 4], dayWin: "#b9cbe6", lit: ["#f0cf7a", "#ffe3a0", "#9fc3ff"], p: 0.3 },
    near: { seed: 41, minH: 14, maxH: 40, wMin: 26, wMax: 54, day: ["#67749c", "#57638b", "#8390b6"], night: ["#0e1129", "#0b0d21", "#191d3c"], win: [2, 3, 5, 5], dayWin: "#a9c1e0", lit: ["#ffd88a", "#ffe9b5", "#ffb870", "#bfe0ff"], p: 0.38, detail: 1 }
  };
  const CITYC = {};
  function buildCity(spec, night) {
    const c = document.createElement("canvas"); c.width = NW; c.height = spec.maxH + 14;
    const prev = cx; cx = c.getContext("2d");
    const r = rng(spec.seed), base = c.height;
    const [face, side, top] = night ? spec.night : spec.day;
    let x = -4;
    while (x < NW) {
      const bw = spec.wMin + ((r() * (spec.wMax - spec.wMin)) | 0), bh = (spec.minH + r() * (spec.maxH - spec.minH)) | 0;
      const y = base - bh, sw = Math.max(2, (bw * 0.22) | 0);
      nr(x, y, bw, bh, face);
      nr(x + bw - sw, y, sw, bh, side);
      nr(x, y, bw, 1, top);
      const kind = r();
      if (kind < 0.25 && bh > 20) { nr(x + 3, y - 3, bw - 6, 3, face); nr(x + 3, y - 3, bw - 6, 1, top); } // 계단 지붕
      else if (kind < 0.45) { const ax = x + 3 + ((r() * (bw - 6)) | 0); nr(ax, y - 8, 1, 8, side); if (night) np(ax, y - 9, "#ff4a4a"); else np(ax, y - 9, side); }
      else if (kind < 0.6 && spec.detail) { nr(x + 4, y - 5, 6, 4, side); nr(x + 4, y - 5, 6, 1, top); nr(x + 5, y - 1, 1, 1, side); nr(x + 8, y - 1, 1, 1, side); }
      const [ww, wh, sx, sy] = spec.win;
      for (let wy = y + 3; wy < base - wh - 1; wy += sy)
        for (let wx = x + 2; wx < x + bw - sw - ww; wx += sx) {
          const q = r();
          if (night) { if (q < spec.p) nr(wx, wy, ww, wh, spec.lit[(q * 97 | 0) % spec.lit.length]); }
          else nr(wx, wy, ww, wh, q < 0.3 ? mix(spec.dayWin, "#ffffff", 0.4) : q < 0.8 ? spec.dayWin : mix(spec.dayWin, face, 0.6));
        }
      x += bw + 1 + ((r() * 3) | 0);
    }
    cx = prev;
    return c;
  }
  function city(id, baseY) {
    const spec = CITY[id];
    if (!CITYC[id]) CITYC[id] = [buildCity(spec, false), buildCity(spec, true)];
    const [d, n] = CITYC[id];
    const y = Math.round(baseY - d.height);
    if (TOD.dark < 0.98) cx.drawImage(d, 0, y);
    if (TOD.dark > 0.02) { cx.globalAlpha = Math.min(1, TOD.dark * 1.15); cx.drawImage(n, 0, y); cx.globalAlpha = 1; }
    // 지는 해: 아래쪽 안개
    const haze = mix(TOD.sky[2], TOD.sky[1], 0.3);
    dither(0, baseY - 6, NW, 6, haze, 0);
  }
  function skyAndCity(layers, opt = {}) {
    skyFill(-NTOP, (opt.h || WALLB) + NTOP);
    stars(3, -NTOP, 60 + NTOP);
    sunMoon();
    clouds(-NTOP + 6, 30 + NTOP * 0.5);
    plane(-NTOP + 10);
    birds(-NTOP + 22 + NTOP * 0.4);
    for (const [id, y] of layers) city(id, y);
  }

  // ---------- 사람(새 해상도 스프라이트) ----------
  const HEAD = [
    "....DDDDDDDDDD....",
    "..DDHHHHHHHHHHDD..",
    ".DHHhhhhHHHHHHHHD.",
    "DHHhhhHHHHHHHHHHHD",
    "DHhhHHHHHHHHHHHHHD",
    "DHHHHHHHHHHHHHHHHD",
    "DHHHHHDHHHHHDHHHHD",
    "DHHHDsDHHHHDsDHHHD",
    "DHHssssSSSSSSSSkHD",
    "DHsssSSSSSSSSSSkHD",
    "DHsSDDDSSSSDDDSkHD",
    "kHsSSwESSSSwESSkHk",
    "kSsSSEESSSSEESSkSk",
    ".SsbbSSSSnSSSbbkS.",
    "..kSSSSSMMSSSSSk..",
    "...kSSSSSSSSSSk...",
    ".....kkkkkkkk....."
  ];
  const TORSO = [
    "....ttTTTLLTTTTU....",
    "..ttTTTTTLLTTTTTUU..",
    ".tTTTTTTTLLTTTTTTTU.",
    "tTTTUtTTTLLTTTTUtTTU",
    "tTTTUtTTTLLTTTTUtTTU",
    "tTTTUtTTTLLTTTTUtTTU",
    "tTTTUtTTTLLTTTTUtTTU",
    "tTTTUtTTTLLTTTTUtTTU",
    "tTTTUtTTTTTTTTTUtTTU",
    "tTTTUtTTTTTTTTTUtTTU",
    "tTTTUnnnnnnnnnnUtTTU",
    "sSSk.pBBBBBBBBn.sSSk",
    "sSSk.pBBBBBBBBn.sSSk",
    ".....pBBBBBBBBn....."
  ];
  const LEGS = [
    "pBBBBBBBBn.",
    "pBBBnpBBBn.",
    "pBBn..pBBn.",
    "pBBn..pBBn.",
    "pBBn..pBBn.",
    "pBBn..pBBn.",
    "pBBn..pBBn.",
    "pBBn..pBBn.",
    "jKKK..jKKK.",
    "KKKKk.KKKKk"
  ];
  const LEGS_WALK = [
    ["pBBBBBBBBn..", "pBBBnpBBBn..", "pBBn...pBBn.", "pBBn...pBBn.", "pBn.....pBn.", "pBn.....pBn.", "pBn.....pBBn", "pBn......pBn", "jKKK.....jKK", "KKKKk...KKKK"],
    ["pBBBBBBBBn..", ".pBBBBBBn...", "..pBBBBn....", "..pBBBBn....", "..pBBBBn....", "..pBBBBn....", "..pBBBBn....", "..pBBBBn....", "..jKKKKK....", ".jKKKKKKk..."]
  ];
  const OUTFIT = [
    { T: "#7b8190", L: "#a3a9b8", B: "#454a58", K: "#3a3430", H: "#5b5048", G: "#e9b78f", patch: "#a37a48" },
    { T: "#ecebf2", L: "#ecebf2", B: "#3f5f92", K: "#4a3a3a", H: "#2d2420", G: "#e9b78f" },
    { T: "#7fb2e5", L: "#f4f6fb", B: "#283a66", K: "#3b2a22", H: "#2d2420", G: "#e9b78f" },
    { T: "#2e3a59", L: "#f1f1f1", B: "#1e2436", K: "#1d1816", H: "#1a1412", G: "#e9b78f" },
    { T: "#23222c", L: "#c0392b", B: "#17161e", K: "#0f0d0e", H: "#1a1412", G: "#f5c542" }
  ];
  const PADX = 14, PADY = 8, FH = 41; // 사람 키(새 좌표)
  function personN(nx, opt) {
    const outfit = opt.outfit || 0, o = OUTFIT[outfit];
    const tired = !!opt.tired, mood = opt.mood === undefined ? 1 : opt.mood;
    const head = HEAD.slice();
    const blink = frame % 46 < 2;
    if (mood === 0) { head[14] = "..kSSSSSMMSSSSSk.."; head[15] = "...kSSSMSSMSSSk..."; head[10] = "DHsSSDDSSSSDDSSkHD"; }
    if (mood === 2) { head[14] = "..kSSSSMSSMSSSSk.."; head[15] = "...kSSSSMMSSSSk..."; }
    if (opt.mouth === "open") { head[14] = "..kSSSSSMMSSSSSk.."; head[15] = "...kSSSSMMSSSSk..."; }
    if (blink || opt.eyes === "closed") { head[11] = "kHsSSSSSSSSSSSSkHk"; head[12] = "kSsSSEESSSSEESSkSk"; }
    else if (tired) { head[11] = "kHsSSkkSSSSkkSSkHk"; }
    const torso = TORSO.slice();
    const putS = (r, c, s) => { torso[r] = torso[r].slice(0, c) + s + torso[r].slice(c + s.length); };
    if (outfit >= 3) {
      putS(0, 7, "WWLLWW"); putS(1, 7, "WWLLWW"); putS(2, 8, "WLLW"); putS(3, 8, "WLLW");
      if (outfit === 3) { putS(0, 7, "WWWWWW"); putS(1, 7, "WWWWWW"); putS(2, 8, "WWWW"); putS(3, 8, "TWWT"); putS(4, 9, "WW"); }
      putS(5, 6, "U"); putS(6, 6, "U"); putS(5, 13, "U"); putS(6, 13, "U"); // 옷깃
    } else if (outfit === 0) {
      torso[0] = "...tTTTTTTTTTTTU...."; torso[1] = "..ttTTTTLTTLTTTTUU.."; putS(2, 8, "TLTTLT"); putS(3, 8, "TLTTLT"); putS(4, 8, "TTTTTT");
      for (let r = 2; r <= 9; r++) putS(r, 9, "TT"); putS(7, 7, "UUUUUU"); putS(8, 7, "TTTTTT");
    }
    const hr = o.H, tc = (opt.pal && opt.pal.T) || o.T;
    const pal = Object.assign({
      H: hr, h: mix(hr, "#c8b0a0", 0.38), D: dk(hr, 0.5),
      S: "#f0c29b", s: "#f9dcbd", k: "#d4967a", n: "#d4967a", E: "#241824", w: "#ffffff", b: "#f4a890", M: mood === 0 ? "#7a3b2e" : "#b4483c",
      T: tc, t: lit(tc, 0.3), U: dk(tc, 0.34), L: o.L, W: "#f4f4f4",
      B: o.B, p: lit(o.B, 0.22), K: o.K, j: lit(o.K, 0.35), G: o.G
    }, opt.pal || {});
    // 바지 그늘 글자 'n' 은 코 그늘과 겹치지 않게 몸 쪽은 따로
    const palB = Object.assign({}, pal, { n: dk(o.B, 0.38) });
    const pose = opt.pose || "down";
    const bob = opt.walk !== undefined ? opt.walk : tired || pose === "slump" ? 1 : (frame >> 3) % 2;
    const dy = (opt.dy || 0) * 2 + (pose === "slump" ? 3 : 0);
    const GW = 26 + PADX * 2, GH = 31 + PADY;
    const G = []; for (let r = 0; r < GH; r++) G.push(Array(GW).fill("."));
    const put = (c, r, ch) => { const rr = r + PADY, cc = c + PADX; if (G[rr] && cc >= 0 && cc < GW) G[rr][cc] = ch; };
    for (let r = 0; r < 17; r++) for (let c = 0; c < 18; c++) if (head[r][c] !== ".") put(c + 4, r, head[r][c] === "n" ? "N" : head[r][c]);
    for (let r = 0; r < 14; r++) for (let c = 0; c < 20; c++) if (torso[r][c] !== ".") put(c + 3, r + 17, torso[r][c]);
    pal.N = pal.k; palB.N = pal.k;
    const clearArm = (sd) => { for (let r = 20; r <= 30; r++) for (const c of sd === "L" ? [3, 4, 5, 6] : [19, 20, 21, 22]) put(c, r, "."); };
    const SL = ["t", "T", "T", "U"];
    const armUp = (sd) => {
      clearArm(sd);
      const cs = sd === "L" ? [0, 1, 2, 3] : [22, 23, 24, 25];
      for (let r = 6; r <= 19; r++) cs.forEach((c, i) => put(c, r, SL[i]));
      for (const c of sd === "L" ? [3, 4, 5, 6] : [19, 20, 21, 22]) { put(c, 18, "t"); put(c, 19, "T"); }
      for (let r = 2; r <= 5; r++) cs.forEach((c, i) => put(c, r, r === 2 ? "s" : i === 3 || r === 5 ? "k" : "S"));
    };
    const outR = (yo = 0) => { clearArm("R"); for (let c = 19; c <= 32; c++) for (let i = 0; i < 4; i++) put(c, 20 + yo + i, SL[i]); for (let c = 33; c <= 36; c++) for (let i = 0; i < 4; i++) put(c, 20 + yo + i, i === 0 ? "s" : i === 3 || c === 36 ? "k" : "S"); };
    const outL = (yo = 0) => { clearArm("L"); for (let c = -10; c <= 6; c++) for (let i = 0; i < 4; i++) put(c, 20 + yo + i, SL[i]); for (let c = -14; c <= -11; c++) for (let i = 0; i < 4; i++) put(c, 20 + yo + i, i === 0 ? "s" : i === 3 ? "k" : "S"); };
    if (pose === "up") { armUp("L"); armUp("R"); }
    else if (pose === "rightUp") armUp("R");
    else if (pose === "outR") outR((opt.armY || 0) * 2);
    else if (pose === "outL") outL((opt.armY || 0) * 2);
    else if (pose === "front") {
      clearArm("L"); clearArm("R");
      for (let r = 20; r <= 26; r++) { put(4, r, "t"); put(5, r, "T"); put(6, r, "U"); put(19, r, "t"); put(20, r, "T"); put(21, r, "U"); }
      for (let c = 5; c <= 20; c++) { put(c, 27, "t"); put(c, 28, "T"); put(c, 29, "U"); }
      for (let c = 10; c <= 15; c++) { put(c, 27, "s"); put(c, 28, "S"); put(c, 29, "k"); }
    }
    if (outfit === 4 && pose === "down") { put(19, 27, "G"); put(20, 27, "G"); put(21, 27, "G"); }
    const nyTop = NG - FH + bob + dy;
    ellShadow(nx + 13, NG, 12, 1, 0.3);
    if (!opt.noLegs) {
      const legs = opt.legs !== undefined ? LEGS_WALK[opt.legs] : LEGS;
      nsp(legs, palB, nx + 8, NG - 10, {});
    }
    // 몸 격자: 'n' 은 바지 그늘(벨트), 코는 N
    nsp(G.map((r) => r.join("")), palB, nx - PADX, nyTop - PADY, {});
    if (o.patch && pose !== "front") { np(nx + 15, nyTop + 24, o.patch); np(nx + 16, nyTop + 24, o.patch); np(nx + 15, nyTop + 25, o.patch); np(nx + 16, nyTop + 25, dk(o.patch)); }
    return nyTop;
  }
  // 예전 좌표로 부르는 사람(행동 연출들이 쓰는 위치 그대로)
  function person(x, opt = {}) {
    const nx = Math.round(x * 2) + 1;
    const nyTop = personN(nx, opt);
    const yU = Math.round(nyTop / 2);
    if (opt.tired && !opt.noZ) {
      const z = (frame >> 3) % 3;
      if (z > 0) nsp(["ZZ", ".Z", "ZZ"], { Z: "#cfd6e6" }, nx + 28, nyTop - 4 - z * 2, { outline: false });
      if (z > 1) nsp(["ZZZ", "..Z", ".Z.", "ZZZ"], { Z: "#e9eef6" }, nx + 32, nyTop - 12 - z * 2, { outline: false });
    }
    if (opt.hat) hatN(nx, nyTop, opt.hat);
    return yU;
  }
  const HATS = { hard: ["#f2c230", "#b98614"], helmet: ["#e04848", "#8e2a2a"], cap: ["#2f9e6a", "#1d6a46"] };
  function hatN(nx, ny, kind) {
    const [a, b] = HATS[kind] || HATS.hard;
    const rows = kind === "cap"
      ? [".....aaAAAAAAA......", "...aaAAAAAAAAAAA....", "..aAAAAAAAAAAAAAA...", ".aAAAAAAAAAAAAAAAA..", ".AAAAAAAAAAAAAAAAA..", "BBBBBBBBBBBBBBBBBBBBBB"]
      : [".....aaAAAAAAA.....", "...aaAAAAAAAAAAA...", "..aAAAAAAAAAAAAAB..", ".aAAAAAAAAAAAAAAAB.", ".AAAAAAAAAAAAAAAAB.", "BBBBBBBBBBBBBBBBBBB"];
    nsp(rows, { A: a, a: lit(a, 0.45), B: b }, nx + 3, ny - 3, {});
    if (kind === "helmet") { nr(nx + 7, ny + 3, 13, 2, "#9fd4ff"); nr(nx + 7, ny + 3, 4, 1, "#e9f6ff"); }
    if (kind === "hard") nr(nx + 12, ny - 2, 2, 3, "#fff2a8");
  }

  // ---------- 고양이(박스집에서 만난 길고양이가 계속 따라온다) ----------
  function cat(x, walking) {
    const tail = (frame >> 2) % 4 < 2;
    const legs = walking ? ((frame >> 1) % 2 ? ".KK..KK.KK.KK" : "..KK.KK..KK.K") : ".KK.KK..KK.KK";
    const rows = [
      ".D...D........" + (tail ? "..." : ".k."),
      ".DK.DK........" + (tail ? ".k." : ".K."),
      ".KKKKK........" + (tail ? ".K." : "K.."),
      "KKYKYKK......." + (tail ? ".K." : "K.."),
      "KKKKKKK......" + (tail ? "K.." : ".K."),
      ".KKpKK......K.",
      "..KKkkkkkkkK..",
      ".KKKKKKKKKKKK.",
      ".KKKKKKKKKKKK.",
      ".KKKKKKKKKKKK.",
      legs
    ];
    const nx = Math.round(x * 2);
    ellShadow(nx + 7, NG, 8, 1, 0.25);
    nsp(rows, { K: "#3b3534", k: "#5c5352", D: "#25201f", Y: (frame % 40) < 2 ? "#3b3534" : "#e6d35a", p: "#e8a0a0" }, nx, NG - 11, {});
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

  // ---------- 공통 방 부품(새 좌표) ----------
  // 원근 바닥: 안쪽으로 모이는 줄 + 깊이 따라 두꺼워지는 띠
  function floorN(c1, c2, line, hi, kind) {
    const y0 = WALLB, y1 = NH;
    nr(0, y0, NW, y1 - y0, c1);
    let y = y0, i = 0;
    const rows = [];
    while (y < y1) { const h = 2 + i * 2; rows.push([y, Math.min(h, y1 - y)]); y += h; i++; }
    rows.forEach(([ry, rh], j) => { if (j % 2) nr(0, ry, NW, rh, c2); if (kind === "tile") nr(0, ry, NW, 1, line); });
    const vx = NW / 2, sp = kind === "tile" ? 40 : 22;
    for (let k = -16; k <= 16; k++) {
      const xb = vx + k * sp;
      for (let yy = y0; yy < y1; yy++) {
        const f = 0.5 + 0.5 * (yy - y0) / (y1 - y0);
        np(vx + (xb - vx) * f, yy, line);
      }
    }
    if (kind !== "tile") rows.forEach(([ry], j) => { for (let k = -16; k <= 16; k++) if ((k + j * 3) % 5 === 0) { const f = 0.5 + 0.5 * (ry - y0) / (y1 - y0); nr(vx + (vx + k * sp - vx) * f, ry, sp * f, 1, line); } });
    nr(0, y0, NW, 1, hi);
    dither(0, y0 + 1, NW, 2, "rgba(12,8,24,0.25)");
  }
  function baseboard(c) { nr(0, WALLB - 4, NW, 4, c); nr(0, WALLB - 4, NW, 1, lit(c, 0.35)); nr(0, WALLB - 1, NW, 1, dk(c, 0.3)); }
  function ceiling(c) {
    if (!NTOP) return;
    nr(0, -NTOP, NW, 7, dk(c, 0.15)); nr(0, -NTOP + 7, NW, 2, lit(c, 0.2)); nr(0, -NTOP + 9, NW, 1, dk(c, 0.35));
    dither(0, -NTOP + 10, NW, 2, "rgba(12,8,24,0.2)");
  }
  // 창틀(구멍은 destination-out 으로 뚫어 바깥 층이 보이게)
  function windowN(x, y, w, h, frameC, opt = {}) {
    box(x - 4, y - 4, w + 8, h + 8, frameC);
    cx.globalCompositeOperation = "destination-out"; cx.fillRect(x, y, w, h); cx.globalCompositeOperation = "source-over";
    // 유리 반사 사선
    cx.fillStyle = "rgba(255,255,255,0.10)";
    for (let i = 0; i < h; i++) { cx.fillRect(x + 6 + i * 0.6, y + i, 3, 1); cx.fillRect(x + 14 + i * 0.6, y + i, 1, 1); }
    if (opt.mullion) for (const mx of opt.mullion) { nr(x + mx - 1, y, 3, h, frameC); nr(x + mx - 1, y, 1, h, lit(frameC, 0.3)); nr(x + mx + 1, y, 1, h, dk(frameC, 0.25)); }
    if (opt.sill !== false) { box(x - 7, y + h + 4, w + 14, 3, lit(frameC, 0.1)); dither(x - 6, y + h + 8, w + 12, 2, "rgba(12,8,24,0.3)"); }
  }
  function plant(x, y, big) {
    const G1 = "#2f7a4e", G2 = "#4caf5e", G3 = "#1f4a3a";
    const leaves = big
      ? ["....aa..bb....", "..aaAa.bBBb...", ".aAAAaabBBBb..", "aAAAA.AaBBBBb.", ".AAA.aAAAaBBb.", "..A.aAAAAAa.b.", "...aAA.AAAAa..", "..aAA..A.AAA..", "..AA...A..AA..", ".......A......"]
      : ["..a.b..", ".aAaBb.", "aAAABBb", ".AAaBB.", "..AAB.."];
    const pal = { a: G2, A: G1, b: lit(G2, 0.2), B: G2 };
    const w = leaves[0].length;
    nsp(leaves, pal, x, y, {});
    const py = y + leaves.length;
    nsp(big ? ["PPPPPPPPPP", "pPPPPPPPPq", ".PPPPPPPP.", ".pPPPPPPq.", "..PPPPPP.."] : ["PPPPP", "pPPPq", ".PPP."], { P: "#b8693c", p: "#d98a55", q: "#8a4a2a" }, x + (big ? 2 : 1), py, {});
    ao(x + (big ? 2 : 1), py + (big ? 5 : 3), big ? 10 : 5);
    return G3;
  }

  // ---------- 다섯 집: far(바깥) / stat(정적 캐시) / near(움직이는 것) / lights ----------
  const ROOMS = {
    street_box: {
      far() {
        skyAndCity([["far", 74], ["mid", 82], ["near", WALLB - 6]], { h: WALLB });
        // 고가도로 + 지나가는 차 불빛
        nr(0, 60, NW, 4, mix("#5a6488", "#1a1f3d", TOD.dark)); nr(0, 60, NW, 1, mix("#8a94b8", "#2a3058", TOD.dark));
        for (let x = 10; x < NW; x += 48) nr(x, 64, 4, 8, mix("#4a5478", "#141832", TOD.dark));
        const t = tNow;
        for (let i = 0; i < 5; i++) {
          const dir = i % 2 ? -1 : 1, sp = 0.03 + i * 0.006;
          let x = ((i * 97 + t * sp) % (NW + 40)) - 20; if (dir < 0) x = NW - x;
          const y = 58 - (i % 2);
          if (TOD.nf > 0.2) { nr(x, y, 2, 1, dir > 0 ? "#fff2b0" : "#ff4a4a"); nr(x + (dir > 0 ? -5 : 2), y, 5, 1, mix("#1a1f3d", "#3a3e5a", 0.5)); }
          else nr(x, y - 1, 5, 2, ["#e04848", "#f2f2f2", "#3f6fb0", "#ffcf4a", "#6b7599"][i]);
        }
      },
      stat() {
        // 낮은 담벼락 + 전단지
        nr(0, 70, NW, WALLB - 70, "#6d6878");
        for (let y = 72; y < WALLB; y += 5) for (let x = ((y / 5) & 1) * 9; x < NW; x += 18) { nr(x, y, 17, 4, ((x * 7 + y) % 3) ? "#77727f" : "#6f6a79"); nr(x, y, 17, 1, "#87828f"); }
        nr(0, 68, NW, 3, "#9a95a2"); nr(0, 68, NW, 1, "#b8b3c0"); nr(0, 71, NW, 1, "#4e4a58");
        const posters = [[140, 74, "#e0c070"], [152, 76, "#d96a5a"], [262, 73, "#7fb2e5"], [356, 75, "#e9e6dc"]];
        for (const [x, y, c] of posters) { box(x, y, 10, 13, c, { ol: false }); nr(x + 2, y + 3, 6, 1, dk(c, 0.45)); nr(x + 2, y + 6, 4, 1, dk(c, 0.45)); nr(x + 2, y + 9, 5, 1, dk(c, 0.45)); }
        speckle(0, 70, NW, 22, "#5f5a6a", 120, 5);
        // 인도 보도블록(원근)
        nr(0, WALLB, NW, NH - WALLB, "#55525e");
        floorN("#5b5866", "#55525f", "#47444f", "#7a7686", "tile");
        nr(0, NH - 4, NW, 4, "#3e3c46"); nr(0, NH - 4, NW, 1, "#8a8795");
        // 웅덩이
        nr(88, 108, 26, 3, "#3a4466"); nr(90, 107, 20, 1, "#3a4466"); nr(92, 111, 18, 1, "#3a4466");
        // 가로등 기둥
        box(58, 14, 4, WALLB - 12, "#3b3f4e"); box(55, WALLB - 2, 10, 4, "#2f3240");
        box(60, 10, 22, 3, "#3b3f4e"); box(76, 13, 10, 3, "#2f3240");
        // 박스집
        const BX = 104, BY = 70;
        box(BX, BY + 4, 64, 26, "#b48848");
        nr(BX, BY + 4, 64, 2, "#c99d5c");
        nr(BX + 2, BY, 30, 5, "#9c7438"); nr(BX + 2, BY, 30, 1, "#c99d5c"); // 열린 덮개
        nr(BX + 34, BY - 2, 28, 7, "#a57c3f"); nr(BX + 34, BY - 2, 28, 1, "#cfa463");
        nr(BX + 28, BY + 10, 10, 1, "#8a6532"); nr(BX + 10, BY + 4, 1, 26, "#9c7438"); nr(BX + 52, BY + 4, 1, 26, "#9c7438");
        nr(BX + 22, BY + 4, 18, 26, "#4a3220"); nr(BX + 22, BY + 4, 18, 2, "#2e1f14"); // 입구
        nr(BX + 23, BY + 18, 16, 12, "#6c7fb0"); nr(BX + 23, BY + 18, 16, 2, "#8a9cca"); // 담요
        nr(BX + 6, BY + 14, 12, 3, "#d8c9a0"); nr(BX + 6, BY + 14, 12, 1, "#f0e4c0"); // 테이프
        nr(BX + 44, BY + 20, 12, 3, "#d8c9a0");
        nr(BX + 4, BY + 22, 1, 4, "#7a5530"); nr(BX + 5, BY + 23, 2, 1, "#7a5530"); nr(BX + 8, BY + 22, 1, 4, "#7a5530");
        ao(BX, BY + 30, 64);
        // 컵
        box(BX + 68, BY + 23, 5, 7, "#e9e6dc"); nr(BX + 68, BY + 25, 5, 2, "#d24a3a");
        // 자판기
        const VX = 300;
        box(VX, 46, 34, 48, "#c94a4a");
        nr(VX + 3, 50, 28, 22, "#1c2440");
        for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const col = ["#e04848", "#3fa9f5", "#ffcf4a", "#6be08a", "#f2f2f2"][(r + c) % 5]; nr(VX + 5 + c * 5, 52 + r * 7, 3, 5, col); nr(VX + 5 + c * 5, 52 + r * 7, 3, 1, lit(col, 0.5)); nr(VX + 5 + c * 5, 57 + r * 7, 3, 1, "#2a3458"); }
        nr(VX + 3, 75, 20, 3, "#8a2e2e"); nr(VX + 25, 75, 5, 7, "#2a2630"); np(VX + 27, 77, "#6be08a");
        nr(VX + 4, 84, 26, 6, "#2a2630"); nr(VX + 4, 84, 26, 1, "#1a161e");
        ao(VX, 94, 34);
        // 쓰레기 봉투
        nsp(["...kk...", ".KKKKKK.", "KKkKKKKK", "KKKKKKkK", "KKKKKKKK", ".KKKKKK."], { K: "#2b2f3a", k: "#5a6070" }, 346, 84, {});
        nsp(["..kk..", ".KKKK.", "KKkKKK", "KKKKKK", ".KKKK."], { K: "#3f5a3a", k: "#6a8a5a" }, 360, 87, {});
        ao(344, 90, 26);
        // 신문지
        nr(186, 100, 14, 2, "#d8d4c8"); nr(188, 99, 8, 1, "#e9e6dc"); nr(190, 100, 6, 1, "#9a968c");
      },
      near() {
        const on = TOD.nf > 0.15;
        nr(77, 16, 8, 2, on ? (frame % 60 < 58 ? "#fff2b8" : "#8a7a4a") : "#bab4a0");
        if (on) { nr(80, 34, 1, 1, "#fff2b8"); }
        // 웅덩이에 비친 빛
        if (on) { nr(96, 108, 8, 1, "#d8c27a"); nr(98, 109, 4, 1, "#a89650"); }
        else { nr(94, 108, 10, 1, mix(TOD.sky[1], "#ffffff", 0.2)); }
      },
      lights() {
        const n = TOD.nf;
        return [
          { x: 81, y: 18, rx: 18, ry: 10, c: "#fff2b8", a: n * 0.9 },
          { x: 81, y: 96, rx: 48, ry: 12, c: "#ffd88a", a: n * 0.55 },
          { x: 81, y: 56, rx: 30, ry: 40, c: "#ffd88a", a: n * 0.28 },
          { x: 317, y: 62, rx: 26, ry: 22, c: "#ffe8e0", a: n * 0.35 },
          { x: 317, y: 100, rx: 34, ry: 8, c: "#ff8a8a", a: n * 0.4 }
        ];
      }
    },
    goshiwon: {
      indoor: 1,
      far() { skyAndCity([["mid", 70], ["near", 82]]); },
      stat() {
        const WALL = "#8a8496";
        nr(0, -NTOP, NW, WALLB + NTOP, WALL);
        for (let x = 6; x < NW; x += 32) { nr(x, -NTOP, 1, WALLB + NTOP, "#7f798d"); nr(x + 1, -NTOP, 1, WALLB + NTOP, "#958fa3"); }
        speckle(0, -NTOP, NW, WALLB + NTOP, "#807a8d", 360, 11);
        
        nr(300, 20, 1, 6, "#6e6880"); nr(301, 26, 1, 5, "#6e6880"); nr(300, 31, 1, 4, "#6e6880"); // 금
        ceiling("#6c6680");
        // 천장 배관
        nr(0, 2, NW, 4, "#a3a9b6"); nr(0, 2, NW, 1, "#c8cdd6"); nr(0, 5, NW, 1, "#6f7583");
        for (let x = 20; x < NW; x += 64) { nr(x, 1, 3, 6, "#6f7583"); nr(x, 1, 3, 1, "#9aa0ae"); }
        baseboard("#5d566b");
        floorN("#a58f62", "#9a845a", "#86714b", "#c4ad80", "tile");
        speckle(0, WALLB + 3, NW, 25, "#8d784f", 80, 13);
        // 쇠창살 작은 창
        windowN(40, 16, 52, 34, "#d8d2c4", { mullion: [26] });
        for (let x = 44; x < 92; x += 8) { nr(x, 16, 2, 34, "#3e3d48"); nr(x, 16, 1, 34, "#6a6a78"); }
        nr(40, 30, 52, 2, "#3e3d48");
        // 침대(좁은 싱글)
        box(10, 70, 6, 24, "#6e4a33"); box(124, 76, 6, 18, "#6e4a33");
        box(14, 78, 112, 10, "#e9e4d8"); // 매트리스
        box(16, 72, 26, 9, "#f4f1ea"); nr(18, 74, 20, 1, "#d8d2c4"); // 베개
        box(40, 74, 86, 12, "#6c7fb0"); // 이불
        for (let x = 48; x < 124; x += 14) { nr(x, 75, 1, 10, "#5a6c9c"); nr(x + 1, 75, 1, 10, "#7f92c2"); }
        nr(40, 74, 86, 2, "#8a9cca");
        nr(14, 88, 112, 4, "#5a3e2a"); ao(10, 94, 122);
        // 빨랫줄
        nr(128, 18, 112, 1, "#9b9b9b");
        nsp(["..k..", ".kkk.", "kTTTk", "TTTTT", "TTTTT", "TTTTT", "TTTTT", ".TTT."], { k: "#6a6a78", T: "#e0a0a0" }, 142, 17, {});
        nsp(["..k..", ".kkk.", "kSSSk", "SSSSS", "S.S.S", "S...S"], { k: "#6a6a78", S: "#7fa0d0" }, 166, 17, {});
        nsp(["..k..", ".kkk.", "kWWWk", "WWWWW", "WWWWW", "WWWWW", ".WWW."], { k: "#6a6a78", W: "#f0ede6" }, 196, 17, {});
        nsp(["kk", "SS", "SS", "SS"], { k: "#6a6a78", S: "#e6d35a" }, 222, 18, {});
        // 달력(날짜 X)
        box(150, 34, 18, 22, "#f0ede6"); nr(150, 34, 18, 4, "#c94f4f");
        for (let i = 0; i < 12; i++) { const c = i < 7 ? "#c94f4f" : "#9a96a6"; np(153 + (i % 4) * 4, 41 + ((i / 4) | 0) * 4, c); }
        // 책상 + 선반
        box(256, 70, 78, 4, "#9a7a5a"); box(258, 74, 4, 20, "#7a5c43"); box(328, 74, 4, 20, "#7a5c43");
        box(300, 74, 28, 12, "#8a6a4a"); nr(312, 79, 4, 1, "#c4a07a");
        ao(256, 94, 78);
        box(262, 34, 60, 3, "#9a7a5a"); nr(268, 37, 2, 4, "#6e5644"); nr(314, 37, 2, 4, "#6e5644");
        // 선반 위 컵라면·병
        for (let i = 0; i < 3; i++) { box(266 + i * 9, 27, 7, 7, "#f2e8d0"); nr(266 + i * 9, 29, 7, 2, ["#d24a3a", "#ffb020", "#d24a3a"][i]); }
        box(296, 22, 5, 12, "#5fae7a"); nr(297, 20, 3, 2, "#3e7a54");
        box(306, 26, 12, 8, "#3f5f92"); nr(306, 26, 3, 8, "#2a4470");
        // 책 더미
        box(266, 62, 18, 3, "#c94f4f"); box(267, 59, 16, 3, "#4c86c6"); box(266, 56, 17, 3, "#e5d27a");
        // 스탠드
        box(318, 66, 10, 3, "#2b2b30"); nr(322, 52, 2, 14, "#2b2b30"); box(314, 48, 14, 5, "#2b2b30");
        // 문
        box(344, 4, 40, 88, "#6b5646");
        nr(348, 10, 32, 34, "#7a6352"); nr(348, 10, 32, 1, "#8f7866"); nr(348, 50, 32, 36, "#7a6352"); nr(348, 50, 32, 1, "#8f7866");
        box(352, 18, 14, 6, "#e9e2d0"); nr(355, 20, 2, 2, "#3a3030"); nr(359, 20, 2, 2, "#3a3030");
        box(350, 52, 4, 3, "#d9c27a");
        // 멀티탭
        box(226, 88, 16, 4, "#e9e6dc"); np(230, 89, "#3a3030"); np(234, 89, "#3a3030"); nr(241, 89, 18, 1, "#2b2b30"); nr(258, 80, 1, 9, "#2b2b30");
      },
      near() {
        // 컵라면 김
        addPartN({ type: "steam", x: 278, y: 66, vy: -10, life: 900, seed: frame });
        box(272, 64, 10, 6, "#f2e8d0"); nr(272, 64, 10, 2, "#d24a3a");
        const on = TOD.nf > 0.15;
        nr(316, 53, 10, 1, on ? "#ffe3a0" : "#4a4a52");
        if (NTOP) { box(150, -NTOP + 12, 80, 4, "#e9eef6"); nr(152, -NTOP + 13, 76, 2, frame % 97 < 2 ? "#9aa0ae" : "#ffffff"); }
      },
      lights() {
        const n = TOD.nf;
        const L = [
          { x: 321, y: 62, rx: 34, ry: 20, c: "#ffd890", a: n * 0.75 },
          { x: 321, y: 92, rx: 40, ry: 8, c: "#ffd890", a: n * 0.4 }
        ];
        if (NTOP) L.push({ x: 190, y: -NTOP + 18, rx: 70, ry: 14, c: "#d8e6ff", a: 0.08 + n * 0.3 });
        return L;
      },
      shafts: [[40, 16, 52, 34]]
    },
    oneroom: {
      indoor: 1,
      far() { skyAndCity([["far", 50], ["mid", 60], ["near", 72]]); },
      stat() {
        const WALL = "#d6bfae";
        nr(0, -NTOP, NW, WALLB + NTOP, WALL);
        for (let y = -NTOP + 4; y < 60; y += 8) for (let x = ((y >> 3) & 1) * 6; x < NW; x += 12) { np(x, y, "#c8ae9c"); np(x + 1, y + 1, "#e2cfc0"); }
        // 아래 판벽
        nr(0, 60, NW, WALLB - 60, "#b08a74"); nr(0, 60, NW, 2, "#cfa88e"); nr(0, 62, NW, 1, "#8a6656");
        for (let x = 0; x < NW; x += 12) { nr(x, 63, 1, WALLB - 63, "#9a7462"); nr(x + 1, 63, 1, WALLB - 63, "#bd9a84"); }
        ceiling("#e6d6c8");
        baseboard("#7a5848");
        floorN("#9a6a42", "#8e603b", "#6e4a2e", "#c08a5a", "wood");
        // 창 + 커튼
        windowN(30, 10, 92, 50, "#f2ece2", { mullion: [46] });
        const curtain = (x, flip) => {
          for (let i = 0; i < 14; i++) { const c = i % 4 === 0 ? "#a84848" : i % 4 === 3 ? "#e07a6a" : "#c95d5d"; nr(x + i, 4, 1, 60 + (flip ? i : 13 - i) % 3, c); }
          nr(x, 4, 14, 2, "#7a3434");
        };
        nr(18, 2, 120, 2, "#7a5848"); nr(16, 1, 4, 4, "#5a3e30"); nr(136, 1, 4, 4, "#5a3e30");
        curtain(18, 0); curtain(122, 1);
        dither(18, 64, 14, 2, "rgba(12,8,24,0.2)");
        plant(68, 58, false);
        // 침대
        box(8, 66, 8, 28, "#7a5038"); nr(9, 68, 6, 1, "#a87050");
        box(14, 80, 136, 10, "#f4f1ea");
        box(18, 72, 28, 10, "#ffffff"); nr(20, 74, 24, 1, "#e0d8cc"); box(46, 74, 22, 8, "#f6e9d0");
        box(56, 77, 94, 12, "#e0a85a");
        for (let x = 60; x < 148; x += 10) for (let y = 79; y < 88; y += 4) { np(x + ((y >> 2) & 1) * 5, y, "#f2c883"); np(x + 1 + ((y >> 2) & 1) * 5, y + 1, "#c88a40"); }
        nr(56, 77, 94, 2, "#f2c883");
        box(14, 90, 136, 3, "#6a4a30"); ao(8, 94, 146);
        // 러그
        for (let j = 0; j < 9; j++) { const hw = Math.round(62 * Math.sqrt(1 - ((j - 4) / 4.6) ** 2)); nr(206 - hw, 95 + j, hw * 2, 1, j === 0 || j === 8 ? "#9a3e3a" : j % 3 === 1 ? "#d4685a" : "#c25450"); }
        // 액자·시계
        box(166, 22, 22, 28, "#6a4a30"); nr(168, 24, 18, 24, "#8fc6e8"); nr(168, 38, 18, 10, "#4caf5e"); nr(174, 30, 6, 6, "#ffe9a0");
        box(204, 12, 18, 18, "#f3efe4"); nr(206, 14, 14, 14, "#fffbf2");
        // 냉장고
        box(246, 28, 30, 66, "#e4e9f0"); nr(246, 52, 30, 1, "#9aa3b5"); nr(270, 34, 2, 12, "#9aa3b5"); nr(270, 56, 2, 16, "#9aa3b5");
        box(250, 34, 6, 6, "#ffcf4a"); box(258, 36, 5, 5, "#6fd3ff"); // 자석
        ao(246, 94, 30);
        // 주방: 위 찬장, 후드, 조리대
        box(282, 8, 100, 24, "#f2ece2"); for (let x = 282; x < 382; x += 25) { nr(x, 8, 1, 24, "#c9c0b0"); nr(x + 20, 18, 2, 4, "#9a8a76"); }
        box(330, 32, 26, 6, "#b8bcc6");
        box(282, 66, 100, 4, "#e6e0d4");
        box(282, 70, 100, 24, "#d9cfc0"); for (let x = 282; x < 382; x += 25) { nr(x, 70, 1, 24, "#b0a594"); nr(x + 3, 75, 6, 1, "#8a7e6e"); }
        // 타일 벽
        nr(282, 38, 100, 28, "#e9eef2"); for (let y = 38; y < 66; y += 6) nr(282, y, 100, 1, "#cdd6de"); for (let x = 282; x < 382; x += 8) nr(x, 38, 1, 28, "#cdd6de");
        nr(282, 38, 100, 1, "#b8bcc6");
        // 개수대·인덕션
        nr(292, 66, 24, 2, "#9aa3b5"); nr(302, 56, 2, 10, "#9aa3b5"); nr(302, 56, 8, 2, "#9aa3b5");
        nr(332, 65, 22, 2, "#1d1d24"); np(338, 65, "#ff6a4a"); np(348, 65, "#5a2a2a");
        ao(282, 94, 100);
        // 작은 식물
        plant(366, 54, false);
      },
      near() {
        const a = (frame / 4) % 12, cxh = 213, cyh = 21;
        nr(cxh, cyh - 4, 1, 4, "#3a3030"); nr(cxh, cyh, Math.round(Math.cos((a / 12) * 6.28) * 3) || 1, 1, "#c0392b");
        // 주전자
        box(336, 56, 12, 9, "#d24a3a"); nr(338, 54, 8, 2, "#8a2e2e"); nr(348, 58, 3, 2, "#d24a3a");
        if (TOD.t > 0.2 && TOD.t < 0.9 ) addPartN({ type: "steam", x: 350, y: 56, vy: -12, life: 800, seed: frame });
      },
      lights() {
        const n = TOD.nf;
        const L = [];
        // 꼬마전구 줄
        for (let i = 0; i < 9; i++) L.push({ x: 160 + i * 10, y: 6 + (i % 2) * 2, rx: 6, ry: 6, c: ["#ffd88a", "#ff9ab0", "#9fd4ff"][i % 3], a: n * (0.45 + ((frame + i * 3) % 12 < 6 ? 0.2 : 0)) });
        L.push({ x: 206, y: 70, rx: 110, ry: 44, c: "#ffb870", a: n * 0.22 });
        return L;
      },
      near2() {
        const n = TOD.nf;
        nr(156, 4, 96, 1, "#5a3e30");
        for (let i = 0; i < 9; i++) nr(159 + i * 10, 5 + (i % 2) * 2, 2, 2, n > 0.15 ? ["#ffd88a", "#ff9ab0", "#9fd4ff"][i % 3] : "#8a8090");
      },
      shafts: [[30, 10, 92, 50]]
    },
    officetel: {
      indoor: 1,
      far() { skyAndCity([["far", 54], ["mid", 66], ["near", 80]]); },
      stat() {
        const WALL = "#c4cad6";
        nr(0, -NTOP, NW, WALLB + NTOP, WALL);
        for (let x = 250; x < NW; x += 44) { nr(x, -NTOP, 1, WALLB + NTOP, "#b4bac8"); }
        ceiling("#d6dbe4");
        // 통유리(바닥~천장)
        const wy = -NTOP + (NTOP ? 12 : 2);
        windowN(10, wy, 226, 82 - wy, "#3a4152", { mullion: [56, 113, 170], sill: false });
        // 블라인드(위쪽 일부)
        for (let y = wy; y < wy + 10; y += 2) { nr(10, y, 226, 1, "#e6e9ef"); nr(10, y + 1, 226, 1, "#b8bdc8"); }
        nr(10, wy + 10, 226, 1, "#8a90a0");
        nr(6, 82, 234, 3, "#2a3146"); nr(6, 82, 234, 1, "#4a5266");
        baseboard("#8a92a6");
        floorN("#c49c6c", "#b89060", "#9a7650", "#e0bc8a", "wood");
        // 소파(창 앞)
        box(24, 72, 96, 10, "#5c6680"); box(20, 80, 104, 10, "#6c7690"); box(18, 74, 8, 18, "#56607a"); box(118, 74, 8, 18, "#56607a");
        nr(26, 80, 46, 1, "#4a5470"); nr(72, 80, 1, 10, "#4a5470");
        box(30, 70, 14, 10, "#e9c46a"); box(96, 71, 12, 9, "#e9eef6");
        ao(18, 92, 108);
        // 플로어 스탠드
        box(140, 30, 14, 10, "#f4efe2"); nr(146, 40, 2, 50, "#2c3142"); box(140, 90, 14, 3, "#2c3142");
        // 책장
        box(252, 20, 30, 72, "#e8ecf2");
        for (let y = 36; y < 92; y += 18) nr(254, y, 26, 2, "#b8bec8");
        const bc = ["#3f6fb0", "#d24a3a", "#4caf5e", "#ffcf4a", "#7a5c9a", "#2c3142"];
        for (let s = 0; s < 3; s++) for (let i = 0; i < 6; i++) { const h = 10 + ((i * 7 + s) % 5); nr(255 + i * 4, 36 + s * 18 - h, 3, h, bc[(i + s) % 6]); nr(255 + i * 4, 36 + s * 18 - h, 3, 1, lit(bc[(i + s) % 6], 0.4)); }
        ao(252, 92, 30);
        // 책상 + 모니터 둘
        box(290, 68, 92, 4, "#f2f4f8"); box(294, 72, 4, 22, "#8d97aa"); box(374, 72, 4, 22, "#8d97aa");
        box(336, 72, 30, 14, "#e2e6ee"); nr(348, 78, 6, 1, "#9aa3b5");
        box(298, 40, 34, 22, "#20232c"); box(338, 40, 34, 22, "#20232c");
        nr(313, 62, 4, 6, "#20232c"); nr(353, 62, 4, 6, "#20232c"); nr(308, 66, 14, 2, "#20232c"); nr(348, 66, 14, 2, "#20232c");
        box(312, 64, 22, 3, "#cfd6e4"); // 키보드
        ao(290, 94, 92);
        // 의자
        box(296, 74, 18, 10, "#2c3142"); nr(304, 84, 2, 6, "#2c3142"); nr(298, 90, 14, 2, "#2c3142");
        plant(368, 59, false);
      },
      near() {
        const a = frame % 30 < 15;
        nr(300, 42, 30, 18, a ? "#2f9ee0" : "#2a8fd0");
        for (let i = 0; i < 5; i++) nr(303, 45 + i * 3, 6 + ((i * 7 + (frame >> 2)) % 18), 1, ["#9fe0ff", "#6be08a", "#ffcf4a", "#f4ecd8", "#c8b0ff"][i]);
        nr(340, 42, 30, 18, "#6c4ad8");
        // 차트 선
        let yy = 56;
        for (let i = 0; i < 26; i++) { yy = Math.max(44, Math.min(58, yy + (((i * 13 + (frame >> 3)) % 5) - 2))); np(342 + i, yy, "#6be08a"); }
      },
      lights() {
        const n = TOD.nf;
        return [
          { x: 147, y: 38, rx: 30, ry: 22, c: "#ffe0a0", a: n * 0.8 },
          { x: 147, y: 92, rx: 50, ry: 10, c: "#ffd890", a: n * 0.45 },
          { x: 335, y: 52, rx: 54, ry: 28, c: "#6fb3ff", a: 0.12 + n * 0.4 }
        ];
      },
      shafts: [[10, 12, 226, 70]]
    },
    penthouse: {
      far() { skyAndCity([["far", 60], ["mid", 72], ["near", 86]]); },
      stat() {
        // 기둥·유리 난간만 있는 꼭대기 층
        if (NTOP) { nr(0, -NTOP, NW, 10, "#efe8dc"); nr(0, -NTOP + 10, NW, 2, "#c89b3c"); nr(0, -NTOP + 12, NW, 1, "#8a5a1c"); }
        for (const x of [0, 96, 192, 288, 380]) { box(x, -NTOP, 4, WALLB + NTOP, "#e8d59a"); nr(x + 1, -NTOP, 1, WALLB + NTOP, "#fff2c0"); }
        // 유리 난간
        cx.fillStyle = "rgba(190,230,255,0.16)"; cx.fillRect(0, 72, NW, 20);
        nr(0, 71, NW, 2, "#c89b3c"); nr(0, 71, NW, 1, "#ffe59a");
        for (let x = 12; x < NW; x += 24) nr(x, 73, 1, 19, "rgba(255,255,255,0.18)");
        // 대리석 바닥(반사)
        floorN("#ece4d6", "#e2d8c8", "#cfc2ae", "#fffaf0", "tile");
        for (let i = 0; i < 18; i++) { const r = rng(i + 3); nr(r() * NW, WALLB + 4 + r() * 22, 6 + r() * 14, 1, "#d6cab6"); }
        nr(0, WALLB, NW, 1, "#c89b3c");
        // 흰 소파 + 금빛 다리
        box(10, 68, 120, 12, "#f4efe6"); box(6, 78, 128, 12, "#fbf8f2"); box(4, 70, 8, 22, "#ebe3d6"); box(128, 70, 8, 22, "#ebe3d6");
        nr(50, 78, 1, 12, "#ded4c4"); nr(90, 78, 1, 12, "#ded4c4");
        box(20, 66, 16, 12, "#c89b3c"); box(104, 67, 14, 11, "#2a2140");
        nr(8, 90, 2, 4, "#c89b3c"); nr(130, 90, 2, 4, "#c89b3c");
        ao(4, 94, 132);
        // 소파 반사
        cx.fillStyle = "rgba(255,255,255,0.18)"; cx.fillRect(8, 97, 124, 4);
        // 그랜드 피아노
        box(258, 58, 74, 10, "#14121a"); nr(262, 59, 62, 1, "#3a3848");
        for (let i = 0; i < 40; i++) { const yy = 57 - i * 0.45; nr(266 + i, yy, 1, 2, "#1c1a24"); np(266 + i, yy - 1, "#4a4858"); }
        nr(300, 44, 1, 14, "#3a3848");
        box(262, 68, 30, 4, "#f4f4f4"); for (let x = 264; x < 292; x += 3) nr(x, 68, 1, 2, "#14121a");
        nr(264, 72, 3, 22, "#14121a"); nr(326, 72, 3, 22, "#14121a"); nr(296, 72, 3, 20, "#14121a");
        box(270, 80, 18, 5, "#2a2140"); nr(272, 85, 2, 9, "#14121a"); nr(284, 85, 2, 9, "#14121a");
        ao(262, 94, 70);
        cx.fillStyle = "rgba(20,18,26,0.25)"; cx.fillRect(262, 96, 70, 6);
        // 큰 화분
        box(346, 70, 18, 22, "#efe8dc"); nr(346, 72, 18, 1, "#c89b3c"); ao(346, 92, 18);
        plant(348, 55, true);
        // 바 카트
        box(150, 74, 28, 3, "#c89b3c"); box(150, 86, 28, 3, "#c89b3c"); nr(151, 77, 1, 12, "#c89b3c"); nr(176, 77, 1, 12, "#c89b3c");
        box(154, 64, 4, 10, "#4caf5e"); box(160, 66, 4, 8, "#9a2f35"); box(168, 70, 6, 4, "#bfe0ff");
        ao(150, 92, 28);
      },
      near() {
        // 샹들리에
        const cy = NTOP ? -NTOP + 14 : 0;
        nr(226, cy - 2, 1, 10, "#c89b3c");
        const on = frame % 24 < 12;
        nsp(["..Y.Y.Y.Y..", "GGGGGGGGGGG", ".G.G.G.G.G.", ".Y.Y.Y.Y.Y.", "..GGGGGGG..", "...Y.Y.Y..."], { G: "#c89b3c", Y: on ? "#fff2b0" : "#ffd36a" }, 221 - 5, cy + 8, {});
      },
      lights() {
        const n = TOD.nf, cy = NTOP ? -NTOP + 14 : 0;
        return [
          { x: 226, y: cy + 12, rx: 30, ry: 20, c: "#fff0b0", a: 0.06 + n * 0.45 },
          { x: 226, y: 92, rx: 120, ry: 20, c: "#ffd890", a: n * 0.3 },
          { x: 80, y: 66, rx: 30, ry: 16, c: "#ffd890", a: n * 0.3 },
          ...[40, 120, 190, 250, 330].map((x, i) => ({ x, y: 104 + (i % 2) * 6, rx: 10, ry: 3, c: i % 2 ? "#9fc3ff" : "#ffd88a", a: n * 0.35 }))
        ];
      }
    }
  };
  const SKYROOM = { street_box: 1, penthouse: 1 };

  // ---------- 층 합치기 ----------
  const STATC = {};
  function statCanvas(id) {
    const key = id + "|" + NTOP;
    if (STATC[key]) return STATC[key];
    const c = document.createElement("canvas"); c.width = NW; c.height = NHT;
    const prev = cx; cx = c.getContext("2d"); cx.imageSmoothingEnabled = false;
    cx.translate(0, NTOP);
    (ROOMS[id] || ROOMS.street_box).stat();
    cx = prev;
    STATC[key] = c;
    return c;
  }
  function tintLayer(c, col) {
    if (col === "#ffffff") return;
    const m = maskC.getContext("2d");
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = "source-over";
    m.clearRect(0, 0, NW, NHT);
    m.drawImage(c, 0, 0);
    m.globalCompositeOperation = "source-in";
    m.fillStyle = col; m.fillRect(0, 0, NW, NHT);
    m.globalCompositeOperation = "source-over";
    const g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "multiply";
    g.drawImage(maskC, 0, 0);
    g.globalCompositeOperation = "source-over";
  }
  function shafts(list) {
    const a = TOD.day * 0.1 + (TOD.t > 0.5 && TOD.t < 0.9 ? 0.04 : 0);
    if (a < 0.01) return;
    const c = mix(TOD.sky[2], "#fff4d8", 0.4);
    cx.fillStyle = c;
    for (const [x, y, w, h] of list) {
      for (let yy = y; yy < NH; yy++) {
        const d = yy - y, sh = d * 0.55;
        const onFloor = yy >= WALLB + 2 && yy < WALLB + 2 + h * 0.5;
        cx.globalAlpha = (onFloor ? a * 1.6 : a * (yy < y + h ? 0.5 : 0.8) * (1 - d / (NH - y + 10))) * (yy & 1 ? 0.6 : 1);
        cx.fillRect(Math.round(x + sh + (yy >= y + h ? 0 : 0)), yy, w, 1);
      }
    }
    cx.globalAlpha = 1;
  }
  // 방 그림(+ 사람 등 drawActors 를 방 층 안에 함께 그려 같은 빛을 받게 함)
  function paintBG(ctx, id, drawActors) {
    const R = ROOMS[id] || ROOMS.street_box;
    const prev = cx;
    cx = ctx;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.imageSmoothingEnabled = false;
    cx.clearRect(0, 0, NW, NHT);
    cx.translate(0, NTOP);
    R.far();
    cx.setTransform(1, 0, 0, 1, 0, 0);
    const n = nearC.getContext("2d");
    n.setTransform(1, 0, 0, 1, 0, 0);
    n.imageSmoothingEnabled = false;
    n.clearRect(0, 0, NW, NHT);
    n.drawImage(statCanvas(id), 0, 0);
    cx = n;
    cx.translate(0, NTOP);
    if (R.near) R.near();
    if (R.near2) R.near2();
    if (drawActors) drawActors();
    cx.setTransform(1, 0, 0, 1, 0, 0);
    tintLayer(nearC, R.indoor ? mix(TOD.mul, "#ffffff", 0.15) : TOD.mul);
    cx = ctx;
    cx.drawImage(nearC, 0, 0);
    cx.translate(0, NTOP);
    cx.globalCompositeOperation = "lighter";
    if (R.shafts) shafts(R.shafts);
    if (R.lights) for (const L of R.lights()) glow(L.x, L.y, L.rx, L.ry, L.c, L.a);
    cx.globalCompositeOperation = "source-over";
    cx.setTransform(1, 0, 0, 1, 0, 0);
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

  // ---------- 입자(동전·불꽃·물방울·비) — 예전 좌표, 새 좌표용 김은 addPartN ----------
  function addPart(p) { parts.push(Object.assign({ born: now(), life: 1200, g: 0, vx: 0, vy: 0 }, p)); if (parts.length > 220) parts.splice(0, parts.length - 220); }
  let lastAmb = 0;
  function addPartN(p) { if (tNow - lastAmb < 110) return; lastAmb = tNow; p.x /= 2; p.y /= 2; p.vy = (p.vy || 0) / 2; p.amb = 1; p.house = house; addPart(p); }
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
      if (p.amb && (move || p.house !== house)) continue;
      const fade = p.life - age < 220 && ((age >> 6) & 1);
      if (fade) continue;
      if (p.type === "coin") sprite(COINF[((((age >> 6) + (p.seed | 0)) % 4) + 4) % 4], { Y: "#ffcf4a", W: "#fff6c8", O: "#c98a1c" }, p.x, p.y, { shade: false });
      else if (p.type === "spark") { const c = p.c || "#fff6c8", c2 = p.c2 || "#ffcf4a"; np(p.x * 2, p.y * 2, c); np(p.x * 2 + 1, p.y * 2, c); np(p.x * 2, p.y * 2 + 1, c); np(p.x * 2 + 1, p.y * 2 + 1, c); if (age < p.life / 2) { nr(p.x * 2 - 3, p.y * 2, 3, 2, c2); nr(p.x * 2 + 2, p.y * 2, 3, 2, c2); nr(p.x * 2, p.y * 2 - 3, 2, 3, c2); nr(p.x * 2, p.y * 2 + 2, 2, 3, c2); } }
      else if (p.type === "drop") { nr(p.x * 2, p.y * 2, 1, 4, p.c || "#8fd3ff"); np(p.x * 2, p.y * 2, "#e9f6ff"); }
      else if (p.type === "rain") { for (let i = 0; i < 5; i++) np(p.x * 2 - i * 0.6, p.y * 2 + i, i < 2 ? "#b8c0d2" : "#7d8597"); }
      else if (p.type === "steam") { const k = age / p.life; cx.globalAlpha = 0.7 * (1 - k); np(p.x * 2 + Math.sin((age + p.seed * 50) / 160) * 2, p.y * 2, "#f2f6fb"); np(p.x * 2 + 1 + Math.sin((age + p.seed * 50) / 160) * 2, p.y * 2, "#f2f6fb"); cx.globalAlpha = 1; }
      else if (p.type === "bubble") { nsp([".W.", "W.W", ".W."], { W: "#e9f6ff" }, p.x * 2, p.y * 2, { outline: false }); }
      else if (p.type === "dust") { nr(p.x * 2, p.y * 2, 2, 2, "#a89a86"); }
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
      x = Math.max(2, Math.min(OW - w - 2, x));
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

  // ---------- 행동 애니메이션(예전 좌표) ----------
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
      sprite(["...WWWW...........", "..WWWWWW.CCCCC....", ".CCCCCCCCCdCCCC...", ".CCdCCCCCCCCCCCC..", ".WWWWWWWCCCCCCCC..", "GGGGGGGGGGGGGGGGGG", "G................G", "GGGGGGGGGGGGGGGGGG"], { C: "#d9a75a", d: "#8a6532", W: "#e9e6dc", G: "#8d97aa" }, cxp, GROUND - 12);
      const spoke = lg ? [".K.", "KgK", ".K."] : ["K.K", ".g.", "K.K"];
      sprite(spoke, { K: "#2a2622", g: "#8d97aa" }, cxp + 2, GROUND - 3, {});
      sprite(spoke, { K: "#2a2622", g: "#8d97aa" }, cxp + 13, GROUND - 3, {});
      for (let i = 0; i < 9; i++) px(cxp + 18 + i, GROUND - 9 + (i >> 2), "#6c7388");
      if ((age / 130 | 0) !== a.lastStep) { a.lastStep = age / 130 | 0; if (window.FX && FX.step && a.lastStep % 2 === 0 && x > -10 && x < W) FX.step(); addPart({ type: "dust", x: x + 4, y: GROUND - 1, vx: -12, vy: -8, life: 300 }); }
      person(x, Object.assign(base, { legs: lg, walk: lg, noZ: true }));
      return;
    }
    if (k === "delivery") {
      const sx = (-44 + p * p * 0.35 * 270 + p * 0.65 * 270);
      for (let i = 0; i < 3; i++) rect(sx - 8 - i * 7 - ((age >> 5) % 3), GROUND - 12 + i * 3, 5, 0.5, "#d7e3f4");
      // 스쿠터 몸체(새 좌표로 직접)
      const nx = Math.round(sx * 2);
      nsp([
        "......................................KKKK",
        ".....................................KK...",
        "....................................KK....",
        "...................................bB.....",
        "..................................bBB.....",
        "..................................bBB.....",
        "..................................bBB.....",
        "...NNNNNNNNNNNNNNNNNNNN...........bBB.....",
        "..bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbBBB....",
        ".bBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB...",
        ".BBBBBBBBnnnnnnnnnnnnnnnnnnnnnnBBBBBBBBy..",
        "..BBBBBn......................nBBBBBBB....",
        "...nnnn........................nnnnnn....."
      ], { B: "#3f9bd8", b: "#7cc4f0", n: "#2a6a9a", N: "#2a2630", K: "#2a2622", y: "#fff2a8" }, nx + 2, NG - 24, {});
      nsp(["RRRRRRRRRRRRRR", "RYYYYYYYYYYYYR", "RYrrrrrrrrrrYR", "RYYYYYYYYYYYYR", "RRRRRRRRRRRRRR", "RRRRRRRRRRRRRR"].map((r, i) => r), { R: "#e0603a", Y: "#ffd34a", r: "#e0603a" }, nx + 1, NG - 22, {});
      const yU = person(sx + 3, Object.assign(base, { pose: "outR", noLegs: true, walk: 0, dy: -1, hat: "helmet", noZ: true }));
      const f = (age >> 6) % 2;
      const wl = ["..KKKK..", ".KKKKKK.", "KKggggKK", "KKgkKgKK", "KKgKkgKK", "KKggggKK", ".KKKKKK.", "..KKKK.."];
      const wl2 = ["..KKKK..", ".KKKKKK.", "KKggggKK", "KKgKkgKK", "KKgkKgKK", "KKggggKK", ".KKKKKK.", "..KKKK.."];
      nsp(f ? wl : wl2, { K: "#1d1a20", g: "#8d97aa", k: "#3a3640" }, nx + 2, NG - 8, {});
      nsp(f ? wl2 : wl, { K: "#1d1a20", g: "#8d97aa", k: "#3a3640" }, nx + 36, NG - 8, {});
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
      sprite(["II", "II"], { I: cols[((age / 500) | 0) % 4] }, ix, GROUND - 8);
      if (cyc > 0.45 && cyc < 0.6) { rect(PX + 6, GROUND - 9, 1, 3, "#ff3b3b"); rect(PX + 4, GROUND - 8, 5, 1, "#ff3b3b"); }
      void yU;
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
        rect(PX + 11, yU - 9, 1, 6, "#7a5638");
        sprite(["MMMM"], { M: "#8d97aa" }, PX + 10, yU - 10);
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
      for (let i = 0; i < 5; i++) { const len = 2 + ((i * 7 + off * 3) % 6); rect(PX - 20, GROUND - 17 + i, len, 0.5, ["#6fd3ff", "#6be08a", "#ffcf4a", "#f4ecd8", "#a66cf0"][(i + off) % 5]); }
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
      const br = (age >> 9) % 2;
      const o = OUTFIT[me.outfit];
      const nx = (PX - 8) * 2;
      // 이부자리
      nsp(["M".repeat(66), "m".repeat(66)], { M: "#8a6a9a", m: "#5a4a6e" }, nx, NG - 3, {});
      nsp([
        "....HHHHHHH.......................................",
        "..HHhhHHHHHHH.....................................",
        ".HhhHHHHHHHHHH....................................",
        ".HHHHssSSSSHHH..qQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ....",
        "WWWHsssSSSSSkH.QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ..",
        "WWWWssEESEESkqQQQQQqQQQQQQQQQQQQQQqQQQQQQQQQQQQQQ.",
        "WWWWWsSSSSSSkQQQQQQqQQQQQQQQQQQQQQqQQQQQQQQQQQQQQQ",
        "WWWWWWWkkkkkQQQQQQQqQQQQQQQQQQQQQQqQQQQQQQQQQQQQQQ",
        "WWWWWWWWWWWWWQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ"
      ], { H: o.H, h: mix(o.H, "#c8b0a0", 0.35), S: "#f0c29b", s: "#f9dcbd", k: "#d4967a", E: "#7a3b2e", W: "#f4f1ea", Q: br ? "#6c7fb0" : "#6779aa", q: "#4f5f8c" }, nx + 6, NG - 12 - br, {});
      cat(PX - 20);
      for (let i = 0; i < 3; i++) {
        const zt = ((age + i * 500) % 1500) / 1500;
        if (zt < 0.85) nsp(i === 1 ? ["####", "..#.", ".#..", "####"] : ["###", ".#.", "###"], { "#": "#e9eef6" }, (PX + 2 + i * 4) * 2 + zt * 20, NG - 20 - zt * 40, {});
      }
      return;
    }
    if (k === "study") {
      const yU = person(PX, Object.assign(base, { pose: "front", mood: 1 }));
      sprite([".WWWWBWWWW.", "WwwWWBWwwWW", "WWWWWBWWWWW", "WwwWWBWWwwW", "CCCCCCCCCCC"], { W: "#f4f1ea", w: "#8f98aa", B: "#c9c2b4", C: "#3f5f92" }, PX + 1, yU + 9);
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
      const bx = PX - 3, by = yU - 18;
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
      if (b.kind === "bust") {
        const ny = NG - 66 + Math.round(Math.sin((t - b.t0) / 200) * 1);
        nsp(["....cccc........", "..ccCCCCcc..cc...", ".cCCCCCCCCccCCc..", "cCCCCCCCCCCCCCCc.", "CCCCCCCCCCCCCCCCC", ".kkkkkkkkkkkkkkk."], { c: "#7d8597", C: "#5d6577", k: "#454b5c" }, PX * 2 - 2, ny, {});
      }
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
      const q = age / 650, x = PX + q * 104;
      paintBG(cx, m.from, () => {
        cat(88 + Math.max(0, q - 0.15) * 120, true);
        person(x, { outfit: who(m.from).outfit, mood: 2, legs, walk: legs });
      });
      cx.translate(0, NTOP);
    } else if (age < 1050) {
      const q = (age - 650) / 400;
      const s = Math.round(((1 - Math.cos(q * Math.PI)) / 2) * NW / 2) * 2;
      paintBG(offA.getContext("2d"), m.from);
      paintBG(offB.getContext("2d"), m.to);
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.drawImage(offA, -s, 0);
      cx.drawImage(offB, NW - s, 0);
      nr(NW - s - 2, 0, 4, NHT, "#0a0814");
      cx.translate(0, NTOP);
    } else {
      const q = Math.min(1, (age - 1050) / 600);
      const x = -16 + q * (PX + 16);
      paintBG(cx, m.to, () => {
        cat(Math.min(88, -30 + Math.min(1, (age - 1050) / 680) * 118), q < 1);
        if (q < 1) person(x, { outfit: me.outfit, mood: 2, legs, walk: legs });
        else person(PX, { outfit: me.outfit, mood: 2, pose: "up", walk: 0 });
      });
      cx.translate(0, NTOP);
    }
  }

  function drawBanner(t) {
    const b = banner, age = t - b.t0;
    if (age > b.dur) { banner = null; return; }
    const tc = crispText(b.text, "#ffe9a0"), td = crispText(b.text, "#14101c");
    const w = tc.width + 10, h = 17;
    const x = Math.max(2, Math.min(OW - w - 2, Math.round(98 - w / 2)));
    const drop = Math.min(1, age / 240);
    let y = Math.round(-h + (h + 3) * (Math.floor(drop * 4) / 4));
    if (b.dur - age < 240) y = Math.round(3 - (h + 3) * (Math.floor(((240 - (b.dur - age)) / 240) * 4) / 4));
    rect(x - 0.5, y - 0.5, w + 1, h + 1, "#14101c");
    rect(x, y, w, h, "#2a2140");
    rect(x, y, w, 0.5, "#ffcf4a"); rect(x, y + h - 0.5, w, 0.5, "#ffcf4a"); rect(x, y, 0.5, h, "#ffcf4a"); rect(x + w - 0.5, y, 0.5, h, "#ffcf4a");
    rect(x + 1, y + h + 0.5, w, 1, "#0a0814");
    const dw = tc.width * 2, dh = tc.height * 2;
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.drawImage(td, (x + 4) * 2 + ox * 2, (y + 2) * 2 + oy * 2, dw, dh);
    cx.drawImage(tc, (x + 4) * 2, (y + 2) * 2, dw, dh);
    if ((age >> 7) % 2) { px(x + 2, y + 2, "#fff6c8"); px(x + w - 3, y + h - 3, "#fff6c8"); }
  }

  function draw() {
    if (!vcx || !st) return;
    const t = now();
    tNow = t;
    const dt = Math.min(100, lastT ? t - lastT : 16);
    lastT = t;
    frame = Math.floor(t / 125);
    updateTod(dt);
    cx = buf.getContext("2d");
    cx.imageSmoothingEnabled = false;
    if (move && t - move.t0 >= move.dur) move = null;
    if (move) drawMove(t);
    else {
      paintBG(cx, house, () => actors(t, house));
      cx.translate(0, NTOP);
    }
    drawParts(t, dt);
    drawFloats(t);
    cx.setTransform(1, 0, 0, 1, 0, 0);
    // 잠·폭망은 장면 어둡게, 대박은 번쩍
    if (act && act.kind === "sleep" && !move) { cx.fillStyle = "rgba(10,14,40,0.28)"; cx.fillRect(0, 0, NW, NHT); }
    let sx = 0, sy = 0;
    if (boom) {
      const age = t - boom.t0;
      if (age > boom.dur) boom = null;
      else if (boom.kind === "boom") {
        if (age < 260 && !reduced) { cx.fillStyle = `rgba(255,255,255,${[0.9, 0.65, 0.4, 0.15][(age / 65) | 0] || 0})`; cx.fillRect(0, 0, NW, NHT); }
        else { cx.globalCompositeOperation = "lighter"; cx.translate(0, NTOP); glow(PX * 2 + 14, NG - 30, 70, 50, "#ffd860", 0.5 * (1 - age / boom.dur)); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = "source-over"; }
      } else {
        cx.fillStyle = "rgba(40,44,58,0.3)"; cx.fillRect(0, 0, NW, NHT);
        if (age < 900 && !reduced) { const m = Math.ceil(2 * (1 - age / 900)); sx = ((age >> 5) % 2 ? 1 : -1) * m; sy = ((age >> 6) % 2 ? 1 : -1) * (m > 1 ? 1 : 0); }
      }
    }
    if (banner) { cx.translate(0, 0); drawBanner(t); }
    vcx.setTransform(1, 0, 0, 1, 0, 0);
    vcx.imageSmoothingEnabled = false;
    vcx.fillStyle = "#0a0814";
    vcx.fillRect(0, 0, NW, NHT);
    vcx.drawImage(buf, sx * 2, sy * 2);
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (ts - lastDraw < 40) return; // 약 25fps
    lastDraw = ts;
    draw();
  }

  function pickTop() { return window.innerWidth >= 900 ? 18 : 0; }
  function sizeCanvases() {
    TOP = pickTop();
    NTOP = TOP * 2;
    OH = 60 + TOP;
    NHT = NH + NTOP;
    for (const c of [vis, buf, offA, offB, nearC, maskC]) if (c && (c.height !== NHT || c.width !== NW)) { c.width = NW; c.height = NHT; }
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
      nearC = nearC || document.createElement("canvas");
      maskC = maskC || document.createElement("canvas");
      sizeCanvases();
      if (document.fonts && document.fonts.load) document.fonts.load("12px Galmuri11").catch(() => {});
      if (!raf) raf = requestAnimationFrame(loop);
      if (!window.__sceneResizeBound) { window.__sceneResizeBound = true; window.addEventListener("resize", () => { if (!vis) return; const old = NHT; sizeCanvases(); if (NHT !== old) draw(); }); }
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
    if (!window.FX_ownMoney) floats.push({ s: fmt(a), x: PX + 7, y: GROUND - 30 - stack * 7 - (neg ? 6 : 0), neg, born: now() });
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
      for (let i = 0; i < n; i++) addPart({ type: "coin", x: Math.random() * (OW - 4), y: -TOP - 6 - Math.random() * 30, vx: (Math.random() - 0.5) * 20, vy: 40 + Math.random() * 50, g: 120, life: 1500, delay: Math.random() * 500, floor: GROUND - 3 + ((Math.random() * 4) | 0), seed: i });
      for (let i = 0; i < 10; i++) addPart({ type: "spark", x: 20 + Math.random() * 150, y: -TOP + Math.random() * (40 + TOP), life: 400 + Math.random() * 600, delay: Math.random() * 700 });
    } else {
      for (let i = 0; i < 70; i++) addPart({ type: "rain", x: Math.random() * (OW + 30), y: -TOP - Math.random() * 60, vx: -45, vy: 150 + Math.random() * 40, life: 1500, delay: Math.random() * 600 });
    }
    if (amount) window.sceneCoins(k === "bust" ? -Math.abs(amount) : Math.abs(amount));
    return 1500;
  };
})();
