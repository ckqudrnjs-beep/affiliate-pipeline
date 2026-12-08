
/* =================== 세계: 섬·다리·소품 =================== */
// 바닥 칸: 0 하늘(빈칸) 1 풀 2 흙길 3 다리 4 끊어진 다리 5 돌바닥
const TW = 64, TH = 32; // 1배 화면에서 칸 마름모 크기
const iso = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];
const unIso = (sx, sy) => [(sx / (TW / 2) + sy / (TH / 2)) / 2, (sy / (TH / 2) - sx / (TW / 2)) / 2];
function noise2(seed) { // 값 잡음(부드러운 0~1)
  const R = srand(seed), N = 64, g = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = R();
  const at = (x, y) => g[((y % N + N) % N) * N + ((x % N + N) % N)], sm = t => t * t * (3 - 2 * t);
  return (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0); return lerp(lerp(at(x0, y0), at(x0 + 1, y0), fx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx), fy); };
}
/* r35 BK '좁은 섬이 조작을 막는다 → 넓은 평지 + 섬 사이는 하늘 건너기':
   들판 섬 여럿을 큰 땅 하나(덩어리, Wd.masses)에 '지역'으로 모은다. 섬 기록 islands[k](이름·레벨·kind)는 그대로 지역이 된다.
   땅 판정·그림은 덩어리가 맡고, 칸마다 Wd.mk(덩어리)·Wd.isl(지역). 덩어리 사이는 마을↔첫 들판만 넓은 다리, 나머지는 바람 발판(하늘 건너기, 4zz9-r35.js). */
