"""5락실 게임별 이용자 수 누적(playground/functions/api/play.js, 2026-12-05 BK): 진짜 SQLite(node:sqlite)로 D1 흉내를 내서
연 사람·플레이한 사람·판 수가 쌓이고, 지난날은 날짜·게임별 숫자로 접히며(해시 삭제), 새 게임도 목록 수정 없이 세는지 본다."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PG = ROOT / "playground"

JS = r"""
const { DatabaseSync } = await import("node:sqlite");
const play = await import(process.argv[1]);
const sq = new DatabaseSync(":memory:");
// D1 흉내(prepare/bind/first/all/run/batch)
const db = { prepare(q){ let a=[]; const o={ bind(...v){a=v;return o;},
  async first(){ return sq.prepare(q).get(...a) ?? null; }, async all(){ return {results: sq.prepare(q).all(...a)}; },
  async run(){ const r=sq.prepare(q).run(...a); return {meta:{changes:Number(r.changes)}}; } }; return o; },
  async batch(L){ for (const s of L) await s.run(); } };
const env = { DB: db, VOTE_SALT: "s" };
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari";
const mk = (g, k, ip, o, body) => new Request(`https://5raksil.com/api/play?g=${g}&k=${k}`, {method:"POST",
  headers: {"user-agent": UA, "cf-connecting-ip": ip, "origin": o || "https://5raksil.com"}, body});
