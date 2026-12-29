// 텔레그램에서 방문자 수 바로 보기 (2026-11-20 BK). BK 개인 대화에서 "방문자" 라고 보내면 바로 답한다.
// - 텔레그램이 이 주소(https://5raksil.com/api/tg)로 메시지를 넘겨준다(웹훅). 늘 켜져 있고 추가 비용 없음(Pages Functions 무료 한도 안).
// - 웹훅 등록은 Actions `tg-webhook`(수동 1회). 그때 텔레그램에 '비밀 머리글'을 함께 등록하고, 여기서 그 값이 맞을 때만 받는다.
//   비밀값은 봇 토큰에서 계산(tgSecret)하므로 따로 만들 값이 없다. 토큰이 없거나 틀리면 아무것도 안 함.
// - BK 대화(TELEGRAM_ADMIN_CHAT_ID)가 아니면 숫자를 절대 안 보여 준다(답도 안 함).
// - 답은 웹훅 응답 본문으로 바로 보낸다(sendMessage 를 따로 부르지 않음 → 바깥 요청 0번).
// - 숫자는 /admin 과 같은 순 방문자(같은 IP 하루 1명, visit.js visitStats). 읽기만 한다.
// - 게시판(2026-12-24 BK 에잇섬 게시판): "게시판" 답 안 한 글 목록 · "글 12" 전체 보기 · "답 12 내용" 답변 · "숨김 12"/"보임 12" · "해결 12".
//   새 글 알림에 답장으로 쓰면(그 알림에 글이 하나일 때) 번호 없이도 답변이 된다. 답을 지우거나 새 복구 코드를 주는 일은 관리자 페이지에서만.
import { visitStats } from "./visit.js";
import { ensureBoard, setReply, redactCode } from "./board.js";
import { catName } from "../../lib/tgpush.js";

const ok = () => new Response("ok", { status: 200 });
const reply = (chat_id, text) => new Response(JSON.stringify({ method: "sendMessage", chat_id, text, disable_web_page_preview: true }), {
  status: 200, headers: { "content-type": "application/json; charset=utf-8" },
});

