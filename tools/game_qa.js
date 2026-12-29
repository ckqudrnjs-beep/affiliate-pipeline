// 게임 시험관용 '망가뜨려 보기' 자동 점검 (docs/GAME_QUALITY.md 10장, .claude/agents/game-qa.md).
// game_shots.js 가 '잘 보이나'를 찍는다면, 이 도구는 '험하게 써도 안 깨지나'를 한 번에 돌린다(도구 호출 절약).
// 점검 순서 아이디어는 Claude Code Game Studios(MIT, Donchitos)의 qa-tester·soak-test·smoke-check 를 우리 웹게임에 맞게 줄여 옮긴 것.
//
//   node tools/game_qa.js <게임 주소> <저장 폴더> [--start "#go"] [--keys "Space,ArrowLeft"] [--click 0.5,0.6|none] [--soak 90] [--only pc|phone] [--set '<JSON>']
//   --set: 첫 화면을 열기 전에 localStorage 에 넣어 둘 값(꾸미기를 낀 채로 험하게 쓸 때).
//          예: --set '{"nr_bonus":{"coins":50,"own":{"d:tongtong:sheep":1},"des":{"tongtong":"sheep"}}}'
//   입력: 휴대폰 = --click 자리(화면 비율) 탭, PC = --keys 를 돌아가며 누름과 --click 자리 클릭을 번갈아(--click none 이면 키만).
//   2·3·4 단계 전에 판 도중인지 본다: --playing "<JS 식>"(예: "window.__tw && __tw.phase==='play'") 이 있으면 그것으로,
//   없으면 2초 뒤 시작 버튼이 보이나 + 0.5초 간격 사진이 똑같나로. 아니면 다시 시작하고 --warmup ms(카운트다운) 기다린 뒤 다시 보고,
//   그래도 아니면 steps.*.playing:false + notAssessed 에 적는다.
//
// PC 1920×1080 과 휴대폰(iPhone 13) 각각 새 브라우저(첫 방문)로 아래 6가지를 차례로 하고 사진 + report.json 을 남긴다.
//  1 연타     : 시작 직후 1초에 입력 20번(두 번 눌림·겹친 판·멈춤)
//  2 숨김복귀 : 탭 숨김 이벤트 + 그림 고리(rAF)를 6초 붙잡아 둠 → 복귀(돌아온 순간 시간이 튀어 억울하게 죽나). 게임 장면이 정말 멈췄는지 세어 stopped 로 적음
//              (12/28: 전에는 CDP 로 얼렸는데 이 브라우저에서는 3초에 180장이 계속 그려져 시험이 되지 않았다. 타이머 setInterval 은 멈추지 않음)
//  3 크기바꿈 : 판 도중 창 크기 3번 바꿈 + orientationchange(PC 1280×720·800×1000·1920×1080 / 휴대폰 가로·세로·작은 가로)
//  4 끊김     : 판 도중 5초 오프라인 → 복귀(점수 저장·순위 보내기 실패 처리)
//  5 오래하기 : --soak 초 동안 0.3~0.8초마다 아무 입력, 10초마다 FPS·JS 메모리(쓰레기 치운 뒤, 0.1MB 단위)·긴 작업(50ms+) 수 기록, 게임 끝나면 다시 시작
//  6 저장깨짐 : localStorage 값을 모두 깨진 글자로 바꾸고 새로고침 → 첫 화면이 뜨고 시작되나(그다음 원래 값으로 되돌려 둠)
// 판정은 하지 않는다. 숫자·사진·오류를 모아 줄 뿐이다. 자동으로 못 본 것은 report 의 notAssessed 에 적는다.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');

