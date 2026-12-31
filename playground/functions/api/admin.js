// 관리자 전용 (2026-11-13 BK: 아들 테스터 프로필에 코인·스킨·테스터 지정)
// 모든 요청 헤더 x-admin-key = Cloudflare Pages 비밀 변수 ADMIN_KEY. 없으면 기능 꺼짐.
// POST /api/admin {a:"find", q}                      → 별명 일부 또는 복구 코드로 프로필 찾기
// POST /api/admin {a:"set", h, coins?, own?, unown?, des?, th?, gi?, skin?, trail?, snd?, nc?, title?} → 코인·아이템 지급/회수·장착 (rev+1 → 그 기기가 다음 접속 때 받아 감)
//   own/unown 은 한 번에 500개까지(2026-11-14: 예전 40개 제한 때문에 '전부 체크'가 다 안 들어가던 문제 수정). 장착 값 ""/"base" = 기본으로
// POST /api/admin {a:"testers"}                     → 테스터 프로필 모두(카드로 바로 관리)
// POST /api/admin {a:"stats"}                       → 첫 화면 요약(프로필 수·오늘 활동·테스터·처리할 글/제안)
// POST /api/admin {a:"tester", h, on}               → 테스터 지정/해제(순위에 "테스터" 표시)
// POST /api/admin {a:"hide", h, on}                 → 순위 제외 켜기/끄기(BK 요청 때만. 켜면 테스터로도 지정)
// POST /api/admin {a:"list", page}                 → 별명 목록(최근 사용 순, 50개씩)
// POST /api/admin {a:"reissue", h}                  → 새 복구 코드 발급(옛 코드 즉시 무효, 새 코드는 응답에 한 번만. 원본은 저장 안 함)
// 게시판: {a:"posts", page} 전체 글(숨김·비밀 포함) / {a:"phide", id, on} / {a:"pdel", id} / {a:"reply", id, text} / {a:"ban", id, days(0=해제, 7, 9999=영구)}
// 질문 제안: {a:"qprops"} 대기 목록 / {a:"qadopt", id} 채택(칭호 「출제자」 + 🪙10 돌려줌, rev+1) / {a:"qreject", id} 반려
// POST /api/admin {a:"devtoken"}                   → {t} 개발자 토큰(이 기기에서 테스터 전용 체험판을 열 수 있게)
// POST /api/admin {a:"visits"}                    → 5락실 순 방문자 수(오늘·어제·7일·30일 + 날짜별, visit.js 2026-11-15). 돈삼촌 통계는 /api/vstats(돈삼촌 관리자)에서만
// POST /api/admin {a:"games"}                     → 게임별 이용자·플레이한 사람·판 수(오늘 실시간 + 날짜별 누적 전부, play.js 2026-12-05)
// POST /api/admin {a:"pgames", game?, days?, ph?}   → 아이디(프로필 별명)별 판 수·최고 점수·처음/마지막 날, ph 를 주면 그 사람 날짜별(play.js pgame)
// 끊어진 하늘 베타 의견: {a:"skyfb", page, ch?, tag?} 목록 + 장별 요약 / {a:"fbhide", id, on} / {a:"fbban", id, days(0=해제, 7, 9999=영구)} (게시판과 같은 bans 표)
// 문의·복구(2026-12-15): {a:"help", page} 문의·복구 칸 글(답변 안 한 것 먼저) + 주장한 별명과 같은 이름의 프로필 요약(본인 확인용)
//   {a:"helpissue", id, h} 그 프로필에 새 복구 코드 발급(reissue 와 같음) → 새 코드를 그 글의 비밀 답변에만 넣는다(admin_log 엔 코드 없음)
// 에잇섬 게시판·유저(2026-12-24): {a:"posts", grp:"isle"} 에잇섬 네 칸만(댓글·기기 정보 포함) / {a:"notice", title, body, pin} 공지 쓰기 / {a:"pin", id, on} / {a:"pdone", id, on}
//   {a:"chide", id, on} 댓글 숨김 / {a:"cdel", id} / {a:"cban", id, days} 댓글 쓴 사람 글쓰기 제한
//   {a:"isle", page} 에잇섬 유저 현황(레벨 있는 프로필: 레벨 분포·오늘/7일·목록)
// 기록 되돌리기(2026-12-24): {a:"phist", h} 날짜별 사본 / {a:"prestore", h, day, why} 그 사본으로(지금 것은 먼저 사본으로 남김)
//   {a:"trash"} 지운 프로필(30일 안) / {a:"untrash", h} 되살리기
// POST /api/admin {a:"log"}                          → 최근 관리자 작업 30개
// 틀린 키는 IP당 하루 5번까지만. 모든 변경은 admin_log 에 남긴다.
// Pages 변수 ACCESS_TEAM·ACCESS_AUD 가 있으면 Cloudflare Access 로그인 증표도 확인(lib/access.js, 2026-11-15)
import { clean, normCode, devToken, nameKey, ensureKeep, snapStmt } from "./profile.js";
import { ensureBoard, isReq, ISLE, setReply, dropPost, recount } from "./board.js";
import { ensureQ } from "./qprop.js";
import { visitStats } from "./visit.js";
import { srcStats } from "./src.js";
import { gameStats, profileGames, ensurePlays } from "./play.js";
import { ensureFb } from "./skyfb.js";
import { ensureFunnel } from "./skyfunnel.js";
import { accessOn, accessOk } from "../../lib/access.js";

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const now = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace("T", " ");
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function same(a, b) { // 길이·내용 비교 시간 차이 줄이기
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS profiles (h TEXT PRIMARY KEY, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated TEXT NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS ptries (h TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS testers (h TEXT PRIMARY KEY, nick TEXT NOT NULL, t TEXT NOT NULL, hide INTEGER NOT NULL DEFAULT 0)"),
    db.prepare("CREATE TABLE IF NOT EXISTS admin_log (id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT NOT NULL, act TEXT NOT NULL, nick TEXT, detail TEXT)"),
  ]);
  await ensureKeep(db);
  ready = true;
}
// 새 복구 코드 발급: 옛 코드 즉시 무효, 프로필·테스터·글·제한·순위·게임 기록의 h 를 옮긴다. 새 코드(XXXX-XXXX-XXXX)를 돌려줄 뿐 어디에도 저장하지 않는다.
async function reissueCode(env, h) {
  await ensureBoard(env.DB);
  const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", day = kst();
  for (let i = 0; i < 3; i++) {
    const r = crypto.getRandomValues(new Uint8Array(12)), code = [...r].map((x) => ABC[x & 31]).join(""), nh = await sha(`${code}|${env.VOTE_SALT || ""}`);
    if (await env.DB.prepare("SELECT 1 FROM profiles WHERE h = ?").bind(nh).first()) continue;
    const mv = await env.DB.batch([
      snapStmt(env.DB, h, day),
      env.DB.prepare("UPDATE profiles SET h = ?, rev = rev + 1, updated = ? WHERE h = ?").bind(nh, day, h),
      env.DB.prepare("UPDATE testers SET h = ? WHERE h = ?").bind(nh, h),
      env.DB.prepare("UPDATE posts SET h = ? WHERE h = ?").bind(nh, h),
      env.DB.prepare("UPDATE bans SET h = ? WHERE h = ?").bind(nh, h),
      env.DB.prepare("UPDATE comments SET h = ? WHERE h = ?").bind(nh, h),
      env.DB.prepare("UPDATE phist SET h = ? WHERE h = ?").bind(nh, h),
      // 옛 코드 자리 표시(내용 없음, rev -1, nick = 새 해시 앞 16자): 옛 코드가 남은 기기가 heal 로 복제본을 만들지 않게
      env.DB.prepare("UPDATE ptrash SET nick = ? WHERE rev = -1 AND nick = ?").bind(nh.slice(0, 16), h.slice(0, 16)),
      env.DB.prepare("INSERT INTO ptrash (h, day, nick, data, rev) SELECT ?, ?, ?, '', -1 WHERE EXISTS (SELECT 1 FROM profiles WHERE h = ?) ON CONFLICT(h) DO UPDATE SET day = excluded.day, nick = excluded.nick, data = '', rev = -1").bind(h, day, nh.slice(0, 16), nh),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS pscores (h TEXT NOT NULL, game TEXT NOT NULL, day TEXT NOT NULL, nick TEXT NOT NULL, score INTEGER NOT NULL, PRIMARY KEY (h, game, day))"),
      env.DB.prepare("UPDATE pscores SET h = ? WHERE h = ?").bind(nh, h),
    ]);
    if (mv[1] && mv[1].meta && mv[1].meta.changes === 0) return null;   // 그사이 다른 발급이 먼저 옮김: 없는 코드를 돌려주지 않는다
    try { await env.DB.prepare("UPDATE OR IGNORE scores SET h = ? WHERE h = ?").bind("p" + nh.slice(0, 31), "p" + h.slice(0, 31)).run(); } catch { /* 표 없음 */ }   // 오늘 순위 줄도 새 코드로(같은 별명 두 줄 안 뜨게)
    try { await env.DB.prepare("UPDATE OR IGNORE bgruns SET h = ? WHERE h = ?").bind(nh, h).run(); } catch { /* 표 없음 */ }
    try { await env.DB.prepare("UPDATE OR IGNORE dsruns SET h = ? WHERE h = ?").bind(nh, h).run(); } catch { /* 표 없음 */ }
    for (const t of ["sky_saves", "sky_rank"]) { try { await env.DB.prepare(`UPDATE ${t} SET h = ? WHERE h = ?`).bind(nh, h).run(); } catch { /* 표 없음 */ } }   // 12/24: 하늘 저장이 옛 코드에 남아 사라져 보이던 것
    try { await ensurePlays(env.DB); await env.DB.prepare("UPDATE pgame SET h = ? WHERE h = ?").bind(nh, h).run(); } catch { /* 게임 기록 표 문제는 재발급을 막지 않음 */ }
    return { code: code.slice(0, 4) + "-" + code.slice(4, 8) + "-" + code.slice(8), h: nh };
  }
  return null;
}
// 본인 확인용 프로필 요약(코드·해시 원문 대신 필요한 숫자만). 에잇섬 경험치는 프로필에 isle.xp 가 생기면 같이 보여 준다(없으면 null)
// 관리자가 고치는 순간 유저 저장이 겹치면 그 저장을 덮지 않는다: 읽은 rev 그대로일 때만 쓴다(12/25)
async function putRev(env, d, day, row) {
  const { meta } = await env.DB.prepare("UPDATE profiles SET data = ?, rev = ?, updated = ? WHERE h = ? AND rev = ?").bind(JSON.stringify(d), row.rev + 1, day, row.h, row.rev).run();
  return !meta || meta.changes !== 0;
}
const BUSY = () => json({ error: "busy", msg: "그 사람이 방금 저장해서 겹쳤어요. 한 번 더 눌러 주세요." }, 409);
async function brief(env, r) {
  let d = {}; try { d = JSON.parse(r.data); } catch {}
  let games = [];
  try { games = (await env.DB.prepare("SELECT game, SUM(n) AS n, MIN(day) AS first, MAX(day) AS last FROM pgame WHERE h = ? GROUP BY game ORDER BY n DESC LIMIT 8").bind(r.h).all()).results || []; } catch { /* 표 없음 */ }
  const own = Object.keys(d.own || {});
  return { h: r.h, nick: r.nick, updated: r.updated, last: d.last || null, days: d.days || 0, streak: d.streak || 0, coins: d.coins || 0, skins: own.filter((k) => k.startsWith("d:")).length, items: own.length,
    isle: d.isle && typeof d.isle === "object" && d.isle.xp != null ? { xp: +d.isle.xp || 0, lv: +d.isle.lv || null } : null, games };
}
const log = (env, act, nick, detail) => env.DB.prepare("INSERT INTO admin_log (t, act, nick, detail) VALUES (?, ?, ?, ?)").bind(now(), act, nick || "", JSON.stringify(detail || {}).slice(0, 500)).run();

