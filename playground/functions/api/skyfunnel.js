// 끊어진 하늘 첫 길 지표 (2026-12-05 정식 오픈 준비): 새 캐릭터가 어디서 그만두는지 단계별 숫자만 센다.
// POST /api/skyfunnel?k=<단계> → sky_funnel(day, step, n) 의 n 을 1 올린다. 이름·IP·해시 등 사람을 알아볼 값은 저장하지 않는다.
// 같은 브라우저는 단계마다 한 번만 보낸다(게임이 localStorage 로 거름). 봇·다른 사이트 요청은 세지 않는다.
// 단계: start 새 캐릭터 시작, kill 첫 처치, quest 첫 임무 받기, qdone 첫 임무 끝냄, tut 첫 안내 끝, lv5 5레벨, boss 1장 보스, ret 다음 날 이후 다시 옴
// 2026-12-06: 시작한 날(d)과 처음 들어온 경로(r: yt·search·sns·direct·other·s-꼬리표)도 받아 sky_cohort(cohort, src, step, n)에 따로 센다 → 다음 날 복귀율·쇼츠에서 온 사람의 진행을 볼 수 있음
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|phantom|selenium|puppeteer|playwright|python|curl|wget|go-http|okhttp|axios|node-fetch|yeti|gtmetrix|pingdom|uptime/i;
export const STEPS = ["start", "kill", "quest", "qdone", "tut", "lv5", "boss", "ret", "lv10", "c2", "c3", "lv20", "c4", "c5", "c6", "c7", "clear", "ret3", "ret7"]; // 2026-12-07: 여정 단계(장·레벨·다 깸)와 3·7일 복귀 추가
const kst = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });

let ready = false;
export async function ensureFunnel(db) {
  if (ready) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS sky_funnel (day TEXT NOT NULL, step TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, step)) WITHOUT ROWID").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS sky_cohort (cohort TEXT NOT NULL, src TEXT NOT NULL, step TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (cohort, src, step)) WITHOUT ROWID").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS sky_perf (day TEXT NOT NULL, dv TEXT NOT NULL, kind TEXT NOT NULL, b TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, dv, kind, b)) WITHOUT ROWID").run();
  ready = true;
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return none();
  const ua = request.headers.get("user-agent") || "";
  if (ua.length < 20 || BOT.test(ua)) return none();
  if ((request.headers.get("origin") || "") !== "https://5raksil.com") return none();
  const u = new URL(request.url).searchParams, k = u.get("k") || "";
  // 2026-12-07 스팀 체크 '성능 측정값': 한 판에 한 번, 기기 종류(m 휴대폰·d 컴퓨터)별 프레임 구간 숫자만 1씩 올린다(사람을 알아볼 값 없음)
  if (k === "perf") {
    const dv = u.get("dv"), B = /^(lt30|30|45|55)$/;
    if (!/^[md]$/.test(dv)) return none();
    await ensureFunnel(env.DB);
    for (const [kind, b] of [["all", u.get("fa")], ["low", u.get("fl")], ["boss", u.get("fb")]]) if (B.test(b || ""))
      await env.DB.prepare("INSERT INTO sky_perf (day, dv, kind, b, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT(day, dv, kind, b) DO UPDATE SET n = n + 1").bind(kst(), dv, kind, b).run();
    return none();
  }
  if (!STEPS.includes(k)) return none();
  await ensureFunnel(env.DB);
  await env.DB.prepare("INSERT INTO sky_funnel (day, step, n) VALUES (?, ?, 1) ON CONFLICT(day, step) DO UPDATE SET n = n + 1").bind(kst(), k).run();
  const d = u.get("d") || "", r = u.get("r") || "direct", today = kst();
  if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today && d >= kst(Date.now() - 400 * 864e5) && /^(yt|search|sns|direct|other|s-[a-z0-9-]{1,24})$/.test(r))
    await env.DB.prepare("INSERT INTO sky_cohort (cohort, src, step, n) VALUES (?, ?, ?, 1) ON CONFLICT(cohort, src, step) DO UPDATE SET n = n + 1").bind(d, r, k).run();
  return none();
}
