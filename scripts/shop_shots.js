// 5락실 상점 그림(2026-12-27): 꾸미기마다 실제 게임 화면을 작게 찍는다. 상점에서 이모지 대신 '사면 이렇게 보여요'를 보여 주려고.
// 게임 코드는 건드리지 않는다. playground/shopshots.py 가 할 일(jobs.json)을 만들어 부르고, 나온 PNG 를 작은 카드 그림(288x216)과 사는 창의 큰 그림(560x420)으로 줄인다.
//
// 사용: node scripts/shop_shots.js <사이트 주소> <출력 폴더> <jobs.json>
//   jobs.json = [{ "g": "tongtong", "k": "d", "id": "sheep" }, …]   id 'base' = 기본 모습, shot = 그 꾸미기의 볼거리가 잘 보이는 때·자리(season.json 의 shot, 뜻은 종류마다 조리법에)
// 조리법 하나(게임:종류) = { hash, vp:[가로,세로], dpr, run(page, job), run2(page) = 두 번째 사진까지, clip(page) → [x,y,w,h](4:3) }
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [, , BASE, OUT, JOBS, FULL] = process.argv; // FULL=full 이면 자르지 않고 화면 전체(조리법을 고칠 때 보는 용)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 그 꾸미기를 산 뒤 골라 둔 상태로 시작한다. 여는 날 전이어도 가진 것은 쓸 수 있다(build.py 의 see()).
// 계절마다 저절로 바뀌는 기본 모습(Bonus.season)은 끈다(ssn: 0): 상점 그림은 어느 계절에 봐도 같아야 해서. 계절 옷 자체를 찍는 일(job.ssn)만 켠다.
const SEASON_DAY = { winter: '2027-01-15', spring: '2027-04-10', summer: '2027-07-20', autumn: '2027-10-20' };
function bonusState({ g, k, id, ssn }) {
  const s = { coins: 80, days: 3, streak: 1, last: '2027-03-01', own: {}, des: {}, th: {}, gi: {}, ach: {}, ...(ssn ? {} : { ssn: 0 }) };
  if (id !== 'base') {
    s.own[k === 'd' || k === 'h' ? `${k}:${g}:${id}` : `g:${g}:${k}:${id}`] = 1;
    if (k === 'r') { s.own = { ['r:' + id]: 1 }; s.trail = id; } else if (k === 'd') s.des[g] = id; else if (k === 'h') s.th[g] = id; else s.gi[`${g}:${k}`] = id;
  }
  return s;
}

const R = {};
// 터지는 효과는 기계가 바쁘면 '몇 ms 기다리기'로는 때를 놓친다. freeze() 뒤로는 게임 시계를 손으로만 돌린다: step(p, 160) = 정확히 160ms 뒤 모습.
const freeze = async (p) => {
  await p.evaluate(() => {
    let t = performance.now() + 60; const q = [];
    window.requestAnimationFrame = (f) => q.push(f);
    performance.now = () => t;
    window.__step = (ms) => { for (let n = Math.round(ms / 16); n > 0; n--) { t += 16; for (const f of q.splice(0)) f(t); } };
  });
  await sleep(80); // 이미 예약돼 있던 진짜 프레임 하나가 지나가게
};
const step = (p, ms) => p.evaluate((n) => __step(n), ms);
// 기계가 바쁘면 같은 시간에 몇 장 못 그린다: 배경은 첫 장부터 조각을 나눠 굽고 고리 같은 효과는 그린 장 수로 사라지므로, '몇 ms' 대신 '몇 장 그린 뒤'를 기다린다.
const frames = (p, n) => p.evaluate((k) => new Promise((ok) => { const f = () => (--k > 0 ? requestAnimationFrame(f) : ok()); requestAnimationFrame(f); }), n);
// 게임은 렉을 막으려고 그림 해상도에 상한(배율 2~3배, 전체 픽셀 수)을 둔다. 사는 창의 큰 그림이 흐리지 않게 찍을 때만 상한을 푼다(받아 온 글만 바꿈, 게임 파일은 그대로).
const sharp = (t) => t
  .replace('bw = 34 * S, by = Y + 18 * S;', 'bw = 0, by = -999;') /* 생존자 체력 막대는 사진에서 뺀다 */
  .replace(/Math\.min\((?:window\.)?devicePixelRatio\s*\|\|\s*1,\s*2\)|Math\.min\(2,\s*(?:window\.)?devicePixelRatio\s*\|\|\s*1\)/g, '(window.devicePixelRatio||1)')
  .replace(/>\s*[23]\.6e6/g, '>1e9')
  .replace(/clamp\(Math\.ceil\(S\), 1, 3\)/g, 'clamp(Math.ceil(S), 1, 8)')
  .replace(/clamp\(Math\.round\(s \* dpr \* 1000\) \/ 1000, 1, 3\)/g, 'clamp(Math.round(s * dpr * 1000) / 1000, 1, 8)')
  .replace(/(clamp\(Math\.ceil\((?:s \* dpr|fitBox\(innerWidth, innerHeight\)\.s \* dprFor\(innerWidth, innerHeight\))\), 2, )4\)/g, '$18)');
