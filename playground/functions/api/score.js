// GET  /api/score?game=spot&day=YYYY-MM-DD → TOP 10 [{nick, score}]
// GET  /api/score?game=spot&week=1           → 최근 7일 TOP 10 (프로필 있는 사람만, 사람마다 7일 중 최고 점수)
// POST /api/score {game, day, score, nick, code?} → 같은 사람(하루 해시)은 최고 점수만 남긴다.
//      code(복구 코드)가 맞고 별명이 그 프로필 별명이면 프로필 기록(pscores)에도 저장 → 7일 보관(BK 2026-11-14)
// POST /api/score {a:"mine", code}            → 내 최근 7일 기록(게임별 날짜별 최고 점수)
// POST /api/score {game:"isle", day, score, nick, code?, place, kills, secs, hp} → 에잇섬 '오늘의 섬'(2026-12-21): 서버가 순위·처치·시간·체력으로 점수를 다시 계산해 저장,
//      하루 3번까지만 받음(4번째는 429 {error:"limit"}). 응답 {ok, score, best, rank, left}. 다른 게임 요청은 그대로.
// POST {game:"binggeul", …} → 400: 빙글 탑 점수는 bgrun.js 가 입력을 다시 돌려 확인한 것만 이 파일의 저장 규칙을 빌려(verified) 넣는다. 읽기(GET)는 다른 게임과 같음(2026-12-27)
// 별명은 자동 생성 목록 조합, 또는 프로필 별명(아바타+이름, lib/nick.js 욕설·사칭 거르기 통과)만 허용. build.py ADJ/ANI와 같은 목록.
import { profileNickOk } from "../../lib/nick.js";
import { banUntil, ipKey } from "./skyfb.js";
import { normCode } from "./profile.js";
const ADJ = ["빠른", "느긋한", "용감한", "졸린", "배고픈", "신난", "수줍은", "똑똑한", "엉뚱한", "반짝이는", "조용한", "씩씩한", "날쌘", "포근한", "명랑한", "꼼꼼한"];
const ANI = ["수달", "고양이", "강아지", "판다", "펭귄", "다람쥐", "여우", "너구리", "부엉이", "고래", "토끼", "햄스터", "거북이", "사슴", "오리", "곰"];
const MAX = { raid: 400000, spot: 30000, dodge: 20000, stop: 20000, starlight: 20000000, tongtong: 200000, tower: 100000, survivor: 3000000, starcandy: 200000,
  numpuzzle: 7000, lasso: 5000000, isle: 9389, binggeul: 3199999, dollshop: 10000, baramhansu: 3600 }; // 숫자 퍼즐: 5판×1000 + 시간 보너스 최대 1800. 네온 올가미: 한 고리 = 기본점 합 × 개수 × 콤보(최대 4) × 공명 2. 에잇섬 오늘의 섬(isle): 아래 isleScore 최대 9,389. 얼음! 인형가게 오늘의 가게(dollshop): 90초. 한 번에 n개 넣기 = 8개까지 10×n(n+1)/2, 그 뒤로 하나에 60 + 아슬아슬 얼음 한 번에 최대 140. 자동 손 최고 2,010점, 이론으로도 6,000점 안쪽이라 1만. 바람한수 오늘의 한 수(baramhansu): 문제 셋 × (1,000 + 빠르기 최대 200) = 3,600
