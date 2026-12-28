// 표지 그림 다시 찍기: 지금 게임의 첫 화면(글과 인형만)을 1280×720 으로 찍어 static/img/dollshop-poster.jpg 를 바꾼다.
// posters.py 는 이 그림을 다시 찍기만 하므로, 인형·주인·가게 모습이 바뀌면 이것부터 돌린 뒤 posters.py 를 돌린다(12/28 감독관: 옛 주인이 표지에 남아 있었음).
// node tools/dollshop/poster_shot.js [http://localhost:8794] [기다릴 ms]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const base = process.argv[2] || 'http://localhost:8794', wait = +(process.argv[3] || 9000), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })).newPage(); await p.goto(base + '/dollshop-app/index.html');
  await p.waitForFunction(() => document.getElementById('load') === null, { timeout: 90000 });
  await p.addStyleTag({ content: '#title .go,#title #daily,#title #today,#title .trow,#title button{visibility:hidden!important}' }); await p.waitForTimeout(wait);
  const out = process.argv[4] || path.join(__dirname, '../../playground/static/img/dollshop-poster.jpg');
  await p.screenshot({ path: out, type: 'jpeg', quality: 88, scale: 'css' }); console.log(out); await b.close();
})();
