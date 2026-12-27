// 에잇섬(EIGHTSOME) 사진 찍기: PC 1920×1080 + 휴대폰 가로(iPhone 13) 같은 장면.
// 쓰는 법: (cd playground/static/duel-app && python3 -m http.server 8790) 띄운 뒤
//   node tools/island_shots.js [출력폴더=/tmp/island-shots] [seed=1] [pc|phone|all]
// 장면: 01 첫 화면, 02 떨어진 직후, 03 맨손 주먹(0.05/0.15/0.3초), 04 봇 5·15·40m, 05 조준, 06 쏘기(실제 입력), 07 맞은 방향, 08 탈락 직후, 09 탈락 카드
//       10 총 6종 1인칭 이어 붙임, 11 조준(파도), 16 바닥에 놓인 총 6종, 12 총 든 봇 5m(빛·그림자·이름표), 13 줍는 물건 3m, 14 밀물, 15 1위 화면
// SCENES=guns 면 01·10·11·16·12 만
// SCENES=new 면 10~15 만(01 첫 화면 포함), SCENES=old 면 01~09 만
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

  const ONLY = process.env.SCENES || "all";
  // 01 첫 화면
  await page.goto(`${BASE}?seed=${SEED}`);
  await ready(); await settle(2500); await shot("01-start");
  if (ONLY !== "old") await newScenes(page, tag, shot, settle, ready, I);
  if (ONLY === "new" || ONLY === "guns") { console.log(`${tag}: errors=${errs.length}`); if (errs.length) console.log(errs.slice(0, 10).join("\n")); await ctx.close(); return; }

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

