// 5락실 게시판 (2026-11-14 BK). 글쓰기는 프로필(복구 코드)이 있어야 가능. 이용 지침: /board-rules
// GET  /api/board?page=0&cat=brag              → 공개 목록(숨김 제외, 비밀글은 제목 가림). cat 없으면 전체
// 칸(cat, 2026-11-29 BK '게시판 3개로 작게 시작'): free 자유·문의(예전 글 전부) · guide 공략 · brag 뽐내기 · make 게임 만들기 팁
// POST /api/board {a:"read", id, code?}         → 글 보기(비밀글은 작성자 코드 또는 관리자만)
// POST /api/board {a:"write", code, title, body, secret, cat} → 글쓰기
// POST /api/board {a:"report", id}              → 신고(같은 사람 하루 1번, 서로 다른 3명이면 자동 숨김)
// POST /api/board {a:"del", id, code}           → 내 글 삭제
// 문의·복구 칸(help, 2026-12-15 BK '복구 요청 관리할 게시판'): help 글은 늘 비밀글(쓴 사람 + 관리자만).
// POST /api/board {a:"req", nick, game, last, prog, why} → 프로필 없이 복구 요청(코드를 잃어버린 사람). IP 하루 3번.
//   → {id, phrase} 접수번호 + 확인 문구 6자(이 응답에 한 번만. 서버엔 해시만: posts.h = "req:" + sha(id|문구|salt))
// POST /api/board {a:"ticket", id, phrase}      → 내 요청 보기(관리자 답변 포함). 틀린 시도는 IP 하루 20번까지
// POST /api/board {a:"tdone", id, phrase}       → 답변 속 새 복구 코드를 지움(받아 적은 뒤)
// 에잇섬 게시판(2026-12-24 BK '에잇섬 Q&A 등 게시판 운영 철저히', 화면 /board/eightsome): 칸 islenote 공지(관리자만)·isleq 질문·islebug 버그 신고·isleidea 건의
//   GET ?cat=isle → 네 칸 모두(고정 글 먼저). 전체 목록(cat 없음)에는 안 섞는다
// POST {a:"cwrite", code, id, body} 댓글 / {a:"cdel", id: 댓글, code} / {a:"creport", id: 댓글} 3명이면 자동 숨김
// POST {a:"up", id}            → '나도 그래요'(같은 사람 한 번) / {a:"done", id, code, on} 쓴 사람이 '해결됐어요' 표시
// POST {a:"mine", code}        → 내 글 목록 + 마지막 답·댓글 시각(새 답 표시용)
//   버그 신고의 기기 정보(info)는 쓴 사람과 관리자만 본다. 새 글 알림은 lib/tgpush.js
// 자동 차단: 욕설·사칭, 링크, 전화·이메일·계좌 같은 개인정보, 도배(프로필 하루 글 5개·댓글 40개, IP 하루 글 30개·댓글 120개, 같은 글 다시 올리기). 관리자 조치는 admin.js
import { codeLike, hasCode, textBad } from "../../lib/text.js";
import { normCode } from "./profile.js";
import { pushSoon } from "../../lib/tgpush.js";

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const now = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
let ready = false;
export async function ensureBoard(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS profiles (h TEXT PRIMARY KEY, nick TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated TEXT NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS ptries (h TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, h TEXT NOT NULL, nick TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, secret INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, reply TEXT, replied TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS preports (id INTEGER NOT NULL, rh TEXT NOT NULL, PRIMARY KEY (id, rh))"),
    db.prepare("CREATE TABLE IF NOT EXISTS bans (h TEXT PRIMARY KEY, nick TEXT, until TEXT NOT NULL, reason TEXT)"),
  ]);
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, pid INTEGER NOT NULL, h TEXT NOT NULL, nick TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, told INTEGER NOT NULL DEFAULT 0)"),
    db.prepare("CREATE INDEX IF NOT EXISTS comments_pid ON comments (pid, id)"),
    db.prepare("CREATE TABLE IF NOT EXISTS pvotes (k TEXT NOT NULL, rh TEXT NOT NULL, PRIMARY KEY (k, rh)) WITHOUT ROWID"),
    db.prepare("CREATE TABLE IF NOT EXISTS bkv (k TEXT PRIMARY KEY, v INTEGER NOT NULL)"),
  ]);
  // 칸 더하기: 맨 나중 칸이 있으면 다 있는 것
  try { await db.prepare("SELECT told FROM posts LIMIT 1").first(); } catch {
    for (const c of ["cat TEXT NOT NULL DEFAULT 'free'", "pin INTEGER NOT NULL DEFAULT 0", "done INTEGER NOT NULL DEFAULT 0", "up INTEGER NOT NULL DEFAULT 0", "cn INTEGER NOT NULL DEFAULT 0", "last TEXT", "info TEXT", "told INTEGER NOT NULL DEFAULT 1"]) {
      try { await db.prepare("ALTER TABLE posts ADD COLUMN " + c).run(); } catch { /* 이미 있음 */ }
    }
  }
  ready = true;
}
export const ISLE = ["islenote", "isleq", "islebug", "isleidea"];
export const CATS = ["help", "free", "guide", "brag", "make", ...ISLE];
// 복구 요청 칸 값(화면 select 와 같음). 게임은 슬러그 모양만 검사(목록이 자주 바뀜)
export const REQ_LAST = { today: "오늘·어제", week: "이번 주", month: "이번 달", old: "한 달보다 전", idk: "잘 모르겠어요" };
export const REQ_WHY = { newdev: "기기를 바꿨어요", wiped: "기록·앱을 지웠어요", browser: "다른 브라우저·시크릿 창", nonote: "코드를 적어 두지 않았어요", etc: "기타" };
const PH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const normPhrase = (p) => { const s = String(p || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 6 && [...s].every((c) => PH.includes(c)) ? s : null; };
export const isReq = (p) => String(p && p.h || "").startsWith("req:");
const reqHash = async (env, id, phrase) => "req:" + (await sha(`${id}|${phrase}|req|${env.VOTE_SALT || ""}`));
// 답변 속 복구 코드(XXXX-XXXX-XXXX) 가리기
export const redactCode = (t) => String(t || "").replace(/[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}/g, "(받아 감 · 지움)");
const catOf = (c) => (CATS.includes(c) ? c : "free");
const CODE_MSG = "복구 코드는 적지 마세요. 남이 보면 기록을 가져갈 수 있어요. 코드를 빼고 올려 주세요.";
// 코드처럼 생긴 12자가 진짜 있는 코드면 막는다
export const profileHash = (c, env) => sha(`${c}|${env.VOTE_SALT || ""}`);
export async function realCode(env, s) {
  for (const c of codeLike(s).slice(0, 6)) if (await env.DB.prepare("SELECT 1 AS x FROM profiles WHERE h = ?").bind(await sha(`${c.w}|${env.VOTE_SALT || ""}`)).first()) return CODE_MSG;
  return null;
}
// 금지 내용 검사. 문제가 있으면 이유 문구, 없으면 null
export function badText(s) {
  const t = String(s || "");
  if (hasCode(t)) return CODE_MSG;
  if (textBad(t)) return "욕설·비하 표현은 쓸 수 없어요.";
  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|kr|co|io|me|ly|gg|xyz|link|site|shop)\b|open\.kakao|t\.me\/|오픈채팅|오픈카톡)/i.test(t)) return "링크·오픈채팅 주소는 쓸 수 없어요.";
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(t)) return "이메일 주소 같은 개인정보는 쓸 수 없어요.";
  if (/(01[016789]|0\d{1,2})[\s.-]?\d{3,4}[\s.-]?\d{4}/.test(t)) return "전화번호 같은 개인정보는 쓸 수 없어요.";
  if (/\d[\d-]{9,}\d/.test(t.replace(/\s/g, ""))) return "계좌·카드번호처럼 긴 숫자는 쓸 수 없어요.";
  if (/(.)\1{9,}/.test(t)) return "같은 글자를 너무 많이 반복했어요.";
  return null;
}
const clip = (s, n) => String(s || "").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").trim().slice(0, n);
async function hit(env, key, limit, add = true) {
  const day = kst(), h = (await sha(`${key}|${day}|${env.VOTE_SALT || ""}`)).slice(0, 32);
  const r = await env.DB.prepare("SELECT n FROM ptries WHERE h = ?").bind(h).first();
  if (r && r.n >= limit) return false;
  if (add) await env.DB.prepare("INSERT INTO ptries (h, day, n) VALUES (?, ?, 1) ON CONFLICT(h) DO UPDATE SET n = n + 1").bind(h, day).run();
  return true;
}
async function profileOf(env, code) {
  const c = normCode(code);
  if (!c) return null;
  const h = await sha(`${c}|${env.VOTE_SALT || ""}`);
  const row = await env.DB.prepare("SELECT h, nick FROM profiles WHERE h = ?").bind(h).first();
  return row || null;
}
async function banOf(env, h) {
  const b = await env.DB.prepare("SELECT until FROM bans WHERE h = ?").bind(h).first();
  return b && b.until >= kst() ? b.until : null;
}
// 관리자 답변(관리자 페이지·텔레그램 공용). 새 복구 코드가 든 답변은 텔레그램에서 실수로 덮지 않는다
export async function setReply(env, id, text, keepCode = false) {
  const p = await env.DB.prepare("SELECT id, nick, title, reply, secret FROM posts WHERE id = ?").bind(id).first();
  if (!p) return { error: "none" };
  if (keepCode && redactCode(p.reply) !== String(p.reply || "")) return { error: "code" };
  const t = String(text || "").trim().slice(0, 1000) || null;
  await env.DB.prepare("UPDATE posts SET reply = ?, replied = ?, last = ? WHERE id = ?").bind(t, t ? now() : null, stamp(), id).run();
  return { ok: true, p };
}
export const stamp = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace("T", " ");
const recount = (env, pid) => env.DB.prepare("UPDATE posts SET cn = (SELECT COUNT(*) FROM comments WHERE pid = ? AND hidden = 0) WHERE id = ?").bind(pid, pid).run();
export async function dropPost(env, id) {
  await env.DB.batch([env.DB.prepare("DELETE FROM posts WHERE id = ?").bind(id), env.DB.prepare("DELETE FROM comments WHERE pid = ?").bind(id), env.DB.prepare("DELETE FROM pvotes WHERE k = ?").bind("up" + id)]);
}
export { recount };
const pub = (p) => ({ id: p.id, cat: p.cat || "free", nick: isReq(p) ? "🛟 복구 요청" : p.nick, title: p.secret ? "🔒 비밀글입니다" : p.title, secret: !!p.secret, created: p.created, replied: !!p.reply, ...(ISLE.includes(p.cat) ? { pin: !!p.pin, done: !!p.done, up: p.up || 0, cn: p.cn || 0 } : {}) });

