// 네온 레이드 비평용 고정 장면 촬영 (12/12 감독관 루프)
// node tools/raid_shots.js <base_url> <out_dir>
// PC 1920x1080 + iPhone 13 (첫 방문은 세로, 게임은 가로). 같은 순간을 같은 방법으로 찍는다.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:8765', out = process.argv[3] || 'shots';
fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(tag, ctxOpt, landscape) {
  const b = await chromium.launch();
  const ctx = await b.newContext(ctxOpt);
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text() + ' @' + (m.location().url||'')); });
  p.on('requestfailed', r => { if (!/googlesyndication|googletagmanager|adfit|kakao|google-analytics/.test(r.url())) errs.push('REQFAIL ' + r.url()); });
  p.on('response', r => { if (r.status() >= 400) errs.push('HTTP' + r.status() + ' ' + r.url()); });
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await p.goto(base + '/games/raid.html#nrdebug', { waitUntil: 'networkidle' });
  await sleep(800);
  await p.screenshot({ path: `${out}/${tag}-00-first-visit.png` });
  if (landscape) { const v = ctxOpt.viewport; await p.setViewportSize({ width: v.height, height: v.width }); await sleep(400); }
  // 실제 사용자 경로: 시작 버튼 클릭 → 로비
  await p.click('#nr-go');
  await p.waitForFunction(() => window.__nr || document.querySelector('.nr-pn:not([hidden])'), null, { timeout: 30000 });
  await sleep(1200);
  await p.screenshot({ path: `${out}/${tag}-01-lobby.png` });
  // 출발 버튼 클릭(실제 버튼)
  const t0 = Date.now();
  await p.click('.nr-go[data-go]');
  await p.waitForFunction(() => window.__nr && __nr.G() && __nr.G().mode, null, { timeout: 60000 });
  const loadMs = Date.now() - t0;
  await sleep(500);
  await p.screenshot({ path: `${out}/${tag}-02-play-start.png` });
  // 첫 입력: 공격 키 / 오른쪽 이동 → 0.3초 뒤
  if (!landscape) { await p.keyboard.down('ArrowRight'); await sleep(250); await p.keyboard.up('ArrowRight'); await p.keyboard.press('z'); }
  else { await p.evaluate(() => { const g = __nr.G(); g.bot = true; }); }
  await sleep(300);
  await p.screenshot({ path: `${out}/${tag}-03-after-first-input.png` });
  // 봇 전투 중
  await p.evaluate(() => { __nr.bot(true); __nr.god(true); });
  await sleep(6000);
  await p.screenshot({ path: `${out}/${tag}-04-combat.png` });
  // 방 정리 후 보상/평가
  await p.waitForFunction(() => { const g = __nr.G(); return g && (g.room >= 1 || g.mode !== 'play'); }, null, { timeout: 60000 }).catch(() => {});
  await sleep(700);
  await p.screenshot({ path: `${out}/${tag}-05-progress.png` });
  // 보스 방
  await p.evaluate(() => __nr.room(4)).catch(() => {});
  await sleep(4000);
  await p.screenshot({ path: `${out}/${tag}-06-boss.png` });
  await sleep(4000);
  await p.screenshot({ path: `${out}/${tag}-07-boss-fight.png` });
  // 게임 오버(마지막 4초 → 결과)
  await p.evaluate(() => { __nr.god(false); __nr.bot(false); const g = __nr.G(); g.P.hp = 1; });
  await p.evaluate(() => { const g = __nr.G(); g.P.inv = 0; for (const e of g.en) if (!e.dead) { e.x = g.P.x + 30; } });
  await p.waitForFunction(() => { const g = __nr.G(); return g && g.mode === 'dying'; }, null, { timeout: 20000 }).catch(() => {});
  await p.screenshot({ path: `${out}/${tag}-08-dying.png` });
  await p.waitForFunction(() => { const g = __nr.G(); return g && g.mode === 'over'; }, null, { timeout: 20000 }).catch(() => {});
  await sleep(1500);
  await p.screenshot({ path: `${out}/${tag}-09-result.png` });
  // 다시 하기
  const again = await p.$('.nr-pn:not([hidden]) button');
  fs.writeFileSync(`${out}/${tag}-info.json`, JSON.stringify({ loadMs, errs: [...new Set(errs)], resultButtons: await p.$$eval('.nr-pn:not([hidden]) button', bs => bs.map(b => b.textContent.trim())) }, null, 1));
  await b.close();
}

(async () => {
  await run('pc', { viewport: { width: 1920, height: 1080 } }, false);
  const ip = devices['iPhone 13'];
  await run('iphone', { ...ip }, true);
  console.log('done', out);
})().catch(e => { console.error(e); process.exit(1); });
