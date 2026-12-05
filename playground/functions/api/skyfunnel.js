// 끊어진 하늘 첫 길 지표 (2026-12-05 정식 오픈 준비): 새 캐릭터가 어디서 그만두는지 단계별 숫자만 센다.
// POST /api/skyfunnel?k=<단계> → sky_funnel(day, step, n) 의 n 을 1 올린다. 이름·IP·해시 등 사람을 알아볼 값은 저장하지 않는다.
// 같은 브라우저는 단계마다 한 번만 보낸다(게임이 localStorage 로 거름). 봇·다른 사이트 요청은 세지 않는다.
// 단계: start 새 캐릭터 시작, kill 첫 처치, quest 첫 임무 받기, tut 첫 안내 끝, lv5 5레벨, boss 1장 보스, ret 다음 날 이후 다시 옴
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|phantom|selenium|puppeteer|playwright|python|curl|wget|go-http|okhttp|axios|node-fetch|yeti|gtmetrix|pingdom|uptime/i;
export const STEPS = ["start", "kill", "quest", "tut", "lv5", "boss", "ret"];
const kst = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });

let ready = false;
export async function ensureFunnel(db) {
  if (ready) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS sky_funnel (day TEXT NOT NULL, step TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, step)) WITHOUT ROWID").run();
  ready = true;
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return none();
  const ua = request.headers.get("user-agent") || "";
  if (ua.length < 20 || BOT.test(ua)) return none();
  if ((request.headers.get("origin") || "") !== "https://5raksil.com") return none();
  const k = new URL(request.url).searchParams.get("k") || "";
  if (!STEPS.includes(k)) return none();
  await ensureFunnel(env.DB);
  await env.DB.prepare("INSERT INTO sky_funnel (day, step, n) VALUES (?, ?, 1) ON CONFLICT(day, step) DO UPDATE SET n = n + 1").bind(kst(), k).run();
  return none();
}
