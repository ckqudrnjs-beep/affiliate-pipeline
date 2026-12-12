// 별똥별 피하기: 화면 크기가 달라도 같은 날 같은 판인지 확인 (node tools/dodge_same_board.js [주소 또는 포트], 기본 로컬 서버 8765)
const { chromium } = require('playwright');
const ARG = process.argv[2] || '8765', BASE = /^https?:/.test(ARG) ? ARG.replace(/\/$/, '') : 'http://localhost:' + ARG;
(async () => {
  const b = await chromium.launch(); const res = {};
  for (const [w, h] of [[1920, 1080], [390, 844], [360, 640], [1280, 1000]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(BASE + '/games/dodge.html#dgdebug', { waitUntil: 'networkidle' });
    await p.click('#dg-go'); await p.waitForFunction(() => window.__dg && __dg.G());
    res[w + 'x' + h] = await p.evaluate(() => { __dg.god(true); __dg.step(1); const G = __dg.G(); const seen = new Set(), log = []; let waves = [];
      while (G.t < 180) { __dg.step(1); for (const r of G.rocks) if (!seen.has(r)) { seen.add(r); log.push(r.src + ':' + r.x.toFixed(2)); } if (G.banner && !waves.includes(G.wv + G.wt)) waves.push(G.wv + G.wt); }
      return { FH: G.py + 48, n: log.length, h: log.join('|'), waves: waves.join(',') }; });
    await p.close();
  }
  const ks = Object.keys(res); for (const k of ks) console.log(k, 'FH', res[k].FH, 'rocks', res[k].n, 'same-as-first', res[k].h === res[ks[0]].h, res[k].waves);
  await b.close();
})();
