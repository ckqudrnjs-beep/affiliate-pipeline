// 게임 비평가용 공통 사진기 (docs/GAME_QUALITY.md 8장, .claude/agents/game-critic.md).
// 매 라운드 비평가가 Playwright 스크립트를 새로 짜느라 도구 호출을 쓰지 않도록, 기본 사진 세트를 한 번에 찍는다.
//
//   node tools/game_shots.js <게임 주소> <저장 폴더> [--press " "] [--taps 8] [--gap 900] [--hold 4000] [--start "#tw-go"]
//
// PC 1920×1080 과 휴대폰(iPhone 13) 각각 새 브라우저(첫 방문 상태)로:
//  land.png(첫 화면) → 시작(--start 버튼 클릭, 없으면 --press 키/탭) → 입력 --taps 번을 --gap ms 간격으로,
//  입력마다 직후 0.05·0.15·0.3초 사진 → 마지막 입력 뒤 --hold ms 동안 0.3초마다 사진(게임 끝 화면·알림 확인).
//  console.json 에 페이지 오류·콘솔 오류(광고·/api 는 'env' 로 따로 표시).
// 실제 판의 타이밍 판단(퍼펙트 노리기 등)은 비평가가 이 사진을 본 뒤 따로 한다. 이 도구는 기본 세트일 뿐.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');

function args(argv) {
  const o = { url: argv[2], out: argv[3], press: ' ', taps: 8, gap: 900, hold: 4000, start: '' };
  for (let i = 4; i < argv.length; i += 2) {
    const k = argv[i].replace(/^--/, ''), v = argv[i + 1];
    o[k] = ['taps', 'gap', 'hold'].includes(k) ? +v : v;
  }
  if (!o.url || !o.out) { console.error('쓰는 법: node tools/game_shots.js <주소> <폴더> [--press " "] [--taps 8] [--gap 900] [--hold 4000] [--start 선택자]'); process.exit(2); }
  return o;
}

async function one(browser, name, ctxOpt, o) {
  const dir = path.join(o.out, name); fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext(ctxOpt), page = await ctx.newPage(), log = [];
  const env = s => /googlesyndication|adsbygoogle|\/api\/|ERR_TUNNEL|ERR_PROXY|net::ERR/.test(s);
  page.on('pageerror', e => log.push({ kind: 'pageerror', env: false, text: String(e.message || e) }));
  page.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) log.push({ kind: 'console', env: env(m.text()), text: m.text() }); });
  page.on('response', r => { if (r.status() >= 400) log.push({ kind: 'http' + r.status(), env: env(r.url()), text: r.url() }); });
  page.on('requestfailed', r => log.push({ kind: 'requestfailed', env: env(r.url()), text: r.url() }));
  await page.goto(o.url, { waitUntil: 'load' }); await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(dir, 'land.png') });
  const mobile = !!ctxOpt.hasTouch;
  const input = async () => {
    if (mobile) { const vp = page.viewportSize(); await page.touchscreen.tap(vp.width / 2, vp.height * 0.6); }
    else await page.keyboard.press(o.press === ' ' ? 'Space' : o.press);
  };
  if (o.start && await page.$(o.start)) await page.click(o.start); else await input();
  await page.waitForTimeout(700); await page.screenshot({ path: path.join(dir, 'start.png') });
  for (let i = 1; i <= o.taps; i++) {
    await page.waitForTimeout(Math.max(0, o.gap - 500));
    await input();
    for (const ms of [50, 150, 300]) { await page.waitForTimeout(ms === 50 ? 50 : ms === 150 ? 100 : 150); await page.screenshot({ path: path.join(dir, `t${String(i).padStart(2, '0')}_${ms}.png`) }); }
  }
  for (let t = 300; t <= o.hold; t += 300) { await page.waitForTimeout(300); await page.screenshot({ path: path.join(dir, `end_${String(t).padStart(4, '0')}.png`) }); }
  fs.writeFileSync(path.join(dir, 'console.json'), JSON.stringify({ gameErrors: log.filter(x => !x.env), envErrors: log.filter(x => x.env).length, all: log }, null, 1));
  await ctx.close();
  return { name, dir, gameErrors: log.filter(x => !x.env).length };
}

(async () => {
  const o = args(process.argv);
  const browser = await chromium.launch();
  const res = [];
  res.push(await one(browser, 'pc', { viewport: { width: 1920, height: 1080 } }, o));
  res.push(await one(browser, 'phone', { ...devices['iPhone 13'] }, o));
  await browser.close();
  console.log(JSON.stringify(res));
})();
