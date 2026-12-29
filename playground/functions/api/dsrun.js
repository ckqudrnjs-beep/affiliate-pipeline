// 얼음! 인형가게 판마다 가장 빠른 시간(2026-12-29). 화면이 보낸 시간은 믿지 않고, 조작 기록을 게임과 같은 규칙(static/dollshop-app/sim.js)으로 처음부터 다시 돌려 나온 시간만 저장한다.
// POST /api/dsrun {a:"run", n, v, rec, code}   → {saved, mine, rank, total, up:{nick, k}|null}   사탕을 하나도 안 남기고 나온 판만. 틀린 기록 400, 하루 확인 횟수 넘음 429
// POST /api/dsrun {a:"near", n, v, k, code?}   → {mine, rank, total, up}   걸음 수 k(내 기록이 있으면 더 빠른 쪽) 바로 위 사람 한 명
// POST /api/dsrun {a:"beat", v, code}          → {beat:{n, nick, d}|null}   내 기록을 나중에 앞지른 사람 가운데 가장 가까운 사람(첫 화면 한 줄, 5초 넘게 벌어졌으면 없음). d = 걸음 수 차이
//   rec = [걸음 수, 조작 번호, …] (sim.js recOk·inOf). 시간은 걸음(1/60초) 수. 조작 기록은 아무에게도 돌려주지 않는다(남의 판을 받아 다시 보내지 못하게)
// - 날짜로 지우지 않는 기록이라 프로필이 있어야 올라간다. 프로필이 없으면 need:"profile" 과 함께 순위만 보여 준다.
// - 규칙 번호(sim.js RULES)가 다르면 400 old. 판이나 규칙을 고쳐 번호를 올리면 board 이름이 바뀌어 빈 자리에서 새로 시작한다.
// - PLACE: 테스터 전용 동안의 자리 't'. 사이트 순위는 테스터를 빼므로(testers.hide) 따로 둔다. 모두에게 공개할 때 'p' 로 바꾸면 빈 자리에서 시작하고 순위 제외도 사이트 규칙대로 지킨다.
import { RULES, recOk, replay } from "../../static/dollshop-app/sim.js";
import { normCode } from "./profile.js";
import { banUntil, ipKey } from "./skyfb.js";
import { ensureTries, kst, sha } from "./score.js";
const GAME = "dollshop";
export const PLACE = "t", STAGES = 40, RUNS = 200, RUNSIP = 800, MAXBODY = 131072;   // 한 판 다시 돌리기 = CPU 0.03초 안쪽. 새 기록일 때만 보내므로 하루 200번이면 넉넉하다
const NEAR = 300;   // 5초
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const board = (n) => `${PLACE}${RULES}.${n}`;

let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS dsruns (board TEXT NOT NULL, h TEXT NOT NULL, nick TEXT NOT NULL, k INTEGER NOT NULL, at INTEGER NOT NULL, rec TEXT NOT NULL, PRIMARY KEY (board, h))"),
    db.prepare("CREATE INDEX IF NOT EXISTS dsruns_top ON dsruns(board, k, at)"),
    db.prepare("CREATE INDEX IF NOT EXISTS dsruns_h ON dsruns(h)"),
    db.prepare("CREATE TABLE IF NOT EXISTS testers (h TEXT PRIMARY KEY, nick TEXT NOT NULL, t TEXT NOT NULL, hide INTEGER NOT NULL DEFAULT 0)"),   // admin.js 와 같은 표
  ]);
  await ensureTries(db);
  ready = true;
}
// 복구 코드가 진짜 프로필이면 그 사람(별명도 서버에 있는 것), 아니면 h ""
async function who(env, request, b) {
  const salt = env.VOTE_SALT || "", ip = request.headers.get("cf-connecting-ip") || "0", c = normCode(b.code), h = c ? await sha(`${c}|${salt}`) : "";
  const pr = h ? await env.DB.prepare("SELECT nick FROM profiles WHERE h = ?").bind(h).first() : null;
  return { ip, ih: (await sha(`${ip}|${GAME}|${kst()}|${salt}`)).slice(0, 30), h: pr ? h : "", nick: pr ? pr.nick : "" };
}
// 지운 프로필의 줄은 안 보인다(되살리면 기록도 돌아옴). 공개 자리에서는 테스터 '순위 제외'도 뺀다
const HIDE = PLACE === "p" ? " AND NOT EXISTS (SELECT 1 FROM testers t WHERE t.h = r.h AND t.hide = 1)" : "";
const FROM = " FROM dsruns r JOIN profiles p ON p.h = r.h WHERE r.board = ?" + HIDE;
async function near(db, n, me, k) {
  const B = board(n), row = me.h ? await db.prepare("SELECT k, at FROM dsruns WHERE board = ? AND h = ?").bind(B, me.h).first() : null;
  const mine = row ? row.k : null, K = row && !(k < row.k) ? row.k : k, at = row && K === row.k ? row.at : Date.now();   // 아직 안 올라간 더 빠른 시간이면 그 시간으로 견줌
  const above = " AND r.h <> ? AND (r.k < ? OR (r.k = ? AND r.at < ?))", av = [B, me.h, K, K, at];
  const up = await db.prepare("SELECT p.nick AS nick, r.k AS k" + FROM + above + " ORDER BY r.k DESC, r.at DESC LIMIT 1").bind(...av).first();
  const c = await db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN r.k < ? OR (r.k = ? AND r.at < ?) THEN 1 ELSE 0 END), 0) AS u" + FROM + " AND r.h <> ?").bind(K, K, at, B, me.h).first();
  return { mine, rank: c.u + 1, others: c.n, up: up ? { nick: up.nick, k: up.k } : null };
}
async function spend(db, me) {
  const day = kst();
  for (const [h, max] of [[me.h.slice(0, 32), RUNS], ["ip" + me.ih, RUNSIP]]) {
    const t = await db.prepare("SELECT n FROM stries WHERE day = ? AND game = ? AND h = ?").bind(day, GAME, h).first();
    if (t && t.n >= max) return false;
    await db.prepare("INSERT INTO stries (day, game, h, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, game, h) DO UPDATE SET n = n + 1").bind(day, GAME, h).run();
  }
  return true;
}
// 시간은 날짜로 지우지 않는다. 지난 날의 횟수 줄과, 지운 지 30일이 지나 profile.js 가 내용까지 비운 프로필의 줄만 없앤다
export async function sweep(db) {
  await db.prepare("DELETE FROM stries WHERE game = ? AND day < ?").bind(GAME, kst()).run();
  try { await db.prepare("DELETE FROM dsruns WHERE h IN (SELECT h FROM ptrash WHERE data = '' AND nick = '' AND rev <> -1)").run(); } catch { /* 휴지통 표가 아직 없음 */ }
}

