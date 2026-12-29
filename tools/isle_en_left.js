// 에잇섬 영어 화면(playground/static/duel-app/island-en.js)에 번역이 빠진 한국어를 찾는다.
//  node tools/isle_en_left.js static          게임 코드의 한국어 화면 글을 모두 뽑아 번역 층에 넣어 보고 못 바꾼 것을 줄 번호와 함께 보여 줌(브라우저 없음)
//  node tools/isle_en_left.js p|m [그림 폴더]  브라우저로 첫 화면·설정·꾸미기·병사 등록·같이 하기·판·결과·오늘의 섬을 돌며 남은 한글을 찾음(p=PC 1280x720, m=폰 740x340). PT=포트(기본 8868)
//  남은 한글 수가 0 이면 끝값 0, 아니면 1.
const fs = require("fs"), path = require("path"), APP = path.join(__dirname, "../playground/static/duel-app"), KO = /[\u3131-\u318e\uac00-\ud7a3]/;
const FILES = ["island.html", "island.js", "island-sim.js", "island-net.js", "island-prog.js", "island-daily.js", "island-id.js", "island-town.js", "island-world.js", "island-arena.js", "island-tide.js", "island-range.js", "island-veh.js", "audio.js"];
// 화면에 안 나오거나(그림 셰이더·기록용) 일부러 한국어로 두는 것(섬의 간판)
const KEEP = new Set(["천일염", "졸업해도 놀러 와", "소금상회", "갯마을 슈퍼", "바다 철물", "포구 식당", "등대 다방", "갈매기 이발", "파도 세탁", "물결 문구", "해초 약방", "조개 국수", "모래 사진관", "어부 수선", "소라 분식", "썰물 철공", "돛단배 여관", "해풍 정미소", "닻 전파사", "그물 공방", "새벽 빵집", "밀물 꽃집",
  "바닷바람 부는 우리 마을", "소금창고", "체육 창고", "온탕 · 냉탕 · 건식/습식 사우나", "건식 사우나", "습식 사우나", "온탕 41°C", "냉탕 18°C", "한국어", "한국어: 이 판이 끝나고 다시 열면", "과", "와", "꾸미기 3D"]);
const SKIPLINE = /isleDiag|BB_STEP|BB\.hung|bbBeat|BB\.w\.postMessage|gz 길이|const lagText|인식표-|스스로 다시 엶|canvas\.id|\bdoc: "|\boops\(|cutWin: /;   // 버그 신고에 붙는 기록 · 시험하는 사람에게만 보이는 줄 · 경험치 표 설명(문서용)