// 캔버스에 쓰는 글자 가운데 re 에 맞는 것은 그리지 않는다(그림만 보이게)
const noText = (p, re) => p.evaluate((q) => { const r = new RegExp(q), P = CanvasRenderingContext2D.prototype; for (const k of ['fillText', 'strokeText']) { const f = P[k]; P[k] = function (t, ...a) { if (!r.test(t)) f.call(this, t, ...a); }; } }, re.source);
const rect = (p, sel) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, sel);

/* ---------- 통통 네온런: 첫 장애물 앞, 땅을 구르는 순간 ---------- */
const tt = async (p) => {
  await p.click('#tt-go');
  await p.waitForFunction(() => window.__tt && __tt.state === 'run', null, { timeout: 20000 });
  await p.evaluate(() => { __tt.bot = true; });
  await p.waitForFunction(() => __tt.x > 19, null, { timeout: 60000 }); // 네 배로 크게 찍으면 느린 컴퓨터에서 오래 걸린다
};
R['tongtong:d'] = { hash: '#ttdebug', vp: [960, 540], dpr: 4, run: async (p, j) => { await tt(p); if (j.ssn) { await freeze(p); await p.evaluate(() => { for (let i = 0; i < 400 && __tt.x < 25; i++) __step(16); }); return; } /* 계절 옷은 모자가 볼거리라 뒤가 빈 자리(25m)에서 */ await p.waitForFunction(() => { const q = performance.now() % 5400; return q > 220 && q < 5000; }); }, clip: () => [202, 317, 120, 90] }; // 5.4초마다 한 번 감는 눈을 피해서
R['tongtong:h'] = { hash: '#ttdebug', vp: [960, 540], dpr: 1, run: tt, clip: () => [190, 87, 552, 414] }; // 위 진행 줄과 아래 점은 빼고

/* ---------- 꼬리 효과(여러 게임 같이): 통통이 뒤에 달아서 ---------- */
R['all:r'] = { game: 'tongtong', hash: '#ttdebug', vp: [960, 540], dpr: 4, run: async (p, j) => { if (j.id !== 'base') await p.waitForFunction(() => window.NRTrail, null, { timeout: 15000 }); await tt(p); await p.waitForFunction(() => performance.now() % 1800 > 300 && performance.now() % 1800 < 900); /* 눈 감는 순간 피하기 */ }, clip: () => [150, 316, 148, 111] };

