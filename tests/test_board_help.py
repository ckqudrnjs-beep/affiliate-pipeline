"""게시판 문의·복구 칸(2026-12-15 BK '복구 요청 관리할 게시판'): board.js·admin.js 를 진짜 SQLite(node:sqlite)로 만든 가짜 D1 위에서 돌린다.
- help 글은 늘 비밀글 / 프로필 없는 복구 요청은 IP 하루 3번 / 접수번호+확인 문구가 맞아야 답변을 본다 / 관리자 발급 코드는 그 답변에만 들어간다."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

JS = r"""
const { DatabaseSync } = await import("node:sqlite");
const raw = new DatabaseSync(":memory:");
const norm = (v) => v.map((x) => (x === undefined ? null : typeof x === "boolean" ? (x ? 1 : 0) : x));
function stmt(sql, args = []) {
  return {
    sql, args,
    bind(...v) { return stmt(sql, norm(v)); },
    async first() { const r = raw.prepare(sql).get(...args); return r ? { ...r } : null; },
    async all() { return { results: raw.prepare(sql).all(...args).map((r) => ({ ...r })) }; },
    async run() { const r = raw.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
  };
}
const DB = { prepare: (s) => stmt(s), async batch(list) { const out = []; for (const s of list) out.push(await s.run()); return out; } };
const env = { DB, VOTE_SALT: "salt", ADMIN_KEY: "admin-key-123456" };
const [boardUrl, adminUrl, profUrl] = process.argv.slice(1);
const board = await import(boardUrl), admin = await import(adminUrl), prof = await import(profUrl);
const call = async (mod, b, ip = "1.1.1.1", hdr = {}) => {
  const r = await mod.onRequestPost({ request: new Request("https://x/api", { method: "POST", headers: { "cf-connecting-ip": ip, "content-type": "application/json", ...hdr }, body: JSON.stringify(b) }), env });
  return { st: r.status, j: await r.json() };
};
const adm = (b) => call(admin, b, "9.9.9.9", { "x-admin-key": env.ADMIN_KEY });
const out = {};
// 프로필 둘: 글쓴이, 그리고 코드를 잃어버린 '냥이왕'
const me = (await call(prof, { a: "new", nick: "🐱 글쓴이", data: { coins: 3 } })).j.code;
const lost = (await call(prof, { a: "new", nick: "🐶 냥이왕", data: { coins: 42, days: 17, last: "2026-12-10", own: { "d:tongtong:astro": 1 } } }, "2.2.2.2")).j.code;
// 1) help 글은 secret 을 안 줘도 비밀글
const w = await call(board, { a: "write", code: me, title: "프로필 문의", body: "코인이 안 보여요", secret: false, cat: "help" });
out.forced = (await DB.prepare("SELECT secret, cat FROM posts WHERE id = ?").bind(w.j.id).first());
out.otherRead = (await call(board, { a: "read", id: w.j.id }, "3.3.3.3")).st;
out.ownRead = (await call(board, { a: "read", id: w.j.id, code: me })).st;
out.pubList = (await (await board.onRequestGet({ request: new Request("https://x/api/board?cat=help"), env })).json()).list;
// 2) 프로필 없는 복구 요청: 개인정보는 막히고, 같은 IP 하루 3번까지
out.badReq = (await call(board, { a: "req", nick: "냥이왕", prog: "전화 010-1234-5678", game: "eightsome" }, "5.5.5.5")).st;
const reqs = [];
for (let i = 0; i < 4; i++) reqs.push(await call(board, { a: "req", nick: "냥이왕", game: "eightsome", gname: "에잇섬", last: "week", prog: "레벨 7, 우주인 스킨, 코인 40쯤", why: "newdev" }, "5.5.5.5"));
out.reqSt = reqs.map((r) => r.st);
const t = reqs[0].j;
out.phrase = t.phrase;
out.otherIp = (await call(board, { a: "req", nick: "다른사람", why: "wiped" }, "6.6.6.6")).st;
out.storedH = (await DB.prepare("SELECT h, nick, secret, cat FROM posts WHERE id = ?").bind(t.id).first());
// 3) 내 요청 보기: 맞는 문구 / 틀린 문구 / 다른 번호
out.right = await call(board, { a: "ticket", id: t.id, phrase: t.phrase.toLowerCase() }, "7.7.7.7");
const wrong = t.phrase[0] === "A" ? "B" + t.phrase.slice(1) : "A" + t.phrase.slice(1);
out.wrong = await call(board, { a: "ticket", id: t.id, phrase: wrong }, "7.7.7.7");
out.otherId = await call(board, { a: "ticket", id: reqs[1].j.id, phrase: t.phrase }, "7.7.7.7");
out.readAsPost = (await call(board, { a: "read", id: t.id }, "7.7.7.7")).st;
// 4) 관리자: 목록(답변 안 한 것 먼저 + 같은 이름 프로필 요약) → 새 코드 발급이 답변에만
out.noKey = (await call(admin, { a: "help" }, "8.8.8.8")).st;
const hl = (await adm({ a: "help" })).j;
out.open = hl.open;
const item = hl.list.find((x) => x.id === t.id);
out.cand = item.cand.map((c) => ({ nick: c.nick, coins: c.coins, days: c.days, last: c.last, skins: c.skins, isle: c.isle }));
out.stats = (await adm({ a: "stats" })).j.help;
const iss = await adm({ a: "helpissue", id: t.id, h: item.cand[0].h });
out.issue = iss;
out.afterTicket = (await call(board, { a: "ticket", id: t.id, phrase: t.phrase }, "7.7.7.7")).j;
const m = (out.afterTicket.reply || "").match(/[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}/);
out.newCode = m && m[0];
out.newWorks = (await call(prof, { a: "get", code: out.newCode }, "4.4.4.4")).j.nick;
out.oldDead = (await call(prof, { a: "get", code: lost }, "4.4.4.4")).st;
out.log = (await adm({ a: "log" })).j.list;
out.openAfter = (await adm({ a: "help" })).j.open;
// 받아 적은 뒤 지우기
out.tdone = (await call(board, { a: "tdone", id: t.id, phrase: t.phrase }, "7.7.7.7")).j;
out.afterDone = (await call(board, { a: "ticket", id: t.id, phrase: t.phrase }, "7.7.7.7")).j.reply;
// 틀린 문구는 하루 20번에서 막힘
let last;
for (let i = 0; i < 21; i++) last = await call(board, { a: "ticket", id: t.id, phrase: wrong }, "10.0.0.1");
out.bruteSt = last.st;
out.bruteThenRight = (await call(board, { a: "ticket", id: t.id, phrase: t.phrase }, "10.0.0.1")).st;
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class BoardHelp(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        api = ROOT / "playground/functions/api"
        r = subprocess.run(["node", "--no-warnings", "--input-type=module", "-e", JS,
                            (api / "board.js").as_uri(), (api / "admin.js").as_uri(), (api / "profile.js").as_uri()],
                           capture_output=True, text=True)
        if r.returncode or "node:sqlite" in r.stderr:
            raise unittest.SkipTest("node:sqlite 없음 또는 실행 실패: " + r.stderr[-400:])
        cls.o = json.loads(r.stdout)

    def test_help_posts_forced_secret(self):
        self.assertEqual(self.o["forced"], {"secret": 1, "cat": "help"})
        self.assertEqual(self.o["otherRead"], 403)
        self.assertEqual(self.o["ownRead"], 200)
        for p in self.o["pubList"]:
            self.assertEqual(p["title"], "🔒 비밀글입니다")
            self.assertNotIn("냥이왕", p["nick"])  # 복구 요청의 주장 별명은 목록에 안 보임

    def test_request_rate_limit_and_filters(self):
        self.assertEqual(self.o["badReq"], 400)
        self.assertEqual(self.o["reqSt"], [200, 200, 200, 429])
        self.assertEqual(self.o["otherIp"], 200)
        self.assertRegex(self.o["phrase"], r"^[A-HJ-NP-Z2-9]{6}$")

    def test_phrase_only_hash_stored(self):
        s = self.o["storedH"]
        self.assertTrue(s["h"].startswith("req:"))
        self.assertNotIn(self.o["phrase"], s["h"])
        self.assertEqual((s["secret"], s["cat"]), (1, "help"))
        self.assertEqual(s["nick"], "(복구요청) 냥이왕")

    def test_ticket_right_and_wrong(self):
        self.assertEqual(self.o["right"]["st"], 200)
        self.assertIn("에잇섬", self.o["right"]["j"]["body"])
        self.assertIsNone(self.o["right"]["j"]["reply"])
        self.assertEqual(self.o["wrong"]["st"], 404)
        self.assertEqual(self.o["otherId"]["st"], 404)
        self.assertEqual(self.o["readAsPost"], 403)
        self.assertEqual(self.o["bruteSt"], 429)
        self.assertEqual(self.o["bruteThenRight"], 429)

    def test_admin_list_and_reissue_to_ticket(self):
        self.assertEqual(self.o["noKey"], 401)
        self.assertGreaterEqual(self.o["open"], 4)
        self.assertEqual(self.o["stats"], self.o["open"])
        self.assertEqual(self.o["cand"], [{"nick": "🐶 냥이왕", "coins": 42, "days": 17, "last": "2026-12-10", "skins": 1, "isle": None}])
        self.assertTrue(self.o["issue"]["j"]["ok"])
        self.assertNotIn("code", self.o["issue"]["j"])
        self.assertTrue(self.o["newCode"])
        self.assertEqual(self.o["newWorks"], "🐶 냥이왕")
        self.assertEqual(self.o["oldDead"], 410)   # 12/25: 옛 코드는 "새 코드가 나왔어요"로 답한다(되살아나 복제본이 되지 않게)
        self.assertEqual(self.o["openAfter"], self.o["open"] - 1)
        # 관리자 작업 기록에 새 코드 원문이 없다
        self.assertTrue(any(r["act"] == "helpissue" for r in self.o["log"]))
        self.assertNotIn(self.o["newCode"], json.dumps(self.o["log"], ensure_ascii=False))
        self.assertNotIn(self.o["newCode"].replace("-", ""), json.dumps(self.o["log"], ensure_ascii=False))

    def test_code_removed_after_done(self):
        self.assertTrue(self.o["tdone"]["ok"])
        self.assertNotIn(self.o["newCode"], self.o["afterDone"])
        self.assertIn("받아 감", self.o["afterDone"])


if __name__ == "__main__":
    unittest.main()
