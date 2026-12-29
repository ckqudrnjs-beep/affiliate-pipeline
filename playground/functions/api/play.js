// 게임별 이용자 수 누적 기록 (2026-12-05 BK "오락실 게임 별로 인원 기록을 지속적으로 누적"). 관리자(/admin)에서만 본다.
// POST /api/play?g=<게임>&k=o → 그 게임 페이지를 연 사람(브라우저마다 게임마다 하루 1번만 보냄)
// POST /api/play?g=<게임>&k=p → 한 판이 끝남(모든 게임이 판 끝에 부르는 Bonus.played 에서 보냄. 같은 게임 3초 안 중복은 브라우저가 거름)
// - 방문자 수(visit.js)와 같은 방식: 원본 IP는 저장하지 않는다. (IP+게임+날짜+비밀값) 해시 앞 16자리와 그 사람의 오늘 판 수만 그날 하루 두고,
//   지난날은 날짜·게임별 숫자 3개(연 사람·플레이한 사람·판 수, game_daily)로 접은 뒤 해시를 지운다 → 이 숫자가 계속 쌓이는 기록이다.
// - 게임 목록을 따로 적지 않는다: /games/<slug> 주소에서 slug 를 그대로 받으므로 새 게임도 올리는 날부터 자동으로 센다.
//   대신 이상한 이름이 끝없이 쌓이지 않게 slug 모양(영문 소문자·숫자 2~11자)과 하루 게임 수 상한(MAXG)을 둔다.
// - 아이디(프로필 별명)별 기록(2026-12-05 BK '아이디 날짜 등' → 카드 '프로필 별명별로 남기기'): 프로필(복구 코드)이 있는 사람이 판을 끝내면
//   본문 {c: 복구 코드, s: 점수} 를 함께 보낸다. 코드는 저장하지 않고 프로필 표와 같은 해시(h)로 바꿔, 그 프로필이 진짜 있을 때만
//   pgame(h, game, day, nick, n 판 수, best 최고 점수)에 쌓는다. 지우지 않는 기록이다. 프로필 삭제(profile.js del) 때 같이 지우고, 복구 코드 재발급(admin reissue) 때 h 를 옮긴다.
//   프로필 없는 사람은 위 숫자로만 센다(이름·연락처 없음).
// - 같은 사람 하루 판 수는 PCAP 까지만(새로 고침 장난으로 부풀리지 못하게). 봇·자동화 브라우저는 세지 않는다.
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|phantom|selenium|puppeteer|playwright|python|curl|wget|go-http|okhttp|axios|node-fetch|yeti|gtmetrix|pingdom|uptime/i;
export const SLUG = /^[a-z0-9]{2,11}$/;
export const MAXG = 60, PCAP = 300, SMAX = 1e9;
import { pushSoon } from "../../lib/tgpush.js";
import { normCode } from "./profile.js";
const kst = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

let ready = false;
export async function ensurePlays(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS gplay (day TEXT NOT NULL, game TEXT NOT NULL, h TEXT NOT NULL, p INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, game, h)) WITHOUT ROWID"),
    db.prepare("CREATE TABLE IF NOT EXISTS pgame (h TEXT NOT NULL, game TEXT NOT NULL, day TEXT NOT NULL, nick TEXT NOT NULL, n INTEGER NOT NULL, best INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (h, game, day)) WITHOUT ROWID"),
    db.prepare("CREATE TABLE IF NOT EXISTS game_daily (day TEXT NOT NULL, game TEXT NOT NULL, users INTEGER NOT NULL, players INTEGER NOT NULL, plays INTEGER NOT NULL, PRIMARY KEY (day, game)) WITHOUT ROWID"),
  ]);
  ready = true;
}

// 오늘 이전 날짜의 해시를 날짜·게임별 숫자로 접고 지운다(한 묶음 = 한 트랜잭션). 자정 직전 늦은 요청도 더해진다.
export async function rollupPlays(db, today = kst()) {
  await db.batch([
    db.prepare("INSERT INTO game_daily (day, game, users, players, plays) SELECT day, game, COUNT(*), SUM(p > 0), SUM(p) FROM gplay WHERE day < ? GROUP BY day, game "
      + "ON CONFLICT(day, game) DO UPDATE SET users = users + excluded.users, players = players + excluded.players, plays = plays + excluded.plays").bind(today),
    db.prepare("DELETE FROM gplay WHERE day < ?").bind(today),
  ]);
}

// 관리자용: 오늘(실시간) + 지난 날짜별 기록 전부(게임 수 × 날짜 수라 작다). 화면이 기간별로 더해서 보여 준다.
export async function gameStats(db) {
  await ensurePlays(db);
  const today = kst();
  await rollupPlays(db, today);
  const t = await db.prepare("SELECT game, COUNT(*) AS users, SUM(p > 0) AS players, SUM(p) AS plays FROM gplay WHERE day = ? GROUP BY game").bind(today).all();
  const d = await db.prepare("SELECT day, game, users, players, plays FROM game_daily ORDER BY day DESC LIMIT 20000").all();
  const rows = (t.results || []).map((r) => ({ day: today, game: r.game, users: r.users || 0, players: r.players || 0, plays: r.plays || 0 })).concat(d.results || []);
  const since = rows.reduce((m, r) => (r.day < m ? r.day : m), today);
  return { today, since, rows };
}