// 빙글 탑(binggeul) = 단계 × 100000 + 점수, 오늘의 탑은 완주(31단계)가 끝이라 최대 3,199,999
// 서버가 다시 돌려 확인한 점수만 받는 게임. 밖에서 온 요청에는 verified 가 없다(Pages 가 넘기는 값이 아님). 우리 서버 함수가 직접 부를 때만 넣는다
const VERIFIED = new Set(["binggeul"]);
export const IPCAP = 20; // 같은 IP(와이파이·통신사 공유 IP)에서 하루 게임마다 따로 남는 익명 기록 수
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ago = (day, n) => new Date(Date.parse(day + "T00:00:00Z") - n * 864e5).toISOString().slice(0, 10);
// ───────── 에잇섬 '오늘의 섬'(game "isle", 2026-12-21 BK 랭킹 1단계) ─────────
// 점수(화면 static/duel-app/island-daily.js scoreOf 와 같은 식 · tests/test_isle_daily.py 가 둘을 맞춰 봄. 기준 docs/DIRECTION.md 2026-12-21):
//   1위        = 7000 + 처치×300 + 빠르기×10 + 체력 칸      (처치 0~7 · 빠르기 = 6분(360초)에서 8초 빠를 때마다 1칸, 0~28 · 체력 칸 = 남은 체력÷10, 0~9) → 7,000 ~ 9,389
//   2~8위(탈락) = (8−순위)×1000 + 처치×100 + 10             (처치는 나보다 먼저 탈락한 사람 수+1 까지만, 많아야 6) → 10 ~ 6,610
//   순위가 먼저(1위는 어떤 탈락보다 높고 2위는 어떤 3위보다 높음) → 처치 → (1위만) 빠르기 → 체력. 낮은 칸을 다 채워도 윗칸 한 칸을 못 넘는다.
export const ISLE_TRIES = 3;      // 하루에 받는 기록 수(사람마다)
export const ISLE_MIN_WIN = 60;   // 1위 최소 경기 시간(초). 봇끼리만 돌린 판(씨앗 60개, island-sim.js 12/21)은 가장 짧은 판 144초·가운데 240초·가장 긴 판 371초 → 60초 안 1위는 받지 않음
export function isleScore(place, kills, secs, hp) {
  place = Math.max(1, Math.min(8, Math.floor(+place) || 8)); kills = Math.max(0, Math.floor(+kills) || 0);
  if (place === 1) return 7000 + Math.min(7, kills) * 300 + Math.max(0, Math.min(28, Math.floor((360 - (+secs || 0)) / 8))) * 10 + Math.max(0, Math.min(9, Math.floor((+hp || 0) / 10)));
  return (8 - place) * 1000 + Math.min(6, 9 - place, kills) * 100 + 10;
}
// 받을 수 있는 값인지: 순위 1~8 정수, 처치 0~7 정수, 시간 0~1200초(밀물이 다 차는 데 527초), 체력 0~100, 1위는 ISLE_MIN_WIN 초 이상 + 체력 1 이상, 탈락은 체력 0
export function isleOk(b) {
  const { place, kills, secs, hp } = b || {};
  if (![place, kills, secs, hp].every((v) => typeof v === "number" && isFinite(v))) return false;
  if (!Number.isInteger(place) || place < 1 || place > 8 || !Number.isInteger(kills) || kills < 0 || kills > 7) return false;
  if (secs < 0 || secs > 1200 || hp < 0 || hp > 100) return false;
  if (place === 1) return secs >= ISLE_MIN_WIN && hp >= 1;
  return kills <= 6 && hp === 0;
}
let triesReady = false;
export async function ensureTries(db) {   // isle 요청 때만 만든다(다른 게임 요청은 이 표를 모름). schema.sql 에도 같은 줄
  if (triesReady) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS stries (day TEXT NOT NULL, game TEXT NOT NULL, h TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, game, h)) WITHOUT ROWID").run();
  try { await db.prepare("ALTER TABLE stries ADD COLUMN r TEXT").run(); } catch { /* 이미 있음 */ }   // 센 판의 번호들(12/29): 같은 판을 다시 보내도 한 번만 셈
  triesReady = true;
}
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
export async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export function nickOk(n) {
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
    try { r = await env.DB.prepare("SELECT COALESCE(p.nick, s.nick) AS nick, MAX(s.score) AS score, CASE WHEN t.h IS NULL THEN 0 ELSE 1 END AS t, json_extract(p.data, '$.title') AS ti, json_extract(p.data, '$.nc') AS nc, json_array_length(p.data, '$.wk.f') AS wf, json_extract(p.data, '$.fr') AS fr FROM pscores s LEFT JOIN profiles p ON p.h = s.h LEFT JOIN testers t ON t.h = s.h WHERE s.game = ? AND s.day >= ? AND COALESCE(t.hide, 0) = 0 GROUP BY s.h ORDER BY score DESC, COALESCE(s.at, 0) LIMIT 10").bind(game, from).all(); }
    catch {
      // testers 표가 아직 없으면(관리자 페이지를 안 열었으면) 테스터 표시 없이. 칭호(ti)는 프로필 data 에서
      try { r = await env.DB.prepare("SELECT COALESCE(p.nick, s.nick) AS nick, MAX(s.score) AS score, json_extract(p.data, '$.title') AS ti, json_extract(p.data, '$.nc') AS nc, json_array_length(p.data, '$.wk.f') AS wf, json_extract(p.data, '$.fr') AS fr FROM pscores s LEFT JOIN profiles p ON p.h = s.h WHERE s.game = ? AND s.day >= ? GROUP BY s.h ORDER BY score DESC, COALESCE(s.at, 0) LIMIT 10").bind(game, from).all(); }
      catch { r = await env.DB.prepare("SELECT COALESCE(p.nick, s.nick) AS nick, MAX(s.score) AS score FROM pscores s LEFT JOIN profiles p ON p.h = s.h WHERE s.game = ? AND s.day >= ? GROUP BY s.h ORDER BY score DESC, COALESCE(s.at, 0) LIMIT 10").bind(game, from).all(); }
    }
    return json(r.results || []);
  }
  await ensure(env.DB);
  // 관리자가 지정한 테스터는 순위에 "테스터" 표시(t=1). '순위 제외'를 켠 테스터만 빠진다(BK 2026-11-13)
  let results;
  try { ({ results } = await env.DB.prepare("SELECT s.nick, s.score, CASE WHEN t.h IS NULL THEN 0 ELSE 1 END AS t FROM scores s LEFT JOIN testers t ON s.h = 'p' || substr(t.h, 1, 31) WHERE s.day = ? AND s.game = ? AND COALESCE(t.hide, 0) = 0 ORDER BY s.score DESC, COALESCE(s.at, 0) LIMIT 10").bind(day, game).all()); }
  catch { ({ results } = await env.DB.prepare("SELECT nick, score FROM scores WHERE day = ? AND game = ? ORDER BY score DESC, COALESCE(at, 0) LIMIT 10").bind(day, game).all()); }
  return json(results);
}

