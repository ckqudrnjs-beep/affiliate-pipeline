"""빙글 탑(2026-12-27): 같은 씨앗 + 같은 입력 = 같은 점수, 판 씨앗·조건, 서버가 다시 돌려 확인하는 순위.

규칙(static/binggeul-app/sim.js)과 서버(functions/api/bgrun.js·score.js)를 node 로 직접 돌린다. 서버 쪽은 node:sqlite(22.5+)로 D1 을 흉내 내 실제 SQL 을 실행한다.
밸런스 숫자는 자주 바뀌므로 점수·단계 숫자를 적어 두지 않는다: 시험 안에서 봇(tools/binggeul_bot.mjs)으로 판을 만들고 결과끼리 비교한다."""
import importlib.util
import json
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"


def load_build():
    spec = importlib.util.spec_from_file_location("pg_build_binggeul", PG / "build.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


# 사이트 공용 스크립트(Bonus·Profile)를 node 에서 돌리기 위한 가짜 화면
PRE = """
const LS={};globalThis.localStorage={getItem:k=>k in LS?LS[k]:null,setItem:(k,v)=>{LS[k]=String(v)}};
const el=()=>({style:{},classList:{add(){},remove(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}});
globalThis.window=globalThis;globalThis.location={pathname:"/",origin:""};globalThis.addEventListener=()=>{};globalThis.dispatchEvent=()=>{};
globalThis.document={readyState:"loading",body:el(),createElement:el,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};
"""

MAIN_JS = r"""
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const root = process.argv[1], at = p => import(pathToFileURL(root + "/" + p).href);
// 시계를 마음대로: 2026-12-30(수) 낮 12시(KST)에서 시작
const Real = Date; let now = Real.UTC(2026, 11, 30, 3);
globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const S = await at("playground/static/binggeul-app/sim.js"), { run: bot } = await at("tools/binggeul_bot.mjs"), srv = await at("playground/functions/api/bgrun.js"), score = await at("playground/functions/api/score.js");
const out = {};

// ── 같은 입력 = 같은 결과
// 층을 잡고 돌리고 겨눈 곳에서 놓는 손(돌리기·앉히기·잡기 세 가지 입력을 모두 씀). 입력은 게임의 input() 으로만 만든다
const holder = (seed, opts) => { const G = S.newGame(seed, opts); let n = 0; while (!G.over && G.t < 2400) { S.step(G); G.ev.length = 0; if (G.tick % 45) continue; n++;
  if (G.hand.length) for (let i = 0; i < 18 && !S.input(G, { type: "place", k: (n + i) % 3, j: (i / 3 + n) % 6 | 0 }); i++);
  if (n % 3 === 0) S.input(G, { type: "hold", on: 1, h: -1 }); if (n % 3 === 1) S.input(G, { type: "rot", k: n % 7 % 3, d: n % 2 ? 1 : -1, h: n % 6 }); if (n % 3 === 2) S.input(G, { type: "hold", on: 0, h: n % 6 }); } return { G, score: S.finalScore(G), inputs: G.inputs }; };
const plays = (n, seed, opts, mode = "mid", maxT = 2400) => { const G = bot(mode, seed, maxT, opts).G; return { G, score: S.finalScore(G), inputs: G.inputs }; };
out.same = [];
for (const [seed, opts, mode] of [[20261230, { mod: "none" }, "dumb"], [20261230, { mod: "none" }, "mid"], [20261231, { mod: "crowd" }, "casual"], [7, { endless: true }, "casual"], [20261230, { mod: "none" }, "hold"], [8, { endless: true }, "hold"], ...S.WEEK_MODS.map((mod, i) => [100 + i, { mod: mod + "+" + S.WEEK_KINGS[i % 3] }, "casual"])]) {
  const a = mode === "hold" ? holder(seed, opts) : plays(0, seed, opts, mode), wire = JSON.parse(JSON.stringify(a.inputs)), b = S.replay(seed, opts, wire), c = S.replay(seed, opts, wire);
  out.same.push([a.G.over, a.score === S.finalScore(b), S.finalScore(b) === S.finalScore(c), a.G.tick === b.tick, a.G.kills === b.kills, a.G.combos === c.combos, a.inputs.length, srv.inputsOk(wire)]);
}
// ── 판 씨앗·조건: 한국 시간 0시와 월요일에 바뀜
const B = (k, t) => S.boardOf(k, new Real(t)), mid = Real.UTC(2026, 11, 30, 15);   // 12/31 0시(KST)
out.boards = { day: [B("day", mid - 1), B("day", mid)], week: [B("week", Real.UTC(2027, 0, 3, 14, 59)), B("week", Real.UTC(2027, 0, 3, 15))], endless: B("endless", mid), none: S.boardOf("free"), rules: S.RULES };
// 이름으로 되찾기: 지금 판과 막 끝난 판만(자정·월요일을 넘긴 판 2시간, 끝없는 탑 7일). 없는 날짜·주의 가운데 날·옛 규칙·닫힌 판·아직 안 열린 판은 null
{ const at = (key, t) => { const x = S.boardAt(key, new Real(t)); return x ? x.board === key : null; }, H = 3600e3, r = "." + S.RULES, d0 = mid - 24 * H;   // d0 = 12/30 0시(KST)
  out.boardAt = { now: at("d20261230" + r, d0 + 5 * H), late: at("d20261230" + r, mid + 1.9 * H), closed: at("d20261230" + r, mid + 2.1 * H), early: at("d20261230" + r, d0 - 5 * 60e3), soon: at("d20261230" + r, d0 - 11 * 60e3),
    week: at("w20261228" + r, Real.UTC(2027, 0, 3, 15) + 1.9 * H), weekClosed: at("w20261228" + r, Real.UTC(2027, 0, 3, 15) + 2.1 * H), weekMid: at("w20261230" + r, d0 + H), endless: at("e20261230" + r, mid + 6.9 * 24 * H), endlessClosed: at("e20261230" + r, mid + 7.1 * 24 * H),
    old: at("d20261230." + (S.RULES + 1), d0 + H), noRule: at("d20261230", d0 + H), noDate: at("d20261332" + r, d0 + H), junk: at("x20261230" + r, d0 + H), same: ["day", "week", "endless"].every(k => { const a = S.boardOf(k, new Real(d0 + H)), b = S.boardAt(a.board, new Real(d0 + H)); return JSON.stringify(a) === JSON.stringify(b); }) }; }
const mods = []; for (let i = 0; i < 24; i++) mods.push(B("week", mid + i * 7 * 864e5).opts.mod); out.mods = [...new Set(mods)].sort().join() === S.WEEK_MODS.flatMap(m => S.WEEK_KINGS.map(k => m + "+" + k)).sort().join();   // 24주 동안 같은 짝이 없음
globalThis.window = globalThis; const kv = {}; globalThis.localStorage = { getItem: k => kv[k] ?? null, setItem: (k, v) => { kv[k] = v; }, removeItem: k => { delete kv[k]; }, key: i => Object.keys(kv)[i] ?? null, get length() { return Object.keys(kv).length; } };
const R = await at("playground/static/binggeul-app/rank.js");

// ── 서버
let DatabaseSync = null; try { ({ DatabaseSync } = await import("node:sqlite")); } catch { /* 옛 node */ }
out.sqlite = !!DatabaseSync;
if (DatabaseSync) {
  const db = new DatabaseSync(":memory:"); db.exec(fs.readFileSync(root + "/playground/schema.sql", "utf8"));
  const mk = (sql, args) => ({ bind: (...a) => mk(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; } });
  const env = { VOTE_SALT: "s", DB: { prepare: sql => mk(sql, []), batch: async l => { const o = []; for (const s of l) o.push(await s.run()); return o; } } };
  const send = async (body, ip = "1.1.1.1", raw) => { now += 1000; const r = await srv.onRequestPost({ request: new Request("https://x/api/bgrun", { method: "POST", headers: { "cf-connecting-ip": ip }, body: raw ?? JSON.stringify(body) }), env }); return { s: r.status, j: await r.json() }; };
  const q = (sql, ...a) => db.prepare(sql).all(...a).map(r => ({ ...r }));
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
  const prof = async (code, nick) => { const h = await sha(code + "|s"); db.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, ?, '{}', 1, '2026-12-30')").run(h, nick); return h; };
  const mkrun = (kind, mode, maxT) => { const b = S.boardOf(kind), p = mode === "hold" ? holder(b.seed, b.opts) : plays(0, b.seed, b.opts, mode, maxT); return { a: "run", kind, key: b.board, run: { v: 1, kind, seed: b.seed, opts: b.opts, score: p.score, inputs: p.inputs } }; };
  const edit = (b, f) => { const c = JSON.parse(JSON.stringify(b)); f(c); return c; };
  const A = "빠른 수달 12", Z = "졸린 고래 77";
  // 점수가 서로 다른 오늘의 탑 판 셋(낮은 것부터)
  const day = ["dumb", "casual", "mid", "pro", "noRot", "hold"].map(m => mkrun("day", m)).filter((x, i, a) => a.findIndex(y => y.run.score === x.run.score) === i).sort((x, y) => x.run.score - y.run.score);
  const lo = day.at(0), hi = day.at(-1), inp = hi.run.inputs.length;
  const T = {};
  T.empty = await send({ a: "top", kind: "day", key: hi.key });
  // 틀린 요청은 모두 400(또는 413), 아무것도 저장하지 않음
  const rec = (...r) => edit(hi, c => { c.nick = A; c.run.inputs[3] = [c.run.inputs[3][0], ...r]; });   // 한 줄만 틀리게
  const bad = {
    kind: { ...hi, kind: "free", nick: A }, act: { ...hi, a: "x", nick: A }, key: { ...hi, key: "d20261229." + S.RULES, nick: A }, keyOld: { ...hi, key: "d20261230." + (S.RULES + 1), nick: A }, keyBare: { ...hi, key: "d20261230", nick: A }, seed: edit(hi, c => { c.nick = A; c.run.seed++; }), kindMix: edit(hi, c => { c.nick = A; c.run.kind = "endless"; }),
    mod: edit(hi, c => { c.nick = A; c.run.opts.mod = "slowg"; }), endless: edit(hi, c => { c.nick = A; c.run.opts.endless = true; }), noInputs: edit(hi, c => { c.nick = A; c.run.inputs = null; }),
    order: edit(hi, c => { c.nick = A; c.run.inputs.reverse(); }), tier: rec(0, 3, 1, -1), dir: rec(0, 1, 2, -1), dir0: rec(0, 1, 0, -1), aim: rec(0, 1, 1, 6), aim2: rec(0, 1, 1, -2), noAim: rec(0, 1, 1), long: rec(0, 1, 1, -1, 0), slot: rec(1, 1, 6), slotNeg: rec(1, 1, -1), placeLong: rec(1, 1, 2, 0), hold: rec(2, 2, -1), holdAim: rec(2, 1, 6), type: rec(4, 1, 1), grabShort: rec(3, 1, 1), grabDir: rec(3, 1, 2, -1), short: rec(1, 1), str: rec(1, "1", 1),
    notList: edit(hi, c => { c.nick = A; c.run.inputs[3] = { length: 4 }; }), frac: edit(hi, c => { c.nick = A; c.run.inputs[3][0] += 0.5; }), neg: edit(hi, c => { c.nick = A; c.run.inputs[0][0] = -1; }), many: edit(hi, c => { c.nick = A; c.run.inputs = Array(srv.MAXIN + 1).fill([1, 1, 0, 1]); }),
    late: edit(hi, c => { c.nick = A; c.run.inputs.push([srv.MAXTICK + 1, 0, 0, 1, -1]); }), nick: { ...hi, nick: "<b>나쁜</b>" }, noNick: hi,
  };
  T.bad = {}; for (const k in bad) T.bad[k] = (await send(bad[k])).s;
  T.badJson = (await send(null, "1.1.1.1", "{")).s; T.big = (await send(null, "1.1.1.1", JSON.stringify({ x: "가".repeat(srv.MAXBODY) }))).s;
  T.afterBad = [q("SELECT COUNT(*) AS n FROM bgruns")[0].n, q("SELECT COUNT(*) AS n FROM scores")[0].n];
  // 끝없는 탑에서 안 끝난 판(45분·입력 뒤 8분을 넘겨야 끝나는 판): 45분 상한을 직접 시험하기는 어려워 replay 의 maxTick 으로 확인
  T.unfinished = S.replay(hi.run.seed, hi.run.opts, hi.run.inputs, 600).over;
  // 거짓 점수: 저장되는 것은 서버가 다시 센 점수
  T.lie = await send(edit(lo, c => { c.nick = A; c.run.score = 3199999; }));
  T.lieRow = q("SELECT score, anon FROM bgruns"); T.lo = lo.run.score; T.hi = hi.run.score;
  // 더 좋은 기록은 바뀌고, 낮은 기록은 최고를 못 바꿈
  T.up = await send({ ...hi, nick: A }); T.down = await send({ ...lo, nick: A });
  T.upRow = q("SELECT score FROM bgruns WHERE board = ?", hi.key); T.siteRow = q("SELECT nick, score FROM scores WHERE game = 'binggeul'");
  // 1위 따라 보기로 돌려주는 입력을 돌리면 그 점수가 나옴
  { const g = T.up.j.ghost, G = S.replay(g.seed, g.opts, g.inputs); T.ghost = [S.finalScore(G) === g.score, g.score === hi.run.score, g.me]; }
  // 다른 사람(같은 IP): 두 줄, 순위
  T.other = await send({ ...lo, nick: Z }); T.otherTop = await send({ a: "top", kind: "day", key: hi.key, nick: Z });
  const nx = async (score, nick) => { const r = (await send({ a: "next", kind: "day", key: hi.key, score, nick }, "9.9.9.9")).j.rival; return r && [r.rank, r.score, r.inputs.length > 0]; }; T.next = [await nx(100, "느긋한 거북이 21"), await nx(T.lo, "느긋한 거북이 21"), await nx(T.hi, "느긋한 거북이 21"), (await send({ a: "next", kind: "day", key: hi.key, score: "x" })).s];
  T.leak = /"(h|ih|code|sig)"/.test(JSON.stringify([T.up.j, T.otherTop.j]));
  // /api/score 로 직접 올리기는 막힘, 읽기는 됨
  const direct = await score.onRequestPost({ request: { json: async () => ({ game: "binggeul", day: score.kst(), nick: A, score: 3000000 }), headers: { get: () => "1.1.1.1" } }, env }); T.direct = direct.status;
  T.siteTop = await (await score.onRequestGet({ request: { url: "https://x/api/score?game=binggeul&day=" + score.kst() }, env })).json();
  // 프로필을 만든 뒤 다시 보내면 그 프로필 기록이 됨(익명 줄은 사라짐), 7일 기록에도
  const code = "ABCDEFGHJKLM", P = "🐱 섬지기", ph = await prof(code, P);
  T.claim = await send({ ...hi, nick: P, code }); T.claimRows = q("SELECT nick, anon, score FROM bgruns WHERE board = ? ORDER BY score DESC", hi.key);
  T.claimSite = q("SELECT nick, score FROM scores WHERE game = 'binggeul' ORDER BY score DESC"); T.p7 = q("SELECT nick, score FROM pscores WHERE game = 'binggeul'");
  T.again = await send({ ...hi, nick: P, code });   // 두 번 보내도 한 줄
  T.againN = q("SELECT COUNT(*) AS n FROM bgruns WHERE board = ? AND anon = 0", hi.key)[0].n;
  // 다른 프로필이 1위 입력을 그대로 보내면 409
  const code2 = "NPQRSTUVWXYZ", P2 = "🐶 밤톨이", ph2 = await prof(code2, P2);
  T.copy = await send({ ...hi, nick: P2, code: code2 }, "2.2.2.2"); T.copyN = q("SELECT COUNT(*) AS n FROM bgruns WHERE h = ?", ph2)[0].n;
  // 베끼기: 뜻 없는 놓기를 끼우거나 끝난 뒤 줄을 붙여도 같은 판으로 봄. 손님의 판을 남이 프로필로 먼저 보내도 못 가져가고, 본인은 다른 인터넷에서도 옮길 수 있음
  { const D = "0123456789abcdef".repeat(2), D3 = "f".repeat(32), as = { nick: P2, code: code2, dev: D3 }, end = hi.run.inputs.at(-1)[0];
    const pad = edit(hi, c => { c.run.inputs.push([end + 1, 2, 0, -1]); }), after = edit(hi, c => { c.run.inputs.push([srv.MAXTICK - 1, 0, 0, 1, -1]); });
    T.copies = [(await send({ ...pad, ...as }, "2.2.2.2")).s, (await send({ ...after, ...as }, "2.2.2.2")).s];
    db.prepare("DELETE FROM bgruns").run(); db.prepare("DELETE FROM scores").run();
    const guest = await send({ ...hi, nick: A, dev: D }, "4.4.4.4"), steal = await send({ ...hi, ...as }, "2.2.2.2"), move = await send({ ...hi, nick: P, code, dev: D }, "5.5.5.5");
    T.guard = [guest.s, steal.s, move.s, q("SELECT nick, anon FROM bgruns"), q("SELECT nick FROM scores WHERE game = 'binggeul'").map(r => r.nick)];
    db.prepare("DELETE FROM profiles WHERE h = ?").run(ph);   // 프로필을 지우고 새로 만들어도 같은 기기의 기록은 따라옴
    const code4 = "HJKLMNPQRSTU", P4 = "🐰 새봄이"; const ph4 = await prof(code4, P4); T.remade = [(await send({ ...hi, nick: P4, code: code4, dev: D }, "5.5.5.5")).s, (await send({ a: "top", kind: "day", key: hi.key })).j.list.map(r => r.nick), q("SELECT nick FROM scores WHERE game = 'binggeul'").map(r => r.nick)];
    T.leak2 = /"own"|[0-9a-f]{32}/.test(JSON.stringify((await send({ a: "top", kind: "day", key: hi.key }, "8.8.4.4")).j)); 
    // 정직한 판끼리는 안 걸림: 봇끼리, 키를 누른 채 둔 판끼리. 베낀 판은 돌리기를 반대로 다섯 번씩으로 바꿔 써도 걸림
    const trace = x => S.replay(x.run.seed, x.run.opts, x.run.inputs).log, held = st => { const b = S.boardOf("day"), G = S.newGame(b.seed, b.opts); let i = 0; while (!G.over && G.t < 2400) { S.step(G); G.ev.length = 0; if (G.hand.length) for (let n = 0; n < 18 && !S.input(G, { type: "place", k: (n + i) % 3, j: ((n / 3 | 0) + i) % 6 }); n++); i++; if (G.tick >= st && (G.tick - st) % 9 === 0) S.input(G, { type: "rot", k: 1, d: 1, h: -1 }); } return { a: "run", kind: "day", key: b.board, run: { v: 1, kind: "day", seed: b.seed, opts: b.opts, score: S.finalScore(G), inputs: G.inputs } }; };
    const H = [held(30), held(47), held(62)], all = [...day, ...H].map(trace); T.different = all.map((x, i) => all.slice(i + 1).map(y => srv.sameRun(x, y))).flat().filter(Boolean).length; T.traceN = Math.max(...all.map(x => x.length)) >= 10;
    const swap = edit(hi, c => { c.run.inputs = c.run.inputs.flatMap(r => r[1] === 0 ? Array(5).fill([r[0], 0, r[2], -r[3], r[4]]) : [r]); }); T.swap = (await send({ ...swap, ...as }, "2.2.2.2")).s;
    T.held = []; for (const [i, h] of H.entries()) T.held.push((await send({ ...h, nick: "빠른 수달 " + (50 + i), dev: String(i).repeat(32) }, "6.6.6." + i)).s); T.held.push((await send({ ...day.at(1), nick: "빠른 수달 60", dev: "e".repeat(32) }, "6.6.6.9")).s);
    // 손님으로 올린 뒤 프로필을 만들고 더 좋은 다른 판: 한 줄만
    db.prepare("DELETE FROM bgruns").run(); db.prepare("DELETE FROM scores").run(); await send({ ...day.at(-2), nick: A, dev: D }, "4.4.4.4"); await send({ ...hi, nick: P4, code: code4, dev: D }, "5.5.5.5"); T.oneRow = [(await send({ a: "top", kind: "day", key: hi.key })).j.list.map(r => r.nick), q("SELECT nick FROM scores WHERE game = 'binggeul'").map(r => r.nick)];

    db.prepare("DELETE FROM bgruns").run(); db.prepare("DELETE FROM scores").run(); db.prepare("DELETE FROM profiles WHERE h = ?").run(ph4); db.prepare("DELETE FROM pscores WHERE h = ?").run(ph4); await prof(code, P); await send({ ...hi, nick: P, code }); await send({ ...lo, nick: Z }); }
  // 주간·끝없는 탑: 프로필이 있어야 저장
  const wk = mkrun("week", "casual"), en = mkrun("endless", "casual"), en2 = mkrun("endless", "dumb");
  T.weekAnon = await send({ ...wk, nick: A }); T.week = await send({ ...wk, nick: P, code }); T.weekWant = wk.run.score;
  T.endAnon = await send({ ...en, nick: A }); T.end = await send({ ...en, nick: P, code }); T.end2 = await send({ ...en2, nick: P2, code: code2 }, "2.2.2.2"); T.endWant = [en.run.score, en2.run.score];
  // 친구 링크: 그 점수와 똑같은 판의 입력만, 별명 없이. 7일 지난 판·주간 판·틀린 점수는 안 줌. 지난주 내 자리는 프로필이 있을 때만
  { const fr = async (score, key = hi.key, kind = "day") => { const r = await send({ a: "friend", kind, key, score }, "7.7.7.7"); return r.s !== 200 ? r.s : r.j.friend && [r.j.friend.score, S.finalScore(S.replay(r.j.friend.seed, r.j.friend.opts, r.j.friend.inputs)), "nick" in r.j.friend, "h" in r.j.friend]; };
    const last = async who => { const r = await send({ a: "last", kind: "week", key: wk.key, ...who }, "7.7.7.7"); return r.s === 200 ? r.j.last : r.s; }, t0 = now;
    T.friend = [await fr(T.hi), await fr(T.hi + 1), await fr("x"), await fr(wk.run.score, wk.key, "week"), await fr(T.hi, wk.key)];
    now = t0 + 7 * 864e5; T.friend.push(await fr(T.hi)); T.last = [await last({ nick: P, code }), await last({ nick: A }), await last({ nick: P2, code: code2 })];
    now = t0 + 8.6 * 864e5; T.friend.push(await fr(T.hi)); now = t0 - 864e5; T.friend.push(await fr(T.hi)); now = t0 + 30 * 864e5; T.last.push(await last({ nick: P, code })); now = t0; }
  // 테스터 '순위 제외' · 지운 프로필은 순위에 안 보이고, 되돌리면 다시 보임
  const top = async (kind) => (await send({ a: "top", kind, key: S.boardOf(kind).board })).j;
  db.exec("CREATE TABLE IF NOT EXISTS testers (h TEXT PRIMARY KEY, nick TEXT NOT NULL, t TEXT NOT NULL, hide INTEGER NOT NULL DEFAULT 0)");
  db.prepare("INSERT INTO testers (h, nick, t, hide) VALUES (?, ?, 'x', 0)").run(ph, P); T.tester = (await top("endless")).list.find(r => r.nick === P);
  db.exec("UPDATE testers SET hide = 1"); T.hidden = await top("endless"); T.hiddenDay = await top("day"); db.exec("DELETE FROM testers");
  db.prepare("DELETE FROM profiles WHERE h = ?").run(ph2); T.gone = await top("endless"); await prof(code2, P2); T.back = await top("endless");
  // 복구 코드를 새로 발급(admin.js reissueCode: ptrash 표시)하면 기록이 새 코드로 따라옴
  { const nc = "ZYXWVUTSRQPN", nh = await sha(nc + "|s");
    db.exec("CREATE TABLE IF NOT EXISTS ptrash (h TEXT PRIMARY KEY, day TEXT NOT NULL, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL)");
    db.prepare("UPDATE profiles SET h = ? WHERE h = ?").run(nh, ph2); db.prepare("INSERT INTO ptrash (h, day, nick, data, rev) VALUES (?, '2026-12-30', ?, '', -1)").run(ph2, nh.slice(0, 16));
    T.reissue = (await send({ a: "top", kind: "endless", key: S.boardOf("endless").board, code: nc, nick: P2 })).j;
    await srv.sweep(env.DB); T.reissueKept = q("SELECT COUNT(*) AS n FROM bgruns WHERE h = ?", nh)[0].n; }
  // 차단: 올라간 척만
  { const { ipKey } = await at("playground/functions/api/skyfb.js"); db.exec("CREATE TABLE IF NOT EXISTS bans (h TEXT PRIMARY KEY, nick TEXT, until TEXT NOT NULL, reason TEXT)");
    db.prepare("INSERT INTO bans (h, nick, until) VALUES (?, 'x', '2999-01-01')").run(await ipKey(env, "9.9.9.9"));
    const r = await send({ ...lo, nick: "신난 여우 8" }, "9.9.9.9"); T.ban = [r.s, r.j.saved, q("SELECT COUNT(*) AS n FROM bgruns WHERE nick = '신난 여우 8'")[0].n]; }
  // 같은 IP 에서 별명만 바꿔 도배: IPCAP 줄까지 · 하루 확인 횟수 넘으면 429(저장된 기록은 그대로)
  { let ok = 0, no = 0; for (let i = 0; i < 23; i++) { const r = await send({ ...edit(lo, c => { c.run.inputs = [[10 + i, 0, 0, 1, -1]]; }), nick: "빠른 수달 " + (20 + i) }, "3.3.3.3"); r.j.saved ? ok++ : no++; } T.cap = [ok, no, score.IPCAP]; }
  db.exec("UPDATE stries SET n = 9999 WHERE game = 'binggeul'"); const before = q("SELECT COUNT(*) AS n FROM bgruns")[0].n;
  T.limit = (await send({ ...hi, nick: Z })).s; T.limitKept = q("SELECT COUNT(*) AS n FROM bgruns")[0].n === before;
  // 자정을 넘겨 끝낸 판: 새벽 1시에 보내도 어제 순위(그 사람의 어제 줄)에 들어가고 오늘 순위는 비어 있음. 끝없는 탑은 며칠 뒤 프로필을 만들어도 올라감(rank.js 가 다시 보냄)
  db.exec("DELETE FROM stries"); now = mid + 3600e3;
  { const X = "졸린 부엉이 3", n0 = q("SELECT COUNT(*) AS n FROM bgruns WHERE board = ?", hi.key)[0].n, r = await send({ ...day.at(1), nick: X }, "7.7.7.7");
    T.midnight = [r.s, r.j.saved, q("SELECT COUNT(*) AS n FROM bgruns WHERE board = ?", hi.key)[0].n - n0, q("SELECT day FROM scores WHERE game = 'binggeul' AND nick = ?", X).map(x => x.day), (await top("day")).total]; }
  { const res = { ...en.run, key: en.key, stage: Math.floor(en.run.score / 1e5), combos: 1, secs: 1, win: false }; let pc = null, calls = 0;   // 사이트 창구(games/binggeul/game.js)와 같은 뜻의 흉내
    globalThis.parent = { bgRank: { top: async (kind, key) => (await send({ a: "top", kind, key }, "8.8.8.8")).j, submit: async (run, key) => { calls++; const r = await send({ a: "run", kind: run.kind, key, run, nick: "꼼꼼한 거북이 5", code: pc }, "8.8.8.8"); return r.s === 400 || r.s === 409 ? { reject: true } : r.s === 429 ? { limit: true } : { ...r.j, saved: !!r.j.saved && !r.j.anon }; } } };
    db.prepare("DELETE FROM bgruns WHERE h = ?").run(ph);   // 같은 입력을 먼저 올린 사람이 없게
    const first = R.saveLocal(res), low = R.saveLocal({ ...res, score: res.score - 5 }), a = await R.submit(res), up = w => kv["bg_up_" + en.key + "|" + w] !== undefined, p1 = up("");
    now += 5 * 864e5; const nc = "BCDFGHJKLMNP", nh = await prof(nc, "🐢 꼼꼼이"); pc = nc; const sent = await R.resend(), row = q("SELECT score, anon FROM bgruns WHERE board = 'all' AND h = ?", nh), p2 = up("") || up("me"), again = await R.resend();
    T.later = { first: [first.isNew, low.isNew, low.best.score === res.score], anon: [a.saved, a.need, p1], sent, row, want: res.score, p2, again, calls, ghost: R.ghostFor(en.key, en.run.seed)?.score === res.score, wrongSeed: R.ghostFor(en.key, 1) };
    // 한 기기 두 사람: 끊긴 채 끝낸 판도 각자 이름으로만 올라감
    { const kv0 = { ...kv }, W = globalThis.parent.bgRank, keep = { ...W }, got = []; let me = "a", on = true; W.who = () => me; W.submit = async r => { if (!on) return null; got.push(me + (r.score - res.score)); return { saved: true }; };
      const play = async d => { const x = { ...res, score: res.score + d }; const l = R.saveLocal(x); await R.submit(x); return l.kept; };
      await play(100); me = "b"; await play(-5); on = false; const k = await play(-3); on = true; await R.resend(); me = "a"; on = false; await play(200); me = "b"; on = true; await play(-2); await R.resend(); me = "a"; await R.resend();
      on = false; await play(-9); const set = globalThis.localStorage.setItem; globalThis.localStorage.setItem = () => { throw 1; }; on = true; got.push("/"); await play(300); globalThis.localStorage.setItem = set; await R.resend();   // 저장이 막혀도 더 좋은 이번 판을 보냄
      T.sibling = [got.join(" "), k, Object.keys(kv).some(x => x.startsWith("bg_up_"))]; delete W.who; W.submit = keep.submit; for (const x in kv) delete kv[x]; Object.assign(kv, kv0); }
    now += 5 * 864e5; R.saveLocal({ ...res, key: S.boardOf("endless").board, score: 1 }); T.later.tidy = [kv["bg_best_" + en.key] === undefined, JSON.parse(kv["bg_ever_endless"]).score === res.score];
    { const sv = { ...kv }, k = S.boardOf("day").board; Object.assign(kv, { bg_days: "5", bg_rib: "7", ["bg_best_" + k]: "{}", bg_ever_day: "[]", bg_top: '"x"' }); const w = R.dayLog(k, 3), r = R.saveLocal({ kind: "day", key: k, seed: 1, opts: {}, stage: 3, score: 300001, combos: 1, secs: 1, win: false, inputs: [] });
      const n = [[w.n, w.ribbons], r.isNew, JSON.parse(kv["bg_best_" + k]).score === 300001]; Object.assign(kv, { bg_rib: "7", bg_top: "{}", bg_ever_day: "3" }); T.broken = [...n, R.ribbons(), R.everBest(), R.ever("day")]; for (const x in kv) delete kv[x]; Object.assign(kv, sv); }
    delete globalThis.parent; db.prepare("DELETE FROM bgruns WHERE h = ?").run(nh); await send({ ...en, nick: P, code }); now = mid + 3600e3; await send({ ...en, nick: P, code }); }
  // 한 주 도장: 한 주에 사흘이면 리본 하나, 같은 주에 더 와도 그대로, 다음 주에 다시 셈. 빠져도 받은 리본은 남음. 주가 달을 넘어가도 같은 주
  { const D = (k, st = 5) => { const r = R.dayLog(k, st); return [r.n, r.left, r.got, r.ribbons, r.yesterday]; };
    T.week3 = [D("d20261228.1", 7), D("d20261228.1", 3), D("d20261230.1"), D("d20270102.1"), D("d20270103.1"), D("d20270104.1"), D("d20270112.1")]; T.weekOther = R.dayLog("all", 5); }
  // 저장 공간이 꽉 차 프로필로 못 옮기면 이 기기의 리본을 지우지 않는다. 지난주 자리는 못 물어봤으면 다음에 다시 묻는다
  { const sv = { ...kv }; for (const x in kv) delete kv[x]; let mem = null, disk = null, full = true, net = null, asked = 0;
    globalThis.parent = { bgRank: { who: () => "a", bag: b => { if (b) { mem = b; if (!full) disk = b; } return mem; }, kept: () => disk, last: async () => { asked++; return net; } } };
    Object.assign(kv, { bg_rib: JSON.stringify({ n: 2, wk: 20261221 }), bg_days: JSON.stringify({ 20261228: 7 }) });
    const a = [R.ribbons(), "bg_rib" in kv]; full = false; const b = [R.ribbons(), "bg_rib" in kv, disk && disk.n];
    const l0 = await R.lastWeek(); net = { rank: 3, total: 9 }; const l1 = await R.lastWeek(), l2 = await R.lastWeek(); T.fullDisk = [a, b]; T.lastRetry = [l0, l1, l2, asked];
    delete globalThis.parent; for (const x in kv) delete kv[x]; Object.assign(kv, sv); }
  // 다음 날 낮: 어제 판은 안 받음, 끝없는 탑 전체 기록은 남고 1위 따라 보기는 오늘 씨앗만
  now = mid + 12 * 3600e3; T.late = (await send({ ...hi, nick: Z })).s; T.nextEnd = await top("endless"); T.nextDay = await top("day");
  // 한참 뒤 정리: 날짜 판·주간 판은 지워지고 전체 기록은 남음. 지운 지 30일 지나 비워진 프로필의 줄은 사라짐
  now += 60 * 864e5; await srv.sweep(env.DB); T.swept = q("SELECT DISTINCT board FROM bgruns").map(r => r.board); const n0 = q("SELECT COUNT(*) AS n FROM bgruns")[0].n;
  db.prepare("INSERT INTO ptrash (h, day, nick, data, rev) VALUES (?, '2026-12-30', '', '', 3)").run(ph); await srv.sweep(env.DB); T.purged = n0 - q("SELECT COUNT(*) AS n FROM bgruns")[0].n;
  T.inp = inp; out.T = T;
}
process.stdout.write(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class BinggeulTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "--input-type=module", "-e", MAIN_JS, str(ROOT)], capture_output=True, text=True, timeout=240)
        if r.returncode:
            raise AssertionError(r.stderr[-3000:])
        cls.m = json.loads(r.stdout)

    def server(self):
        if not self.m["sqlite"]:
            self.skipTest("node:sqlite 없음(node 22.5 이상에서 돎)")
        return self.m["T"]

    def test_replay_equals_live(self):
        for over, live, twice, tick, kills, combos, n, ok in self.m["same"]:
            self.assertTrue(over and live and twice and tick and kills and combos and ok)
            self.assertGreater(n, 5)

    def test_board_seed_and_option_rules(self):
        b = self.m["boards"]
        r = f".{b['rules']}"  # 이름 뒤 숫자 = 규칙 판(sim.js RULES)
        self.assertEqual([x["board"] for x in b["day"]], ["d20261230" + r, "d20261231" + r])
        self.assertEqual([x["seed"] for x in b["day"]], [20261230, 20261231])
        self.assertEqual(b["day"][0]["opts"], {"mod": "none", "endless": False})
        self.assertEqual([x["board"] for x in b["week"]], ["w20261228" + r, "w20270104" + r])
        self.assertNotEqual(b["week"][0]["seed"], b["week"][1]["seed"])
        self.assertNotEqual(b["week"][0]["opts"]["mod"], b["week"][1]["opts"]["mod"])
        self.assertEqual((b["endless"]["board"], b["endless"]["list"], b["endless"]["seed"], b["endless"]["opts"]["endless"]), ("e20261231" + r, "all", 320261231, True))
        self.assertIsNone(b["none"])
        self.assertTrue(self.m["mods"])

    def test_board_name_opens_only_live_and_just_closed_boards(self):
        a = self.m["boardAt"]
        self.assertEqual({k for k, v in a.items() if v is True}, {"now", "late", "early", "week", "endless", "same"})
        self.assertEqual({k for k, v in a.items() if v is None}, {"closed", "soon", "weekClosed", "weekMid", "endlessClosed", "old", "noRule", "noDate", "junk"})

    def test_server_rejects_bad_runs(self):
        t = self.server()
        self.assertEqual({k: v for k, v in t["bad"].items() if v != 400}, {})
        self.assertEqual((t["badJson"], t["big"]), (400, 413))
        self.assertEqual(t["afterBad"], [0, 0])
        self.assertFalse(t["unfinished"])
        self.assertEqual(t["direct"], 400)  # /api/score 로는 못 올림
        self.assertEqual(t["late"], 400)    # 어제 판(새벽 2시가 지난 뒤)

    def test_server_stores_its_own_score_and_keeps_best(self):
        t = self.server()
        self.assertEqual(t["empty"]["j"], {"list": [], "total": 0})  # 가짜 기록 없음
        self.assertEqual(t["lie"]["s"], 200)
        self.assertEqual(t["lieRow"], [{"score": t["lo"], "anon": 1}])
        self.assertLess(t["lo"], t["hi"])
        self.assertEqual([r["score"] for r in t["upRow"]], [t["hi"]])
        self.assertTrue(t["down"]["j"]["saved"])
        self.assertEqual(t["siteRow"], [{"nick": "빠른 수달 12", "score": t["hi"]}])
        self.assertEqual(t["ghost"], [True, True, True])
        self.assertEqual((t["other"]["j"]["rank"], t["other"]["j"]["total"]), (2, 2))
        self.assertEqual([r["me"] for r in t["otherTop"]["j"]["list"]], [False, True])
        self.assertFalse(t["otherTop"]["j"]["ghost"]["me"])
        rv = t["otherTop"]["j"]["rival"]                         # 2등에게는 바로 위 1등이 상대로
        self.assertEqual((rv["rank"], rv["score"], bool(rv["inputs"])), (1, t["hi"], True))
        self.assertEqual(t["next"], [[2, t["lo"], True], [1, t["hi"], True], None, 400])   # 넘을 때마다 그 위 사람, 1위까지 넘으면 없음
        self.assertNotIn("rival", t["down"]["j"])                # 1등은 위에 아무도 없음(내 최고 판과 견줌)
        self.assertFalse(t["leak"])
        self.assertEqual([r["score"] for r in t["siteTop"]], [t["hi"], t["lo"]])

    def test_record_made_before_profile_moves_to_profile(self):
        t = self.server()
        self.assertTrue(t["up"]["j"]["anon"])
        self.assertTrue(t["claim"]["j"]["saved"])
        self.assertNotIn("anon", t["claim"]["j"])
        self.assertEqual([(r["nick"], r["anon"]) for r in t["claimRows"]], [("🐱 섬지기", 0), ("졸린 고래 77", 1)])
        self.assertEqual([r["nick"] for r in t["claimSite"]], ["🐱 섬지기", "졸린 고래 77"])
        self.assertEqual(t["p7"], [{"nick": "🐱 섬지기", "score": t["hi"]}])
        self.assertEqual((t["again"]["j"]["saved"], t["againN"]), (True, 1))
        self.assertEqual((t["copy"]["s"], t["copyN"]), (409, 0))

    def test_copied_runs_are_refused_and_owner_keeps_record(self):
        t = self.server()
        self.assertEqual(t["copies"], [409, 409])
        self.assertEqual(t["guard"], [200, 409, 200, [{"nick": "🐱 섬지기", "anon": 0}], ["🐱 섬지기"]])
        self.assertEqual(t["remade"], [200, ["🐰 새봄이"], ["🐰 새봄이"]])
        self.assertEqual(t["swap"], 409)
        self.assertEqual(t["held"], [200, 200, 200, 200])        # 정직한 기록은 거절하지 않음
        self.assertEqual(t["oneRow"], [["🐰 새봄이"], ["🐰 새봄이"]])
        self.assertTrue(t["traceN"])
        self.assertFalse(t["leak2"])
        self.assertEqual(t["different"], 0)                      # 서로 다른 판을 베낀 판으로 보지 않음

    def test_broken_storage_does_not_stop_the_end_screen(self):
        t = self.server()["broken"]
        self.assertEqual(t, [[1, 0], True, True, 0, 0, None])
        self.assertEqual(self.server()["sibling"], ["a100 b-5 b-3 b-2 a200 / a300", True, False])

    def test_run_finished_after_midnight_counts_for_its_own_day(self):
        self.assertEqual(self.server()["midnight"], [200, True, 1, ["2026-12-30"], 0])

    def test_device_keeps_record_until_profile_exists(self):
        t = self.server()["later"]
        self.assertEqual(t["first"], [True, False, True])        # 낮은 기록은 기기 최고를 못 바꿈
        self.assertEqual(t["anon"], [False, "profile", True])     # 프로필이 없으면 '올릴 것'으로 남음
        self.assertTrue(t["sent"])                               # 5일 뒤 프로필을 만들면 저절로 다시 보냄
        self.assertEqual(t["row"], [{"score": t["want"], "anon": 0}])
        self.assertEqual((t["p2"], t["again"], t["calls"]), (False, False, 2))   # 한 번 올라가면 다시 안 보냄
        self.assertTrue(t["ghost"])
        self.assertIsNone(t["wrongSeed"])
        self.assertEqual(t["tidy"], [True, True])                # 닫힌 판의 입력은 지우고 전체 최고는 남김

    def test_week_stamps_give_one_ribbon_and_never_take_it_back(self):
        t = self.server()
        # [이번 주 온 날, 남은 날, 방금 받음, 리본 수, 어제 단계]
        self.assertEqual(t["week3"], [[1, 2, False, 0, 0], [1, 2, False, 0, 0], [2, 1, False, 0, 0], [3, 0, True, 1, 0],
                                      [4, 0, False, 1, 5], [1, 2, False, 1, 5], [1, 2, False, 1, 0]])
        self.assertIsNone(t["weekOther"])                        # 날짜 판만 셈

    def test_full_storage_and_offline_lose_nothing(self):
        t = self.server()
        self.assertEqual(t["fullDisk"], [[2, True], [2, False, 2]])
        self.assertEqual(t["lastRetry"], [None, {"rank": 3, "total": 9}, {"rank": 3, "total": 9}, 2])

    def test_week_and_endless_need_profile(self):
        t = self.server()
        for k in ("weekAnon", "endAnon"):
            self.assertEqual((t[k]["j"]["saved"], t[k]["j"]["need"], t[k]["j"]["total"]), (False, "profile", 0))
            self.assertEqual(t[k]["j"]["would"], 1)              # 아무도 없으면 1위 자리
        self.assertEqual([r["score"] for r in t["week"]["j"]["list"]], [t["weekWant"]])
        self.assertEqual(sorted(r["score"] for r in t["end2"]["j"]["list"]), sorted(t["endWant"]))
        # 다음 날에도 전체 기간 최고는 남고, 따라 보기는 오늘 씨앗이 없으니 비어 있음
        self.assertEqual(t["nextEnd"]["total"], 2)
        self.assertNotIn("ghost", t["nextEnd"])
        self.assertEqual(t["nextDay"], {"list": [], "total": 0})

    def test_hide_delete_reissue_ban_and_limits(self):
        t = self.server()
        self.assertEqual(t["tester"]["t"], 1)
        self.assertEqual([r["nick"] for r in t["hidden"]["list"]], ["🐶 밤톨이"])
        self.assertNotIn("🐱 섬지기", [r["nick"] for r in t["hiddenDay"]["list"]])
        self.assertNotEqual(t["hiddenDay"]["ghost"]["nick"], "🐱 섬지기")
        self.assertEqual((t["gone"]["total"], t["back"]["total"]), (1, 2))
        self.assertEqual([r["me"] for r in t["reissue"]["list"] if r["nick"] == "🐶 밤톨이"], [True])
        self.assertGreater(t["reissueKept"], 0)
        self.assertEqual(t["ban"], [200, True, 0])
        ok, no, cap = t["cap"]
        self.assertEqual((ok, no), (cap, 23 - cap))
        self.assertEqual((t["limit"], t["limitKept"]), (429, True))
        self.assertEqual(t["swept"], ["all"])
        self.assertEqual(t["purged"], 1)

    def test_tables_same_in_schema_and_function(self):
        src = (PG / "functions/api/bgrun.js").read_text(encoding="utf-8")
        ddl = re.search(r"CREATE TABLE IF NOT EXISTS bgruns \([^\"]+\)", src)[0]
        self.assertIn(ddl + ";", (PG / "schema.sql").read_text(encoding="utf-8"))

    def test_friend_link_and_last_week_are_read_only(self):
        t = self.m["T"]
        hi = t["hi"]
        self.assertEqual(t["friend"], [[hi, hi, False, False], None, 400, 400, 400, [hi, hi, False, False], 400, 400])
        self.assertEqual(t["last"], [{"score": t["weekWant"], "rank": 1, "total": 1}, None, None, 400])

    def test_ribbon_bag_merges_same_way_on_device_and_server(self):
        b = load_build()
        pairs = [[None, None], [{"n": 2, "wk": 20261221, "d": {"20261228": 12}}, None], [None, {"n": 1, "wk": 20261221, "d": {}}],
                 [{"n": 2, "wk": 20261221, "d": {"20261228": 12, "20261229": 3}}, {"n": 1, "wk": 20261228, "d": {"20261228": 9, "20261230": 0.5, "20261231": 7}}],
                 [{"n": 3, "wk": 20261228, "d": {str(20261201 + i): i + 1 for i in range(18)}}, {"n": 3, "wk": 20261214, "d": {str(20261212 + i): 2 for i in range(18)}}],
                 [{"n": 3, "wk": 20261214, "w": [20261207, 20261214], "d": {}}, {"n": 2, "wk": 20261221, "w": [20261207, 20261221], "d": {}}],
                 [{"n": 105, "wk": 20270106, "w": [20270002 + i for i in range(104)], "d": {}}, {"n": 104, "wk": 20270105, "w": [20270001 + i for i in range(104)], "d": {}}]]
        js = PRE + b.BONUS_JS + b.PROFILE_JS + """
import(process.argv[1]).then(S=>{const P=JSON.parse(process.argv[2]),o=[];for(const [a,c] of P){const A=a&&S.cleanBg(a),C=c&&S.cleanBg(c),x=S.mergeBg(A,C),y=S.mergeBg(C,A),d=Profile.mergeAll(Object.assign({coins:1},A&&{bg:A}),Object.assign({coins:1},C&&{bg:C}),{coins:1}).bg;o.push([x||null,y||null,d||null])}
o.push(S.cleanBg({n:-1,wk:5,d:{"20261228":1e9,x:3,"20261229":"7"}}),S.cleanBg([1])||null);console.log(JSON.stringify(o))})"""
        r = subprocess.run(["node", "-e", js, (PG / "functions/api/profile.js").as_uri(), json.dumps(pairs)], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        for i, (x, y, d) in enumerate(o[:-2]):
            self.assertEqual(x, y, i)
            self.assertEqual(x, d, i)
        self.assertEqual((o[3][0]["n"], o[3][0]["wk"], o[3][0]["d"]["20261228"], len(o[4][0]["d"])), (2, 20261228, 12, 21))
        self.assertEqual(o[-2:], [{"n": 0, "wk": 0, "d": {"20261228": 999}, "w": []}, None])
        self.assertEqual((o[5][0]["n"], o[5][0]["w"]), (4, [20261207, 20261214, 20261221]), "다른 주에 받은 리본은 합치면 다 남는다")
        self.assertEqual((o[6][0]["n"], len(o[6][0]["w"])), (105, 104), "주 목록이 꽉 차 잘려도 합칠 때마다 늘지 않는다")
        rules = re.search(r"RULES = (\d+);", (PG / "static/binggeul-app/sim.js").read_text(encoding="utf-8")).group(1)
        self.assertIn(f"/\\.{rules}$/.test(FR.key)", (PG / "games/binggeul/game.js").read_text(encoding="utf-8"), "규칙 번호를 올리면 게임 페이지의 친구 글도 같이")

    def test_rules_two_fixes(self):
        js = """
const S = await import(process.argv[1]); const o = {};
const seen = mod => { const G = S.newGame(5, { mod }), c = new Set(); for (let i = 0; i < 60 * 40; i++) { G.t = i / 60; for (const [type, id] of [["boss3", 1], ["fickle", 2], ["fickle", 3]]) c.add(S.weakOf(G, { type, id })); } return [...c].sort().join(); };
o.noblue = seen("noblue"); o.all = seen("none");
// 줄 빛 안에서 쌍둥이 왕을 한 방에 잡으면, 갈라져 나온 둘은 그 한 방에는 다치지 않는다
const G = S.newGame(5, { mod: "none" }); G.nextWaveAt = Infinity; G.gauge = 1; let s = 0; const m0 = S.lineAngle(0); const { pathAt, angDiff } = await import(process.argv[2]);
for (let q = 8; q < 60; q += 0.1) if (Math.abs(angDiff(pathAt(q).a, m0)) < 0.03) { s = q; break; }
G.wave = 1; G.rot[1] = 0; const j = [0, 1, 2].map(() => 0); for (const k of [0, 1, 2]) G.slots[k] = Array(6).fill(null); G.slots[0][0] = { c: "red", lv: 0, xp: 0, cd: 99, shot: 0, cheer: 0, buff: 0 }; G.slots[1][0] = { ...G.slots[0][0] };
const P = pathAt(s); G.mobs.push({ id: 900, wv: 1, type: "split", s, hp: 1, max: 46, spd: 0, slowT: 0, slow: 0, stunT: 9, burn: 0, color: null, hpMul: 1, hit: 0, bossN: 0, carry: 0, shell: false, x: P.x, y: P.y, z: P.z, a: P.a, out: false });
let hits = -1; for (let i = 0; i < 90 && hits < 0; i++) { S.step(G); for (const e of G.ev) if (e.e === "combo") hits = e.hits; G.ev.length = 0; }
const kids = G.mobs.filter(m => m.id !== 900 && m.type === "plain"); o.hits = hits; o.kids = kids.map(m => [m.dead || false, m.hp >= m.max]); console.log(JSON.stringify(o));
"""
        r = subprocess.run(["node", "--input-type=module", "-e", js, (PG / "static/binggeul-app/sim.js").as_uri(), (PG / "static/binggeul-app/geo.js").as_uri()], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["noblue"], "green,red,yellow", "펭귄이 없는 주에는 파란 약점이 안 나옴")
        self.assertEqual(o["all"], "blue,green,red,yellow")
        self.assertEqual((o["hits"], o["kids"]), (1, [[False, True], [False, True]]), "갈라져 나온 둘은 같은 한 방에 안 맞음")

    def test_week_kings_and_roads(self):
        """주간 리그의 왕 셋과 길 셋: 약속한 규칙(막는 동안 덜 아픔, 합동에 나팔이 멎음, 굴 속은 안 맞음, 웅덩이는 느림)"""
        js = """
const S = await import(process.argv[1]); const { pathAt } = await import(process.argv[2]); const o = {};
const at = (mod, type, s, more = {}) => { const G = S.newGame(5, { mod }), D = S.MOB[type], P = pathAt(s); G.nextWaveAt = Infinity; G.wave = 1; for (const k of [0, 1, 2]) G.slots[k] = Array(6).fill(null);
  G.mobs.push(Object.assign({ id: 900, wv: 1, type, s, ct: 0, mute: 0, hp: 1e6, max: 1e6, spd: D.spd, slowT: 0, slow: 0, stunT: 0, burn: 0, color: null, hpMul: 1, hit: 0, bossN: 0, carry: 0, shell: false, x: P.x, y: P.y, z: P.z, a: P.a, out: false }, more)); return G; };
const m = G => G.mobs.find(x => x.id === 900), run = (G, t, f) => { for (let i = 0; i < t * 60; i++) { S.step(G); if (f) f(G); G.ev.length = 0; } };
// 우산 왕: 펴고 있을 때만 막음. 용수철 왕: 뛰는 동안만 막음, 웅크리면 제자리
{ const G = at("none+umb", "umb", 20), g = []; run(G, 6.2, G => g.push(S.guarding(m(G)))); o.umb = [g[60], g[60 * 4], g[60 * 3], g[60 * 3 + 30]]; }
{ const G = at("none+hop", "hop", 20); const p = []; run(G, 5.3, G => p.push([m(G).s, S.guarding(m(G))])); o.hop = [p[90][0] === p[10][0], p[60 * 2 + 20][1], p[p.length - 1][0] > 21]; }
// 나팔 왕: 불 때마다 꼬마 둘, 입이 막힌 동안은 안 부름
{ const G = at("none+horn", "horn", 20); let n = 0; run(G, 4.6, G => { n += G.ev.filter(e => e.e === "horn").length; }); o.horn = [n, G.mobs.length - 1]; const H = at("none+horn", "horn", 20, { mute: 6 }); let q = 0; run(H, 5.5, H => { q += H.ev.filter(e => e.e === "horn").length; }); o.mute = q; }
// 굴길: 굴 속에서는 숨고, 나오면 보임. 웅덩이: 같은 시간에 덜 감
const Z = S.modOf("mole+umb").zones; o.mole = Z.map(z => { const G = at("mole+umb", "plain", (z[0] + z[1]) / 2), H = at("mole+umb", "plain", z[1] + 0.3); return [S.hidden(G, m(G)), S.hidden(H, m(H))]; });
{ const z = S.modOf("sticky+umb").zones[0], s0 = z[0] + 0.1, d = mod => { const G = at(mod, "plain", s0); run(G, 0.4); return m(G).s - s0; }; o.sticky = d("sticky+umb") / d("none"); }
// 왕 자리마다 그 주의 왕, 다른 탑은 원래 왕. 모든 짝에 이름과 설명이 있음
const kings = (mod, n) => S.makeWave(n, S.rng(3), S.modOf(mod)).map(x => x.type); o.kings = [kings("rush+horn", 5).includes("horn"), kings("none", 5).includes("boss"), kings("none", 5).includes("horn")];
o.names = S.WEEK_MODS.every(a => S.modOf(a).name && S.modOf(a).desc) && S.WEEK_KINGS.every(k => S.KINGS[k].name && S.KINGS[k].desc);
console.log(JSON.stringify(o));
"""
        r = subprocess.run(["node", "--input-type=module", "-e", js, (PG / "static/binggeul-app/sim.js").as_uri(), (PG / "static/binggeul-app/geo.js").as_uri()], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["umb"], [False, True, False, True], "우산은 3.2초 접고 3초 폄")
        self.assertEqual(o["hop"], [True, True, True])
        self.assertEqual((o["horn"], o["mute"]), ([1, 2], 0))
        self.assertEqual(o["mole"], [[True, False], [True, False]])
        self.assertTrue(0.4 < o["sticky"] < 0.7, o["sticky"])
        self.assertEqual(o["kings"], [True, True, False])
        say = re.search(r"const kingSay = .*", (PG / "static/binggeul-app/main.js").read_text(encoding="utf-8")).group(0)
        self.assertLess(say.index("SIM.hidden(G, m)"), say.index("지금!"), "굴 속에 있는 왕에게 '지금!'이라고 하지 않음")
        self.assertTrue(o["names"])

    def test_run_length_counter(self):
        """판 길이 세기(functions/api/bglen.js): 갈래별 숫자만 쌓이고, 이상한 값·봇·다른 사이트는 버린다"""
        js = """
let D; try { ({ DatabaseSync: D } = await import("node:sqlite")); } catch { console.log("null"); process.exit(0); }
const A = await import(process.argv[1]), db = new D(":memory:"), mk = (q, a) => ({ bind: (...x) => mk(q, x), run: async () => db.prepare(q).run(...a) }), env = { DB: { prepare: q => mk(q, []) } };
const UA = "Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile", go = async (q, h = {}) => (await A.onRequestPost({ request: new Request("https://5raksil.com/api/bglen?" + q, { method: "POST", headers: { "user-agent": UA, origin: "https://5raksil.com", "cf-connecting-ip": "1.2.3.4", ...h } }), env })).status;
const st = [await go("k=d&e=over&n=1&s=7&t=100"), await go("k=d&e=over&n=1&s=7&t=140"), await go("k=w&e=quit&n=6&s=2&t=99999")];
for (const q of ["k=x&e=over&n=1&s=7&t=9", "k=d&e=lost&n=1&s=7&t=9", "k=d&e=over&n=4&s=7&t=9", "k=d&e=over&n=1&s=0&t=9", "k=d&e=over&n=1&s=999&t=9", "k=d&e=over&n=1&s=-3&t=9", "k=d&e=over&n=1&s=7&t=0", "k=d&e=over&n=1&s=7", ""]) await go(q);
await go("k=d&e=over&n=1&s=7&t=9", { origin: "https://other.site" }); await go("k=d&e=over&n=1&s=7&t=9", { "user-agent": "HeadlessChrome/140 Mozilla/5.0" });
const rows = db.prepare("SELECT kind, nth, how, stage, n, secs FROM bglen ORDER BY kind").all().map(r => Object.values(r)), cols = db.prepare("PRAGMA table_info(bglen)").all().map(c => c.name);
db.prepare("UPDATE bglen SET n = ?").run(A.CAP); await go("k=d&e=over&n=1&s=7&t=100"); const cap = db.prepare("SELECT n, secs FROM bglen WHERE kind = 'd'").get();
console.log(JSON.stringify({ st, rows, cols, cap: [cap.n === A.CAP, cap.secs] }));
"""
        r = subprocess.run(["node", "--input-type=module", "-e", js, (PG / "functions/api/bglen.js").as_uri()], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        if o is None:
            self.skipTest("node:sqlite 없음")
        self.assertEqual(o["st"], [204, 204, 204])
        self.assertEqual(o["rows"], [["d", 1, "over", 7, 2, 240], ["w", 6, "quit", 2, 1, 3600]])
        self.assertEqual(o["cols"], ["day", "kind", "nth", "how", "stage", "n", "secs"], "사람을 알아볼 칸이 없어야 함")
        self.assertEqual(o["cap"], [True, 240])

    def test_hud_pictures(self):
        app = PG / "static/binggeul-app"
        used = set(re.findall(r"url\((ui/[a-z_]+\.webp)\)", (app / "ui.css").read_text(encoding="utf-8")))
        self.assertEqual(used, {f"ui/{p.name}" for p in (app / "ui").glob("*.webp")}, "쓰는 그림과 있는 그림이 같아야 함")
        self.assertLess(sum(p.stat().st_size for p in (app / "ui").glob("*.webp")), 90000)

    def test_outfits_in_shop(self):
        b = load_build()
        ds = [d for d in b.DESIGNS if d["g"] == "binggeul"]
        self.assertEqual({d["id"]: d["p"] for d in ds}, {"jang": 5, "book": 8, "knit": 11, "jagae": 50})
        self.assertEqual([d["id"] for d in ds if d.get("leg")], ["jagae"])
        skins = (PG / "static/binggeul-app/skins.js").read_text(encoding="utf-8")
        ui = (PG / "static/binggeul-app/ui.js").read_text(encoding="utf-8")
        for d in ds:
            self.assertRegex(skins, rf"\b{d['id']}\b", "모형이 있어야 해요")
            self.assertIn(f"{d['id']}: '", ui, "옷 고르기 화면의 한 줄 소개")
        for i in ["base"] + [d["id"] for d in ds]:
            p = PG / "static/img/shop" / f"binggeul-d-{i}.webp"
            self.assertLess(p.stat().st_size, 40000, p.name)
            self.assertEqual(p.read_bytes()[8:12], b"WEBP", p.name)
        self.assertEqual(b.ACH["bg5"][1], 3)
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            b.build(d)
            page = (d / "games/binggeul.html").read_text(encoding="utf-8")
            self.assertIn('"id": "jagae"', page)
            self.assertIn("noindex", page, "game.js 는 noindex 인 동안 친구에게 보내기를 숨겨요")
            self.assertNotIn('"g": "binggeul"', (d / "bonus.html").read_text(encoding="utf-8"), "테스터 전용 게임의 옷은 전체 상점에 안 나와요")

    def test_page_and_dev_files(self):
        js = (PG / "games/binggeul/game.js").read_text(encoding="utf-8")
        for s in ("window.bgRank=", "window.__pgBusy=", "Bonus.played('binggeul')", "nrTester()"):
            self.assertIn(s, js)
        # '오늘의 다른 도전' 목록: 지금 열려 있고 순위가 있는 게임만, 이름도 그 게임과 같게
        other = json.loads(re.search(r"window\.bgOther=(\[\[.+?\]\])\.map", js)[1].replace("'", '"'))
        self.assertGreater(len(other), 6)
        for slug, name in other:
            meta = json.loads((PG / "games" / slug / "meta.json").read_text(encoding="utf-8"))
            self.assertEqual((meta["name"], bool(meta.get("ranked")), bool(meta.get("hidden") or meta.get("down"))), (name, True, False), slug)
        self.assertNotIn("submitScore", js)  # 확인 안 된 점수를 보내는 길은 쓰지 않는다
        self.assertTrue(json.loads((PG / "games/binggeul/meta.json").read_text(encoding="utf-8"))["hidden"])

    def test_blocked_stats_script_does_not_cover_game(self):
        # 12/29: Cloudflare 가 끼우는 통계 스크립트를 광고 차단기가 막으면 '불러오다가 멈췄어요'가 멀쩡한 게임을 가렸다
        html = (PG / "static/binggeul-app/index.html").read_text(encoding="utf-8")
        line = next(x for x in html.splitlines() if x.startswith("addEventListener('error'"))
        code = """let h,n=0;const window={__load:{fail(){n++}}},location={origin:'https://5raksil.com'},addEventListener=(t,f)=>{h=f};
%s
const hit=e=>{n=0;h(e);return n},s=src=>({target:{tagName:'SCRIPT',src}});
console.log(JSON.stringify([hit(s('https://static.cloudflareinsights.com/beacon.min.js')),hit({message:'x',filename:'chrome-extension://a/b.js'}),hit({message:'Script error.',filename:''}),
hit(s('https://5raksil.com/binggeul-app/main.js')),hit({message:'x',filename:'https://5raksil.com/binggeul-app/sim.js'})]))""" % line
        out = subprocess.run(["node", "-e", code], capture_output=True, text=True, timeout=30)
        self.assertEqual(json.loads(out.stdout or "null"), [0, 0, 0, 1, 1], out.stderr)


if __name__ == "__main__":
    unittest.main()
