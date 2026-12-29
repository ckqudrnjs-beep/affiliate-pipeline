"""할머니 텃밭 기록의 주인(2026-12-25 시험관 심각도 8·5).

① 한 기기에서 다른 사람 복구 코드를 불러와도 두 사람 텃밭이 섞이지 않는다(서버·기기 모두) ② 저장이 엇갈려 409 가 와도 텃밭 사본이 남고 다시 올라간다.
③ 어느 경우에도 밀려난 기록은 이 기기에 한 벌 남는다. 사이트 쪽 Profile(build.py)·서버 profile.js·게임 teotbat.js 를 진짜 그대로 이어서 돌린다."""
import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"
sys.path.insert(0, str(PG))
import build  # noqa: E402

JS = r"""
const { DatabaseSync } = await import("node:sqlite"); const fs = await import("node:fs");
const raw = new DatabaseSync(":memory:"), norm = v => v.map(x => (x === undefined ? null : typeof x === "boolean" ? +x : x));
const stmt = (sql, a = []) => ({ bind: (...v) => stmt(sql, norm(v)), run: async () => ({ meta: { changes: Number(raw.prepare(sql).run(...a).changes) } }),
  first: async () => { const r = raw.prepare(sql).get(...a); return r ? { ...r } : null; }, all: async () => ({ results: raw.prepare(sql).all(...a).map(r => ({ ...r })) }) });
const env = { VOTE_SALT: "s", DB: { prepare: s => stmt(s), batch: async l => { const o = []; for (const s of l) o.push(await s.run()); return o; } } };
const srv = await import(process.argv[1]), GAME = fs.readFileSync(process.argv[2], "utf8"), PJS = fs.readFileSync(0, "utf8"), zz = (ms = 50) => new Promise(r => setTimeout(r, ms));
let ip = 0;
const post = async (body, me = "9.9.9.9") => { const r = await srv.onRequestPost({ request: new Request("https://x/api/profile", { method: "POST", headers: { "cf-connecting-ip": me }, body: typeof body === "string" ? body : JSON.stringify(body) }), env }); return r; };
const get = async code => { const j = await (await post({ a: "get", code }, "7.7.7." + (++ip % 250))).json(); return j.data || {}; };
// 기기 하나. open() = 페이지를 새로 열고 게임까지 켬(사이트 Profile 과 게임이 같은 저장을 본다)
const device = () => { const m = new Map(), me = "8.8." + ++ip + ".1", d = { m, full: false };
  const ls = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (d.full && /^tb_keep/.test(k)) throw new Error("quota"); m.set(k, String(v)); }, removeItem: k => m.delete(k) };
  const page = () => { const w = {}, doc = { querySelectorAll: () => [], getElementById: () => null, addEventListener() {} }, ss = { getItem: () => null, setItem() {} };
    const on = {}, add = (k, f) => { (on[k] = on[k] || []).push(f); }, fire = e => { for (const f of on[e.type] || []) f(e); };
    const args = ["window", "localStorage", "sessionStorage", "document", "addEventListener", "dispatchEvent", "location", "matchMedia", "fetch"], vals = [w, ls, ss, doc, add, fire, { hash: "", pathname: "/" }, () => ({ matches: false }), (u, o) => post(o.body, me)];
    new Function(...args, PJS)(...vals); w.TBArt = { P: {}, PEOPLE: {}, MAG: {}, CROP: {}, BUNDLE: {}, ICON: {}, TILE: {}, SND: {}, hash: () => 0 };
    new Function(...args, GAME)(...vals); return { P: w.Profile, T: w.TeotbatGame._test }; };
  d.open = () => { const p = page(), r = p.T.loadSave(); p.S = r.s || p.T.fresh(); p.why = r.why; p.T.set(p.S); p.T.lastT((p.T.parse(ls.getItem("tb_save_v2")) || {}).t || 0); return p; };
  d.site = page; d.nick = n => m.set("nr_nick", n); d.bonus = () => JSON.parse(m.get("nr_bonus") || "{}"); d.tb = () => { const t = d.bonus().tb; return t ? JSON.parse(t.s) : null; };
  d.disk = () => JSON.parse(m.get("tb_save_v2") || "null"); d.all = () => [...m.values()].join("\n"); return d; };
const play = (p, day, coins) => { const S = p.T.get(); S.day = day; S.coins = coins; p.T.save(); p.T.mirror(); };
const push = async p => { p.P.sync(0); await zz(); }, cur = p => [p.T.get().day, p.T.get().coins], dc = t => (t ? [JSON.parse(t.s).day, JSON.parse(t.s).coins] : null), srvT = async c => dc((await get(c)).tb);
const make = async (nick, day, coins) => { const d = device(); d.nick(nick); const p = d.open(); play(p, day, coins); const c = (await p.P.create()).code; return [d, c, p]; };
const has = (d, coins) => new RegExp('\\\\*"coins\\\\*":' + coins + "\\b").test(d.all());
const out = {};
// 1) 심각도 8: A 의 기기(9일째)에서 B(3일째) 코드를 불러옴
{ const [d, ca] = await make("🎮 갑돌", 9, 71), [, cb] = await make("🎮 을순", 3, 32); { const p = d.open(); play(p, 10, 72); await push(p); }
  const site = d.site(); await site.P.load(cb); await zz(); out.swapBonus = dc(d.bonus().tb);
  const p = d.open(); out.swapGame = cur(p); p.T.save(); p.T.mirror(); await push(p); out.swapSrv = [await srvT(ca), await srvT(cb)]; out.swapKept = has(d, 72);
  play(p, 4, 33); await push(p); const s2 = d.site(); await s2.P.load(ca); await zz(); const q = d.open(); out.back = cur(q); play(q, 11, 73); await push(q); out.backSrv = [await srvT(ca), await srvT(cb)]; out.backKept = has(d, 33);
  // 불러온 사람에게 텃밭이 아예 없으면 새로 시작
  const e = device(); e.nick("🎮 빈밭"); const ce = (await e.site().P.create()).code; await d.site().P.load(ce); const r = d.open(); out.empty = cur(r); r.T.save(); r.T.mirror(); await push(r); out.emptySrv = await srvT(ce); }
// 2) 주인 표시가 없던 옛 저장(표시·이름표 모두 없음) + 다른 사람 코드
for (const [k, viaSite] of [["old1", 1], ["old2", 0]]) { const [d, ca] = await make("🎮 옛" + k, 8, 81), [, cb] = await make("🎮 새" + k, 2, 22);
  const strip = s => { const o = JSON.parse(s); delete o.gid; o.day = 9; return JSON.stringify(o); }; d.m.set("tb_save_v2", strip(d.m.get("tb_save_v2"))); d.m.delete("tb_own"); d.m.delete("tb_bak_v2");
  if (viaSite) await d.site().P.load(cb); else { const g = await get(cb); d.m.set("nr_pcode", cb); d.m.set("nr_bonus", JSON.stringify(g)); }
  const p = d.open(); out[k] = cur(p); p.T.save(); p.T.mirror(); await push(p); out[k + "Srv"] = [await srvT(ca), await srvT(cb)]; out[k + "Kept"] = has(d, 81); }
// 3) 프로필 없이 하던 사람이 처음 만들기 / 옛 표시 없는 저장으로 만들기 / 지우고 다시 만들기
{ const [d, c, p] = await make("🎮 처음", 5, 51); play(p, 6, 52); await push(p); out.first = [await srvT(c), cur(d.open()), p.T.stale()];
  await d.site().P.del(); d.nick("🎮 다시"); out.delPlay = cur(d.open()); const c2 = (await d.site().P.create()).code, q = d.open(); out.remake = cur(q); play(q, 7, 53); await push(q); out.remakeSrv = await srvT(c2);
  await d.site().P.del(); const [, cy] = await make("🎮 남남", 2, 21); await d.site().P.load(cy); await zz(); const r = d.open(); out.delLoad = cur(r); play(r, 3, 24); await push(r); out.delLoadSrv = await srvT(cy); out.delLoadKept = has(d, 53); }
{ const d = device(); d.nick("🎮 표시없음"); const p = d.open(); play(p, 5, 55); const o = d.disk(); delete o.gid; d.m.set("tb_save_v2", JSON.stringify(o)); d.m.delete("nr_bonus"); d.m.delete("tb_own"); const c = (await d.site().P.create()).code, q = d.open(); out.noMark = cur(q); play(q, 6, 56); await push(q); out.noMarkSrv = await srvT(c); }
// 4) 8일판(v1) 저장: 만들기에는 따라오고, 다른 사람 코드에는 안 섞임
{ const v1 = JSON.stringify({ v: 1, n: 40, t: 5, day: 7, coins: 31, own: { cred: 1 }, eq: { cloth: "cred" }, plots: [], inv: {}, ev: {}, scene: "rest" });
  const d = device(); d.nick("🎮 옛팔일"); d.m.set("tb_save_v1", v1); const c = (await d.site().P.create()).code, p = d.open(); out.v1 = [p.why, ...cur(p)]; p.T.save(); p.T.mirror(); await push(p);
  const [, cb] = await make("🎮 팔일남", 2, 23); await d.site().P.load(cb); const q = d.open(); out.v1other = cur(q); out.v1kept = has(d, 31); }
// 5) 심각도 5: 같은 사람 기기 둘. 옛 rev 로 저장 → 409 뒤에도 앞선 텃밭이 남고 다시 올라감, 뒤진 쪽은 서버 것을 받음
{ const [d1, c, p1] = await make("🎮 두대", 3, 34), d2 = device(); await d2.site().P.load(c); const p2 = d2.open(); out.dev2 = cur(p2);
  p1.P.sync(0); await zz(); { const b = d1.bonus(); b.coins = 9; d1.m.set("nr_bonus", JSON.stringify(b)); await push(p1); }   // 기기 1 이 먼저 저장 → 기기 2 의 rev 는 옛것
  play(p2, 6, 64); p2.P.sync(0); await zz(80); out.c409 = [dc(d2.bonus().tb), d2.bonus().coins]; await zz(2100); out.c409srv = await srvT(c);
  play(p1, 4, 44); p1.P.sync(0); await zz(80); out.behind = dc(d1.bonus().tb); await zz(2100); out.behindSrv = await srvT(c); const q = d1.open(); out.behindGame = cur(q); out.behindKept = has(d1, 44); }
// 6) 게임을 켜 둔 채 다른 창에서 다른 사람 코드로 바꿈 → 이 창은 멈추고, 이어 하기를 누르면 그 사람 것
{ const [d, ca, p] = await make("🎮 켜둠", 9, 91), [, cb] = await make("🎮 바뀜", 2, 25); await push(p); await d.site().P.load(cb); play(p, 10, 92); await push(p); out.live = [p.T.stale(), await srvT(cb), dc(d.bonus().tb)]; if (p.T.resumeHere) p.T.resumeHere(); out.liveResume = p.T.get().day; out.liveKept = has(d, 91);
  // 다른 창이 이미 그 사람 것으로 열어 저장까지 한 뒤
  const [d3, , p3] = await make("🎮 켜둠셋", 9, 93); await d3.site().P.load(cb); const q3 = d3.open(); q3.T.save(); play(p3, 10, 94); out.live2 = [p3.T.stale(), d3.disk().day]; }
// 7) 따로 둘 자리가 없으면(저장 공간 꽉 참) 앞사람 기록을 건드리지 않는다
{ const [d] = await make("🎮 꽉참", 9, 95), [, cb] = await make("🎮 꽉남", 2, 26); await d.site().P.load(cb); d.full = true; const p = d.open(); out.full = [cur(p), d.disk().coins]; play(p, 3, 27); out.full2 = [d.disk().coins, d.tb().coins]; d.full = false; const q = d.open(); out.full3 = [cur(q), has(d, 95)]; }
// 8) 에잇섬 기록의 움직임은 그대로
{ const isle = xp => ({ v: 1, xp, lv: 3, m: 1, w: 0, st: 0, t3: 0, eq: {}, d: 20261225, dw: 0, t: 5 }), d = device(); d.nick("🎮 섬사람"); d.m.set("nr_bonus", JSON.stringify({ coins: 3, isle: isle(900) })); await d.site().P.create(); const e = device(); e.nick("🎮 섬남"); e.m.set("nr_bonus", JSON.stringify({ coins: 1, isle: isle(100) })); const ce = (await e.site().P.create()).code; await d.site().P.load(ce); await zz(); out.isle = [d.bonus().isle.xp, d.bonus().coins, (await get(ce)).isle.xp]; }
// 9) 시험관 2판-2 5번: 프로필 없이 8일째까지 한 기기에서 4일째인 남의 코드를 불러옴 → 서버는 그대로, 이 기기 것은 tb_keep_x 에. 단추로 맞바꿔도 서버는 안 덮이고 어느 쪽도 안 사라짐
{ const d = device(), kx = () => dc({ s: (JSON.parse(d.m.get("tb_keep_x") || "{}")).tb_save_v2 || "{}" }); { const p = d.open(); play(p, 8, 80); } const [, cb] = await make("🎮 코드주인", 4, 53);
  await d.site().P.load(cb); await zz(); out.nopSrv0 = await srvT(cb); out.nopBonus = dc(d.bonus().tb);
  const p = d.open(); out.nopGame = cur(p); p.T.save(); p.T.mirror(); await push(p); await zz(2100); out.nopSrv1 = await srvT(cb); out.nopKept = kx();
  play(p, 5, 54); await push(p); out.nopSrv2 = await srvT(cb);
  const q = d.open(); out.nopBtn = !!q.T.keptX(); out.nopSwap = q.T.swapKept(); out.nopSwapGame = cur(q); play(q, 9, 81); await push(q); await zz(2100); out.nopSrv3 = await srvT(cb); out.nopSwapKept = has(d, 54); out.nopBtn2 = !!q.T.keptX();
  const r = d.open(); out.nopBack = cur(r); out.nopBackKept = kx(); play(r, 6, 55); await push(r); out.nopSrv4 = await srvT(cb);
  // 코드를 불러온 바로 뒤(이 기기에 프로필 텃밭 저장이 아직 없을 때) 맞바꾸기, 그리고 한 번 더 맞바꾸기
  const e = device(); { const p = e.open(); play(p, 7, 70); } await e.site().P.load(cb); await zz(); const s = e.open(); out.nop2 = [cur(s), s.T.swapKept(), cur(s)]; play(s, 8, 71); await push(s); await zz(2100); out.nop2Srv = await srvT(cb); const t = e.open(); out.nop2Back = [cur(t), !!t.T.keptX(), has(e, 71)]; }
const w = device().open(); out.tag = !!w.T.tagOf && w.T.tagOf("abcd-efgh-jklm") === w.P.tbTag("ABCDEFGHJKLM");
console.log(JSON.stringify(out)); process.exit(0);
"""