/* ---------- 별빛 요격대 ---------- */
const sl = (ms) => async (p) => {
  await p.waitForFunction(() => window.StarlightGame, null, { timeout: 20000 });
  await p.click('#sl-go');
  await p.waitForFunction(() => window.__sl && __sl.G(), null, { timeout: 20000 });
  await p.evaluate(() => { __sl.god(true); });
  await sleep(ms);
};
// 적·탄·글자를 치우고 기체를 화면 가운데쯤으로 옮긴다(꼬리와 지나온 자리까지 보이게). 다음 적은 화면 위에서 나오니 안 잡힌다
const slOnly = (p, py, bgo) => p.evaluate(([y, o]) => {
  const G = __sl.G(); G.py = y; for (const k of ['en', 'eb', 'pb', 'beams', 'parts', 'caps', 'texts', 'gems']) if (G[k]) G[k].length = 0;
  if (o) { const koi = G.bgo.find((q) => q.fr), lot = G.bgo.find((q) => !q.fr); G.bgo = o.map(([k, x, yy, sc, rot]) => ({ ...(k ? koi : lot), x, y: yy, sc, rot, v: 0, vx: 0, vr: 0 })); }
}, [py, bgo]);
R['starlight:d'] = { hash: '#sldebug', vp: [390, 760], dpr: 4, run: async (p, j) => { await sl(3000)(p); await p.evaluate(() => { const G = __sl.G(); Object.defineProperty(G, 'pb', { get: () => [], set() {} }); Object.defineProperty(G, 'mf', { get: () => 0, set() {} }); }); /* 총알과 총구 번쩍임은 빼고 */ await slOnly(p, 440); await sleep(420); if ((j.shot || [])[1]) await p.evaluate((t) => { window.__slDtMax = 1e-9; __sl.G().t = t; __sl.draw(); }, j.shot[1]); /* 볼거리가 잘 보이는 때(초)에 멈춘다 */ }, clip: (p, j) => [105 + ((j.shot || [])[2] || 0), (j.shot || [])[0] || (j.id === 'dragon' ? 451 : 446), 180, 135] }; // 용은 꼬리 끝까지
// 배경은 볼거리(사탕 은하, 얼음 결정, 초신성 고리, 연꽃과 잉어)가 있는 높이로: [자를 곳의 위 css, 기체 높이(게임 좌표)]
const SL_BG = { candy: [214, 398], ice: [196, 378], nova: [236, 416], pond: [236, 414] };
const slBg = (j) => j.shot || SL_BG[j.id] || [200, 380];
R['starlight:h'] = {
  hash: '#sldebug', vp: [390, 760], dpr: 2,
  run: async (p, j) => { await p.waitForFunction(() => window.StarlightGame, null, { timeout: 20000 }); if (j.shot) await sleep(5000); /* 시작 화면에서 미리 굽는 그림이 다 될 때까지(바쁜 기계에서 장미가 빠진 채 찍힌 적이 있다) */ await sl(3600)(p); await p.evaluate(() => { const G = __sl.G(); Object.defineProperty(G, 'pb', { get: () => [], set() {} }); Object.defineProperty(G, 'mf', { get: () => 0, set() {} }); }); /* 총알이 볼거리를 가리지 않게 */ await slOnly(p, slBg(j)[1], j.id === 'pond' ? [[1, 92, 250, 0.96, 0.5], [1, 276, 330, 0.84, 2.7], [0, 286, 226, 0.78, 0.4], [0, 70, 372, 0.66, 2]] : null); await sleep(300); },
  clip: (p, j) => [0, slBg(j)[0], 390, 292],
};

/* ---------- 네온 생존자 ---------- */
const sv = async (p) => {
  await p.waitForFunction(() => window.SurvivorGame, null, { timeout: 20000 });
  await p.click('#sv-go');
  await p.waitForFunction(() => window.__sv && __sv.G(), null, { timeout: 20000 });
  await p.evaluate(() => { __sv.god(true); __sv.bot(true); __sv.step(60 * 14); });
  await sleep(700);
};
R['survivor:d'] = { hash: '#svdebug', vp: [960, 720], dpr: 5, run: async (p) => { await sv(p); await p.evaluate(() => { __sv.bot(false); const G = __sv.G(); G.en = []; G.eb = []; Object.defineProperty(G, 'bul', { get: () => [], set() {} }); }); await sleep(900); /* 빛줄기·불티가 사라지고, 달릴 때 찌그러진 모양이 둥글게 돌아오면 */ await p.waitForFunction(() => { const t = performance.now() / 1000; return t % 3.7 > .2 && t % 3.7 < 3.1 && t % 7.3 < 5.9; }); /* 3.7초마다 한 번 감는 눈, 7.3초마다 숨 고르는 입을 피해서 */ }, clip: () => [414, 296, 132, 99] };
// 배경은 대표 풍경(오아시스와 해시계, 산호초, 달 연못, 품계석과 청사초롱)이 한눈에 보이는 자리로 옮겨서
const SV_AT = { palace: [-256, 200, 120, 96], base: [-40, -116, 120, 96] }; // 서 있을 자리 x, y, 자를 곳의 왼쪽 위 x, y
R['survivor:h'] = {
  hash: '#svdebug', vp: [960, 720], dpr: 2,
  run: async (p, j) => {
    await sv(p);
    await p.evaluate(([x, y]) => { const G = __sv.G(); __sv.bot(false); __sv.fast(1e-9); G.en = []; G.eb = []; G.bul = []; G.gems = []; G.items = []; G.dn = []; G.fx = []; /* 피해 숫자·조각도 지운다 */ G.px = G.cx = x; G.py = G.cy = y; if (G.trail) G.trail.length = 0; __sv.draw(); }, j.shot || SV_AT[j.id] || [256, 640]);
    await sleep(700);
  },
  clip: (p, j) => [...(j.shot || SV_AT[j.id] || [0, 0, 60, 172]).slice(2), 720, 540],
};

