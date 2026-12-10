/* 4zzz-bossobj.js — 우두머리 단계마다 목표(12/9 r45 블라인드 '우두머리 싸움은 체력만 깎음', BK '스토리 라인대로' · '적 숫자만 늘리면 지루').
   적을 더 부르지 않고 우두머리 무늬를 읽게 하는 목표 셋. 이루면 바로 보상(긴 빈틈·금화). PC 왼쪽 위 목표 카드(4zzx)와 같은 자리, 휴대폰은 알림 한 줄.
   1단계 빈틈 노리기: 우두머리가 멈춰 선 빈틈에 3번 치기 → 2.4초 쓰러짐(빈틈 피해 +30% 그대로).
   2단계 예고 피하기: 우두머리 기술 4번을 한 대도 안 맞고 넘기기(맞으면 처음부터) → 2.4초 쓰러짐.
   3단계 끝장내기: 30초 안에 쓰러뜨리기 → 금화 +40.
   #skydebug-bobjoff 로 끔. */
const BOBJ = { off: /bobjoff/.test(location.hash),
  T: [{ n: '빈틈 노리기', d: '우두머리가 멈춰 선 빈틈에 때려요', q: 3 }, { n: '예고 피하기', d: '붉은 예고 칸을 피해 기술을 버텨요. 맞으면 처음부터', q: 4 }, { n: '끝장내기', d: '시간 안에 쓰러뜨리면 금화를 더 받아요', q: 30 }] };
function bobjOf() { const R = RN.room; if (BOBJ.off || !R || R.done || !R.boss || R.boss.dead || !R.boss.r3B) return null; const Bo = R.boss.r3B;
  if (!Bo.ob || Bo.ob.ph !== Bo.ph) Bo.ob = { ph: Bo.ph, c: 0, ok: 0, t0: R.t, st: Bo.st, hp: R.boss.hp, php: G.P.hp, win: 0 }; return Bo.ob; }
function bobjDone(R, Bo, o) { o.ok = 1; const m = R.boss; sfx('pick');
  if (o.ph < 2) { Bo.st = 'rec'; Bo.t = 2.4; m.an = 'hurt'; RN3.hz = RN3.hz.filter(h => h.m !== m); say(`${BOBJ.T[o.ph].n} 성공! 우두머리가 휘청여요`, '#ffe27a'); }
  else { G.P.gold = (G.P.gold || 0) + 40; G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: '+40', c: '#ffd166' }); say(`${BOBJ.T[2].n} 성공! 금화 +40`, '#ffe27a'); } }
{ const f = rnTick; rnTick = function (dt) { const r = f.apply(this, arguments); try { const R = RN.room, o = bobjOf(); if (!o || o.ok || G.P.dead) return r; const m = R.boss, Bo = m.r3B, P = G.P;
    if (Bo.st === 'intro' || Bo.st === 'roar') { o.t0 = R.t; o.hp = m.hp; o.php = P.hp; o.st = Bo.st; return r; }
    if (o.ph === 0) { if (Bo.st !== 'rec') o.win = 0; else if (m.hp < o.hp && !o.win) { o.win = 1; o.c++; } }
    else if (o.ph === 1) { if (P.hp < o.php - .5) o.c = 0; else if (o.st === 'act' && Bo.st !== 'act') o.c++; }
    else if (R.t - o.t0 > BOBJ.T[2].q) o.ok = -1;
    o.hp = m.hp; o.php = P.hp; o.st = Bo.st; if (o.ph < 2 && o.c >= BOBJ.T[o.ph].q) bobjDone(R, Bo, o); } catch (e) { } return r; }; }
/* 3단계 끝장: 우두머리가 쓰러지는 순간 시간 안이면 보상 */
{ const f = rnTick; rnTick = function (dt) { const r = f.apply(this, arguments); try { const R = RN.room, m = R && R.boss, Bo = m && m.r3B, o = Bo && Bo.ob;
  if (!BOBJ.off && o && o.ph === 2 && !o.ok && m.dead) { if (R.t - o.t0 <= BOBJ.T[2].q + .5) bobjDone(R, Bo, o); else o.ok = -1; } } catch (e) { } return r; }; }