// 비밀번호 확인 + 틀린 횟수 제한(IP당 하루 5번). 통과하면 null, 아니면 돌려줄 응답. vstats.js(돈삼촌 관리자)도 같이 쓴다.
export async function gate(request, env, hdr = {}) {
  const j = (o, st) => { const r = json(o, st); for (const k in hdr) r.headers.set(k, hdr[k]); return r; };
  if (!env.ADMIN_KEY || String(env.ADMIN_KEY).length < 10) return j({ error: "off", msg: "관리자 비밀번호(ADMIN_KEY)가 아직 설정되지 않았어요." }, 503);
  if (!env.DB) return j({ error: "nodb" }, 500);
  await ensure(env.DB);
  const ip = request.headers.get("cf-connecting-ip") || "0", day = kst();
  const th = (await sha(`${ip}|adm|${day}|${env.VOTE_SALT || ""}`)).slice(0, 32);
  const tr = await env.DB.prepare("SELECT n FROM ptries WHERE h = ?").bind(th).first();
  if (tr && tr.n >= 5) return j({ error: "limit", msg: "비밀번호를 너무 많이 틀렸어요. 내일 다시 해 주세요." }, 429);
  if (!same(request.headers.get("x-admin-key") || "", String(env.ADMIN_KEY))) {
    await env.DB.prepare("INSERT INTO ptries (h, day, n) VALUES (?, ?, 1) ON CONFLICT(h) DO UPDATE SET n = n + 1").bind(th, day).run();
    return j({ error: "key", msg: "관리자 비밀번호가 틀렸어요." }, 401);
  }
  return null;
}

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_KEY || String(env.ADMIN_KEY).length < 10) return json({ error: "off", msg: "관리자 비밀번호(ADMIN_KEY)가 아직 설정되지 않았어요." }, 503);
  if (!env.DB) return json({ error: "nodb" }, 500);
  // Cloudflare Access 를 켰으면(ACCESS_TEAM·ACCESS_AUD) BK 메일 인증 없이는 비밀번호 확인까지 가지도 않는다
  if (accessOn(env) && !(await accessOk(request, env))) return json({ error: "access", msg: "관리자 로그인(Cloudflare Access)이 필요해요. 페이지를 새로 고쳐 메일 인증을 해 주세요." }, 403);
  const g = await gate(request, env);
  if (g) return g;
  const day = kst();
  let b;
  try { b = await request.json(); } catch { return json({ error: "bad" }, 400); }
  const a = b && b.a;
  const view = async (r) => { const t = await env.DB.prepare("SELECT hide FROM testers WHERE h = ?").bind(r.h).first(); return { h: r.h, nick: r.nick, data: JSON.parse(r.data), rev: r.rev, updated: r.updated, tester: !!t, hide: !!(t && t.hide) }; };

  if (["qprops", "qadopt", "qreject"].includes(a)) {
    await ensureQ(env.DB);
    if (a === "qprops") {
      const { results } = await env.DB.prepare("SELECT id, nick, a, b, created, st FROM qprops ORDER BY st ASC, id DESC LIMIT 60").all();
      return json({ list: results || [] });
    }
    const q = await env.DB.prepare("SELECT * FROM qprops WHERE id = ?").bind(Math.floor(+b.id || 0)).first();
    if (!q || q.st) return json({ error: "none", msg: "이미 처리했거나 없는 제안이에요." }, 404);
    if (a === "qreject") { await env.DB.prepare("UPDATE qprops SET st = 2 WHERE id = ?").bind(q.id).run(); await log(env, "qreject", q.nick, { a: q.a, b: q.b }); return json({ ok: true }); }
    // 먼저 '처리 중'으로 잡는다: 두 번 눌러도 보상은 한 번만
    const cl = await env.DB.prepare("UPDATE qprops SET st = 1 WHERE id = ? AND st = 0").bind(q.id).run();
    if (!(cl.meta && cl.meta.changes)) return json({ error: "none", msg: "이미 처리했거나 없는 제안이에요." }, 404);
    const undo = () => env.DB.prepare("UPDATE qprops SET st = 0 WHERE id = ?").bind(q.id).run();
    let p = null, got = 10; const day = kst();
    try { await snapStmt(env.DB, q.h, day, "adm").run(); } catch { /* 사본 실패가 지급을 막지 않음 */ }
    for (let i = 0; i < 4; i++) {
      p = await env.DB.prepare("SELECT * FROM profiles WHERE h = ?").bind(q.h).first();
      if (!p) break;
      let d = {}; try { d = JSON.parse(p.data); } catch {}
      d.own = Object.assign({}, d.own, { "t:author": 1 }); const was = +d.coins || 0; d.coins = was + 10;
      const c = clean(d); if (c) got = Math.max(0, (+c.coins || 0) - was);
      if (!c) { await undo(); return json({ error: "too_big", msg: "그 사람 기록이 너무 커서 보상을 넣지 못했어요. 채택은 하지 않았어요." }, 400); }
      if (await putRev(env, c, day, p)) break;
      if (i === 3) { await undo(); return BUSY(); }
    }
    await log(env, "qadopt", q.nick, { a: q.a, b: q.b });
    return json({ ok: true, msg: p ? "채택했어요. 그 사람에게 칭호 「출제자」와 🪙" + got + " 을 줬어요" + (got < 10 ? "(코인이 가득 차서 여기까지)" : "") + ". 질문은 사이트 질문 목록에 따로 넣어 주세요." : "채택했어요(프로필이 지워져서 보상은 못 줬어요)." });
  }
  if (["posts", "phide", "pdel", "reply", "ban", "pin", "pdone", "notice", "chide", "cdel", "cban"].includes(a)) {
    await ensureBoard(env.DB);
    const id = Math.floor(+b.id || 0);
    if (a === "posts") {
      const pg = Math.max(0, Math.min(500, Math.floor(+b.page || 0)));
      const w = b.grp === "isle" ? "WHERE p.cat IN ('" + ISLE.join("','") + "')" + (b.open ? " AND p.reply IS NULL AND p.done = 0 AND p.cat != 'islenote'" : "") : "";
      const { results } = await env.DB.prepare(`SELECT p.*, x.until FROM posts p LEFT JOIN bans x ON x.h = p.h ${w} ORDER BY (p.hidden = 2) DESC, p.id DESC LIMIT 31 OFFSET ?`).bind(pg * 30).all();
      const ids = (results || []).slice(0, 30).filter((r) => r.cat && r.cat.startsWith("isle")).map((r) => +r.id), cms = ids.length ? (await env.DB.prepare(`SELECT c.*, x.until FROM comments c LEFT JOIN bans x ON x.h = c.h WHERE c.pid IN (${ids.join(",")}) ORDER BY c.id LIMIT 500`).all()).results || [] : [];
      return json({ list: (results || []).slice(0, 30).map((r) => ({ cat: r.cat, pin: r.pin, done: r.done, up: r.up, info: r.info, cms: cms.filter((c) => c.pid === r.id).map((c) => ({ id: c.id, nick: c.nick, body: c.body, created: c.created, hidden: c.hidden, reports: c.reports, ban: c.until && c.until >= kst() ? c.until : null })), id: r.id, nick: r.nick, title: r.title, body: r.body, secret: !!r.secret, created: r.created, hidden: r.hidden, reports: r.reports, reply: r.reply, ban: r.until && r.until >= kst() ? r.until : null })), more: (results || []).length > 30 });
    }
    if (a === "notice") {
      const t = String(b.title || "").trim().slice(0, 40), x = String(b.body || "").trim().slice(0, 2000);
      if (t.length < 2 || x.length < 2) return json({ error: "short", msg: "제목과 내용을 2자 이상 써 주세요." }, 400);
      const r = await env.DB.prepare("INSERT INTO posts (h, nick, title, body, secret, created, cat, pin, told) VALUES ('adm', '🔧 운영자', ?, ?, 0, ?, 'islenote', ?, 1) RETURNING id").bind(t, x, now().slice(0, 16), b.pin ? 1 : 0).first();
      await log(env, "notice", "", { id: r && r.id, title: t });
      return json({ ok: true, id: r && r.id });
    }
    if (a === "chide" || a === "cdel" || a === "cban") {
      const c = await env.DB.prepare("SELECT * FROM comments WHERE id = ?").bind(id).first();
      if (!c) return json({ error: "none", msg: "댓글이 없어요." }, 404);
      if (a === "chide") await env.DB.prepare(b.on ? "UPDATE comments SET hidden = 1 WHERE id = ?" : "UPDATE comments SET hidden = 0, reports = 0 WHERE id = ?").bind(id).run();   // 다시 보이게 하면 신고 수도 처음부터
      if (a === "cdel") await env.DB.prepare("DELETE FROM comments WHERE id = ?").bind(id).run();
      if (a === "cban") {
        const d = Math.floor(+b.days || 0);
        if (d <= 0) await env.DB.prepare("DELETE FROM bans WHERE h = ?").bind(c.h).run();
        else await env.DB.prepare("INSERT INTO bans (h, nick, until, reason) VALUES (?, ?, ?, ?) ON CONFLICT(h) DO UPDATE SET until = excluded.until, reason = excluded.reason").bind(c.h, c.nick, d >= 9999 ? "9999-12-31" : new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10), `댓글 #${id}`).run();
      } else await recount(env, c.pid);
      await log(env, a, c.nick, { id, on: b.on, days: b.days });
      return json({ ok: true });
    }
    const p = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(id).first();
    if (!p) return json({ error: "none", msg: "글이 없어요." }, 404);
    if (a === "ban" && p.h === "adm") return json({ error: "bad", msg: "운영자 글이에요." }, 400);
    if (a === "pin") await env.DB.prepare("UPDATE posts SET pin = ? WHERE id = ?").bind(b.on ? 1 : 0, id).run();
    if (a === "pdone") await env.DB.prepare("UPDATE posts SET done = ? WHERE id = ?").bind(b.on ? 1 : 0, id).run();
    if (a === "phide") await env.DB.prepare(b.on ? "UPDATE posts SET hidden = 1 WHERE id = ?" : "UPDATE posts SET hidden = 0, reports = 0 WHERE id = ?").bind(id).run();   // 다시 보이게 하면 신고 수도 처음부터
    if (a === "pdel") await dropPost(env, id);
    if (a === "reply") await setReply(env, id, b.text);
    if (a === "ban") {
      const d = Math.floor(+b.days || 0);
      if (d <= 0) await env.DB.prepare("DELETE FROM bans WHERE h = ?").bind(p.h).run();
      else { const until = d >= 9999 ? "9999-12-31" : new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
        await env.DB.prepare("INSERT INTO bans (h, nick, until, reason) VALUES (?, ?, ?, ?) ON CONFLICT(h) DO UPDATE SET until = excluded.until, reason = excluded.reason").bind(p.h, p.nick, until, `글 #${id}`).run(); }
    }
    await log(env, a, p.nick, { id, on: b.on, days: b.days });
    return json({ ok: true });
  }
  // 끊어진 하늘 첫 길 지표: {a:"skyfunnel"} → 최근 60일 날짜·단계별 숫자
  if (a === "skyfunnel") {
    await ensureFunnel(env.DB);
    const { results } = await env.DB.prepare("SELECT day, step, n FROM sky_funnel ORDER BY day DESC LIMIT 600").all();
    const coh = (await env.DB.prepare("SELECT cohort, src, step, n FROM sky_cohort ORDER BY cohort DESC LIMIT 1500").all()).results;
    const perf = (await env.DB.prepare("SELECT day, dv, kind, b, n FROM sky_perf ORDER BY day DESC LIMIT 600").all()).results;
    return json({ rows: results || [], coh: coh || [], perf: perf || [] });
  }
  // 에잇섬 기기별 속도(2026-12-22): {a:"isleperf"} → 최근 날짜·기기·화질별 프레임 구간 숫자
  if (a === "isleperf") {
    await ensureFunnel(env.DB);
    const { results } = await env.DB.prepare("SELECT day, dv, cl, gm, q, e, kind, b, n FROM isle_perf WHERE kind NOT LIKE 'kl%' AND kind NOT LIKE 'km%' ORDER BY day DESC LIMIT 3000").all();
    const kills = (await env.DB.prepare("SELECT dv, gm, q, e, substr(kind, 1, 2) AS k, substr(kind, 3) AS v, SUM(n) AS g, SUM(n * CAST(b AS INTEGER)) AS t FROM isle_perf WHERE kind LIKE 'kl%' OR kind LIKE 'km%' GROUP BY dv, gm, q, e, kind").all()).results;   // 12/29 휴대폰·컴퓨터 처치 견주기(서버에서 다 더함)
    return json({ rows: results || [], kills: kills || [] });
  }
  if (["skyfb", "fbhide", "fbban"].includes(a)) {
    await ensureFb(env.DB);
    const id = Math.floor(+b.id || 0);
    if (a === "skyfb") {
      const pg = Math.max(0, Math.min(500, Math.floor(+b.page || 0))), ch = Math.floor(+b.ch || 0), tag = /^[a-z]{2,5}$/.test(b.tag || "") ? b.tag : "";
      const { results } = await env.DB.prepare("SELECT f.*, x.until FROM sky_fb f LEFT JOIN bans x ON x.h = f.h WHERE (? = 0 OR f.ch = ?) AND (? = '' OR (',' || f.tags || ',') LIKE ?) ORDER BY f.id DESC LIMIT 31 OFFSET ?").bind(ch, ch, tag, `%,${tag},%`, pg * 30).all();
      const sum = (await env.DB.prepare("SELECT ch, COUNT(*) AS n, ROUND(AVG(star), 1) AS star, SUM(CASE WHEN (',' || tags || ',') LIKE '%,bug,%' THEN 1 ELSE 0 END) AS bug, SUM(CASE WHEN (',' || tags || ',') LIKE '%,hard,%' THEN 1 ELSE 0 END) AS hard, SUM(CASE WHEN (',' || tags || ',') LIKE '%,dull,%' THEN 1 ELSE 0 END) AS dull FROM sky_fb WHERE hidden = 0 GROUP BY ch ORDER BY ch").all()).results || [];
      return json({ sum, list: (results || []).slice(0, 30).map((r) => ({ id: r.id, nick: r.nick, anon: r.h.startsWith("ip:"), star: r.star, tags: r.tags, text: r.text, ctx: JSON.parse(r.ctx || "{}"), created: r.created, hidden: r.hidden, post: r.post, ban: r.until && r.until >= kst() ? r.until : null })), more: (results || []).length > 30 });
    }
    const f = await env.DB.prepare("SELECT * FROM sky_fb WHERE id = ?").bind(id).first();
    if (!f) return json({ error: "none", msg: "의견이 없어요." }, 404);
    if (a === "fbhide") await env.DB.prepare("UPDATE sky_fb SET hidden = ? WHERE id = ?").bind(b.on ? 1 : 0, id).run();
    if (a === "fbban") {
      const d = Math.floor(+b.days || 0);
      if (d <= 0) await env.DB.prepare("DELETE FROM bans WHERE h = ?").bind(f.h).run();
      else { const until = d >= 9999 ? "9999-12-31" : new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
        await env.DB.prepare("INSERT INTO bans (h, nick, until, reason) VALUES (?, ?, ?, ?) ON CONFLICT(h) DO UPDATE SET until = excluded.until, reason = excluded.reason").bind(f.h, f.nick, until, `하늘 의견 #${id}`).run();
        if (b.hideAll) await env.DB.prepare("UPDATE sky_fb SET hidden = 1 WHERE h = ?").bind(f.h).run(); }
    }
    await log(env, a, f.nick, { id, on: b.on, days: b.days });
    return json({ ok: true });
  }
  if (a === "help" || a === "helpissue") {
    await ensureBoard(env.DB);
    if (a === "help") {
      const pg = Math.max(0, Math.min(200, Math.floor(+b.page || 0)));
      const { results } = await env.DB.prepare("SELECT * FROM posts WHERE cat = 'help' ORDER BY (reply IS NULL) DESC, id DESC LIMIT 31 OFFSET ?").bind(pg * 30).all();
      const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM posts WHERE cat = 'help' AND reply IS NULL").first();
      const list = [];
      for (const p of (results || []).slice(0, 30)) {
        const req = isReq(p), claim = req ? p.nick.replace(/^\(복구요청\)\s*/, "") : p.nick;
        // 주장한 이름(아바타 뺀 이름, 대소문자 무시)과 같은 프로필. 프로필로 쓴 글이면 쓴 사람 프로필도
        const { results: cand } = await env.DB.prepare("SELECT * FROM profiles WHERE lower(substr(nick, instr(nick, ' ') + 1)) = ? OR h = ? ORDER BY updated DESC LIMIT 5").bind(nameKey(req ? "x " + claim.trim().split(/\s+/).pop() : claim), req ? "" : p.h).all();
        list.push({ id: p.id, req, nick: p.nick, claim, title: p.title, body: p.body, created: p.created, hidden: p.hidden, reply: p.reply, replied: p.replied, cand: await Promise.all((cand || []).map((r) => brief(env, r))) });
      }
      return json({ open: open ? open.n : 0, list, more: (results || []).length > 30 });
    }
    const id = Math.floor(+b.id || 0), ph = /^[0-9a-f]{64}$/.test(b.h || "") ? b.h : null;
    const p = await env.DB.prepare("SELECT * FROM posts WHERE id = ? AND cat = 'help'").bind(id).first();
    if (!p) return json({ error: "none", msg: "문의·복구 글이 없어요." }, 404);
    const pr = ph && (await env.DB.prepare("SELECT * FROM profiles WHERE h = ?").bind(ph).first());
    if (!pr) return json({ error: "noprofile", msg: "프로필을 찾을 수 없어요." }, 404);
    const r = await reissueCode(env, ph);
    if (!r) return json({ error: "retry" }, 500);
    const note = String(b.text || "").trim().slice(0, 600);
    const reply = `${note ? note + "\n\n" : ""}확인했어요. '${pr.nick}' 프로필의 새 복구 코드예요:\n${r.code}\n\n1) /profile 의 '다른 기기 기록 불러오기'에 이 코드를 넣으세요.\n2) 코드를 종이에 적거나 사진으로 남겨 두세요. 예전 코드는 이제 쓸 수 없어요.\n3) 받아 적었으면 아래 '코드 받아 적었어요'를 눌러 이 답변에서 코드를 지워 주세요.`;
    await env.DB.prepare("UPDATE posts SET reply = ?, replied = ? WHERE id = ?").bind(reply, now(), id).run();
    await log(env, "helpissue", pr.nick, { id }); // 코드는 남기지 않는다
    return json({ ok: true, msg: `'${pr.nick}' 새 코드를 글 #${id} 비밀 답변에 넣었어요. 옛 코드는 이제 무효예요.` });
  }
  if (a === "find") {
    const q = String(b.q || "").trim().slice(0, 20);
    if (!q) return json({ error: "bad" }, 400);
    const code = normCode(q);
    let rows;
    if (code) rows = (await env.DB.prepare("SELECT * FROM profiles WHERE h = ?").bind(await sha(`${code}|${env.VOTE_SALT || ""}`)).all()).results;
    else rows = (await env.DB.prepare("SELECT * FROM profiles WHERE nick LIKE ? ESCAPE '\\' ORDER BY updated DESC LIMIT 20").bind("%" + q.replace(/[\\%_]/g, (c) => "\\" + c) + "%").all()).results;
    return json({ list: await Promise.all((rows || []).map(view)) });
  }
  if (a === "testers") { // 테스터 프로필 바로 열기(별명 검색 없이)
    const { results } = await env.DB.prepare("SELECT p.* FROM profiles p JOIN testers t ON t.h = p.h ORDER BY p.updated DESC LIMIT 20").all();
    return json({ list: await Promise.all((results || []).map(view)) });
  }
  if (a === "list") {
    const pg = Math.max(0, Math.min(1000, Math.floor(+b.page || 0)));
    const { results } = await env.DB.prepare("SELECT p.h, p.nick, p.data, p.updated, t.h AS th, t.hide FROM profiles p LEFT JOIN testers t ON t.h = p.h ORDER BY p.updated DESC, p.nick LIMIT 51 OFFSET ?").bind(pg * 50).all();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM profiles").first();
    return json({ total: n ? n.n : 0, more: (results || []).length > 50, list: (results || []).slice(0, 50).map((r) => { let d = {}; try { d = JSON.parse(r.data); } catch {} return { h: r.h, nick: r.nick, updated: r.updated, coins: d.coins || 0, days: d.days || 0, tester: !!r.th, hide: !!r.hide }; }) });
  }
  if (a === "visits") return json(await visitStats(env.DB, "raksil"));
  if (a === "games") return json(await gameStats(env.DB));
  if (a === "src") return json(await srcStats(env.DB));
  if (a === "pgames") return json(await profileGames(env.DB, { game: String(b.game || ""), days: Math.max(0, Math.min(3650, Math.floor(+b.days || 0))), h: /^[0-9a-f]{64}$/.test(String(b.ph || "")) ? String(b.ph) : "" }));
  if (a === "devtoken") return json({ t: await devToken(String(env.ADMIN_KEY)) });
  if (a === "stats") {
    await ensureBoard(env.DB); await ensureQ(env.DB);
    const one = async (sql, ...v) => { try { const r = await env.DB.prepare(sql).bind(...v).first(); return r ? r.n : 0; } catch { return 0; } };
    return json({
      profiles: await one("SELECT COUNT(*) AS n FROM profiles"), today: await one("SELECT COUNT(*) AS n FROM profiles WHERE updated = ?", day),
      testers: await one("SELECT COUNT(*) AS n FROM testers"), autohid: await one("SELECT COUNT(*) AS n FROM posts WHERE hidden = 2"),
      secret: await one("SELECT COUNT(*) AS n FROM posts WHERE secret = 1 AND reply IS NULL AND cat != 'help'"), qprops: await one("SELECT COUNT(*) AS n FROM qprops WHERE st = 0"),
      help: await one("SELECT COUNT(*) AS n FROM posts WHERE cat = 'help' AND reply IS NULL"),
      isle: await one("SELECT COUNT(*) AS n FROM posts WHERE cat IN ('isleq','islebug','isleidea') AND reply IS NULL AND done = 0 AND hidden != 1"),
      bans: await one("SELECT COUNT(*) AS n FROM bans WHERE until >= ?", day),
    });
  }
  // 에잇섬 유저 현황: 경험치가 있는 프로필만(프로필 없이 하는 사람은 '게임별 이용자' 숫자로)
  if (a === "isle") {
    const pg = Math.max(0, Math.min(1000, Math.floor(+b.page || 0))), X = "json_extract(data, '$.isle.xp')", W = `FROM profiles WHERE COALESCE(${X}, 0) > 0`, d7 = new Date(Date.now() + 9 * 3600e3 - 6 * 864e5).toISOString().slice(0, 10);
    const sum = await env.DB.prepare(`SELECT COUNT(*) AS n, SUM(updated = ?) AS today, SUM(updated >= ?) AS d7, SUM(json_extract(data, '$.isle.m')) AS m ${W}`).bind(day, d7).first();
    const lv = (await env.DB.prepare(`SELECT json_extract(data, '$.isle.lv') AS lv, COUNT(*) AS n ${W} GROUP BY 1 ORDER BY 1`).all()).results || [];
    const { results } = await env.DB.prepare(`SELECT h, nick, updated, data ${W} ORDER BY updated DESC, ${X} DESC LIMIT 51 OFFSET ?`).bind(pg * 50).all();
    const all = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM profiles) AS p, (SELECT COUNT(*) FROM ptrash WHERE data != '') AS t, (SELECT COUNT(DISTINCT h) FROM phist) AS k, (SELECT MAX(day) FROM phist) AS kd").first();
    return json({ sum, lv, keep: all, more: (results || []).length > 50, list: (results || []).slice(0, 50).map((r) => { const i = (JSON.parse(r.data) || {}).isle || {}; return { h: r.h, nick: r.nick, updated: r.updated, lv: i.lv, xp: i.xp, m: i.m, w: i.w }; }) });
  }
  if (a === "trash") {
    const { results } = await env.DB.prepare("SELECT h, day, nick, data FROM ptrash WHERE data != '' ORDER BY day DESC LIMIT 100").all();
    return json({ list: (results || []).map((r) => { let i = null; try { i = JSON.parse(r.data).isle; } catch { /* 없음 */ } return { h: r.h, day: r.day, nick: r.nick, lv: i ? i.lv : null }; }) });
  }
  if (a === "untrash") {
    const t = /^[0-9a-f]{64}$/.test(b.h || "") && (await env.DB.prepare("SELECT * FROM ptrash WHERE h = ? AND data != ''").bind(b.h).first());
    if (!t) return json({ error: "none", msg: "휴지통에 없는 프로필이에요." }, 404);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO profiles (h, nick, data, rev, updated) VALUES (?, ?, ?, ?, ?) ON CONFLICT(h) DO NOTHING").bind(t.h, t.nick, t.data, t.rev + 1, day),
      env.DB.prepare("DELETE FROM ptrash WHERE h = ?").bind(t.h),
    ]);
    await log(env, "untrash", t.nick, { day: t.day });
    return json({ ok: true, msg: `'${t.nick}' 프로필을 되살렸어요. 그 사람의 옛 복구 코드가 다시 돼요.` });
  }
  if (a === "log") {
    const { results } = await env.DB.prepare("SELECT t, act, nick, detail FROM admin_log ORDER BY id DESC LIMIT 30").all();
    return json({ list: results || [] });
  }
  const h = /^[0-9a-f]{64}$/.test(b.h || "") ? b.h : null;
  const row = h && (await env.DB.prepare("SELECT * FROM profiles WHERE h = ?").bind(h).first());
  if (!row) return json({ error: "noprofile", msg: "프로필을 찾을 수 없어요." }, 404);

  if (a === "tester") {
    if (b.on) await env.DB.prepare("INSERT INTO testers (h, nick, t) VALUES (?, ?, ?) ON CONFLICT(h) DO UPDATE SET nick = excluded.nick").bind(h, row.nick, now()).run();
    else await env.DB.prepare("DELETE FROM testers WHERE h = ?").bind(h).run();
    await log(env, b.on ? "tester_on" : "tester_off", row.nick);
    return json({ ok: true, item: await view(row) });
  }
  if (a === "hide") {
    await env.DB.prepare("INSERT INTO testers (h, nick, t, hide) VALUES (?, ?, ?, ?) ON CONFLICT(h) DO UPDATE SET nick = excluded.nick, hide = excluded.hide").bind(h, row.nick, now(), b.on ? 1 : 0).run();
    await log(env, b.on ? "rank_hide" : "rank_show", row.nick);
    return json({ ok: true, item: await view(row) });
  }
  if (a === "get") return json({ item: await view(row) });
  if (a === "phist") {
    const { results } = await env.DB.prepare("SELECT day, why, nick, data, rev FROM phist WHERE h = ? ORDER BY rev DESC LIMIT 80").bind(h).all();
    return json({ list: (results || []).map((r) => { let d = {}; try { d = JSON.parse(r.data); } catch { /* 빈 사본 */ } return { day: r.day, why: r.why, nick: r.nick, rev: r.rev, coins: d.coins || 0, days: d.days || 0, items: Object.keys(d.own || {}).length, isle: d.isle ? { lv: d.isle.lv, xp: d.isle.xp, m: d.isle.m, w: d.isle.w } : null }; }) });
  }
  if (a === "prestore") {
    const s = await env.DB.prepare("SELECT * FROM phist WHERE h = ? AND day = ? AND why = ?").bind(h, String(b.day || ""), String(b.why || "day")).first();
    const d = s && clean(JSON.parse(s.data));
    if (!d) return json({ error: "none", msg: "그 날짜의 사본이 없어요." }, 404);
    await snapStmt(env.DB, h, day, "adm" + now().slice(11)).run();   // 되돌리기 전 지금 모습도 남긴다(되돌리기를 되돌릴 수 있게)
    const rev = row.rev + 1;
    if (!(await putRev(env, d, day, row))) return BUSY();
    await log(env, "prestore", row.nick, { day: s.day, why: s.why });
    return json({ ok: true, item: await view({ ...row, data: JSON.stringify(d), rev, updated: day }) });
  }
  if (a === "reissue") {
    const r = await reissueCode(env, h);
    if (!r) return json({ error: "retry" }, 500);
    await log(env, "reissue", row.nick);
    const row2 = await env.DB.prepare("SELECT * FROM profiles WHERE h = ?").bind(r.h).first();
    return json({ ok: true, code: r.code, item: await view(row2) });
  }
  if (a === "set") {
    const d = JSON.parse(row.data), ch = {}, KEY = /^[cdathrsng]:[a-z0-9:_]{1,30}$/, ID = /^[a-z0-9]{1,12}$/;
    const keys = (v) => (Array.isArray(v) ? v.slice(0, 500).map(String).filter((k) => KEY.test(k)) : []);
    if (b.coins !== undefined) { d.coins = Math.floor(+b.coins || 0); ch.coins = b.coins; }
    if (Array.isArray(b.own)) { d.own = d.own || {}; const k = keys(b.own); for (const x of k) d.own[x] = 1; ch.own = k.length; }
    if (Array.isArray(b.unown)) { d.own = d.own || {}; const k = keys(b.unown); for (const x of k) delete d.own[x]; ch.unown = k.length; }
    // 게임별 장착: des/th = {게임: id|"base"}, gi = {"게임:종류": id|""}
    const put = (name, o, re) => { if (!o || typeof o !== "object") return; d[name] = Object.assign({}, d[name]); for (const [k, v] of Object.entries(o).slice(0, 60)) { if (!re.test(k)) continue; if (v === "" || v == null) delete d[name][k]; else if (ID.test(String(v))) d[name][k] = String(v); } ch[name] = o; };
    put("des", b.des, /^[a-z]{1,12}$/); put("th", b.th, /^[a-z]{1,12}$/); put("gi", b.gi, /^[a-z0-9]{1,12}:[a-z_]{1,6}$/);
    // 에잇섬 입는 것(12/27 BK '이전처럼 관리자에서 관리'): 바꾼 칸만 온다. t 를 지금으로 올려 그 기기의 옛 저장보다 나중 것이 되게(mergeIsle·MI·게임 merge 는 나중 것의 eq 를 씀). 기록 칸(경험치 등)은 안 건드림
    if (b.ie && typeof b.ie === "object" && Object.keys(b.ie).length) { const i = d.isle && typeof d.isle === "object" ? d.isle : { v: 1, xp: 0, lv: 1 }, eq = Object.assign({}, i.eq); for (const k of ["suit", "helmet", "gun", "tag", "nade", "char"]) if (b.ie[k] !== undefined) { if (b.ie[k] && ID.test(String(b.ie[k]))) eq[k] = String(b.ie[k]); else delete eq[k]; } d.isle = { ...i, eq, t: Math.max(Date.now(), (+i.t || 0) + 1) }; ch.ie = b.ie; }
    for (const f of ["skin", "trail", "snd", "nc", "title"]) if (b[f] !== undefined) { d[f] = b[f] && ID.test(String(b[f])) ? String(b[f]) : undefined; ch[f] = b[f]; }
    const data = clean(d); if (!data) return json({ error: "bad" }, 400);
    const rev = row.rev + 1;
    try { await snapStmt(env.DB, h, day, "adm").run(); } catch { /* 사본 실패가 지급을 막지 않음 */ }
    if (!(await putRev(env, data, day, row))) return BUSY();
    await log(env, "set", row.nick, ch);
    return json({ ok: true, item: await view({ ...row, data: JSON.stringify(data), rev, updated: day }) });
  }
  return json({ error: "bad" }, 400);
}
