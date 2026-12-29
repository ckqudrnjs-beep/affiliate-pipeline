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
  // 2026-12-22 에잇섬 기기별 속도(BK '보급형 폰은 어렵겠지'): 기기 종류·기기 급·맵·끝난 화질 단계·끝난 방식별 프레임 구간 숫자만 센다(사람을 알아볼 값 없음)
  await db.prepare("CREATE TABLE IF NOT EXISTS isle_perf (day TEXT NOT NULL, dv TEXT NOT NULL, cl TEXT NOT NULL, gm TEXT NOT NULL, q TEXT NOT NULL, e TEXT NOT NULL, kind TEXT NOT NULL, b TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, dv, cl, gm, q, e, kind, b)) WITHOUT ROWID").run();
  // 2026-12-29 쟁반 드리프트: 처음 하는 사람이 어디까지 가는지(단계별 숫자만)
  await db.prepare("CREATE TABLE IF NOT EXISTS jb_step (day TEXT NOT NULL, dv TEXT NOT NULL, f TEXT NOT NULL, step TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, dv, f, step)) WITHOUT ROWID").run();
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
  // 2026-12-22 에잇섬: 한 판에 한 번. dv m 휴대폰·d 컴퓨터, cl 기기 급(휴대폰 lo2 메모리 2GB 이하·lo4 4GB 이하 또는 코어 4개 이하·mid·hi 8GB+8코어·unk 모름(아이폰 등) / 컴퓨터 old 옛 내장그래픽·light 가벼운 섬·norm),
  // gm 맵(i 섬·t 소금장터·d 결투장·w 밀물전), q 끝난 화질(a 자동·m 직접 고름·u 최상 + 단계 0~4 + c 30fps 고정), e 끝난 방식(r 결과 화면·q 판 중간에 나감), fa 평균·fl 느린 1% 프레임 구간
  if (k === "iperf") {
    const dv = u.get("dv") || "", cl = u.get("cl") || "", gm = u.get("gm") || "", q = u.get("q") || "", e = u.get("e") || "", B = /^(lt20|20|30|45|55)$/;
    if (!/^[md]$/.test(dv) || !/^(lo2|lo4|mid|hi|unk|old|light|norm)$/.test(cl) || !/^[itdw]$/.test(gm) || !/^[amu][0-4]c?$/.test(q) || !/^[rq]$/.test(e)) return none();
    await ensureFunnel(env.DB);
    const put = [["avg", u.get("fa")], ["low", u.get("fl")]].filter((x) => B.test(x[1] || ""));
    if (/^(0|025|1|3)$/.test(u.get("fm") || "")) put.push(["hit", u.get("fm")]);   // 12/24 그 판에서 가장 길게 굳은 한 장(0 = 0.25초 미만 · 025 = 1초 미만 · 1 = 3초 미만 · 3 = 3초 이상)
    if (/^(ok|cpu|gpu|mix)$/.test(u.get("fy") || "")) put.push(["why", u.get("fy")]);   // 12/29 느린 장이 무엇 때문인지(ok = 20장 미만 · cpu 계산 · gpu 그리기 · mix 섞임)
    for (const [kind, b] of put)
      await env.DB.prepare("INSERT INTO isle_perf (day, dv, cl, gm, q, e, kind, b, n) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1) ON CONFLICT(day, dv, cl, gm, q, e, kind, b) DO UPDATE SET n = n + 1").bind(kst(), dv, cl, gm, q, e, kind, b).run();
    return none();
  }
  // 2026-12-27 에잇섬 한 번 들어온 동안: 마지막에 있던 곳 e(load 로딩·start 첫 화면·lob 같이 하기 방·play 판 중·dead 탈락 뒤 관전·res 결과·rng 사격장), 판 수 구간 r, 화면을 본 시간 구간 b(분: 0 30초 미만·05 2분 미만·2·5·15·40 이상)
  if (k === "ivis") {
    const dv = u.get("dv") || "", cl = u.get("cl") || "", gm = u.get("gm") || "", e = u.get("e") || "", r = u.get("r") || "", b = u.get("b") || "";
    if (!/^[md]$/.test(dv) || !/^(lo2|lo4|mid|hi|unk|old|light|norm)$/.test(cl) || !/^[itdw]$/.test(gm) || !/^(load|start|lob|play|dead|res|rng)$/.test(e) || !/^[01248]$/.test(r) || !/^(0|05|2|5|15|40)$/.test(b)) return none();
    await ensureFunnel(env.DB);
    await env.DB.prepare("INSERT INTO isle_perf (day, dv, cl, gm, q, e, kind, b, n) VALUES (?, ?, ?, ?, ?, ?, 'stay', ?, 1) ON CONFLICT(day, dv, cl, gm, q, e, kind, b) DO UPDATE SET n = n + 1").bind(kst(), dv, cl, gm, r, e, b).run();
    return none();
  }
  // 2026-12-24 에잇섬 공개 뒤 '열 판쯤 하다 멈춤' 확인: 멈춤이 났다는 사실만 센다. x rz 스스로 다시 엶(b 까닭)·gl 그래픽 끊김·dead 판을 하던 창이 인사 없이 끝남(b now 3분 안에 다시 옴·old 나중에),
  // f1·f2 처음 온 사람의 첫·둘째 판(b 첫 처치 60초 안·120초 안·그 뒤 late·없음 none, 12/29),
  // e 는 그 방문에서 몇 판째였는지 구간(1·2~5·6~10·11 이상)
  if (k === "iev") {
    const dv = u.get("dv") || "", cl = u.get("cl") || "", gm = u.get("gm") || "", q = u.get("q") || "", e = u.get("e") || "", x = u.get("x") || "", b = u.get("b") || "";
    if (!/^[md]$/.test(dv) || !/^(lo2|lo4|mid|hi|unk|old|light|norm)$/.test(cl) || !/^[itdw]$/.test(gm) || !/^[amu][0-4]c?$/.test(q) || !/^(1|2|6|11)$/.test(e) || !/^(rz-(gl|load|raf|err|stall)|gl-1|dead-(now|old)|f[12]-(60|120|late|none))$/.test(x + "-" + b)) return none();
    await ensureFunnel(env.DB);
    await env.DB.prepare("INSERT INTO isle_perf (day, dv, cl, gm, q, e, kind, b, n) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1) ON CONFLICT(day, dv, cl, gm, q, e, kind, b) DO UPDATE SET n = n + 1").bind(kst(), dv, cl, gm, q, e, x, b).run();
    return none();
  }
  // 2026-12-29 에잇섬 휴대폰·컴퓨터 처치 견주기: 판마다 한 번. q 칸 = 상대(p 사람·0~2 봇 단계·e 첫 판의 쉬운 봇·x 모름), e 칸 = 자동 사격(1 켬·0 끔·n 컴퓨터), kind 는 kl 처치 0~30·km 싸운 분 0~30 뒤에 자동 사격 숫자를 바꾼 차례 v(1~9)
  if (k === "ikill") {
    const dv = u.get("dv") || "", cl = u.get("cl") || "", gm = u.get("gm") || "", lv = u.get("lv") || "", af = u.get("af") || "", n = u.get("n") || "", t = u.get("t") || "", v = u.get("v") || "";
    if (!/^[md]$/.test(dv) || !/^(lo2|lo4|mid|hi|unk|old|light|norm)$/.test(cl) || !/^[itdw]$/.test(gm) || !/^[1-9]$/.test(v) || !/^[p012ex]$/.test(lv) || !/^[10n]$/.test(af) || !/^([0-9]|[12][0-9]|30)$/.test(n) || !/^([0-9]|[12][0-9]|30)$/.test(t)) return none();
    await ensureFunnel(env.DB);
    for (const [kind, b] of [["kl" + v, n], ["km" + v, t]])
      await env.DB.prepare("INSERT INTO isle_perf (day, dv, cl, gm, q, e, kind, b, n) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1) ON CONFLICT(day, dv, cl, gm, q, e, kind, b) DO UPDATE SET n = n + 1").bind(kst(), dv, cl, gm, lv, af, kind, b).run();
    return none();
  }
  // 2026-12-29 쟁반 드리프트: 한 번 들어온 동안 단계마다 한 번. dv m 휴대폰·d 컴퓨터, f n 한 판도 안 달린 기기·o 달려 본 기기, s load 열기·title 첫 화면·go 출발·drift 첫 드리프트·lap 첫 바퀴·fin 첫 완주·again 또 완주,
  // ld 첫 화면까지 걸린 초 구간, f 초당 장수 구간, j 50ms 넘게 멈칫한 장의 비율(0 1% 미만·1 5% 미만·5 그 이상)
  if (k === "jb") {
    const dv = u.get("dv") || "", f = u.get("f") || "", s = u.get("s") || "";
    if (!/^[md]$/.test(dv) || !/^[no]$/.test(f) || !/^(load|title|go|drift|lap|fin|again|ld(3|6|10|20|99)|f(0|20|30|45|55)|j[015])$/.test(s)) return none();
    await ensureFunnel(env.DB);
    await env.DB.prepare("INSERT INTO jb_step (day, dv, f, step, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT(day, dv, f, step) DO UPDATE SET n = n + 1").bind(kst(), dv, f, s).run();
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