function makeWorld(seed, ch) {
  ch = ch || 1;
  const R = srand(seed), nz = noise2(seed + 7), nz2 = noise2(seed + 13);
  const islands = [], masses = [];
  // 섬 모양 = 각도마다 반지름이 다른 둥근 땅(잡음). 칸은 가운데 점이 땅 안이면 땅. r35: 큰 땅은 타원(ax·ay) + 출렁임을 줄임
  const AMP0 = [.18, .12, .07, .22], AMP1 = [.11, .075, .045, .17];
  const base = (s, x, y) => { const dx = x - s.cx, dy = y - s.cy, a = Math.atan2(dy, dx), A = s.big ? AMP1 : AMP0, ef = s.ax ? 1 / Math.sqrt((Math.cos(a) / s.ax) ** 2 + (Math.sin(a) / s.ay) ** 2) : 1;
    return s.r * ef * (1 + A[0] * Math.sin(a * 3 + s.ph) + A[1] * Math.sin(a * 5 + s.ph * 2) + A[2] * Math.sin(a * 11 + s.ph * 3) + A[3] * (nz(x * .15, y * .15) - .5)); };
  const shape = (s, x, y) => { if (s.capes) for (const [px, py, cr, cj] of s.capes) if (Math.hypot(x - px, y - py) < cr * (1 + .15 * nz(x * .3 + cj, y * .3))) return Math.hypot(x - s.cx, y - s.cy) + .01; return base(s, x, y); };
  const reg = (kind, name, lv) => { const k = islands.length; islands.push({ kind, k, name, lv, ph: R() * 10 }); return k; };
  // 덩어리 묶음: [kind, 지역들, 예전 자리들, 반지름(하나짜리), 앞 덩어리와 잇는 법(0 다리 1 끊긴 발판 2 발판)]
  const groups = [], grp = (kind, regs, pos, r, link) => groups.push({ kind, regs, pos, r, link });
  let town, fi, hill, mi = [], nestI = -1, ci = [];
  const jit = (L, j, rj) => L.map(([x, y, r]) => [x + R() * j * 2 - j, y + R() * j * 2 - j, r + R() * rj]);
  if (ch === 2 || ch === 3 || ch >= 4) { // 2~7장(8장 떠도는 섬 포함): 마을 → 들판 4 → (끊어진 다리) → 나루 2 → 보스 섬
    const C = ch >= 4 ? CHX[ch] : null, kind = ch === 2 ? 'mill' : ch === 3 ? 'dock' : C.kind;
    town = reg('town', ch === 2 ? '쇠바퀴 마을' : ch === 3 ? '닻돌 항구' : C.town);
    const F = ch === 2 ? jit([[36, 26, 8], [37, 58, 8.5], [56, 42, 9], [74, 24, 8]], 1, 1) : ch === 3 ? jit([[36, 26, 8], [38, 58, 8.5], [57, 42, 9], [76, 62, 8]], 1, 1) : jit(C.F, 1, 1);
    const FN = ch === 2 ? ['방앗간 들', '아랫 풍차밭', '가운데 풍차섬', '삐걱 언덕'] : ch === 3 ? ['소금 부두', '그물 말리는 터', '가운데 선창', '갈매기 바위'] : C.isl, LV = ch === 2 ? C2_LV : ch === 3 ? C3_LV : C.lv;
    fi = F.map((p, i) => reg(kind, FN[i], LV[i]));
    const CC = ch === 2 ? [[92, 50], [110, 28]] : ch === 3 ? [[93, 28], [112, 50]] : C.C;
    ci = CC.map((p, i) => reg(kind, ch === 2 ? ['사슬 나루', '톱니 벌판'][i] : ch === 3 ? ['밧줄 나루', '따개비 여울'][i] : C.ci[i], LV[4 + i]));
    const Hh = ch === 2 ? [130, 52, 9.5] : ch === 3 ? [132, 30, 9.5] : C.H;
    hill = reg(ch === 2 ? 'gear' : ch === 3 ? 'wreck' : C.hkind, ch === 2 ? '큰 풍차섬' : ch === 3 ? '녹슨 정박장' : C.hill, ch === 2 ? [24, 25] : ch === 3 ? [32, 34] : C.hlv);
    grp('town', [town], [[16, 42]], 11.5); grp(kind, fi, F, 0, 0); grp(kind, ci, CC, 0, 1); grp(islands[hill].kind, [hill], [Hh], Hh[2] * 1.27, 2);
  } else { // 1장: 마을 → 들판 5 → (끊어진 다리) → 바람개비 언덕 → (끊어진 다리) → 갈대 늪 3 → 둥지섬(큰 왜가리)
    town = reg('town', '민들레 마을');
    const F = jit([[34, 30, 8], [37, 54, 8.5], [53, 40, 9], [62, 22, 7.5], [66, 60, 7.5]], 1.5, 1.2);
    fi = F.map((p, i) => reg('field', ['동쪽 들판', '남쪽 들판', '가운데 들판', '윗 들판', '아랫 들판'][i], ISL_LV[i]));
    hill = reg('hill', '바람개비 언덕', [7, 9]);
    const M3 = [[105, 20], [109, 47], [126, 31]]; mi = M3.map((p, i) => reg('marsh', ['갈대 늪 어귀', '갈대 나루', '안쪽 갈대 늪'][i], MARSH_LV[i]));
    nestI = reg('heron', '둥지섬', [13, 15]);
    grp('town', [town], [[16, 42]], 11.5); grp('field', fi, F, 0, 0); grp('hill', [hill], [[86, 30]], 13, 1); grp('marsh', mi, M3, 0, 1); grp('heron', [nestI], [[143, 54]], 11.5, 2);
  }
  const H = 100;
  for (const gp of groups) { const M = { kind: gp.kind, regs: gp.regs, k: masses.length, ph: R() * 10, big: gp.regs.length > 1, link: gp.link };
    if (!M.big) { M.r = gp.r; M.ax = M.ay = 1; M.off = [[0, 0]]; M.cy0 = gp.pos[0][1]; }
    else { const cx = gp.pos.reduce((a, p) => a + p[0], 0) / gp.pos.length, cy = gp.pos.reduce((a, p) => a + p[1], 0) / gp.pos.length;
      M.off = gp.pos.map(([x, y]) => [(x - cx) * .72, (y - cy) * .72]); const ex = Math.max(...M.off.map(o => Math.abs(o[0]))) + 9.5, ey = Math.max(...M.off.map(o => Math.abs(o[1]))) + 9.5;
      M.r = (ex + ey) / 2; M.ax = ex / M.r; M.ay = ey / M.r; M.cy0 = cy; }
    masses.push(M); for (const k of gp.regs) islands[k].m = M.k; }
  // 덩어리를 왼쪽부터 차례로: 앞 덩어리 오른쪽 끝에서 다리 3.5칸 / 하늘 12칸 띄움(각도마다 실제 해안을 재서)
  const coastX = M => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, c = Math.cos(a), sn = Math.sin(a); let t = M.r; for (let j = 0; j < 3; j++) t = base(M, M.cx + c * t, M.cy + sn * t); lo = Math.min(lo, c * t); hi = Math.max(hi, c * t); } return [lo, hi]; };
  let xr = 3;
  for (const M of masses) { const ey = M.r * (M.ay || 1) * 1.32 + 3; M.cy = M.k <= 1 ? H / 2 : clamp(M.cy0 * H / 84, ey, H - ey); const gap = M.k === 0 ? 0 : M.link ? 12 : 3.5;
    M.cx = 100; for (let it = 0; it < 3; it++) { const [lo] = coastX(M); M.cx = xr + gap - lo; } xr = M.cx + coastX(M)[1]; }
  const W = Math.ceil(xr + 5);
  const g = new Uint8Array(W * H), isl = new Int16Array(W * H).fill(-1), mk = new Int16Array(W * H).fill(-1), depth = new Float32Array(W * H);
  const id = (x, y) => y * W + x, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  // 지역 씨앗(덩어리 안 자리) → 칸마다 가장 가까운 씨앗의 지역(경계는 살짝 구불구불)
  for (const M of masses) M.regs.forEach((k, i) => { const s = islands[k]; s.cx = M.cx + M.off[i][0]; s.cy = M.cy + M.off[i][1]; });
  const regionOf = (M, x, y) => { if (M.regs.length === 1) return M.regs[0]; let b = M.regs[0], bd = 1e9; for (const k of M.regs) { const s = islands[k], d = Math.hypot(x - s.cx, y - s.cy) + 4 * (nz2(x * .13 + k * 7, y * .13) - .5); if (d < bd) { bd = d; b = k; } } return b; };
  function fill(M) { const rx = M.r * (M.ax || 1) * 1.6 + 2, ry = M.r * (M.ay || 1) * 1.6 + 2;
    for (let y = Math.floor(M.cy - ry); y <= M.cy + ry; y++) for (let x = Math.floor(M.cx - rx); x <= M.cx + rx; x++) { if (!inb(x, y)) continue; const d = Math.hypot(x + .5 - M.cx, y + .5 - M.cy), rr = shape(M, x + .5, y + .5);
      if (d < rr) { const i = id(x, y); g[i] = 1; mk[i] = M.k; isl[i] = regionOf(M, x + .5, y + .5); depth[i] = 1 - d / rr; } } }
  for (const M of masses) fill(M);
  // 작은 떠돌이 바위섬(장식)
  for (let i = 0; i < 13; i++) { const x = 6 + R() * (W - 12), y = 6 + R() * (H - 12), r = 1.6 + R() * 1.4; let ok = true;
    for (let yy = Math.floor(y - r - 5); yy <= y + r + 5 && ok; yy++) for (let xx = Math.floor(x - r - 5); xx <= x + r + 5; xx++) if (!inb(xx, yy) || mk[id(xx, yy)] >= 0) { ok = false; break; }
    if (!ok) continue; const k = reg('rock'), M = { kind: 'rock', regs: [k], k: masses.length, ph: R() * 10, r, cx: x, cy: y, ax: 1, ay: 1 }; masses.push(M); islands[k].m = M.k; islands[k].cx = x; islands[k].cy = y; fill(M); }
  // 곶(12/6 BK '맵 모양이 단순하지 않게'): 큰 섬마다 바깥 바다 쪽으로 튀어나온 땅. 이웃 섬 쪽은 피하고, 다른 땅과 3칸 안에 닿으면 그 곶은 버린다. r35: 큰 땅은 곶 2~4개(날리기 끝자락)
  for (const s of masses.slice()) { if (s.kind === 'rock' || s.r < 6) continue; const nb = masses.filter(o => o !== s && o.kind !== 'rock' && Math.abs(o.k - s.k) === 1).map(o => Math.atan2(o.cy - s.cy, o.cx - s.cx));
    const n = (s.big ? 2 : 1) + Math.floor(R() * 3); for (let j = 0, t = 0; j < n && t < 24; t++) { const a = R() * TAU; if (nb.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1.0)) continue;
      const cr = Math.min(6.5, s.r * (.38 + R() * .2)), rb = base(s, s.cx + Math.cos(a) * s.r, s.cy + Math.sin(a) * s.r), d0 = rb * (.78 + R() * .14), px = s.cx + Math.cos(a) * d0, py = s.cy + Math.sin(a) * d0, cp = [px, py, cr, s.capes ? s.capes.length + 1 : 1], cells = [];
      const inCape = (x, y) => Math.hypot(x - px, y - py) < cr * (1 + .15 * nz(x * .3 + cp[3], y * .3)); let bad = false;
      for (let y = Math.floor(py - cr - 4); y <= py + cr + 4 && !bad; y++) for (let x = Math.floor(px - cr - 4); x <= px + cr + 4; x++) { if (!inb(x, y)) { if (Math.hypot(x + .5 - px, y + .5 - py) < cr + 1) { bad = true; break; } continue; } const k2 = mk[id(x, y)];
        if (k2 >= 0 && k2 !== s.k && Math.hypot(x + .5 - px, y + .5 - py) < cr * 1.15 + 3) { bad = true; break; } if (!g[id(x, y)] && inCape(x + .5, y + .5)) cells.push([x, y]); }
      if (bad || px - cr < 3 || py - cr < 3 || px + cr > W - 3 || py + cr > H - 3) continue; j++; (s.capes = s.capes || []).push(cp);
      for (const [x, y] of cells) { const i2 = id(x, y); g[i2] = 1; mk[i2] = s.k; isl[i2] = regionOf(s, x + .5, y + .5); depth[i2] = Math.max(.05, (1 - Math.hypot(x + .5 - px, y + .5 - py) / cr) * .6); } } }
  // 지역 씨앗이 바다(만)에 빠졌으면 땅 쪽으로
  for (const M of masses) for (const k of M.regs) { const s = islands[k]; for (let n = 0; n < 40 && mk[id(Math.floor(s.cx), Math.floor(s.cy))] !== M.k; n++) { s.cx += (M.cx - s.cx) * .12; s.cy += (M.cy - s.cy) * .12; } }
  // 다리·발판. bridge = 빈칸만 다리로 바꾼 칸들(cells) + 다리 끝 땅(ends)
  const bridges = [], links = [];
  function lay(x, y, tx, ty, broken, wide) { const cells = [], land = [], off = wide ? [-1, 0, 1] : [0, 1];
    const put = (x, y, vert) => { for (const o of off) { const X = vert ? x + o : x, Y = vert ? y : y + o; if (!inb(X, Y)) continue; const i = id(X, Y); if (g[i] === 0) { g[i] = broken ? 4 : 3; cells.push(i); } else if (g[i] !== 3 && g[i] !== 4) land.push(i); } };
    const vert = Math.abs(ty - y) > Math.abs(tx - x);
    if (!vert) { while (x !== tx) { put(x, y, 0); x += Math.sign(tx - x); } while (y !== ty) { put(x, y, 1); y += Math.sign(ty - y); } }
    else { while (y !== ty) { put(x, y, 1); y += Math.sign(ty - y); } while (x !== tx) { put(x, y, 0); x += Math.sign(tx - x); } }
    // 다리 끝은 땅 쪽으로 1~2칸 더 깐다(둥근 섬 가장자리와 이어지게)
    const ends = land.filter(i => { const X = i % W, Y = (i / W) | 0; for (let yy = Y - 2; yy <= Y + 2; yy++) for (let xx = X - 2; xx <= X + 2; xx++) if (inb(xx, yy) && (g[id(xx, yy)] === 3 || g[id(xx, yy)] === 4) && Math.hypot(xx - X, yy - Y) < 2.2) return true; return false; });
    bridges.push({ cells, ends, broken: !!broken }); return bridges.length - 1; }
  // 바람 발판(r35): A 덩어리 해안에서 B 쪽으로 2칸 내민 짧은 널판. 끝 칸이 발판(올라서면 B로 날아감)
  function pier(A, B, broken) { const dx = B.cx - A.cx, dy = B.cy - A.cy, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; let ex = A.cx, ey = A.cy;
    for (let t = 0; t < L; t += .25) { const px = A.cx + ux * t, py = A.cy + uy * t, X = Math.floor(px), Y = Math.floor(py); if (inb(X, Y) && mk[id(X, Y)] === A.k && g[id(X, Y)]) { ex = px; ey = py; } else if (t > 4 && !(inb(X, Y) && g[id(X, Y)])) break; }
    const vert = Math.abs(uy) > Math.abs(ux), sx = vert ? 0 : Math.sign(ux), sy = vert ? Math.sign(uy) : 0; let X = Math.floor(ex), Y = Math.floor(ey);
    for (let n = 0; n < 6 && inb(X + sx, Y + sy) && g[id(X + sx, Y + sy)]; n++) { X += sx; Y += sy; }
    const root = [X + .5 - sx * 1.2 + (vert ? .5 : 0), Y + .5 - sy * 1.2 + (vert ? 0 : .5)], tx = X + sx * 3, ty = Y + sy * 3, bi = lay(X, Y, tx, ty, broken, 0);
    const pad = [X + sx * 2 + .5 + (vert ? .5 : 0), Y + sy * 2 + .5 + (vert ? 0 : .5)]; return { bi, pad, root, ux: sx, uy: sy }; }
  for (const M of masses) { if (!M.k || M.kind === 'rock' || M.link == null) continue; const A = masses[M.k - 1];
    if (!M.link) { const y0 = Math.round(A.cy), lo = Math.round(A.cx), hi = Math.round(M.cx); lay(lo, y0, hi, y0, false, 1); continue; } /* 마을 ↔ 첫 들판: 짧고 넓은(3칸) 다리 */
    const pa = pier(A, M, M.link === 1), pb = pier(M, A, false); links.push({ a: A.k, b: M.k, ia: pa.bi, ib: pb.bi, pa: pa.pad, pb: pb.pad, ra: pa.root, rb: pb.root, ua: [pa.ux, pa.uy], ub: [pb.ux, pb.uy] }); }
  const bq = links.length ? links[0].ia : 0, bq2 = ch === 1 && links[1] ? links[1].ia : -1;
  // 갈라진 틈(r35): 큰 평지마다 안쪽에 1~2개. 둘레를 걸어 돌 수 있게 해안·씨앗·다리에서 떨어뜨림 → 들판 한가운데서도 날리기
  const isLand0 = i => g[i] === 1 || g[i] === 2 || g[i] === 5;
  const dist = landF => { const D = new Float32Array(W * H); for (let i = 0; i < W * H; i++) D[i] = landF(i) ? 99 : 0; const S2 = Math.SQRT2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = id(x, y); if (!D[i]) continue; let v = D[i]; if (x > 0) v = Math.min(v, D[i - 1] + 1); else v = Math.min(v, 1); if (y > 0) { v = Math.min(v, D[i - W] + 1); if (x > 0) v = Math.min(v, D[i - W - 1] + S2); if (x < W - 1) v = Math.min(v, D[i - W + 1] + S2); } else v = Math.min(v, 1); D[i] = v; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = id(x, y); if (!D[i]) continue; let v = D[i]; if (x < W - 1) v = Math.min(v, D[i + 1] + 1); else v = Math.min(v, 1); if (y < H - 1) { v = Math.min(v, D[i + W] + 1); if (x < W - 1) v = Math.min(v, D[i + W + 1] + S2); if (x > 0) v = Math.min(v, D[i + W - 1] + S2); } else v = Math.min(v, 1); D[i] = v; }
    return D; };
  const rifts = []; { const D = dist(isLand0), bcs = []; for (const b of bridges) for (const c of b.cells) bcs.push([c % W + .5, ((c / W) | 0) + .5]);
    for (const M of masses) { if (!M.big) continue; const want = M.regs.length >= 3 ? 2 : 1;
      for (let t = 0, n = 0; t < 80 && n < want; t++) { const a0 = R() * TAU, rr = Math.sqrt(R()) * M.r * .7, x0 = M.cx + Math.cos(a0) * rr * M.ax, y0 = M.cy + Math.sin(a0) * rr * M.ay, wm = 1.25 + R() * .5, len = 7 + R() * 4, N = 9, pts = [], w = [];
        let a = R() * TAU, px = x0 - Math.cos(a) * len / 2, py = y0 - Math.sin(a) * len / 2; const bend = (R() - .5) * .5;
        for (let i = 0; i < N; i++) { pts.push([px, py]); w.push(wm * (.3 + .7 * Math.sin(Math.PI * i / (N - 1)) ** .7)); px += Math.cos(a) * len / (N - 1); py += Math.sin(a) * len / (N - 1); a += bend; }
        const ok = pts.every(([x, y], i) => inb(Math.floor(x), Math.floor(y)) && mk[id(Math.floor(x), Math.floor(y))] === M.k && D[id(Math.floor(x), Math.floor(y))] >= w[i] + 3.6
          && M.regs.every(k => Math.hypot(islands[k].cx - x, islands[k].cy - y) > w[i] + 5) && bcs.every(([bx, by]) => Math.hypot(bx - x, by - y) > 8) && rifts.every(r2 => r2.pts.every(([qx, qy]) => Math.hypot(qx - x, qy - y) > 8)));
        if (!ok) continue; n++; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); rifts.push({ m: M.k, pts, w, bb: [Math.min(...xs) - wm - 1, Math.min(...ys) - wm - 1, Math.max(...xs) + wm + 1, Math.max(...ys) + wm + 1], id: rifts.length * 37 + 11 }); } } }
  const rf = new Uint8Array(W * H); for (const r2 of rifts) for (let y = Math.floor(r2.bb[1]); y <= r2.bb[3]; y++) for (let x = Math.floor(r2.bb[0]); x <= r2.bb[2]; x++) if (inb(x, y)) rf[id(x, y)] = 1;
  const Wd0 = { rifts }; for (let i = 0; i < W * H; i++) if (rf[i] && isLand0(i) && riftAt(Wd0, i % W + .5, ((i / W) | 0) + .5)) g[i] = 0; /* 틈 칸은 하늘(지역·덩어리 번호는 그대로) */
  // 길(흙): 마을 광장, 다리 입구 쪽 흙길
  const tI = islands[town];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = id(x, y); if (g[i] !== 1) continue;
    const dT = Math.hypot(x - tI.cx, y - tI.cy); if (isl[i] === town && dT < 3.2) g[i] = 5;
    else if (nz2(x * .22, y * .22) > (islands[isl[i]] && islands[isl[i]].kind === 'marsh' ? .58 : .7) && isl[i] !== town) { let ok = 1; for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (!inb(xx, yy) || !g[id(xx, yy)]) ok = 0; if (ok) g[i] = 2; } }
  const bm = new Uint8Array(W * H); for (const b of bridges) { for (const i of b.cells) bm[i] = 1; for (const i of b.ends) bm[i] = 2; }
  // 안쪽 칸(이웃 8칸이 모두 땅): 땅 판정을 모양 계산 없이 바로(넓어진 땅에서 걷기 판정이 늘어서)
  const inn = new Uint8Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = id(x, y); if (!isLand0(i) || rf[i]) continue; let ok = 1; for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -1; ox <= 1; ox++) { const j = id(x + ox, y + oy); if (!isLand0(j) || rf[j] || bm[j]) { ok = 0; break; } } inn[i] = ok; }
  const ed = dist(i => isLand0(i)); /* 하늘(틈 포함)까지 거리: 소품·무리 자리 고르기 */
  // 지역 반지름 = 실제 넓이로(무리·소품·사당이 지역 넓이만큼 퍼지게)
  { const A = new Float32Array(islands.length); for (let i = 0; i < W * H; i++) if (isl[i] >= 0 && isLand0(i)) A[isl[i]]++; for (const M of masses) for (const k of M.regs) islands[k].r = M.big ? Math.max(5, Math.sqrt(A[k] / Math.PI) * 1.05) : M.r; }
  const Wd = { ch, W, H, g, isl, mk, depth, islands, masses, bridges, links, bq, bq2, mi, nestI, ci, town, fi, hill, id, inb, nz, seed, bm, shape, rifts, rf, inn, ed };
  for (const s2 of masses) s2.poly = contour(Wd, s2);
  Wd.order = masses.slice().sort((p, q) => (p.cx + p.cy) - (q.cx + q.cy));
  return Wd;
}
// r35 갈라진 틈 안인지(가운데 줄에서 폭 안)
function riftAt(Wd, x, y) { for (const r of Wd.rifts) { if (x < r.bb[0] || x > r.bb[2] || y < r.bb[1] || y > r.bb[3]) continue; const P = r.pts;
  for (let i = 0; i < P.length - 1; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1, t = clamp(((x - ax) * ex + (y - ay) * ey) / l2, 0, 1); if (Math.hypot(x - ax - ex * t, y - ay - ey * t) < r.w[i] + (r.w[i + 1] - r.w[i]) * t) return true; } } return false; }
