// 별똥별 피하기 비평용 고정 장면 촬영 (12/12 감독관 루프)
// node tools/dodge_shots.js <base_url> <out_dir> [skin_ch] [skin_rk]
// PC 1920x1080 + iPhone 13 세로. 같은 시드(오늘 판)·같은 순간을 같은 방법으로 찍는다.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:8765', out = process.argv[3] || 'shots';
const ch = process.argv[4] || '', rk = process.argv[5] || '';
fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(tag, ctxOpt) {
  const b = await chromium.launch();
  const ctx = await b.newContext(ctxOpt);
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  p.on('response', r => { if (r.status() >= 400 && !/googlesyndication|adfit|kakao|5raksil\.com/.test(r.url())) errs.push('HTTP' + r.status() + ' ' + r.url()); });
  await p.goto(base + '/games/dodge.html#dgdebug', { waitUntil: 'networkidle' });
  await sleep(800);
  await p.screenshot({ path: `${out}/${tag}-00-first-visit.png` });
  const t0 = Date.now();
  await p.click('#dg-go');
  await p.waitForFunction(() => window.__dg && __dg.G() && /ready|play/.test(__dg.G().mode), null, { timeout: 20000 });
  const loadMs = Date.now() - t0;
  if (ch || rk) await p.evaluate(([c, r]) => __dg.skin(c, r), [ch, rk]);
  await sleep(300);
  await p.screenshot({ path: `${out}/${tag}-01-play-start.png` });
  // 첫 입력: 키보드 오른쪽 / 휴대폰은 화면 끌기 → 0.3초 뒤
  const vp = p.viewportSize();
  if (tag === 'pc') { await p.keyboard.down('ArrowRight'); await sleep(300); await p.keyboard.up('ArrowRight'); }
  else { await p.mouse.move(vp.width / 2, vp.height * .8); await p.mouse.down(); await p.mouse.move(vp.width * .75, vp.height * .8, { steps: 6 }); await sleep(300); }
  await p.screenshot({ path: `${out}/${tag}-02-after-first-input.png` });
  if (tag !== 'pc') await p.mouse.up();
  // 진행: 봇(무적)으로 15초, 35초, 70초 장면
  await p.evaluate(() => { __dg.god(true); __dg.bot(true); });
  for (const [sec, name] of [[15.5, '03-play-15s'], [35, '04-play-35s'], [70, '05-play-70s']]) {
    await p.evaluate(s => { const G = __dg.G(); __dg.step(Math.max(0, Math.round((s - G.t) * 60))); }, sec);
    await sleep(250);
    await p.screenshot({ path: `${out}/${tag}-${name}.png` });
  }
  // 패턴 예고(다음 예고가 시작된 뒤 0.4초)
  await p.evaluate(() => { const G = __dg.G(); for (let i = 0; i < 60 * 20 && !G.warn.some(w => G.t > w.from + .4); i++) __dg.step(1); });
  await sleep(150);
  await p.screenshot({ path: `${out}/${tag}-05b-warn.png` });
  // 마지막 4초: 무적 끄고 봇도 끔 → 부딪힘까지
  await p.evaluate(() => { __dg.god(false); __dg.bot(false); });
  await p.waitForFunction(() => __dg.G().mode !== 'play', null, { timeout: 30000 }).catch(() => {});
  await sleep(150);
  await p.screenshot({ path: `${out}/${tag}-06-hit.png` });
  await p.waitForFunction(() => __dg.G().mode === 'over', null, { timeout: 20000 }).catch(() => {});
  await sleep(900);
  await p.screenshot({ path: `${out}/${tag}-07-result.png` });
  const buttons = await p.$$eval('.dg-pn:not([hidden]) button', bs => bs.map(b => ({ t: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width) })));
  // 다시 하기
  const r = await p.$('.dg-pn:not([hidden]) [data-k=r]'); if (r) await r.click();
  await sleep(600);
  await p.screenshot({ path: `${out}/${tag}-08-replay.png` });
  fs.writeFileSync(`${out}/${tag}-info.json`, JSON.stringify({ loadMs, errs: [...new Set(errs)], resultButtons: buttons }, null, 1));
  await b.close();
}

(async () => {
  await run('pc', { viewport: { width: 1920, height: 1080 } });
  await run('iphone', { ...devices['iPhone 13'] });
  console.log('done', out);
})().catch(e => { console.error(e); process.exit(1); });
