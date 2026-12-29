"""에잇섬 기록 보호·게시판·텔레그램(2026-12-24 BK '기록을 최우선으로 보호해야 돼', 'Q&A 등 게시판 운영 철저히'):
profile.js·board.js·admin.js·tg.js·tgpush.js 를 진짜 SQLite 로 만든 가짜 D1 위에서 돌린다. 기준 docs/EIGHTSOME_PROGRESS.md 7·8장."""
import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "playground"))
import build  # noqa: E402

JS = r"""
const { DatabaseSync } = await import("node:sqlite");
const raw = new DatabaseSync(":memory:");
const norm = (v) => v.map((x) => (x === undefined ? null : typeof x === "boolean" ? (x ? 1 : 0) : x));
function stmt(sql, args = []) {
  return { sql, args, bind(...v) { return stmt(sql, norm(v)); },
    async first() { const r = raw.prepare(sql).get(...args); return r ? { ...r } : null; },
    async all() { return { results: raw.prepare(sql).all(...args).map((r) => ({ ...r })) }; },
    async run() { const r = raw.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; } };
}
const DB = { prepare: (s) => stmt(s), async batch(l) { const o = []; for (const s of l) o.push(await s.run()); return o; } };
const env = { DB, VOTE_SALT: "salt", ADMIN_KEY: "admin-key-123456", PJS: (await import("node:fs")).readFileSync(0, "utf8") };
const U = process.argv.slice(1);
const [prof, board, admin, tg, push] = await Promise.all(U.map((u) => import(u)));
const call = async (mod, b, ip = "1.1.1.1", hdr = {}) => {
  const r = await mod.onRequestPost({ request: new Request("https://x/api", { method: "POST", headers: { "cf-connecting-ip": ip, "content-type": "application/json", ...hdr }, body: JSON.stringify(b) }), env });
  return { st: r.status, j: await r.json(), ck: r.headers.getSetCookie() };
};
const P = (b, ip, h) => call(prof, b, ip, h), B = (b, ip) => call(board, b, ip), A = (b) => call(admin, b, "9.9.9.9", { "x-admin-key": env.ADMIN_KEY });
const q = (s, ...a) => raw.prepare(s).get(...a), day = (n) => new Date(Date.now() + 9 * 36e5 - n * 864e5).toISOString().slice(0, 10);
const isle = (xp, lv, x = {}) => ({ v: 1, xp, lv, m: 5, w: 1, st: 0, t3: 0, eq: {}, d: 20261224, dw: 0, t: Date.now(), ...x });
const out = {};
// ── 기록 ──
const n = await P({ a: "new", nick: "🎮 갯바람", data: { coins: 3, isle: isle(900, 4) } }), code = n.j.code;
out.newCk = n.ck.find((c) => c.startsWith("nrk="));
const h = q("SELECT h FROM profiles").h;
raw.prepare("UPDATE profiles SET updated = ?").run(day(1));
await P({ a: "put", code, nick: "🎮 갯바람", data: { coins: 5, isle: isle(1200, 5) }, rev: 1 });
await P({ a: "put", code, nick: "🎮 갯바람", data: { coins: 6, isle: isle(1300, 5) }, rev: 2 });
out.hist = (await A({ a: "phist", h })).j.list;                          // 하루 한 벌: 첫 저장 직전 모습
const old = await P({ a: "put", code, nick: "🎮 갯바람", data: { coins: 0, isle: isle(1500, 6) }, rev: 1 });   // 옛 기기
out.old = { st: old.st, xp: old.j.data.isle.xp, coins: old.j.data.coins, dbxp: JSON.parse(q("SELECT data FROM profiles").data).isle.xp };
const low = await P({ a: "put", code, nick: "🎮 갯바람", data: { coins: 6, isle: isle(1, 1) }, rev: old.j.rev });
out.low = JSON.parse(q("SELECT data FROM profiles").data).isle.xp;
const cookie = { cookie: out.newCk.split(";")[0] };
out.ck = (await P({ a: "ck" }, "3.3.3.3", cookie)).j;
out.ckNone = (await P({ a: "ck" }, "3.3.3.3")).j;
const g = await P({ a: "guest", isle: isle(77, 2) }, "3.3.3.3"), gc = { cookie: g.ck[0].split(";")[0] };
out.guest = (await P({ a: "ck" }, "3.3.3.3", gc)).j;
out.guestLow = decodeURIComponent((await P({ a: "guest", isle: isle(5, 1) }, "3.3.3.3", gc)).ck[0]);
// 되돌리기
const rs = await A({ a: "prestore", h, day: out.hist[0].day, why: out.hist[0].why });
out.restored = { st: rs.st, xp: JSON.parse(q("SELECT data FROM profiles").data).isle.xp, kept: (await A({ a: "phist", h })).j.list.length };
// 지우기 → 되살리기
out.del = (await P({ a: "del", code })).j;
out.gone = await P({ a: "get", code });
out.healBlocked = (await P({ a: "heal", code, nick: "🎮 갯바람", data: {} })).st;
out.trash = (await A({ a: "trash" })).j.list.length;
out.undel = (await P({ a: "undel", code })).j.nick;
// 서버 줄이 사라진 사고 → 기기가 다시 세움
raw.exec("DELETE FROM profiles");
out.heal = (await P({ a: "heal", code, nick: "🎮 갯바람", data: { coins: 9, isle: isle(2000, 7) } })).j;
out.healGet = (await P({ a: "get", code })).j.data.isle.xp;
// 정리: 에잇섬 기록은 3년, 나머지는 1년. 지워도 30일 휴지통
const m2 = (await P({ a: "new", nick: "🎮 빈손", data: { coins: 1 } }, "4.4.4.4")).j.code;
raw.prepare("UPDATE profiles SET updated = ?").run(day(400)); await prof.sweep(DB, day(0));
out.sweep1 = raw.prepare("SELECT nick FROM profiles").all().map((r) => r.nick);
raw.prepare("UPDATE profiles SET updated = ?").run(day(1100)); await prof.sweep(DB, day(0));
out.sweep2 = q("SELECT COUNT(*) AS n FROM profiles").n;
out.sweepBack = (await P({ a: "undel", code })).j.nick;
raw.prepare("UPDATE ptrash SET day = ?").run(day(31)); await prof.sweep(DB, day(0));
out.wiped = { ...q("SELECT nick, data FROM ptrash") }; out.wipedGet = (await P({ a: "undel", code: m2 })).st;
// 같은 인터넷 주소 여럿: 저장은 프로필마다 센다
let st = 0; for (let i = 0; i < 60; i++) { const c = (await P({ a: "get", code })).j; const r = await P({ a: "put", code, nick: "🎮 갯바람", data: { coins: i }, rev: c.rev }); if (r.st === 200) st++; }
out.many = st;
// ── 게시판 ──
const me = code, you = (await P({ a: "new", nick: "🎮 물때", data: {} }, "5.5.5.5")).j.code;
const w = await B({ a: "write", code: me, cat: "islebug", title: "총이 안 보여요", body: "두 번째 판에서 손만 보여요", info: "Windows NT 10.0 · 메모리 8GB" });
out.w = w.st; const id = w.j.id;
out.noNotice = (await B({ a: "write", code: me, cat: "islenote", title: "공지인 척", body: "속이는 글" })).st;
out.dup = (await B({ a: "write", code: me, cat: "islebug", title: "총이 안 보여요", body: "두 번째 판에서 손만 보여요" })).st;
out.info = [(await B({ a: "read", id, code: me })).j.info, (await B({ a: "read", id, code: you }, "5.5.5.5")).j.info || null];
out.cw = (await B({ a: "cwrite", id, code: you, body: "저도 그래요" }, "5.5.5.5")).st;
out.up = (await B({ a: "up", id, code: you }, "5.5.5.5")).j.up;
out.doneOther = (await B({ a: "done", id, code: you, on: true }, "5.5.5.5")).j.ok;
const sec = (await B({ a: "write", code: you, cat: "isleq", title: "비밀 질문", body: "남이 보면 안 됨", secret: true }, "5.5.5.5")).j.id;
out.secRead = (await B({ a: "read", id: sec, code: me })).st; out.secC = (await B({ a: "cwrite", id: sec, code: me, body: "끼어들기" })).st;
const lr = await board.onRequestGet({ request: new Request("https://x/api/board?cat=isle"), env }); out.list = (await lr.json()).list;
const lf = await board.onRequestGet({ request: new Request("https://x/api/board"), env }); out.main = (await lf.json()).list.length;
for (const ip of ["6.1.1.1", "6.1.1.2", "6.1.1.3"]) await B({ a: "creport", id: q("SELECT id FROM comments").id }, ip);
out.chid = q("SELECT hidden FROM comments").hidden;
// ── 텔레그램 ──
const T = (hh) => Date.parse(`2026-12-25T${hh}:00+09:00`), tenv = { ...env, TELEGRAM_BOT_TOKEN: "x".repeat(30), TELEGRAM_ADMIN_CHAT_ID: "1" }, sent = [], ok = async (u, o) => { sent.push(JSON.parse(o.body)); return { ok: true }; };
raw.exec("UPDATE comments SET hidden = 0");
out.night = [await push.flushPush(tenv, { ms: T("23:30"), force: true, send: ok }), await push.flushPush(tenv, { ms: T("06:59"), force: true, send: ok })];
out.fail = await push.flushPush(tenv, { ms: T("08:00"), force: true, send: async () => ({ ok: false }) }); out.stillThere = q("SELECT COUNT(*) AS n FROM posts WHERE told = 0").n;
out.sent = [await push.flushPush(tenv, { ms: T("09:00"), force: true, send: ok }), await push.flushPush(tenv, { ms: T("09:30"), force: true, send: ok })];
await B({ a: "write", code: me, cat: "isleidea", title: "눈 오는 섬", body: "겨울 섬도 있으면 좋겠어요" });
out.gap = await push.flushPush(tenv, { ms: T("09:05"), force: true, send: ok });
out.eve = await push.flushPush(tenv, { ms: T("20:30"), force: true, send: ok });
out.msgs = sent;
const C = async (t, qd) => tg.boardAnswer(env, tg.boardCmd(t, qd));
out.tgList = await C("게시판"); out.tgSec = await C("답 " + id + " 고쳐서 다음에 넣을게요");
out.reply = (await B({ a: "read", id, code: you }, "5.5.5.5")).j.reply;
out.quoted = tg.boardCmd("네 확인할게요", sent[1].text); out.plain = tg.boardCmd("오늘 방문자"); out.which = tg.boardCmd("네", sent[0].text).k;
out.mine = (await B({ a: "mine", code: me })).j.list.find((p) => p.id === id);
// ── 관리자 ──
out.notice = (await A({ a: "notice", title: "문을 열었어요", body: "반가워요", pin: true })).j.ok;
out.open = (await A({ a: "posts", grp: "isle", open: true })).j.list.map((p) => p.id); out.users = (await A({ a: "isle" })).j.sum.n;
out.ids = { id, sec };
await A({ a: "pdel", id }); out.orphans = q("SELECT COUNT(*) AS n FROM comments WHERE pid = ?", id).n;
// ── 두 기기(사이트 쪽 Profile 그대로 실행): 엇갈려 저장해도 코인·산 것·미션이 안 사라짐 ──
const dev = () => {
  const m = new Map(), ls = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear2: () => m.clear() }, w = { drop: false, jar: {}, n: {} };
  const doc = { querySelectorAll: () => [], getElementById: () => null, addEventListener() {} };
  const f = async (u, o) => { if (w.off) throw new Error("인터넷 없음"); const act = JSON.parse(o.body).a; w.n[act] = (w.n[act] || 0) + 1; if (w.deny === act) return new Response("{\"error\":\"limit\"}", { status: 429 }); const r = await prof.onRequestPost({ request: new Request("https://x" + u, { method: "POST", headers: { "cf-connecting-ip": "8.8.8.8", cookie: Object.entries(w.jar).map(([k, v]) => k + "=" + v).join("; ") }, body: o.body }), env }); for (const c of w.late ? [] : r.headers.getSetCookie()) { const [k, v] = c.split(";")[0].split("="); if (v) w.jar[k] = v; else delete w.jar[k]; } if (w.late) await zz(w.late); for (const c of w.late ? r.headers.getSetCookie() : []) { const [k, v] = c.split(";")[0].split("="); if (v) w.jar[k] = v; else delete w.jar[k]; } if (w.drop) throw new Error("끊김"); return r; };
  new Function("window", "localStorage", "sessionStorage", "document", "addEventListener", "dispatchEvent", "location", "fetch", "Event", env.PJS + ";window.nameOk=1")(w, ls, ls, doc, () => {}, () => {}, { pathname: "/" }, f, Event);
  w.set = (o) => ls.setItem("nr_bonus", JSON.stringify({ ...w.get(), ...o })); w.get = () => JSON.parse(ls.getItem("nr_bonus") || "{}"); w.ls = ls;
  w.sync = async () => { w.Profile.sync(0); await new Promise((r) => setTimeout(r, 40)); }; return w;
};
const D1 = dev(), D2 = dev(); D1.ls.setItem("nr_nick", "🎮 두기기");
D1.set({ coins: 10, days: 3, streak: 3, last: "2026-12-24", own: { "a:x": 1 }, ach: {}, mis: { d: "2026-12-25", p: { a: 1 }, got: {} } });
const dc = (await D1.Profile.create()).code; await D2.Profile.load(dc);
D1.set({ coins: 7, own: { "a:x": 1, "a:fox": 1 }, skin: "gold" }); await D1.sync();                    // 기기 1: 코인 3개로 아바타 삼
D2.set({ coins: 12, ach: { first: 1 }, days: 4, streak: 4, last: "2026-12-25", mis: { d: "2026-12-25", p: { b: 1 }, got: { p: 1 } } }); await D2.sync(); await D2.Profile.sync(0); await new Promise((r) => setTimeout(r, 60));   // 기기 2: 업적 +2
const srv = async () => (await P({ a: "get", code: dc })).j.data;
out.two = await srv(); out.dev2 = D2.get();
// 저장은 됐는데 답을 못 받고 닫힘 → 다시 열어도 코인이 두 번 더해지지 않음
D2.set({ coins: 11 }); D2.drop = true; await D2.sync(); D2.drop = false; D2.Profile.adopt((await P({ a: "get", code: dc })).j); out.once = D2.get().coins;
// 관리자가 뺀 물건은 되살아나지 않음
const sd = await srv(); delete sd.own["a:fox"]; raw.prepare("UPDATE profiles SET data = ?, rev = rev + 1 WHERE nick = '🎮 두기기'").run(JSON.stringify(sd));
D2.Profile.adopt((await P({ a: "get", code: dc })).j); out.fox = !!D2.get().own["a:fox"];
// 다른 사람 코드를 불러오면 섞이지 않음
const oc = (await P({ a: "new", nick: "🎮 딴사람", data: { coins: 1 } }, "7.1.1.1")).j.code; await D2.Profile.load(oc); out.other = D2.get();
// ── 감독관 12/25 지적: 기록이 끊기거나 섞이는 길 ──
const zz = (ms = 60) => new Promise((r) => setTimeout(r, ms)), xp = (d) => (d.get().isle || {}).xp || 0, sxp = async (c) => { const j = (await P({ a: "get", code: c }, "8.1.1.1")).j; return j.data ? (j.data.isle || {}).xp || 0 : j.error; };
const mk = async (nick, x) => { const d = dev(); if (x) d.set({ isle: isle(x, 5) }); d.ls.setItem("nr_nick", nick); const j = await d.Profile.create(); return [d, j]; };
// ① 손님 기록 → 브라우저 저장이 지워짐 → 새 별명: 기록이 새 프로필에 붙는다
{ const d = dev(); d.set({ isle: isle(5000, 12) }); d.Profile.sync(0); await zz(); d.ls.clear2(); d.ls.setItem("nr_nick", "🎮 손님하나"); const j = await d.Profile.create(); out.f1 = [xp(d), await sxp(j.code), d.Profile.saved()]; }
// ② 등록한 사람 → 저장이 지워짐 → 새 별명을 만들려 해도 옛 프로필로 이어진다
{ const [d, j0] = await mk("🎮 등록둘", 8000); d.ls.clear2(); d.ls.setItem("nr_nick", "🎮 등록둘새"); const j = await d.Profile.create(); out.f2 = [j.back, j.code === j0.code, d.Profile.nick(), xp(d)];
  out.f2old = (await call(prof, { a: "new", nick: "🎮 옛화면", data: {} }, "8.1.1.2", { cookie: "nrk=" + d.jar.nrk })).j.error; }
// ④ 새 코드 발급 → 옛 코드가 남은 기기는 복제본을 못 만들고, 새 코드를 넣으면 이 기기 기록이 합쳐진다
{ const [d, j0] = await mk("🎮 재발급셋", 3000), h3 = q("SELECT h FROM profiles WHERE nick = '🎮 재발급셋'").h, r = (await A({ a: "reissue", h: h3 })).j; d.set({ isle: isle(3100, 5) }); await d.sync(); await zz();
  out.f4 = [q("SELECT COUNT(*) AS n FROM profiles WHERE nick LIKE '%재발급셋%'").n, d.Profile.code(), (await d.Profile.load(j0.code)).error]; await d.Profile.load(r.code); await d.Profile.sync(0); await zz(); out.f4b = [xp(d), await sxp(r.code)];
  const r2 = (await A({ a: "reissue", h: q("SELECT h FROM profiles WHERE nick = '🎮 재발급셋'").h })).j; out.f4c = [(await P({ a: "heal", code: j0.code, nick: "🎮 재발급셋", data: {} })).j.error, await sxp(r2.code)]; }
// ⑤ 공용 컴퓨터: 코드 지우기 → 다른 사람 코드  ⑥ 되살리기도 섞이지 않음
{ const [, b] = await mk("🎮 다섯비", 300), [a, ja] = await mk("🎮 다섯에이", 9500); a.set({ coins: 150, own: { "a:x": 1 } }); out.f5f = await a.Profile.forget(); out.f5a = [await sxp(ja.code), (await P({ a: "get", code: ja.code })).j.data.coins, a.get(), Object.keys(a.jar)];
  await a.Profile.load(b.code); a.Profile.sync(0); await zz(); out.f5 = [xp(a), await sxp(b.code), a.get().coins || 0];
  const [c, jc] = await mk("🎮 여섯씨", 9000); await P({ a: "del", code: b.code }); await c.Profile.undel(b.code); c.Profile.sync(0); await zz(); out.f6 = [xp(c), await sxp(b.code), await sxp(jc.code)];
  c.set({ coins: 77 }); c.off = true; out.f5off = [(await c.Profile.forget()).error, c.get().coins, !!c.Profile.code()]; c.off = false; }
// 다른 기기에서 지운 프로필: 코드를 말없이 버리지 않고, 되살리면 이 기기 기록까지 이어진다
{ const [d, j] = await mk("🎮 일곱", 400); await P({ a: "del", code: j.code }); d.set({ isle: isle(450, 3) }); await d.sync(); await zz(); out.f7 = [!!d.Profile.code(), d.Profile.gone().nick]; await d.Profile.undel(j.code); d.Profile.sync(0); await zz(); out.f7b = [d.Profile.gone(), xp(d), await sxp(j.code)]; }
// ── 2차 지적: 느린 인터넷·답 끊김·두 탭 ──
const C2 = async (d) => [d.get().coins, (await P({ a: "get", code: d.Profile.code() }, "8.1.1.3")).j.data.coins];
{ const [d] = await mk("🎮 씨원", 10); d.set({ coins: 10 }); await d.sync(); d.set({ coins: 13 }); d.drop = true; await d.sync(); d.drop = false; d.set({ coins: 14 }); await d.sync(); await d.sync(); out.g1 = await C2(d);
  d.set({ coins: 6, own: { "a:u": 1 } }); d.drop = true; await d.sync(); d.set({ coins: 7 }); await d.sync(); d.drop = false; d.set({ coins: 8 }); await d.sync(); await d.sync(); out.g2 = await C2(d); }
{ const [a, j] = await mk("🎮 씨둘", 10), b = dev(); a.set({ coins: 10 }); await a.sync(); await b.Profile.load(j.code); a.set({ coins: 11 }); await a.sync(); b.set({ coins: 11 }); await b.sync(); await b.sync(); out.g3 = await C2(b); }   // 두 기기가 똑같이 +1
// 저장이 예약됐거나 도는 중에 다른 사람 코드로 바꾸기 / 코드 지우기. 늦게 온 답이 되살리지 않음
for (const [k, late] of [["h1", 0], ["h2", 80]]) { const [, b] = await mk("🎮 에비" + k, 300), [a, ja] = await mk("🎮 에이" + k, 9500); a.set({ coins: 50, own: { "a:k": 1 } }); await a.sync(); raw.prepare("UPDATE profiles SET rev = 20 WHERE nick = ?").run("🎮 에비" + k);
  a.late = late; a.set({ coins: 51 }); a.Profile.sync(0); if (late) await zz(20); await a.Profile.load(b.code); a.Profile.sync(0); await zz(late * 3 + 60); a.late = 0;
  const S = async (c) => { const x = (await P({ a: "get", code: c }, "8.1.1.4")).j; return [x.nick, x.data.isle.xp, x.data.coins]; }; out[k] = [a.Profile.nick(), xp(a), a.get().coins || 0, await S(b.code), await S(ja.code)]; }
{ const [a] = await mk("🎮 지움이", 9500); a.late = 60; a.set({ coins: 5 }); a.Profile.sync(0); await zz(20); const r = await a.Profile.forget(); await zz(200); a.late = 0; out.h3 = [r, a.jar, a.get(), a.Profile.code()]; }
// 서버에 없는 기록은 묻지 않고 지우지 않는다: 지우고 30일 지난 프로필, 새 코드가 나온 프로필
{ const [a, j] = await mk("🎮 삼십일", 700); await P({ a: "del", code: j.code }); raw.prepare("UPDATE ptrash SET nick = '', data = '' WHERE nick = '🎮 삼십일'").run(); out.k1 = [(await a.Profile.forget()).error, xp(a)]; const [, b] = await mk("🎮 삼십비", 300); out.k2 = [(await a.Profile.load(b.code)).error, xp(a)]; await a.Profile.load(b.code, true); out.k3 = xp(a);
  const [c, jc] = await mk("🎮 새코드", 400); c.set({ coins: 29 }); const r = (await A({ a: "reissue", h: q("SELECT h FROM profiles WHERE nick = '🎮 새코드'").h })).j; out.k4 = [(await c.Profile.forget()).error, c.get().coins]; await c.Profile.load(r.code); await c.sync(); out.k5 = await C2(c); }
// 30일 넘게 쉬다 온 날에도 되돌릴 사본이 남는다
{ const [d, j] = await mk("🎮 쉬었다", 100); d.set({ coins: 77 }); await d.sync(); const hh = q("SELECT h FROM profiles WHERE nick = '🎮 쉬었다'").h; raw.prepare("UPDATE profiles SET updated = ? WHERE h = ?").run(day(45), hh); raw.prepare("DELETE FROM phist WHERE h = ?").run(hh); await P({ a: "get", code: j.code }); d.set({ coins: 1 }); await d.sync(); out.k6 = raw.prepare("SELECT data FROM phist WHERE h = ?").all(hh).map((x) => JSON.parse(x.data).coins); }
// ── 3차 지적 ── 남의 코드를 넣었다가 "사라져요"에 취소한 뒤 새로 등록: 그 사람 기록에 내 기록이 덮이지 않는다
{ const [a, j] = await mk("🎮 취소에이", 9000), [, b] = await mk("🎮 취소비", 300); a.set({ coins: 50 }); await a.sync(); await P({ a: "del", code: j.code }); raw.prepare("DELETE FROM ptrash WHERE nick = '🎮 취소에이'").run(); a.Profile.sync(0); await zz();
  const e = (await a.Profile.load(b.code)).error, e2 = a.Profile.code() ? (await a.Profile.forget(true), "") : ""; a.set({ coins: 50, isle: isle(9000, 9) }); a.ls.setItem("nr_pown", j.code); const e3 = (await a.Profile.load(b.code)).error; a.ls.setItem("nr_nick", "🎮 취소새"); const c = await a.Profile.create();
  out.m1 = [e, e3, !!c.code && c.code !== b.code, await sxp(b.code), await sxp(c.code)]; }
// 서버 줄이 없고 되살리기도 막힌 날: 0.5초마다 되풀이하지 않고, 같은 IP 사람들을 막는 '틀린 코드'로도 세지 않는다
{ const [a, j] = await mk("🎮 사고", 50); raw.prepare("DELETE FROM profiles WHERE nick = '🎮 사고'").run(); raw.exec("DELETE FROM ptries"); a.deny = "heal"; a.n = {}; a.set({ coins: 9 }); a.Profile.sync(0); await zz(2300); out.m2 = [a.n.put, a.n.heal, q("SELECT COALESCE(SUM(n), 0) AS n FROM ptries").n]; a.deny = ""; a.Profile.sync(0); await zz(); a.Profile.sync(0); await zz(); out.m2b = await C2(a); }
// 서버를 옛 백업으로 되돌린 날: 이 기기 기록이 다시 올라간 뒤에만 지워진다
{ const [a, j] = await mk("🎮 백업", 500), old = q("SELECT * FROM profiles WHERE nick = '🎮 백업'"); a.set({ coins: 60, isle: isle(5000, 12) }); await a.sync(); a.set({ coins: 61 }); await a.sync(); raw.prepare("UPDATE profiles SET data = ?, rev = ? WHERE h = ?").run(old.data, old.rev, old.h);
  const r = await a.Profile.forget(); out.m3 = [r.ok, await sxp(j.code), (await P({ a: "get", code: j.code }, "8.1.1.5")).j.data.coins]; }
// 기기 두 대 + 서버 사고: 산 기기가 되살린 뒤, 다른 기기가 페이지를 열기만 해도(pull) 산 것이 사라지지 않는다. 그 기기가 바뀐 채 먼저 저장해도 같다
for (const how of ["pull", "put"]) { const [a, j] = await mk("🎮 사고" + how, 500); a.set({ coins: 30 }); for (let i = 0; i < 3; i++) { a.set({ coins: 27 + i }); await a.sync(); } const b = dev(); await b.Profile.load(j.code); await b.sync();
  raw.prepare("DELETE FROM profiles WHERE nick = ?").run("🎮 사고" + how); await a.sync(); a.set({ coins: 9, own: { "a:whale": 1 } }); await a.sync(); await a.sync(); const mid = (await P({ a: "get", code: j.code }, "8.1.1.6")).j;
  if (how === "put") { b.set({ ach: { z: 1 } }); await b.sync(); } else { b.ls.removeItem("nr_pget"); await b.Profile.pull(); } b.Profile.sync(0); await zz(); await b.sync(); const x = (await P({ a: "get", code: j.code }, "8.1.1.6")).j;
  out["m5" + how] = [mid.rev < 4, !!mid.data.own["a:whale"], !!x.data.own["a:whale"], !!b.get().own["a:whale"], how === "pull" || !!x.data.ach.z]; }
// 되돌린 뒤 페이지를 다시 열지 않고 한 판 끝내 저장: 저장 한 번 전이든 두 번 전이든 산 것·코인·경험치가 다 남는다
out.m6 = []; for (const back of [1, 2]) { const nk = "🎮 한판" + back, [a, j] = await mk(nk, 500); a.set({ coins: 20 }); await a.sync(); const olds = []; const snap = () => olds.unshift(q("SELECT * FROM profiles WHERE nick = ?", nk)); snap(); a.set({ coins: 25 }); await a.sync(); snap(); a.set({ coins: 30, own: { "a:fox": 1 } }); await a.sync();
  const o = olds[back - 1]; raw.prepare("UPDATE profiles SET data = ?, rev = ? WHERE h = ?").run(o.data, o.rev, o.h); a.set({ coins: 32, isle: isle(900, 6) }); await a.sync(); a.Profile.sync(0); await zz(); const x = (await P({ a: "get", code: j.code }, "8.1.1.7")).j.data; out.m6.push([x.coins, !!x.own["a:fox"], x.isle.xp, a.get().coins]); }
// 별명만 없어진 기기: 지우기 전에 다 올린다
{ const [a, j] = await mk("🎮 별명없음", 500); a.set({ coins: 30 }); a.ls.removeItem("nr_nick"); const r = await a.Profile.forget(); out.m4 = [!!r.ok, (await P({ a: "get", code: j.code }, "8.1.1.5")).j.data.coins, a.get().coins || 0]; }
// ②③ 글: 복구 코드는 막고, 평범한 버그 신고는 막지 않는다
raw.exec("DELETE FROM ptries; DELETE FROM posts");
{ const K = "QWERTYASDFGH", kh = await board.profileHash("QWERTYASDFGH", env), row = q("SELECT * FROM profiles"); raw.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, '🎮 글자만', '{}', 1, ?)").run(kh, day(0));   // 숫자가 하나도 없는 코드(100명 중 3명)
  out.code = []; for (const t of ["제 복구 코드는 " + me + " 이에요", "A2CDEFGHJKLM 이에요", "코드 abcd efgh jk2m", "that good QWER TYAS DFGH", "코드는 qwertyasdfgh 예요"]) out.code.push((await B({ a: "write", code: me, cat: "isleq", title: "질문이에요", body: t }, "4.1.1.1")).st); }
out.fine = ["게임이 자꾸 꺼져요", "아직 해 보지 못했어요", "혼자지만 재밌어요", "서버 장애인가요?", "운영자님 고쳐 주세요", "다시 발사가 안 돼요", "렉이 다시 발생해요", "속도에 영향을 미친 것 같아요", "게임에 미리 들어가면 멈춰요", "RTX 4070, i5-1135G7, 1920x1080", "제 그래픽카드 GTX1660SUPER", "M416 AK47 M249 같은 총 추가해 주세요", "E404 F500 A123", "GAME OVER THEN GONE", "아저씨 발소리가 너무 커요", "날씨 발표", "무기 색끼리", "화면 꺼져라고 떠요", "that game sucks", "다시팔았어요", "글씨바꾸기", "잠을 자지 않아요"].filter((t) => board.badText(t));
out.rude = ["씨발 게임", "시 발 놈", "개새끼", "ㅅㅂ", "f u c k", "미친놈", "니 애미", "느금", "씨팔", "씨바", "씹새", "ㅈ같네", "보지년"].filter((t) => !board.badText(t));
out.tgCmd = ["방문자", "7일", "/start"].map((t) => tg.boardCmd(t, sent[1].text));
console.log(JSON.stringify(out));
process.exit(0);
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class IsleKeep(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        api = ROOT / "playground/functions/api"
        urls = [(api / f).as_uri() for f in ("profile.js", "board.js", "admin.js", "tg.js")] + [(ROOT / "playground/lib/tgpush.js").as_uri()]
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", JS, *urls], capture_output=True, text=True, input=build.PROFILE_JS)
        if "node:sqlite" in r.stderr and "ERR_UNKNOWN_BUILTIN_MODULE" in r.stderr:
            raise unittest.SkipTest("node:sqlite 없음")
        if r.returncode:
            raise AssertionError(r.stderr[-1500:])
        cls.o = json.loads(r.stdout)

    def test_daily_copy_and_restore(self):
        o = self.o
        self.assertEqual(len(o["hist"]), 1)
        self.assertEqual((o["hist"][0]["isle"]["xp"], o["hist"][0]["coins"]), (900, 3))
        self.assertEqual((o["restored"]["st"], o["restored"]["xp"], o["restored"]["kept"]), (200, 900, 2))

    def test_name_check_and_cleanup_use_an_index(self):
        """사람이 늘어도 별명 확인과 정리가 표 전체를 훑지 않는다(12/29 BK '인원이 폭발적으로 늘어나도?')."""
        import re
        import sqlite3
        src = (ROOT / "playground/functions/api/profile.js").read_text(encoding="utf-8")
        db = sqlite3.connect(":memory:")
        for sql in re.findall(r'prepare\("(CREATE (?:TABLE|INDEX) [^"]+)"\)', src):
            db.execute(sql)
        for sql in ("SELECT 1 AS t FROM profiles WHERE lower(substr(nick, instr(nick, ' ') + 1)) = ? AND h != ? LIMIT 1", "DELETE FROM phist WHERE day < ?", "DELETE FROM ptries WHERE day < ?"):
            self.assertIn(sql, src)
            plan = " ".join(r[3] for r in db.execute("EXPLAIN QUERY PLAN " + sql, ["x"] * sql.count("?")))
            self.assertIn("USING", plan, sql)
            self.assertNotIn("SCAN", plan, sql)

    def test_never_goes_down(self):
        self.assertEqual(self.o["old"], {"st": 409, "xp": 1500, "coins": 6, "dbxp": 1500})
        self.assertEqual(self.o["low"], 1500)

    def test_cookies(self):
        o = self.o
        for w in ("HttpOnly", "Secure", "SameSite=Strict", "Path=/api/profile"):
            self.assertIn(w, o["newCk"])
        self.assertEqual(o["ck"]["data"]["isle"]["xp"], 1500)
        self.assertEqual(o["ckNone"], {})
        self.assertEqual(o["guest"]["isle"]["xp"], 77)
        self.assertIn('"xp":77', o["guestLow"])

    def test_delete_is_undoable_30_days(self):
        o = self.o
        self.assertEqual((o["del"]["days"], o["gone"]["st"], o["gone"]["j"]["error"]), (30, 410, "deleted"))
        self.assertEqual((o["healBlocked"], o["trash"], o["undel"]), (410, 1, "🎮 갯바람"))

    def test_heal_after_server_loss(self):
        self.assertTrue(self.o["heal"]["healed"])
        self.assertEqual(self.o["healGet"], 2000)

    def test_idle_cleanup(self):
        o = self.o
        self.assertEqual(o["sweep1"], ["🎮 갯바람"])
        self.assertEqual((o["sweep2"], o["sweepBack"]), (0, "🎮 갯바람"))
        self.assertEqual((o["wiped"], o["wipedGet"]), ({"nick": "", "data": ""}, 410))

    def test_saves_not_blocked_by_shared_ip(self):
        self.assertEqual(self.o["many"], 60)

    def test_two_devices_keep_everything(self):
        t = self.o["two"]
        self.assertEqual((t["coins"], sorted(t["own"]), t["ach"], t["skin"]), (9, ["a:fox", "a:x"], {"first": 1}, "gold"))
        self.assertEqual((t["days"], t["streak"], t["last"]), (4, 4, "2026-12-25"))
        self.assertEqual((sorted(t["mis"]["p"]), t["mis"]["got"]), (["a", "b"], {"p": 1}))
        self.assertEqual(self.o["dev2"]["coins"], 9)
        self.assertEqual((self.o["once"], self.o["fox"]), (11, False))
        self.assertEqual((self.o["other"]["coins"], self.o["other"].get("own")), (1, {}))

    def test_no_split_no_mix(self):
        o = self.o
        self.assertEqual(o["f1"], [5000, 5000, True])
        self.assertEqual((o["f2"], o["f2old"]), ([True, True, "🎮 등록둘", 8000], "have"))
        self.assertEqual((o["f4"], o["f4b"], o["f4c"]), ([1, None, "moved"], [3100, 3100], ["moved", 3100]))
        self.assertEqual((o["f5f"], o["f5a"]), ({"ok": True}, [9500, 150, {}, []]))
        self.assertEqual((o["f5"], o["f6"]), ([300, 300, 0], [300, 300, 9000]))
        self.assertEqual(o["f5off"], ["save", 77, True])
        self.assertEqual((o["f7"], o["f7b"]), ([True, "🎮 일곱"], [None, 450, 450]))

    def test_slow_net_and_lost_answer(self):
        o = self.o
        self.assertEqual((o["g1"], o["g2"], o["g3"]), ([14, 14], [8, 8], [12, 12]))
        for k in ("h1", "h2"):
            self.assertEqual(o[k], ["🎮 에비" + k, 300, 0, ["🎮 에비" + k, 300, 0], ["🎮 에이" + k, 9500, 51]])
        self.assertEqual(o["h3"], [{"ok": True}, {}, {}, None])
        self.assertEqual((o["k1"], o["k2"], o["k3"]), (["gone", 700], ["gone", 700], 300))
        self.assertEqual((o["k4"], o["k5"], o["k6"]), (["gone", 29], [29, 29], [77]))

    def test_third_review(self):
        o = self.o
        self.assertEqual(o["m1"][1:], ["gone", True, 300, 9000])
        self.assertLessEqual(o["m2"][0], 2)
        self.assertLessEqual(o["m2"][1], 2)
        self.assertEqual((o["m2"][2], o["m2b"]), (0, [9, 9]))
        self.assertEqual(o["m3"], [True, 5000, 61])
        self.assertEqual(o["m4"], [True, 30, 0])
        self.assertEqual(o["m6"], [[32, True, 900, 32]] * 2)
        self.assertEqual((o["m5pull"], o["m5put"]), ([True] * 5, [True] * 5))

    def test_words(self):
        o = self.o
        self.assertEqual((o["code"], o["fine"], o["rude"], o["tgCmd"]), ([400] * 5, [], [], [None] * 3))

    def test_board_rules(self):
        o = self.o
        self.assertEqual((o["w"], o["cw"], o["up"]), (200, 200, 1))
        self.assertGreaterEqual(o["noNotice"], 400)
        self.assertGreaterEqual(o["dup"], 400)
        self.assertFalse(o["doneOther"])
        self.assertEqual(o["info"], ["Windows NT 10.0 · 메모리 8GB", None])
        self.assertEqual((o["secRead"], o["secC"]), (403, 404))
        self.assertEqual(o["chid"], 2)  # 2 = 신고로 자동 숨김
        self.assertEqual(o["main"], 0)  # 5락실 게시판 첫 목록에는 에잇섬 글이 섞이지 않는다
        self.assertNotIn("비밀 질문", json.dumps(o["list"], ensure_ascii=False))

    def test_telegram(self):
        o = self.o
        self.assertEqual(o["night"], ["quiet", "quiet"])
        self.assertEqual((o["fail"], o["stillThere"]), ("fail", 2))
        self.assertEqual(o["sent"], ["sent", "none"])
        self.assertEqual((o["gap"], o["eve"]), ("gap", "sent"))
        a, b = o["msgs"]
        self.assertTrue(a["disable_notification"])
        self.assertFalse(b["disable_notification"])
        self.assertNotIn("남이 보면 안 됨", a["text"])
        self.assertNotIn("비밀 질문", a["text"])
        self.assertIn("답변했어요", o["tgSec"])
        self.assertEqual(o["reply"], "고쳐서 다음에 넣을게요")
        self.assertEqual((o["quoted"]["k"], o["which"], o["plain"]), ("reply", "which", None))
        self.assertTrue(o["mine"]["last"])

    def test_admin(self):
        o = self.o
        self.assertTrue(o["notice"])
        self.assertNotIn(o["ids"]["id"], o["open"])
        self.assertIn(o["ids"]["sec"], o["open"])
        self.assertEqual((o["users"], o["orphans"]), (1, 0))


if __name__ == "__main__":
    unittest.main()