// 섬 둘레 점(월드 좌표): 각도마다 바깥으로 걸어가며 땅이 끝나는 곳
function contour(Wd, s) {
  const N = Math.round(clamp(s.r * 16, 36, 320)), out = [];
  for (let i = 0; i < N; i++) { const a = i / N * TAU, c = Math.cos(a), sn = Math.sin(a); let t = 0; while (t < s.r * 2.6 && Math.hypot(c * t, sn * t) < Wd.shape(s, s.cx + c * t, s.cy + sn * t)) t += .03; out.push([s.cx + c * t, s.cy + sn * t]); }
  return out;
}
function onLand(Wd, x, y) { // 정확한(둥근) 땅 판정. r35: 덩어리(mk) 기준 + 갈라진 틈 + 안쪽 칸은 바로
  const X = Math.floor(x), Y = Math.floor(y); if (!Wd.inb(X, Y)) return false; const i = Wd.id(X, Y), MK = Wd.mk || Wd.isl, L = Wd.masses || Wd.islands;
  if (Wd.rf && Wd.rf[i] && riftAt(Wd, x, y)) return false; if (Wd.inn && Wd.inn[i]) return true;
  let k = MK[i];
  if (k < 0) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!Wd.inb(X + ox, Y + oy)) continue; const k2 = MK[Wd.id(X + ox, Y + oy)]; if (k2 >= 0) { k = k2; break; } }
  if (k < 0) return false; const s = L[k]; return Math.hypot(x - s.cx, y - s.cy) < Wd.shape(s, x, y);
}
const ground = (Wd, x, y) => { const X = Math.floor(x), Y = Math.floor(y); if (!Wd.inb(X, Y)) return 0; const i = Wd.id(X, Y), t = Wd.g[i]; if (Wd.bm[i]) return t === 4 ? 0 : 3; if (Wd.holes && Wd.holes.length && holeAt(Wd, x, y)) return 0; return onLand(Wd, x, y) ? (t || 1) : 0; };
const walk = (Wd, x, y) => { const X = Math.floor(x), Y = Math.floor(y); if (!Wd.inb(X, Y) || Wd.block && Wd.block[Wd.id(X, Y)]) return false; return ground(Wd, x, y) > 0; };

