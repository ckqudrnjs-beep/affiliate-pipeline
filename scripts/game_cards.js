// 5락실 게임 목록 카드 그림 찍기 (2026-12-15 BK: 카드의 이모지가 'AI 슬롭' 같다 → 실제 게임 화면).
// 포스터(static/img/<slug>-poster.jpg)가 없는 게임만 여기서 게임판을 찍어 static/img/cards/<slug>.jpg 로 둔다.
// 사용: playground 를 빌드해 띄운 뒤  BASE=http://localhost:8000 node scripts/game_cards.js [slug...]
//       (anchor:'bottom' 이면 아래쪽을 남긴다. 찍은 PNG 는 static/img/cards/<slug>.png → python scripts/game_cards_jpg.py 가 960x540 JPEG 으로 바꾼다)
// 게임을 크게 고치면 그 게임만 다시 찍는다. 조리법: 열 페이지, 누를 버튼, 찍을 요소.
const { chromium } = require('playwright');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8000';
const OUT = path.join(__dirname, '..', 'playground', 'static', 'img', 'cards');
const R = {
  lasso: { click: '게임 시작', wait: 3500, el: '#nlStage' },
  numpuzzle: { go: true, el: '#np-board' },
  starcandy: { go: true, wait: 1500, drops: 16, el: '#sc-c', anchor: 'bottom' },
  spot: { el: '#sp-pics' },
  chosung: { el: '#qz' },
  majority: { el: '#box' },
  stop: { el: '#st-cv' },
  reaction: { el: '#rx' },
  pixelcard: { el: '#cardCanvas' },
};
(async () => {
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(R);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const s of want) {
    const r = R[s];
    if (!r) { console.log('조리법 없음:', s); continue; }
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    // 다수결: 서버 집계 대신 고정 숫자(찍는 브라우저 안에서만)
    await p.route('**/api/vote?**', (rt) => {
      const ids = new URL(rt.request().url()).searchParams.get('ids').split(',');
      const o = {}; ids.forEach((id, i) => { o[id] = { a: 30 + (i * 7) % 40, b: 50 }; });
      rt.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
    });
    await p.goto(`${BASE}/games/${s}.html`, { waitUntil: 'load' });
    await p.waitForTimeout(1200);
    if (r.go) await p.evaluate(() => { const b = document.querySelector('main button[id$="-go"], main button[id$="-start"]'); if (b) b.click(); });
    if (r.click) await p.evaluate((t) => { const b = [...document.querySelectorAll('main button')].find((x) => x.offsetParent && x.textContent.includes(t)); if (b) b.click(); }, r.click);
    if (r.drops) { const bx = await p.locator(r.el).first().boundingBox(); for (let i = 0; i < r.drops; i++) { await p.mouse.click(bx.x + bx.width * (0.2 + ((i * 37) % 60) / 100), bx.y + 60); await p.waitForTimeout(700); } }
    await p.waitForTimeout(r.wait || 1200);
    await p.addStyleTag({ content: '.btoast,.cheer{display:none!important}' });
    await p.locator(r.el).first().screenshot({ path: path.join(OUT, s + (r.anchor === 'bottom' ? '.b' : '') + '.png') });
    console.log('찍음', s);
    await ctx.close();
  }
  await browser.close();
})();