export async function tgSecret(token) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${token}|tg-webhook`));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 40);
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const KST = (ms = Date.now()) => new Date(ms + 9 * 3600e3);
const md = (day) => `${+day.slice(5, 7)}/${+day.slice(8, 10)}`;
const fmt = (n) => Number(n || 0).toLocaleString("en-US");

// 게시판 명령: {k, id, text}. 게시판 말이 아니면 null
export function boardCmd(text, quoted = "") {
  const t = String(text || "").trim();
  if (/^\/?(게시판|문의|board)$/i.test(t)) return { k: "list" };
  let m = t.match(/^(답변?|글|숨김|보임|해결)\s*#?(\d{1,9})(?:\s*번)?(?:\s*[:,]?\s+|\s*$)([\s\S]*)$/);
  if (m) return { k: { 답: "reply", 답변: "reply", 글: "read", 숨김: "hide", 보임: "show", 해결: "done" }[m[1]], id: +m[2], text: m[3].trim() };
  const ids = [...new Set([...String(quoted || "").matchAll(/^#(\d{1,9}) \[/gm)].map((x) => +x[1]))];
  if (ids.length && (/^\/?(오늘\s*)?(방문자?|손님|숫자|요약|도움말|주간|일주일|7일)\s*(수|보기|기록)?[?？]?$/.test(t) || /^\/\w+$/.test(t))) return null;   // 알림에 답장으로 보낸 명령이 공개 답변이 되지 않게
  const bare = t.match(/^(답변?|글|숨김|보임|해결)$/);   // 번호 없이 명령 한 단어만 답장: 공개 답변으로 달지 않고 그 글에 명령으로
  if (ids.length && bare) {
    if (ids.length > 1) return { k: "which", ids };
    if (bare[1][0] === "답") return null;
    return { k: { 글: "read", 숨김: "hide", 보임: "show", 해결: "done" }[bare[1]], id: ids[0], text: "" };
  }
  if (ids.length === 1 && t) return { k: "reply", id: ids[0], text: t };
  if (ids.length > 1) return { k: "which", ids };
  return null;
}
export async function boardAnswer(env, c) {
  const db = env.DB;
  await ensureBoard(db);
  if (c.k === "which") return `글이 여러 개라 어느 글인지 몰라요. '답 ${c.ids[0]} 내용'처럼 번호를 붙여 주세요.`;
  if (c.k === "list") {
    const { results } = await db.prepare("SELECT id, cat, nick, title, secret, cn FROM posts WHERE reply IS NULL AND done = 0 AND hidden != 1 AND cat != 'islenote' ORDER BY id DESC LIMIT 10").all(), n = await db.prepare("SELECT COUNT(*) AS n FROM posts WHERE reply IS NULL AND done = 0 AND hidden != 1 AND cat != 'islenote'").first();
    if (!n || !n.n) return "답을 기다리는 글이 없어요.";
    return `📮 답을 기다리는 글 ${n.n}개\n` + (results || []).map((p) => `#${p.id} [${catName(p.cat)}] ${p.secret ? "🔒 비밀글" : p.title} · ${p.nick}${p.cn ? ` · 댓글 ${p.cn}` : ""}`).join("\n") + "\n\n'글 번호' 전체 보기 · '답 번호 내용' 답변";
  }
  const p = await db.prepare("SELECT * FROM posts WHERE id = ?").bind(c.id).first();
  if (!p) return `#${c.id} 글이 없어요.`;
  if (c.k === "read") {
    const cm = (await db.prepare("SELECT nick, body FROM comments WHERE pid = ? AND hidden = 0 ORDER BY id DESC LIMIT 5").bind(p.id).all()).results || [];
    return (`#${p.id} [${catName(p.cat)}] ${p.secret ? "🔒 " : ""}${p.title}\n${p.nick} · ${p.created}${p.hidden ? " · 숨김" : ""}${p.done ? " · 해결됨" : ""}${p.up ? ` · 나도 ${p.up}` : ""}\n\n${p.body}` + (p.info ? `\n\n기기: ${p.info}` : "") + (p.reply ? `\n\n내 답변: ${redactCode(p.reply)}` : "") + (cm.length ? "\n\n댓글\n" + cm.reverse().map((x) => `${x.nick}: ${x.body}`).join("\n") : "")).slice(0, 3900);
  }
  if (c.k === "reply") {
    if (!c.text) return `내용이 비었어요. '답 ${c.id} 내용'처럼 보내 주세요.`;
    if (c.text.length > 1000) return "답변은 1000자까지예요.";
    const r = await setReply(env, c.id, c.text, true);
    if (r.error === "code") return `#${c.id} 답변에는 새 복구 코드가 들어 있어서 여기서는 덮지 않았어요. 관리자 페이지에서 고쳐 주세요.`;
    return `✅ #${c.id} '${p.secret ? "비밀글" : p.title}'에 답변했어요.${p.reply ? " (전에 쓴 답변은 바뀌었어요)" : ""}`;
  }
  if (c.k === "done") { await db.prepare("UPDATE posts SET done = 1 WHERE id = ?").bind(c.id).run(); return `✅ #${c.id} 해결됨으로 표시했어요.`; }
  await db.prepare("UPDATE posts SET hidden = ? WHERE id = ?").bind(c.k === "hide" ? 1 : 0, c.id).run();
  return c.k === "hide" ? `🙈 #${c.id} 글을 숨겼어요. 다시 보이려면 '보임 ${c.id}'` : `👀 #${c.id} 글이 다시 보여요.`;
}