function args(argv) {
  const o = { url: argv[2], out: argv[3], press: ' ', keys: '', click: '', start: '', playing: '', warmup: 3500, soak: 90, only: '', set: '' };
  for (let i = 4; i < argv.length; i += 2) {
    const k = argv[i].replace(/^--/, ''), v = argv[i + 1];
    o[k] = ['soak', 'warmup'].includes(k) ? +v : v;
  }
  if (!o.url || !o.out) { console.error('쓰는 법: node tools/game_qa.js <주소> <폴더> [--start 선택자] [--keys "Space,ArrowLeft"] [--click 0.5,0.6|none] [--playing "JS 식"] [--warmup 3500] [--soak 90] [--only pc|phone] [--set \'{"nr_bonus":{…}}\']'); process.exit(2); }
  if (o.set) o.set = JSON.parse(o.set);
  return o;
}

// 페이지 안에 FPS·긴 작업 측정기를 심는다(게임 코드보다 먼저).
// 전체 화면 요청은 막는다(헤드리스 창은 전체 화면에서 크기를 못 바꾸고, 빠져나오면 멈추는 게임이 많아 크기바꿈 시험이 무의미해짐).
const PROBE = `(() => {
  try { const ok = function () { return Promise.resolve(); }; Element.prototype.requestFullscreen = ok; if (Element.prototype.webkitRequestFullscreen) Element.prototype.webkitRequestFullscreen = ok; } catch (e) {}
  const q = window.__qa = { frames: 0, long: 0, game: 0, t0: performance.now() };
  const R = window.requestAnimationFrame.bind(window), C = window.cancelAnimationFrame.bind(window), held = []; let hold = false, id = -1;
  const run = f => R(t => { q.game++; f(t); });
  window.requestAnimationFrame = f => hold ? (held.push([--id, f]), id) : run(f);
  window.cancelAnimationFrame = n => { const i = held.findIndex(h => h[0] === n); if (i >= 0) held.splice(i, 1); else C(n); };
  window.__qaHold = on => { hold = on; if (!on) for (const h of held.splice(0)) run(h[1]); };
  const tick = () => { q.frames++; R(tick); }; R(tick);
  try { new PerformanceObserver(l => { q.long += l.getEntries().length; }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
})();`;

async function sample(page, cdp) {
  const r = await page.evaluate(() => {
    const q = window.__qa, now = performance.now();
    return { fps: q ? Math.round(q.frames * 1000 / Math.max(1, now - q.t0)) : null, heapMB: null, longTasks: q ? q.long : null };
  }).catch(() => ({ fps: null, heapMB: null, longTasks: null }));
  if (cdp) await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
  r.heapMB = await page.evaluate(() => { const q = window.__qa; if (q) { q.frames = 0; q.t0 = performance.now(); } return performance.memory ? Math.round(performance.memory.usedJSHeapSize / 104857.6) / 10 : null; }).catch(() => null);
  return r;
}