// 소품 배치. 소품 = {k: 아틀라스 키, x, y, foot}
function placeProps(Wd, PM) {
  const R = srand(Wd.seed + 99), props = [], block = Wd.block = new Uint8Array(Wd.W * Wd.H);
  const free = (x, y, r) => { for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) { if (!Wd.inb(xx, yy)) return false; const t = Wd.g[Wd.id(xx, yy)]; if (t !== 1 && t !== 2 || block[Wd.id(xx, yy)] === 2) return false; } return true; };
  /* r35: 넓은 평지 한가운데는 비워 둔다(달리고 피하고 끌고 다닐 길). 막는 소품은 해안 쪽 일부와 지역마다 2~3곳 덤불·바위 무더기에만 */
  const CL = []; for (const s of Wd.islands) { const M = Wd.masses && Wd.masses[s.m]; if (!M || !M.big) continue; for (let i = 0, n = 0; i < 30 && n < 2 + (R() < .5 ? 1 : 0); i++) { const a = R() * TAU, d = s.r * (.25 + R() * .6), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d, X = Math.floor(x), Y = Math.floor(y);
    if (!Wd.inb(X, Y) || Wd.isl[Wd.id(X, Y)] !== s.k || Wd.ed[Wd.id(X, Y)] < 5 || Math.hypot(x - s.cx, y - s.cy) < 3.5 || CL.some(c => Math.hypot(c[0] - x, c[1] - y) < 7)) continue; CL.push([x, y, 2 + R() * 1.2]); n++; } }
  Wd.clumps = CL;
  const lane = (x, y) => { if (!Wd.masses) return true; const X = Math.floor(x), Y = Math.floor(y); if (!Wd.inb(X, Y)) return true; const M = Wd.masses[Wd.mk[Wd.id(X, Y)]]; if (!M || !M.big) return true;
    if (CL.some(c => Math.hypot(c[0] - x, c[1] - y) < c[2])) return true; return Wd.ed[Wd.id(X, Y)] <= 3.6 && ((X * 73856093 ^ Y * 19349663) >>> 0) % 100 < 45; };
  const add = (k, x, y, solid) => { const m = PM[k] || CPM[k]; if (!m) return; if (solid !== false && !lane(x, y)) return; const foot = m[6] * (/^(home|tavern|market|smithy|windmill|ruin|grain|watermill|tower|church|lumbermill|tent|scaff|stage)/.test(k) ? .62 : 1);
    if (Wd.links && Wd.links.some(L => [L.pa, L.pb, L.ra, L.rb].some(p => Math.hypot(p[0] - x, p[1] - y) < foot + 2.6))) return; /* r35 바람 발판 앞은 비움 */
    // 섬 가장자리에 걸치지 않게 안쪽으로 당김
    { const X0 = Math.floor(x), Y0 = Math.floor(y), kk = Wd.isl[Wd.id(X0, Y0)], S = Wd.islands[kk >= 0 ? kk : 0], rr = foot + .9; for (let n = 0; n < 16; n++) { let ok = true; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; if (!onLand(Wd, x + Math.cos(a) * rr, y + Math.sin(a) * rr)) { ok = false; break; } } if (ok) break; const dx = S.cx - x, dy = S.cy - y, d = Math.hypot(dx, dy) || 1; x += dx / d * .3; y += dy / d * .3; } }
    props.push({ k, x, y, foot });
    if (solid !== false) for (let yy = Math.floor(y - foot); yy <= y + foot; yy++) for (let xx = Math.floor(x - foot); xx <= x + foot; xx++) if (Wd.inb(xx, yy) && Math.hypot(xx + .5 - x, yy + .5 - y) < foot + .35) block[Wd.id(xx, yy)] = 1;
    // 길 막지 않게 주변 1칸 예약
    for (let yy = Math.floor(y - foot - 1); yy <= y + foot + 1; yy++) for (let xx = Math.floor(x - foot - 1); xx <= x + foot + 1; xx++) if (Wd.inb(xx, yy) && !block[Wd.id(xx, yy)]) block[Wd.id(xx, yy)] = 2; };
  // 다리 입구 3칸은 비워 둔다
  for (const b of Wd.bridges) for (const c of b.cells) { const x = c % Wd.W, y = (c / Wd.W) | 0; for (let yy = y - 3; yy <= y + 3; yy++) for (let xx = x - 3; xx <= x + 3; xx++) if (Wd.inb(xx, yy) && Wd.g[Wd.id(xx, yy)] && !block[Wd.id(xx, yy)]) block[Wd.id(xx, yy)] = 2; }
  for (const L of Wd.links || []) for (const p of [L.pa, L.pb, L.ra, L.rb]) for (let yy = Math.floor(p[1] - 4); yy <= p[1] + 4; yy++) for (let xx = Math.floor(p[0] - 4); xx <= p[0] + 4; xx++) if (Wd.inb(xx, yy) && Wd.g[Wd.id(xx, yy)] && !block[Wd.id(xx, yy)]) block[Wd.id(xx, yy)] = 2; /* r35 바람 발판 둘레도 비움 */
  const T = Wd.islands[Wd.town];
  // 마을: 집·풍차·대장간·시장·우물 (광장 둘레)
  // 장마다 마을 건물이 다르게 (대장간·시장은 NPC 자리라 그대로)
  const TC = Wd.ch >= 4 ? (CHX[Wd.ch] && CHX[Wd.ch].src || Wd.ch) : Wd.ch;
  const RB = { 1: ['windmill', 'home1', 'home2', 'tavern'], 2: ['windmill', 'lumbermill', 'scaff', 'home2'], 3: ['watermill', 'tent', 'home1', 'tower'], 4: ['lumbermill', 'tent', 'home2', 'grain'],
    5: ['tower', 'home2', 'scaff', 'church'], 6: ['church', 'ruin', 'tower', 'home1'], 7: ['windmill', 'stage', 'home1', 'church'] }[TC] || ['windmill', 'home1', 'home2', 'tavern'];
  // 장마다 마을 배치가 달라 보이게(12/6 스팀 기준 평가 '마을이 장마다 같은 배치'): 광장 둘레를 장마다 돌리거나 뒤집는다. NPC·우물·창고도 같이 옮겨요.
  const TF = [(x, y) => [x, y], (x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, y], (x, y) => [y, -x], (x, y) => [x, -y], (x, y) => [-x, -y], (x, y) => [y, x]][Wd.ch === 8 ? 0 : Wd.ch] || ((x, y) => [x, y]);
  const at = (dx, dy) => { const [a, b] = TF(dx, dy); return [T.cx + a, T.cy + b]; };
  const ring = [[RB[0], -6, -5], [RB[1], -6.5, 2.5], [RB[2], -2.5, 6.5], ['smithy', 5.5, -5.5], ['market', 6.2, 3], [RB[3], -1, -7.5]];
  for (const [k, dx, dy] of ring) add(k, ...at(dx, dy));
  add('well', ...at(0.2, -0.2)); Wd.wellAt = at(1.5, -1.5); Wd.stashAt = at(-4.6, 3.6);
  // 광장 잔짐: 그 장 소품(작은 것) 가운데서 골라 놓고, 없으면 예전 통·상자
  { const CC = Wd.ch === 8 ? 0 : (Wd.ch >= 4 ? TC : Wd.ch), SM = Object.keys(CPM).filter(k => k.startsWith('c' + CC + '_') && CPM[k][6] <= .5), D0 = ['barrel', 'crateB', 'sack', 'barrow', 'lumber', 'flag', 'crateS', 'bucket'];
    [[4, -3], [4.6, -2.2], [3.6, 4.6], [-4, 4.4], [-4.4, -2.6], [2.6, 2.4], [5.4, 1.3], [1.6, -1.6]].forEach(([dx, dy], i) => { const k = SM.length && i % 2 === 0 && i !== 6 ? SM[(i / 2 + Wd.ch) % SM.length] : D0[i]; add(k, ...at(dx, dy), k === D0[i] ? undefined : false); }); }
  Wd.npcAt = { chief: at(-1.6, 1.8), smith: at(3.6, -3.6), merchant: at(3.8, 2.2), sage: at(-3.4, -1.2) };
  Wd.wps = [{ n: '민들레 마을', x: T.cx + 1.6, y: T.cy + .2, on: 1 }];
  const Hh = Wd.islands[Wd.hill];
  if (Wd.ch === 3) { Wd.wps[0].n = '닻돌 항구'; const C0 = Wd.islands[Wd.ci[0]]; Wd.wps.push({ n: '밧줄 나루', x: C0.cx - 1.5, y: C0.cy + 2, on: 0 }, { n: '녹슨 정박장', x: Hh.cx - 3, y: Hh.cy + 3.5, on: 0 });
    add('ruin', Hh.cx + 4.5, Hh.cy - 3.5); add('lumber', Hh.cx - 5, Hh.cy - 2.5); add('crateB', Hh.cx + 4.5, Hh.cy + 2.5); add('barrel', Hh.cx - 4.5, Hh.cy + 3);
    for (const k of [Wd.town, ...Wd.fi, ...Wd.ci]) { const s = Wd.islands[k], n = k === Wd.town ? 3 : 4; for (let i = 0; i < n; i++) { const a = R() * TAU, d = s.r * (k === Wd.town ? .78 : .45 + R() * .3); add(['crateB', 'barrel', 'crateS', 'sack', 'lumber'][Math.floor(R() * 5)], s.cx + Math.cos(a) * d, s.cy + Math.sin(a) * d); } } }
  else if (Wd.ch >= 4) { const C = CHX[Wd.ch], C0 = Wd.islands[Wd.ci[0]]; Wd.wps[0].n = C.town; Wd.wps.push({ n: C.ci[0], x: C0.cx - 1.5, y: C0.cy + 2, on: 0 }, { n: C.hill, x: Hh.cx - 3, y: Hh.cy + 3.5, on: 0 });
    const PC = C.src || Wd.ch, HP = { 4: ['treesBL', 'treesL', 'stump', 'log'], 5: ['rock4', 'rock3', 'windmill', 'rock5'], 6: ['ruin', 'rock3', 'stone', 'rock4'], 7: ['rock2', 'flag', 'ruin', 'rock3'] }[PC];
    [[4.5, -3.5], [-5, -2.5], [4.5, 2.5], [-4.5, 3]].forEach(([ox, oy], i) => add(HP[i], Hh.cx + ox, Hh.cy + oy));
    const XP = { 4: ['treesBM', 'treesBS', 'stump', 'log'], 5: ['rock1', 'rock3', 'rock5', 'windmill'], 6: ['ruin', 'stone', 'rock4', 'crateO', 'rock2'], 7: ['rock2', 'flag', 'stone', 'rock1'] }[PC];
    for (const k of [...Wd.fi, ...Wd.ci]) { const s = Wd.islands[k], j0 = Math.floor(R() * XP.length); for (let i = 0; i < 2; i++) { const a = R() * TAU, d = s.r * (.45 + R() * .25); add(XP[(j0 + i) % XP.length], s.cx + Math.cos(a) * d, s.cy + Math.sin(a) * d); } } } /* r33: 한 섬에 같은 것 둘 안 놓음 */
  else if (Wd.ch === 2) { Wd.wps[0].n = '쇠바퀴 마을'; const C0 = Wd.islands[Wd.ci[0]]; Wd.wps.push({ n: '사슬 나루', x: C0.cx - 1.5, y: C0.cy + 2, on: 0 }, { n: '큰 풍차섬', x: Hh.cx - 3, y: Hh.cy + 3.5, on: 0 });
    add('windmill', Hh.cx + 4, Hh.cy - 4); add('windmill', Hh.cx - 5, Hh.cy - 2.5); add('ruin', Hh.cx + 4.5, Hh.cy + 2.5); add('crateB', Hh.cx - 4.5, Hh.cy + 3);
    for (const k of [...Wd.fi, ...Wd.ci]) { const s = Wd.islands[k]; for (let i = 0; i < 2; i++) { const a = R() * TAU, d = s.r * (.45 + R() * .25); add(i && R() < .5 ? 'ruin' : 'windmill', s.cx + Math.cos(a) * d, s.cy + Math.sin(a) * d); } } }
  else { Wd.wps.push({ n: '바람개비 언덕', x: Hh.cx - 1, y: Hh.cy + 1.5, on: 0 });
    const M1 = Wd.islands[Wd.mi[1]], NI = Wd.islands[Wd.nestI]; Wd.wps.push({ n: '갈대 나루', x: M1.cx - 1.5, y: M1.cy + 2, on: 0 }, { n: '둥지섬', x: NI.cx - 3, y: NI.cy + 3.5, on: 0 });
    add('ruin', NI.cx + 3.5, NI.cy - 4); add('rock4', NI.cx - 4.5, NI.cy - 3); add('lumber', NI.cx + 4.5, NI.cy + 2.5);
    add('windmill', Hh.cx + 1.5, Hh.cy - 2.5); add('ruin', Hh.cx - 4, Hh.cy - 2.5); add('rock3', Hh.cx + 4, Hh.cy + 2); }
  // 들판·언덕: 나무 무리·바위·통나무 더미
  const TREES = ['treesL', 'treesM', 'treesBL', 'treesBM', 'treesS', 'treesBS', 'tree1', 'tree2'], ROCK = ['rock1', 'rock2', 'rock3', 'rock4', 'rock5'];
  for (const s of Wd.islands) {
    if (s.kind === 'rock') { if (s.r > 2.2) add(ROCK[Math.floor(R() * 5)], s.cx, s.cy, true); continue; }
    if (s.kind === 'town') { for (let i = 0; i < 6; i++) { const a = R() * TAU, d = s.r * (.72 + R() * .2), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d, k = TREES[4 + Math.floor(R() * 4)], f = PM[k] ? PM[k][6] : .4; if (free(x, y, f)) add(k, x, y); } continue; }
    const n = s.kind === 'hill' ? 5 : s.kind === 'marsh' ? 5 : s.kind === 'heron' ? 3 : s.kind === 'gear' || s.kind === 'wreck' ? 2 : s.kind === 'mill' ? 6 : s.kind === 'dock' ? 4 : s.kind === 'grove' ? 12 : s.kind === 'grove2' ? 6 : s.kind === 'storm' || s.kind === 'gale' ? 5 : s.kind === 'ruin' ? 6 : s.kind === 'storm2' || s.kind === 'ruin2' || s.kind === 'gale2' ? 2 : 9;
    const ar = Wd.masses && Wd.masses[s.m] && Wd.masses[s.m].big ? (s.r / 8) ** 2 : 1; /* r35: 넓어진 만큼 더 시도(막는 것은 lane이 걸러 냄) */
    for (let i = 0; i < n * 3 * ar && n > 0; i++) { const a = R() * TAU, d = s.r * (.35 + R() * .6), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d;
      const r = R(), k = r < (s.kind === 'dock' || s.kind === 'wreck' || s.kind === 'storm' || s.kind === 'ruin' ? .2 : s.kind === 'gale' ? .1 : s.kind === 'grove' ? .8 : .55) ? TREES[Math.floor(R() * TREES.length)] : r < .85 ? ROCK[Math.floor(R() * ROCK.length)] : ['lumber', 'stone', 'crateO', 'barrel'][Math.floor(R() * 4)]; const f = PM[k] ? PM[k][6] : .4;
      if (free(x, y, f)) add(k, x, y); }
  }
  // 작은 장식(덤불·버섯·그루터기·민들레 솜털): 길을 막지 않는 것은 통과 가능
  const DECO = [['bush1', 1], ['bush2', 1], ['bush1', 1], ['mush', 0], ['stump', 1], ['log', 1], ['reeds', 0], ['puffs', 0], ['puffs', 0], ['reeds', 0]];
  for (const s of Wd.islands) { if (s.kind === 'rock') continue; const n = s.kind === 'town' ? 6 : s.kind === 'hill' ? 8 : s.kind === 'marsh' ? 18 : 12;
    const ar = Wd.masses && Wd.masses[s.m] && Wd.masses[s.m].big ? (s.r / 8) ** 2 * .8 : 1;
    for (let i = 0; i < n * 3 * ar && n; i++) { const a = R() * TAU, d = s.r * (.25 + R() * .68), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d, [k, sol] = s.kind === 'marsh' || s.kind === 'heron' ? (R() < .6 ? ['reeds', 0] : DECO[Math.floor(R() * DECO.length)]) : DECO[Math.floor(R() * DECO.length)];
      if (s.kind === 'town' && k === 'log') continue; const f = PM[k] ? PM[k][6] : .3; if (free(x, y, f + .2) && onLand(Wd, x, y)) add(k, x, y, !!sol); } }
  // 장마다 고유 소품(12/6 힉스필드 chprops.webp): 섬마다 1~3개, 큰 것은 막힘
  { const cc = Wd.ch === 8 ? (G && G.P && G.P.roam && G.P.roam.src) || 7 : Wd.ch, CK = Object.keys(CPM).filter(k => k.startsWith('c' + cc + '_')), CKU = {};
    if (CK.length) for (const s of Wd.islands) { if (s.kind === 'rock') continue; const n = s.kind === 'town' ? 5 : s.r > 9 ? Math.round(5 * Math.min(2.2, (s.r / 8) ** 2)) /* r35: 넓은 평지는 소품도 더 */ : s.r > 6 ? 5 : s.r > 3.5 ? 3 : 2; let left = n; const o0 = Math.floor(R() * CK.length);
      /* r33 'ch6 월계관 머리·제단이 섬마다 되풀이': 한 섬에 같은 소품은 하나만, 장 전체에서 덜 쓴 것부터 */
      const ord = CK.map((k, j) => [k, (CKU[k] || 0) * 10 + ((j - o0 + CK.length) % CK.length) / CK.length]).sort((p, q) => p[1] - q[1]).map(e => e[0]); let oi = 0;
      for (let i = 0; i < n * 8 && n && oi < ord.length; i++) { const a = R() * TAU, d = s.r * (.25 + R() * .62), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d, k = ord[oi], f = CPM[k][6];
        if (free(x, y, f) && onLand(Wd, x, y)) { add(k, x, y, f > .35); CKU[k] = (CKU[k] || 0) + 1; oi++; if (--left <= 0) break; } else if (i % 8 === 7) oi++; } } }
  { const T2 = Wd.islands[Wd.town]; Wd.signAt = [T2.cx + 5.5, T2.cy + 5.2]; if (PM.sign) add('sign', T2.cx + 5.5, T2.cy + 5.2); }
  for (let i = 0; i < block.length; i++) if (block[i] === 2) block[i] = 0;
  return props;
}
// 다리 고치기: 끊어진 칸을 다리로
function repairBridge(Wd, bi) { const b = Wd.bridges[bi]; if (!b || !b.broken) return; b.broken = false; for (const c of b.cells) Wd.g[c] = 3; }

