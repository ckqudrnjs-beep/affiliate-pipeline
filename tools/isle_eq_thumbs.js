// 에잇섬 꾸미기 칸 그림 한 장(tex/ui/eqthumbs.webp)을 실제 병사 모델로 다시 찍음(12/25 BK '꾸미기에 들어가면 한동안 안 뜬다').
// 물건(ITEMS)·무늬·병사 모델·총이 바뀌면 다시 실행: playground/static 에서 python3 -m http.server 8991 →
//   PORT=8991 node tools/isle_eq_thumbs.js → 나온 열쇠 줄을 island-prog.js EQT.keys 에 넣고 src 의 ?v= 를 올림.
const { chromium } = require(process.env.PW || "/opt/node-tools/node_modules/playwright");
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const PORT = process.env.PORT || 8991, OUT = path.join(__dirname, "../playground/static/duel-app/tex/ui/eqthumbs.webp"), PX = 240, COLS = 6;
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 960 } })).newPage();
  p.on("pageerror", e => console.error("PE", e.message));
  await p.goto(`http://localhost:${PORT}/duel-app/island.html?q=high`, { timeout: 180000 });
  await p.waitForFunction(() => window.__islePreview && window.__islePreview.ok(), null, { timeout: 180000 });
  await p.waitForTimeout(3000);   // 천 무늬 그림이 다 올 때까지
  // 새 캐릭터 모델을 다 받은 뒤에 찍음(1/1: 덜 받은 채 찍어 두 칸이 병사로 나왔음). 못 받으면 그림을 덮지 않고 끝냄
  const miss = await p.evaluate(async () => { const id = window.ISLE_PROG.thumbList().filter(e => e.slot === "char" && e.it && e.it.id).map(e => e.it.id); await window.__isleCore.charWait(id.map(k => "....." + k), 60000); return id.filter(k => window.__islePreview.charState(k) !== ""); });
  if (miss.length) throw new Error("캐릭터 모델을 못 받음: " + miss.join());
  const r = await p.evaluate(async ([PX, COLS]) => {
    const list = window.ISLE_PROG.thumbList(), cv = document.createElement("canvas"); cv.width = cv.height = 64; document.body.appendChild(cv);
    const th = await window.__islePreview.open(cv, {}, list, PX * 2);   // 두 배로 찍어 줄임(가장자리 매끈)
    window.__islePreview.close(); cv.remove();
    const o = document.createElement("canvas"); o.width = COLS * PX; o.height = Math.ceil(list.length / COLS) * PX;
    const g = o.getContext("2d"); g.imageSmoothingQuality = "high";
    list.forEach((e, i) => { const S = PX * 2, k = e.slot === "wpn" && (e.it.id === "bow" || e.it.id === "oar") ? 0.9 : e.slot === "nade" ? 0.72 : e.slot === "gun" || e.slot === "wpn" ? 0.66 : 1, o0 = S * (1 - k) / 2; g.drawImage(th[e.key], o0, o0, S * k, S * k, (i % COLS) * PX, Math.floor(i / COLS) * PX, PX, PX); });   // 총은 칸에 꽉 차게
    return { keys: list.map(e => e.key).join(" "), png: o.toDataURL("image/png").split(",")[1] };
  }, [PX, COLS]);
  await b.close();
  const tmp = OUT + ".png"; fs.writeFileSync(tmp, Buffer.from(r.png, "base64"));
  execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=80,method=6)", tmp, OUT]);
  fs.unlinkSync(tmp); console.log(r.keys); console.log(fs.statSync(OUT).size, "B");
})().catch(e => { console.error(e); process.exit(1); });