export async function onRequestPost({ request, env }) {
  if (+(request.headers.get("content-length") || 0) > MAXBODY) return json({ error: "big" }, 413);
  const text = await request.text();
  if (text.length > MAXBODY) return json({ error: "big" }, 413);
  let b; try { b = JSON.parse(text); } catch { return json({ error: "bad" }, 400); }
  if (!b || !["run", "near", "beat"].includes(b.a)) return json({ error: "bad" }, 400);
  if (b.v !== RULES) return json({ error: "old" }, 400);
  if (b.a !== "beat" && !(Number.isInteger(b.n) && b.n >= 1 && b.n <= STAGES)) return json({ error: "bad" }, 400);
  if (b.a === "near" && !(Number.isInteger(b.k) && b.k > 0 && b.k < 1e6)) return json({ error: "bad" }, 400);
  if (b.a === "run" && !recOk(b.rec)) return json({ error: "bad" }, 400);
  const db = env.DB;
  await ensure(db);
  const me = await who(env, request, b);
  if (b.a === "beat") {
    if (!me.h) return json({ beat: null });
    const r = await db.prepare("SELECT r.board AS b, p.nick AS nick, m.k - r.k AS d FROM dsruns m JOIN dsruns r ON r.board = m.board AND r.h <> m.h AND r.k < m.k AND r.at > m.at JOIN profiles p ON p.h = r.h WHERE m.h = ? AND m.board GLOB ?" + HIDE + " AND m.k - r.k <= ? ORDER BY d, r.at DESC LIMIT 1").bind(me.h, `${PLACE}${RULES}.*`, NEAR).first();
    return json({ beat: r ? { n: +r.b.split(".")[1], nick: r.nick, d: r.d } : null });
  }
  if (b.a === "near") return json(await near(db, b.n, me, b.k));
  const said = b.rec.reduce((s, x, i) => (i % 2 ? s : s + x), 0);   // 기록 길이 = 이 판이 걸렸다는 걸음 수(다시 돌리기 전 값싼 견줌에만 씀)
  if (!me.h) return json({ saved: false, need: "profile", ...(await near(db, b.n, me, said)) });
  try { if (await banUntil(env, [me.h, await ipKey(env, me.ip)])) return json({ saved: true, ...(await near(db, b.n, me, said)) }); } catch { /* 차단 표 없음 */ }   // 차단된 사람은 score.js 처럼 조용히 안 올림
  const cur = await db.prepare("SELECT k FROM dsruns WHERE board = ? AND h = ?").bind(board(b.n), me.h).first();
  if (cur && cur.k <= said) return json({ saved: true, ...(await near(db, b.n, me, said)) });   // 이미 같거나 더 빠른 내 기록이 있음
  if (!(await spend(db, me))) return json({ error: "limit" }, 429);
  const g = replay(b.n, b.rec);
  if (!g.over || !g.win || g.stars !== 3 || g.k !== said) return json({ error: "bad" }, 400);   // 안 끝난 판, 들킨 판, 사탕을 남긴 판, 끝난 뒤에도 줄이 더 붙은 기록
  await db.prepare("INSERT INTO dsruns (board, h, nick, k, at, rec) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(board, h) DO UPDATE SET nick = excluded.nick, k = excluded.k, at = excluded.at, rec = excluded.rec WHERE excluded.k < dsruns.k").bind(board(b.n), me.h, me.nick, g.k, Date.now(), JSON.stringify(b.rec)).run();
  if (Math.random() < 0.02) { try { await sweep(db); } catch { /* 다음에 */ } }
  return json({ saved: true, ...(await near(db, b.n, me, g.k)) });
}