/* ---------- 하늘 탑 쌓기 ---------- */
const tw = (n) => async (p) => {
  await sleep(300);
  await p.evaluate(() => __tw.start());
  await sleep(400);
  await p.evaluate((k) => __tw.build(k, 0.02), n);
  await sleep(900);
  await frames(p, 60);
};
R['tower:d'] = { hash: '#twdebug', vp: [480, 760], dpr: 2, run: async (p, j) => { await noText(p, /층$|점$/); await tw(j.ssn ? 19 : 14)(p); /* 계절 옷은 16층의 층 장식이 가운데 오는 높이로 */ }, clip: (p, j) => j.shot || [8, 266, 472, 354] }; // 왼쪽 끝에 걸친 행성 조각은 빼고
R['tower:h'] = { // 땅과 하늘이 같이 보이게 두 층만, 넓은 화면으로. 층수 글자와 단추는 뺀다
  hash: '#twdebug', vp: [1200, 900], dpr: 1,
  run: async (p, j) => {
    await p.addStyleTag({ content: 'main button{visibility:hidden!important}' });
    await noText(p, /층$|점$/); await tw(j.id === 'maple' ? 7 : 2)(p); // 단풍 산은 붉은 숲과 소나무가 나란히 보이는 7층에서
  },
  clip: (p, j) => j.shot || [200, 10, 960, 720],
};

/* ---------- 별사탕 합치기 ---------- */
const sc = (ts) => async (p) => {
  await sleep(400);
  await p.evaluate((t) => { __sc.start(); __sc.aim(-50); __sc.fill(t); __sc.settle(500); __sc.draw(); }, ts);
  await sleep(700);
};
R['starcandy:d'] = { hash: '#scdebug', vp: [480, 760], dpr: 3, run: sc([10, 7, 3, 4, 2, 1, 0]), clip: async (p) => jar(p, 0.96) }; // 가장 큰 사탕이 통째로 보이게(가장 공들인 그림)
R['starcandy:h'] = { // 병 속 풍경만: 테마마다 볼거리가 있는 높이로(병 좌표 y)
  hash: '#scdebug', vp: [480, 760], dpr: 3,
  run: async (p, job) => { if (job.id === 'base' && !job.ssn) return sc([6, 5, 4, 3, 2])(p); await sleep(400); await p.evaluate(() => { __sc.start(); __sc.still(); }); await sleep(200); await p.evaluate(() => __sc.draw()); },
  clip: async (p, job) => { const [x, y, w] = await rect(p, 'main canvas'), u = w / 114, top = (job.shot || [])[0] ?? { berry: 14, sea: 11, snow: 32, sunset: 22, firefly: 58 }[job.id] ?? 58; return [x + 6 * u, y + (top + 44) * u, 102 * u, 76.5 * u]; },
};
async function jar(p, k) { // 병 아래쪽을 4:3 으로
  const [x, y, w, h] = await rect(p, 'main canvas'), cw = w * k, ch = cw * 0.75;
  return [x + (w - cw) / 2, y + h * 0.928 - ch, cw, ch]; // 아래 단계 사다리는 빼고
}

/* ---------- 오늘의 숫자 퍼즐 ---------- */
R['numpuzzle:h'] = {
  hash: '#npdebug', vp: [440, 860], dpr: 2,
  run: async (p, j) => { if (j.id !== 'base') await p.waitForFunction(() => document.getElementById('np').classList.contains('np-x'), null, { timeout: 15000 }); await p.addStyleTag({ content: '.np-ctl,.np-log{visibility:hidden!important}' }); await p.click('.np-go'); await sleep(1500); },
  clip: async (p) => { const b = await rect(p, '#np'), t = await rect(p, '.np-target'), w = b[2] - 8, h = w * 0.75; return [b[0] + 4, t[1] - 10, w, h]; }, // 간판 + 타일 네 개 + 연산 단추가 한눈에
};

