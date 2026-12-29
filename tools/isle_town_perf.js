// 에잇섬 소금장터 그리기 호출·삼각형 측정(8방향 최대, 6곳: 거리·장터·1층 방·2층 방·옥상·포구).
// 쓰는 법: playground/static/duel-app 에서 python3 -m http.server 8912 → PORT=8912 node tools/isle_town_perf.js high pc | low ph | min ph
// (12/16 감독관 r3: DIRECTION 숫자는 손으로 적지 말고 이 출력을 붙임)
const { chromium } = require(process.env.PW || "/opt/node-tools/node_modules/playwright");
const OUT = process.env.OUT || require("os").tmpdir() + "/isle_town_perf/", PORT = process.env.PORT || 8901;
require("fs").mkdirSync(OUT, { recursive: true });
const q = process.argv[2], mob = process.argv[3] === "ph", tag = process.argv[4] || "";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const vp = mob ? { width: 844, height: 390 } : { width: 1920, height: 1080 };
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, ...(mob ? { isMobile: true, hasTouch: true } : {}) });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push("PE " + e.message)); p.on("console", m => { if (m.type() === "error") errs.push("CE " + m.text()); });
  const t0 = Date.now();
  await p.goto(`http://localhost:${PORT}/island.html?map=town&seed=1&autostart=1&nodrop=1&bots=0&q=${q}`, { timeout: 180000 });
  await p.waitForFunction(() => window.__isle && __isle.state().ready, null, { timeout: 300000 });
  console.log(q, mob ? "phone" : "pc", "ready ms", Date.now() - t0);
  await p.waitForTimeout(3000);
  const sp = await p.evaluate(() => { const st = __isleCore.st(), w = st.world, T = w.town;
    const r1 = w.rooms.find(r => !r.up && Math.hypot(r.x, r.z + 20) < 80) || w.rooms[0];
    const r2 = w.rooms.find(r => r.up && Math.hypot(r.x, r.z) < 90) || w.rooms.find(r => r.up);
    const rf = T.roofs[0];
    return { street: [-80, 30, -80, -40, 0], square: [6, 14, 0, -15, 0], room1F: [r1.x, r1.z, r1.out ? r1.out[0] : r1.x + 5, r1.out ? r1.out[1] : r1.z, 0], room2F: [r2.x, r2.z, r2.out[0], r2.out[1], r2.up.fy], roof: [rf.x, rf.z, 0, -6, rf.y], quay: [-40, 104, 30, 112, 0] }; });
  const res = {};
  for (const k of Object.keys(sp)) {
    const s = sp[k]; let worst = [0, 0];
    await p.evaluate(s => { __isle.teleport(s[0], s[1], s[2], s[3]); const P = __isleCore.player(); if (s[4] > 3) { P.y = s[4]; P.vy = 0; } __isle.look(null, 0); }, s);
    await p.waitForTimeout(1500);
    for (let a = 0; a < 8; a++) { await p.evaluate(a => __isle.look(a * Math.PI / 4, 0), a); await p.waitForTimeout(450); const v = await p.evaluate(() => { const q = __isle.perf(); return [q.calls, q.triangles]; }); worst = [Math.max(worst[0], v[0]), Math.max(worst[1], v[1])]; }
    res[k] = worst;
    if (tag) { await p.evaluate(s => { __isle.teleport(s[0], s[1], s[2], s[3]); const P = __isleCore.player(); if (s[4] > 3) { P.y = s[4]; P.vy = 0; } __isle.look(null, -0.05); }, s); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + tag + "_" + k + ".jpg", type: "jpeg", quality: 70 }); }
  }
  const lv = await p.evaluate(() => { const q = __isle.perf(); return [q.lv, q.mode, q.shadow, q.post, q.pr]; });
  console.log(q, mob ? "phone" : "pc", "lv", JSON.stringify(lv), JSON.stringify(res));
  console.log("errors", errs.length, JSON.stringify(errs.slice(0, 5)));
  await b.close();
})();
