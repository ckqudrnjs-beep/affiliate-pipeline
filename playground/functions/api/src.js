// 들어온 경로 세기(2026-12-05 BK '유입 먼저 시험 2주'): 쇼츠→사이트 유입을 숫자로 본다. 관리자 페이지에서만 본다.
// POST /api/src?k=<키> → 204. 키는 정해진 모양만 받는다.
//   r:yt|search|sns|direct|other  어디서 왔나(document.referrer 로 브라우저가 나눔, 주소 자체는 보내지 않음)
//   s:<꼬리표>                     눌리는 링크(채널 링크·관련 영상 설명란)의 ?s= 꼬리표
//   c:<도전 코드>                   쇼츠 도전 코드를 홈 칸에 넣은 수(2026-12-26 BK 칸을 뺌. 옛 기록 보기용)
//   p:<갈래> a:<앱>                  (2026-12-09 BK 방문자 26명 이유) 다른 곳에서 온 첫 페이지 갈래, 어떤 앱 안 브라우저로 열었나(UA 를 브라우저가 갈래로만 바꿈)
// - 원본 IP는 저장하지 않는다. (IP + 키 + 날짜 + 비밀값) 해시 앞 16자리로 같은 사람·같은 키를 하루 1번만 센다. 해시는 지난날 것을 지운다.
// - 날짜별 키별 숫자만(src_daily) 남는다.
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|phantom|selenium|puppeteer|playwright|python|curl|wget|go-http|okhttp|axios|node-fetch|yeti|gtmetrix|pingdom|uptime/i;
export const KEY = /^(r:(yt|search|sns|direct|other)|s:[a-z0-9-]{1,24}|c:[A-Z0-9]{3,10}|p:(home|games|q|guide|en|etc)|a:(yt|kakao|naver|insta|fb|inapp|mobile|pc))$/;
const kst = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
let ready = false;
export async function ensureSrc(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS src_seen (day TEXT NOT NULL, h TEXT NOT NULL, PRIMARY KEY (day, h)) WITHOUT ROWID"),
    db.prepare("CREATE TABLE IF NOT EXISTS src_daily (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, k)) WITHOUT ROWID"),
  ]);
  ready = true;
}
// 관리자용: 최근 days일 키별 합계와 날짜별 표
export async function srcStats(db, days = 21) {
  await ensureSrc(db);
  const from = kst(Date.now() - (days - 1) * 864e5);
  const { results } = await db.prepare("SELECT day, k, n FROM src_daily WHERE day >= ? ORDER BY day DESC, k").bind(from).all();
  const tot = {};
  for (const r of results || []) tot[r.k] = (tot[r.k] || 0) + r.n;
  return { from, rows: results || [], tot };
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return none();
  const ua = request.headers.get("user-agent") || "";
  if (ua.length < 20 || BOT.test(ua)) return none();
  if ((request.headers.get("origin") || "") !== "https://5raksil.com") return none();
  const ip = request.headers.get("cf-connecting-ip");
  const k = new URL(request.url).searchParams.get("k") || "";
  if (!ip || !KEY.test(k)) return none();
  const day = kst();
  const h = (await sha(`${ip}|src|${k}|${day}|${env.VOTE_SALT || ""}`)).slice(0, 16);
  await ensureSrc(env.DB);
  const r = await env.DB.prepare("INSERT OR IGNORE INTO src_seen (day, h) VALUES (?, ?)").bind(day, h).run();
  if (r && r.meta && r.meta.changes) {
    await env.DB.prepare("INSERT INTO src_daily (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1").bind(day, k).run();
    if (Math.random() < 0.05) { try { await env.DB.prepare("DELETE FROM src_seen WHERE day < ?").bind(day).run(); } catch { /* 다음에 */ } }
  }
  return none();
}
