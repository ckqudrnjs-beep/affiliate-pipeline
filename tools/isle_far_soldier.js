// 에잇섬 먼 병사 점검(12/27 BK '상대방이 사람 과녁 모양처럼 움직이던데'): 약한 휴대폰(화질 4단계)에서
// 18m 밖 병사가 통 모양이 아니라 가벼운 병사로 그려지는지, 통은 100m 밖에서만 쓰는지, 먼 총이 한 덩이인지,
// 조준경으로 당겨 보면 자세한 모습으로 바뀌고 떼면 돌아오는지 본다.
// 쓰는 법: playground/static/duel-app 에서 python3 -m http.server 8991 → PORT=8991 node tools/isle_far_soldier.js
//   MODE='solo&seed=7' 처럼 다른 씨앗도 볼 수 있음(시야가 짧으면 거리를 줄여서 세움). 팀 판은 같은 편 표시 조각이 덩이 수에 섞여 이 검사와 맞지 않음
const { chromium } = require(process.env.PW || "/opt/node-tools/node_modules/playwright");
const PORT = process.env.PORT || 8991, MODE = process.env.MODE || "solo&seed=5";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const c = await b.newContext({ viewport: { width: 740, height: 340 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
  const p = await c.newPage(), errs = [];
  p.on("pageerror", e => errs.push("PE " + e.message.slice(0, 200)));
  await p.addInitScript(() => { Element.prototype.requestPointerLock = () => {}; sessionStorage.isleRz = "[9e15,9e15,9e15,9e15]"; });
  await p.route("**/api/**", r => r.abort());
  await p.goto(`http://localhost:${PORT}/island.html?autostart=1&mode=${MODE}&q=low&v=day`, { timeout: 180000 });
  await p.waitForFunction(() => window.__isle && __isle.state().ready && __isleCore.st().time > 0.3, null, { timeout: 300000 });
  const r = await p.evaluate(async () => {
    __isle.botsOff(); __isle.freeze(true); __isle.setQuality(4);
    const S = ISLE_SIM, st = __isleCore.st(), q = st.fighters[0], out = {};
    const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const step = async n => { for (let j = 0; j < n; j++) __isle.stepInput(0.05); await raf(); };
    const bots = () => __isle.perf().bots.split(" ").map(s => s.split("/").map(Number));   // 병사마다 [덩이 수, 그림자 수, 세모 수]
    let best = 0, by = 0;   // 가장 멀리 트인 쪽
    for (let k = 0; k < 96; k++) { const a = k * Math.PI / 48; let d = 140;
      for (const h of [0.6, 1.6]) { const r = S.castRay(st, q.x, q.y + h, q.z, -Math.sin(a), 0, -Math.cos(a), 140, 0, false); d = Math.min(d, r && r.hit ? r.t : 140); }
      if (d > best) { best = d; by = a; } }
    const put = D => { for (let i = 1; i < 8; i++) { const f = st.fighters[i], d = D[i - 1], o = (i - 4) * 0.05 * d;
      f.x = q.x - Math.sin(by) * d + Math.cos(by) * o; f.z = q.z - Math.cos(by) * d - Math.sin(by) * o; f.y = S.groundAt(st.world, f.x, f.z, q.y + 6); f.hp = 100; f.alive = true; f.downed = false; f.onGround = true; f.fallT = 0; f.vx = f.vz = 0; } };
    put([3, 4, 5, 6, 7, 8, 9]); __isle.tp(q.x, q.z, by, 0); await step(2);   // 한 번 화면에 들어와야 그려지기 시작함
    const k = Math.min(1, (best - 2) / 110), D = [20, 30, 45, 60, 80, 95, 110].map(v => +(v * k).toFixed(1));
    out.D = D; put(D); __isle.giveBot(2, "rifle"); __isle.giveBot(5, "lmg"); await step(3);
    out.eye = bots(); out.calls = __isle.perf().calls; out.guns = __isle.drawCount().bots;
    __isle.giveBot(5, "sniper"); await step(3); out.swap = bots();   // 먼 채로 총을 바꿔도 한 덩이
    __isle.give("sniper"); await step(8); __isle.aim(true); await step(30); out.scope = bots(); out.fov = +__isle.cam().fov.toFixed(1);
    __isle.aim(false); await step(30); out.back = bots(); out.fov0 = +__isle.cam().fov.toFixed(1);
    return out;
  });
  const bad = [], zm = Math.tan(r.fov0 * Math.PI / 360) / Math.tan(r.fov * Math.PI / 360);
  const kind = t => t[2] < 400 ? "tube" : t[2] < 4500 && t[1] === 0 ? "light" : "full";
  r.D.forEach((d, i) => {
    const want = d > 101 ? "tube" : d > 19 && d < 99 ? "light" : null, armed = i === 1 || i === 4;
    for (const [nm, a] of [["eye", r.eye], ["swap", r.swap], ["back", r.back]]) {
      if (want && kind(a[i]) !== want) bad.push(`${nm} ${d}m: ${a[i].join("/")} (바란 것 ${want})`);
      if (want === "light" && a[i][0] > (armed ? 3 : 2)) bad.push(`${nm} ${d}m: 덩이 ${a[i][0]}개`);
    }
    const de = d / zm, ws = de < 16 ? "full" : de > 19 && de < 99 ? "light" : null;   // 조준경: 배율로 나눈 거리로 단계를 정함
    if (ws && kind(r.scope[i]) !== ws) bad.push(`scope ${d}m(보이는 거리 ${de.toFixed(0)}m): ${r.scope[i].join("/")} (바란 것 ${ws})`);
  });
  if (!(zm > 3)) bad.push("조준경 배율 " + zm.toFixed(1));
  if (!r.guns.length || r.guns.some(g => !/:1$/.test(g))) bad.push("먼 총 덩이 " + JSON.stringify(r.guns));
  r.zoom = +zm.toFixed(2); r.errs = errs; r.bad = bad; console.log(JSON.stringify(r));
  await b.close();
  process.exit(!bad.length && !errs.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
