// 게시판 새 글을 BK 텔레그램(개인 대화)으로 모아 알린다(2026-12-24 BK '에잇섬 Q&A 등 게시판 운영 철저히 세팅').
// - 글·댓글은 올라온 순간 told=0 으로 저장되고, 여기서 한 메시지로 모아 보낸 뒤 told=1. 보내기에 실패하면 그대로 남아 다음 번에 다시.
// - 밤 23~07시(KST)는 안 보냄, 20~23시에만 소리(BK 규칙, tests/test_tg_quiet.py 와 같은 기준). 메시지 사이는 10분 넘게.
// - 따로 도는 예약이 없다: 게시판을 열거나 글을 쓰거나 게임 한 판을 끝낸 요청이 겸사겸사 부른다(play.js·board.js). 밤에 온 글은 아침 첫 요청 때.
// - 비밀글은 제목·내용을 안 보낸다(번호만). 복구 코드도 없다.
const GAP = 600e3, EACH = 600e3;
let next = 0;   // 같은 서버 조각에서 너무 자주 DB 를 안 보게
const CN = { isleq: "에잇섬 질문", islebug: "에잇섬 버그", isleidea: "에잇섬 건의", islenote: "에잇섬 공지", help: "문의·복구", free: "자유", guide: "공략", brag: "뽐내기", make: "만들기 팁" };
export const catName = (c) => CN[c] || "게시판";
const one = (s, n) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n) + "…" : t; };
export function pushText(posts, cms) {
  const L = [];
  if (posts.length) L.push(`📮 5락실 게시판 새 글 ${posts.length}개`);
  for (const p of posts.slice(0, 8)) L.push(`\n#${p.id} [${catName(p.cat)}] ${p.secret ? "🔒 비밀글" : one(p.title, 40)} · ${one(p.nick, 14)}` + (p.secret ? "" : "\n" + one(p.body, 160)));
  if (posts.length > 8) L.push(`\n외 ${posts.length - 8}개`);
  if (cms.length) L.push(`\n💬 새 댓글 ${cms.length}개: ${[...new Set(cms.map((c) => "#" + c.pid))].slice(0, 10).join(", ")}`);
  L.push(posts.length === 1 ? "\n이 메시지에 답장하면 그 글의 답변이 돼요." : "\n답변: '답 번호 내용' · 전체 보기: '글 번호'");
  return L.join("\n");
}
export async function flushPush(env, { force = false, ms = Date.now(), send = fetch } = {}) {
  const token = String(env.TELEGRAM_BOT_TOKEN || "").trim(), chat = String(env.TELEGRAM_ADMIN_CHAT_ID || "").trim();
  if (token.length < 20 || !chat || !env.DB) return "off";
  if (!force && ms < next) return "wait";
  const hr = new Date(ms + 9 * 3600e3).getUTCHours();
  if (hr >= 23 || hr < 7) return "quiet";
  next = ms + EACH;
  const db = env.DB;
  const posts = (await db.prepare("SELECT id, cat, nick, title, body, secret FROM posts WHERE told = 0 AND hidden = 0 ORDER BY id LIMIT 30").all()).results || [];
  const cms = (await db.prepare("SELECT id, pid FROM comments WHERE told = 0 AND hidden = 0 ORDER BY id LIMIT 100").all()).results || [];
  if (!posts.length && !cms.length) return "none";
  // 자리 맡기: 10분 안에 다른 조각이 보냈으면 다음에
  await db.prepare("INSERT INTO bkv (k, v) VALUES ('push', 0) ON CONFLICT(k) DO NOTHING").run();
  const g = await db.prepare("UPDATE bkv SET v = ? WHERE k = 'push' AND v <= ?").bind(ms, ms - GAP).run();
  if (!g.meta || !g.meta.changes) { next = Math.min(next, ms + 60e3); return "gap"; }
  const r = await send(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text: pushText(posts, cms), disable_web_page_preview: true, disable_notification: !(hr >= 20 && hr < 23) }), signal: AbortSignal.timeout(6000) });
  if (!r.ok) return "fail";
  if (posts.length) await db.prepare(`UPDATE posts SET told = 1 WHERE id IN (${posts.map((p) => +p.id).join(",")})`).run();
  if (cms.length) await db.prepare(`UPDATE comments SET told = 1 WHERE id IN (${cms.map((p) => +p.id).join(",")})`).run();
  return "sent";
}
export const pushSoon = (env, waitUntil) => { try { if (typeof waitUntil === "function" && env.TELEGRAM_BOT_TOKEN && Date.now() >= next) waitUntil(flushPush(env).catch(() => {})); } catch { /* 알림이 요청을 막지 않음 */ } };
export const _reset = () => { next = 0; };