/* ---------- 별똥별 피하기 ---------- */
const dg = async (p) => {
  await p.waitForFunction(() => window.DodgeGame, null, { timeout: 20000 });
  await p.click('#dg-go');
  await p.waitForFunction(() => window.__dg && __dg.G && __dg.G(), null, { timeout: 20000 });
  await p.evaluate(() => { __dg.god(true); __dg.bot(true); });
  await p.waitForFunction(() => __dg.G().mode === 'play' && __dg.G().t > 1.2, null, { timeout: 30000 }); // 바쁜 컴퓨터에서도 'GO!' 글자가 사라진 뒤
  // 계절 꾸미기는 조금씩 굽는다: 캐릭터는 그릴 때마다 한 조각(그래서 여러 번 그려 준다), 별똥별은 틈틈이(그림이 더 안 바뀔 때까지 기다린다)
  await p.evaluate(async () => {
    const sum = () => { const c = document.createElement('canvas'); c.width = 96; c.height = 16; const x = c.getContext('2d'); __dg.rockPics().forEach((o, i) => x.drawImage(o, i * 16, 0, 16, 16)); return c.toDataURL(); };
    __dg.freeze(true); for (let i = 0; i < 200; i++) { __dg.draw(); if (i % 20 === 19) await new Promise((r) => setTimeout(r, 30)); }
    let a = sum(); for (let n = 0, i = 0; n < 3 && i < 40; i++) { await new Promise((r) => setTimeout(r, 400)); const b = sum(); n = a === b ? n + 1 : 0; a = b; }
    __dg.freeze(false);
  });
};
R['dodge:ch'] = {
  hash: '#dgdebug', vp: [390, 760], dpr: 5,
  run: async (p, j) => { await dg(p); await p.evaluate((ssn) => { const G = __dg.G(), only = () => { G.rocks = []; G.bon = []; G.fx = []; G.rings = []; G.texts = []; G.px = 195; G.vx = 0; G.tilt = 0; }; __dg.bot(false); __dg.freeze(true); only();
    if (ssn) for (let i = 0; i < 40; i++) { __dg.tick(1 / 60, 1); only(); } /* 계절 옷: 기체 뒤로 불티가 흐른 뒤 */ __dg.draw(); }, j.ssn || ''); await sleep(150); },
  clip: (p, j) => (j.ssn ? [123, 655, 140, 105] : [153, 684, 84, 63]), // 계절 옷은 지평선 동네(별 보는 두 사람)까지
};
R['dodge:rk'] = {
  hash: '#dgdebug', vp: [390, 760], dpr: 3,
  run: async (p, j) => {
    await dg(p);
    await p.evaluate((k) => { // k = 세 개의 모양 번호와 가장 작은 것의 각도
      const G = __dg.G(), mk = (x, y, r, k, rot) => ({ x, y, r, v: 460, rot, vr: 0, k, vs: 1.05, tl: 1, src: 'small' });
      __dg.freeze(true); G.bon = []; G.fx = []; G.rings = []; G.texts = [];
      G.rocks = [mk(150, 352, 27, k[0], 0.5), mk(246, 296, 18, k[1], 1.9), mk(214, 397, 13, k[2], k[3])]; __dg.draw();
    }, j.shot || { candy: [0, 3, 5, 0.35] }[j.id] || [0, 1, 2, 3.1]); // 사탕은 소용돌이·도넛·마카롱
    await sleep(150);
  },
  clip: () => [88, 236, 224, 168],
};

/* ---------- 딱 멈춰 ---------- */
R['stop:bar'] = {
  hash: '#stdebug', vp: [390, 760], dpr: 3,
  run: async (p) => { await sleep(500); await p.evaluate(() => __st.start()); await sleep(300); await freeze(p); await p.evaluate(() => { const g = __st.get(); window.__hp = g.zx > 45 ? g.zx - 13 : g.zx + g.zw + 13; __st.at(window.__hp); }); await step(p, 16); }, // 초록 칸 바로 옆에서
  clip: (p) => stClip(p, 0.47, 0.5), // 막대가 가운데 크게 보이게
};
R['stop:fx'] = {
  hash: '#stdebug', vp: [390, 760], dpr: 3,
  run: async (p, j) => { await sleep(500); await noText(p, /^(STAGE|BEST|\+?\d)/); await p.evaluate(() => __st.start()); await sleep(700); /* 시작하고 0.4초는 누름을 안 받는다 */ await freeze(p); await p.evaluate(() => { const g = __st.get(); window.__hp = g.zx + g.zw * 0.3; __st.at(window.__hp); __st.hit(); }); await step(p, (j.shot || [])[0] || { pouch: 240, spark: 400 }[j.id] || 192); },
  clip: (p, j) => stClip(p, 0.68, (j.shot || [])[1] || (j.id === 'spark' ? 0.38 : 0.45)), // 터지는 자리를 가운데로, 다섯 장 같은 크기로. 불꽃은 하늘에서 이어 터지는 것까지
};
async function stClip(p, k, cy = 0.46) { const r = await rect(p, '#st'), hp = await p.evaluate(() => window.__hp), w = r[2] * k, h = w * 0.75, x = r[0] + r[2] * (0.07 + 0.86 * hp / 100) - w * 0.5; return [Math.max(r[0], Math.min(r[0] + r[2] - w, x)), r[1] + r[3] * cy - h * 0.5, w, h]; }

