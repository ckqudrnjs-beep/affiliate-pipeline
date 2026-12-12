// GET  /api/score?game=spot&day=YYYY-MM-DD → TOP 10 [{nick, score}]
// GET  /api/score?game=spot&week=1           → 최근 7일 TOP 10 (프로필 있는 사람만, 사람마다 7일 중 최고 점수)
// POST /api/score {game, day, score, nick, code?} → 같은 사람(하루 해시)은 최고 점수만 남긴다.
//      code(복구 코드)가 맞고 별명이 그 프로필 별명이면 프로필 기록(pscores)에도 저장 → 7일 보관(BK 2026-11-14)
// POST /api/score {a:"mine", code}            → 내 최근 7일 기록(게임별 날짜별 최고 점수)
// 별명은 자동 생성 목록 조합, 또는 프로필 별명(아바타+이름, lib/nick.js 욕설·사칭 거르기 통과)만 허용. build.py ADJ/ANI와 같은 목록.
import { profileNickOk } from "../../lib/nick.js";
import { banUntil, ipKey } from "./skyfb.js";
import { normCode } from "./profile.js";
const ADJ = ["빠른", "느긋한", "용감한", "졸린", "배고픈", "신난", "수줍은", "똑똑한", "엉뚱한", "반짝이는", "조용한", "씩씩한", "날쌘", "포근한", "명랑한", "꼼꼼한"];
const ANI = ["수달", "고양이", "강아지", "판다", "펭귄", "다람쥐", "여우", "너구리", "부엉이", "고래", "토끼", "햄스터", "거북이", "사슴", "오리", "곰"];
const MAX = { raid: 400000, spot: 30000, dodge: 20000, stop: 20000, range: 5000000, starlight: 20000000, tongtong: 200000, tower: 100000, survivor: 3000000, starcandy: 200000,
  numpuzzle: 7000, lasso: 5000000, bag: 20000, hansang: 60000, pusher: 30000, duel: 25000 }; // 네온 듀얼 연승 도전: 10단계×(400+단계×100+시간 450+체력 300)+3000 ≈ 2만. 숫자 퍼즐: 5판×1000 + 시간 보너스 최대 1800. 네온 올가미: 한 고리 = 기본점 합 × 개수 × 콤보(최대 4) × 공명 2