// 무엇을 물었는지: 요약 / 날짜별 / 도움말
export function intent(text) {
  const t = String(text || "").trim().toLowerCase().replace(/@\w+$/, "");
  if (/7일|일주일|주간|날짜|^\/?(days?|week|v7)$/.test(t)) return "days";
  if (/방문|손님|숫자|지금|^\/?(visitors?|v|start|stats)$/.test(t)) return "sum";
  return "help";
}

export function render(kind, raksil, d3, now = KST()) {
  const hh = `${now.getUTCMonth() + 1}/${now.getUTCDate()} ${String(now.getUTCHours()).padStart(2, "0")}:${String(now.getUTCMinutes()).padStart(2, "0")}`;
  if (kind === "help") return "보낼 수 있는 말\n• 방문자 → 오늘·어제·7일·30일\n• 7일 → 최근 7일 날짜별\n• 게시판 → 답을 기다리는 글\n• 글 12 → 글 전체 보기\n• 답 12 내용 → 답변 달기\n• 숨김 12 · 보임 12 · 해결 12";
  if (kind === "days") {
    const get = (s, day) => { const r = (s.days || []).find((x) => x.day === day); return fmt(r ? r.n : 0); };
    const lines = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(now.getTime() - i * 864e5).toISOString().slice(0, 10);
      lines.push(`${md(day)}${i === 0 ? "(오늘)" : ""}  🎮 ${get(raksil, day)} · 🪙 ${get(d3, day)}`);
    }
    return `📅 최근 7일 방문자 (${hh} 기준)\n🎮 5락실 · 🪙 돈삼촌\n${lines.join("\n")}`;
  }
  const one = (name, s) => `${name}\n  오늘 ${fmt(s.today)} · 어제 ${fmt(s.yday)}\n  7일 ${fmt(s.d7)} · 30일 ${fmt(s.d30)}`;
  return `📊 방문자 (${hh} 기준)\n${one("🎮 5락실", raksil)}\n${one("🪙 돈삼촌", d3)}\n\n같은 사람은 하루 1명으로 셈 · "7일" 보내면 날짜별`;
}

export async function onRequestPost({ request, env }) {
  const token = String(env.TELEGRAM_BOT_TOKEN || "").trim();
  const admin = String(env.TELEGRAM_ADMIN_CHAT_ID || "").trim();
  // 연결 점검용 상태 코드(tg-webhook info 의 '마지막 오류'에 그대로 보임): 503 = Cloudflare 변수 없음, 401 = 토큰이 GitHub 것과 다름
  if (token.length < 20 || !admin) return new Response(null, { status: 503 });
  if (!same(request.headers.get("x-telegram-bot-api-secret-token") || "", await tgSecret(token))) return new Response(null, { status: 401 });
  let u;
  try { u = await request.json(); } catch { return ok(); }
  const m = u && u.message;
  if (!m || !m.chat || m.chat.type !== "private" || String(m.chat.id) !== admin) return ok(); // BK 말고는 무시
  if (!env.DB) return reply(m.chat.id, "서버 DB 연결이 없어요(관리자 확인 필요).");
  const bc = boardCmd(m.text, m.reply_to_message && m.reply_to_message.text);
  if (bc) { try { return reply(m.chat.id, await boardAnswer(env, bc)); } catch (e) { return reply(m.chat.id, "지금은 게시판을 못 읽었어요(서버가 잠시 바쁨). 조금 뒤 다시 보내 주세요."); } }
  const kind = intent(m.text);
  if (kind === "help") return reply(m.chat.id, render("help"));
  try {
    const [r, d] = [await visitStats(env.DB, "raksil"), await visitStats(env.DB, "d3")];
    return reply(m.chat.id, render(kind, r, d));
  } catch (e) {
    return reply(m.chat.id, "지금 숫자를 못 읽었어요(서버가 잠시 바쁨). 조금 뒤 다시 보내 주세요.");
  }
}

export const onRequestGet = () => new Response(null, { status: 404 });
