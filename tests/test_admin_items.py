"""관리자(/admin) 아이템 지급(12/27 BK '에잇 섬과 다른 게임 모두 관리자에서 관리하고 테스터에게 줄 수 있게 이전처럼'):
에잇섬 총·꾸미기가 지급 목록에 다 있고, 관리자가 준 것을 게임이 가진 것으로 치며, 입힌 것·회수도 게임에 그대로 닿는지."""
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
const { DatabaseSync } = await import("node:sqlite"); const fs = await import("node:fs");
const raw = new DatabaseSync(":memory:"), norm = v => v.map(x => (x === undefined ? null : typeof x === "boolean" ? +x : x));
const stmt = (sql, args = []) => ({ bind: (...v) => stmt(sql, norm(v)), async first() { const r = raw.prepare(sql).get(...args); return r ? { ...r } : null; }, async all() { return { results: raw.prepare(sql).all(...args).map(r => ({ ...r })) }; }, async run() { return { meta: { changes: Number(raw.prepare(sql).run(...args).changes) } }; } });
const env = { DB: { prepare: s => stmt(s), async batch(l) { const o = []; for (const s of l) o.push(await s.run()); return o; } }, VOTE_SALT: "s", ADMIN_KEY: "admin-key-123456" };
const [prof, admin] = await Promise.all(process.argv.slice(1, 3).map(u => import(u))), D = process.argv[3] + "/", KEYS = JSON.parse(fs.readFileSync(0, "utf8"));
const call = async (m, b) => (await m.onRequestPost({ request: new Request("https://x/api", { method: "POST", headers: { "cf-connecting-ip": "1.1.1.1", "x-admin-key": env.ADMIN_KEY }, body: JSON.stringify(b) }), env })).json();
const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.document = { readyState: "complete", getElementById: () => null };
for (const f of ["island-town.js", "island-arena.js", "island-sim.js"]) (0, eval)(fs.readFileSync(D + f, "utf8"));
const boot = d => { for (const k in store) delete store[k]; store.nr_bonus = JSON.stringify(d); delete globalThis.ISLE_PROG; (0, eval)(fs.readFileSync(D + "island-prog.js", "utf8")); return globalThis.ISLE_PROG; };
const n = await call(prof, { a: "new", nick: "🐻 시험", data: { coins: 3, isle: { v: 1, xp: 900, lv: 4, m: 5, w: 1, eq: { suit: "desert" }, t: Date.now() } } }), h = raw.prepare("SELECT h FROM profiles").get().h, get = async () => (await call(prof, { a: "get", code: n.code })).data, out = {};
let P = boot(await get()); out.before = [P.isOpen(P.ITEMS.find(i => i.id === "embergun")), P.ownsGun("lmg"), P.get().eq.suit];
const E = KEYS.filter(k => k.startsWith("g:eightsome:")), all = await call(admin, { a: "set", h, own: KEYS, ie: { gun: "embergun", tag: "legend" } }); out.set = !!all.ok; out.n = KEYS.length; out.kept = KEYS.filter(k => !all.item.data.own[k]);
P = boot(await get()); out.open = P.ITEMS.every(i => P.isOpen(i)) && Object.keys(P.GUN_COIN).every(w => P.ownsGun(w)); out.eq = P.get().eq; out.xp = P.get().xp;
P.award({ surv: 60, place: 8, places: 8, win: false, kills: 1 }); out.after = P.get().eq.gun;
await call(admin, { a: "set", h, unown: E }); P = boot(await get()); out.back = [P.isOpen(P.ITEMS.find(i => i.id === "embergun")), P.ownsGun("lmg"), P.get().eq.gun, P.get().eq.suit, P.get().xp];
const n2 = await call(prof, { a: "new", nick: "🐻 첫손님", data: { coins: 0 } }), h2 = raw.prepare("SELECT h FROM profiles WHERE h != ?").get(h).h; await call(admin, { a: "set", h: h2, own: ["g:eightsome:skin:dragon"], ie: { suit: "dragon", helmet: "<b>" } }); P = boot((await call(prof, { a: "get", code: n2.code })).data); out.fresh = [P.get().eq.suit, P.get().eq.helmet, P.get().xp];
console.log(JSON.stringify(out)); process.exit(0);
"""


class AdminItems(unittest.TestCase):
    def test_every_game_with_locked_items_is_listed(self):
        got = {}
        for it in build.load_grant_items(ROOT / "playground/games"):
            got.setdefault(it["g"], []).append(it)
        for g in ("eightsome", "raid", "mongle", "teotbat", "baramhansu"):
            self.assertTrue(got.get(g), g)

    @unittest.skipUnless(shutil.which("node"), "node 필요")
    def test_isle_list_is_fresh(self):
        r = subprocess.run(["node", str(ROOT / "tools/isle_items.mjs"), "--check"], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    @unittest.skipUnless(shutil.which("node"), "node 필요")
    def test_grant_wear_take_back(self):
        keys = [f"g:{i['g']}:{i['k']}:{i['id']}" for i in build.load_grant_items(ROOT / "playground/games") + build.GAME_ITEMS]
        keys += [f"d:{d['g']}:{d['id']}" for d in build.DESIGNS] + [f"h:{d['g']}:{d['id']}" for d in build.THEMES]
        api = ROOT / "playground/functions/api"
        r = subprocess.run(["node", "--input-type=module", "-e", JS, (api / "profile.js").as_uri(), (api / "admin.js").as_uri(), str(ROOT / "playground/static/duel-app")],
                           input=json.dumps(keys), capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-1500:])
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["before"], [False, False, "desert"])
        self.assertEqual((o["set"], o["kept"], o["open"]), (True, [], True))
        self.assertLessEqual(len(set(keys)), 480)  # admin.js 는 한 번에 500개까지 받는다
        self.assertEqual((o["eq"]["gun"], o["eq"]["tag"], o["eq"]["suit"], o["xp"], o["after"]), ("embergun", "legend", "desert", 900, "embergun"))
        self.assertEqual(o["back"], [False, False, None, "desert", 900])
        self.assertEqual(o["fresh"], ["dragon", None, 0])


if __name__ == "__main__":
    unittest.main()
