// 5락실 게임 블라인드 비평용 화면 여러 장 (2026-12-17 BK 'API 크레딧 1~3번 먼저' — 2번 게임 전체 비평).
// 게임 코드는 건드리지 않는다. meta.json 의 "poster" 조리법(run)이 있으면 그대로 시작하고, 없으면 시작 버튼만 누른다.
// 입력은 주지 않는다(가만히 둔 화면). 그래서 액션 게임은 금방 끝난 화면이 찍힐 수 있다 → 비평 지시문에 적어 둠.
// 사용: node scripts/game_shots.js <사이트 주소> <출력 폴더> <slug> [slug…]
// 출력: <출력 폴더>/<slug>/{pc-0,pc-1,pc-2,phone-0,phone-1}.png  (pc 1280x720, phone 390x844)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [, , BASE = 'http://localhost:8765', OUT = 'shots', ...SLUGS] = process.argv;
const GAMES = path.join(__dirname, '..', 'playground', 'games');
const LAUNCH_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio'];
const HELPERS = `(() => {
  window.nrTester = async () => true;   // 테스터 전용 게임도 이 브라우저 안에서만 열리게
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = fn(); if (v) return v; } catch (e) {} await sleep(100); } throw new Error('시간 초과'); };
  const go = async () => {
    const b = document.querySelector('main button[id$="-go"], main button[id$="-start"]');
    if (b) b.click();
    await sleep(300);
  };
  window.P = { sleep, until, go };
})();`;

async function shootSet(browser, slug, phone) {
  const meta = JSON.parse(fs.readFileSync(path.join(GAMES, slug, 'meta.json'), 'utf8'));
  const R = meta.poster || {};
  const ctx = await browser.newContext(phone
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }
    : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(HELPERS);
  await page.goto(`${BASE}${R.page || `/games/${slug}.html`}${R.hash || ''}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(1500);
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  const tag = phone ? 'phone' : 'pc';
  await page.screenshot({ path: path.join(dir, `${tag}-0.png`), timeout: 90000 });   // 첫 화면(시작 전)
  try {
    await Promise.race([page.evaluate(`(async () => { ${R.run || 'await P.go();'} })()`), page.waitForTimeout(30000)]);
  } catch (e) { errs.push('시작 실패: ' + e.message); }
  const waits = phone ? [6000] : [3000, 12000];
  for (let i = 0; i < waits.length; i++) {
    await page.waitForTimeout(i ? waits[i] - waits[i - 1] : waits[i]);
    await page.screenshot({ path: path.join(dir, `${tag}-${i + 1}.png`), timeout: 90000 });
  }
  fs.writeFileSync(path.join(dir, `${tag}-errors.txt`), errs.slice(0, 5).join('\n'));
  await ctx.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  for (const s of SLUGS) {
    for (const phone of [false, true]) {
      const browser = await chromium.launch({ args: LAUNCH_ARGS });
      let to;
      try {
        await Promise.race([shootSet(browser, s, phone), new Promise((_, no) => { to = setTimeout(() => no(new Error('4분 넘음')), 240000); })]);
        console.log('찍음', s, phone ? 'phone' : 'pc');
      } catch (e) { bad++; console.error('실패', s, phone ? 'phone' : 'pc', e.message); }
      clearTimeout(to);
      await browser.close().catch(() => {});
    }
  }
  console.log(`끝 (실패 ${bad})`);
  process.exit(0);   // 일부 실패해도 찍힌 게임은 비평한다
})();
