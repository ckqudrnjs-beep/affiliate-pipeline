"""끊어진 하늘 순위 '어둠 굴 이번 주'(wk, playground/functions/api/skyrank.js, 2026-12-07 6→7 '주마다 바뀌는 굴 + 순위'):
진짜 SQLite(node:sqlite)로 D1 흉내. wk 칸이 없던 옛 표에 칸이 덧붙고(옛 줄은 그대로), 저장 기록의 flags.dgW 가 순위에 오르며,
말이 안 되는 기록(너무 빠름·레벨보다 너무 깊음·이상한 주·미래 시각)은 0 으로 빠지는지 본다.
r16: 사다리가 레벨 근처에서 시작(깊이 1 적 Lv = max(8, 레벨−5), 깊이마다 +3), dgW.t(그 판 걸린 초)·dgW.lv(그때 레벨),
같은 깊이는 시간 짧은 순 → 먼저 깬 순, 시간 없는 옛 기록은 같은 깊이에서 뒤. wk_t 칸이 덧붙는지도 본다."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"

JS = r"""
const { DatabaseSync } = await import("node:sqlite");
const R = await import(process.argv[1]);
const sq = new DatabaseSync(":memory:");
const db = { prepare(q){ let a=[]; const o={ bind(...v){a=v;return o;},
  async first(){ return sq.prepare(q).get(...a) ?? null; }, async all(){ return {results: sq.prepare(q).all(...a)}; },
  async run(){ const r=sq.prepare(q).run(...a); return {meta:{changes:Number(r.changes)}}; } }; return o; },
  async batch(L){ for (const s of L) await s.run(); } };
const env = { DB: db };
// wk 칸이 생기기 전의 표(바람탑·날리기 칸까지 있음) + 옛 줄 하나
sq.exec("CREATE TABLE sky_rank (h TEXT NOT NULL, cls TEXT NOT NULL, nick TEXT NOT NULL, lang TEXT NOT NULL, lv INTEGER NOT NULL, lv_at INTEGER NOT NULL, end_t INTEGER, dmax INTEGER, dmax_at INTEGER, b0 INTEGER NOT NULL DEFAULT 0, b1 INTEGER NOT NULL DEFAULT 0, b2 INTEGER NOT NULL DEFAULT 0, b3 INTEGER NOT NULL DEFAULT 0, b4 INTEGER NOT NULL DEFAULT 0, b5 INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, tw_wk TEXT, tw INTEGER NOT NULL DEFAULT 0, tw_at INTEGER NOT NULL DEFAULT 0, td_day TEXT, td INTEGER NOT NULL DEFAULT 0, td_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (h, cls))");
sq.exec("CREATE TABLE profiles (h TEXT PRIMARY KEY, nick TEXT NOT NULL)");
sq.exec("INSERT INTO sky_rank (h, cls, nick, lang, lv, lv_at, updated) VALUES ('old', 'warden', '🐱 옛사람', 'ko', 50, 1, 1)");
for (const [h, n] of [["a", "🐱 하나"], ["b", "🐱 둘"], ["c", "🐱 셋"], ["d", "🐱 넷"], ["e", "🐱 다섯"], ["f", "🐱 여섯"], ["g", "🐱 일곱"]]) sq.prepare("INSERT INTO profiles VALUES (?, ?)").run(h, n);
const wk = R.weekKey(), now = Date.now();
const save = (cls, lv, play, dgW) => ({ v: 1, cls, lv, play, t: now, lang: "ko", q: {}, flags: { dgW } });
await R.rankUpsert(env, "a", save("warden", 40, 9000, { wk, best: 6, at: now - 5000, t: 300, lv: 40 }));   // 같은 깊이, 더 빠름 → 위
await R.rankUpsert(env, "b", save("ringer", 40, 9000, { wk, best: 6, at: now - 9000, t: 420, lv: 38 }));   // 같은 깊이, 먼저 깼지만 느림
await R.rankUpsert(env, "g", save("ringer", 30, 9000, { wk, best: 6, at: now - 99000 }));                  // 시간 없는 옛 기록 → 같은 깊이에서 뒤
await R.rankUpsert(env, "c", save("drifter", 12, 9000, { wk, best: 30, at: now, t: 900, lv: 12 }));        // 깊이 30 = 적 Lv 95 > 12+60 → 빠짐
await R.rankUpsert(env, "d", save("trapper", 40, 200, { wk, best: 5, at: now }));                          // 깊이 5를 200초에 → 빠짐
await R.rankUpsert(env, "e", save("drifter", 20, 9000, { wk, best: 4, at: now, t: 300, lv: 45 }));         // 그때 레벨이 지금보다 높음 → 빠짐
await R.rankUpsert(env, "f", save("trapper", 40, 9000, { wk, best: 4, at: now, t: 20, lv: 40 }));          // 한 판 20초 → 빠짐
const get = async (k) => JSON.parse(await (await R.onRequestGet({ request: new Request(`https://x/api/skyrank?k=${k}&lang=all`), env })).text());
const out = { wk: await get("wk"), lv: await get("lv"), cols: sq.prepare("PRAGMA table_info(sky_rank)").all().map(c => c.name),
  old: sq.prepare("SELECT nick, lv, wk, wk_key FROM sky_rank WHERE h = 'old'").get(),
  oldweek: R.rankRow(save("warden", 40, 9000, { wk: "2020-01-06", best: 3, at: 1 })).wk,
  future: R.rankRow(save("warden", 40, 9000, { wk, best: 3, at: now + 9e7 })).wk,
  cap: R.rankRow(save("warden", 120, 1e6, { wk, best: 999, at: 1 })).wk,
  none: R.rankRow(save("warden", 40, 9000, undefined)).wk,
  lvf: [1, 2, 10].map(d => R.wkLv(d, 60)).concat([R.wkLv(1, 3), R.wkLv(40, 99)]),
  deep: R.rankRow(save("warden", 60, 99999, { wk, best: 12, at: now, t: 700, lv: 60 })) };
