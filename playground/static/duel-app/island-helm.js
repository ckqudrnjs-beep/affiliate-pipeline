/* 에잇섬 헬멧 모양(12/27 BK '이전 스킨 헬멧 등 과거 버전 스킨들도 최근 스킨 수준으로'): 꾸미기 헬멧을 썼을 때만 병사 머리 위에 얹는 매끈한 헬멧 한 벌.
   전에는 각진 기본 헬멧에 색만 칠해 무늬가 띠 하나로 뭉개졌음. 여기서는 모양(테·띠·고글·밧줄·잎·등지느러미)만 만들고 재질은 island.js helmMat 이 입힘. 한 벌 = 그리기 1번.
   좌표 = 머리 뼈 칸(약 1cm). RT = 기본 헬멧 바깥 반지름을 잰 표(기본 헬멧을 0.1~0.3cm 덮음), 크기가 같아 맞는 자리·보이는 크기는 그대로. */
(function () {
  "use strict";
  const NA = 32, NP = 10, RT = [114,115,117,121,128,134,138,139,139,139,138,134,128,121,117,115,114,116,119,123,128,133,136,139,140,139,136,133,128,123,119,116,115,115,117,121,126,132,135,137,137,137,135,132,126,121,117,115,115,116,119,123,126,130,132,133,134,133,132,130,126,123,119,116,116,116,118,121,126,131,134,135,136,135,134,131,126,121,118,116,116,118,121,124,126,128,129,130,130,130,129,128,126,124,121,118,118,118,119,122,127,131,134,135,135,135,134,131,127,122,119,118,118,120,122,125,127,129,129,129,129,129,129,129,127,125,122,120,120,120,121,123,126,130,132,133,133,133,132,130,126,123,121,120,120,122,124,126,128,129,129,130,130,130,129,129,128,126,124,122,121,121,122,123,125,127,129,130,130,130,129,127,125,123,122,121,121,122,124,126,127,128,129,129,129,129,129,128,127,126,124,122,122,121,122,122,123,125,125,126,126,126,125,125,123,122,122,121,122,122,123,124,126,126,127,127,127,127,127,126,126,124,123,122,121,121,121,121,122,122,122,122,122,122,122,122,122,121,121,121,121,121,122,123,123,124,124,124,125,124,124,124,123,123,122,121,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,121,121,121,122,122,122,122,122,121,121,121,120,120,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119];
  const TAU = Math.PI * 2, k0 = 1 / Math.hypot(1, 0.41), E3 = [0, 0.41 * k0, k0], N = [0, k0, -0.41 * k0], O = [-0.5, 10.2, 0.7], F0 = 2, F1 = 88;   // 테 평면이 앞이 들리게 기울어짐
  const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const rt = (i, j) => { const J = Math.max(0, Math.min(NP - 1, j)); return RT[J * NA + ((i % NA) + NA) % NA] / 10; };
  function rad(a, f) { const x = a / TAU * NA, y = Math.max(0, Math.min(1, (f - F0) / F1)) * (NP - 1), i = Math.floor(x), j = Math.min(NP - 2, Math.floor(y)), u = x - i, v = y - j, q = n => cr(rt(i - 1, n), rt(i, n), rt(i + 1, n), rt(i + 2, n), u); return cr(q(j - 1), q(j), q(j + 1), q(j + 2), v); }
  // a 둘레 각(π/2 = 앞), f 높이 각(도), o 겉으로 띄움
  function P(a, f, o) { const r = rad(a, f) + 0.05 + (o || 0), q = f * Math.PI / 180, c = Math.cos(q) * r, s = Math.sin(q) * r, x = Math.cos(a) * c, z = Math.sin(a) * c; return [O[0] + x, O[1] + z * E3[1] + s * N[1], O[2] + z * E3[2] + s * N[2]]; }
  const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  // 물건마다 다른 차림. tex 무늬 그림(tex/pat) · tile 무늬 한 장 너비(cm) · polar 둘레로 감김 · col 바탕색 · rough/metal · lip 테 색 [색, 금속, 거칠기]
  const SPEC = {
    sandhelm: { col: "#a58d60", cloth: 1, lip: ["#6d5836", 0, 0.8], band: ["#4a3a26", 8, 15], gog: ["#4a3a26", "#241d14", "#c07a26"] },
    deserthelm: { tex: "sand", tile: 25, cloth: 1, lip: ["#6d5836", 0, 0.8], band: ["#6a5434", 7, 14], leaf: [["#a08a52", "#c3ab6c", "#7d6a3c"], 40, 5.6, 0.3] },
    frondhelm: { tex: "palm", tile: 24, cloth: 1, lip: ["#2f3a24", 0, 0.8], band: ["#2c3320", 7, 14], leaf: [["#3f6a30", "#5d8a3e", "#2c4f2c"], 24, 6.6, 0.95] },
    navyhelm: { col: "#2c3c60", cloth: 1, lip: ["#c9a55a", 0.9, 0.32], rope: ["#d9cfb4", "#a8997a", 11] },
    nightseahelm: { tex: "net", tile: 23, cloth: 1, lip: ["#12253c", 0, 0.6], band: ["#16283f", 7, 14], gog: ["#16283f", "#0f1a28", "#2f86a8"] },
    mudflathelm: { tex: "mud", tile: 30, cloth: 1, lip: ["#3c342c", 0, 0.85], band: ["#4a4036", 7, 15], leaf: [["#75695a", "#94866e", "#544a3e"], 22, 6.2, 0.26] },
    whitehelm: { col: "#dfe3e4", rough: 0.36, lip: ["#24344e", 0.1, 0.5], band: ["#24344e", 7, 13], stripe: ["#24344e", 1.25] },
    snowhelm: { tex: "snow", tile: 27, cloth: 1, lip: ["#8d9aa7", 0, 0.7], gog: ["#e6ebee", "#59646f", "#d98a2c"] },
    tigerhelm: { tex: "tiger", tile: 24, rough: 0.92, lip: ["#1c1410", 0.1, 0.5], band: ["#2a1b12", 7, 13], stud: ["#d8b070", 10] },
    goldrimhelm: { tex: "gold", tile: 30, plain: ["#0f1113", 0.35, 0.3], lip: ["#e3b04a", 1, 0.24], vine: [7, 25], crest: "#f0c462" },
    dragonhelm: { tex: "scale", tile: 34, polar: 3, rough: 0.34, sheen: 0.45, lip: ["#d9a53f", 1, 0.26], spine: ["#d9a53f", "#2c6f58"] },
    // 한 벌 무늬(총 · 군복과 같은 이름): fx = 둥근 겉면을 island.js hmFx 가 그림
    danhelm: { tex: "danset", fx: "dan", rough: 0.4, lip: ["#c9952f", 1, 0.3] },
    flamehelm: { fx: "flame", rough: 0.34, lip: ["#1b2c52", 0.6, 0.35] },
    holohelm: { fx: "holo", rough: 0.32, lip: ["#aab0d6", 0.9, 0.3] },
    jagaehelm: { tex: "engrave", fx: "jagae", rough: 0.24, lip: ["#b8ad86", 0.9, 0.3] },
    emberhelm: { tex: "ember", fx: "ember", rough: 0.9, lip: ["#1a1411", 0, 0.85] },
  };
  function build(id, lite) {
    const S = SPEC[id]; if (!S) return null;
    const pos = [], nor = [], uv = [], col = [], hm = [], idx = [];
    // 격자 한 장(nu×nv 점): f(i, j) → [위치, uv, 색, [무늬, 금속, 거칠기]]. close = 둘레가 이어짐(이음매 법선 맞춤)
    function grid(nu, nv, f, close) {
      let flip = false;
      const b = pos.length / 3, p = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = f(i, j); p.push(q[0]); pos.push(...q[0]); uv.push(...q[1]); col.push(...q[2]); hm.push(...q[3]); }
      { const i = nu >> 1, q = (x, y) => p[y * nu + x]; let sum = 0; for (let j = 0; j < nv - 1; j++) for (const k of [0, i >> 1, i, Math.min(nu - 2, i + (i >> 1))]) { const A = q(k, j), B = q(k + 1, j), C = q(k, j + 1), x = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], y = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; sum += (x[1] * y[2] - x[2] * y[1]) * (A[0] - O[0]) + (x[2] * y[0] - x[0] * y[2]) * (A[1] - O[1]) + (x[0] * y[1] - x[1] * y[0]) * (A[2] - O[2]); } flip = sum < 0; }   // 바깥을 보게 감음
      const w = nu - 1, at = (i, j) => p[Math.max(0, Math.min(nv - 1, j)) * nu + (close ? ((i % w) + w) % w : Math.max(0, Math.min(w, i)))];
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = at(i + 1, j), B = at(i - 1, j), C = at(i, j + 1), D = at(i, j - 1), x = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], y = [C[0] - D[0], C[1] - D[1], C[2] - D[2]]; let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n); if (l < 1e-6) { n = N.slice(); l = 1; } const s = flip ? -1 : 1; nor.push(s * n[0] / l, s * n[1] / l, s * n[2] / l); }
      for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = b + j * nu + i, c = a + nu; if (flip) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c); }
    }
    const nu = (lite ? 32 : 56) + 1, nv = lite ? 9 : 16, ang = i => i / (nu - 1) * TAU, C0 = S.plain ? hex(S.plain[0]) : S.tex || S.fx ? [1, 1, 1] : hex(S.col), M0 = S.plain ? [0, S.plain[1], S.plain[2]] : [S.tex || S.fx ? 1 : 0, S.sheen || 0, S.rough || 0.88], rs = 13.4 * Math.PI / 180;
    // 1) 둥근 겉면
    grid(nu, nv, (i, j) => { const a = ang(i), t = j / (nv - 1), f = F0 + F1 * t, s = (90 - f) * rs, sh = 0.86 + 0.14 * Math.min(1, t * 4); return [P(a, f), S.polar ? [i / (nu - 1) * S.polar, s / (S.tile || 25) * S.polar * 0.42] : [0.5 + Math.cos(a) * s / (S.tile || 25), 0.5 + Math.sin(a) * s / (S.tile || 25)], C0.map(v => v * sh), M0]; }, true);
    // 2) 말린 테(두께가 보이는 테두리)
    const L = S.lip, LC = hex(L[0]), LP = [[0, 0.3], [0.5, 0.1], [0.72, -0.35], [0.45, -0.85], [-0.3, -0.95], [-1.1, -0.55], [-1.3, 0.9]];
    grid(nu, LP.length, (i, j) => { const a = ang(i), p = P(a, F0), d = LP[LP.length - 1 - j], x = Math.cos(a) * d[0], z = Math.sin(a) * d[0]; return [[p[0] + x, p[1] + z * E3[1] + d[1] * N[1], p[2] + z * E3[2] + d[1] * N[2]], [0, 0], LC, [0, L[1], L[2]]]; }, true);
    // 둘레 띠: f0~f1 도, o 두께
    const ring = (f0, f1, o, c, m, fu) => grid(nu, 4, (i, j) => { const a = ang(i), f = [f0, f0 + 0.5, f1 - 0.5, f1][j]; return [P(a, f, j === 0 || j === 3 ? 0.02 : o), fu ? fu(a, (f - f0) / (f1 - f0)) : [0, 0], c, m]; }, true);
    // 작은 상자·못(둥근 단추)
    const stud = (a, f, r, h, c, m) => grid(7, 3, (i, j) => { const q = -i / 6 * TAU, R = [r, r * 0.8, 0][j], O2 = [0.02, h, h * 1.15][j]; return [P(a + Math.cos(q) * R / (13.4 * Math.cos(f * 0.01745)), f + Math.sin(q) * R / rs, O2), [0, 0], c, m]; }, true);
    if (S.band) { const c = hex(S.band[0]); ring(S.band[1], S.band[2], 0.32, c, [0, 0, 0.86]); for (const a of [0.12, Math.PI - 0.12]) grid(4, 4, (i, j) => { const u = [-1, -0.86, 0.86, 1][i], v = [-1, -0.8, 0.8, 1][j], e = Math.abs(u) === 1 || Math.abs(v) === 1; return [P(a - u * 0.1, (S.band[1] + S.band[2]) / 2 + v * 4.4, e ? 0.2 : 0.62), [0, 0], hex("#8a8172"), [0, 0.9, 0.42]]; }); }
    if (S.stud) for (let i = 0; i < S.stud[1]; i++) stud((i + 0.5) / S.stud[1] * TAU, 10, 0.62, 0.62, hex(S.stud[0]), [0, 1, 0.3]);
    if (S.vine) { const [f0, f1] = S.vine; ring(f0, f1, 0.14, [1.25, 1.2, 1.1], [1, 0.85, 0.34], (a, v) => [a / TAU * 3, 0.625 + (0.5 - v) * -0.24]); for (const f of [f0 - 0.6, f1 - 0.8]) ring(f, f + 1.8, 0.34, LC, [0, 1, 0.25]); }
    if (S.rope) { const [c1, c2, f] = S.rope, A = hex(c1), B = hex(c2), n = lite ? 65 : 129; for (const g of [f - 2.2, f + 3.4]) grid(n, 7, (i, j) => { const a = i / (n - 1) * TAU, q = j / 6 * Math.PI, tw = 0.5 + 0.5 * Math.sin(a * 44 + q * 1.6), r = 0.5 + 0.14 * tw; return [P(a, g - Math.cos(q) * r / rs, Math.sin(q) * r * 1.5), [0, 0], A.map((v, k) => (v * tw + B[k] * (1 - tw)) * (0.6 + 0.4 * tw)), [0, 0, 0.9]]; }, true); }
    if (S.stripe) { const c = hex(S.stripe[0]), w = S.stripe[1], n = lite ? 17 : 33; grid(n, 2, (i, j) => { const t = i / (n - 1) * 2 - 1, s = (j ? 1 : -1) * w, f = 90 - Math.abs(t) * 74, z = Math.sign(t || 1) * Math.max(0.001, (90 - f) * rs), d = Math.hypot(s, z); return [P(Math.atan2(z, s), 90 - d / rs, 0.09), [0, 0], c, [0, 0.05, 0.4]]; }, false); }
    if (S.gog) {   // 이마 위로 올려 쓴 방풍 고글
      const [st, fr, ln] = S.gog.map(hex), f0 = 27, sup = (q, w, h) => { const c = Math.cos(q), s = Math.sin(q); return [Math.sign(c) * Math.pow(Math.abs(c), 0.62) * w, Math.sign(s) * Math.pow(Math.abs(s), 0.62) * h]; };
      grid(nu, 4, (i, j) => { const a = ang(i), back = 0.5 - 0.5 * Math.sin(a), c = f0 - 9 * back, f = c + [-4.6, -4.2, 4.2, 4.6][j]; return [P(a, f, j === 0 || j === 3 ? 0.05 : 0.36), [0, 0], st.map(v => v * (j % 3 ? 1 : 0.7)), [0, 0, 0.88]]; }, true);
      const n = (lite ? 14 : 24) + 1; for (const s of [-1, 1]) { const a0 = Math.PI / 2 + s * 0.3, pt = (q, k, o, kx) => { const [x, y] = sup(q, 3.35 * k, 2.55 * k); return P(a0 - (x + s * 0) / (13.6 * Math.cos(f0 * 0.01745)), f0 + y / rs * (1 - 0.1 * (x * s > 0 ? x * s / 3.4 : 0)), o); };
        const RG = [[1.06, 0.1], [1.06, 1.35], [0.98, 1.75], [0.86, 1.75], [0.82, 1.45]]; grid(n, RG.length, (i, j) => [pt(-i / (n - 1) * TAU, RG[j][0], RG[j][1]), [0, 0], fr.map(v => v * (j === 1 ? 0.75 : 1)), [0, 0.1, 0.55]], true);
        grid(n, 3, (i, j) => [pt(-i / (n - 1) * TAU, [0.83, 0.5, 0.001][j], [1.46, 1.72, 1.8][j]), [0, 0], ln.map((v, k) => v * [0.45, 0.8, 1][j]), [0, 0.75, 0.1]], true); }
      grid(5, 3, (i, j) => [P(Math.PI / 2 - (i / 4 - 0.5) * 0.16, f0 + (j - 1) * 3.4, 1.15 + (j === 1 ? 0.4 : 0)), [0, 0], fr, [0, 0.1, 0.55]]);
    }
    if (S.leaf) {   // 띠에 꽂은 풀잎: 가운데가 접힌 잎
      const [cs, n0, len, wd] = S.leaf, n = lite ? Math.ceil(n0 * 0.6) : n0; let sd = id.length * 7919 + 13; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) R();
      for (let q = 0; q < n; q++) { let a0 = (q + 0.5 + (R() - 0.5) * 0.9) / n * TAU; const c = hex(cs[q % cs.length]), l = len * (0.55 + 0.6 * R()), sw = (R() - 0.5) * 2.2, up = 0.3 + 1.7 * R() * R(), k = 0.75 + 0.5 * R(), face = Math.max(0, Math.sin(a0)) > 0.94 ? 0.6 : 1;   // 얼굴 앞은 짧게
        grid(3, 6, (i, j) => { const t = j / 5, w = wd * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)) * (i - 1), f = 10 + l * face * t / rs, a = a0 + (sw * t * l * 0.35 + w) / (13.4 * Math.max(0.35, Math.cos(f * 0.01745))); return [P(a, f, 0.25 + up * t * t + (i === 1 ? -0.14 : 0.06)), [0, 0], c.map(v => v * k * (0.7 + 0.45 * t) * (i === 1 ? 0.8 : 1)), [0, 0, 0.8]]; }); }
    }
    if (S.crest) {   // 이마 꽃 장식: 여덟 잎 연꽃을 두드려 만든 금속판
      const c = hex(S.crest), n = 49, f0 = 30; grid(n, 5, (i, j) => { const q = -i / (n - 1) * TAU, pet = 0.8 + 0.2 * Math.pow(Math.abs(Math.cos(q * 4)), 0.6), r = [2.75 * pet, 2.6 * pet, 1.5 * (0.9 + 0.1 * pet), 0.95, 0.001][j], o = [0.1, 0.5, 0.75 + 0.25 * pet, 0.6, 1.15][j]; return [P(Math.PI / 2 + Math.cos(q) * r / (13.6 * Math.cos(f0 * 0.01745)), f0 + Math.sin(q) * r / rs, o), [0, 0], c.map(v => v * [0.6, 1, 1, 0.55, 1.1][j]), [0, 1, 0.24]]; }, true);
    }
    if (S.spine) {   // 낮은 등지느러미(정수리 앞뒤로 아홉 개, 가장 높은 것 1.3cm)
      const g = hex(S.spine[0]), t2 = hex(S.spine[1]), n = 11; for (let q = 0; q < n; q++) { const s0 = (q / (n - 1) * 2 - 1) * -64, h = 1.3 * (1 - 0.45 * Math.abs(s0) / 64), at = (s, x, o) => { const z = s * rs, d = Math.hypot(x, z); return P(Math.atan2(z, x), 90 - d / rs, o); };
        grid(5, 4, (i, j) => { const u = -i / 4 * TAU, k = [1, 0.8, 0.42, 0.02][j], b = j / 3; return [at(s0 + Math.sin(u) * 6.4 * k - b * 6, Math.cos(u) * 0.6 * k, 0.02 + h * b), [0, 0], g.map((v, m) => v * b + t2[m] * (1 - b)), [0, 0.4 + 0.6 * b, 0.32]]; }, true); }
    }
    return { pos, nor, uv, col, hm, idx };
  }
  window.ISLE_HELM = { SPEC, build, tris: (id, lite) => { const g = build(id, lite); return g ? g.idx.length / 3 : 0; } };
})();