/* ---------- 반응속도: 기다릴 때(왼쪽 위)와 지금!(오른쪽 아래)을 비스듬히 반씩 ---------- */
R['reaction:pad'] = {
  vp: [390, 760], dpr: 3,
  run: async (p, j) => {
    await sleep(300); if (j.ssn) await frames(p, 40); // 계절 그림을 다 구운 뒤(누르면 갈아입지 않는다)
    await p.evaluate(() => { // 두 장을 붙이면 '기다려…'와 '지금!'이 반씩 섞이니 글자는 빼고 찍는다
      const o = Math.random; Math.random = () => 0.6; setTimeout(() => { Math.random = o; }, 40);
    });
    await noText(p, /^(기다려…|지금!)$/);
    await p.locator('#rx-cab').dispatchEvent('pointerdown', { isPrimary: true }); await sleep(1000); // isPrimary 를 안 적으면 거짓이라 게임이 둘째 손가락으로 알고 무시한다
  },
  run2: async () => sleep(2600),
  clip: async (p, j) => { const r = await rect(p, '#rx-cab'), w = r[2] * (j.ssn ? 0.9 : 0.66), h = w * 0.75; return [r[0] + (r[2] - w) / 2, r[1] + r[3] * 0.43 - h * 0.5, w, h]; }, // 계절 옷은 화환까지
};