const IPCAP = 20; // 같은 IP(와이파이·통신사 공유 IP)에서 하루 게임마다 따로 남는 익명 기록 수
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ago = (day, n) => new Date(Date.parse(day + "T00:00:00Z") - n * 864e5).toISOString().slice(0, 10);
let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS pscores (h TEXT NOT NULL, game TEXT NOT NULL, day TEXT NOT NULL, nick TEXT NOT NULL, score INTEGER NOT NULL, PRIMARY KEY (h, game, day))"),
    // 최근 7일 순위·오래된 기록 삭제가 표 전체를 읽지 않게(2026-11-14 트래픽 대비)
    db.prepare("CREATE INDEX IF NOT EXISTS pscores_gd ON pscores(game, day)"),
  ]);
  // 동점이면 먼저 달성한 사람이 위(BK 2026-11-15): 최고 점수를 낸 시각(ms). 이미 있으면 오류 → 무시
  for (const t of ["scores", "pscores"]) { try { await db.prepare(`ALTER TABLE ${t} ADD COLUMN at INTEGER`).run(); } catch {} }
  // 같은 IP 익명 줄 수 세기용(2026-12-06). 이미 있으면 오류 → 무시
  try { await db.prepare("ALTER TABLE scores ADD COLUMN ih TEXT").run(); } catch {}
  ready = true;
}
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function nickOk(n) {
  const p = String(n || "").split(" ");
  return (p.length === 3 && ADJ.includes(p[0]) && ANI.includes(p[1]) && /^\d{1,2}$/.test(p[2])) || profileNickOk(n);
}

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const game = u.searchParams.get("game"), day = u.searchParams.get("day") || kst();
  if (!(game in MAX) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return json([]);
  if (u.searchParams.get("week")) {
    await ensure(env.DB);
    const from = ago(kst(), 6);
    let r;
    try { r = await env.DB.prepare("SELECT COALESCE(p.nick, s.nick) AS nick, MAX(s.score) AS score, CASE WHEN t.h IS NULL THEN 0 ELSE 1 END AS t, json_extract(p.data, '$.title') AS ti, json_extract(p.data, '$.nc') AS nc FROM pscores s LEFT JOIN profiles p ON p.h = s.h LEFT JOIN testers t ON t.h = s.h WHERE s.game = ? AND s.day >= ? AND COALESCE(t.hide, 0) = 0 GROUP BY s.h ORDER BY score DESC, MIN(COALESCE(s.at, 0)) LIMIT 10").bind(game, from).all(); }
    catch {
      // testers 표가 아직 없으면(관리자 페이지를 안 열었으면) 테스터 표시 없이. 칭호(ti)는 프로필 data 에서
      try { r = await env.DB.prepare("SELECT COALESCE(p.nick, s.nick) AS nick, MAX(s.score) AS score, json_extract(p.data, '$.title') AS ti, json_extract(p.data, '$.nc') AS nc FROM pscores s LEFT JOIN profiles p ON p.h = s.h WHERE s.game = ? AND s.day >= ? GROUP BY s.h ORDER BY score DESC, MIN(COALESCE(s.at, 0)) LIMIT 10").bind(game, from).all(); }
      catch { r = await env.DB.prepare("SELECT COALESCE(p.nick, s.nick) AS nick, MAX(s.score) AS score FROM pscores s LEFT JOIN profiles p ON p.h = s.h WHERE s.game = ? AND s.day >= ? GROUP BY s.h ORDER BY score DESC, MIN(COALESCE(s.at, 0)) LIMIT 10").bind(game, from).all(); }
    }
    return json(r.results || []);
  }
  await ensure(env.DB);
  // 관리자가 지정한 테스터는 순위에 "테스터" 표시(t=1). '순위 제외'를 켠 테스터만 빠진다(BK 2026-11-13)
  let results;
  try { ({ results } = await env.DB.prepare("SELECT s.nick, s.score, CASE WHEN t.h IS NULL THEN 0 ELSE 1 END AS t FROM scores s LEFT JOIN testers t ON t.nick = s.nick WHERE s.day = ? AND s.game = ? AND COALESCE(t.hide, 0) = 0 ORDER BY s.score DESC, COALESCE(s.at, 0) LIMIT 10").bind(day, game).all()); }
  catch { ({ results } = await env.DB.prepare("SELECT nick, score FROM scores WHERE day = ? AND game = ? ORDER BY score DESC, COALESCE(at, 0) LIMIT 10").bind(day, game).all()); }
  return json(results);
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "bad" }, 400); }
  if (b && b.a === "mine") {
    const c = normCode(b.code);
    if (!c || !env.DB) return json({ error: "noprofile" }, 403);
    await ensure(env.DB);
    const h = await sha(`${c}|${env.VOTE_SALT || ""}`);
    const { results } = await env.DB.prepare("SELECT game, day, score FROM pscores WHERE h = ? AND day >= ? ORDER BY game, day DESC").bind(h, ago(kst(), 6)).all();
    return json({ list: results || [] });
  }
  const { game, day, nick } = b || {};
  const score = Math.floor(Number(b?.score));
  if (!(game in MAX) || day !== kst() || !nickOk(nick) || !(score > 0 && score <= MAX[game])) return json({ error: "bad" }, 400);
  await ensure(env.DB);
  const ip = request.headers.get("cf-connecting-ip") || "0";
  // 관리자가 차단한 사람(프로필 또는 기기)은 순위에 안 올림(응답은 똑같이 ok) — 2026-11-15 BK
  try { const c0 = normCode(b.code); if (await banUntil(env, [c0 && (await sha(`${c0}|${env.VOTE_SALT || ""}`)), await ipKey(env, ip)])) return json({ ok: true }); } catch {}
  // 한 사람 = 한 줄(2026-12-06 BK '기록 저장·순위 반영이 안 된다'): 예전에는 IP만으로 줄을 나눠서, 같은 와이파이·같은 통신사 IP를 쓰는
  // 여러 사람(또는 한 사람의 PC·휴대폰 두 프로필)이 한 줄을 같이 썼다 → 내 기록이 남의 별명으로 바뀌거나, 남의 높은 점수에 가려 안 보였다.
  // 이제 프로필이 있으면 프로필(복구 코드 해시)로, 없으면 IP+별명으로 줄을 나눈다. 같은 IP 익명 줄은 하루 게임마다 IPCAP 개까지만(별명 바꿔 도배 막기).
  const ih = (await sha(`${ip}|${game}|${day}|${env.VOTE_SALT || ""}`)).slice(0, 32); // 예전 줄 열쇠 = IP 묶음
  const c = normCode(b.code);
  const ph = c ? await sha(`${c}|${env.VOTE_SALT || ""}`) : "";
  const pr = ph && profileNickOk(nick) ? await env.DB.prepare("SELECT nick FROM profiles WHERE h = ?").bind(ph).first() : null;
  const mine = !!(pr && pr.nick === nick);
  const h = mine ? "p" + ph.slice(0, 31) : (await sha(`${ip}|${game}|${day}|${nick}|${env.VOTE_SALT || ""}`)).slice(0, 32);
  const have = await env.DB.prepare("SELECT 1 AS x FROM scores WHERE day = ? AND game = ? AND h = ?").bind(day, game, h).first();
  if (!have) {
    // 바뀌기 전에 같은 IP 줄로 오늘 올린 내 기록(같은 별명)이 있으면 새 열쇠로 옮긴다(배포한 날 같은 사람이 두 줄로 보이지 않게)
    const r0 = await env.DB.prepare("UPDATE OR IGNORE scores SET h = ?, ih = ? WHERE day = ? AND game = ? AND h = ? AND nick = ?").bind(h, ih, day, game, ih, nick).run();
    if (!(r0.meta && r0.meta.changes) && !mine) {
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM scores WHERE day = ? AND game = ? AND ih = ? AND h NOT LIKE 'p%'").bind(day, game, ih).first();
      if (n && n.n >= IPCAP) return json({ ok: true });
    }
  }
  await env.DB.prepare("INSERT INTO scores (day, game, h, nick, score, at, ih) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(day, game, h) DO UPDATE SET at = CASE WHEN excluded.score > score THEN excluded.at ELSE at END, score = MAX(score, excluded.score), nick = excluded.nick, ih = excluded.ih").bind(day, game, h, nick, score, Date.now(), ih).run();
  // 오래된 기록 삭제는 매번 대신 가끔만(기록 50번에 한 번쯤)
  if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM scores WHERE day < date(?, '-7 day')").bind(day).run();
  // 프로필 기록(7일 보관): 복구 코드가 맞고 별명이 그 프로필 별명일 때만
  {
    if (mine) {
      await env.DB.prepare("INSERT INTO pscores (h, game, day, nick, score, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(h, game, day) DO UPDATE SET at = CASE WHEN excluded.score > score THEN excluded.at ELSE at END, score = MAX(score, excluded.score), nick = excluded.nick").bind(ph, game, day, nick, score, Date.now()).run();
      if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM pscores WHERE game = ? AND day < ?").bind(game, ago(day, 6)).run();
    }
  }
  return json({ ok: true });
}