// 관리자용 아이디별 기록: 게임(선택)·최근 days 일(0 = 전체), 사람마다 판 수·최고 점수·처음/마지막 날, 그리고 한 사람의 날짜별 기록
export async function profileGames(db, { game = "", days = 30, h = "" } = {}) {
  await ensurePlays(db);
  const today = kst(), from = days > 0 ? kst(Date.now() - (days - 1) * 864e5) : "0000-00-00";
  if (h) {
    const { results } = await db.prepare("SELECT g.day, g.game, g.n, g.best, COALESCE(p.nick, g.nick) AS nick FROM pgame g LEFT JOIN profiles p ON p.h = g.h WHERE g.h = ? ORDER BY g.day DESC, g.game LIMIT 500").bind(h).all();
    return { today, list: results || [] };
  }
  const g = SLUG.test(game) ? game : "";
  const { results } = await db.prepare("SELECT g.h, COALESCE(p.nick, g.nick) AS nick, SUM(g.n) AS n, MAX(g.best) AS best, COUNT(DISTINCT g.day) AS days, COUNT(DISTINCT g.game) AS games, MIN(g.day) AS first, MAX(g.day) AS last "
    + "FROM pgame g LEFT JOIN profiles p ON p.h = g.h WHERE g.day >= ? AND (? = '' OR g.game = ?) GROUP BY g.h ORDER BY n DESC, last DESC LIMIT 200").bind(from, g, g).all();
  return { today, list: results || [] };
}

// 프로필 있는 사람의 한 판: 코드 → 해시, 프로필이 있을 때만 기록(별명은 그때의 프로필 별명)
async function profilePlay(db, env, request, game, day) {
  const t = await request.text();
  if (!t || t.length > 300) return;
  let b; try { b = JSON.parse(t); } catch { return; }
  const c = normCode(b && b.c);
  if (!c) return;
  const ph = await sha(`${c}|${env.VOTE_SALT || ""}`);
  const pr = await db.prepare("SELECT nick FROM profiles WHERE h = ?").bind(ph).first();
  if (!pr) return;
  const s = Math.max(0, Math.min(SMAX, Math.floor(Number(b.s) || 0)));
  await db.prepare(`INSERT INTO pgame (h, game, day, nick, n, best) VALUES (?, ?, ?, ?, 1, ?) ON CONFLICT(h, game, day) DO UPDATE SET n = MIN(n + 1, ${PCAP}), best = MAX(best, excluded.best), nick = excluded.nick`)
    .bind(ph, game, day, pr.nick, s).run();
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB) return none();
  const ua = request.headers.get("user-agent") || "";
  if (ua.length < 20 || BOT.test(ua)) return none();
  if ((request.headers.get("origin") || "") !== "https://5raksil.com") return none(); // 다른 사이트가 숫자를 부풀리지 못하게
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip) return none();
  const u = new URL(request.url), game = u.searchParams.get("g") || "", k = u.searchParams.get("k");
  if (!SLUG.test(game) || (k !== "o" && k !== "p")) return none();
  pushSoon(env, waitUntil);   // 밤에 온 게시판 글 알림을 아침 첫 판에(lib/tgpush.js)
  const db = env.DB, day = kst();
  await ensurePlays(db);
  // 오늘 처음 보는 게임 이름이면, 오늘 게임 수가 상한 미만일 때만 받는다
  const seen = await db.prepare("SELECT 1 AS x FROM gplay WHERE day = ? AND game = ? LIMIT 1").bind(day, game).first();
  if (!seen) {
    const c = await db.prepare("SELECT COUNT(DISTINCT game) AS n FROM gplay WHERE day = ?").bind(day).first();
    if (c && c.n >= MAXG) return none();
    // 2026-12-09: 그 게임의 오늘 첫 기록일 때 지난날을 접는다 → 관리자 화면을 안 열어도 game_daily 가 매일 채워진다
    // (전에는 관리자 화면·2% 확률일 때만 접어서, 12/6~ 기록이 gplay 에만 있고 game_daily 는 12/5 에서 멈춘 것처럼 보였다)
    if (!c || c.n === 0) { try { await rollupPlays(db, day); } catch { /* 다음에 */ } }
  }
  if (k === "p") { try { await profilePlay(db, env, request, game, day); } catch { /* 숫자 기록은 그대로 */ } }
  const h = (await sha(`${ip}|play|${game}|${day}|${env.VOTE_SALT || ""}`)).slice(0, 16);
  const r = k === "o"
    ? await db.prepare("INSERT OR IGNORE INTO gplay (day, game, h, p) VALUES (?, ?, ?, 0)").bind(day, game, h).run()
    : await db.prepare(`INSERT INTO gplay (day, game, h, p) VALUES (?, ?, ?, 1) ON CONFLICT(day, game, h) DO UPDATE SET p = MIN(p + 1, ${PCAP})`).bind(day, game, h).run();
  // 관리자가 한동안 안 봐도 해시가 쌓이지 않게: 가끔 지난날 정리
  if (r && r.meta && r.meta.changes && Math.random() < 0.02) { try { await rollupPlays(db, day); } catch { /* 다음에 */ } }
  return none();
}
