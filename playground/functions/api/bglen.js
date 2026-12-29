// 빙글 탑 판 길이(2026-12-29 BK '전부 다 진행해줘요'): 한 판이 끝날 때 '몇 단계에서, 몇 초 만에, 어떻게 끝났나'만 날짜별 숫자로 센다.
// POST /api/bglen?k=d|w|e&e=over|win|quit&n=1|2|3|6&s=단계&t=초
//   k = 오늘의 탑·주간 리그·끝없는 탑 · e = 졌음·완주·도중에 나감 · n = 이 기기의 몇 번째 판인가(첫 판 / 둘째 / 3~5 / 6 이상)
// - 누구의 판인지는 남기지 않는다: 별명·프로필·IP·해시를 받지도 저장하지도 않고, 같은 갈래의 판 수와 초의 합만 더한다.
// - 순위와는 상관없는 숫자다.
// 읽기: D1 에서 SELECT nth, how, stage, SUM(n) AS n, SUM(secs) / SUM(n) AS avg FROM bglen WHERE day >= '2026-12-30' GROUP BY nth, how, stage
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|phantom|selenium|puppeteer|playwright|python|curl|wget|go-http|okhttp|axios|node-fetch|yeti|gtmetrix|pingdom|uptime/i;
export const CAP = 2000, KIND = ["d", "w", "e"], HOW = ["over", "win", "quit"], NTH = [1, 2, 3, 6], SMAX = 200, TMAX = 3600;
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
const kst = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
const int = (v) => (/^\d{1,5}$/.test(v || "") ? +v : -1);

export async function onRequestPost({ request, env }) {
  if (!env.DB) return none();
  const ua = request.headers.get("user-agent") || "";
  if (ua.length < 20 || BOT.test(ua) || (request.headers.get("origin") || "") !== "https://5raksil.com") return none();
  const q = new URL(request.url).searchParams, k = q.get("k"), e = q.get("e"), n = int(q.get("n")), s = int(q.get("s")), t = int(q.get("t"));
  if (!KIND.includes(k) || !HOW.includes(e) || !NTH.includes(n) || s < 1 || s > SMAX || t < 1) return none();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS bglen (day TEXT NOT NULL, kind TEXT NOT NULL, nth INTEGER NOT NULL, how TEXT NOT NULL, stage INTEGER NOT NULL, n INTEGER NOT NULL, secs INTEGER NOT NULL, PRIMARY KEY (day, kind, nth, how, stage)) WITHOUT ROWID").run();
  await env.DB.prepare(`INSERT INTO bglen (day, kind, nth, how, stage, n, secs) VALUES (?, ?, ?, ?, ?, 1, ?) ON CONFLICT(day, kind, nth, how, stage) DO UPDATE SET secs = secs + excluded.secs, n = n + 1 WHERE n < ${CAP}`)
    .bind(kst(), k, n, e, s, Math.min(t, TMAX)).run();
  return none();
}
