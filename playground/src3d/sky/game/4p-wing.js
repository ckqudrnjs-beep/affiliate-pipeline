// 날개·레벨 겉모습(BK 12/6 '레벨별로 캐릭터 외관 효과나 날개 아이템'): 겉모습만, 능력 영향 없음.
// 날개 그림 static/img/sky/wings.webp (힉스필드 1장, 3크레딧): 320x200 칸 6개(3x2). 반쪽씩 나눠 그려서 퍼덕임은 코드로.
const WINGS = [
  { n: '구름깃 날개', how: '40레벨', ok: P => P.lv >= 40 },
  { n: '새벽 날개', how: '50레벨', ok: P => P.lv >= 50 },
  { n: '바람결 날개', how: '7장 끝판 보스', ok: P => !!(P.flags.wk && P.flags.wk.windlord) },
  { n: '숲덩굴 날개', how: '4장 보스', ok: P => !!(P.flags.wk && P.flags.wk.oldtree) },
  { n: '별빛 날개', how: '60레벨', ok: P => P.lv >= 60 },
  { n: '무지개 수정 날개', how: '어려움 이상에서 7장 끝판 보스', ok: P => !!(P.flags.wk && P.flags.wk.windlord2) },
  // 바람탑 보상(12/6): 그림은 위 칸을 물들여 쓴다(크레딧 0)
  { n: '탑지기 금빛 날개', how: '바람탑 10층', ok: P => (P.flags.twMax || 0) >= 10, base: 2, tint: '#ffc23a' },
  { n: '폭풍탑 보랏빛 날개', how: '바람탑 25층', ok: P => (P.flags.twMax || 0) >= 25, base: 4, tint: '#a85aff' }];
// 물들인 날개 칸 하나(320x200)를 캔버스로 만들어 기억
function wingTint(i) { const w = WINGS[i], k = 'wingT' + i; if (IM[k]) return IM[k]; const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d'), b = w.base;
  g.drawImage(IM.wings, (b % 3) * 320, (b / 3 | 0) * 200, 320, 200, 0, 0, 320, 200); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .55; g.fillStyle = w.tint; g.fillRect(0, 0, 320, 200);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = .12; g.fillRect(0, 0, 320, 200); return IM[k] = c; }
// 레벨 단계 겉모습: 20 오르는 빛가루 · 30 몸 둘레 빛 · 40부터 날개
const LOOK_LV = [20, 30, 40];
function wingsOwned(P) { return WINGS.map((w, i) => w.ok(P) ? i : -1).filter(i => i >= 0); }
// 새로 얻은 날개는 알림(처음 얻으면 저절로 달아 줌)
function wingCheck(P) { const seen = P.flags.wseen || (P.flags.wseen = []); for (const i of wingsOwned(P)) if (!seen.includes(i)) { seen.push(i);
  if (P.flags.wing == null || P.flags.wing < 0) P.flags.wing = i; say('새 날개! ' + WINGS[i].n + ' · 캐릭터 창에서 바꿀 수 있어요', '#ffe08a'); sfx('lvl'); } }
function wingBoss(P, m) { const w = P.flags.wk || (P.flags.wk = {}); if (m.t === 'oldtree') w.oldtree = 1; if (m.t === 'windlord') { w.windlord = 1; if ((P.diff || 0) >= 1) w.windlord2 = 1; } wingCheck(P); }
function wingNow(P) { const i = P.flags.wing; return i != null && i >= 0 && WINGS[i] && WINGS[i].ok(P) ? i : -1; }
// 날개 그리기: 몸 뒤(앞·옆을 볼 때) 또는 몸 앞(등을 보일 때). front=1이면 앞쪽 차례
function drawWings(P, sx, sy, front) { const i = wingNow(P); if (i < 0) return; const back = P.dir >= 5 && P.dir <= 7; if (!!front !== back) return;
  if (!IM.wings) { if (!LAZY.wings) { LAZY.wings = 1; const im = new Image(); im.onload = () => { IM.wings = im; }; im.src = IMG + 'wings.webp?v=__ASSETV__'; } return; }
  const W = WINGS[i], src = W.tint ? wingTint(i) : IM.wings, cx = W.tint ? 0 : (i % 3) * 320, cy = W.tint ? 0 : (i / 3 | 0) * 200, run = P.an === 'run', t = G.t, side = P.dir === 0 || P.dir === 4,
    fl = run ? Math.sin(t * 11) * .22 : Math.sin(t * 2.6) * .09 + .02, bob = run ? Math.sin(t * 11) * 1.5 : Math.sin(t * 2.6) * 1.2,
    H = 70, ax = sx + (side ? (P.dir === 0 ? -6 : 6) : 0), ay = sy - 40 + bob;
  x.save(); x.globalAlpha = (x.globalAlpha || 1) * (back ? .95 : 1);
  for (const s of [-1, 1]) { x.save(); x.translate(ax, ay); x.rotate(s * fl); x.scale(side ? .55 : 1, 1);
    // 왼쪽 반은 칸의 왼쪽 절반, 오른쪽 반은 오른쪽 절반. 날개 뿌리(가운데 아래쪽)를 돌림 중심으로
    if (s < 0) x.drawImage(src, cx, cy, 160, 200, -56, -H * .62, 56, H); else x.drawImage(src, cx + 160, cy, 160, 200, 0, -H * .62, 56, H);
    x.restore(); }
  x.restore(); }
// 레벨 단계 빛: 발밑·몸 둘레
function drawLvLook(P, sx, sy) { const c = CLSC[P.cls] || '#fff', t = G.t;
  if (P.lv >= LOOK_LV[0]) { x.save(); x.fillStyle = c; for (let i = 0; i < 4; i++) { const k = (t * .5 + i / 4) % 1, a = i * 1.7 + t * .4; x.globalAlpha = (1 - k) * .8; x.beginPath(); x.arc(sx + Math.cos(a) * 16, sy - 4 - k * 46, 1.8 * (1 - k * .5), 0, TAU); x.fill(); } x.restore(); }
  if (P.lv >= LOOK_LV[1]) { const g = x.createRadialGradient(sx, sy - 34, 6, sx, sy - 34, 40), pu = .18 + Math.sin(t * 2) * .06; g.addColorStop(0, c + '00'); g.addColorStop(.6, c + Math.round(pu * 255).toString(16).padStart(2, '0')); g.addColorStop(1, c + '00'); x.save(); x.fillStyle = g; x.beginPath(); x.ellipse(sx, sy - 34, 40, 46, 0, 0, TAU); x.fill(); x.restore(); } }
// 캐릭터 창: 날개 고르기
function wingHtml(P) { const own = wingsOwned(P), cur = wingNow(P);
  return `<h4>날개 <small style="color:#8a7458">겉모습만 바뀌어요</small></h4><div class="sk-acts" style="flex-wrap:wrap">` + WINGS.map((w, i) => own.includes(i) ? `<button class="sk-b${cur === i ? ' p' : ''}" data-a="wing" data-i="${i}">${w.n}</button>` : `<button class="sk-b" disabled title="${w.how}">🔒 ${w.how}</button>`).join('')
    + (cur >= 0 ? '<button class="sk-b" data-a="wing" data-i="-1">날개 접기</button>' : '') + '</div>'; }
