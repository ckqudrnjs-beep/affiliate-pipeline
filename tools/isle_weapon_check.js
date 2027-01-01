// 에잇섬 무기 창 점검(1/1 BK '보조무기 설정이 안되는것 같아 확인해줘요'): 휴대폰 화면에서 실제로 손가락으로 눌러 봄.
//  보조무기를 누르면 보조무기만 나오고, 한 번 누르면 정해지고(저장·시작 화면 글자), 안 산 총은 보기만, 사면 바로 정해짐. 꾸미기에는 무기 칸이 없고 목록이 맨 위로 튀지 않음
// 쓰는 법: playground/static/duel-app 에서 python3 -m http.server 8991 → PORT=8991 node tools/isle_weapon_check.js
const { chromium } = require(process.env.PW || "/opt/node-tools/node_modules/playwright");
const PORT = process.env.PORT || 8991;
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await (await b.newContext({ viewport: { width: 800, height: 360 }, isMobile: true, hasTouch: true })).newPage(), bad = [], R = {};
  p.on("pageerror", e => bad.push("PE " + e.message)); await p.route("**/api/**", r => r.abort());
  await p.addInitScript(() => { localStorage.setItem("isleMode", "squad4"); localStorage.setItem("nr_bonus", JSON.stringify({ coins: 20 })); });
  await p.goto(`http://localhost:${PORT}/island.html?seed=1&q=low&lean=1`, { timeout: 120000 });
  await p.waitForFunction(() => !document.getElementById("btn-start").disabled, null, { timeout: 120000 });
  const tap = async q => { const r = await p.evaluate(q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + Math.min(r.height / 2, 40), h = document.elementFromPoint(x, y); return e === h || e.contains(h) ? [x, y] : null; }, q); if (!r) { bad.push("못 누름 " + q); return; } await p.touchscreen.tap(...r); await p.waitForTimeout(400); };
  const see = () => p.evaluate(() => ({ list: [...document.querySelectorAll("#equip [data-w]")].map(e => e.dataset.w).join(" "), load: localStorage.getItem("isleLoad") || "", btn: document.querySelector("#loads-btn b").textContent, tabs: document.querySelector("#equip .eqt").textContent, top: document.querySelector("#equip .eqg").scrollTop, coins: JSON.parse(localStorage.getItem("nr_bonus")).coins }));
  const must = (k, v) => { if (!v) bad.push(k); };
  await tap("#loads-btn"); R.open = await see(); must("보조무기만", R.open.list === "pistol revolver autopistol twin oar");
  await tap('#equip [data-w="revolver"]'); R.pick = await see(); must("한 번에 정해짐", R.pick.load === "rifle.revolver" && R.pick.btn === "소라");
  await tap('#equip [data-w="twin"]'); R.peek = await see(); must("안 산 총은 보기만", R.peek.load === "rifle.revolver" && R.peek.coins === 20);
  await tap('#equip [data-buy="gun:twin"]'); R.buy = await see(); must("사면 정해짐", R.buy.load === "rifle.twin" && R.buy.coins === 5);
  await tap('#equip [data-k2="p"]'); await tap('#equip [data-w="shotgun"]'); R.pri = await see(); must("주무기", R.pri.load === "shotgun.twin" && !/pistol/.test(R.pri.list));
  await tap("#equip [data-x]"); await tap("#prog-badge .eqb:not(.eqw)"); await p.evaluate(() => { const g = document.querySelector("#equip .eqg"); g.scrollTop = 9999; }); await p.waitForTimeout(200);
  const t0 = (await see()).top; await p.evaluate(() => { const a = document.querySelectorAll("#equip .eqg [data-i]"); a[a.length - 1].click(); }); R.cos = await see(); must("목록이 안 튐", t0 > 50 && Math.abs(R.cos.top - t0) < 5); must("꾸미기에 무기 칸 없음", !/주무기|보조무기/.test(R.cos.tabs) && !R.cos.list);
  await tap("#equip [data-x]"); await tap("#prog-badge .eqw"); R.badge = await see(); must("위 단추로도 열림", /smg/.test(R.badge.list));
  await tap("#equip [data-x]");
  // 같이 하기 방(가짜 중계): 방에서도 같은 창이 열리고, 고르면 방 사람에게 알리고, 창을 연 채 판이 시작되면 닫힘
  await p.addInitScript(() => { window.__sent = []; window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify({ k: "hello", id: 1, host: 1, peers: [] }) }), 50); } send(d) { window.__sent.push(String(d)); } close() {} }; });
  await p.goto(`http://localhost:${PORT}/island.html?seed=1&q=low&lean=1&room=ABCD`, { timeout: 120000 });
  await p.waitForFunction(() => document.getElementById("lb-ls"), null, { timeout: 60000 });
  await p.waitForTimeout(500); await p.evaluate(() => { localStorage.setItem("isleLoad", "shotgun.twin"); document.getElementById("lb-ls").scrollIntoView({ block: "center" }); window.__sent.length = 0; });
  await tap("#lb-ls"); R.room = await see(); must("방에서도 보조무기 창", R.room.list === "pistol revolver autopistol twin oar");
  await tap('#equip [data-w="revolver"]'); await tap("#equip [data-x]");
  R.room2 = await p.evaluate(() => ({ ls: document.getElementById("lb-ls").textContent, sent: window.__sent.filter(x => /"lo"/.test(x)) })); must("방에 알림", /리볼버/.test(R.room2.ls) && /\.revolver/.test(R.room2.sent.join()));
  await p.evaluate(() => { document.getElementById("lb-ls").scrollIntoView({ block: "center" }); }); await tap("#lb-ls"); await p.evaluate(() => document.getElementById("lb-start").click());
  try { await p.waitForFunction(() => !document.getElementById("hud").classList.contains("hidden"), null, { timeout: 60000 }); } catch (e) { bad.push("판이 안 열림"); }
  must("판이 열리면 창이 닫힘", await p.evaluate(() => document.getElementById("equip").classList.contains("hidden")));
  await b.close(); console.log(JSON.stringify({ bad, R })); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
