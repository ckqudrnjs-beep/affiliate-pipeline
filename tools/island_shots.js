// 에잇섬(EIGHTSOME) 사진 찍기: PC 1920×1080 + 휴대폰 가로(iPhone 13) 같은 장면.
// 쓰는 법: (cd playground/static/duel-app && python3 -m http.server 8790) 띄운 뒤
//   node tools/island_shots.js [출력폴더=/tmp/island-shots] [seed=1] [pc|phone|all]
// 장면: 01 첫 화면, 02 떨어진 직후, 03 맨손 주먹(0.05/0.15/0.3초), 04 봇 5·15·40m, 05 조준, 06 쏘기(실제 입력), 07 맞은 방향, 08 탈락 직후, 09 탈락 카드
// 사진은 JPEG 품질 80. Playwright 가 전역 설치면 NODE_PATH=$(npm root -g) node tools/island_shots.js …
const { chromium, devices } = require("playwright");
const fs = require("fs");
const OUT = process.argv[2] || "/tmp/island-shots";
const SEED = +(process.argv[3] || 1);
const WHICH = process.argv[4] || "all";
const BASE = process.env.ISLAND_URL || "http://localhost:8790/island.html";
fs.mkdirSync(OUT, { recursive: true });

async function run(browser, tag, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  page.on("pageerror", e => errs.push("PAGEERR " + e.message));
  // 저장 공간 아끼기: JPEG 품질 80
  const shot = async name => { await page.screenshot({ path: `${OUT}/${tag}-${name}.jpg`, type: "jpeg", quality: 80 }); console.log(`${tag}-${name}.jpg`); };
  const ready = () => page.waitForFunction(() => window.__isle && document.getElementById("btn-start") && !document.getElementById("btn-start").disabled, null, { timeout: 120000 });
  // 컨테이너 크롬(소프트웨어 렌더)은 한 장 그리는 데 오래 걸림 → 시간 대신 '그려진 장 수'로 기다림
  const settle = async ms => { await page.waitForTimeout(ms); const f0 = await page.evaluate(() => window.__isle.frames()); await page.waitForFunction(f => window.__isle.frames() >= f + 3, f0, { timeout: 120000 }); };
  const I = (fn, ...a) => page.evaluate(fn, ...a);
  const vp = page.viewportSize();
  let cdp = null;
  // 실제 입력: PC 는 마우스 왼쪽, 휴대폰은 쏘기 버튼 터치
  const press = async () => {
    if (tag === "phone") {
      cdp = cdp || await page.context().newCDPSession(page);
      const r = await I(() => { const b = document.getElementById("tb-fire").getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r.x, y: r.y, id: 7 }] });
    } else { await page.mouse.move(vp.width / 2, vp.height / 2); await page.mouse.down(); }
  };
  const release = async () => { if (tag === "phone") await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); else await page.mouse.up(); };

  // 01 첫 화면
  await page.goto(`${BASE}?seed=${SEED}`);
  await ready(); await settle(2500); await shot("01-start");

  // 02 떨어진 직후(휴대폰: 앉기 버튼과 체력 칸이 안 겹치는지)
  await page.goto(`${BASE}?seed=${SEED}&autostart=1`);
  await ready();
  await page.waitForFunction(() => window.__isle.state().time > 0.5, null, { timeout: 60000 });
  await I(() => window.__isle.botsOff());
  await page.waitForFunction(() => window.__isle.state().time > 3, null, { timeout: 180000 });
  await settle(600); await shot("02-landed");

  // 03 맨손 주먹: 실제 입력으로 한 번 치고 0.05 / 0.15 / 0.3초
  await I(() => { window.__isle.freeze(true); window.__isle.stepInput(1 / 60); });
  await press(); await I(() => window.__isle.stepInput(1 / 60)); await release();
  await I(() => window.__isle.stepInput(2 / 60)); await settle(0); await shot("03-fist-005");
  await I(() => window.__isle.stepInput(6 / 60)); await settle(0); await shot("03-fist-015");
  await I(() => window.__isle.stepInput(9 / 60)); await settle(0); await shot("03-fist-030");
  await I(() => window.__isle.freeze(false));

  // 04 봇 5m · 15m · 40m (마을 앞 빈 땅)
  for (const d of [5, 15, 40]) {
    await I(d => {
      const s = window.__isle.state(), L = s.landmarks.find(l => l.id === "village");
      const px = L.x + 4, pz = L.z + 4, a = 0.6, bx = px - Math.sin(a) * d, bz = pz - Math.cos(a) * d;
      window.__isle.teleport(px, pz); window.__isle.give("rifle", 2);
      for (let i = 1; i <= 7; i++) window.__isle.placeBot(i, px + 200 + i * 3, pz + 200, false);
      window.__isle.placeBot(2, bx, bz, true); window.__isle.placeBot(5, bx + 1.6, bz + 0.6, true);
      window.__isle.teleport(px, pz, bx, bz);
      const p = window.__isle.state().player, b = window.__isle.botPos(2);
      window.__isle.look(window.__isle.state().player.yaw, Math.atan2(b.y + 1.0 - p.y - 1.62, d));
    }, d);
    await settle(900); await shot(`04-bot-${String(d).padStart(2, "0")}m`);
  }

  // 05 조준 화면(가늠자·가늠쇠·점, 15m 봇)
  await I(() => {
    const s = window.__isle.state(), L = s.landmarks.find(l => l.id === "village");
    const px = L.x + 4, pz = L.z + 4, a = 0.6, bx = px - Math.sin(a) * 15, bz = pz - Math.cos(a) * 15;
    window.__isle.placeBot(2, bx, bz, true); window.__isle.teleport(px, pz, bx, bz);
    const p = window.__isle.state().player, b = window.__isle.botPos(2);
    window.__isle.look(window.__isle.state().player.yaw, Math.atan2(b.y + 1.2 - p.y - 1.62, 15));
    window.__isle.aim(true);
  });
  await settle(1500); await shot("05-ads"); await I(() => window.__isle.aim(false));

  // 06 쏘기(실제 입력, 정면 12m 봇): 0.03 / 0.15초
  await I(() => {
    const s = window.__isle.state(), L = s.landmarks.find(l => l.id === "village");
    const px = L.x + 4, pz = L.z + 4, a = 0.6, bx = px - Math.sin(a) * 12, bz = pz - Math.cos(a) * 12;
    window.__isle.placeBot(2, bx, bz, true); window.__isle.teleport(px, pz, bx, bz);
    const p = window.__isle.state().player, b = window.__isle.botPos(2);
    window.__isle.look(Math.atan2(-(b.x - p.x), -(b.z - p.z)), Math.atan2(b.y + 1.25 - p.y - 1.62, 12));
    window.__isle.freeze(true); window.__isle.stepInput(1 / 60);
  });
  const hp0 = await I(() => window.__isle.botHp(2));
  await press(); const fired = await I(() => window.__isle.stepInput(1 / 60)); await release();
  await I(() => window.__isle.stepInput(1 / 60)); await settle(0); await shot("06-firing-003");
  await I(() => window.__isle.stepInput(7 / 60)); await settle(0); await shot("06-firing-015");
  const hp1 = await I(() => window.__isle.botHp(2));
  console.log(`${tag}: 실제 입력 발사 shots=${fired.shots} 봇 체력 ${hp0} → ${hp1}`);
  await I(() => window.__isle.freeze(false));

  // 07 맞은 방향 표시(오른쪽 앞 봇이 쏨)
  await I(() => { const p = window.__isle.state().player, a = p.yaw - 1.0; window.__isle.placeBot(1, p.x - Math.sin(a) * 10, p.z - Math.cos(a) * 10, true); window.__isle.hurtMe(8); });
  // 호는 0.8초짜리 화면 요소: 느린 소프트웨어 렌더에선 찍기 전에 사라지므로 복제해 0.15초 모습으로 멈춰 찍음
  await page.waitForFunction(() => { const el = document.querySelector(".hurt:not(#hurt-snap)"); if (!el) return false; const c = el.cloneNode(); c.id = "hurt-snap"; el.after(c); c.getAnimations().forEach(a => { a.currentTime = 150; a.pause(); }); return true; }, null, { timeout: 30000, polling: 50 });
  await shot("07-hurt-dir"); await I(() => { const c = document.getElementById("hurt-snap"); c && c.remove(); });

  // 08 탈락 직후 카메라 / 09 탈락 카드
  await I(() => { window.__isle.zoneTo(150); window.__isle.hurtMe(999); });
  await page.waitForFunction(() => window.__isle.deathT() > 1.3, null, { timeout: 120000 });
  await I(() => window.__isle.freeze(true)); await settle(0); await shot("08-down"); await I(() => window.__isle.freeze(false));
  await page.waitForFunction(() => !document.getElementById("result").classList.contains("hidden"), null, { timeout: 120000 });
  await settle(300); await shot("09-eliminated");

  const st = await I(() => window.__isle.state());
  console.log(`${tag}: fps≈${st.fps} errors=${errs.length}`);
  if (errs.length) console.log(errs.slice(0, 10).join("\n"));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
  if (WHICH !== "phone") await run(browser, "pc", { viewport: { width: 1920, height: 1080 } });
  if (WHICH !== "pc") await run(browser, "phone", { ...devices["iPhone 13 landscape"] });
  await browser.close();
})();
