// 에잇섬 꾸미기 보관함 점검(12/17 감독관 r1 '처음 열면 예전 색 점'): 새 페이지에서 꾸미기를 처음 한 번 열었을 때
// 카드가 실제 그림 캔버스(canvas.th.ok)이고, 예전 색 점(i.sw)이 없고, 페이지 오류가 0인지.
// 쓰는 법: playground/static/duel-app 에서 python3 -m http.server 8991 → PORT=8991 node tools/isle_locker_check.js
const { chromium } = require(process.env.PW || "/opt/node-tools/node_modules/playwright");
const PORT = process.env.PORT || 8991;
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = [];
  p.on("pageerror", e => errs.push("PE " + e.message));
  await p.addInitScript(() => { localStorage.setItem("isleProg", JSON.stringify({ v: 1, xp: 999999, eq: {} })); });
  await p.goto(`http://localhost:${PORT}/island.html?seed=1${process.env.Q || ""}`, { timeout: 180000 });
  await p.waitForFunction(() => !document.getElementById("btn-start").disabled, null, { timeout: 300000 });
  // 첫 화면 3D 준비 중에는 그리기가 화면을 잠깐 붙잡아 좌표 누르기가 시간 초과될 수 있어 단추를 바로 누른다
  await p.evaluate(() => document.getElementById("prog-badge").click());
  let r = null;
  try { await p.waitForFunction(() => document.querySelectorAll("#equip canvas.th.ok").length >= 7 && !document.getElementById("equip").classList.contains("flat"), null, { timeout: 120000 }); } catch (e) {}
  r = await p.evaluate(() => ({ ok: document.querySelectorAll("#equip canvas.th.ok").length, th: document.querySelectorAll("#equip canvas.th").length, dots: document.querySelectorAll("#equip i.sw").length, flat: document.getElementById("equip").classList.contains("flat") }));
  r.errs = errs; console.log(JSON.stringify(r));
  await b.close();
  process.exit(r.ok >= 7 && r.ok === r.th && !r.dots && !r.flat && !errs.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
