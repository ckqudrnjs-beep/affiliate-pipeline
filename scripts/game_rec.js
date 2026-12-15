// 5락실 아무 게임이나 쇼츠용으로 녹화 (2026-11-14 BK: 새 게임은 항상 쇼츠 소재에).
// 게임 코드는 건드리지 않는다. 약속(있으면 사용):
//   주소에 #demo 를 붙이면 게임이 window.__demo = { bot: true/false, score, state } 를 만들고, 순위에 올리지 않는다.
// 약속이 없는 게임도 시작 버튼(id 가 -go / -start 로 끝나는 버튼)을 눌러 처음 몇 초를 녹화한다.
// 가상 시계(rAF·performance.now)로 프레임을 하나씩 진행 → 느린 서버에서도 30fps.
// 게임별 녹화 방법(테스트 모드 해시·봇 켜기): config/raksil_rec.json
// 사용: node scripts/game_rec.js <사이트> <slug> <출력 폴더> [초=14]
// 출력: f00000.jpg … (게임 화면 영역만), info.json {slug, demo, frames, score}
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [, , BASE = 'http://localhost:8765', SLUG = 'dodge', OUT = 'grec', SECS = '14'] = process.argv;
const FPS = 30, DT = 1000 / FPS;
const VIRTUAL_TIME = `(() => {
  let vt = 0; const q = [];
  performance.now = () => vt;
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  window.__step = (ms) => { vt += ms; const cbs = q.splice(0); for (const cb of cbs) { try { cb(vt); } catch (e) { console.error(e); } } };
})();`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  let R = {};
  try { R = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'raksil_rec.json'), 'utf8'))[SLUG] || {}; } catch (e) { /* 없음 */ }
  const [VW, VH] = R.view || [540, 960];
  // REC_DPR (2026-12-07): GitHub 러너에서 2배 화면은 한 프레임 약 1.5초 → 40초 녹화에 40분이 넘어 롱폼·해설 쇼츠가 시간 초과로 취소됨.
  // 롱폼은 게임 화면을 608px 폭으로만 보여 주므로 1배로 충분(약 4배 빠름). 쇼츠(1080 세로)는 기본 2배.
  const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: Number(process.env.REC_DPR || 2) });
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  // 녹화 중 점수·투표 등 쓰기 요청은 서버로 보내지 않음 (순위 오염 방지)
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.addInitScript(VIRTUAL_TIME);
  // url (12/9 네온 듀얼): 사이트 안 창(iframe)이 아니라 게임 본체 주소를 바로 연다 (예: /duel-app/index.html#nddebug)
  await page.goto(R.url ? BASE + R.url : `${BASE}/games/${SLUG}.html#${R.hash || 'demo'}`, { waitUntil: 'load' });
  const step = (n = 1) => page.evaluate(([d, k]) => { for (let i = 0; i < k; i++) window.__step(d); }, [DT, n]);
  await step(5);
  const go = await page.$('main button[id$="-go"], main button[id$="-start"], button[id$="-go"], button[id$="-start"]');
  if (go) { await go.scrollIntoViewIfNeeded(); await go.click().catch(() => {}); }
  for (let i = 0; i < 25; i++) { await page.waitForTimeout(200); await step(1); }
  const demo = await page.evaluate(() => { if (window.__demo) { try { window.__demo.bot = true; } catch (e) { /* 읽기 전용 */ } return true; } return false; });
  if (!go && !demo) { // 시작 버튼이 없으면 게임 화면 가운데를 한 번 누름
    const c = await page.$('main canvas, canvas');
    if (c) await c.click().catch(() => {});
  }
  // REC_MODE=voice (해설 영상): voice_once 가 있으면 그걸 씀 — 예) 별똥별은 봇이 4분 넘게 버텨서 같은 판을 앞부분만 빨리 돌리고 막판 위기부터 녹화.
  const ONCE = process.env.REC_ONCE || (process.env.REC_MODE === 'voice' && R.voice_once) || R.once;   // REC_ONCE/REC_TICK (12/15 병맛 만화 특별 장면: 1층 사망 등)
  if (ONCE) await page.evaluate(ONCE).catch((e) => console.error('once', e.message));
  await step(15);
  // 게임 화면 영역 = 가장 큰 canvas (없으면 main 첫 화면).
  // 2026-11-16 별사탕 합치기: 세로로 긴 canvas 아랫부분이 화면 밖이라 잘려 녹화됨 → 캔버스 전체가 보이도록
  // 스크롤하고, 그래도 화면보다 길면 브라우저 창을 늘린 뒤 다시 잰다. 잘린 비율은 info.json 의 cut 에 남겨 업로드 전 검사에 씀.
  const measure = () => page.evaluate(() => {
    let best = null, area = 0;
    for (const c of document.querySelectorAll('canvas')) {
      const r = c.getBoundingClientRect(); const a = r.width * r.height;
      if (r.width > 0 && r.height > 0 && a > area) { area = a; best = r; }
    }
    if (!best || area < innerWidth * innerHeight * 0.12) return null;
    return { x: best.left, y: best.top, width: best.width, height: best.height, sy: scrollY, vw: innerWidth, vh: innerHeight };
  });
  let vh = VH, cv = null;
  for (let k = 0; k < 4; k++) {
    cv = await measure();
    if (!cv) break;
    if (cv.height > vh + 0.5) { // 창보다 긴 캔버스: 창을 늘림 (게임이 창 크기에 맞춰 다시 그리면 다음 바퀴에 다시 잼)
      vh = Math.ceil(cv.height) + 2; await page.setViewportSize({ width: VW, height: vh }); await step(3); continue;
    }
    if (cv.y < -0.5 || cv.y + cv.height > vh + 0.5) { // 캔버스가 화면 밖으로 나감: 가운데로 스크롤
      await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, cv.sy + cv.y - (vh - cv.height) / 2)); await step(2); continue;
    }
    break;
  }
  if (cv) cv = await measure();
  const inside = (r) => ({ x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.x + r.width, VW) - Math.max(0, r.x), height: Math.min(r.y + r.height, vh) - Math.max(0, r.y) });
  let box = cv ? inside(cv) : null;
  if (!box) {
    const m = await page.$('main');
    if (m) await m.scrollIntoViewIfNeeded();
    box = { x: 0, y: 0, width: VW, height: vh };
  }
  const cutOf = (r) => (r ? Math.max(0, 1 - (inside(r).width * inside(r).height) / (r.width * r.height)) : 0);
  const cut = cutOf(cv);
  if (cut > 0.005) console.error(`경고: 게임 화면 ${(cut * 100).toFixed(1)}% 가 녹화 영역 밖`);
  if (R.square) { const s = Math.min(box.width, box.height); box = { x: box.x + (box.width - s) / 2, y: box.y + (box.height - s) / 2, width: s, height: s }; }
  const n = Math.round(Number(SECS) * FPS);
  const TICK = process.env.REC_TICK || (process.env.REC_MODE === 'voice' && R.voice_tick) || R.tick;
  const tick = TICK ? new Function('i', TICK) : null;
  // 해설 영상용 진행 기록 (2026-12-05 BK '진행에 대해 생생하게 음성'): 0.5초마다 probe(JS 식 → 숫자·글자 객체)를 읽어 timeline 에 남긴다.
  // probe 가 없으면 __demo.score 와 final 식으로 대신한다. 값은 그 판의 실제 상태라 해설 숫자도 실제 기록만 쓴다.
  const probeSrc = R.probe || (R.final ? `({score: (${R.final})})` : '(window.__demo && typeof __demo.score === "number") ? {score: __demo.score} : null');
  const timeline = [];
  const probe = (i) => page.evaluate(([src, k]) => { try { const v = new Function('return (' + src + ')')(); return v && typeof v === 'object' ? { f: k, ...v } : null; } catch (e) { return null; } }, [probeSrc, i]);
  for (let i = 0; i < n; i++) {
    if (i % 15 === 0) { const v = await probe(i); if (v) timeline.push(v); }
    if (tick) await page.evaluate(([src, k]) => { try { new Function('i', src)(k); } catch (e) { /* 무시 */ } }, [TICK, i]);
    await step(1);
    await page.screenshot({ path: path.join(OUT, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 88, clip: box });
    if (i % 90 === 0) console.log('frame', i);
  }
  const boxCut = (r, b) => { if (!r) return 0; const w = Math.max(0, Math.min(r.x + r.width, b.x + b.width) - Math.max(r.x, b.x)); const h = Math.max(0, Math.min(r.y + r.height, b.y + b.height) - Math.max(r.y, b.y)); return Math.max(0, 1 - (w * h) / (r.width * r.height)); };
  const cvEnd = cv ? await measure() : null; // 녹화 끝에 다시 재서 도중에 화면이 밀렸는지 확인
  const score = await page.evaluate(() => (window.__demo && typeof window.__demo.score === 'number') ? window.__demo.score : null);
  // 마지막 화면에 찍힌 실제 기록 (config 의 final = JS 식). 주간 롱폼의 라운드 기록 도장에만 씀 (2026-11-21).
  const final = R.final ? await page.evaluate((src) => { try { const v = new Function('return (' + src + ')')(); return typeof v === 'number' && isFinite(v) ? v : null; } catch (e) { return null; } }, R.final) : null;
  fs.writeFileSync(path.join(OUT, 'info.json'), JSON.stringify({ slug: SLUG, demo, started: !!go, frames: n, fps: FPS, score, final, box, view: [VW, vh], canvas: cv, cut, canvas_end: cvEnd, cut_end: boxCut(cvEnd, box), timeline }));
  console.log('done', SLUG, 'demo', demo, 'frames', n);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
