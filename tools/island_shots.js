// 에잇섬(EIGHTSOME) 사진 찍기: PC 1920×1080 + 휴대폰 가로(iPhone 13) 같은 장면.
// 쓰는 법: (cd playground/static/duel-app && python3 -m http.server 8790) 띄운 뒤
//   node tools/island_shots.js [출력폴더=/tmp/island-shots] [seed=1] [pc|phone|all]
// 장면: 01 첫 화면, 02 떨어진 직후, 03 무기 줍기, 04 교전 중 쏘는 순간, 05 밀물 경계, 06 탈락 결과, 07 1위 결과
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
  const shot = async name => { await page.screenshot({ path: `${OUT}/${tag}-${name}.png` }); console.log(`${tag}-${name}.png`); };
  const ready = () => page.waitForFunction(() => window.__isle && document.getElementById("btn-start") && !document.getElementById("btn-start").disabled, null, { timeout: 120000 });
  // 컨테이너 크롬(소프트웨어 렌더)은 한 장 그리는 데 오래 걸림 → 시간 대신 '그려진 장 수'로 기다림
  const settle = async ms => { await page.waitForTimeout(ms); const f0 = await page.evaluate(() => window.__isle.frames()); await page.waitForFunction(f => window.__isle.frames() >= f + 3, f0, { timeout: 120000 }); };
  const I = (fn, ...a) => page.evaluate(fn, ...a);

  // 01 첫 화면
  await page.goto(`${BASE}?seed=${SEED}`);
  await ready(); await settle(2500); await shot("01-start");

  // 02 떨어진 직후(하늘에서 내려와 막 닿은 순간: 근처 빛기둥 = 무기)
  await page.goto(`${BASE}?seed=${SEED}&autostart=1`);
  await ready();
  await page.waitForFunction(() => { const s = window.__isle.state(); return s.time > 0.5; }, null, { timeout: 60000 });
  await I(() => window.__isle.botsOff());
  await page.waitForFunction(() => { const p = window.__isle.state().player; return p && window.__isle.state().time > 3; }, null, { timeout: 180000 });
  await settle(600); await shot("02-landed");

  // 03 무기 줍기(받침대 앞, 줍기 안내)
  await I(() => { const w = window.__isle.nearestWeapon(); window.__isle.teleport(w.x + 4.2, w.z + 2.4, w.x, w.z); });
  await I(() => { const s = window.__isle.state(); window.__isle.look(s.player.yaw, -0.22); });
  await settle(900); await shot("03-pickup-before");
  await I(() => { const w = window.__isle.nearestWeapon(); window.__isle.teleport(w.x + 0.6, w.z + 0.4, w.x - 6, w.z - 3); window.__isle.look(window.__isle.state().player.yaw, -0.05); });
  await settle(1200); await shot("03-pickup-after");

  // 04 교전: 파도 소총, 봇 하나를 정면 12m 에 세우고 가슴에 조준을 고정한 뒤 '실제 입력'(마우스 누름/쏘기 버튼 터치)으로 쏜다.
  //   시간은 멈춰 두고 1/60초씩 진행: 쏜 순간을 0 으로 0.03 / 0.05 / 0.15 / 0.3초 장면
  await I(() => {
    const s = window.__isle.state(), L = s.landmarks.find(l => l.id === "village");
    window.__isle.botsOff();
    const px = L.x + 4, pz = L.z + 4, a = 0.6;
    window.__isle.teleport(px, pz);
    window.__isle.give("rifle", 2);
    const bx = px - Math.sin(a) * 12, bz = pz - Math.cos(a) * 12;
    window.__isle.placeBot(1, bx, bz, true);
    window.__isle.teleport(px, pz, bx, bz);
  });
  await settle(1200);
  await I(() => {
    const p = window.__isle.state().player, b = window.__isle.botPos(1);
    const by = b.y, dx = b.x - p.x, dz = b.z - p.z;
    const pitch = Math.atan2((by + 1.25) - (p.y + 1.62), Math.hypot(dx, dz));
    window.__isle.look(Math.atan2(-dx, -dz), pitch);
    window.__isle.freeze(true);
    window.__isle.stepInput(1 / 60);
  });
  const hp0 = await I(() => window.__isle.botHp(1));
  const vp = page.viewportSize();
  let cdp = null;
  if (tag === "phone") {
    cdp = await page.context().newCDPSession(page);
    const r = await page.evaluate(() => { const b = document.getElementById("tb-fire").getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r.x, y: r.y, id: 7 }] });
  } else {
    await page.mouse.move(vp.width / 2, vp.height / 2); await page.mouse.down();
  }
  const fired = await I(() => window.__isle.stepInput(1 / 60));            // 이 걸음에서 한 발
  if (cdp) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); else await page.mouse.up();
  await I(() => window.__isle.stepInput(2 / 60)); await settle(0); await shot("04-firing-003");
  await I(() => window.__isle.stepInput(1 / 60)); await settle(0); await shot("04-firing-005");
  await I(() => window.__isle.stepInput(6 / 60)); await settle(0); await shot("04-firing-015");
  await I(() => window.__isle.stepInput(9 / 60)); await settle(0); await shot("04-firing-030");
  const hp1 = await I(() => window.__isle.botHp(1));
  console.log(`${tag}: 실제 입력 발사 shots=${fired.shots} 봇 체력 ${hp0} → ${hp1}`);
  await I(() => window.__isle.freeze(false));
  // 봇 장비(조끼·배낭·머리띠) 가까이
  await I(() => { const p = window.__isle.state().player, a = window.__isle.state().player.yaw; window.__isle.placeBot(2, p.x - Math.sin(a) * 3.2, p.z - Math.cos(a) * 3.2, true); window.__isle.placeBot(1, p.x - Math.sin(a + 0.5) * 4.5, p.z - Math.cos(a + 0.5) * 4.5, false); window.__isle.look(a, -0.12); });
  await settle(800); await shot("04-bot-close");
  await I(() => window.__isle.aim(true)); await settle(700); await shot("04-ads"); await I(() => window.__isle.aim(false));

  // 05 밀물 경계(물빛 벽이 다가오는 모습)
  await I(() => {
    const z = window.__isle.state().zone;
    window.__isle.zoneTo(45);
    const a = 1.1, x = z.x + Math.cos(a) * 33, zz = z.z + Math.sin(a) * 33;
    window.__isle.teleport(x, zz, z.x + Math.cos(a) * 80, z.z + Math.sin(a) * 80);
    window.__isle.look(window.__isle.state().player.yaw, 0.05);
  });
  await settle(1200); await shot("05-tide-wall");
  await I(() => { const z = window.__isle.state().zone, a = 1.1; window.__isle.teleport(z.x + Math.cos(a) * 52, z.z + Math.sin(a) * 52, z.x, z.z); });
  await settle(1500); await shot("05-tide-outside");

  // 06 탈락 결과
  await I(() => { window.__isle.zoneTo(150); window.__isle.placeBot(1, window.__isle.state().player.x + 9, window.__isle.state().player.z + 5, true); window.__isle.hurtMe(999); });
  await page.waitForFunction(() => window.__isle.deathT() > 1.3, null, { timeout: 120000 });
  await I(() => window.__isle.freeze(true)); await settle(0); await shot("06-down"); await I(() => window.__isle.freeze(false));
  await page.waitForFunction(() => !document.getElementById("result").classList.contains("hidden"), null, { timeout: 120000 });
  await settle(300); await shot("06-eliminated");

  // 07 1위 결과
  await I(s => { window.__isle.restart(s); }, SEED + 1);
  await page.waitForFunction(() => window.__isle.state().time > 0.3, null, { timeout: 60000 });
  await I(() => window.__isle.killAllBut(1));
  await page.waitForFunction(() => !document.getElementById("result").classList.contains("hidden"), null, { timeout: 120000 });
  await settle(300); await shot("07-winner");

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
