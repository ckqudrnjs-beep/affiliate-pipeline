// 네온 듀얼 공개방 목록 (2026-12-05 BK '공개방을 열면 다른 사람도 들어갈 수 있게', '방 목록이 있으면 좋겠어').
// 게임 연결은 그대로 기기끼리(PeerJS). 여기는 "지금 열린 공개방" 이름표만 잠깐 보관한다.
// GET  /api/duelrooms                → {rooms:[{c,n,m,map,p}]}  최근 25초 안에 살아 있다고 알린 방만, 최대 20개
// POST /api/duelrooms?k=open  {c,n,m,map,p} → 방장이 15초마다 보냄(없으면 25초 뒤 목록에서 빠짐)
// POST /api/duelrooms?k=close {c}           → 방장이 경기 시작·나가기 때 보냄
// - IP 원본은 저장하지 않는다. (IP+비밀값) 해시 앞 16자리로 "같은 방장"인지만 확인(남의 방을 지우거나 덮지 못하게), 한 사람 공개방 2개까지.
// - 1분 지난 줄은 지운다(기록으로 남기지 않음).
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const CODE = /^ND[0-9]{6}$/;
const MODES = new Set(["1v1", "2v2"]);
const MAPS = /^[a-z0-9_]{1,16}$/;
const LIVE_MS = 25e3;
export const cleanName = (s) => String(s || "").replace(/[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ _\-]/g, "").trim().slice(0, 12) || "PLAYER";
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
}
let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS duel_rooms (c TEXT PRIMARY KEY, n TEXT NOT NULL, m TEXT NOT NULL, map TEXT NOT NULL, p INTEGER NOT NULL, h TEXT NOT NULL, t INTEGER NOT NULL) WITHOUT ROWID").run();
  ready = true;
}
const sameSite = (o) => !o || /^https:\/\/([a-z0-9-]+\.)?(5raksil\.com|5raksil\.pages\.dev)$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ rooms: [] });
  await ensure(env.DB);
  const { results } = await env.DB.prepare("SELECT c, n, m, map, p FROM duel_rooms WHERE t > ? AND p < 4 ORDER BY t DESC LIMIT 20").bind(Date.now() - LIVE_MS).all();
  return json({ rooms: results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "off" }, 503);
  if (!sameSite(request.headers.get("origin") || "")) return json({ ok: false, error: "origin" }, 403);
  const ip = request.headers.get("cf-connecting-ip") || "local";
  const k = new URL(request.url).searchParams.get("k");
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "body" }, 400); }
  const c = String(b && b.c || "");
  if (!CODE.test(c)) return json({ ok: false, error: "code" }, 400);
  const h = await sha(`${ip}|duelroom|${env.VOTE_SALT || ""}`);
  await ensure(env.DB);
  const now = Date.now();
  if (k === "close") {
    await env.DB.prepare("DELETE FROM duel_rooms WHERE c = ? AND h = ?").bind(c, h).run();
    return json({ ok: true });
  }
  if (k !== "open") return json({ ok: false, error: "k" }, 400);
  const m = MODES.has(b.m) ? b.m : "1v1";
  const map = MAPS.test(String(b.map || "")) ? b.map : "dock";
  const p = Math.max(1, Math.min(4, Math.floor(Number(b.p) || 1)));
  const own = await env.DB.prepare("SELECT c, h, t FROM duel_rooms WHERE (h = ? AND t > ?) OR c = ?").bind(h, now - LIVE_MS, c).all();
  const rows = own.results || [];
  const taken = rows.find((r) => r.c === c && r.h !== h);
  if (taken && taken.t > now - LIVE_MS) return json({ ok: false, error: "taken" }, 409);
  if (taken) await env.DB.prepare("DELETE FROM duel_rooms WHERE c = ?").bind(c).run();   // 버려진 옛 방 코드
  if (rows.filter((r) => r.h === h && r.c !== c).length >= 2) return json({ ok: false, error: "limit" }, 429);
  await env.DB.prepare("INSERT INTO duel_rooms (c, n, m, map, p, h, t) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(c) DO UPDATE SET n = excluded.n, m = excluded.m, map = excluded.map, p = excluded.p, t = excluded.t WHERE duel_rooms.h = excluded.h")
    .bind(c, cleanName(b.n), m, map, p, h, now).run();
  if (Math.random() < 0.1) { try { await env.DB.prepare("DELETE FROM duel_rooms WHERE t < ?").bind(now - 60e3).run(); } catch { /* 다음에 */ } }
  return json({ ok: true });
}
