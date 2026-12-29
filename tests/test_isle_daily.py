"""에잇섬 '오늘의 섬' 랭킹 1단계(2026-12-21 BK): 날짜 씨앗, 점수식, 서버 다시 계산·하루 3번, 첫 물때 배지.

화면(static/duel-app/island-daily.js·island-prog.js)과 서버(functions/api/score.js·profile.js)를 node 로 직접 돌려 본다.
서버 쪽은 node 에 들어 있는 SQLite(node:sqlite, 22.5+)로 D1 을 흉내 내 실제 SQL 을 실행한다(없으면 그 시험만 건너뜀).
기준 docs/DIRECTION.md 2026-12-21 '에잇섬 오늘의 섬'."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"
APP = PG / "static" / "duel-app"

# ── 화면 계산(씨앗·점수·도전 링크) + 서버 점수식 맞춰 보기 + 서버 요청(SQLite) ──
MAIN_JS = r"""
import fs from "node:fs";
const [scoreUrl, profileUrl, dailyPath, schemaPath] = process.argv.slice(1);
const srv = await import(scoreUrl);
globalThis.window = {};
(0, eval)(fs.readFileSync(dailyPath, "utf8"));
const D = globalThis.window.ISLE_DAILY;
const out = {};

// 씨앗
out.seedA = D.seedOf("2026-12-25"); out.seedA2 = D.seedOf("2026-12-25"); out.seedB = D.seedOf("2026-12-26");
const seeds = new Set(), vars = {};
let lo = 1e18, hi = 0;
for (let i = 0; i < 400; i++) { const d = new Date(Date.UTC(2026, 11, 25) + i * 864e5).toISOString().slice(0, 10), s = D.seedOf(d); seeds.add(s); lo = Math.min(lo, s); hi = Math.max(hi, s); const v = D.varOf(s); vars[v] = (vars[v] || 0) + 1; }
out.seedN = seeds.size; out.seedLo = lo; out.seedHi = hi; out.seedInt = [...seeds].every(Number.isInteger); out.vars = vars;
out.kst = [D.kstDay(Date.UTC(2026, 11, 24, 14, 59, 59)), D.kstDay(Date.UTC(2026, 11, 24, 15, 0, 0))];