function strings(src, A) {   // 화면 글이 될 만한 가장 큰 문자열 식을 뽑아, 끼워 넣는 값은 "7" 로, 갈림은 두 갈래로 채움
  const out = [], K = n => KO.test(src.slice(n.start, n.end));
  const val = (n, yes) => {
    if (n.type === "Literal") return typeof n.value === "string" ? n.value : typeof n.value === "number" ? String(n.value) : "";
    if (n.type === "TemplateLiteral") return n.quasis.map((q, i) => q.value.cooked + (n.expressions[i] ? val(n.expressions[i], yes) : "")).join("");
    if (n.type === "BinaryExpression" && n.operator === "+") return val(n.left, yes) + val(n.right, yes);
    if (n.type === "ConditionalExpression") return val(yes ? n.consequent : n.alternate, yes);
    if (n.type === "LogicalExpression") return val(yes ? n.left : n.right, yes);
    if (n.type === "CallExpression" && /^(btn|K)$/.test(n.callee.name) || n.type === "Identifier" && /SVG$|^(hp|swap|pf|FT_MARK)$/.test(n.name)) return "<i></i>";   // 단추·그림이 끼는 자리
    if (n.type === "CallExpression" && n.callee.name === "wa") return "과";
    return "7";
  };
  const isStr = n => n.type === "Literal" && typeof n.value === "string" || n.type === "TemplateLiteral" || n.type === "BinaryExpression" && n.operator === "+" && (isStr(n.left) || isStr(n.right));
  const inner = n => {   // 식 안에 숨은 다른 문자열(map 안 틀 등)
    if (n.type === "TemplateLiteral") n.expressions.forEach(inner);
    else if (n.type === "BinaryExpression" && n.operator === "+") { inner(n.left); inner(n.right); }
    else if (n.type === "ConditionalExpression") { walk(n.test); inner(n.consequent); inner(n.alternate); }
    else if (n.type === "LogicalExpression") { inner(n.left); inner(n.right); }
    else if (n.type !== "Literal") walk(n);
  };
  const walk = n => {
    if (!n || typeof n !== "object") return; if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type && isStr(n)) { if (K(n)) for (const y of [true, false]) out.push([n.loc.start.line, val(n, y)]); inner(n); return; }
    for (const k in n) if (k !== "loc" && n[k] && typeof n[k] === "object") walk(n[k]);
  };
  walk(A.parse(src, { ecmaVersion: "latest", locations: true })); return out;
}
const texts = h => {   // html 조각 → 글자 마디 + 속성 글
  const at = [...h.matchAll(/\b(?:title|aria-label|placeholder|alt)="([^"]*)"/g)].map(m => m[1]);
  return h.replace(/<!--[\s\S]*?-->/g, "").replace(/&nbsp;/g, " ").split(/<[^<>]*>/).concat(at).filter(t => KO.test(t));
};
function stat() {
  let A; try { A = require("internal/deps/acorn/acorn/dist/acorn"); } catch (e) {
    const r = require("child_process").spawnSync(process.execPath, ["--expose-internals", __filename, "static"], { stdio: "inherit" }); process.exit(r.status == null ? 2 : r.status); }
  const E = require(path.join(APP, "island-en.js")); let bad = 0, all = 0;
  const seen = new Set(), test = (f, line, h, src) => { for (const t of texts(h)) { const m = t.replace(/\s+/g, " ").trim(); if (seen.has(m)) continue; seen.add(m); if (KEEP.has(m) || E.ADJ[m] || E.ANI[m]) continue; all++; if (KO.test(E.T(t)) && !(E.TC(m) !== m && !KO.test(E.TC(m)))) { bad++; console.log(`${f}:${line}  ${m.slice(0, 200)}`); } } };
  for (const f of FILES) {
    const src = fs.readFileSync(path.join(APP, f), "utf8"), L = src.split("\n");
    if (f.endsWith(".html")) { const h = src.replace(/<!--[\s\S]*?-->/g, c => c.replace(/[^\n]/g, " ")).replace(/<script[\s\S]*?<\/script>/g, c => c.replace(/[^\n]/g, " ")); h.split("\n").forEach((l, i) => test(f, i + 1, l)); for (const m of src.matchAll(/(?:textContent = |m = )"([^"]*[가-힣][^"]*)"/g)) test(f, 0, m[1]); continue; }
    for (const [line, s] of strings(src.replace(/\b(p|hardP)art\("[^"]*"/g, m => m.replace(/[^"]+(?="$)/, "x")), A)) { if (/gl_|vec[234]\b|#ifdef|varying|uniform /.test(s) || SKIPLINE.test(L[line - 1])) continue; test(f, line, s); }
  }
  console.log(`한국어 화면 글 ${all}개, 번역 빠짐 ${bad}개`); process.exit(bad ? 1 : 0);
}
if (process.argv[2] === "static") stat(); else walkAll(process.argv[2] === "m", process.argv[3]);

// ───────── 브라우저로 돌며 찾기 ─────────
async function walkAll(mob, dir) {
  const { chromium } = require("playwright"), PT = process.env.PT || 8868, V = mob ? { width: 740, height: 340 } : { width: 1280, height: 720 };
  const only = process.env.ONLY ? process.env.ONLY.split(",") : null, lang = process.env.LANG_Q || "en";   // ONLY=menu,solo 처럼 일부만 / LANG_Q=ko 면 한국어 앞뒤 비교 사진
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }), left = new Map(), over = new Map(), errs = [];
  const open = async q => {
    const c = await b.newContext(mob ? { viewport: V, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5, userAgent: "Mozilla/5.0 (Linux; Android 15; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" } : { viewport: V });
    const p = await c.newPage(); p.on("pageerror", e => errs.push(e.message.slice(0, 160)));
    await p.addInitScript(() => { Element.prototype.requestPointerLock = () => Promise.resolve(); Element.prototype.requestFullscreen = () => Promise.resolve();
      const f0 = CanvasRenderingContext2D.prototype.fillText; window.__cvKo = new Set();   // 자랑 카드·인식표·지도에 그린 글(번역 층 아래에서 봄). 간판 그림판은 크기가 달라 안 걸림
      CanvasRenderingContext2D.prototype.fillText = function (t) { const c = this.canvas; if (/[\uac00-\ud7a3]/.test(t) && (/map/i.test(c.id) || c.width === 1080 && c.height === 1080 || c.width === 1200 && c.height === 720)) window.__cvKo.add(String(t)); return f0.apply(this, arguments); }; });
    await p.goto(`http://localhost:${PT}/duel-app/island.html?lang=${lang}&lean=1${q || ""}`, { timeout: 100000 });
    return { c, p };
  };
  // 지금 화면의 글 마디·속성·제목에 남은 한글 + 칸을 넘친 글
  const look = async (p, name, shot) => {
    const r = await p.evaluate(() => {
      const KO = /[\u3131-\u318e\uac00-\ud7a3]/, L = [], O = [], path = e => e ? (e.id ? "#" + e.id : e.className && typeof e.className === "string" ? path(e.parentElement) + " ." + e.className.split(" ")[0] : path(e.parentElement) + " " + e.nodeName.toLowerCase()) : "";
      const w = document.createTreeWalker(document.documentElement, 5);
      for (let n; (n = w.nextNode());) {
        if (n.nodeType === 3) { const e = n.parentElement; if (!e || /SCRIPT|STYLE/.test(e.nodeName) || e.closest("[lang=ko]")) continue; if (KO.test(n.data)) L.push([path(e), n.data.trim().slice(0, 120)]); }
        else for (const a of ["title", "aria-label", "placeholder", "alt"]) { const s = n.getAttribute(a); if (s && KO.test(s)) L.push([path(n) + "@" + a, s.slice(0, 120)]); }
      }
      for (const e of document.querySelectorAll("body *")) {   // 넘침: 글이 바로 든 보이는 칸
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || e.closest("svg,script")) continue; const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).visibility === "hidden") continue;
        const rg = document.createRange(); rg.selectNodeContents(e); const t = rg.getBoundingClientRect(), box = e.closest("button,.tb,.card,#zoneinfo,#infobar,#status,#weapons,#banner,#coach,#prompt,#mode-desc,#opt-desc,li,.stats>div,.row,.eqg>*,#s-foot,#s-side,#s-main") || e, B = box.getBoundingClientRect();
        if (t.right > B.right + 2 || t.left < B.left - 2 || t.bottom > B.bottom + 4) O.push([path(e), e.textContent.trim().slice(0, 60), Math.round(Math.max(t.right - B.right, B.left - t.left, t.bottom - B.bottom))]);
        else if (t.right > innerWidth + 1 && q.top < innerHeight && !e.closest("#compass")) O.push([path(e), e.textContent.trim().slice(0, 60), "화면 밖"]);
      }
      for (const t of window.__cvKo || []) L.push(["그림판", t]);
      return { L, O, title: document.title };
    });
    if (KO.test(r.title)) r.L.push(["<title>", r.title]);
    for (const [k, t] of r.L) if (!left.has(t)) left.set(t, name + " " + k); for (const [k, t, d] of r.O) { const id = k + "|" + t; if (!over.has(id)) over.set(id, name + " " + d + "px"); }
    if (dir && shot !== 0) { fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: path.join(dir, `${mob ? "m" : "p"}-${lang}-${name}.jpg`), type: "jpeg", quality: 82, timeout: 60000 }).catch(e => errs.push("사진 " + name + " " + e.message.slice(0, 60))); }
  };
  const want = n => !only || only.includes(n), step = async (n, f) => { if (!want(n)) return; const t = Date.now(); try { await f(); } catch (e) { errs.push(n + ": " + e.message.split("\n")[0].slice(0, 200)); } console.log("·", n, ((Date.now() - t) / 1000 | 0) + "초"); };
  const click = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel), zz = (p, ms) => p.waitForTimeout(ms), ready = p => p.waitForSelector("#btn-start:not([disabled])", { timeout: 100000 });
  const play = p => p.waitForFunction(() => { const s = window.__isle && __isle.state && __isle.state(); return s && s.ready && document.getElementById("start").classList.contains("hidden") && __isle._dbg().st.time > 0.4; }, null, { timeout: 100000, polling: 300 });

  await step("menu", async () => {
    const { c, p } = await open(); await look(p, "00-load", 0); await ready(p); await zz(p, 700); await look(p, "01-menu");
    const n = await p.evaluate(() => document.querySelectorAll("#mode-seg button").length);
    for (let i = 0; i < n; i++) { await p.evaluate(k => document.querySelectorAll("#mode-seg button")[k].click(), i); await zz(p, 60); await look(p, "02-mode" + i, i === 3 ? 1 : 0);
      for (const id of ["map-btn", "dmap-btn", "rule-btn", "var-btn", "loadp-btn", "loads-btn"]) for (let k = 0; k < 7; k++) { await click(p, "#" + id); await zz(p, 15); await look(p, "03-" + id, 0); } }
    await click(p, "#mode-seg button"); await click(p, "#s-foot details.keys summary"); await zz(p, 100); await look(p, "04-keys"); await click(p, "#s-foot details.keys summary");
    await click(p, "#q-seg [data-open]"); await zz(p, 100); await look(p, "05-quality"); await click(p, "#q-seg [data-open]"); await click(p, "#q-seg [data-bgm]"); await look(p, "06-bgm", 0);
    await click(p, "#q-seg [data-sens]"); await zz(p, 150); await look(p, "07-settings"); await click(p, "#sens-panel [data-inv]"); await click(p, "#sens-panel [data-af]"); await click(p, "#sens-panel .kbb"); await look(p, "08-settings2", 0); await click(p, "#sens-panel [data-reset]"); await click(p, "#sens-panel [data-close]");
    await click(p, "#daily-rank"); await zz(p, 500); await look(p, "09-rank"); await p.evaluate(() => { const b = document.querySelector(".dp [data-x]"); if (b) b.click(); });
    await c.close();
  });
  await step("locker", async () => {
    const { c, p } = await open(); await ready(p); await p.evaluate(() => { __isleCore; window.ISLE_PROG && ISLE_PROG.addXp(9000); }); await p.reload(); await ready(p); await zz(p, 400); await look(p, "10-lv");
    await p.evaluate(() => { const e = document.querySelector("#s-prof .eqb") || document.querySelector("#s-prof button"); if (e) e.click(); }); await zz(p, 1500); await look(p, "11-locker");
    for (let i = 0; i < 4; i++) { await p.evaluate(k => { const t = document.querySelectorAll("#equip .eqt button")[k]; if (t) t.click(); }, i); await zz(p, 120); await look(p, "12-tab" + i, i === 2 ? 1 : 0); await p.evaluate(() => { const l = document.querySelectorAll("#equip .eqg button"); if (l.length) l[l.length - 1].click(); }); await zz(p, 80); await look(p, "13-try" + i, 0); }
    await click(p, "#equip .eqx");
    for (const v of ["new", "load", "me", "tag"]) { await p.evaluate(v => { try { ISLE_ID.open(v); } catch (e) {} }, v); await zz(p, 200); await look(p, "14-id-" + v, v === "new" ? 1 : 0); }
    await c.close();
  });
  await step("net", async () => {
    const { c, p } = await open(); await ready(p); await zz(p, 500);
    await p.route("**/api/**", r => r.abort()); await click(p, "#net-join"); await zz(p, 900); await look(p, "20-servers"); await click(p, "#lb-code-in"); await zz(p, 200); await look(p, "21-code"); await click(p, "#lb-go"); await zz(p, 100); await look(p, "22-code2", 0); await click(p, "#lb-x");
    await click(p, "#net-make"); await zz(p, 800); await look(p, "23-make"); await zz(p, 2500); await look(p, "24-fail", 0); await c.close();
  });
  const match = (n, q, more) => step(n, async () => {
    const { c, p } = await open("&autostart=1&seed=7&coach=1" + q); await look(p, n + "-0", 0); for (let i = 0; i < 12; i++) { await zz(p, 250); await look(p, n + "-load", 0); }
    await play(p); await look(p, n + "-1");
    if (n === "solo" && lang === "en") console.log("  번역 층 품(판 20초, 60장면/초):", await p.evaluate(async () => {   // 그리기 없이 한 장면씩 판과 HUD 만 돌려 번역 층이 쓴 시간만 잼
      const E = __isleEn.stats, n0 = E.n, m0 = E.ms, N = 1200, raf = window.requestAnimationFrame, wait = []; window.requestAnimationFrame = f => wait.push(f); let top = 0, last = E.ms, busy = 0; const t0 = performance.now(); for (let k = 0; k < N; k++) { __isle.stepInput(1 / 60); await new Promise(r => setTimeout(r)); const d = E.ms - last; last = E.ms; if (d > 0) busy++; if (d > top) top = d; }
      const all = (performance.now() - t0) / N; window.requestAnimationFrame = raf; wait.forEach(f => raf(f));
      return `장면마다 평균 ${((E.ms - m0) / N).toFixed(4)}ms · 가장 큰 장면 ${top.toFixed(2)}ms · 글이 바뀐 장면 ${busy}/${N} · 기록 ${E.n - n0}개 (판 계산은 장면마다 ${all.toFixed(1)}ms)`; }));
  });
  const end = async (p, n) => { await p.evaluate(() => { const D = __isle._dbg(), S = window.ISLE_SIM || D.S; __isle.freeze(false); }); await p.waitForFunction(() => !document.getElementById("result").classList.contains("hidden"), null, { timeout: 60000, polling: 400 }).catch(() => errs.push(n + " 결과 화면 안 나옴")); await zz(p, 1500); await look(p, n + "-9result"); };
  await match("solo", "&nodrop=1", async p => {
    const S1 = f => p.evaluate(f); await S1(() => { for (let k = 0; k < 6; k++) __isle.stepInput(0.4); }); await look(p, "solo-2coach");
    await S1(() => { const D = __isle._dbg(), st = D.st, me = st.fighters[0]; __isle.placeBot && __isle.placeBot(1, me.x + 6, me.z, true); D.S.applyDamage(st, me, st.fighters[2], 9999, { w: "rifle", head: true }); D.S.applyDamage(st, st.fighters[3], st.fighters[4], 9999, { w: "smg" }); D.S.applyDamage(st, null, st.fighters[5], 9999, { how: "zone", w: "zone" }); __isle.stepInput(0.1); }); await look(p, "solo-3feed");
    await p.keyboard.press("KeyM"); await zz(p, 500); await look(p, "solo-4map"); await p.keyboard.press("KeyM");
    await S1(() => { const D = __isle._dbg(), st = D.st, me = st.fighters[0], v = (st.vehicles || [])[0]; if (v) { __isle.tp(v.x + 1.6, v.z); __isle.stepInput(0.15); } }); await look(p, "solo-5veh");
    await S1(() => { const D = __isle._dbg(), st = D.st, me = st.fighters[0]; const q = st.pickups && st.pickups.find(q => q.kind === "weapon"); if (q) { me.slots[0] = me.slots[0] || { w: "rifle", tier: 2, mag: 3 }; me.ammo.heavy = 40; __isle.tp(q.x + 0.8, q.z); __isle.stepInput(0.1); } }); await look(p, "solo-6pick");
    await S1(() => { const D = __isle._dbg(), st = D.st; st.zone.t = 0.05; __isle.stepInput(0.2); }); await look(p, "solo-7tide");
    await S1(() => { const D = __isle._dbg(), st = D.st, me = st.fighters[0], e = st.fighters.find(o => o.id && o.alive); D.S.applyDamage(st, e, me, 9999, { w: "sniper" }); __isle.stepInput(0.2); __isle.freeze(false); }); await zz(p, 700); await look(p, "solo-8dead"); await end(p, "solo");
  });
  await match("town", "&nodrop=1&map=town&mode=duo", async p => { await p.evaluate(() => { __isle.stepInput(0.3); __isle.downBot(1); __isle.stepInput(0.2); }); await look(p, "town-2down"); await p.keyboard.press("KeyM"); await zz(p, 500); await look(p, "town-3map"); await p.keyboard.press("KeyM"); await p.evaluate(() => { __isle.downMe(); __isle.stepInput(0.2); }); await look(p, "town-4me"); });
  await match("duel", "&mode=duel1", async p => { await p.evaluate(() => { __isle.stepInput(3.2); const D = __isle._dbg(), st = D.st; D.S.applyDamage(st, st.fighters[0], st.fighters[1], 9999, { w: "rifle" }); __isle.stepInput(0.2); }); await look(p, "duel-2win"); await p.evaluate(() => { __isle.stepInput(4); }); await look(p, "duel-3");
    await p.evaluate(() => { const D = __isle._dbg(), st = D.st; for (let k = 0; k < 60 && !st.over; k++) { if (st.duel.stage === "fight") D.S.applyDamage(st, st.fighters[0], st.fighters[1], 9999, { w: "rifle" }); __isle.stepInput(0.5); } }); await end(p, "duel"); });
  await step("daily", async () => {   // 오늘의 섬 판 → 결과·순위 칸 → 자랑 카드, 인식표 그림
    const { c, p } = await open("&nodrop=1"); await p.route("**/api/**", r => r.abort()); await ready(p); await zz(p, 500); await click(p, "#daily-go"); await play(p); await look(p, "30-daily");
    await p.evaluate(() => { const D = __isle._dbg(), st = D.st; __isle.stepInput(0.4); D.S.applyDamage(st, st.fighters[0], st.fighters[3], 9999, { w: "rifle" }); __isle.stepInput(0.2); D.S.applyDamage(st, st.fighters[2], st.fighters[0], 9999, { w: "smg" }); __isle.stepInput(0.2); }); await end(p, "31-daily"); await zz(p, 1500); await look(p, "32-daily");
    await p.evaluate(() => { const b = [...document.querySelectorAll("#result button")].find(b => /Share|Brag|자랑/.test(b.textContent)); if (b) b.click(); else throw new Error("자랑 단추 없음"); }); await zz(p, 1200); await look(p, "33-card"); await click(p, '#daily-share [data-a="copy"]'); await zz(p, 200); await look(p, "34-copy", 0);
    const u = await p.evaluate(() => window.ISLE_ID && ISLE_ID._tag ? ISLE_ID._tag() : ""); if (u && dir) fs.writeFileSync(path.join(dir, `${mob ? "m" : "p"}-${lang}-35-tag.jpg`), Buffer.from(u.split(",")[1], "base64")); else if (!u) errs.push("인식표 함수 없음"); await look(p, "35-tag", 0); await c.close();
  });
  console.log(`\n남은 한글 ${left.size}개`); for (const [t, k] of left) console.log("  ", k, "→", t);
  console.log(`넘친 글 ${over.size}개`); for (const [k, v] of over) console.log("  ", v, k); if (errs.length) console.log("오류", [...new Set(errs)].slice(0, 12));
  await b.close(); process.exit(left.size ? 1 : 0);
}