export async function onRequestPost({ request, env, verified }) {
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
  let score = Math.floor(Number(b?.score));
  // verified 로 부른 우리 서버 함수(bgrun.js)는 막 끝난 어제 판도 넣을 수 있다(자정을 넘겨 끝낸 판이 어제 순위에 들어가게). 받아 주는 때는 부르는 쪽이 정한다
  const dayOk = day === kst() || (verified !== undefined && /^\d{4}-\d\d-\d\d$/.test(day) && day === ago(kst(), 1));
  if (!(game in MAX) || !dayOk || !nickOk(nick) || !(score > 0 && score <= MAX[game])) return json({ error: "bad" }, 400);
  if (VERIFIED.has(game) && verified !== score) return json({ error: "verify" }, 400);
  const isle = game === "isle";
  if (isle) {   // 오늘의 섬: 보낸 점수는 믿지 않고 순위·처치·시간·체력으로 다시 계산한 값만 저장
    if (!isleOk(b)) return json({ error: "bad" }, 400);
    score = isleScore(b.place, b.kills, b.secs, b.hp);
  }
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
  let left = 0, again = false, rid = "";
  if (isle) {   // 하루 ISLE_TRIES 번까지: 한 줄(사람) = 순위 줄과 같은 열쇠(프로필이면 프로필, 아니면 IP+별명). 넘으면 저장하지 않음
    await ensureTries(env.DB);
    // 먼저 읽고 나서 올림: D1 이 알려 주는 '바뀐 줄 수'에 기대지 않음(같은 순간 두 번 보내면 한 번 더 받을 수 있지만 순위에는 최고 점수만 남음)
    const t = await env.DB.prepare("SELECT n, r FROM stries WHERE day = ? AND game = ? AND h = ?").bind(day, game, h).first();
    const used = (t && t.n) || 0; rid = /^[a-z0-9]{8,16}$/.test(b.rid || "") ? `${b.rid}:${score}` : ""; const rs = ((t && t.r) || "").split(" ");
    again = !!rid && rs.includes(rid);   // 답을 못 받고 다시 보낸 판: 도전 수는 그대로, 아래 점수 저장은 다시(처음에 점수 저장만 실패했을 수도 있음)
    if (!again && used >= ISLE_TRIES) return json({ error: "limit", left: 0 }, 429);
    left = Math.max(0, ISLE_TRIES - used - (again ? 0 : 1));
    if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM stries WHERE day < ?").bind(day).run();
  }
  const have = await env.DB.prepare("SELECT 1 AS x FROM scores WHERE day = ? AND game = ? AND h = ?").bind(day, game, h).first();
  if (!have) {
    // 바뀌기 전에 같은 IP 줄로 오늘 올린 내 기록(같은 별명)이 있으면 새 열쇠로 옮긴다(배포한 날 같은 사람이 두 줄로 보이지 않게)
    const r0 = await env.DB.prepare("UPDATE OR IGNORE scores SET h = ?, ih = ? WHERE day = ? AND game = ? AND h = ? AND nick = ?").bind(h, ih, day, game, ih, nick).run();
    // 프로필을 이은 날(2026-12-25): 같은 IP·같은 별명으로 프로필 없이 올린 오늘 줄이 있으면 프로필 줄로 옮긴다(오늘 순위에 같은 사람이 두 줄로 안 보이게. IP 가 바뀌었으면 못 옮김)
    if (!(r0.meta && r0.meta.changes) && mine) {
      const ah = (await sha(`${ip}|${game}|${day}|${nick}|${env.VOTE_SALT || ""}`)).slice(0, 32);
      await env.DB.prepare("UPDATE OR IGNORE scores SET h = ?, ih = ? WHERE day = ? AND game = ? AND h = ? AND nick = ?").bind(h, ih, day, game, ah, nick).run();
    }
    if (!(r0.meta && r0.meta.changes) && !mine) {
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM scores WHERE day = ? AND game = ? AND ih = ? AND h NOT LIKE 'p%'").bind(day, game, ih).first();
      if (n && n.n >= IPCAP) return json(isle ? { ok: true, score, left: left + (again ? 0 : 1) } : { ok: true });
    }
  }
  await env.DB.prepare("INSERT INTO scores (day, game, h, nick, score, at, ih) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(day, game, h) DO UPDATE SET at = CASE WHEN excluded.score > score THEN excluded.at ELSE at END, score = MAX(score, excluded.score), nick = excluded.nick, ih = excluded.ih").bind(day, game, h, nick, score, Date.now(), ih).run();
  if (isle && !again) await env.DB.prepare("INSERT INTO stries (day, game, h, n, r) VALUES (?, ?, ?, 1, ?) ON CONFLICT(day, game, h) DO UPDATE SET n = n + 1, r = trim(COALESCE(r, '') || ' ' || excluded.r) WHERE n < ?").bind(day, game, h, rid, ISLE_TRIES).run();   // 기록이 저장된 뒤에 횟수를 센다
  // 오래된 기록 삭제는 매번 대신 가끔만(기록 50번에 한 번쯤)
  if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM scores WHERE day < date(?, '-7 day')").bind(day).run();
  // 프로필 기록(7일 보관): 복구 코드가 맞고 별명이 그 프로필 별명일 때만
  {
    if (mine) {
      await env.DB.prepare("INSERT INTO pscores (h, game, day, nick, score, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(h, game, day) DO UPDATE SET at = CASE WHEN excluded.score > score THEN excluded.at ELSE at END, score = MAX(score, excluded.score), nick = excluded.nick").bind(ph, game, day, nick, score, Date.now()).run();
      if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM pscores WHERE game = ? AND day < ?").bind(game, ago(day, 6)).run();
    }
  }
  if (isle) {   // 내 오늘 최고 점수와 순위(같은 점수는 먼저 낸 사람이 위) — 화면이 10위 밖이어도 내 순위를 보여 주게
    const me = await env.DB.prepare("SELECT score, COALESCE(at, 0) AS at FROM scores WHERE day = ? AND game = ? AND h = ?").bind(day, game, h).first();
    const best = me ? me.score : score;
    const up = await env.DB.prepare("SELECT COUNT(*) AS n FROM scores WHERE day = ? AND game = ? AND (score > ? OR (score = ? AND COALESCE(at, 0) < ?))").bind(day, game, best, best, me ? me.at : 0).first();
    return json({ ok: true, score, best, rank: ((up && up.n) || 0) + 1, left });
  }
  return json({ ok: true });
}