def _run():
    r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", JS, (PG / "functions/api/profile.js").as_uri(), str(PG / "shelf/teotbat/js/teotbat.js")],
                       input=build.PROFILE_JS, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-3000:]
    return json.loads(r.stdout.strip().splitlines()[-1])


@unittest.skipUnless(shutil.which("node"), "node 없음")
class Owner(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.o = _run()

    def eq(self, k, want, why=""):
        self.assertEqual(self.o[k], want, f"{k} {why}")

    def test_other_code_never_mixes(self):
        self.eq("swapBonus", [3, 32])
        self.eq("swapGame", [3, 32], "불러온 사람 텃밭이 열려야 함")
        self.eq("swapSrv", [[10, 72], [3, 32]], "두 사람 서버 기록이 그대로여야 함")
        self.eq("back", [10, 72], "처음 사람 코드를 다시 불러오면 도로 이어짐")
        self.eq("backSrv", [[11, 73], [4, 33]])
        self.assertTrue(self.o["swapKept"] and self.o["backKept"])
        self.eq("empty", [1, 0])
        self.eq("emptySrv", [1, 0])

    def test_unmarked_old_save(self):
        for k in ("old1", "old2"):
            self.eq(k, [2, 22])
            self.eq(k + "Srv", [[8, 81], [2, 22]])
            self.assertTrue(self.o[k + "Kept"])
        self.eq("noMark", [5, 55], "표시 없던 저장으로 처음 만든 프로필에는 따라와야 함")
        self.eq("noMarkSrv", [6, 56])

    def test_first_profile_and_remake(self):
        self.eq("first", [[6, 52], [6, 52], False])
        self.eq("delPlay", [6, 52])
        self.eq("remake", [6, 52])
        self.eq("remakeSrv", [7, 53])
        self.eq("delLoad", [2, 21], "지운 뒤 남의 코드를 불러와도 안 섞임")
        self.eq("delLoadSrv", [3, 24])
        self.assertTrue(self.o["delLoadKept"])

    def test_v1_save(self):
        self.eq("v1", ["v1", 1, 31])
        self.eq("v1other", [2, 23])
        self.assertTrue(self.o["v1kept"])

    def test_conflict_409_keeps_and_resends(self):
        self.eq("dev2", [3, 34])
        self.eq("c409", [[6, 64], 9], "409 뒤 이 기기 텃밭은 남고 코인은 전처럼 서버 것")
        self.eq("c409srv", [6, 64], "저절로 다시 올라가야 함")
        self.eq("behind", [6, 64])
        self.eq("behindSrv", [6, 64])
        self.eq("behindGame", [6, 64])
        self.assertTrue(self.o["behindKept"], "밀려난 쪽도 이 기기에 남음")

    def test_open_window_and_full_storage(self):
        self.eq("live", [True, [2, 25], [2, 25]])
        self.eq("liveResume", 2)
        self.assertTrue(self.o["liveKept"])
        self.eq("live2", [True, 2])
        self.eq("full", [[2, 26], 95])
        self.eq("full2", [95, 27])
        self.eq("full3", [[3, 27], True])

    def test_profileless_device_never_overwrites_code_owner(self):
        self.eq("nopSrv0", [4, 53], "남의 코드를 불러와도 그 사람 서버 기록은 그대로")
        self.eq("nopBonus", [4, 53])
        self.eq("nopGame", [4, 53], "서버(코드 주인)의 텃밭이 열려야 함")
        self.eq("nopSrv1", [4, 53], "게임을 열고 저장·올리기를 해도 서버는 그대로")
        self.eq("nopKept", [8, 80], "이 기기에서 하던 텃밭은 tb_keep_x 에 남음")
        self.eq("nopSrv2", [5, 54], "그 뒤 그 프로필로 이어 한 것은 올라감")

    def test_swap_kept_farm_keeps_both_and_never_uploads(self):
        self.assertTrue(self.o["nopBtn"] and self.o["nopSwap"])
        self.eq("nopSwapGame", [8, 80], "단추를 누르면 이 기기에 있던 텃밭")
        self.eq("nopSrv3", [5, 54], "맞바꾼 텃밭으로 놀아도 서버의 남의 기록은 안 덮임")
        self.assertTrue(self.o["nopSwapKept"], "밀려난 프로필 텃밭도 이 기기에 남음")
        self.eq("nopBack", [5, 54], "다시 열면 프로필 텃밭")
        self.eq("nopBackKept", [9, 81], "이 기기 텃밭은 한 것까지 다시 보관")
        self.eq("nopSrv4", [6, 55])
        self.eq("nop2", [[6, 55], True, [7, 70]], "코드를 불러온 바로 뒤에도 맞바꿔짐")
        self.eq("nop2Srv", [6, 55])
        self.eq("nop2Back", [[6, 55], True, True], "다시 열면 프로필 텃밭, 이 기기 텃밭은 한 것까지 보관")

    def test_isle_unchanged_and_same_tag(self):
        self.eq("isle", [100, 1, 100])
        self.assertTrue(self.o["tag"])


if __name__ == "__main__":
    unittest.main()