// 10~15: 새 장면들
async function newScenes(page, tag, shot, settle, ready, I) {
  const fresh = async () => {
    await page.goto(`${BASE}?seed=${SEED}&autostart=1`); await ready();
    await page.waitForFunction(() => { try { const s = window.__isle.state(); return s.ready !== false && s.time > 0.5; } catch (e) { return false; } }, null, { timeout: 60000 });   // 옛 빌드(ready 없음)에서도
    await I(() => window.__isle.botsOff());
    await page.waitForFunction(() => window.__isle.state().time > 3, null, { timeout: 180000 });
  };
  const village = () => I(() => { const s = window.__isle.state(), L = s.landmarks.find(l => l.id === "village"); for (let i = 1; i <= 7; i++) window.__isle.placeBot(i, L.x + 200 + i * 3, L.z + 200, false); return { px: L.x + 4, pz: L.z + 4 }; });
  await fresh();
  const V = await village();
  // 10 총 6종 1인칭(오른쪽 아래 절반을 잘라 3×2 로 이어 붙임)
  const vp = page.viewportSize(), parts = [];
  const clip = { x: Math.round(vp.width * 0.3), y: Math.round(vp.height * 0.35), width: Math.round(vp.width * 0.7), height: Math.round(vp.height * 0.65) };
  for (const w of ["pistol", "smg", "rifle", "carbine", "shotgun", "sniper", "revolver", "battle", "marksman", "lmg", "autopistol", "twin", "bow", "oar"]) {
    await I(({ V, w }) => { window.__isle.teleport(V.px, V.pz, V.px - 10, V.pz - 14); window.__isle.look(null, -0.05); window.__isle.give(w, 2); }, { V, w });
    await settle(1200);
    parts.push({ w, b64: (await page.screenshot({ clip, type: "jpeg", quality: 85 })).toString("base64") });
  }
  {
    const p2 = await page.context().newPage(); await p2.setViewportSize({ width: 1500, height: 720 });
    await p2.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(3,500px);gap:0">${parts.map(p => `<div style="position:relative;width:500px;height:360px;overflow:hidden"><img src="data:image/jpeg;base64,${p.b64}" style="width:500px;height:360px;object-fit:cover"><b style="position:absolute;left:8px;top:6px;color:#fff;font:700 18px sans-serif;text-shadow:0 1px 3px #000">${p.w}</b></div>`).join("")}</body>`);
    await p2.waitForTimeout(300);
    await p2.screenshot({ path: `${OUT}/${tag}-10-guns.jpg`, type: "jpeg", quality: 80 }); console.log(`${tag}-10-guns.jpg`); await p2.close();
  }
  // 11 조준(파도, 15m 봇)
  await I(V => { const a = 0.6, bx = V.px - Math.sin(a) * 15, bz = V.pz - Math.cos(a) * 15; window.__isle.give("rifle", 2); window.__isle.placeBot(2, bx, bz, true); window.__isle.teleport(V.px, V.pz, bx, bz); const p = window.__isle.state().player, b = window.__isle.botPos(2); window.__isle.look(p.yaw, Math.atan2(b.y + 1.2 - p.y - 1.62, 15)); window.__isle.aim(true); }, V);
  await settle(1500); await shot("11-ads"); await I(() => window.__isle.aim(false));
  // 16 바닥에 놓인 총 6종(옆모습)
  await I(V => { const gx = V.px - 6, gz = V.pz + 3; const gy = window.__isle.gunRow(gx, gz); window.__isle.teleport(gx, gz + 2.6, gx, gz); const p = window.__isle.state().player; window.__isle.look(p.yaw, Math.atan2(gy + 0.55 - p.y - 1.62, 2.8)); window.__isle.give("pistol", 2); }, V);
  await settle(1200); await shot("16-guns-floor");
  if (process.env.SCENES === "guns") { await I(V => window.__isle.teleport(V.px, V.pz), V); }
  // 12 총 든 봇 5m 셋(빛·그림자·접지 원·이름표 겹침)
  await I(V => { const a = 0.6, bx = V.px - Math.sin(a) * 5, bz = V.pz - Math.cos(a) * 5; window.__isle.placeBot(2, bx, bz, true); window.__isle.placeBot(5, bx + 1.4, bz + 0.5, true); window.__isle.placeBot(3, bx - 0.9, bz - 3, true); window.__isle.giveBot(2, "rifle"); window.__isle.giveBot(5, "shotgun"); window.__isle.giveBot(3, "sniper"); window.__isle.teleport(V.px, V.pz, bx, bz); const p = window.__isle.state().player, b = window.__isle.botPos(2); window.__isle.look(p.yaw, Math.atan2(b.y + 0.9 - p.y - 1.62, 5)); }, V);
  await settle(1500); await shot("12-bots-5m");
  for (const i of [2, 3, 5]) await I(i => window.__isle.placeBot(i, 999, 999, false), i);
  if (process.env.SCENES === "guns") return;
  // 13 줍는 물건 3m(가장 가까운 물건 앞)
  const near = await I(() => { const s = window.__isle.state(), ps = window.__isle.pickups ? window.__isle.pickups() : []; return ps; });
  if (near && near.length) {
    const kinds = ["vest", "ammo", "bandage", "weapon"]; let pk = null;
    for (const k of kinds) { pk = near.find(p => p.kind === k); if (pk) break; }
    await I(pk => { window.__isle.teleport(pk.x + 2.4, pk.z + 1.6, pk.x, pk.z); const p = window.__isle.state().player; window.__isle.look(p.yaw, -0.25); }, pk);
    await settle(1200); await shot("13-pickup");
  }
  // 14 밀물(물 막 앞) — 앞 장면이 길면(폰) 멀리 둔 봇이 물에 빠져 판이 끝나므로 새 판에서 찍음
  if (await I(() => !document.getElementById("result").classList.contains("hidden") || window.__isle.state().time > 40)) { await fresh(); await village(); }
  await I(() => window.__isle.zoneTo(45)); await settle(300);
  await I(() => { const z = window.__isle.state().zone, a = 0.3, d = Math.max(4, z.r - 7); window.__isle.zoneTo(z.r); window.__isle.teleport(z.x + Math.sin(a) * d, z.z + Math.cos(a) * d, z.x + Math.sin(a) * (d + 50), z.z + Math.cos(a) * (d + 50)); window.__isle.look(null, 0.0); });
  await settle(1500); await shot("14-tide");
  // 15 1위 화면
  await I(() => { window.__isle.zoneTo(400); window.__isle.killAllBut(1); });
  await page.waitForFunction(() => !document.getElementById("result").classList.contains("hidden"), null, { timeout: 120000 });
  await settle(800); await shot("15-win");
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
  if (WHICH !== "phone") await run(browser, "pc", { viewport: { width: 1920, height: 1080 } });
  if (WHICH !== "pc") await run(browser, "phone", { ...devices["iPhone 13 landscape"] });
  await browser.close();
})();
