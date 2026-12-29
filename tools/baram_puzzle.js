#!/usr/bin/env node
/* 바람한수 '오늘의 한 수' 문제 은행. 봇끼리 둔 판에서 "k수 안에 상대 대장을 날릴 수 있고, 첫 수가 딱 하나뿐인" 자리를 골라 담는다.
   node tools/baram_puzzle.js make <초> <씨앗> > 후보.jsonl     후보 모으기(여러 개를 나란히 돌려도 됨)
   node tools/baram_puzzle.js vary <몇 수> <초> <씨앗> 후보*.jsonl > 더.jsonl   있는 자리에서 말 몇 개를 옮겨 조건에 맞는 문제를 더 찾기
   node tools/baram_puzzle.js pick <날 수> 후보*.jsonl > playground/static/baram-app/puzzles.json
   node tools/baram_puzzle.js check                             담긴 문제를 모두 다시 풀어 확인
   문제 한 줄: 섬/무너진 줄 수/말들(종류 x y, 내 말은 대문자·상대 말은 소문자) · 묶음은 하루 세 문제(한 수 · 두 수 · 두 수 이상 어려운 것) */
const path = require('path'), fs = require('fs');
const { E } = require('./baram_sim.js'), OUT = path.join(__dirname, '../playground/static/baram-app/puzzles.json');
const [, , CMD, ...A] = process.argv;
const START = [0, 10, 19, 27]; /* 무너진 줄 수마다 그 자리의 수(푸는 동안 섬이 무너지지 않게 막 무너진 때로 둔다) */
const enc = s => s.P.map(p => (p.t === 'b' ? p.k : p.k.toLowerCase()) + p.x + p.y).sort().join('');
function build(map, st, str) {
  E.setMod({ map }); const list = []; for (let i = 0; i < str.length; i += 3) { const c = str[i]; list.push([c.toUpperCase(), +str[i + 1], +str[i + 2], c === c.toUpperCase() ? 'b' : 'r']); }
  const s = E.newGame(list); s.stage = st; s.ply = START[st]; for (let y = 0; y < E.N; y++) for (let x = 0; x < E.N; x++) if (E.ringOf(x, y) < st) s.on[y * E.N + x] = 0; return s;
}
/* 상대 대장을 맞히는 수들(떨어지지 않아도). 한 수 문제가 '대장에 빨간 고리 뜨는 말 찾기'로 끝나지 않으려면 둘 이상이어야 함 */
const leaderHits = s => E.allLegal(s, 'b').filter(q => { if (q.a !== 'hit') return false; const h = E.shot(s, q.x, q.y, q.dx, q.dy); return h.z.t === 'r' && h.z.k === 'L'; });
/* 졸 바로 앞 칸(화면에서 아래)에 큰 말이 서면 졸이 가려짐 */
const hidden = s => s.P.some(p => p.k === 'P' && s.P.some(q => q.k !== 'P' && q.x === p.x + 1 && q.y === p.y + 1));
/* 문제로 쓸 자리: 가려진 졸 없음 · 상대가 대장 말고도 둘 이상, 내 말 셋 이상 · 한 수 문제는 대장 칠 수가 여럿 */
const fits = (s, k) => !hidden(s) && E.count(s, 'r') >= 3 && E.count(s, 'b') >= 3 && s.P.length <= 11 && crowd(s) <= 4 && !kingBehind(s) && !foeHid(s) && (k > 1 || leaderHits(s).length > 1);
/* 큰 말끼리 붙어 그림이 겹치는 짝 수. 많으면 누가 누군지 안 보임(휴대폰에서 특히) */
const crowd = s => { const B = s.P.filter(p => p.k !== 'P'); let n = 0; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[j].x - B[i].x, b = B[j].y - B[i].y; if (Math.abs(a) + Math.abs(b) === 1 || (a === b && Math.abs(a) === 1)) n++; } return n; };
/* 두 대장이 앞뒤로 딱 겹치면 뒤 대장이 안 보임. 첫 주에는 다른 말끼리도 앞뒤로 안 겹치게 */
const front = (p, q) => q.x === p.x + 1 && q.y === p.y + 1;
const kingBehind = s => s.P.some(p => p.k === 'L' && s.P.some(q => q.k === 'L' && front(p, q)));
/* 두 대장이 맞붙거나, 날릴 대장 바로 앞에 큰 말이 서면 과녁이 가려 보임(휴대폰에서 특히) */
const foeHid = s => { const l = s.P.find(p => p.k === 'L' && p.t === 'r'), L = s.P.find(p => p.k === 'L' && p.t === 'b'); return !l || (L && Math.abs(l.x - L.x) + Math.abs(l.y - L.y) === 1) || s.P.some(q => q.k !== 'P' && front(l, q)); };
const stacked = s => s.P.some(p => s.P.some(q => q.k !== 'P' && front(p, q)));
/* 문제의 맛: 떨어뜨릴 수 있지만 답이 아닌 수(미끼)가 있을수록, 첫 수가 부딪히기가 아니거나 내 말을 내줄수록, 말이 적당할수록 높음 */
function taste(s, k, m) {
  const hits = E.allLegal(s, 'b').filter(q => q.a === 'hit'), bait = hits.filter(q => { const h = E.shot(s, q.x, q.y, q.dx, q.dy); return h.drop && h.z.t === 'r' && !(q.id === m.id && q.x === m.x && q.y === m.y); }).length;
  const h = m.a === 'hit' ? E.shot(s, m.x, m.y, m.dx, m.dy) : null, c = E.clone(s); E.act(c, m);
  const giveaway = k > 1 && E.victims(c, 'r').length ? 1 : 0, quiet = k > 1 && !h ? 1 : 0, kill = k > 1 && h && h.drop ? 1 : 0, chain = h && h.len > 1 ? 1 : 0, far = h ? Math.min(4, h.n) : 0, p = s.by[m.id];
  return bait * 1.5 + giveaway * 2 + quiet * 2 - kill * 1.5 + chain * 2 + (k === 1 ? far * .5 + (p.k === 'D' ? .5 : 0) + Math.min(4, hits.length) * .5 : 0) - Math.max(0, s.P.length - 9) * .7;
}
/* 미끼: 두면 곧바로 '다음에 대장을 날린다'고 겁주지만 답은 아닌 수 */
function baits(s, m) { let n = 0; for (const q of E.allLegal(s, 'b')) { const p = s.by[q.id]; if (p.id === m[0] && q.x === m[1] && q.y === m[2]) continue; const c = E.clone(s); E.act(c, q); if (c.over) continue; c.turn = 'b'; if (E.forceWin(c, 1, 0).length) n++; } return n; }
if (CMD === 'make') {
  let sd = (+A[1] || 1) * 7919; Math.random = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const end = Date.now() + (+A[0] || 50) * 1000, maps = Object.keys(E.MAPS), seen = new Set(), B = ['i3', 'i4', 'i5'];
  while (Date.now() < end) {
    const map = maps[Math.random() * maps.length | 0]; E.setMod({ map }); const s = E.newGame(), pb = E.BOTS[B[Math.random() * 3 | 0]], pr = E.BOTS[B[Math.random() * 3 | 0]];
    while (!s.over && Date.now() < end) {
      if (s.ply >= 5 && s.P.length <= 12) {
        /* 주황 차례면 판을 180° 돌리고 편을 바꿔 파랑 차례로 */
        const rot = s.turn === 'r', str = s.P.map(p => { const mine = (p.t === 'b') !== rot, X = rot ? 8 - p.x : p.x, Y = rot ? 8 - p.y : p.y; return (mine ? p.k : p.k.toLowerCase()) + X + Y; }).sort().join('');
        const id = map + s.stage + str;
        if (!seen.has(id)) { seen.add(id); const q = build(map, s.stage, str);
          for (let k = 1; k <= 3; k++) { E.TL.out = 0; E.TL.t = performance.now() + (k === 3 ? 2500 : 1500); const w = E.forceWin(q, k, 1); if (E.TL.out) break; if (!w.length) continue;
            if (w.length === 1 && !(k === 1 && q.P.length < 5)) console.log(JSON.stringify({ k, map, st: q.stage, p: str, m: [w[0].id, w[0].x, w[0].y, w[0].a], v: +taste(q, k, w[0]).toFixed(1), n: q.P.length })); break; }
          E.TL.t = 0; E.setMod({ map }); }
      }
      E.act(s, E.botPick(s, s.turn === 'b' ? pb : pr));
    } }
} else if (CMD === 'vary') {
  const K = +A[0]; let sd = (+A[2] || 1) * 104729; const rnd = n => { sd = (sd * 1664525 + 1013904223) >>> 0; return Math.floor(sd / 4294967296 * n); };
  const base = A.slice(3).flatMap(f => fs.readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l))), end = Date.now() + (+A[1] || 30) * 1000, seen = new Set();
  while (Date.now() < end) {
    const b = base[rnd(base.length)], s0 = build(b.map, b.st, b.p), free = []; for (let y = 0; y < E.N; y++) for (let x = 0; x < E.N; x++) if (E.solid(s0, x, y) && !s0.P.some(p => p.x === x && p.y === y)) free.push([x, y]);
    const cs = b.p.match(/.../g); for (let i = 1 + rnd(3); i > 0 && free.length; i--) { const j = rnd(cs.length), k = rnd(free.length), old = [+cs[j][1], +cs[j][2]]; cs[j] = cs[j][0] + free[k][0] + free[k][1]; free[k] = old; }
    const str = cs.sort().join(''), id = b.map + b.st + str; if (seen.has(id) || cs.length < 6 || cs.length > 11) continue; seen.add(id);
    const s = build(b.map, b.st, str); if (!fits(s, K)) continue;
    let short = 0; for (let k = 1; k < K && !short; k++) short = E.forceWin(s, k, 0).length; if (short) continue;
    E.TL.out = 0; E.TL.t = performance.now() + 1500; const w = E.forceWin(s, K, 1), out = E.TL.out; E.TL.t = 0; E.TL.out = 0; if (out || w.length !== 1) continue;
    const m = [w[0].id, w[0].x, w[0].y, w[0].a], lh = leaderHits(s), bt = K > 1 ? baits(s, m) : 0; if (K > 1 && !bt) continue;
    const v = taste(s, K, w[0]) + (K > 1 ? Math.min(4, bt) : 2 * Math.min(3, lh.length - 1) + 1.5 * (new Set(lh.map(m => m.id)).size - 1));
    console.log(JSON.stringify({ k: K, map: b.map, st: b.st, p: str, m, v: +v.toFixed(1), n: s.P.length }));
  }
} else if (CMD === 'pick') {
  const days = +A[0], all = A.slice(1).flatMap(f => fs.readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l)));
  /* 비슷한 문제(같은 섬·같은 대장 자리·같은 답)는 하나만 */
  const kinds = q => q.p.replace(/\d/g, '').split('').sort().join(''), key = q => { const at = c => { for (let i = 0; i < q.p.length; i += 3) if (q.p[i] === c) return q.p.slice(i, i + 3); }; return q.map + q.st + kinds(q) + at('l'); };
  const uniq = ls => { const m = new Map(); for (const q of ls.sort((a, b) => b.v - a.v)) if (!m.has(key(q))) m.set(key(q), q); return [...m.values()]; };
  const good = all.filter(q => { const s = build(q.map, q.st, q.p); return fits(s, q.k) && (q.k < 2 || baits(s, q.m) > 0); });
  const one = uniq(good.filter(q => q.k === 1)), two = uniq(good.filter(q => q.k === 2)), three = uniq(good.filter(q => q.k === 3));
  /* 두 수 문제의 넷에 하나쯤은 부딪히며 시작(늘 '치지 않는 수'가 답이면 외워 버림) */
  const h2 = two.filter(q => q.m[3] === 'hit'), Q = Math.round(days * .56), h3 = three.filter(q => q.m[3] === 'hit'), T3 = three.filter(q => q.m[3] !== 'hit').slice(0, days * 2 - Q).concat(h3.slice(0, Q)), T2 = two.filter(q => q.m[3] !== 'hit').slice(0, days * 2 - Q).concat(h2.slice(0, Q)), T1 = one.slice(0, days * 2);
  if (T1.length < days || T2.length < days || T3.length < days) throw new Error(`모자람: ${one.length} ${two.length} ${three.length}`);
  /* 늘 같은 결과가 나오게 고정 씨앗 */
  let rep = 0, sd = 20261229; const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296, mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 하루 안에서 섬이 겹치지 않고, 같은 말 구성은 여드레 안에 다시 안 나오게 */
  const L = [mix(T1), mix(T2), mix(T3)], out = [], recent = [];
  for (let d = 0; d < days; d++) { const used = [], row = []; for (const l of L) { const old = recent.slice(-21), easy = (q, s) => d > 6 || (s = build(q.map, q.st, q.p), crowd(s) <= (d ? 2 : 1)) && !stacked(s) && (d || q.p.length <= 24), /* 첫 주는 한눈에 보이는 것부터 */ turn = q => q.k === 1 || (q.m[3] === 'hit') === (q.k === 2 ? d % 3 === 1 : d % 4 === 2), /* 부딪히며 시작하는 날을 고르게 */ ok = q => easy(q) && turn(q) && !used.includes(q.map) && !old.includes(kinds(q)); let i = l.findIndex(ok); if (i < 0) i = l.findIndex(q => !old.includes(kinds(q))); if (i < 0) { i = 0; rep++; } const q = l.splice(i, 1)[0]; used.push(q.map); recent.push(kinds(q)); row.push(`${q.k}/${q.map}/${q.st}/${q.p}`); } out.push(row); }
  process.stdout.write('[\n' + out.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
  console.error('치며 시작하는 날(두 수/세 수), 앞 14일', out.slice(0, 14).map(r => [1, 2].map(i => all.find(q => r[i] === `${q.k}/${q.map}/${q.st}/${q.p}`).m[3] === 'hit' ? 'O' : '.').join('')).join(' '));
  console.error('부딪히며 시작하는 두 수 문제', out.filter(r => h2.some(q => r[1] === `${q.k}/${q.map}/${q.st}/${q.p}`)).length);
  console.error(`한 수 ${one.length} · 두 수 ${two.length} · 세 수 ${three.length} 가운데 ${days}일치, 여드레 안에 말 구성이 겹친 문제 ${rep}`);
} else if (CMD === 'check') {
  const D = JSON.parse(fs.readFileSync(OUT, 'utf8')), [i0, n0] = (A[0] || '0/1').split('/').map(Number), seen = new Set(); let bad = 0, n = 0;
  D.forEach((row, d) => { if (row.length !== 3) { bad++; console.error('세 문제가 아님', d); } row.forEach((q, i) => { if (seen.has(q)) { bad++; console.error('겹침', d, i); } seen.add(q); if ((d * 3 + i) % n0 !== i0) return; n++;
    const [k, map, st, p] = q.split('/'), s = build(map, +st, p); const w = E.forceWin(s, +k, 1); let short = 0; for (let j = 1; j < +k; j++) short += E.forceWin(s, j, 1).length;
    if (!fits(s, +k)) { bad++; console.error('뻔하거나 가려짐', d, i); }
    if (w.length !== 1 || short || E.count(s, 'b') < 2) { bad++; console.error('답이 하나가 아님', d, i, w.length, short); } }); });
  console.log(`${bad ? '실패' : '맞음'}: ${n}문제 확인, 잘못 ${bad}`); process.exitCode = bad ? 1 : 0;
} else module.exports = { build, enc, taste };