export async function onRequestGet({ request, env, waitUntil }) {
  if (!env.DB) return json({ list: [] });
  await ensureBoard(env.DB);
  const q = new URL(request.url).searchParams, pg = Math.max(0, Math.min(500, Math.floor(+q.get("page") || 0))), c = q.get("cat");
  const COL = "SELECT id, cat, nick, title, secret, created, reply, pin, done, up, cn FROM posts WHERE hidden = 0 AND ", IN = "('" + ISLE.join("','") + "')";
  const { results } = c === "isle"
    ? await env.DB.prepare(COL + "cat IN " + IN + " ORDER BY pin DESC, id DESC LIMIT 21 OFFSET ?").bind(pg * 20).all()
    : CATS.includes(c)
    ? await env.DB.prepare(COL + "cat = ? ORDER BY pin DESC, id DESC LIMIT 21 OFFSET ?").bind(c, pg * 20).all()
    : await env.DB.prepare(COL + "cat NOT IN " + IN + " ORDER BY id DESC LIMIT 21 OFFSET ?").bind(pg * 20).all();
  pushSoon(env, waitUntil);
  return json({ list: (results || []).slice(0, 20).map(pub), more: (results || []).length > 20 });
}

export async function onRequestPost({ request, env, waitUntil }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "bad" }, 400); }
  if (!env.DB) return json({ error: "nodb" }, 500);
  await ensureBoard(env.DB);
  const a = b && b.a, ip = request.headers.get("cf-connecting-ip") || "0";
  const id = Math.floor(+b.id || 0);

  if (a === "read") {
    const p = await env.DB.prepare("SELECT * FROM posts WHERE id = ? AND hidden = 0").bind(id).first();
    if (!p) return json({ error: "none", msg: "글이 없거나 숨겨졌어요." }, 404);
    const me = b.code ? await profileOf(env, b.code) : null, mine = !!(me && me.h === p.h);
    if (p.secret && !mine) return json({ error: "secret", msg: "비밀글은 쓴 사람과 관리자만 볼 수 있어요." }, 403);
    return json({ ...pub(p), title: p.title, body: p.body, reply: p.reply || null, replied_at: p.replied || null, mine, ...(mine ? { last: p.last || null } : {}), ...(ISLE.includes(p.cat) ? { info: mine ? p.info || null : null, can: !p.secret || mine,
      cms: ((await env.DB.prepare("SELECT id, h, nick, body, created FROM comments WHERE pid = ? AND hidden = 0 ORDER BY id LIMIT 200").bind(id).all()).results || []).map((x) => ({ id: x.id, nick: x.nick, body: x.body, created: x.created, op: x.h === p.h, mine: !!(me && me.h === x.h) })) } : {}) });
  }
  if (a === "up") {
    if (!(await hit(env, `${ip}|bup`, 60))) return json({ error: "limit", msg: "오늘은 더 누를 수 없어요." }, 429);
    const p = await env.DB.prepare("SELECT id, up, cat FROM posts WHERE id = ? AND hidden = 0 AND secret = 0").bind(id).first();
    if (!p || !ISLE.includes(p.cat)) return json({ error: "none", msg: "글이 없거나 숨겨졌어요." }, 404);
    const who = b.code ? await profileOf(env, b.code) : null, rh = (await sha(`${who ? who.h : ip}|up|${env.VOTE_SALT || ""}`)).slice(0, 32);
    const r = await env.DB.prepare("INSERT INTO pvotes (k, rh) VALUES (?, ?) ON CONFLICT DO NOTHING").bind("up" + id, rh).run(), n = r.meta && r.meta.changes ? 1 : 0;
    if (n) await env.DB.prepare("UPDATE posts SET up = up + 1 WHERE id = ?").bind(id).run();
    return json({ ok: true, up: p.up + n });
  }
  if (a === "creport") {
    if (!(await hit(env, `${ip}|brep`, 20))) return json({ error: "limit", msg: "오늘은 신고를 더 할 수 없어요." }, 429);
    const c = await env.DB.prepare("SELECT id, pid FROM comments WHERE id = ? AND hidden = 0").bind(id).first();
    if (!c) return json({ ok: true });
    const rh = (await sha(`${ip}|rep|${env.VOTE_SALT || ""}`)).slice(0, 32), r = await env.DB.prepare("INSERT INTO pvotes (k, rh) VALUES (?, ?) ON CONFLICT DO NOTHING").bind("cr" + id, rh).run();
    if (r.meta && r.meta.changes) { await env.DB.prepare("UPDATE comments SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= 3 THEN 2 ELSE hidden END WHERE id = ?").bind(id).run(); await recount(env, c.pid); }
    return json({ ok: true, msg: "신고했어요. 3명 이상 신고하면 자동으로 숨겨지고 관리자가 확인해요." });
  }
  if (a === "report") {
    if (!(await hit(env, `${ip}|brep`, 20))) return json({ error: "limit", msg: "오늘은 신고를 더 할 수 없어요." }, 429);
    const p = await env.DB.prepare("SELECT id FROM posts WHERE id = ? AND hidden = 0").bind(id).first();
    if (!p) return json({ ok: true });
    const rh = (await sha(`${ip}|rep|${env.VOTE_SALT || ""}`)).slice(0, 32);
    const r = await env.DB.prepare("INSERT INTO preports (id, rh) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(id, rh).run();
    if (r.meta && r.meta.changes) await env.DB.prepare("UPDATE posts SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= 3 THEN 2 ELSE hidden END WHERE id = ?").bind(id).run();
    return json({ ok: true, msg: "신고했어요. 3명 이상 신고하면 자동으로 숨겨지고 관리자가 확인해요." });
  }
  if (a === "req") {
    const nick = clip(b.nick, 12).replace(/\s+/g, " "), game = /^[a-z0-9]{1,16}$/.test(b.game || "") ? b.game : "etc";
    const last = REQ_LAST[b.last] ? b.last : "idk", why = REQ_WHY[b.why] ? b.why : "etc", prog = clip(b.prog, 80).replace(/\n+/g, " "), gname = clip(b.gname, 20);
    if (nick.length < 2) return json({ error: "short", msg: "잃어버린 별명을 2자 이상 써 주세요." }, 400);
    const bad = badText(nick + "\n" + prog + "\n" + gname);
    if (bad) return json({ error: "rule", msg: bad + " 복구 코드·전화번호·이메일·이름은 쓰지 않아도 돼요." }, 400);
    if (!(await hit(env, `${ip}|hreq`, 3)) || !(await hit(env, "all|hreq", 300))) return json({ error: "limit", msg: "오늘은 복구 요청을 더 보낼 수 없어요. 이미 보낸 요청은 '내 요청 보기'에서 확인해 주세요." }, 429);
    const phrase = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => PH[x & 31]).join("");
    const body = `잃어버린 별명: ${nick}\n주로 한 게임: ${gname || game}\n마지막으로 한 날: ${REQ_LAST[last]}\n레벨·스킨·코인: ${prog || "(안 씀)"}\n사유: ${REQ_WHY[why]}`;
    const r = await env.DB.prepare("INSERT INTO posts (h, nick, title, body, secret, created, cat) VALUES (?, ?, ?, ?, 1, ?, 'help') RETURNING id").bind("req:new", "(복구요청) " + nick, `복구 요청: ${nick}`, body, now()).first();
    if (!r) return json({ error: "retry" }, 500);
    await env.DB.prepare("UPDATE posts SET h = ?, told = 0 WHERE id = ?").bind(await reqHash(env, r.id, phrase), r.id).run();
    pushSoon(env, waitUntil);
    return json({ ok: true, id: r.id, phrase });
  }
  if (a === "ticket" || a === "tdone") {
    const ph = normPhrase(b.phrase);
    if (!(await hit(env, `${ip}|tk`, 20, false))) return json({ error: "limit", msg: "확인 문구를 너무 많이 틀렸어요. 내일 다시 해 주세요." }, 429);
    const p = ph && id ? await env.DB.prepare("SELECT * FROM posts WHERE id = ? AND cat = 'help'").bind(id).first() : null;
    if (!p || !isReq(p) || p.h !== (await reqHash(env, id, ph))) { await hit(env, `${ip}|tk`, 20); return json({ error: "noticket", msg: "접수번호나 확인 문구가 맞지 않아요." }, 404); }
    if (a === "tdone") { if (p.reply) await env.DB.prepare("UPDATE posts SET reply = ? WHERE id = ?").bind(redactCode(p.reply), id).run(); return json({ ok: true }); }
    return json({ id: p.id, title: p.title, body: p.body, created: p.created, reply: p.reply || null, replied_at: p.replied || null });
  }
  const me = await profileOf(env, b.code);
  if (!me) return json({ error: "noprofile", msg: "글을 쓰려면 프로필(복구 코드)이 있어야 해요." }, 403);
  if (a === "del") {
    const r = await env.DB.prepare("DELETE FROM posts WHERE id = ? AND h = ?").bind(id, me.h).run(), ok = !!(r.meta && r.meta.changes);
    if (ok) await dropPost(env, id);
    return json({ ok });
  }
  if (a === "cdel") {
    const c = await env.DB.prepare("SELECT pid FROM comments WHERE id = ? AND h = ?").bind(id, me.h).first();
    if (c) { await env.DB.prepare("DELETE FROM comments WHERE id = ?").bind(id).run(); await recount(env, c.pid); }
    return json({ ok: !!c });
  }
  if (a === "done") {
    const r = await env.DB.prepare("UPDATE posts SET done = ? WHERE id = ? AND h = ?").bind(b.on ? 1 : 0, id, me.h).run();
    return json({ ok: !!(r.meta && r.meta.changes) });
  }
  if (a === "mine") {
    const { results } = await env.DB.prepare("SELECT id, cat, title, created, reply, cn, last, done FROM posts WHERE h = ? AND hidden = 0 ORDER BY id DESC LIMIT 30").bind(me.h).all();
    return json({ list: (results || []).map((p) => ({ id: p.id, cat: p.cat, title: p.title, created: p.created, replied: !!p.reply, cn: p.cn || 0, last: p.last || null, done: !!p.done })) });
  }
  if (a === "cwrite") {
    const until = await banOf(env, me.h);
    if (until) return json({ error: "ban", msg: `이용 지침 위반으로 ${until.startsWith("9999") ? "글쓰기가 영구 제한" : until + "까지 글쓰기가 제한"}됐어요.` }, 403);
    const p = await env.DB.prepare("SELECT id, h, cat, secret FROM posts WHERE id = ? AND hidden = 0").bind(id).first();
    if (!p || !ISLE.includes(p.cat) || (p.secret && p.h !== me.h)) return json({ error: "none", msg: "글이 없거나 숨겨졌어요." }, 404);
    const body = clip(b.body, 500), why = badText(body) || (await realCode(env, body));
    if (body.length < 2) return json({ error: "short", msg: "댓글을 2자 이상 써 주세요." }, 400);
    if (why) return json({ error: "rule", msg: why }, 400);
    if (await env.DB.prepare("SELECT 1 AS x FROM comments WHERE pid = ? AND h = ? AND body = ?").bind(id, me.h, body).first()) return json({ error: "same", msg: "같은 댓글을 이미 썼어요." }, 409);
    if (!(await hit(env, `${me.h}|cw`, 40)) || !(await hit(env, `${ip}|cw`, 120))) return json({ error: "limit", msg: "오늘은 댓글을 더 쓸 수 없어요. 내일 다시 써 주세요." }, 429);
    await env.DB.prepare("INSERT INTO comments (pid, h, nick, body, created) VALUES (?, ?, ?, ?, ?)").bind(id, me.h, me.nick, body, now()).run();
    await recount(env, id);
    if (p.h !== me.h) await env.DB.prepare("UPDATE posts SET last = ? WHERE id = ?").bind(stamp(), id).run();
    pushSoon(env, waitUntil);
    return json({ ok: true });
  }
  if (a === "write") {
    const until = await banOf(env, me.h);
    if (until) return json({ error: "ban", msg: `이용 지침 위반으로 ${until.startsWith("9999") ? "글쓰기가 영구 제한" : until + "까지 글쓰기가 제한"}됐어요.` }, 403);
    const title = clip(b.title, 40), body = clip(b.body, 1000);
    if (title.length < 2 || body.length < 2) return json({ error: "short", msg: "제목과 내용을 2자 이상 써 주세요." }, 400);
    const why = badText(title + "\n" + body) || (await realCode(env, title + "\n" + body));
    if (why) return json({ error: "rule", msg: why + " 이용 지침을 확인해 주세요." }, 400);
    const cat = catOf(b.cat);
    if (cat === "islenote") return json({ error: "note", msg: "공지는 운영자만 쓸 수 있어요." }, 403);
    if (await env.DB.prepare("SELECT 1 AS x FROM posts WHERE h = ? AND title = ? AND body = ?").bind(me.h, title, body).first()) return json({ error: "same", msg: "같은 글을 이미 올렸어요." }, 409);
    if (!(await hit(env, `${me.h}|bw`, 5)) || !(await hit(env, `${ip}|bw`, 30))) return json({ error: "limit", msg: "오늘은 글을 더 쓸 수 없어요. 내일 다시 써 주세요." }, 429);
    const info = cat === "islebug" ? clip(b.info, 700) || null : null;
    const r = await env.DB.prepare("INSERT INTO posts (h, nick, title, body, secret, created, cat, info, told) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0) RETURNING id").bind(me.h, me.nick, title, body, b.secret || cat === "help" ? 1 : 0, now(), cat, info).first(); // help 는 늘 비밀글
    pushSoon(env, waitUntil);
    return json({ ok: true, id: r && r.id });
  }
  return json({ error: "bad" }, 400);
}
