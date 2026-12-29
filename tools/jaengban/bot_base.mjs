// 사람 흉내: 자판(누름/뗌), 반응 늦음, 손떨림. lv = {dl 반응, tgt 놓는 기울기, sd 흔들림, drift 드리프트 쓰는 비율, tap 톡, dash 출발, line 안쪽 파고들기, see 앞을 보는 거리}
export const LV = {
  처음: { dl: .32, tgt: .55, sd: .3, drift: .35, tap: 0, dash: 0, line: .1, noise: .16, miss: .1 },
  초보: { dl: .26, tgt: .66, sd: .22, drift: .75, tap: 0, dash: 0, line: .25, noise: .10, miss: .05 },
  중수: { dl: .2, tgt: .8, sd: .11, drift: .95, tap: .35, dash: .4, line: .45, noise: .05, miss: .02 },
  고수: { dl: .15, tgt: .93, sd: .045, drift: 1, tap: .85, dash: .9, line: .62, noise: .02, miss: 0 },
};
export function human(S, T, L, rnd, HW) {
  const H = [], ks = { v: 0 }; let want = false, goal = 1, l = 0, r = 0, dirKey = 0, relT = 9, tapT = -1, skip = null, now = 0, hold = 0, wob = 0, wobT = 0, n = Math.round(L.dl * 60), pending = [], down = false;
  const gs = () => { let a = 0; for (let i = 0; i < 6; i++) a += rnd(); return (a - 3) / .707; };
  return R => {
    const k = R.karts[0], dt = 1 / 60; now += dt; H.push({ s: k.s, d: k.d, x: k.x, z: k.z, mh: k.mh, w: k.w, v: k.v, th: Math.abs(k.th), pk: k.peak, dr: k.drift }); if (H.length > n + 1) H.shift(); const o = H[0];
    if ((wobT -= dt) < 0) { wobT = .5 + rnd() * .8; wob = gs() * L.noise; }
    // 본 것은 늦지만 어디쯤 와 있을지는 짐작한다
    const lag = L.dl * (1 - .12), s = o.s + o.v * lag, mh = o.mh + o.w * lag * .8, x = o.x + Math.sin(o.mh) * o.v * lag, z = o.z + Math.cos(o.mh) * o.v * lag;
    const look = 8 + o.v * .38, kk = T.k[T.at(s + look)], k2 = T.k[T.at(s + look * 1.9)];
    let off = kk ? Math.sign(kk) * HW * L.line : k2 ? -Math.sign(k2) * HW * L.line * .5 : 0; const p = T.pt(s + look, off); let e = S.wrap(Math.atan2(p.x - x, p.z - z) - mh) + wob;
    const near = T.angle(s + 1.5, 19), rest = T.angle(s, 9); let press = false;
    if (R.go) {
      if (!want) { if (Math.abs(near) > .5 && Math.abs(T.angle(s + 1, 7)) > .08) { if (skip === null) skip = rnd() > L.drift; if (!skip && relT > .25) { want = true; hold = 0; goal = L.tgt + gs() * L.sd; dirKey = Math.sign(near); } } else if (Math.abs(near) < .2) skip = null; }
      else { hold += dt; const rate = o.dr ? Math.max(0, o.w * o.dr) * .28 * .75 : 0; const q = o.pk + (H.length > 6 ? (o.pk - H[0].pk) : 0) + (o.pk > .62 ? .3 : .75) * lag * (L.sd < .1 ? 1 : .6); if ((hold > .22 && q >= goal) || (Math.abs(rest) < .12 && hold > .3) || (rest * dirKey < -.1)) { want = false; relT = 0; tapT = rnd() < L.tap && (!L.smart || Math.abs(T.angle(s + 3, 24)) < L.smart) ? .1 + rnd() * .08 + L.sd * .5 : -1; } }
    }
    relT += dt; let th = want ? .1 : .055 + L.noise * .4; if (want && hold < .12) { l = dirKey > 0; r = dirKey < 0; } else { l = e > th; r = e < -th; }
    let dr = want; if (tapT > 0 && !want) { if (relT < tapT + .07) { l = r = 0; } if (relT > tapT && relT < tapT + .07) dr = true; }
    if (!R.go && L.dash) { /* 출발 */ } if (R.go && R.t < .12 + (1 - L.dash) * .5 && R.t > (1 - L.dash) * .3) dr = dr || true;
    const st = S.keySteer(ks, l, r, dt); return { steer: S.clamp(st, -1, 1), dir: l && !r ? 1 : r && !l ? -1 : 0, drift: dr, brake: false };
  };
}
export const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
export function race(S, T, L, seed, o = {}) {
  const rnd = seeded(seed), R = S.newRace(T, rnd), HW = T.HW || S.CFG.HW, b = human(S, T, L, seeded(seed * 7 + 3), HW), c = { wall: 0, boost: 0, sup: 0, best: 0, tap: 0, dash: 0, draft: 0, slip: 0 }; R.tower = true; R.ease = o.ease || 0;
  let t = 0; const lvl = []; for (let i = 0; i < 60 * 160; i++) { if (i === 60) R.go = true; const inp = b(R); S.step(R, inp, 1 / 60); for (const e of R.ev) if (e.k === R.karts[0]) { if (e.e === 'wall') c.wall++; if (e.e === 'boost') { c.boost++; if (e.sup) c.sup++; if (e.best) c.best++; if (e.by) c[e.by]++; } if (e.e === 'draft') c.draft++; if (e.e === 'slip') c.slip++; } R.ev.length = 0; if (R.karts[0].fin) break; }
  const k = R.karts[0]; return { t: k.fin || 999, spill: k.spilled, rank: R.karts.filter(q => q.fin && q.fin < k.fin).length + 1, ai: S.results(R).filter(r => !r.me).map(r => r.time).sort((a, b) => a - b), ...c };
}
export function table(S, T, n = 24, o) {
  for (const name in LV) { const r = []; for (let i = 0; i < n; i++) r.push(race(S, T, LV[name], 100 + i * 37, o)); const m = f => { const a = r.map(f).sort((x, y) => x - y); return a[a.length >> 1]; }, av = f => (r.reduce((a, x) => a + f(x), 0) / n); const ts = r.map(x => x.t).sort((a, b) => a - b);
    console.log(name.padEnd(3), '기록', ts[2].toFixed(1), m(x => x.t).toFixed(1), ts[n - 3].toFixed(1), '| 등', av(x => x.rank).toFixed(1), '1등', r.filter(x => x.rank === 1).length + '/' + n, '| 쏟음', av(x => x.spill).toFixed(1), '벽', av(x => x.wall).toFixed(1), '부스터', av(x => x.boost).toFixed(1), '아슬', av(x => x.sup).toFixed(1), '딱', av(x => x.best).toFixed(1), '톡', av(x => x.tap).toFixed(1), '출발', av(x => x.dash).toFixed(1), '바람', av(x => x.draft).toFixed(1), '| AI', [0, 1, 2].map(i => m(x => x.ai[i]).toFixed(1)).join(' ')); }
}
