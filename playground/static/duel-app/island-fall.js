// 쓰러지는 몸(12/29 BK '캐릭터 모션 사실감과 부자연스러움'): 정해진 동작 하나를 트는 대신, 쓰러지는 순간의 자세에서 이어서
// 뛰던 힘 · 맞은 자리와 방향 · 땅 기울기 · 벽대로 무너지게 셈한다. 그림만 바꾸고 판정·규칙·떨구는 물건과는 상관없음.
// 관절 점들을 실제 뼈 길이로 묶어 1/120초씩 움직임(화면 빠르기와 무관하게 같은 모양). THREE 없이 셈만 → node 로 시험(tests/test_isle_motion.py)
(function () {
  "use strict";
  // 점: 엉덩이 · 목 · 머리 · 왼 어깨/팔꿈치/손 · 오른 … · 왼 골반/무릎/발목/발끝 · 오른 … · 등
  const N = { hip: 0, neck: 1, head: 2, sL: 3, eL: 4, hL: 5, sR: 6, eR: 7, hR: 8, pL: 9, kL: 10, aL: 11, tL: 12, pR: 13, kR: 14, aR: 15, tR: 16, back: 17 }, COUNT = 18;
  const RAD = [0.11, 0.10, 0.12, 0.09, 0.055, 0.045, 0.09, 0.055, 0.045, 0.10, 0.065, 0.07, 0.035, 0.10, 0.065, 0.07, 0.035, 0.07];
  const INV = [0.35, 0.4, 0.8, 0.5, 1, 1.3, 0.5, 1, 1.3, 0.4, 0.8, 1, 1.2, 0.4, 0.8, 1, 1.2, 0.5];   // 가벼울수록 큰 값(1/무게)
  const H = 1 / 120, G = 11.5, MAXT = 3.2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  // P0: 점 18개의 지금 자리(Float64Array 54) · o: { vx,vy,vz 가던 빠르기, hit:{ part, x,y,z 밀리는 쪽, k 세기 }, ground(x,z,y), push(x,y,z,r) → [dx,dz]|null, seed }
  function make(P0, o) {
    const p = Float64Array.from(P0), q = new Float64Array(p.length), w = INV, C = [], hit = o.hit || null, rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(1 + (o.seed | 0) * 7919 % 2147480000);
    for (let i = 0; i < 4; i++) rnd();
    const d0 = (a, b) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
    // [a, b, 최소, 최대, 굳기]
    const rig = (a, b, s = 1) => { const d = d0(a, b); C.push([a, b, d, d, s]); }, rng = (a, b, lo, hi, s = 1) => C.push([a, b, lo, hi, s]);
    for (const [a, b] of [[N.sL, N.sR], [N.sL, N.neck], [N.sR, N.neck], [N.pL, N.pR], [N.pL, N.hip], [N.pR, N.hip], [N.neck, N.head], [N.back, N.sL], [N.back, N.sR], [N.back, N.neck], [N.sL, N.eL], [N.eL, N.hL], [N.sR, N.eR], [N.eR, N.hR], [N.pL, N.kL], [N.kL, N.aL], [N.pR, N.kR], [N.kR, N.aR], [N.aL, N.tL], [N.aR, N.tR]]) rig(a, b);
    const dn = d0(N.hip, N.neck); rng(N.hip, N.neck, dn * 0.90, dn * 1.01);
    for (const a of [N.sL, N.sR]) for (const b of [N.pL, N.pR]) { const d = d0(a, b); rng(a, b, d * 0.84, d * 1.05, 0.55); }
    { const d = d0(N.back, N.hip); rng(N.back, N.hip, d * 0.88, d * 1.12, 0.5); }
    for (const s of [N.sL, N.sR]) { const d = d0(N.head, s); rng(N.head, s, d * 0.84, d * 1.14, 0.35); }
    { const d = d0(N.head, N.back); rng(N.head, N.back, d * 0.80, d * 1.16, 0.35); }
    const L1 = d0(N.pL, N.kL), L2 = d0(N.kL, N.aL), F = d0(N.aL, N.tL), leg = L1 + L2, arm = d0(N.sL, N.eL) + d0(N.eL, N.hL), cosL = (a, b, t) => Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(t));
    for (const [k, a, t] of [[N.kL, N.aL, N.tL], [N.kR, N.aR, N.tR]]) rng(k, t, cosL(L2, F, 1.45), cosL(L2, F, 2.65), 0.6);   // 발목은 83~150°
    rng(N.kL, N.kR, 0.15, 0.75, 0.7); rng(N.aL, N.aR, 0.15, 1.05, 0.7); rng(N.kL, N.aR, 0.13, 9, 0.7); rng(N.kR, N.aL, 0.13, 9, 0.7);
    for (const k of [N.kL, N.kR]) rng(k, N.neck, 0.54, 9, 0.7);   // 가슴이 허벅지에 붙은 공 모양으로 멎지 않게
    for (const [e, h] of [[N.eL, N.hL], [N.eR, N.hR]]) { rng(h, N.hip, 0.24, 9, 0.6); rng(h, N.neck, 0.22, 9, 0.6); rng(h, N.head, 0.21, 9, 0.6); rng(e, N.hip, 0.24, 9, 0.6); rng(e, N.head, 0.24, 9, 0.6); }
    rng(N.hL, N.hR, 0.12, 9, 0.6);
    // 힘이 풀리는 동안: 다리·허리·팔이 버티는 길이가 서서히 줄어듦(실 끊긴 인형처럼 툭 접히지 않게)
    const hold = [[N.pL, N.aL, d0(N.pL, N.aL), leg], [N.pR, N.aR, d0(N.pR, N.aR), leg], [N.sL, N.hL, d0(N.sL, N.hL), arm], [N.sR, N.hR, d0(N.sR, N.hR), arm]].map(([a, b, d, L], i) => ({ c: [a, b, d * 0.97, L * 0.995, 1], d: d * 0.97, lo: L * (i < 2 ? 0.62 + rnd() * 0.16 : 0.40), t: i < 2 ? 0.20 + rnd() * 0.28 : 0.35 + rnd() * 0.3 }));
    for (const h of hold) C.push(h.c);
    const soft = C.filter(c => c[4] === 0.55);   // 어깨와 골반 사이 = 허리
    // 처음 빠르기: 가던 힘 + 맞은 힘(맞은 자리에 크게, 이어진 몸에 조금)
    const V = (i, x, y, z) => { q[i * 3] -= x * H; q[i * 3 + 1] -= y * H; q[i * 3 + 2] -= z * H; };
    q.set(p); const vx = o.vx || 0, vy = clamp(o.vy || 0, -9, 7), vz = o.vz || 0;
    for (let i = 0; i < COUNT; i++) V(i, vx, vy, vz);
    if (hit) {
      const k = (hit.k == null ? 1.7 : hit.k) * (hit.part === "blast" || Math.hypot(vx, vz) > 1.5 ? 1 : 1.3), X = hit.x * k, Y = hit.y * k, Z = hit.z * k, all = f => { for (let i = 0; i < COUNT; i++) V(i, X * f, Y * f, Z * f); };
      if (hit.part === "head") { all(0.32); V(N.head, X * 1.5, Y, Z * 1.5); V(N.neck, X * 0.9, 0, Z * 0.9); V(N.sL, X * 0.6, 0, Z * 0.6); V(N.sR, X * 0.6, 0, Z * 0.6); V(N.back, X * 0.6, 0, Z * 0.6); }
      else if (hit.part === "leg") { all(0.15); const L = hit.side < 0 ? 1 : 0, kn = L ? N.kR : N.kL, an = L ? N.aR : N.aL; V(kn, X * 2, Y, Z * 2); V(an, X * 1.7, Y, Z * 1.7); }
      else if (hit.part === "blast") { all(1); V(N.neck, X * 0.4, Y * 0.3, Z * 0.4); V(N.head, X * 0.4, Y * 0.3, Z * 0.4); }
      else { all(0.38); const a = hit.side < 0 ? N.sR : N.sL, b = hit.side < 0 ? N.sL : N.sR; V(a, X * 1.35, Y, Z * 1.35); V(b, X * 0.6, Y, Z * 0.6); V(N.neck, X, Y, Z); V(N.back, X, Y, Z); V(N.head, X * 0.35, 0, Z * 0.35); }   // 맞은 쪽 어깨가 먼저 밀려 몸이 돌아감
    }
    const f1 = [0, 0, 0], f2 = [0, 0, 0];
    // 앞쪽(왼 × 위): 골반과 가슴의 방향. 무릎은 앞으로만, 팔꿈치는 뒤로만 굽힘
    const fwd = (l, r, up, dn, out) => { const ax = p[l * 3] - p[r * 3], ay = p[l * 3 + 1] - p[r * 3 + 1], az = p[l * 3 + 2] - p[r * 3 + 2], bx = p[up * 3] - p[dn * 3], by = p[up * 3 + 1] - p[dn * 3 + 1], bz = p[up * 3 + 2] - p[dn * 3 + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const n = Math.hypot(x, y, z) || 1; out[0] = x / n; out[1] = y / n; out[2] = z / n; return out; };
    const bend = (a, m, b, f, min, s) => { let d = 0; for (let k = 0; k < 3; k++) d += (p[m * 3 + k] - (p[a * 3 + k] + p[b * 3 + k]) / 2) * f[k]; if (d >= min) return; const c = (min - d) * s; for (let k = 0; k < 3; k++) { p[m * 3 + k] += f[k] * c * 0.5; p[a * 3 + k] -= f[k] * c * 0.18; p[b * 3 + k] -= f[k] * c * 0.32; } };
    const behind = (a, b, f, min, s) => { let d = 0; for (let k = 0; k < 3; k++) d += (p[b * 3 + k] - p[a * 3 + k]) * f[k]; if (d >= min) return; const c = (min - d) * s; for (let k = 0; k < 3; k++) { p[b * 3 + k] += f[k] * c * 0.7; p[a * 3 + k] -= f[k] * c * 0.3; } };
    // 몸통 비틀림(골반 가로축 대 어깨 가로축)과 목이 사람이 돌릴 수 있는 만큼만 가게. 앞 자리(q)도 같이 옮겨 튕기지 않게 함
    let qk = 0.85, gn = 0.5; const TW = 0.72, u = [0, 0, 0], f3 = [0, 0, 0], unit = (a, b, o) => { for (let k = 0; k < 3; k++) o[k] = p[b * 3 + k] - p[a * 3 + k]; const n = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= n; o[1] /= n; o[2] /= n; };
    const mv3 = (i, x, y, z, c) => { const a = i * 3; p[a] += x; p[a + 1] += y; p[a + 2] += z; q[a] += x * c; q[a + 1] += y * c; q[a + 2] += z * c; };
    const spin = (i, o, t) => { const a = i * 3, b = o * 3, x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2], c = Math.cos(t), s = Math.sin(t), d = (x * u[0] + y * u[1] + z * u[2]) * (1 - c); mv3(i, x * c + (u[1] * z - u[2] * y) * s + u[0] * d - x, y * c + (u[2] * x - u[0] * z) * s + u[1] * d - y, z * c + (u[0] * y - u[1] * x) * s + u[2] * d - z, qk); };
    const joints = () => {
      unit(N.hip, N.neck, u); const ax = p[27] - p[39], ay = p[28] - p[40], az = p[29] - p[41], bx = p[9] - p[18], by = p[10] - p[19], bz = p[11] - p[20], du = ax * u[0] + ay * u[1] + az * u[2], dv = bx * u[0] + by * u[1] + bz * u[2];
      const X = ax - u[0] * du, Y = ay - u[1] * du, Z = az - u[2] * du, A = bx - u[0] * dv, B = by - u[1] * dv, D = bz - u[2] * dv, tw = Math.atan2((Y * D - Z * B) * u[0] + (Z * A - X * D) * u[1] + (X * B - Y * A) * u[2], X * A + Y * B + Z * D), ex = tw - clamp(tw, -TW, TW);
      if (ex) { const e = ex * 0.35; for (const i of [N.sL, N.sR, N.back]) spin(i, N.neck, -e * 0.6); for (const i of [N.pL, N.pR]) spin(i, N.hip, e * 0.4); }
      fwd(N.sL, N.sR, N.neck, N.hip, f3); const hx = p[6] - p[3], hy = p[7] - p[4], hz = p[8] - p[5], hn = Math.hypot(hx, hy, hz) || 1, c = (hx * u[0] + hy * u[1] + hz * u[2]) / hn, x = hx / hn - u[0] * c, y = hy / hn - u[1] * c, z = hz / hn - u[2] * c, m = Math.hypot(x, y, z), an = Math.atan2(m, c);
      if (m > 1e-4) { const lim = 0.80 + 0.22 * (x * f3[0] + y * f3[1] + z * f3[2]) / m; if (an > lim) { const cs = Math.cos(lim), sn = Math.sin(lim) / m, X1 = (u[0] * cs + x * sn) * hn - hx, Y1 = (u[1] * cs + y * sn) * hn - hy, Z1 = (u[2] * cs + z * sn) * hn - hz; mv3(N.head, X1 * gn, Y1 * gn, Z1 * gn, qk); mv3(N.neck, -X1 * 0.2, -Y1 * 0.2, -Z1 * 0.2, qk); } }
    };
    const R = { p, t: 0, done: false, N, acc: 0 }; let hung = 0, still = 0, calm = 0, s = 0, air = 0;   // s: 땅에 닿아 있던 시간(높은 데서 떨어지는 동안은 안 감 → 공중에 멎지 않음)
    function tick() {
      R.t += H; const t = R.t; let touch = false; air += H; if (air > 0.15) s = Math.min(s, 0.3); else s += H;
      const damp = s > 1.2 ? 0.985 - 0.20 * Math.min(1, (s - 1.2) / 1.0) : 0.9985 - 0.009 * sm((s - 0.55) / 0.6);
      for (const h of hold) h.c[2] = h.d + (Math.min(h.lo, h.d) - h.d) * sm(t / h.t);
      const ws = 0.75 - 0.35 * sm(t / 0.45); for (const c of soft) c[4] = ws;
      // 계단 모서리나 난간에 손·팔꿈치·머리가 걸려 매달린 채면 그 받침을 놓고 미끄러져 내려오게
      if (s > 0.55 || hung) { const gap = p[1] - (o.ground ? o.ground(p[0], p[2], p[1]) : 0), up = p[4] - p[1]; hung = t < 7 && (gap > 0.45 || Math.abs(up) > 0.36) ? hung + H : 0; if (hung > 0.1) { s = Math.min(s, 1.0); calm = still = 0; } }
      const slip = hung > 0.1;
      let mv = 0; qk = 0.85 + 0.15 * sm((s - 0.8) / 0.4); gn = 0.5 - 0.35 * sm((s - 0.8) / 0.4);
      for (let i = 0; i < p.length; i++) { const v = clamp((p[i] - q[i]) * damp, -0.12, 0.12); q[i] = p[i]; p[i] += v; if (i % 3 === 1) p[i] -= G * H * H; }
      if (s > 0.5) for (const a of [N.aL, N.aR]) if (p[a * 3 + 1] > p[1] + 0.32) p[a * 3 + 1] -= G * H * H * 1.5;   // 다리가 하늘로 선 채 머물지 않게
      for (let it = 0; it < 6; it++) {
        for (const c of C) {
          const a = c[0] * 3, b = c[1] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.hypot(x, y, z) || 1e-6, L = d < c[2] ? c[2] : d > c[3] ? c[3] : d; if (L === d) continue;
          const e = (d - L) / d * c[4], wa = w[c[0]], wb = w[c[1]], s = e / (wa + wb);
          p[a] += x * s * wa; p[a + 1] += y * s * wa; p[a + 2] += z * s * wa; p[b] -= x * s * wb; p[b + 1] -= y * s * wb; p[b + 2] -= z * s * wb;
        }
        fwd(N.pL, N.pR, N.neck, N.hip, f1); fwd(N.sL, N.sR, N.neck, N.hip, f2);
        bend(N.pL, N.kL, N.aL, f1, 0.012, 0.8); bend(N.pR, N.kR, N.aR, f1, 0.012, 0.8);
        behind(N.pL, N.kL, f1, -0.16, 0.5); behind(N.pR, N.kR, f1, -0.16, 0.5);   // 허벅지는 뒤로 조금만
        for (let k = 0; k < 3; k++) f2[k] = -f2[k]; bend(N.sL, N.eL, N.hL, f2, -0.03, 0.4); bend(N.sR, N.eR, N.hR, f2, -0.03, 0.4);
        joints();
        if (it === 2 || it === 5) for (let i = 0; i < COUNT; i++) {   // 땅과 벽
          if (slip && p[i * 3 + 1] > p[1] + 0.2 && (i !== N.neck || hung > 0.7)) continue;
          const a = i * 3, r = RAD[i], g = o.ground ? o.ground(p[a], p[a + 2], p[a + 1]) : 0;
          if (p[a + 1] < g + r) { p[a + 1] = g + r - p[a + 1] > 0.05 && t > 0.1 ? p[a + 1] + 0.03 : g + r; touch = true; const mu = slip ? 0.02 : i === N.hL || i === N.hR || i === N.head ? 0.16 : t < 0.12 ? 0.10 : 0.13 + 0.30 * sm((s - 0.3) / 0.6); q[a] += (p[a] - q[a]) * mu; q[a + 2] += (p[a + 2] - q[a + 2]) * mu; if (q[a + 1] < p[a + 1] - 0.002) q[a + 1] = p[a + 1] - 0.002 * 0; }
          if (o.push && it === 5) { const m = o.push(p[a], p[a + 1], p[a + 2], r); if (m) { p[a] += m[0]; p[a + 2] += m[1]; q[a] = p[a]; q[a + 2] = p[a + 2]; } }
        }
      }
      for (let i = 0; i < p.length; i++) mv = Math.max(mv, Math.abs(p[i] - q[i]));
      // 거의 멎었으면 남은 떨림을 서서히 0으로(관절 한계끼리 밀어 머리와 어깨가 바르르 떨지 않게)
      calm = mv < (s > 1.8 ? 0.006 : 0.0032) && s > (p[1] - (o.ground ? o.ground(p[0], p[2], p[1]) : 0) < 0.18 ? 0.7 : 1.8) ? calm + H : Math.max(0, calm - H * 2);
      if (calm > 0) { const f = 1 - sm(calm / 0.45); for (let i = 0; i < p.length; i++) p[i] = q[i] + (p[i] - q[i]) * f; if (calm > 0.45) R.done = true; }
      if (touch) air = 0; still = mv < 0.0007 ? still + H : 0;
      if ((s > 0.6 && still > 0.12) || s > MAXT || t > 9) R.done = true;
    }
    R.step = dt => { if (R.done) return false; R.acc = Math.min(0.1, R.acc + dt); let n = 0; while (R.acc >= H && !R.done) { R.acc -= H; tick(); n++; } return n > 0; };
    return R;
  }
  const api = { make, N, COUNT, RAD };
  if (typeof window !== "undefined") window.ISLE_FALL = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