await R.rankUpsert(env, "a", save("warden", 40, 9000, { wk, best: 7, at: now, t: 800, lv: 40 }));  // 더 깊이 → 갱신
out.wk2 = await get("wk");
console.log(JSON.stringify(out));
"""


def _node_sqlite():
    if not shutil.which("node"):
        return False
    r = subprocess.run(["node", "-e", "require('node:sqlite')"], capture_output=True)
    return r.returncode == 0


@unittest.skipUnless(_node_sqlite(), "node:sqlite 없음")
class SkyRankWeeklyHollow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        p = (PG / "functions/api/skyrank.js").as_uri()
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", JS, p], capture_output=True, text=True, check=True)
        cls.o = json.loads(r.stdout)

    def test_columns_added_old_row_kept(self):
        for c in ("wk_key", "wk", "wk_at", "wk_t", "td", "tw"):
            self.assertIn(c, self.o["cols"])
        self.assertEqual(self.o["old"], {"nick": "🐱 옛사람", "lv": 50, "wk": 0, "wk_key": None})

    def test_weekly_list_order_and_caps(self):
        L = self.o["wk"]["list"]
        self.assertEqual([(r["nick"], r["v"], r["t"]) for r in L], [("🐱 하나", 6, 300), ("🐱 둘", 6, 420), ("🐱 일곱", 6, None)])  # 같은 깊이는 빠른 시간 → 시간 없는 옛 기록, c·d·e·f 는 빠짐
        self.assertEqual([(r["v"], r["t"]) for r in self.o["wk2"]["list"]], [(7, 800), (6, 420), (6, None)])
        self.assertTrue(self.o["lv"]["list"])  # 다른 순위는 그대로

    def test_sanity(self):
        self.assertEqual(self.o["oldweek"], 3)  # 지난주 기록은 저장되지만 목록(이번 주 열쇠)에서 빠진다
        self.assertEqual((self.o["future"], self.o["cap"], self.o["none"]), (0, 40, 0))

    def test_ladder_near_level(self):
        self.assertEqual(self.o["lvf"], [55, 58, 82, 8, 99])  # 깊이 1 = max(8, 레벨−5), 깊이마다 +3, 최대 99
        d = self.o["deep"]
        self.assertEqual((d["wk"], d["wkT"]), (12, 700))


if __name__ == "__main__":
    unittest.main()