function bobjProg(o, R) { const T = BOBJ.T[o.ph]; if (o.ok > 0) return [1, '성공', '#ffe27a']; if (o.ok < 0) return [0, '시간 끝', '#a6998a'];
  if (o.ph === 2) { const left = Math.max(0, T.q - (R.t - o.t0)); return [left / T.q, `${Math.ceil(left)}초`, '#ff9a7a']; }
  return [o.c / T.q, `${o.c} / ${T.q}`, o.ph ? '#bfe8ff' : '#ffe27a']; }
{ const f = rnHud; rnHud = function () { const r = f.apply(this, arguments); try { const R = RN.room, o = bobjOf(); if (o && !TOUCH.on && !PANEL && !TOSS.hud && typeof objCardDraw === 'function') { const T = BOBJ.T[o.ph], [v, t, c] = bobjProg(o, R); objCardDraw(`${o.ph + 1}단계 · ${T.n}`, t, v, c, T.d); } } catch (e) { } return r; }; }
/* 휴대폰: 카드 대신 단계가 바뀔 때 목표 한 줄 */
{ let last = ''; const f = rnTick; rnTick = function (dt) { const r = f.apply(this, arguments); try { if (!TOUCH.on) return r; const R = RN.room, o = bobjOf(); if (!o) { last = ''; return r; } const k = R.boss.r3B.st === 'intro' ? '' : `${o.ph}`; if (k && k !== last) { last = k; later(1.4, () => say(`${BOBJ.T[o.ph].n}: ${BOBJ.T[o.ph].d}`, '#ffe27a')); } } catch (e) { } return r; }; }
if (/skydebug/.test(location.hash)) { window.__bobj = () => { const R = RN.room, o = bobjOf(); return o && { ph: o.ph, c: o.c, ok: o.ok, st: R.boss.r3B.st }; }; window.__bhp = (k, dead) => { const m = RN.room && RN.room.boss; if (!m) return; if (k > 1) m.hp -= k; else m.hp = m.mhp * k; if (dead) { m.hp = 0; m.dead = 1; } }; }
/* 12/9 r46 '주인공이 우두머리 몸 위에 겹쳐 그려짐': 큰 우두머리 몸 안으로는 못 들어가게 살짝 밀어냄(돌진에 맞는 판정은 그대로) */
{ const f = rnTick; rnTick = function (dt) { const r = f.apply(this, arguments); try { if (BOBJ.off) return r; const R = RN.room, m = R && R.boss, P = G.P; if (!m || m.dead || !m.r3B || P.dead) return r;
    const dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy), rb = (m.r || 1) * 1.05 + .35 + (dx + dy < 0 ? .7 : 0); /* 보스 그림 뒤(화면 위)로 들어가면 몸에 파묻혀 보임 → 뒤쪽은 조금 더 밀어냄 */ if (d >= rb) return r; const ux = d > .01 ? dx / d : 1, uy = d > .01 ? dy / d : 0, k = Math.min(1, dt * 14) * (rb - d), nx = P.x + ux * k, ny = P.y + uy * k;
    if (walk(G.Wd, nx, ny)) { P.x = nx; P.y = ny; } } catch (e) { } return r; }; }
/* 12/9 r46·r47 블라인드 둘 다 '우두머리는 굵은 검은 외곽선으로 오려 붙인 스티커': 하늘길 우두머리는 짙은 8방향 테(eliteRim)를 빼고
   그림 자체의 얇은 테도 깎음(static/img/sky keeper·cogkeeper·rustship 바깥 짙은 1px 지움) → 지형·주인공과 같은 부드러운 가장자리. 바닥 그림자·예고 장판으로 자리는 보임. */
{ const f = eliteRim; eliteRim = function (m) { if (!BOBJ.off && m && m.r3B && !m.toss) return; return f.apply(this, arguments); }; }
{ const f = rimSolid; rimSolid = function (m) { if (!BOBJ.off && m && m.r3B && !m.toss) return m.flash > 0 ? 'rgba(255,236,200,.85)' : 'rgba(255,236,200,.28)'; return f.apply(this, arguments); }; } /* 짙은 번진 테(mobRimOver) 대신 옅은 밝은 테, 맞을 때만 또렷 */
