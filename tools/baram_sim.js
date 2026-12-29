#!/usr/bin/env node
/* 바람한수 자동 대국과 규칙 확인. 규칙·말·봇을 고치면 돌린다(설명 docs/BARAMHANSU.md).
   엔진은 따로 베끼지 않고 게임 파일의 ENGINE BEGIN~END 사이를 그대로 읽는다.
   node tools/baram_sim.js check                       규칙 확인
   node tools/baram_sim.js <판 수> <파랑> <주황> [섬] [RULE JSON]
   편: i1~i6(섬 상대) · q0~q3(빠른 대전) · rand(아무 수) · nov(초보) · nov2(초보 사람 흉내) · {"d":2,"wob":10}
   섬: moss thorn trap ring stone wind */
const path = require('path'), fs = require('fs');
const APP = process.env.ENGINE || path.join(__dirname, '../playground/static/baram-app/index.html');
function load(file) {
  const src = fs.readFileSync(file, 'utf8'), a = src.indexOf('/* ==== ENGINE BEGIN'), b = src.indexOf('/* ==== ENGINE END ==== */');
  if (a < 0 || b < 0) throw new Error('엔진 표시를 못 찾음: ' + file);
  const code = src.slice(a, b) + `
;return { RULE, MAPS, FORM, KIND, LV, BOTS, VAL, applyBoard, newGame, clone, keyOf, legal, allLegal, act, evalS, rate, botPick, shot, shots, victims, leaderRisk, leaderDuty, count, leader, ringOf, solid, at, foe, sinkPly, exitDist, movesLeft, forceWin, holdOut, TL,
  setMod: m => { MOD = m; applyBoard(); }, get N() { return N; }, get MASK() { return MASK; } };`;
  return new Function(code)();
}
const E = load(APP);
if (require.main !== module) { module.exports = { E, load }; return; }
/* 규칙 확인: node tools/baram_sim.js check */
function check() {
  const ok = (c, t) => { if (!c) { console.error('실패: ' + t); process.exitCode = 1; } else console.log('맞음: ' + t); };
  const s0 = E.newGame(); ok(E.count(s0, 'b') === 7 && E.count(s0, 'r') === 7, '한 편 일곱 말로 시작');
  ok(s0.turn === 'b' && s0.ply === 0, '파랑이 먼저');
  const reach = {}; for (const m of E.allLegal(s0, 'b')) { const p = s0.by[m.id]; const d = Math.abs(m.x - p.x) + Math.abs(m.y - p.y); ok(m.x === p.x || m.y === p.y || false, '가로·세로로만: ' + m.id) ; reach[p.k] = Math.max(reach[p.k] || 0, d); }
  ok(Object.keys(reach).every(k => k === 'D' ? reach[k] <= 3 : reach[k] === 1), '검객만 세 칸, 나머지는 한 칸');
  ok(JSON.stringify(E.RULE.sink) === '[10,19,27]' && E.RULE.end === 36, '무너짐 10·19·27수, 36수 끝');
  for (let g = 0; g < 60; g++) { const s = E.newGame(); let bad = ''; while (!s.over) { const ms = E.allLegal(s, s.turn), n = s.ply; if (!ms.length) { bad = '둘 수 없음'; break; } E.act(s, ms[Math.random() * ms.length | 0]); if (s.ply !== n + 1) { bad = '한 번에 한 수가 아님'; break; } if (s.ply > E.RULE.end + E.RULE.extra) { bad = '정한 수 넘김'; break; } } if (bad) { ok(false, bad); return; } }
  ok(true, '아무렇게나 60판: 늘 끝나고 한 번에 한 수');
}
const [, , G = '40', B = 'nov2', R = 'i1', MAP = 'moss', RJ = ''] = process.argv;
if (RJ) Object.assign(E.RULE, JSON.parse(RJ));
if (process.env.MAPS) Object.assign(E.MAPS, JSON.parse(process.env.MAPS));
E.setMod({ map: MAP });
const pol = a => { if (a === 'rand' || a === 'nov' || a === 'nov2') return a; if (a[0] === '{') return JSON.parse(a); if (E.BOTS[a]) return E.BOTS[a]; return +a; };
const PB = pol(B), PR = pol(R);
function pick(s, p) {
  if (p === 'rand') { const ms = E.allLegal(s, s.turn); return ms[Math.random() * ms.length | 0]; }
  if (p === 'nov') { const ms = E.allLegal(s, s.turn), t = s.turn; let safe = [];
    for (const m of ms) { const c = E.clone(s); E.act(c, m); if (c.over && c.over.win === t) return m; if (!E.leaderRisk(c, t) && !(c.over && c.over.win !== t)) safe.push(m); }
    const hits = safe.filter(m => m.a === 'hit'); if (hits.length && Math.random() < .6) return hits[Math.random() * hits.length | 0];
    const l = safe.length ? safe : ms; return l[Math.random() * l.length | 0]; }
  if (p === 'nov2') { /* 초보 사람 흉내: 이기는 수는 둠 · 대장 내주는 수는 안 둠 · 급하면 대장을 안으로 · 떨어뜨릴 수 있으면 70% · 무너질 줄의 말은 60% 피함 · 나머지는 아무 수 */
    const ms = E.allLegal(s, s.turn), t = s.turn, safe = []; const rnd = a => a[Math.random() * a.length | 0];
    for (const m of ms) { const c = E.clone(s), ev = E.act(c, m); if (c.over && c.over.win === t) return m; if (c.over && c.over.win !== t) continue; if (E.leaderRisk(c, t)) continue;
      m._kill = ev.some(e => e.e === 'fall' && e.by === 'push' && e.t !== t); m._own = ev.some(e => e.e === 'fall' && e.t === t); m._c = c; safe.push(m); }
    if (!safe.length) return rnd(ms);
    let l = safe; const du = E.leaderDuty(s, t);
    if (du) { let best = du.d; for (const m of safe) { const q = E.leader(m._c, t); m._zd = E.ringOf(q.x, q.y) > du.r ? 0 : E.exitDist(m._c, q, du.r) + (m.id === q.id ? 0 : .5); if (m._zd < best) best = m._zd; } if (best < du.d) l = safe.filter(m => m._zd === best); }
    const k2 = l.filter(m => m._kill && !m._own); if (k2.length && Math.random() < .7) return rnd(k2);
    const no = l.filter(m => !m._own); if (no.length) l = no;
    if (s.stage < 3 && E.sinkPly(s) - s.ply <= 5) { const off = l.filter(m => { const q = s.by[m.id]; return E.ringOf(q.x, q.y) === s.stage && E.ringOf(m.x, m.y) > s.stage; }); if (off.length && Math.random() < .6) return rnd(off); }
    return rnd(l); }
  return E.botPick(s, p);
}
const st = { b: 0, r: 0, d: 0, why: {}, plies: 0, push: 0, sink: 0, lsink: { b: 0, r: 0 }, pk: {}, ms: { b: 0, r: 0 }, mx: { b: 0, r: 0 }, n: { b: 0, r: 0 }, first: 0, rev: 0, lead: 0 };
const n = +G;
if (G === 'check') check(); else {
for (let g = 0; g < n; g++) {
  const s = E.newGame(null, +process.env.FORM || 0); let lead10 = '';
  while (!s.over) {
    const t = s.turn, t0 = Date.now(), m = pick(s, t === 'b' ? PB : PR), dt = Date.now() - t0; st.ms[t] += dt; st.n[t]++; if (dt > st.mx[t]) st.mx[t] = dt;
    const ev = E.act(s, m);
    for (const e of ev) if (e.e === 'fall') { if (e.by === 'push') { st.push++; st.pk[e.k] = (st.pk[e.k] || 0) + 1; } else { st.sink++; if (e.k === 'L') st.lsink[e.t]++; } }
    if (s.ply === 20 && !s.over) { const b = E.count(s, 'b'), r = E.count(s, 'r'); lead10 = b > r ? 'b' : r > b ? 'r' : ''; }
  }
  const w = s.over.win; st[w || 'd']++; st.why[s.over.why] = (st.why[s.over.why] || 0) + 1; st.plies += s.ply;
  if (lead10) { st.lead++; if (w && w !== lead10) st.rev++; }
}
const pc = v => (v / n * 100).toFixed(0) + '%';
console.log(`${MAP} ${B} 대 ${R} · ${n}판 · 파랑 ${pc(st.b)} 주황 ${pc(st.r)} 비김 ${pc(st.d)} · 끝난 까닭 ${JSON.stringify(st.why)} · 평균 ${(st.plies / n).toFixed(1)}수`);
console.log(`  날려 떨어뜨림 판당 ${(st.push / n).toFixed(1)} ${JSON.stringify(st.pk)} · 무너져 떨어짐 판당 ${(st.sink / n).toFixed(1)} (대장: 파랑 ${st.lsink.b} 주황 ${st.lsink.r}) · 20수 때 앞선 쪽이 짐 ${st.lead ? (st.rev / st.lead * 100).toFixed(0) : 0}% · 한 수 ms 파랑 ${(st.ms.b / st.n.b).toFixed(0)}(최대 ${st.mx.b}) 주황 ${(st.ms.r / st.n.r).toFixed(0)}(최대 ${st.mx.r})`);
}
