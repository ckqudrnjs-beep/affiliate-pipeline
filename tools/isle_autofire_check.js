// 에잇섬 휴대폰 자동 사격 점검(12/27 BK '테스터가 휴대폰 자동사격이 좋지 않다고 한다, 움직임이 빨라서 그런가'):
// 휴대폰 흉내로 실제 시간으로 돌리며 본다(화면 그리기는 꺼서 느린 시험 기기에서도 초당 그림 수가 나오게).
//   1) 단발 총(참새)도 조준점이 몸에 머무는 동안 이어 쏘는지(전엔 처음 닿을 때 한 발뿐)
//   2) 연발 총(파도)은 그대로 이어 쏘는지
//   3) 섬광탄에 눈이 부신 동안은 저절로 안 쏘는지
//   5) 저격총은 조준경을 켰을 때만 저절로 쏘는지(10m 밖)
//   6) 투척물을 쥔 동안 총이 안 나가고 조준이 안 끌려가는지 · 적을 겨눈 채 저격총으로 바꾸면 곧 첫 발 · 쏘기 단추를 누르고 있어도 단발 총이 이어 쏘는지(12/28 시험관)
//   4) 옆으로 걷는 상대를 조준이 따라가는지(따라가기 보정을 끄면 안 따라감)
//   7) 조준점이 몸을 0.1초 스치면 안 나가고, 머물면 0.15초(저격총도, 1/1) 뒤에 첫 발(12/29 BK '폰에서 자동조준이 너무 게임을 쉽게 하는것 아닐까?')
// 쓰는 법: playground/static/duel-app 에서 python3 -m http.server 8991 → PORT=8991 node tools/isle_autofire_check.js
const { chromium } = require(process.env.PW || "/opt/node-tools/node_modules/playwright");
const PORT = process.env.PORT || 8991;
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const c = await b.newContext({ viewport: { width: 740, height: 340 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
  const p = await c.newPage(), errs = [];
  p.on("pageerror", e => errs.push("PE " + e.message.slice(0, 200)));
  await p.addInitScript(() => { Element.prototype.requestPointerLock = () => {}; sessionStorage.isleRz = "[9e15,9e15,9e15,9e15]"; });
  await p.route("**/api/**", r => r.abort());
  await p.goto(`http://localhost:${PORT}/island.html?autostart=1&mode=solo&seed=5&q=min&v=day`, { timeout: 180000 });
  await p.waitForFunction(() => window.__isle && __isle.state().ready && __isleCore.st().time > 0.3, null, { timeout: 300000 });
  const r = await p.evaluate(async () => {
    __isle.botsOff(); __isle.freeze(true);
    const S = ISLE_SIM, st = __isleCore.st(), q = st.fighters[0], t = st.fighters[1], out = {};
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 2; i < st.fighters.length; i++) { const f = st.fighters[i]; f.x = q.x + 60 + i * 3; f.z = q.z + 60; f.y = S.groundAt(st.world, f.x, f.z, 99); }   // 나머지는 멀리
    let best = 0, by = 0;   // 12m 넘게 트인 쪽
    for (let k = 0; k < 96; k++) { const a = k * Math.PI / 48; let d = 60;
      for (const h of [0.6, 1.6]) { const r = S.castRay(st, q.x, q.y + h, q.z, -Math.sin(a), 0, -Math.cos(a), 60, 0, false); d = Math.min(d, r && r.hit ? r.t : 60); }
      if (d > best) { best = d; by = a; } }
    out.best = +best.toFixed(1);
    let D = 10; const home = [q.x, q.z];
    let side = 0, blind = false, keepAim = true, shots = 0, lastMag = -1;
    const aim = () => { const dy = t.y + 1.1 - (q.y + 1.62); __isle.look(by, Math.atan2(dy, D)); };
    const hold = () => {   // 과녁은 늘 살아 있고(체력 채움) 정한 자리에, 나는 제자리에
      q.x = home[0]; q.z = home[1]; q.vx = q.vz = 0; q.hp = 100;
      t.x = home[0] - Math.sin(by) * D + Math.cos(by) * side; t.z = home[1] - Math.cos(by) * D - Math.sin(by) * side; t.y = S.groundAt(st.world, t.x, t.z, q.y + 6);
      t.hp = 100; t.armor = 0; t.alive = true; t.downed = false; t.onGround = true; t.fallT = 0; t.vx = t.vz = 0;
      if (blind) q.blindT = 2;
      if (keepAim) aim();
      const sl = q.slots[q.cur], m = sl ? sl.mag : -1; if (lastMag >= 0 && m >= 0 && m < lastMag) shots += lastMag - m; lastMag = m;
    };
    const iv = setInterval(hold, 8);
    const run = async (w, ms) => { __isle.give(w); const sl = q.slots[q.cur]; sl.mag = S.WEAPONS[w].mag; lastMag = sl.mag; await sleep(700); shots = 0; lastMag = q.slots[q.cur].mag; const t0 = performance.now(); let n = 0;
      await new Promise(res => { const f = () => { n++; performance.now() - t0 < ms ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
      return [shots, Math.round(n * 1000 / ms)]; };
    hold(); __isle.tp(home[0], home[1], by, 0); __isle.stepInput(0.05); __isle.stepInput(0.05);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));   // 과녁이 한 번 화면에 그려진 뒤
    __isle.draw(false); __isle.freeze(false);   // 그리기는 끄고(시험 기기는 그림이 느림) 조작·판정만 실제 시간으로
    out.pistol = await run("pistol", 2000);          // [발 수, 초당 그림 수]
    out.rifle = await run("rifle", 1200);
    { keepAim = false; const off = () => __isle.look(by + 0.5, 0), on = () => aim();   // 첫 발 늦춤: 벗어나 있다가 겨눔
      const first = async (w, sc) => { __isle.give(w); __isle.aim(sc); off(); await sleep(1100); q.slots[q.cur].mag = lastMag = 5; shots = 0; const t0 = performance.now(); let at = 0; while (performance.now() - t0 < 900 && !at) { on(); await sleep(4); if (shots) at = performance.now() - t0; } off(); return Math.round(at); };
      out.firstRifle = await first("rifle", false); D = 11.5; out.firstSniper = await first("sniper", true); __isle.aim(false); D = 10;
      __isle.give("rifle"); off(); await sleep(1100); shots = 0; lastMag = q.slots[q.cur].mag; { const t0 = performance.now(); while (performance.now() - t0 < 100) { on(); await sleep(4); } } off(); await sleep(300); out.skim = shots; keepAim = true; }
    D = 11.5; out.sniperHip = await run("sniper", 1800); __isle.aim(true); out.sniperScope = await run("sniper", 3600); __isle.aim(false); D = 10; await sleep(300);   // 저격총: 조준경 없이 / 켜고
    blind = true; out.blind = await run("pistol", 1500); blind = false; q.blindT = 0; await sleep(400);
    // 따라가기: 조준은 그대로 두고 과녁을 옆으로 초속 5m. 0.5초 동안 조준이 돌아간 각(과녁이 간 쪽이 +)
    const follow = async k => { __isle.track(k); side = 0; keepAim = true; __isle.give("rifle"); q.slots[q.cur].mag = 30; await sleep(600); keepAim = false; const y0 = __isle.look()[0], t0 = performance.now();
      await new Promise(res => { const f = () => { const e = (performance.now() - t0) / 1000; side = 5 * e; e < 0.5 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
      const y1 = __isle.look()[0]; let d = y1 - y0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const want = Math.atan2(side, D); side = 0; return [+(-d).toFixed(4), +want.toFixed(4)]; };   // 과녁이 오른쪽(+cos by 쪽)으로 가면 yaw 는 줄어듦
    out.follow = await follow(0.65); out.noFollow = await follow(0); __isle.track(0.65);
    // 12/28 시험관이 찾은 셋
    keepAim = true; side = 0;
    const T = (id, ty) => { const el = document.getElementById(id), r = el.getBoundingClientRect(), o = new Touch({ identifier: 7, target: el, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }), L = ty === "touchend" ? [] : [o];
      el.dispatchEvent(new TouchEvent(ty, { bubbles: true, cancelable: true, touches: L, targetTouches: L, changedTouches: [o] })); };
    const full = async ms => { q.slots[q.cur].mag = lastMag = S.WEAPONS[q.slots[q.cur].w].mag; await sleep(30); shots = 0; await sleep(ms); return shots; };
    __isle.give("pistol"); q.frags = 2; await sleep(700); T("tb-frag", "touchstart"); await sleep(150); out.nadeShots = await full(1200);
    keepAim = false; { const y0 = __isle.look()[0], t0 = performance.now(); while (performance.now() - t0 < 500) { side = 5 * (performance.now() - t0) / 1000; await sleep(12); } out.nadeDrift = +(__isle.look()[0] - y0).toFixed(4); } side = 0; keepAim = true;
    T("tb-fragx", "touchstart"); T("tb-frag", "touchend"); await sleep(300);
    T("tb-fire", "touchstart"); await sleep(120); out.heldShots = await full(1800); T("tb-fire", "touchend"); await sleep(300);
    q.slots[0] = { w: "shotgun", tier: 0, mag: 5 }; q.slots[1] = { w: "pistol", tier: 0, mag: 12 }; q.cur = 1; await sleep(700);   // 산탄총: 조준경 없이도 저절로 쏘는 느린 단발 총
    { const t0 = performance.now(); T("tb-swap", "touchstart"); T("tb-swap", "touchend"); while (!(q.cur === 0 && q.slots[0].mag < 5) && performance.now() - t0 < 3000) await sleep(5); out.swapMs = Math.round(performance.now() - t0); }
    clearInterval(iv);
    return out;
  });
  const bad = [], fps = r.pistol[1];
  if (!(r.best > 12)) bad.push("트인 자리 없음 " + r.best);
  if (!(r.pistol[0] >= 5)) bad.push(`단발 총 자동 사격 2초에 ${r.pistol[0]}발`);
  if (!(r.rifle[0] >= 6)) bad.push(`연발 총 자동 사격 1.2초에 ${r.rifle[0]}발`);
  if (r.skim !== 0) bad.push(`0.1초 스쳤는데 ${r.skim}발`);
  if (!(r.firstRifle >= 150 && r.firstRifle < 420)) bad.push(`머문 뒤 첫 발 ${r.firstRifle}ms`);
  if (!(r.firstSniper >= 150 && r.firstSniper < 420)) bad.push(`저격총 첫 발 ${r.firstSniper}ms`);
  if (r.sniperHip[0] !== 0) bad.push(`조준경을 안 켠 저격총이 11m 에서 저절로 ${r.sniperHip[0]}발`);
  if (!(r.sniperScope[0] >= 2)) bad.push(`조준경을 켠 저격총 자동 사격 3.6초에 ${r.sniperScope[0]}발`);
  if (r.nadeShots !== 0 || Math.abs(r.nadeDrift) > 0.005) bad.push(`투척물을 쥔 동안 ${r.nadeShots}발, 조준 ${r.nadeDrift} rad`);
  if (!(r.heldShots >= 4)) bad.push(`쏘기 단추를 누르고 있으면 1.8초에 ${r.heldShots}발`);
  if (!(r.swapMs < 750)) bad.push(`총을 바꾸고 첫 발까지 ${r.swapMs}ms`);
  if (r.blind[0] !== 0) bad.push(`눈이 부신 동안 ${r.blind[0]}발`);
  if (fps >= 12) {   // 따라가기는 두 그림 사이가 0.12초 안일 때만 이어짐(느린 시험 기기에서는 재지 않음)
    if (!(r.follow[0] > 0.035)) bad.push(`따라가기 ${r.follow[0]} rad (과녁은 ${r.follow[1]})`);
    if (!(Math.abs(r.noFollow[0]) < 0.012)) bad.push(`따라가기를 껐는데 ${r.noFollow[0]} rad`);
    if (!(r.follow[0] < r.follow[1])) bad.push(`따라가기가 과녁보다 앞섬 ${r.follow[0]} > ${r.follow[1]}`);
  } else r.note = "초당 그림 수가 낮아 따라가기는 재지 않음";
  r.errs = errs; r.bad = bad; console.log(JSON.stringify(r));
  await b.close();
  process.exit(!bad.length && !errs.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