// 점수식: 화면 = 서버, 순서(순위 → 처치 → 빠르기 → 체력)
let same = true, order = true, min = 1e9, max = 0, n = 0;
const all = [];
for (let place = 1; place <= 8; place++) for (let kills = 0; kills <= 7; kills++) for (const secs of [0, 59, 60, 61, 136, 137, 143, 144, 200, 240, 351, 352, 353, 359, 360, 361, 527, 1200]) for (const hp of [0, 1, 9, 10, 55, 99, 100]) {
  const c = D.scoreOf(place, kills, secs, hp), s = srv.isleScore(place, kills, secs, hp); n++;
  if (c !== s) same = false;
  min = Math.min(min, c); max = Math.max(max, c);
  // 사전식 열쇠: 순위(작을수록 위) → 처치(탈락은 먼저 탈락한 사람 수+1 까지, 많아야 6) → (1위만) 빠르기 칸 → (1위만) 체력 칸
  const win = place === 1, k = win ? Math.min(7, kills) : Math.min(6, 9 - place, kills);
  const key = [8 - place, k, win ? Math.max(0, Math.min(28, Math.floor((360 - secs) / 8))) : 0, win ? Math.min(9, Math.floor(hp / 10)) : 0];
  all.push([key, c]);
}
const cmp = (a, b) => { for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
for (let i = 0; i < all.length && order; i += 7) for (let j = 0; j < all.length; j += 3) { const k = Math.sign(cmp(all[i][0], all[j][0])), s = Math.sign(all[i][1] - all[j][1]); if (k !== s) { order = false; out.orderBad = [all[i], all[j]]; break; } }
out.same = same; out.order = order; out.min = min; out.max = max; out.n = n;
out.ex = { best: D.scoreOf(1, 7, 100, 100), slowWin: D.scoreOf(1, 0, 400, 5), second: D.scoreOf(2, 6, 0, 0), last: D.scoreOf(8, 0, 0, 0), sample: D.scoreOf(1, 4, 208, 63) };
out.caps = { client: D.MAX_SCORE, tries: [D.TRIES, srv.ISLE_TRIES], minWin: srv.ISLE_MIN_WIN };
out.fields = [D.fieldsOf({ win: true, place: 1, kills: 9, secs: 208.9, hp: 0.3 }), D.fieldsOf({ win: false, place: 1, kills: 7, secs: 99.5, hp: 40 }), D.fieldsOf({ win: false, place: 5, kills: 2, secs: 151.2, hp: 0 })];
out.ok = {
  win: srv.isleOk({ place: 1, kills: 4, secs: 208, hp: 63 }), fastWin: srv.isleOk({ place: 1, kills: 7, secs: 59, hp: 100 }), kills8: srv.isleOk({ place: 1, kills: 8, secs: 200, hp: 50 }),
  deadWin: srv.isleOk({ place: 1, kills: 3, secs: 200, hp: 0 }), loseHp: srv.isleOk({ place: 3, kills: 1, secs: 100, hp: 40 }), lose7: srv.isleOk({ place: 2, kills: 7, secs: 300, hp: 0 }),
  lose: srv.isleOk({ place: 8, kills: 0, secs: 12, hp: 0 }), place0: srv.isleOk({ place: 0, kills: 0, secs: 12, hp: 0 }), place9: srv.isleOk({ place: 9, kills: 0, secs: 12, hp: 0 }),
  frac: srv.isleOk({ place: 2.5, kills: 0, secs: 12, hp: 0 }), str: srv.isleOk({ place: "1", kills: 4, secs: 208, hp: 63 }), none: srv.isleOk({ place: 1 }), long: srv.isleOk({ place: 1, kills: 1, secs: 1201, hp: 50 }),
};
// 도전 링크: 보여 주기만, 별명은 기호를 떼고 14자, 점수는 상한까지
out.ch = [D.parseChallenge("?c=99999999&n=%3Cimg%20src%3Dx%20onerror%3D1%3E&d=2026-12-25"), D.parseChallenge("?c=4200&n=" + encodeURIComponent("빠른 수달 12") + "&d=2026-12-25"), D.parseChallenge("?c=0&n=a&d=2026-12-25"), D.parseChallenge("?c=5&n=a&d=12-25"), D.parseChallenge("?c=5&d=2026-12-25"), D.parseChallenge("")];
out.lists = { adj: D.ADJ, ani: D.ANI };

// ── 서버 요청: node 안 SQLite 로 D1 흉내 ──
let DatabaseSync = null;
try { ({ DatabaseSync } = await import("node:sqlite")); } catch { /* 옛 node */ }
out.sqlite = !!DatabaseSync;
if (DatabaseSync) {
  const db = new DatabaseSync(":memory:");
  db.exec(fs.readFileSync(schemaPath, "utf8"));
  const mk = (sql, args) => ({
    bind: (...a) => mk(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
  });
  let down = false;   // 점수 저장만 실패하는 사고
  const DB = { prepare: sql => { if (down && sql.startsWith("INSERT INTO scores")) throw new Error("D1"); return mk(sql, []); }, batch: async list => { const o = []; for (const s of list) o.push(await s.run()); return o; } };
  const env = { DB, VOTE_SALT: "s" };
  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const post = async (body, ip = "1.1.1.1") => { const r = await srv.onRequestPost({ request: { json: async () => body, headers: { get: () => ip } }, env }); return { s: r.status, j: await r.json() }; };
  const get = async q => (await srv.onRequestGet({ request: { url: "https://x/api/score?" + q }, env })).json();
  const A = "빠른 수달 12", B = "졸린 고래 77";
  const base = { game: "isle", day, nick: A };
  const S = {};
  // 틀린 값은 400, 도전 수를 쓰지 않음
  S.bad = [];
  for (const b of [{ score: 100, place: 1, kills: 8, secs: 200, hp: 50 }, { score: 100, place: 1, kills: 7, secs: 30, hp: 100 }, { score: 100, place: 3, kills: 1, secs: 100, hp: 40 }, { score: 100, place: 0, kills: 0, secs: 10, hp: 0 }, { score: 100 }, { score: 9390, place: 1, kills: 7, secs: 100, hp: 100 }, { score: 0, place: 8, kills: 0, secs: 10, hp: 0 }])
    S.bad.push((await post({ ...base, ...b })).s);
  S.badDay = (await post({ ...base, day: "2020-01-01", score: 10, place: 8, kills: 0, secs: 10, hp: 0 })).s;
  S.triesAfterBad = db.prepare("SELECT COUNT(*) AS n FROM stries").get().n;
  // 1번째: 보낸 점수(9389)가 아니라 다시 계산한 값이 저장됨
  S.p1 = await post({ ...base, score: 9389, place: 5, kills: 2, secs: 151, hp: 0 });
  S.row1 = db.prepare("SELECT score FROM scores WHERE game = 'isle' AND nick = ?").get(A).score;
  S.p2 = await post({ ...base, score: 1, place: 1, kills: 4, secs: 208, hp: 63 });
  S.p3 = await post({ ...base, score: 1, place: 7, kills: 0, secs: 80, hp: 0 });
  S.p4 = await post({ ...base, score: 1, place: 1, kills: 7, secs: 100, hp: 100 });   // 4번째: 안 받음
  S.rowA = db.prepare("SELECT score FROM scores WHERE game = 'isle' AND nick = ?").get(A).score;
  S.triesA = db.prepare("SELECT n FROM stries WHERE game = 'isle'").all().map(r => r.n);
  // 다른 사람(같은 IP, 다른 별명)은 따로 셈 · 순위는 점수 순, 같은 점수면 먼저 낸 사람이 위
  S.b1 = await post({ ...base, nick: B, score: 1, place: 2, kills: 3, secs: 250, hp: 0 });
  S.b2 = await post({ ...base, nick: B, score: 1, place: 1, kills: 4, secs: 208, hp: 63 });   // A 와 같은 점수, 나중
  S.top = await get("game=isle&day=" + day);
  // 프로필이 있으면 7일 기록(pscores)에도 · 최근 7일 순위는 프로필만
  const code = "ABCDEFGHJKLM", P = "🐱 섬지기";
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
  const ph = await sha(`${code}|s`);
  db.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, ?, '{}', 1, ?)").run(ph, P, day);
  S.pp = await post({ ...base, nick: P, code: "ABCD-EFGH-JKLM", score: 1, place: 1, kills: 5, secs: 190, hp: 80 });
  S.week = await get("game=isle&week=1&day=" + day);
  S.prow = db.prepare("SELECT score FROM pscores WHERE game = 'isle'").all().map(r => r.score);
  for (let i = 0; i < 2; i++) await post({ ...base, nick: P, code, score: 1, place: 8, kills: 0, secs: 20, hp: 0 });
  S.pp4 = (await post({ ...base, nick: P, code, score: 1, place: 1, kills: 7, secs: 100, hp: 100 })).s;
  // 테스터 표가 있을 때의 본래 조회문(LEFT JOIN testers)도 실제로 돌려 봄
  db.exec("CREATE TABLE IF NOT EXISTS testers (h TEXT PRIMARY KEY, nick TEXT NOT NULL, t TEXT NOT NULL, hide INTEGER NOT NULL DEFAULT 0)");
  db.prepare("INSERT INTO testers (h, nick, t, hide) VALUES (?, ?, ?, 0)").run(ph, P, day);
  S.top2 = await get("game=isle&day=" + day); S.week2 = await get("game=isle&week=1&day=" + day);
  // 차단된 사람: 응답은 ok 지만 저장도, 도전 수도 없음
  db.exec("CREATE TABLE IF NOT EXISTS bans (h TEXT PRIMARY KEY, nick TEXT, until TEXT NOT NULL, reason TEXT)");
  const { ipKey } = await import(new URL("./skyfb.js", scoreUrl).href);
  db.prepare("INSERT INTO bans (h, nick, until) VALUES (?, 'x', '2999-01-01')").run(await ipKey(env, "9.9.9.9"));
  S.ban = await post({ ...base, nick: "신난 여우 8", score: 1, place: 1, kills: 7, secs: 100, hp: 100 }, "9.9.9.9");
  S.banRows = db.prepare("SELECT COUNT(*) AS n FROM scores WHERE nick = '신난 여우 8'").get().n;
  // 다른 게임은 그대로: 횟수 제한 없음, 응답 {ok:true} 그대로, 도전 수 표를 안 씀, 덧붙은 칸은 무시
  S.other = [];
  for (let i = 0; i < 5; i++) S.other.push(await post({ game: "spot", day, nick: A, score: 100 + i, place: 1, kills: 99, secs: 1, hp: 0 }));
  S.otherRow = db.prepare("SELECT score FROM scores WHERE game = 'spot'").all().map(r => r.score);
  S.otherTries = db.prepare("SELECT COUNT(*) AS n FROM stries WHERE game != 'isle'").get().n;
  S.otherBad = [(await post({ game: "spot", day, nick: A, score: 30001 })).s, (await post({ game: "nope", day, nick: A, score: 5 })).s, (await post({ game: "spot", day, nick: "<b>", score: 5 })).s];
  S.spotTop = await get("game=spot&day=" + day);
  // 답을 못 받고 다시 보낸 판: 도전은 한 번만 세고 점수는 꼭 남음(셋째 도전에서 점수 저장만 실패했어도)
  const C = { ...base, nick: "빠른 여우 21", score: 1 }, hi = { place: 1, kills: 6, secs: 180, hp: 70 };
  S.r1 = await post({ ...C, place: 5, kills: 1, secs: 90, hp: 0, rid: "aaaaaaaa1111" }); S.r1b = await post({ ...C, place: 5, kills: 1, secs: 90, hp: 0, rid: "aaaaaaaa1111" });
  await post({ ...C, place: 6, kills: 1, secs: 90, hp: 0, rid: "bbbbbbbb1111" });
  down = true; try { await post({ ...C, ...hi, rid: "cccccccc1111" }); S.rFail = 0; } catch { S.rFail = 1; } down = false;
  S.r3 = await post({ ...C, ...hi, rid: "cccccccc1111" });
  S.r4 = (await post({ ...C, ...hi, hp: 90, rid: "cccccccc1111" })).s; S.r5 = (await post({ ...C, ...hi, rid: "dddddddd1111" })).s;
  out.S = S;
}
console.log(JSON.stringify(out));
"""

# ── 첫 물때 배지: 서버 합치기 ──
BADGE_SERVER_JS = r"""
const m = await import(process.argv[1]);
const out = {};
const a = { v: 1, xp: 100, lv: 1, st: 0, t3: 0, w: 0, m: 2, eq: {}, d: 20261226, dw: 0, t: 5, ft: 1 }, b = { v: 1, xp: 9000, lv: 12, st: 3, t3: 3, w: 9, m: 80, eq: { suit: "desert" }, d: 20270201, dw: 1, t: 9 };
out.ab = m.mergeIsle(a, b); out.ba = m.mergeIsle(b, a); out.bb = m.mergeIsle(b, b);
out.cleanHas = m.cleanIsle({ xp: 5, ft: 1 }); out.cleanTruthy = m.cleanIsle({ xp: 5, ft: "yes" }).ft; out.cleanNone = "ft" in m.cleanIsle({ xp: 5 }); out.cleanZero = "ft" in m.cleanIsle({ xp: 5, ft: 0 });
out.inData = m.clean({ coins: 1, isle: a }).isle.ft;
// put: 서버에 배지가 있는데 옛 기기(배지 없음·경험치 더 많음)가 덮어써도 배지는 남음
const rows = { h: { nick: "🐱 테스터", data: JSON.stringify({ coins: 1, isle: a }), rev: 3, updated: "2026-12-01" } };
const DB = { prepare(sql) { return { bind(...x) { return {
  first: async () => (/FROM profiles WHERE h/.test(sql) ? rows.h : null),
  run: async () => { if (/^UPDATE profiles SET nick = \?, data = \?/.test(sql)) rows.h = { ...rows.h, nick: x[0], data: x[1], rev: x[2], updated: x[3] }; return { meta: { changes: 1 } }; } }; } }; }, batch: async () => [] };
const r = await m.onRequestPost({ request: { json: async () => ({ a: "put", code: "ABCDEFGHJKLM", nick: "🐱 테스터", data: { coins: 1, isle: b }, rev: 3 }), headers: { get: () => "1.2.3.4" } }, env: { DB, VOTE_SALT: "s" } });
out.put = r.status; out.after = JSON.parse(rows.h.data).isle;
console.log(JSON.stringify(out));
"""

# ── 첫 물때 배지: 게임 쪽 저장(island-prog.js) + 사이트 합치기(build.py MI) ──
BADGE_CLIENT_JS = r"""
const fs = require("fs");
let store = {};
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.window = { addEventListener() {} }; global.addEventListener = () => {};
global.document = { readyState: "complete", getElementById: () => null };
const src = fs.readFileSync(process.argv[1], "utf8");
const boot = (search, host) => { delete window.ISLE_PROG; global.location = { search, hostname: host || "5raksil.com" }; eval(src); return window.ISLE_PROG; };
const out = {};
const play = (search, host) => { store = {}; const P = boot(search, host); const r = P.award({ surv: 100, place: 4, places: 8, kills: 1 }); return { ft: P.get().ft, isNew: r.ftNew, nr: JSON.parse(store.nr_bonus || "{}").isle || null, main: JSON.parse(store.isleProg).ft }; };
out.before = play("?seed=1&now=2026-12-24T17:59");
out.first = play("?seed=1&now=2026-12-25T00:00");
out.last = play("?seed=1&now=2027-01-07T23:59");
out.after = play("?seed=1&now=2027-01-08T00:00");
out.local = play("?now=2026-12-30T12:00", "localhost");
out.duel = (() => { store = {}; const P = boot("?seed=1&now=2026-12-30T12:00"); P.award({ duel: true, mode: "duel1", duelWins: 1, duelOpp: 4, surv: 90, place: 2, places: 2 }); return P.get().ft; })();
// 실제 주소(?seed 없음, localhost 아님)에서는 ?now 를 안 받음 → 진짜 시계
{ store = {}; const P = boot("?now=2026-12-30T12:00", "5raksil.com"); out.prodIgnores = Math.abs(P.nowMs() - Date.now()) < 5000; out.testNow = boot("?seed=1&now=2026-12-30T12:00").nowMs() === Date.parse("2026-12-30T12:00+09:00"); }
out.window = (() => { const P = boot(""); return [P.inFirstTide(Date.parse("2026-12-24T17:59:59+09:00")), P.inFirstTide(Date.parse("2026-12-24T18:00:00+09:00")), P.inFirstTide(Date.parse("2027-01-07T23:59:59+09:00")), P.inFirstTide(Date.parse("2027-01-08T00:00:00+09:00"))]; })();
// 한 번 받은 배지는 기간이 지난 뒤 판을 해도, 더 큰 기록과 합쳐도 그대로
{ store = {}; let P = boot("?seed=1&now=2026-12-30T12:00"); P.award({ surv: 100, place: 4, places: 8 }); const again = boot("?seed=1&now=2027-03-01T12:00"); const r2 = again.award({ surv: 100, place: 4, places: 8 }); out.keeps = again.get().ft; out.notNewTwice = r2.ftNew;
  // 사이트가 서버에서 받은 더 큰 기록(배지 없음)을 nr_bonus.isle 에 씀 → 다시 읽어도, 다음 판을 저장해도 배지 유지
  const nb = JSON.parse(store.nr_bonus); nb.isle = { v: 1, xp: 9000, lv: 12, w: 9, m: 80, eq: {}, t: Date.now() + 5000 }; store.nr_bonus = JSON.stringify(nb);
  P = boot("?seed=1&now=2027-03-01T12:00"); out.mergeBig = [P.get().xp, P.get().ft]; P.award({ surv: 50, place: 8, places: 8 }); out.afterSave = JSON.parse(store.nr_bonus).isle.ft;
  // 반대: 이 기기엔 배지가 없고 프로필 꾸러미(서버에서 온 것)에만 있음 → 받아 옴, 저장해도 안 지워짐
  store = { nr_bonus: JSON.stringify({ coins: 3, isle: { v: 1, xp: 10, lv: 1, w: 0, m: 1, eq: {}, t: 1, ft: 1 } }) };
  P = boot("?seed=1&now=2027-03-01T12:00"); out.adopt = P.get().ft; P.award({ surv: 50, place: 8, places: 8 }); out.adoptSave = [JSON.parse(store.nr_bonus).isle.ft, JSON.parse(store.nr_bonus).coins];
  out.merge = [P.merge({ ...P.get(), ft: 1, xp: 1 }, { ...P.get(), ft: 0, xp: 99999 }).ft, P.merge({ ...P.get(), ft: 0, xp: 99999 }, { ...P.get(), ft: 1, xp: 1 }).ft, P.merge({ ...P.get(), ft: 0 }, { ...P.get(), ft: 0 }).ft];
  out.toIsleNone = "ft" in P.toIsle({ ...P.get(), ft: 0 });
}
const bsrc = fs.readFileSync(process.argv[2], "utf8");
const MI = eval("(" + bsrc.match(/const MI=(.*?);\n\/\/ 5락실 꾸러미/s)[1] + ")");
out.mi = [MI({ xp: 50, t: 9, ft: 1 }, { xp: 9000, t: 1 }).ft, MI({ xp: 9000, t: 1 }, { xp: 50, t: 9, ft: 1 }).ft, "ft" in MI({ xp: 1 }, { xp: 2 }), MI(undefined, { xp: 3, ft: 1 }).ft];
console.log(JSON.stringify(out));
"""


def _node(args, **kw):
    return subprocess.run(["node", "--no-warnings", *args], capture_output=True, text=True, check=True, **kw)


@unittest.skipUnless(shutil.which("node"), "node 없음")
class IsleDaily(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        api = PG / "functions" / "api"
        r = _node(["--input-type=module", "-e", MAIN_JS, (api / "score.js").as_uri(), (api / "profile.js").as_uri(), str(APP / "island-daily.js"), str(PG / "schema.sql")])
        cls.m = json.loads(r.stdout)
        cls.bs = json.loads(_node(["--input-type=module", "-e", BADGE_SERVER_JS, (api / "profile.js").as_uri()]).stdout)
        cls.bc = json.loads(_node(["-e", BADGE_CLIENT_JS, str(APP / "island-prog.js"), str(PG / "build.py")]).stdout)

    def need_db(self):
        if not self.m["sqlite"]:
            self.skipTest("node:sqlite 없음(node 22.5 이상에서 돎)")
        return self.m["S"]

    def test_resent_match_counts_once_and_is_never_lost(self):
        s = self.need_db()
        self.assertEqual([s["r1"]["j"]["left"], s["r1b"]["j"]["left"]], [2, 2])
        self.assertEqual(s["rFail"], 1)
        self.assertEqual([s["r3"]["s"], s["r3"]["j"]["left"], s["r3"]["j"]["rank"] > 0], [200, 0, True])
        self.assertEqual(s["r3"]["j"]["best"], s["r3"]["j"]["score"])
        self.assertEqual([s["r4"], s["r5"]], [429, 429])

    # ── 씨앗 ──
    def test_seed_from_date_is_deterministic(self):
        m = self.m
        self.assertEqual(m["seedA"], m["seedA2"])
        self.assertNotEqual(m["seedA"], m["seedB"])
        self.assertEqual(m["seedA"], 675025609)  # 공개 날(2026-12-25) 씨앗: 식이 바뀌면 그날 모두의 섬이 바뀌므로 못 박아 둠
        self.assertEqual(m["seedN"], 400)  # 400일 모두 다른 섬
        self.assertTrue(m["seedInt"])
        self.assertGreaterEqual(m["seedLo"], 1)
        self.assertLess(m["seedHi"], 1_000_000_000)  # 보통 판 씨앗과 같은 크기
        self.assertEqual(set(m["vars"]), {"day", "dawn", "sunset", "rain"})  # 날씨도 씨앗에서, 네 가지가 다 나옴
        self.assertGreater(min(m["vars"].values()), 60)
        self.assertEqual(m["kst"], ["2026-12-24", "2026-12-25"])  # 한국 시간 0시에 날짜가 바뀜

    def test_island_js_uses_daily_seed_and_fixed_rules(self):
        js = (APP / "island.js").read_text(encoding="utf-8")
        self.assertIn('S.createMatch(seed, { mode: "ffa", rule: "", map: "", touch: [MOBILE ? 1 : 0] })', js)  # 주소 옵션(?bots=0·?nodrop=1·?rule=)이 안 먹음
        self.assertIn("variant: dz ? pickVar(dz.v)", js)
        self.assertIn("startDaily: run => startDaily(run)", js)
        self.assertIn("!!st._daily ||", js)  # 오늘의 섬 판을 보통 판으로 다시 쓰지 않음
        dj = (APP / "island-daily.js").read_text(encoding="utf-8")
        self.assertRegex(dj, r'const VARS = \["day", "dawn", "sunset", "rain"\]')
        self.assertRegex(js, r'const VAR_IDS = \["day", "dawn", "sunset", "rain"\]')
        sim = (APP / "island-sim.js").read_text(encoding="utf-8")
        self.assertNotIn("daily", sim.lower())  # 판 계산은 그대로
        self.assertIn("const day = kstDay(), seed = seedOf(day)", dj)
        self.assertNotIn("nowMs", dj.split("(() => {", 1)[1])  # 기록 날짜·씨앗은 늘 진짜 시계(시험용 ?now 는 배지 판정에만)

    # ── 점수 ──
    def test_score_formula_order_and_caps(self):
        m = self.m
        self.assertTrue(m["same"], "화면 scoreOf 와 서버 isleScore 가 다름")
        self.assertTrue(m["order"], m.get("orderBad"))
        self.assertGreater(m["n"], 7000)
        self.assertEqual((m["min"], m["max"]), (10, 9389))
        self.assertLessEqual(m["max"], 10000)
        self.assertEqual(m["ex"], {"best": 9389, "slowWin": 7000, "second": 6610, "last": 10, "sample": 8396})
        self.assertGreater(m["ex"]["slowWin"], m["ex"]["second"])  # 가장 느린 1위 > 가장 잘한 2위
        self.assertEqual(m["caps"], {"client": 9389, "tries": [3, 3], "minWin": 60})
        js = (PG / "functions" / "api" / "score.js").read_text(encoding="utf-8")
        self.assertRegex(re.search(r"const MAX = \{(.*?)\};", js, re.S).group(1), r"\bisle: 9389\b")

    def test_fields_sent_to_server(self):
        f = self.m["fields"]
        self.assertEqual(f[0], {"place": 1, "kills": 7, "secs": 208, "hp": 1})  # 1위: 체력 1 이상, 처치 7 까지, 초는 내림
        self.assertEqual(f[1], {"place": 2, "kills": 6, "secs": 99, "hp": 0})  # 1위가 아니면 2위 아래·체력 0
        self.assertEqual(f[2], {"place": 5, "kills": 2, "secs": 151, "hp": 0})

    def test_server_plausibility(self):
        ok = self.m["ok"]
        self.assertTrue(ok["win"] and ok["lose"])
        for k in ("fastWin", "kills8", "deadWin", "loseHp", "lose7", "place0", "place9", "frac", "str", "none", "long"):
            self.assertFalse(ok[k], k)

    def test_challenge_link_is_display_only(self):
        ch = self.m["ch"]
        self.assertEqual(ch[0]["score"], 9389)  # 상한까지만
        self.assertNotRegex(ch[0]["nick"], r"[<>&\"']")
        self.assertLessEqual(len(ch[0]["nick"]), 14)
        self.assertEqual(ch[1], {"score": 4200, "nick": "빠른 수달 12", "day": "2026-12-25"})
        self.assertEqual(ch[2:], [None, None, None, None])
        dj = (APP / "island-daily.js").read_text(encoding="utf-8")
        self.assertNotRegex(dj, r"CH\.score[^;\n]*(post|fetch)")  # 링크 점수는 올리지 않음
        self.assertIn("ch.textContent =", dj)  # 글자로만 넣음(HTML 로 안 넣음)
        g = (PG / "games" / "eightsome" / "game.js").read_text(encoding="utf-8")
        self.assertIn("nickOk(n)", g)  # 5락실 페이지가 별명 규칙을 통과한 것만 본체에 넘김
        self.assertIn("Math.min(9389,c)", g)

    def test_nick_lists_match_site(self):
        src = (PG / "build.py").read_text(encoding="utf-8")
        for key, name in (("adj", "ADJ"), ("ani", "ANI")):
            self.assertEqual(self.m["lists"][key], json.loads(re.search(rf"^{name} = (\[.*?\])$", src, re.M).group(1)), name)

    # ── 서버: 다시 계산·하루 3번·순위 ──
    def test_server_rejects_bad_payloads_without_spending_tries(self):
        s = self.need_db()
        self.assertEqual(s["bad"], [400] * 7)
        self.assertEqual(s["badDay"], 400)
        self.assertEqual(s["triesAfterBad"], 0)

    def test_server_recomputes_and_limits_to_three(self):
        s = self.need_db()
        self.assertEqual(s["p1"], {"s": 200, "j": {"ok": True, "score": 3210, "best": 3210, "rank": 1, "left": 2}})  # 보낸 9389 는 무시
        self.assertEqual(s["row1"], 3210)
        self.assertEqual(s["p2"], {"s": 200, "j": {"ok": True, "score": 8396, "best": 8396, "rank": 1, "left": 1}})
        self.assertEqual(s["p3"], {"s": 200, "j": {"ok": True, "score": 1010, "best": 8396, "rank": 1, "left": 0}})  # 낮은 점수는 최고 기록을 안 덮음
        self.assertEqual(s["p4"], {"s": 429, "j": {"error": "limit", "left": 0}})
        self.assertEqual(s["rowA"], 8396)  # 4번째(9389)는 저장 안 됨
        self.assertEqual(sorted(s["triesA"]), [3])

    def test_server_rank_and_lists(self):
        s = self.need_db()
        self.assertEqual(s["b1"]["j"], {"ok": True, "score": 6310, "best": 6310, "rank": 2, "left": 2})  # 다른 별명은 따로 셈
        self.assertEqual(s["b2"]["j"]["rank"], 2)  # 같은 점수면 먼저 낸 사람이 위
        self.assertEqual([(x["nick"], x["score"]) for x in s["top"]], [("빠른 수달 12", 8396), ("졸린 고래 77", 8396)])
        self.assertEqual(s["pp"]["j"], {"ok": True, "score": 8718, "best": 8718, "rank": 1, "left": 2})
        self.assertEqual([(x["nick"], x["score"]) for x in s["week"]], [("🐱 섬지기", 8718)])  # 최근 7일은 프로필만
        self.assertEqual(s["prow"], [8718])
        self.assertEqual(s["pp4"], 429)  # 프로필도 하루 3번
        self.assertEqual([(x["nick"], x["score"], x["t"]) for x in s["top2"]], [("🐱 섬지기", 8718, 1), ("빠른 수달 12", 8396, 0), ("졸린 고래 77", 8396, 0)])
        self.assertEqual([(x["nick"], x["score"], x["t"]) for x in s["week2"]], [("🐱 섬지기", 8718, 1)])
        self.assertEqual((s["ban"], s["banRows"]), ({"s": 200, "j": {"ok": True}}, 0))

    def test_other_games_unchanged(self):
        s = self.need_db()
        self.assertEqual(s["other"], [{"s": 200, "j": {"ok": True}}] * 5)  # 횟수 제한 없음, 응답 그대로
        self.assertEqual(s["otherRow"], [104])
        self.assertEqual(s["otherTries"], 0)
        self.assertEqual(s["otherBad"], [400, 400, 400])
        self.assertEqual([(x["nick"], x["score"]) for x in s["spotTop"]], [("빠른 수달 12", 104)])

    def test_schema_and_lazy_table(self):
        js = (PG / "functions" / "api" / "score.js").read_text(encoding="utf-8")
        line = "CREATE TABLE IF NOT EXISTS stries (day TEXT NOT NULL, game TEXT NOT NULL, h TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, game, h)) WITHOUT ROWID"
        self.assertIn(line, js)
        self.assertIn(line + ";", (PG / "schema.sql").read_text(encoding="utf-8"))
        self.assertRegex(js, r"if \(isle\) \{[^\n]*\n\s*await ensureTries\(env\.DB\);")  # isle 요청 때만 만듦

    # ── 첫 물때 배지 ──
    def test_badge_only_inside_window(self):
        c = self.bc
        self.assertEqual(c["window"], [False, True, True, False])
        self.assertEqual((c["before"]["ft"], c["after"]["ft"]), (0, 0))
        self.assertNotIn("ft", c["before"]["nr"])
        for k in ("first", "last", "local"):
            self.assertEqual((c[k]["ft"], c[k]["isNew"], c[k]["nr"]["ft"], c[k]["main"]), (1, True, 1, 1), k)
        self.assertEqual(c["duel"], 1)  # 어느 방식이든 한 판을 끝내면
        self.assertTrue(c["prodIgnores"])  # 실제 주소에서는 ?now 를 안 받음
        self.assertTrue(c["testNow"])

    def test_badge_never_lost_on_device(self):
        c = self.bc
        self.assertEqual((c["keeps"], c["notNewTwice"]), (1, False))
        self.assertEqual(c["mergeBig"][1], 1)
        self.assertGreaterEqual(c["mergeBig"][0], 9000)
        self.assertEqual(c["afterSave"], 1)
        self.assertEqual(c["adopt"], 1)
        self.assertEqual(c["adoptSave"], [1, 3])
        self.assertEqual(c["merge"], [1, 1, 0])
        self.assertFalse(c["toIsleNone"])  # 배지 없는 사람 기록에는 칸 자체가 없음
        self.assertEqual(c["mi"], [1, 1, False, 1])  # 사이트 합치기(build.py MI)

    def test_badge_never_lost_on_server(self):
        s = self.bs
        for k in ("ab", "ba"):
            self.assertEqual((s[k]["ft"], s[k]["xp"], s[k]["w"]), (1, 9000, 9), k)
        self.assertNotIn("ft", s["bb"])
        self.assertEqual(s["cleanHas"]["ft"], 1)
        self.assertEqual(s["cleanTruthy"], 1)
        self.assertFalse(s["cleanNone"] or s["cleanZero"])
        self.assertEqual(s["inData"], 1)
        self.assertEqual(s["put"], 200)
        self.assertEqual((s["after"]["ft"], s["after"]["xp"]), (1, 9000))

    # ── 화면 연결·문서 ──
    def test_page_wiring_and_docs(self):
        html = (APP / "island.html").read_text(encoding="utf-8")
        self.assertRegex(html, r'<script defer src="island-daily\.js\?v=\w+"></script>\s*<script defer src="island-sim\.js')
        css = (APP / "island.css").read_text(encoding="utf-8")
        for sel in ("#daily-card", "#daily-panel", "#r-rank", "#daily-share", ".ftm"):
            self.assertIn(sel, css)
        dj = (APP / "island-daily.js").read_text(encoding="utf-8")
        for t in ("오늘의 섬", "오늘 남은 도전", "오늘 순위", "최근 7일", "자랑하기", "같은 섬에서 내 기록 깨 봐"):
            self.assertIn(t, dj)
        self.assertTrue(dj.startswith("/*! © 2026 5락실"))
        d = (ROOT / "docs" / "DIRECTION.md").read_text(encoding="utf-8")
        for t in ("- 2026-12-21 **에잇섬 순위 1단계", "하루 평균 10명 미만이면 2단계를 만들지 않", "9,389", "stries"):
            self.assertTrue(t in d, t)  # 긴 문서라 assertIn 대신(실패 때 문서 전체를 찍지 않게)
        self.assertTrue("MAX.isle" in (PG / "README.md").read_text(encoding="utf-8"))
        self.assertTrue("ft:1" in (ROOT / "docs" / "EIGHTSOME_PROGRESS.md").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