const CODE = "ABCDEFGHJKLM";
const PH = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(CODE + "|s")))].map((x) => x.toString(16).padStart(2, "0")).join("");
sq.exec("CREATE TABLE profiles (h TEXT PRIMARY KEY, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated TEXT NOT NULL)");
sq.prepare("INSERT INTO profiles VALUES (?, '🐱 몽글팬', '{}', 1, '2026-12-05')").run(PH);
const hit = async (...x) => (await play.onRequestPost({request: mk(...x), env})).status;
const out = {};
out.st = await hit("dodge", "o", "1.1.1.1");
await hit("dodge", "o", "1.1.1.1");           // 같은 사람 다시 열기 = 1명
await hit("dodge", "p", "1.1.1.1"); await hit("dodge", "p", "1.1.1.1");
await hit("dodge", "o", "2.2.2.2");           // 열기만
await hit("neonduel", "p", "3.3.3.3");        // 목록에 없는 새 게임도 센다
await hit("Bad-Name", "p", "3.3.3.3");        // 이상한 이름은 버림
await hit("dodge", "p", "4.4.4.4", "https://evil.example"); // 다른 사이트
// 프로필 있는 사람: 판 2번(점수 120, 300) → 아이디별 기록. 없는 코드·이상한 본문은 숫자로만
await hit("dodge", "p", "6.6.6.6", null, JSON.stringify({c: CODE, s: 120}));
await hit("dodge", "p", "6.6.6.6", null, JSON.stringify({c: CODE, s: 300}));
await hit("tower", "p", "6.6.6.6", null, JSON.stringify({c: "ZZZZZZZZZZZZ", s: 5}));
await hit("tower", "p", "7.7.7.7", null, "not json");
out.pg = await play.profileGames(db, {days: 0});
out.pday = await play.profileGames(db, {h: PH});
await play.onRequestPost({request: new Request("https://5raksil.com/api/play?g=dodge&k=p", {method:"POST", headers:{"user-agent":"Googlebot/2.1 (+http://www.google.com/bot.html)","cf-connecting-ip":"5.5.5.5","origin":"https://5raksil.com"}}), env});
out.today = (await play.gameStats(db)).rows;
// 어제 기록인 척 날짜를 옮기고 접기 → 숫자만 남고 해시는 지워짐
sq.prepare("UPDATE gplay SET day = '2026-01-01'").run();
await play.rollupPlays(db);
await play.rollupPlays(db);                    // 두 번 접어도 같은 숫자
out.daily = sq.prepare("SELECT * FROM game_daily ORDER BY game").all();
out.left = sq.prepare("SELECT COUNT(*) AS n FROM gplay").get().n;
out.stats = await play.gameStats(db);
// 관리자 화면을 안 열어도: 지난날 해시가 남아 있으면 오늘 첫 기록 때 저절로 접힌다(2026-12-09)
sq.prepare("INSERT INTO gplay (day, game, h, p) VALUES ('2026-01-02', 'dodge', 'aaaa', 2)").run();
await hit("tower", "o", "8.8.8.8");
out.auto = sq.prepare("SELECT users, plays FROM game_daily WHERE day = '2026-01-02' AND game = 'dodge'").get() ?? null;
out.autoLeft = sq.prepare("SELECT COUNT(*) AS n FROM gplay WHERE day < '2026-02-01'").get().n;
console.log(JSON.stringify(out));
"""


def _node_sqlite():
    if not shutil.which("node"):
        return False
    r = subprocess.run(["node", "-e", "require('node:sqlite')"], capture_output=True)
    return r.returncode == 0


@unittest.skipUnless(_node_sqlite(), "node:sqlite 없음")
class PlayCounter(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        p = (PG / "functions/api/play.js").as_uri()
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", JS, p], capture_output=True, text=True, check=True)
        cls.o = json.loads(r.stdout)

    def test_today_counts(self):
        t = {r["game"]: r for r in self.o["today"]}
        self.assertEqual(self.o["st"], 204)
        self.assertEqual((t["dodge"]["users"], t["dodge"]["players"], t["dodge"]["plays"]), (3, 2, 4))
        self.assertEqual((t["tower"]["users"], t["tower"]["plays"]), (2, 2))
        self.assertEqual((t["neonduel"]["users"], t["neonduel"]["plays"]), (1, 1))
        self.assertEqual(set(t), {"dodge", "neonduel", "tower"})  # 이상한 이름·다른 사이트·봇은 안 셈

    def test_rollup_keeps_numbers_drops_hashes(self):
        d = {r["game"]: r for r in self.o["daily"]}
        self.assertEqual((d["dodge"]["day"], d["dodge"]["users"], d["dodge"]["players"], d["dodge"]["plays"]), ("2026-01-01", 3, 2, 4))
        self.assertEqual(self.o["left"], 0)
        self.assertEqual(self.o["stats"]["since"], "2026-01-01")
        self.assertEqual(len(self.o["stats"]["rows"]), 3)

    def test_first_record_of_day_rolls_up_past_days(self):
        self.assertEqual(self.o["auto"], {"users": 1, "plays": 2})
        self.assertEqual(self.o["autoLeft"], 0)

    def test_profile_records_by_nick(self):
        pg = self.o["pg"]["list"]
        self.assertEqual(len(pg), 1)  # 없는 코드·본문 없는 사람은 아이디 기록 없음
        self.assertEqual((pg[0]["nick"], pg[0]["n"], pg[0]["best"], pg[0]["games"]), ("🐱 몽글팬", 2, 300, 1))
        self.assertEqual([(r["game"], r["n"], r["best"]) for r in self.o["pday"]["list"]], [("dodge", 2, 300)])
        self.assertNotIn("ABCDEFGHJKLM", json.dumps(self.o["pday"]))  # 코드 원문은 저장·노출 안 함


class PlayWiring(unittest.TestCase):
    def test_every_game_slug_fits_counter(self):
        pat = re.compile(r"^[a-z0-9]{2,11}$")
        for d in (PG / "games").iterdir():
            if (d / "meta.json").exists():
                self.assertRegex(d.name, pat, f"{d.name}: 게임별 이용자 수(play.js SLUG)에 안 맞는 이름")

    def test_every_game_reports_round_end(self):
        # 판 수·아이디별 기록은 게임이 판 끝을 알려야 잡힌다(Bonus.played / submitScore / nrPlay). 본체가 다른 파일이면 여기에 적는다.
        extra = {"duel": PG / "static/duel-app/game.js", "bottom60": PG / "static/equity-app/game.js"}
        pat = re.compile(r"played\(|submitScore\(|nrPlay\(")
        for d in (PG / "games").iterdir():
            if not (d / "meta.json").exists():
                continue
            src = (d / "game.js").read_text(encoding="utf-8") if (d / "game.js").exists() else ""
            if d.name in extra:
                src += extra[d.name].read_text(encoding="utf-8")
            self.assertRegex(src, pat, f"{d.name}: 판이 끝날 때 Bonus.played·submitScore·nrPlay 중 하나를 불러야 판 수가 잡혀요")

    def test_build_wires_beacon_and_admin(self):
        b = (PG / "build.py").read_text(encoding="utf-8")
        self.assertIn("{VISIT_JS}{SRC_JS}{GAMEPLAY_JS}</script>", b)  # 들어온 경로(src.js)도 같은 곳에
        self.assertEqual(b.count("{VISIT_JS}</script>"), 0)  # 방문자 신호가 있는 곳엔 게임 신호도
        self.assertGreaterEqual(b.count("window.nrPlay&&nrPlay(g)"), 2)  # 한국어·영어 Bonus.played
        a = (PG / "functions/api/admin.js").read_text(encoding="utf-8")
        self.assertIn('a === "games"', a)
        self.assertIn('a === "pgames"', a)
        self.assertIn("UPDATE pgame SET h", a)  # 복구 코드 재발급 때 기록 옮김
        self.assertIn("DELETE FROM pgame", (PG / "functions/api/profile.js").read_text(encoding="utf-8"))  # 프로필 삭제 때 같이 삭제


if __name__ == "__main__":
    unittest.main()