/* ---------- 바닥 그림(칸 단위로 미리 굽기) ---------- */
let TILES = null;
function bakeTiles(S) { // S = 화면 배율(1배 px → 캔버스 px)
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const g = c.getContext('2d'); g.scale(S, S); f(g); return c; };
  const dia = g => { g.beginPath(); g.moveTo(TW / 2, -.6); g.lineTo(TW + .8, TH / 2); g.lineTo(TW / 2, TH + .6); g.lineTo(-.8, TH / 2); g.closePath(); };
  const R = srand(5), out = { grass: [], dirt: [], path: [], plaza: [], bridge: [], broken: [], tuft: [], flower: [] };
  const GR = ['#80b95b', '#83bc5d', '#86bf5f', '#89c261', '#8cc563', '#8fc865'];
  for (const base of GR) for (let v = 0; v < 2; v++) out.grass.push(mk(TW, TH, g => { dia(g); g.fillStyle = base; g.fill(); g.save(); dia(g); g.clip();
    for (let i = 0; i < 26; i++) { g.fillStyle = R() < .5 ? 'rgba(255,255,220,.07)' : 'rgba(30,70,20,.07)'; g.beginPath(); g.ellipse(R() * TW, R() * TH, 2 + R() * 5, 1 + R() * 2.5, 0, 0, TAU); g.fill(); } g.restore(); }));
  // 흙길: 가장자리가 부드러운 얼룩(이웃 칸으로 번짐) → 네모난 칸 느낌 없앰
  for (let v = 0; v < 3; v++) out.dirt.push(mk(TW * 1.6, TH * 1.6, g => { const cx = TW * .8, cy = TH * .8; g.save(); g.translate(cx, cy); g.scale(1, .5); const gr = g.createRadialGradient(0, 0, 4, 0, 0, TW * .78); const c = ['201,168,115', '194,160,107', '207,174,121'][v]; gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(.62, `rgba(${c},.95)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, TW * .78, 0, TAU); g.fill(); g.restore();
    for (let i = 0; i < 10; i++) { g.fillStyle = R() < .5 ? 'rgba(255,240,200,.3)' : 'rgba(90,60,30,.2)'; g.beginPath(); g.ellipse(cx + (R() - .5) * TW * .9, cy + (R() - .5) * TH * .9, 1 + R() * 2.5, .8 + R() * 1.2, 0, 0, TAU); g.fill(); } }));
  for (let v = 0; v < 3; v++) out.path.push(mk(TW, TH, g => { dia(g); g.fillStyle = ['#c9a873', '#c2a06b', '#cfae79'][v]; g.fill(); g.save(); dia(g); g.clip();
    for (let i = 0; i < 18; i++) { g.fillStyle = R() < .5 ? 'rgba(255,240,200,.25)' : 'rgba(90,60,30,.18)'; g.beginPath(); g.ellipse(R() * TW, R() * TH, 1 + R() * 3, .8 + R() * 1.4, 0, 0, TAU); g.fill(); } g.restore(); }));
  for (let v = 0; v < 3; v++) out.plaza.push(mk(TW, TH, g => { dia(g); g.fillStyle = '#b9b4a8'; g.fill(); g.save(); dia(g); g.clip(); g.strokeStyle = 'rgba(80,70,60,.35)'; g.lineWidth = 1;
    for (let i = -2; i < 4; i++) { const [ax, ay] = iso(i / 2, 0), [bx, by] = iso(i / 2, 1); g.beginPath(); g.moveTo(ax + TW / 2, ay); g.lineTo(bx + TW / 2, by); g.stroke(); const [cx, cy] = iso(0, i / 2), [dx, dy] = iso(1, i / 2); g.beginPath(); g.moveTo(cx + TW / 2, cy); g.lineTo(dx + TW / 2, dy); g.stroke(); }
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,240,.18' : '60,50,40,.12'})`; g.fillRect(R() * TW, R() * TH, 4, 2); } g.restore(); }));
  // 다리: 널빤지(두 방향)
  for (const dir of [0, 1]) for (const br of [0, 1]) (br ? out.broken : out.bridge).push(mk(TW, TH + 12, g => {
    const P = (u, v) => { const [x, y] = iso(dir ? v : u, dir ? u : v); return [x + TW / 2, y]; };
    for (let i = 0; i < 4; i++) { if (br && (i === 1 || i === 2)) continue; const u0 = i / 4 + .02, u1 = (i + 1) / 4 - .02;
      const q = [P(u0, 0), P(u1, 0), P(u1, 1), P(u0, 1)]; g.beginPath(); g.moveTo(...q[0]); for (const p of q.slice(1)) g.lineTo(...p); g.closePath(); g.fillStyle = ['#a87b4f', '#9c7046', '#b08455', '#a0744a'][i]; g.fill(); g.strokeStyle = '#5a3a20'; g.lineWidth = .8; g.stroke();
      g.beginPath(); g.moveTo(q[2][0], q[2][1]); g.lineTo(q[2][0], q[2][1] + 4); g.lineTo(q[3][0], q[3][1] + 4); g.lineTo(q[3][0], q[3][1]); g.fillStyle = '#6a4628'; g.fill(); }
    g.strokeStyle = '#7a5532'; g.lineWidth = 1.6; for (const v of [.06, .94]) { const a = P(0, v), b = P(1, v); g.beginPath(); g.moveTo(a[0], a[1] + 2); g.lineTo(b[0], b[1] + 2); g.stroke(); }
  }));
  // 풀 포기·민들레
  for (let v = 0; v < 4; v++) out.tuft.push(mk(16, 12, g => { g.strokeStyle = ['#5a9a3a', '#6aaa44', '#4f8a34', '#76b84c'][v]; g.lineWidth = 1.3; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = 3 + R() * 10; g.beginPath(); g.moveTo(x, 12); g.quadraticCurveTo(x + R() * 4 - 2, 6, x + R() * 6 - 3, 1 + R() * 4); g.stroke(); } }));
  for (let v = 0; v < 3; v++) out.flower.push(mk(14, 14, g => { g.strokeStyle = '#5a9a3a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(7, 14); g.lineTo(7, 6); g.stroke();
    if (v === 2) { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.beginPath(); g.arc(7 + Math.cos(a) * 3.2, 5 + Math.sin(a) * 3.2, .9, 0, TAU); g.fill(); } }
    else { g.fillStyle = v ? '#ffd23a' : '#f6c02a'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.ellipse(7 + Math.cos(a) * 2.4, 5 + Math.sin(a) * 2.4, 1.6, 1, a, 0, TAU); g.fill(); } g.fillStyle = '#e09a1a'; g.beginPath(); g.arc(7, 5, 1.4, 0, TAU); g.fill(); } }));
  out.S = S; return out;
}
