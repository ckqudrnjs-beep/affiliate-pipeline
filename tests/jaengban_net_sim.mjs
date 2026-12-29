// 쟁반 드리프트 '같이 하기' 시험(화면·패키지 없음): 방 서버와 같은 규약의 가짜 서버 + 가짜 시계로 여러 명이 함께 달리는 것을 흉내 낸다.
// 쓰는 법: node jaengban_net_sim.mjs <sim.js·net.js 가 있는 폴더> → JSON 한 줄. tests/test_jaengban_net.py 가 부른다.
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const dir = process.argv[2], only = process.argv[3], [S, M] = await Promise.all(['sim.js', 'net.js'].map(f => import(pathToFileURL(join(dir, f)).href)));
const T = S.buildTrack(), DT = 1 / 60; let vt = 0, q = [], seq = 0; const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const at = (t, f) => q.push({ t, n: seq++, f });
// coop/src/index.js 와 같은 규약: hello·join·leave·start(방장만)·ping/pong, 나머지는 f 를 붙여 전달, 4명까지, 시작하면 새 사람 못 들어옴
function server(o) {
  const rnd = seeded(o.seed || 7), rooms = new Map(), one = () => o.lat + rnd() * (o.jit || 0) + (rnd() < (o.late || 0) ? .25 : 0); let msgs = 0, idn = 0;
  // 한 줄(TCP)이라 순서는 지켜진다: 앞 메시지보다 먼저 도착하지 않는다
  const pipe = () => { let last = 0; return f => { last = Math.max(last + 1e-6, vt + one()); at(last, f); }; };
  const open = url => {
    const u = new URL(url), r = u.searchParams.get('r'), ws = { readyState: 0, up: pipe(), down: pipe() }; let room = rooms.get(r); if (!room) rooms.set(r, room = { l: [], started: false });
    const to = (w, m) => { const s = JSON.stringify(m); w.down(() => { if (w.readyState === 1 && w.onmessage) w.onmessage({ data: s }); }); }, cast = (m, x) => room.l.forEach(w => { if (w !== x) to(w, m); });
    const bye = () => { const i = room.l.indexOf(ws); if (i < 0) return; room.l.splice(i, 1); cast({ k: 'leave', id: ws.id, host: room.l[0] ? room.l[0].id : null }); if (!room.l.length) room.started = false; };
    ws.close = () => { if (ws.readyState === 3) return; ws.readyState = 3; ws.up(bye); }; ws.kill = () => { ws.readyState = 3; ws.up(bye); if (ws.onclose) ws.onclose(); };
    ws.send = s => { msgs++; if (s.length > 6000) throw Error('긴 메시지'); ws.up(() => { if (room.l.indexOf(ws) < 0) return; const m = JSON.parse(s); if (m.k === 'start') { if (room.l[0] !== ws) return; room.started = true; } if (m.k === 'ping') { to(ws, { k: 'pong', t: m.t }); return; } m.f = ws.id; cast(m, ws); }); };
    ws.up(() => { if (room.l.length >= 4 || (room.started && room.l.length)) { ws.readyState = 3; ws.down(() => { if (ws.onerror) ws.onerror({}); if (ws.onclose) ws.onclose({}); }); return; } ws.id = 'p' + (++idn); const nm = u.searchParams.get('n'), c = u.searchParams.get('c'); ws.nm = nm; ws.cls = c; const peers = room.l.map(w => ({ id: w.id, name: w.nm, cls: w.cls })); room.l.push(ws); ws.readyState = 1; to(ws, { k: 'hello', id: ws.id, host: room.l[0].id, peers }); cast({ k: 'join', id: ws.id, name: nm, cls: c, host: room.l[0].id }, ws); });
    return ws;
  };
  return { open, rooms, msgs: () => msgs };
}
function client(sv, name, o = {}) {
  const c = { name, log: [], hist: [], vis: [[], [], [], []], fps: o.fps || 60, frozen: false, ev: [], started: 0, finals: [] }, rnd = seeded(o.seed || name.length * 97 + 5);
  c.N = M.makeNet({ now: () => vt, open: u => (c.ws = sv.open(u)), cb: { start() { c.started++; c.R = S.newRace(c.N.track(), rnd); c.R.tower = true; c.N.seat(c.R); c.state = 'count'; c.vis = [[], [], [], []]; c.hist = []; }, final: f => { c.final = f; c.finals.push(f); }, lost: r => c.log.push('lost' + r), late: () => c.log.push('late'), gone: s => c.log.push('gone ' + s.name) } }); c.N.debug = true;
  let acc = 0, last = vt; const frame = () => { if (c.dead) return; const dt = Math.min(.5, vt - last); last = vt; if (!c.frozen && c.R && c.N.on) { acc += dt; let n = 0; while (acc >= DT && n++ < 30) { acc -= DT; tick(); } } else acc = 0; at(vt + 1 / c.fps * (1 + (rnd() - .5) * (o.wob || 0)), frame); };
  const tick = () => { const R = c.R, N = c.N; N.pre(DT); if (c.state === 'count' && N.left() <= 0) { c.state = 'race'; R.go = true; } S.step(R, {}, DT, { skill: 1, risk: o.risk || .8, spread: .1 }); N.post(); for (const e of R.ev) { c.ev.push([e.e, e.k && e.k.seat, N.clk(), !!(e.k && e.k.net)]); } R.ev.length = 0; for (const k of R.karts) { if (![k.x, k.z, k.mh, k.v, k.th, k.prog].every(Number.isFinite)) throw Error('숫자 깨짐 ' + JSON.stringify(k.seat)); if (N.on) c.vis[k.seat].push([vt, k.x, k.z, k.net ? 1 : 0, k.mh, N.clk(), k.prog, k.v]); } };
  at(vt + rnd() / 60, frame); return c;
}
const flush = () => new Promise(r => setImmediate(r));
async function go(t) { const end = vt + t; let n = 0; while (q.length) { let b = 0; for (let i = 1; i < q.length; i++) if (q[i].t < q[b].t || (q[i].t === q[b].t && q[i].n < q[b].n)) b = i; if (q[b].t > end) break; const e = q[b]; q[b] = q[q.length - 1]; q.pop(); vt = Math.max(vt, e.t); e.f(); if (++n % 400 === 0) await flush(); } vt = end; await flush(); }
async function until(f, max) { const e = vt + max; while (vt < e && !f()) await go(.25); return f(); }
async function enter(c, code) { let r = null; c.N.connect('ws://x/api/coop', code, c.name).then(v => { r = v; }); await flush(); for (let i = 0; i < 40 && !r; i++) { await go(.1); await flush(); } return r; }
// 남의 카트가 고르게 움직이나: 한 걸음 이동의 튐(가속도로 환산, 진짜 카트와 견줌)과 실제 지나간 길에서 벗어난 거리
function smooth(o, me, seat) {
  const V = me.vis[seat].filter(p => p[3] && p[5] > 1 && p[5] < 55), H = o.vis[seat]; let jump = 0, big = 0, sum = 0, n = 0, off = 0, offMax = 0, back = 0; const dev = [];
  for (let i = 2; i < V.length; i++) { const a = V[i - 2], b = V[i - 1], c = V[i], s = Math.hypot(c[1] - b[1], c[2] - b[2]), s0 = Math.hypot(b[1] - a[1], b[2] - a[2]); jump = Math.max(jump, s); dev.push(Math.abs(s - s0)); if (s > 1.2) big++; sum += s; n++; if ((c[1] - b[1]) * Math.sin(b[4]) + (c[2] - b[2]) * Math.cos(b[4]) < -.02) back++; }
  for (let i = 0; i < V.length; i += 7) { let d = 1e9; for (const h of H) { if (h[0] > V[i][0] + .1 || h[0] < V[i][0] - 1) continue; d = Math.min(d, Math.hypot(h[1] - V[i][1], h[2] - V[i][2])); } if (d < 1e8) { off += d; offMax = Math.max(offMax, d); } }
  const live = []; let j = 0; for (const v of V) { while (j < H.length - 1 && H[j + 1][0] <= v[0]) j++; const h = H[j]; live.push(Math.hypot(h[1] - v[1], h[2] - v[2])); } live.sort((a, b) => a - b); // 바로 그 순간 주인 화면의 자리와 다른 거리
  dev.sort((a, b) => a - b); return { n, step: +(sum / n).toFixed(3), maxStep: +jump.toFixed(3), dev50: +dev[dev.length >> 1].toFixed(4), dev99: +dev[Math.floor(dev.length * .99)].toFixed(3), now50: +live[live.length >> 1].toFixed(2), now95: +live[Math.floor(live.length * .95)].toFixed(2), over: big, back, off: +(off / (V.length / 7)).toFixed(3), offMax: +offMax.toFixed(2) };
}
const same = l => new Set(l.map(c => JSON.stringify(c.final && c.final.map(r => [r.seat, r.time, r.est])))).size === 1 && !!l[0].final, names = c => c.final && c.final.map(r => r.name + ' ' + r.time.toFixed(2) + (r.est ? '~' : ''));
const out = {}, tests = {
  async race() { // 지연 세 가지 × 2명·4명, 3바퀴 끝까지
    const o = {}; for (const [k, lat, jit, late, n] of [['0ms', .001, 0, 0, 2], ['80ms', .02, .02, 0, 2], ['200ms', .05, .04, .02, 2], ['4명 200ms', .05, .04, .02, 4]]) {
      const sv = server({ lat, jit, late }), l = []; for (let i = 0; i < n; i++) { l.push(client(sv, '사람' + i, { risk: .7 + i * .06, seed: 11 + i * 31, fps: [60, 60, 40, 30][i], wob: .2 })); await enter(l[i], 'AAAAAA'); } await go(4);
      const m0 = sv.msgs(), t0 = vt; if (k === '80ms') l[1].N.rtt = .5; /* 왕복을 잘못 재도 달리는 동안 시계가 맞아야 한다 */ l[0].N.start(); const ok = await until(() => l.every(c => c.final), 130); const len = vt - t0; await go(.5);
      o[k] = { ok, same: same(l), names: names(l[0]), est: l[0].final && l[0].final.filter(r => r.est && r.hum).length, msgs: sv.msgs() - m0, sec: +len.toFixed(1), perSec: +Math.max(...l.map(c => (c.N.sent - c.N.sent0) / len)).toFixed(2), clock: +Math.max(...l.slice(1).map(c => Math.abs(c.vis[0].at(-1)[0] - c.vis[0].at(-1)[5] - (l[0].vis[0].at(-1)[0] - l[0].vis[0].at(-1)[5])))).toFixed(3), see: smooth(l[0], l[1], l[0].N.my()), ai: smooth(l[0], l[1], 3), extra: +(100 * l[1].N.stat.over / l[1].N.stat.sampled).toFixed(1) };
      const seats = l.map(c => c.N.seats.map(s => s.name).join()); o[k].seats = new Set(seats).size === 1; const cnt = (c, e, net) => c.ev.filter(x => x[0] === e && x[1] === l[0].N.my() && x[3] === net).length; o[k].spill = [cnt(l[0], 'spill', false), cnt(l[1], 'spill', true)]; o[k].boost = [cnt(l[0], 'boost', false), cnt(l[1], 'boost', true)]; l.forEach(c => { c.dead = 1; c.N.leave(); }); q = [];
    } return o;
  },
  async room() { // 꽉 참·이미 출발·방장 바뀜·다시 한 판(자리 그대로)
    const sv = server({ lat: .03, jit: .01 }), l = ['가', '나', '다', '라', '마'].map((n, i) => client(sv, n, { seed: i * 17 + 3 })), o = { in: [] }; for (const c of l) o.in.push((await enter(c, 'BBBBBB')).ok); o.hosts = l.slice(0, 4).map(c => c.N.isHost()); l[0].N.leave(); await go(.5); o.moved = l[1].N.isHost(); o.guest = l[2].N.start(); l[1].N.start(); await go(1); o.on = l.slice(1, 4).every(c => c.N.on); o.late = (await enter(l[0], 'BBBBBB')).ok; o.first = l[1].N.seats.map(s => s.name);
    await until(() => l.slice(1, 4).every(c => c.final), 130); o.same = same(l.slice(1, 4)); l[2].N.leave(); await go(.5); l[1].final = l[3].final = null; l[1].N.start(); await go(3); o.again = l[1].N.on && l[3].N.on && l[3].started === 2; o.second = l[1].N.seats.map(s => s.name); await until(() => l[1].final && l[3].final, 130); o.same2 = same([l[1], l[3]]); o.empty = 0; l[1].N.leave(); l[3].N.leave(); await go(1); o.reopen = (await enter(l[0], 'BBBBBB')).ok; l.forEach(c => { c.dead = 1; }); q = []; return o;
  },
  async leave() { // 손님이 나가고, 방장이 나가고, 마지막엔 연결까지 끊겨도 끝까지 달린다
    const sv = server({ lat: .04, jit: .02 }), l = ['가', '나', '다'].map((n, i) => client(sv, n, { seed: i * 29 + 2 })), o = {}; for (const c of l) await enter(c, 'CCCCCC'); l[0].N.start(); await go(15); l[2].N.leave(); l[2].dead = 1; await go(6); const s2 = l[0].N.seats.find(s => s.name === '다').seat; o.took = l[0].N.kart(s2).net === 0 && l[1].N.kart(s2).net === 1; const pv = l[0].N.kart(s2).v; o.runs = pv > 8;
    l[0].N.leave(); l[0].dead = 1; await go(5); o.all = l[1].R.karts.every(k => !k.net); o.host = l[1].N.isHost(); const v = l[1].vis; let mx = 0; for (const p of v) for (let i = 1; i < p.length; i++) mx = Math.max(mx, Math.hypot(p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); o.maxStep = +mx.toFixed(2); await until(() => l[1].final, 130); o.final = names(l[1]); o.gone = l[1].final.filter(r => r.gone).length;
    const d = client(sv, '라', { seed: 5 }), e = client(sv, '마', { seed: 6 }); await enter(d, 'DDDDDD'); await enter(e, 'DDDDDD'); await go(.5); d.N.start(); await go(10); e.ws.kill(); await until(() => d.final && e.final, 130); o.cut = !!d.final && !!e.final && e.log.includes('losttrue'); l.concat(d, e).forEach(c => { c.dead = 1; }); q = []; return o;
  },
  async course() { // 방장이 고른 코스로 모두 같은 길을 달린다. 달린 뒤에 바꾸면 다음 판부터, 손님은 못 바꾼다
    const sv = server({ lat: .04, jit: .02 }), a = client(sv, '가', { seed: 3 }), b = client(sv, '나', { seed: 8 }), o = {}, cs = () => [a, b].map(c => c.N.course); a.N.pick(2); await enter(a, 'GGGGGG'); await enter(b, 'GGGGGG'); await go(.5); o.join = cs(); o.guest = b.N.pick(0); o.bad = a.N.pick(S.COURSES.length) || a.N.pick('1'); a.N.pick(0); await go(.5); o.lobby = cs(); a.N.pick(2); a.N.start(); await go(6); o.run = [...cs(), a.R.T.L === b.R.T.L && a.R.karts[0].n === 3]; o.mid = a.N.pick(1);
    o.ok = await until(() => a.final && b.final, 150); o.same = same([a, b]); o.walls = a.final.every(r => r.time > 40); a.N.pick(0); await go(.5); o.still = cs(); o.next = b.N.next; a.N.start(); await go(6); o.run2 = [...cs(), a.R.T.L === b.R.T.L]; o.lead = +Math.abs(a.N.clk() - b.N.clk()).toFixed(2); a.dead = b.dead = 1; q = []; return o;
  },
  async away() { // 탭을 숨기면 남이 AI 로 이어 달리고, 돌아오면 그 자리에서 다시 내가. 소식이 끊긴(멈춘) 사람도 5초 뒤 대신 달린다
    const sv = server({ lat: .04, jit: .02 }), a = client(sv, '가', { seed: 3 }), b = client(sv, '나', { seed: 8 }), o = {}; await enter(a, 'EEEEEE'); await enter(b, 'EEEEEE'); a.N.start(); await go(12); const s = b.N.my(), p0 = b.R.karts[0].prog; b.N.hide(); b.frozen = true; await go(9); o.took = a.N.kart(s).net === 0; o.moved = +(a.N.kart(s).prog - p0).toFixed(0); b.frozen = false; b.N.show(); await go(1.5); o.back = b.R.karts[0].net === 0 && a.N.kart(s).net === 1; o.gap = +Math.abs(b.R.karts[0].prog - a.N.kart(s).prog).toFixed(1); await go(2);
    // 방장이 숨으면 손님이 AI 카트를 이어받는다
    a.N.hide(); a.frozen = true; await go(3); o.ai = b.R.karts.every(k => !k.net); a.frozen = false; a.N.show(); await go(1.5); o.aiBack = !a.R.karts.some(k => k.net && !k.hum) && b.R.karts.filter(k => k.net).length === 3; b.frozen = true; await go(3); o.wait = a.N.kart(s).net === 1; await go(4); o.dead = a.N.kart(s).net === 0; b.frozen = false; await go(2); o.alive = a.N.kart(s).net === 1; o.done = await until(() => a.final && b.final, 130); o.same = same([a, b]); o.names = names(a); a.dead = b.dead = 1; q = []; return o;
  },
  async finhid() { // 화면을 내린 사이 남이 도착하면, 돌아왔을 때 그 도착을 안다(둘이서, 그리고 보고 있는 사람이 또 있을 때)
    const o = {}; for (const [n, late] of [[2, 1.5], [3, 1.5], [2, 6]]) { // 6초 = 결과표까지 나온 뒤에 돌아온다
      const sv = server({ lat: .04, jit: .02 }), l = ['가', '나', '다'].slice(0, n).map((x, i) => client(sv, x, { seed: 3 + i * 5, risk: i ? .3 : .95 })), [a, b] = l; for (const c of l) await enter(c, 'HHHH' + n + (late > 2 ? 'L' : 'S')); await go(.5); a.N.start(); await until(() => a.R && a.R.go && a.R.karts[0].prog > a.R.T.L * 3 - 60, 130);
      const s = a.N.my(); b.N.hide(); b.frozen = true; const e = await until(() => a.N.seats[s].fin, 20); await go(late); b.frozen = false; b.N.show(); await go(1.5); const f = b.N.seats[s].fin; o[n + '명 ' + late + '초'] = { e: !!e, knows: !!f && Math.abs(f.t - a.N.seats[s].fin.t) < .01, end: await until(() => l.every(c => c.final), 60), same: same(l) };
    } return o;
  },
  async bad() { // 이상한 메시지: 멈추거나 숫자가 깨지지 않는다
    const sv = server({ lat: .02 }), a = client(sv, '가', { seed: 3 }), b = client(sv, '<b>나</b>"\'&', { seed: 8 }), o = {}; await enter(a, 'FFFFFF'); await enter(b, 'FFFFFF'); o.name = [...a.N.peers.values()][0].name; a.N.start(); await go(6); const w = b.ws, s = b.N.my(), good = M.pack(b.R.karts[0]), x = i => { const g = [...good]; g[i] = 1e300; return g; };
    const now = () => Math.round(b.N.clk() * 1000); for (const m of [{ k: 's', t: null, a: [good] }, { k: 's', t: now() + 20, a: [good.map(() => null)] }, { k: 's', t: now() + 21, a: good.map((_, i) => x(i)).slice(0, 4) }, { k: 's', t: now() + 22, a: [[0, 1, 2]], e: [['s', s, 1, 1, [[1, 2, 3], null, 'x']], ['p', s, 1, 9, 1], ['o', 99, 1], ['f', s, 1, 1, 7, 0], null, 5] }, { k: 's', t: now() + 23, a: 'x', e: {} }, { k: 'h' }, { k: 'r', a: [1, 2] }, { k: 'start', p: [1, 2, 3, 4], o: ['x'], w: 1, g: 0 }, { k: 'r', a: [[0, 1, 0, 0, 0], [1, 2, 0, 0, 0], [2, 3, 0, 0, 0], [3, 4, 0, 0, 0]] }, { k: 'q', l: 'x' }, { k: '__proto__' }]) w.send(JSON.stringify(m));
    w.send('{"k":"s","t":' + (now() + 24) + ',"a":[[' + [s, ...good.slice(1).map(() => '1e999')] + ']]}'); await go(3); o.fin = a.N.seats.some(q => q.fin); o.on = a.N.on && !a.N.final; o.ok = await until(() => a.final && b.final, 130); o.same = same([a, b]); a.dead = b.dead = 1; q = []; return o;
  },
};
for (const k in tests) if (!only || only === k) out[k] = await tests[k](); console.log(JSON.stringify(out)); process.exit(0);