async function one(browser, name, ctxOpt, o) {
  const dir = path.join(o.out, name); fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext(ctxOpt); await ctx.addInitScript(PROBE);
  const page = await ctx.newPage(), log = [], steps = {}, notAssessed = [];
  const cdp = await ctx.newCDPSession(page).catch(() => null);
  let step = 'load', crashed = null, nIn = 0;
  const env = s => /googlesyndication|adsbygoogle|\/api\/|ERR_TUNNEL|ERR_PROXY|ERR_INTERNET_DISCONNECTED|net::ERR/.test(s);
  page.on('pageerror', e => { const t = String(e.message || e) + ' ' + String(e.stack || ''); log.push({ step, kind: 'pageerror', env: env(t), text: t.slice(0, 400) }); });
  page.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) log.push({ step, kind: 'console', env: env(m.text()), text: m.text() }); });
  const mobile = !!ctxOpt.hasTouch;
  const keys = (o.keys || (o.press === ' ' ? 'Space' : o.press)).split(',').map(k => k.trim()).filter(Boolean);
  const click = o.click === 'none' ? null : (o.click || '0.5,0.6').split(',').map(Number);
  const shot = f => page.screenshot({ path: path.join(dir, f), timeout: 5000 }).catch(() => {});
  // 입력: 휴대폰 = --click 자리 탭. PC = 키(--keys 를 돌아가며)와 --click 자리 클릭을 번갈아(--click none 이면 키만).
  const input = async () => {
    const vp = page.viewportSize(), k = keys[nIn % keys.length]; nIn++;
    if (mobile) return page.touchscreen.tap(vp.width * (click || [0.5])[0], vp.height * (click ? click[1] : 0.6)).catch(() => {});
    if (click && nIn % 2 === 0) return page.mouse.click(vp.width * click[0], vp.height * click[1]).catch(() => {});
    return page.keyboard.press(k).catch(() => {});
  };
  const startVisible = () => o.start ? page.isVisible(o.start).catch(() => false) : Promise.resolve(false);
  const start = async () => {
    if (o.start && await page.$(o.start).catch(() => null)) {
      if (await startVisible()) { await page.click(o.start, { timeout: 1500 }).catch(() => {}); return true; }
      return false;
    }
    await input(); return true;
  };
  // 2·3·4 단계는 '판 도중'이어야 의미가 있다 → 시작 버튼이 보이면 다시 시작, 그래도 보이면 확인 못함으로 적는다.
  // 판정 순서: (1) --playing "<JS 식>" 이 있으면 게임 상태로(가장 확실) (2) 없으면 결과창이 늦게 뜨는 게임을 위해 2초 기다려
  // 시작 버튼을 다시 보고 (3) 0.5초 간격 사진 두 장이 똑같으면(멈춘 화면) 판 도중 아님으로 본다.
  const isPlaying = async () => {
    if (o.playing) return !!(await page.evaluate(e => { try { return (0, eval)(e); } catch (x) { return false; } }, o.playing).catch(() => false));
    await page.waitForTimeout(2000);
    if (await startVisible()) return false;
    const a = await page.screenshot({ timeout: 5000 }).catch(() => null); await page.waitForTimeout(500);
    const b = await page.screenshot({ timeout: 5000 }).catch(() => null);
    return !(a && b && a.equals(b));
  };
  const ensurePlaying = async label => {
    if (!o.start && !o.playing) { notAssessed.push(`${label}: --start·--playing 이 없어 판 도중인지 모름(사진으로 확인)`); return false; }
    if (!await isPlaying()) { await start(); await page.waitForTimeout(o.warmup); }
    if (!await isPlaying()) { notAssessed.push(`${label}: 판 도중 아님(시작/결과 화면이거나 화면이 멈춤)`); return false; }
    return true;
  };
  const errsIn = s => log.filter(x => x.step === s && !x.env).length;
  // 전체 화면에 들어간 게임은 창 크기를 못 바꾼다 → 전체 화면을 빠져나온 뒤 바꾸고, 그래도 안 되면 기록만.
  const resize = async sz => {
    try { await page.setViewportSize(sz); return true; } catch (e) { notAssessed.push(`크기바꿈 ${sz.width}x${sz.height}: ${String(e.message).split('\n')[0]}`); return false; }
  };
  const setVis = v => page.evaluate(hidden => {
    Object.defineProperty(document, 'visibilityState', { value: hidden ? 'hidden' : 'visible', configurable: true });
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event(hidden ? 'blur' : 'focus')); window.dispatchEvent(new Event(hidden ? 'pagehide' : 'pageshow'));
  }, v).catch(() => {});

  try {
    if (o.set) {
      await page.goto(new URL('/robots.txt', o.url).href);
      await page.evaluate(v => { for (const [k, x] of Object.entries(v)) localStorage.setItem(k, typeof x === 'string' ? x : JSON.stringify(x)); }, o.set);
    }
    await page.goto(o.url, { waitUntil: 'load' }); await page.waitForTimeout(900);
    await shot('0-land.png');
    await start(); await page.waitForTimeout(600);

    // 1 연타
    step = 'mash';
    for (let i = 0; i < 20; i++) { await input(); await page.waitForTimeout(50); }
    await page.waitForTimeout(400); await shot('1-mash.png');
    steps.mash = { gameErrors: errsIn('mash') };

    // 2 숨김복귀: 숨김 이벤트 + 그림 고리를 6초 붙잡음(돌아오면 시간이 6초 건너뜀, 휴대폰 탭 전환과 같음)
    step = 'hidden';
    const playing2 = await ensurePlaying('숨김복귀');
    const before = await sample(page, cdp);
    await shot('2-before.png');
    await setVis(true);
    const count = () => page.evaluate(() => window.__qa.game).catch(() => null);
    await page.evaluate(() => window.__qaHold(true)).catch(() => {}); await page.waitForTimeout(100);
    const g0 = await count(); await page.waitForTimeout(6000); const g1 = await count(), stopped = g0 != null && g1 === g0;
    await setVis(false); await page.evaluate(() => window.__qaHold(false)).catch(() => {});
    await page.waitForTimeout(150); await shot('2-back-0.15s.png');
    await page.waitForTimeout(600); await shot('2-back.png');
    steps.hidden = { playing: playing2, stopped, gameErrors: errsIn('hidden'), fpsBefore: before.fps };
    if (!stopped) notAssessed.push('숨김복귀: 숨기는 동안 게임 장면이 멈추지 않음 — 돌아온 순간의 시간 튐은 못 봄');
    notAssessed.push('숨김복귀: 돌아온 순간 시간·적이 튀어 억울하게 죽었는지는 2-before / 2-back-0.15s / 2-back 사진을 눈으로 비교');

    // 3 크기바꿈
    step = 'resize';
    const playing3 = await ensurePlaying('크기바꿈');
    const sizeLog = [];
    const sizes = mobile ? [{ width: 844, height: 390 }, { width: 390, height: 844 }, { width: 667, height: 375 }]
                         : [{ width: 1280, height: 720 }, { width: 800, height: 1000 }, { width: 1920, height: 1080 }];
    for (let i = 0; i < sizes.length; i++) {
      if (!await resize(sizes[i])) continue;
      await page.evaluate(() => window.dispatchEvent(new Event('orientationchange'))).catch(() => {});
      await page.waitForTimeout(500); await input(); await page.waitForTimeout(300);
      await shot(`3-resize-${i + 1}-${sizes[i].width}x${sizes[i].height}.png`);
      // 크기마다 따로 판 도중이었는지 적는다(단계 전체를 playing:true 하나로 묶지 않음).
      const ok = (o.start || o.playing) ? await isPlaying() : null;
      sizeLog.push({ size: `${sizes[i].width}x${sizes[i].height}`, playing: ok });
      if (ok === false) { notAssessed.push(`크기바꿈 ${sizes[i].width}x${sizes[i].height}: 판 도중 아님(멈춤·카운트다운·결과 화면)`); if (i < sizes.length - 1) await ensurePlaying(`크기바꿈 ${i + 2}번째 전`); }
    }
    await resize(mobile ? { width: 390, height: 844 } : { width: 1920, height: 1080 }); await page.waitForTimeout(300);
    steps.resize = { playing: playing3 && sizeLog.every(x => x.playing !== false), sizes: sizeLog, gameErrors: errsIn('resize') };
    notAssessed.push('전체 화면: 이 도구는 전체 화면 요청을 막고 돈다 — 전체 화면 들어가기/나가기와 그 안에서 기기를 돌리는 경우, screen.orientation 값은 재현 못 함(손으로 확인)');

    // 4 끊김
    step = 'offline';
    const playing4 = await ensurePlaying('끊김');
    await ctx.setOffline(true); for (let i = 0; i < 6; i++) { await input(); await page.waitForTimeout(800); }
    await shot('4-offline.png'); await ctx.setOffline(false); await page.waitForTimeout(800); await shot('4-online.png');
    steps.offline = { playing: playing4, gameErrors: errsIn('offline') };

    // 5 오래하기
    step = 'soak';
    const samples = [], t0 = Date.now(); let restarts = 0, nextSample = 10000;
    await page.evaluate(() => { if (window.__qa) window.__qa.long = 0; }).catch(() => {});
    await sample(page, cdp);
    while (Date.now() - t0 < o.soak * 1000) {
      await input(); await page.waitForTimeout(300 + Math.floor(Math.random() * 500));
      if (await startVisible()) { if (await start()) restarts++; }
      if (Date.now() - t0 >= nextSample) { samples.push({ t: Math.round((Date.now() - t0) / 1000), ...(await sample(page, cdp)) }); nextSample += 10000; }
    }
    await shot('5-soak-end.png');
    const fpsList = samples.map(s => s.fps).filter(x => x != null), heap = samples.map(s => s.heapMB).filter(x => x != null);
    steps.soak = {
      seconds: o.soak, restarts, samples, gameErrors: errsIn('soak'),
      fpsMin: fpsList.length ? Math.min(...fpsList) : null,
      fpsAvg: fpsList.length ? Math.round(fpsList.reduce((a, b) => a + b, 0) / fpsList.length) : null,
      heapStartMB: heap[0] ?? null, heapEndMB: heap[heap.length - 1] ?? null,
      heapGrowthMB: heap.length > 1 ? Math.round((heap[heap.length - 1] - heap[0]) * 10) / 10 : null,
      longTasksDuringSoak: samples.length ? samples[samples.length - 1].longTasks : null,
    };
    if (!heap.length) notAssessed.push('오래하기: JS 메모리(performance.memory 없음)');
    if (!o.start) notAssessed.push('오래하기: 게임 끝 → 다시 시작(--start 없어서 입력만 계속함)');
    notAssessed.push('오래하기: FPS 는 화면 없는(headless) 브라우저 값 — 같은 도구로 옛/새를 비교할 때만 믿을 것');

    // 6 저장깨짐
    step = 'corrupt';
    const saved = await page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }).catch(() => ({}));
    const skeys = Object.keys(saved);
    if (skeys.length) {
      await page.evaluate(ks => ks.forEach(k => localStorage.setItem(k, '{깨짐' + Math.random())), skeys);
      try {
        await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1000); await shot('6-corrupt-land.png');
        await start(); await page.waitForTimeout(800); await input(); await page.waitForTimeout(400); await shot('6-corrupt-play.png');
      } finally { await page.evaluate(s => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }, saved).catch(() => {}); }
    } else notAssessed.push('저장깨짐: localStorage 에 저장된 값이 없음');
    steps.corrupt = { keys: skeys, gameErrors: errsIn('corrupt') };
  } catch (e) {
    crashed = { step, error: String(e.message || e).split('\n')[0] };
    notAssessed.push(`도구가 '${step}' 단계에서 멈춤 — 그 뒤 단계는 못 봄: ${crashed.error}`);
  } finally {
    const gameErrors = log.filter(x => !x.env);
    const report = { name, url: o.url, crashed, steps, gameErrorCount: gameErrors.length, gameErrors: gameErrors.slice(0, 40), envErrors: log.filter(x => x.env).length, notAssessed };
    fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 1));
    await ctx.close().catch(() => {});
  }
  return { name, dir, crashed: !!crashed, gameErrors: log.filter(x => !x.env).length, fpsMin: steps.soak ? steps.soak.fpsMin : null, heapGrowthMB: steps.soak ? steps.soak.heapGrowthMB : null, notAssessed: notAssessed.length };
}

(async () => {
  const o = args(process.argv);
  const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] }); // 이 옵션이 없으면 메모리가 10MB 단위로만 보인다
  const res = [];
  if (o.only !== 'phone') res.push(await one(browser, 'pc', { viewport: { width: 1920, height: 1080 } }, o));
  if (o.only !== 'pc') res.push(await one(browser, 'phone', { ...devices['iPhone 13'] }, o));
  await browser.close();
  console.log(JSON.stringify(res));
})();