/* ---------- 끝났을 때 축하(반응속도·틀린그림·초성·다수결 같은 그림): 어두운 바탕 위에 실제 효과 ---------- */
const CHEER_MS = { kite: 2300, confetti: 640, snow: 2400 };
R.cheer = {
  vp: [400, 520], dpr: 2, // 낮은 화면(가로 휴대폰)에서는 조각을 줄이므로 세로 휴대폰 모양에서 찍고 가운데만 쓴다
  run: async (p, j) => {
    if (j.id === 'confetti') await p.setViewportSize({ width: 300, height: 520 });
    await p.addScriptTag({ url: `${BASE}/js/cheer.js` });
    await freeze(p);
    await p.evaluate(() => document.fonts.load("66px 'Black Han Sans'", '끝!다찾았'));
    await p.evaluate(([id, g]) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:radial-gradient(120% 100% at 50% 20%,#2c2a63,#0f1024 75%)'; document.body.appendChild(d); const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;z-index:2147483002'; if (id !== 'kite') w.innerHTML = `<b style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:400 ${g === 'spot' ? 42 : 66}px 'Black Han Sans';color:#fff;text-shadow:0 5px 0 #0b0c22,0 0 26px #7f86ff88">${g === 'spot' ? '다 찾았다!' : '끝!'}</b>`; document.body.appendChild(w); if (id === 'base') return; NRCheer(id); const c = [...document.body.children].pop(); c.style.zIndex = '2147483001'; }, [j.id, j.g]);
    await step(p, (j.shot || [])[0] || CHEER_MS[j.id] || 1900);
  },
  clip: (p, j) => (j.id === 'confetti' ? [0, 140, 300, 225] : j.id === 'kite' ? [0, 14, 400, 300] : [0, 110, 400, 300]),
};

/* ---------- 네온 올가미 ---------- */
const nl = async (p, close, n = 6) => {
  await p.addStyleTag({ content: '.nl-flybox{display:none!important}' }); // 점수 칸으로 날아가는 빛줄기는 빼고
  await sleep(300);
  await p.evaluate(() => { document.getElementById('nlCanvas').scrollIntoView({ block: 'center' }); __nl.start(); });
  await sleep(1300);
  await p.evaluate((n) => {
    const f = __nl.fx(); // 코어 n개를 고리 안으로, 나머지와 기뢰는 구석으로
    __nl.orbs().forEach((o, i) => { o.vx = o.vy = 0; if (i < n) { const a = i * 6.283 / n; o.x = f.W / 2 + Math.cos(a) * 62; o.y = f.H / 2 + Math.sin(a) * 52; } else { o.x = 60 + (i * 131) % (f.W - 120); o.y = i % 2 ? 40 : f.H - 40; } });
    __nl.mines().forEach((m, i) => { m.vx = m.vy = 0; m.x = i % 2 ? 30 : f.W - 30; m.y = 40 + i * 30; });
  }, n);
  const b = await rect(p, '#nlCanvas'), cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, rr = Math.min(b[2], b[3]) * 0.27;
  const pt = (a) => [cx + Math.cos(a) * rr * (1.25 + 0.15 * Math.sin(a * 3)), cy + Math.sin(a) * rr * (1 + 0.12 * Math.cos(a * 2))];
  await p.mouse.move(...pt(-2.4)); await p.mouse.down();
  for (let i = 0; i <= 54; i++) { await p.mouse.move(...pt(-2.4 + i * 0.104)); await sleep(8); }
  await sleep(150);
  if (close) { await freeze(p); for (let i = 55; i <= 64; i++) await p.mouse.move(...pt(-2.4 + i * 0.104)); await p.mouse.up(); await step(p, 32); await p.evaluate(() => { __nl.orbs().forEach((o) => { o.x = -300; o.vx = 0; }); }); await step(p, close); }
};
const nlClip = (k) => async (p) => { const b = await rect(p, '#nlCanvas'), h = Math.min(b[3], b[2] * 0.75) * k, w = h / 0.75; return [b[0] + (b[2] - w) / 2, b[1] + (b[3] - h) / 2, w, h]; };
R['lasso:ln'] = { hash: '#nldebug', vp: [900, 800], dpr: 3, run: (p) => nl(p, 0), clip: async (p, j) => { const [x, y, w, h] = await nlClip(0.8)(p), [fx, fy, k] = j.shot || [0.39, 0.157, 0.5]; return [x + w * fx, y + h * fy, w * k, h * k]; } }; // 밧줄 한쪽을 크게(shot = 왼쪽, 위, 크기 비율)
R['lasso:fx'] = { hash: '#nldebug', vp: [900, 800], dpr: 2, run: async (p, j) => { if (j.id === 'fwk') await noText(p, /^[+\d]|개|초/); await nl(p, (j.shot || [])[0] || { base: 304, fwk: 540 }[j.id] || 352, j.id === 'fwk' ? 4 : 3); }, clip: (p, j) => nlClip((j.shot || [])[1] || (j.id === 'fwk' ? 0.57 : 0.42))(p) };

/* ---------- 게이머 면허증: 카드 한 장 ---------- */
R['pixelcard:fr'] = {
  vp: [800, 600], dpr: 1, day: (j) => j.from || (j.id === 'nacre' ? '2027-01-11' : '2026-12-28'), // 카드에 발급일이 찍히므로 파는 날에 가깝게
  run: async (p) => {
    await sleep(1200);
    await p.evaluate(() => {
      const u = document.getElementById('cardCanvas').toDataURL('image/png'), d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:radial-gradient(90% 90% at 50% 40%,#2b2f55,#0d0f1c)';
      d.innerHTML = `<img src="${u}" style="width:86%;transform:translate(-2.5%,6%) rotate(3deg);filter:drop-shadow(0 22px 26px #000a)">`; document.body.appendChild(d);
    });
    await sleep(500);
  },
  clip: () => [0, 0, 800, 600],
};

/* ---------- 끊어진 하늘 ---------- */
const sky = async (p, cls) => { // 직업은 목·허리 이음매가 크게 찍어도 안 보이고, 발밑 빛·깃털이 제 색과 안 섞이는 쪽으로
  await p.evaluate(() => { const b = document.querySelector('main button[id$="-go"], main button[id$="-start"]'); if (b) b.click(); });
  await p.waitForFunction(() => window.__sky, null, { timeout: 40000 });
  await p.evaluate((c) => { __sky.start(c, true); }, cls);
  await p.waitForFunction(() => __sky.G(), null, { timeout: 90000 });
  await p.evaluate(() => { __sky.god(true); });
  await p.waitForLoadState('networkidle').catch(() => {}); // 집·나무 그림까지 다 받은 뒤
  await sleep(2500);
  await p.evaluate(() => { __sky.close(); });
  await sleep(1200);
};
R['sky:au'] = { // 풀밭으로 나와 앞을 보고 섰을 때 발밑 빛
  hash: '#skydebug', vp: [960, 720], dpr: 5,
  run: async (p) => { await sky(p, 'trapper'); await p.mouse.move(330, 420); await p.mouse.down(); await sleep(900); await p.mouse.move(500, 520); await sleep(60); await p.mouse.up(); await sleep(900); },
  clip: () => [404, 270, 136, 102], // 발밑 빛이 카드에서도 보이게 가슴 아래만, 고리는 다 들어오게
};
R['sky:tr'] = {
  hash: '#skydebug', vp: [960, 720], dpr: 4,
  run: async (p) => { await sky(p, 'windcaller'); await p.mouse.move(180, 420); await p.mouse.down(); await sleep(1300); },
  clip: () => [402, 186, 190, 142.5], // 뒤에 남는 깃털·별가루가 카드에서도 보이게 가까이
};

/* ---------- 빙글 탑: 그림 확인용 장면(look.html)에서 탑만 가까이 ---------- */
R['binggeul:d'] = {
  vp: [840, 630], dpr: 1,
  run: async (p, j) => {
    await p.goto(`${BASE}/binggeul-app/look.html?shot=1&freeze=1&skin=${j.id}`, { waitUntil: 'load' });
    await p.waitForFunction(() => window.__bg, null, { timeout: 120000 }); await sleep(6000); // 돌 무늬·빛 파일이 다 올 때까지
    await p.evaluate(() => { const B = window.__bg; B.renderer.setAnimationLoop(null); B.jellies.forEach((o) => { o.g.visible = false; }); B.camera.fov = 30; B.camera.position.set(9.4, 19.4, 26.6); B.camera.lookAt(0, 3, 0); B.camera.updateProjectionMatrix(); B.camera.updateMatrixWorld(); B.renderer.render(B.scene, B.camera); });
  },
  clip: () => [0, 0, 840, 630],
};

async function shoot(browser, job) {
  const key = `${job.g}:${job.k}`, r = job.k === 'cheer' ? R.cheer : R[key];
  if (!r) return `${key}: 조리법이 없어요`;
  const ctx = await browser.newContext({ viewport: { width: r.vp[0], height: r.vp[1] }, deviceScaleFactor: r.dpr || 2, serviceWorkers: 'block' });
  const bare = job.k === 'd' && job.g === 'starlight' ? (t) => t.replace('i < 70; i++) stars.push', 'i < 0; i++) stars.push') : (t) => t; // 크게 찍으면 배경 별이 흰 네모로 보여서 기체 그림에서만 뺀다
  await ctx.route(/\/(games\/\w+\.html|js\/(starlight|survivor|dodge|cheer)\.js)/, async (rt) => { const re = await rt.fetch(); await rt.fulfill({ response: re, body: bare(sharp(await re.text())) }); });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(([d, day]) => {
    try { localStorage.setItem('nr_bonus', d); for (const k of ['sl_mute', 'tt_mute', 'dg_mute', 'sv_mute', 'tw_mute']) localStorage.setItem(k, '1'); localStorage.setItem('sl_big', '0'); } catch (e) {}
    let sd = 20261227; Math.random = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296; // 찍을 때마다 같은 장면
    const D = Date, off = Date.parse(day + 'T12:00:00+09:00') - D.now(); // 오늘의 판이 날마다 달라서 날짜를 고정(모든 꾸미기가 열린 날)
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
  }, [JSON.stringify(bonusState(job)), job.ssn ? SEASON_DAY[job.ssn] : r.day ? r.day(job) : '2027-03-01']);
  await page.goto(`${BASE}/games/${r.game || job.g}.html${r.hash || ''}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.addStyleTag({ content: '.btoast{display:none!important}' });
  // 계절 꾸미기는 파일 하나씩 따로 온다(build.py Bonus.part): 다 온 뒤에 찍는다
  await page.waitForFunction(() => !window.Bonus || !Bonus._pt || Object.keys(Bonus._pt).every((k) => window.NRS && NRS[k]), null, { timeout: 15000 });
  await sleep(400);
  await r.run(page, job);
  const [x, y, w, h] = await r.clip(page, job);
  const file = (t) => path.join(OUT, `${job.g}-${job.k}-${job.id}${job.ssn ? '-' + job.ssn : ''}${t}.png`), clip = { x, y, width: w, height: h };
  await page.screenshot(FULL ? { path: file('') } : { path: file(''), clip });
  if (r.run2) { await r.run2(page, job); await page.screenshot(FULL ? { path: file('@2') } : { path: file('@2'), clip }); } // shopshots.py 가 비스듬히 반씩 붙인다
  await ctx.close();
  return errs.length ? `${key}:${job.id}: ${errs[0]}` : '';
}

(async () => {
  const jobs = JSON.parse(fs.readFileSync(JOBS, 'utf8'));
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  let bad = 0;
  await Promise.all(Array.from({ length: +process.env.N || 4 }, async () => {
    while (jobs.length) {
      const j = jobs.shift();
      try { const e = await shoot(browser, j); if (e) { bad++; console.error(e); } } catch (e) { bad++; console.error(`${j.g}:${j.k}:${j.id}: ${e.message.split('\n')[0]}`); }
    }
  }));
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
