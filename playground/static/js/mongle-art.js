/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 몽글숲 아지트 — 그림 모음. 몽글이 몸은 3D 렌더 아틀라스(/img/mongle/mongle3d.webp), 나머지는 코드로 그림
// 모든 함수는 (ctx, x, y, s, opt) 형태. s = 배율(1 = 기본 크기 약 100px)
(function (W) {
  'use strict';
  const TAU = Math.PI * 2;
  const A = {};

  // 색 도우미
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, t) { const x = hex(a), y = hex(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',') + ')'; }
  function rgba(h, a) { const x = hex(h); return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')'; }
  A.mix = mix; A.rgba = rgba;

  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  A.rr = rr;
  function glow(c, x, y, r, col, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
  }
  A.glow = glow;

  // ── 몽글이 색 테마 (성장 갈래·꾸미기 색)
  A.PAL = {
    mint:  { hi: '#f4fff6', mid: '#a8ecc8', lo: '#5fbf98', line: '#2f7d68', belly: '#fffbe9', leaf: '#7fd36a', leafLo: '#3f9a47' },
    peach: { hi: '#fff6ef', mid: '#ffc4a8', lo: '#ee8f78', line: '#a5524a', belly: '#fff6e6', leaf: '#ffb35c', leafLo: '#d1712c' },
    sky:   { hi: '#f4fbff', mid: '#b4dcff', lo: '#6fa6e8', line: '#3b5f9e', belly: '#fffaf0', leaf: '#9be0ff', leafLo: '#4b9fd1' },
    lilac: { hi: '#fbf5ff', mid: '#d9c2ff', lo: '#9f80e6', line: '#5b4596', belly: '#fff8f2', leaf: '#ff9ccf', leafLo: '#c45a92' },
  };

  // ── 몽글이: stage 0 씨앗 · 1 새싹 · 2 꼬마 · 3 어른(갈래 branch: 'power'|'wise'|'heart')
  // opt: {pal, stage, branch, t(시간), blink, look(-1..1), mood('happy'|'idle'|'sleep'), bag, 옷: hat, scarf, hanbok, berry, duck, acorn, deer(+ nose 코 불빛 0..1)}
  // ── 3D 렌더 몸 아틀라스 (원본 src3d/chars/render.html renderMongle, 칸 400x420, 1단위=3px, 기준점 200,395)
  const M3 = { img: null, ok: false, pals: ['mint', 'peach', 'sky', 'lilac'], cb: [] };
  try { const im = new Image(); im.onload = () => { M3.ok = true; M3.cb.forEach(f => { try { f(); } catch (e) {} }); }; im.src = '/img/mongle/mongle3d.webp?v=1'; M3.img = im; } catch (e) {}
  function draw3d(c, S, pal, st, br) {
    if (!M3.ok) return false; const r = M3.pals.indexOf(pal); if (r < 0 || st < 1) return false;
    const col = st === 1 ? 0 : st === 2 ? 1 : br === 'power' ? 2 : br === 'wise' ? 3 : 4;
    c.drawImage(M3.img, col * 400, r * 420, 400, 420, -200 / 3 * S, -395 / 3 * S, 400 / 3 * S, 420 / 3 * S);
    if (st === 3 && br === 'wise') glow(c, 0, -(st === 3 ? 74 : 66) * S - 18 * S, 22 * S, '#fff0a0', 0.4);
    return true;
  }
  A.ready3d = () => M3.ok;
  A.on3d = f => { M3.re = f; if (M3.ok) f(); else M3.cb.push(f); };
  // ── 3D 옷(설빔 한복·목도리·밀짚모자·딸기 모자·오리 튜브·도토리 모자·사슴 머리띠): 몸 아틀라스와 같은 칸·기준점의 그림을 몸 위에 얹음. 입거나 상점에 보일 때만 받아 옴
  // 만드는 법: cd src3d && npm ci && node chars/render.mjs mongle-<옷>  (hanbok scarf hat berry duck acorn deer)
  const MW = {};
  function wear3d(c, S, k, st, br) { // 1 = 그림, 0 = 받는 중(잠깐 안 그림), -1 = 못 받음(예전 2D 그림으로)
    if (!M3.ok) return -1; const w = MW[k] || (MW[k] = { s: 0 });
    if (!w.im) { w.im = new Image(); w.im.onload = () => { w.s = 1; try { if (M3.re) M3.re(); } catch (e) {} }; w.im.onerror = () => { w.s = -1; }; w.im.src = '/img/mongle/wear-' + k + '.webp?v=1'; }
    if (w.s === 1) { const col = st === 1 ? 0 : st === 2 ? 1 : br === 'power' ? 2 : br === 'wise' ? 3 : 4; c.drawImage(w.im, col * 400, 0, 400, 420, -200 / 3 * S, -395 / 3 * S, 400 / 3 * S, 420 / 3 * S); }
    return w.s;
  }
  A.mongle = function (c, x, y, s, opt) {
    opt = opt || {};
    const P = A.PAL[opt.pal || 'mint'];
    const st = opt.stage == null ? 2 : opt.stage;
    const t = opt.t || 0;
    const bob = Math.sin(t * 3) * 2.2 * s;
    const sq = 1 + Math.sin(t * 3) * 0.025;
    c.save();
    c.translate(x, y);
    // 그림자
    const sh = c.createRadialGradient(0, 0, 0, 0, 0, 44 * s);
    sh.addColorStop(0, 'rgba(60,30,20,0.28)'); sh.addColorStop(1, 'rgba(60,30,20,0)');
    c.fillStyle = sh; c.save(); c.scale(1, 0.28); c.beginPath(); c.arc(0, 0, 44 * s * (st === 0 ? 0.6 : 1), 0, TAU); c.fill(); c.restore();

    if (st === 0) { drawSeed(c, s, P, t); c.restore(); return; }
    const size = st === 1 ? 0.78 : st === 2 ? 1 : 1.18;
    const S = s * size;
    c.translate(0, bob * 0.4);
    c.scale(1 / sq, sq);
    const H = st === 3 ? 74 : 66, Wd = st === 3 ? 44 : 42;
    // 3D 렌더 몸(발·몸·팔·새싹). 못 불러왔으면 예전 2D 그림.
    // 모자를 쓰면 챙과 모자 윗면 사이로 머리 테두리가 비어져 나오지 않게 그 띠만 빼고 그림
    const hatOn = opt.hat && (!M3.ok || MW.hat && MW.hat.s); // 모자 그림이 오기 전에 띠를 빼면 머리 위가 납작하게 잘려 보인다
    if (hatOn) { const [a, b] = st === 3 ? [-80, -62] : [-70, -54]; c.save(); c.beginPath(); c.rect(-90 * S, b * S, 180 * S, 100 * S); c.rect(-90 * S, -170 * S, 180 * S, (170 + a) * S); c.clip(); }
    const body3d = draw3d(c, S, opt.pal || 'mint', st, opt.branch); if (hatOn) c.restore();
    if (!body3d) {
      // 발
      for (const sx of [-1, 1]) {
        c.save(); c.translate(sx * 17 * S, -4 * S);
        const fg = c.createLinearGradient(0, -8 * S, 0, 6 * S); fg.addColorStop(0, P.mid); fg.addColorStop(1, P.lo);
        c.fillStyle = fg; c.strokeStyle = P.line; c.lineWidth = 2.4 * s;
        c.beginPath(); c.ellipse(0, 0, 11 * S, 7 * S, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
      }
      // 몸 (아래가 넓은 찹쌀떡 모양)
      c.beginPath();
      c.moveTo(0, -H * S);
      c.bezierCurveTo(26 * S, -H * S, Wd * S, -46 * S, Wd * S, -22 * S);
      c.bezierCurveTo(Wd * S, -4 * S, 26 * S, 2 * S, 0, 2 * S);
      c.bezierCurveTo(-26 * S, 2 * S, -Wd * S, -4 * S, -Wd * S, -22 * S);
      c.bezierCurveTo(-Wd * S, -46 * S, -26 * S, -H * S, 0, -H * S);
      c.closePath();
      const bg = c.createRadialGradient(-14 * S, -48 * S, 4 * S, 0, -26 * S, 56 * S);
      bg.addColorStop(0, P.hi); bg.addColorStop(0.45, P.mid); bg.addColorStop(1, P.lo);
      c.fillStyle = bg; c.fill();
      c.save(); c.clip();
      // 배 무늬
      const bl = c.createRadialGradient(0, -12 * S, 2 * S, 0, -12 * S, 26 * S);
      bl.addColorStop(0, rgba(P.belly.length === 7 ? P.belly : '#ffffff', 0.95)); bl.addColorStop(1, rgba(P.belly, 0));
      c.fillStyle = bl; c.beginPath(); c.ellipse(0, -10 * S, 26 * S, 20 * S, 0, 0, TAU); c.fill();
      // 오른쪽 아래 그늘 + 테두리 빛(림 라이트)
      const sd = c.createLinearGradient(-Wd * S, 0, Wd * S, 0);
      sd.addColorStop(0.55, 'rgba(0,0,0,0)'); sd.addColorStop(1, rgba(P.line, 0.22));
      c.fillStyle = sd; c.fillRect(-60 * S, -90 * S, 120 * S, 100 * S);
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3 * S;
      c.beginPath(); c.arc(-4 * S, -26 * S, 38 * S, -2.6, -1.9); c.stroke();
      c.restore();
      c.strokeStyle = P.line; c.lineWidth = 2.6 * s; c.lineJoin = 'round';
      c.stroke();
      // 팔(작은 손)
      const wave = opt.mood === 'happy' ? Math.sin(t * 8) * 0.35 : 0;
      for (const sx of [-1, 1]) {
        c.save(); c.translate(sx * (Wd - 3) * S, -24 * S); c.rotate(sx * (0.5 + (sx > 0 ? wave : 0)));
        const ag = c.createLinearGradient(0, -6 * S, 0, 8 * S); ag.addColorStop(0, P.mid); ag.addColorStop(1, P.lo);
        c.fillStyle = ag; c.strokeStyle = P.line; c.lineWidth = 2.2 * s;
        c.beginPath(); c.ellipse(sx * 6 * S, 4 * S, 6.5 * S, 9 * S, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
      }
      // 머리 위 잎(단계·갈래별)
      drawSprout(c, 0, -H * S + 2 * S, S, P, st, opt.branch, t);
    }
    // 얼굴 (세배할 땐 얼굴이 아래로 내려가 고개 숙인 모습)
    const bowD = (opt.bow || 0) * 9 * S; if (bowD) { c.save(); c.translate(0, bowD); }
    const lk = (opt.look || 0) * 3 * S;
    const blink = opt.mood === 'sleep' || (opt.blink && opt.blink > 0);
    if (opt.deer) redglow(c, lk, S, opt.nose || 0); // 코의 붉은 빛은 눈과 입 밑에
    for (const sx of [-1, 1]) {
      const ex = sx * 14 * S + lk, ey = -34 * S;
      if (opt.mood === 'sad' && !blink) { // 반쯤 감은 눈 + 처진 눈꺼풀
        c.save(); c.beginPath(); c.rect(ex - 8 * S, ey - 1.5 * S, 16 * S, 12 * S); c.clip();
        c.fillStyle = '#3a2a32'; c.beginPath(); c.ellipse(ex, ey, 6.4 * S, 8.6 * S, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(ex - 2 * S, ey + 2 * S, 1.8 * S, 0, TAU); c.fill(); c.restore();
        c.strokeStyle = '#3a2a2a'; c.lineWidth = 2.4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - 7.5 * S, ey - 1.5 * S - sx * 1.5 * S); c.lineTo(ex + 7.5 * S, ey - 1.5 * S + sx * 1.5 * S); c.stroke();
      } else if (opt.joy) { // 행복 '^^' 눈(쓰다듬은 뒤 1.5초)
        c.strokeStyle = '#3a2a2a'; c.lineWidth = 2.8 * s; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(ex - 6.5 * S, ey + 2 * S); c.lineTo(ex, ey - 5 * S); c.lineTo(ex + 6.5 * S, ey + 2 * S); c.stroke();
      } else if (blink) {
        c.strokeStyle = '#3a2a2a'; c.lineWidth = 2.6 * s; c.lineCap = 'round';
        c.beginPath(); c.arc(ex, ey - 2 * S, 6 * S, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
      } else {
        const eg = c.createLinearGradient(0, ey - 9 * S, 0, ey + 9 * S);
        eg.addColorStop(0, '#2b1d24'); eg.addColorStop(1, '#5a3a48');
        c.fillStyle = eg; c.beginPath(); c.ellipse(ex, ey, 6.4 * S, 8.6 * S, 0, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - 2 * S, ey - 3.4 * S, 2.6 * S, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(ex + 2.4 * S, ey + 3.4 * S, 1.3 * S, 0, TAU); c.fill();
      }
      const ch = c.createRadialGradient(sx * 25 * S, -24 * S, 0, sx * 25 * S, -24 * S, 8 * S);
      const bl = Math.min(1, opt.blush || 0), pf = opt.puff || 0, cr = 1 + bl * 0.35 + pf * 0.25;
      ch.addColorStop(0, 'rgba(255,110,135,' + (0.6 + bl * 0.3).toFixed(2) + ')'); ch.addColorStop(1, 'rgba(255,120,140,0)');
      if (pf > 0) { // 먹을 때 볼 부풂(몸 색 볼록 + 하이라이트)
        const pg = c.createRadialGradient(sx * 25 * S, -25 * S, 1, sx * 27 * S, -22 * S, 9.5 * S * pf); pg.addColorStop(0, rgba(P.hi, Math.min(1, pf))); pg.addColorStop(0.7, rgba(P.mid, Math.min(1, 0.95 * pf))); pg.addColorStop(1, rgba(P.mid, 0));
        c.fillStyle = pg; c.beginPath(); c.ellipse(sx * 27 * S, -22 * S, 9.5 * S * pf, 8.5 * S * pf, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,' + Math.min(0.6, 0.5 * pf).toFixed(2) + ')'; c.beginPath(); c.arc(sx * 25 * S, -26 * S, 2.4 * S * pf, 0, TAU); c.fill();
      }
      c.save(); c.translate(sx * 25 * S, -24 * S); c.scale(cr, cr); c.fillStyle = ch; c.beginPath(); c.ellipse(0, 0, 8 * S, 5.5 * S, 0, 0, TAU); c.fill(); c.restore();
    }
    // 입
    c.strokeStyle = '#4a2c30'; c.lineWidth = 2.2 * s; c.lineCap = 'round';
    c.beginPath();
    if (opt.mouthO > 0) { // 'O' 입(밥 먹을 때) — 크게 벌림
      const m = opt.mouthO; c.ellipse(lk, -21 * S, 6 * S * (0.55 + 0.45 * m), 7 * S * m + 1.2 * S, 0, 0, TAU); c.fillStyle = '#8a2a3a'; c.fill();
      c.stroke(); c.save(); c.beginPath(); c.ellipse(lk, -21 * S + 4 * S * m, 4 * S * m, 2.6 * S * m, 0, 0, TAU); c.fillStyle = '#ff8a9a'; c.fill(); c.restore(); c.beginPath(); }
    else if (opt.mood === 'happy') { c.moveTo(-5 * S + lk, -25 * S); c.quadraticCurveTo(lk, -18 * S, 5 * S + lk, -25 * S); c.fillStyle = '#e8606e'; c.fill(); }
    else if (opt.mood === 'sad') { c.moveTo(-4.5 * S + lk, -21.5 * S); c.quadraticCurveTo(lk, -26.5 * S, 4.5 * S + lk, -21.5 * S); }
    else { c.moveTo(-4.5 * S + lk, -25 * S); c.quadraticCurveTo(-2.2 * S + lk, -22 * S, lk, -24.5 * S); c.quadraticCurveTo(2.2 * S + lk, -22 * S, 4.5 * S + lk, -25 * S); }
    c.stroke();
    // 배 앞에 모은 두 손: 다 먹고 배 두드리기(tummy), 한복 세배(bow). 옷을 입었으면 옷을 그린 뒤 그 위에(옷 뒤로 들어가면 초록 고리로 보였음, 비평 12/28)
    const dressed = opt.hanbok || opt.scarf || opt.duck, bowH = opt.hanbok && opt.bow > 0.15 ? opt.bow : 0;
    const hands = () => {
      for (const sx of [-1, 1]) { const ty = bowH ? (-10 + 4.5 * bowH) * S : -9 * S - opt.tummy * 5 * S;
        // 속이 찬 손(테두리 고리 대신 그림자·윗면 빛·손끝 선) — 배와 같은 색이라 테두리만 있으면 고리처럼 보였음
        c.save(); c.translate(sx * (20 - 13.5 * bowH) * S, ty); c.rotate(sx * -0.55); const pg = c.createLinearGradient(0, -6 * S, 0, 6 * S); pg.addColorStop(0, P.hi); pg.addColorStop(0.45, P.mid); pg.addColorStop(1, P.lo);
        c.shadowColor = 'rgba(60,40,30,0.28)'; c.shadowBlur = 4 * S; c.shadowOffsetY = 2 * S; c.fillStyle = pg; c.beginPath(); c.ellipse(0, 0, 8 * S, 6 * S, 0, 0, TAU); c.fill(); c.shadowColor = 'transparent';
        c.strokeStyle = P.line; c.lineWidth = 2 * s; c.lineCap = 'round'; c.beginPath(); c.ellipse(0, 0, 8 * S, 6 * S, 0, dressed ? 0 : Math.PI * 0.9, dressed ? TAU : Math.PI * 2.1); c.stroke();
        c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(-sx * 2 * S, 2 * S); c.lineTo(-sx * 2 * S, 5 * S); c.moveTo(sx * 2 * S, 2.5 * S); c.lineTo(sx * 2 * S, 5.5 * S); c.stroke(); c.restore();
        if (!bowH && opt.tummy > 0.85) { c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(sx * 31 * S, ty - 4 * S); c.lineTo(sx * 36 * S, ty - 7 * S); c.moveTo(sx * 31 * S, ty + 1 * S); c.lineTo(sx * 37 * S, ty + 1 * S); c.stroke(); } }
    };
    if (opt.tummy > 0 && !dressed) hands();
    if (st === 3) adultMark(c, S, opt.branch, t, Wd, H, opt.hanbok || opt.duck, opt.berry || opt.acorn || opt.deer || opt.hat); // 모자를 쓰면 잎 두건 끝이 챙 밑으로 비어져 나오지 않게 뺌
    if (opt.deer) rednose(c, lk, S, opt.nose || 0); // 빨간 코는 얼굴을 따라 움직이게 여기서. 안경(똑똑이)보다 뒤에 그려야 코가 안 갈라진다
    if (bowD) c.restore();
    // 꾸미기
    if (opt.hanbok) { if (wear3d(c, S, 'hanbok', st, opt.branch) < 0) drawHanbok(c, S, Wd);
      if (st === 3 && opt.branch === 'power') { c.save(); c.translate(-(Wd + 6) * S, -11 * S); c.rotate(-0.3); acornShape(c, 0, 0, 0.55 * S); c.restore(); } } // 손에 든 도토리는 소매 앞으로
    if (opt.scarf && wear3d(c, S, 'scarf', st, opt.branch) < 0) drawScarf(c, S, opt.scarf, Wd);
    if (opt.duck) wear3d(c, S, 'duck', st, opt.branch);
    if (bowH || (dressed && opt.tummy > 0)) hands();
    if (opt.bag) drawBag(c, S, Wd);
    if (opt.hat && wear3d(c, S, 'hat', st, opt.branch) < 0) drawHat(c, S, H, opt.hat);
    for (const k of ['berry', 'acorn', 'deer']) if (opt[k]) wear3d(c, S, k, st, opt.branch);
    if (opt.duck && opt.berry) { c.save(); c.beginPath(); c.rect(29 * S, -70 * S, 60 * S, 76 * S); c.clip(); wear3d(c, S, 'duck', st, opt.branch); c.restore(); } // 모자 방울이 오리 얼굴을 가리지 않게 오리 머리만 앞으로
    if (opt.mood === 'sleep') {
      c.fillStyle = 'rgba(90,80,140,0.8)'; c.font = 'bold ' + (12 * S) + 'px Jua, sans-serif';
      c.fillText('z', 30 * S, -70 * S + Math.sin(t * 2) * 3 * S); c.font = 'bold ' + (16 * S) + 'px Jua, sans-serif'; c.fillText('Z', 40 * S, -84 * S + Math.sin(t * 2 + 1) * 3 * S);
    }
    c.restore();
  };

  // 어른 갈래 표시(코드 그림): 볼 무늬 + 작은 소품 — 든든(도토리 주근깨·손에 든 도토리·잎 두건), 반짝(별 볼·동그란 안경·도는 별), 포근(하트 볼·떠오르는 하트·꽃 목걸이)
  function star(c, x, y, r, col) { c.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? r * 0.45 : r, a = -Math.PI / 2 + j * Math.PI / 5; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fillStyle = col; c.fill(); }
  function heart(c, x, y, r, col) { c.beginPath(); c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.fillStyle = col; c.fill(); }
  const NOSE_Y = -31; // 두 눈 사이(입과 붙으면 콧수염처럼 보임)
  function redglow(c, x, S, g) { // 코 둘레의 붉은 빛과 짧은 빛살. g = 반짝임 0..1. 밝은 몸 위에서 하얗게 날아가지 않게 겹쳐 칠함
    const y = NOSE_Y * S, R = (6.4 + 5.4 * g) * S, h = c.createRadialGradient(x, y, 2 * S, x, y, R); h.addColorStop(0, 'rgba(255,72,56,' + (0.3 + 0.4 * g).toFixed(3) + ')'); h.addColorStop(0.55, 'rgba(255,96,76,' + (0.1 + 0.16 * g).toFixed(3) + ')'); h.addColorStop(1, 'rgba(255,110,90,0)'); c.fillStyle = h; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    if (g > 0.3) { c.save(); c.translate(x, y); c.strokeStyle = 'rgba(255,176,96,' + Math.min(0.95, g).toFixed(2) + ')'; c.lineWidth = 1.1 * S; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const e = i % 2 ? 1 : 0.66, r = 4.6 + 1.4 * g; c.beginPath(); c.moveTo(0, -r * S); c.lineTo(0, -(r + 3 * e * g) * S); c.stroke(); c.rotate(TAU / 8); } c.restore(); }
  }
  function rednose(c, x, S, g) { // 사슴 머리띠의 빨간 코
    const y = NOSE_Y * S, r = 3.6 * S * (1 + g * 0.16);
    const q = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1); q.addColorStop(0, '#ffd9cc'); q.addColorStop(0.35, '#ff5a48'); q.addColorStop(1, '#c0182c');
    c.fillStyle = q; c.beginPath(); c.ellipse(x, y, r, r * 0.88, 0, 0, TAU); c.fill(); c.strokeStyle = '#7a0f1e'; c.lineWidth = 0.9 * S; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(x - r * 0.34, y - r * 0.36, r * 0.24, r * 0.17, -0.5, 0, TAU); c.fill();
  }
  function adultMark(c, S, br, t, Wd, H, body, head) { // body·head = 그 자리에 옷을 입었는지(겹치는 표시는 뺌)
    c.save();
    if (br === 'power') {
      c.fillStyle = '#a8673a'; for (const sx of [-1, 1]) for (const [dx, dy] of [[-3, -1], [2, -3], [3, 2]]) { c.beginPath(); c.arc(sx * 25 * S + dx * S, -24 * S + dy * S, 1.5 * S, 0, TAU); c.fill(); }
      if (!body) { c.save(); c.translate(-(Wd + 4) * S, -14 * S); c.rotate(-0.3); acornShape(c, 0, 0, 0.55 * S); c.restore(); } // 한복이면 소매 위에 따로 그림
      if (head) { c.restore(); return; }
      c.strokeStyle = '#e07a3f'; c.lineWidth = 5 * S; c.lineCap = 'round'; c.beginPath(); c.moveTo(-26 * S, -(H - 14) * S); c.quadraticCurveTo(0, -(H - 6) * S, 26 * S, -(H - 14) * S); c.stroke();
      c.fillStyle = '#e07a3f'; c.beginPath(); c.ellipse(30 * S, -(H - 18) * S, 6 * S, 3 * S, -0.7, 0, TAU); c.fill(); c.beginPath(); c.ellipse(32 * S, -(H - 10) * S, 6 * S, 3 * S, 0.5, 0, TAU); c.fill();
    } else if (br === 'wise') {
      for (const sx of [-1, 1]) star(c, sx * 25 * S, -24 * S, 5 * S, '#ffc83a');
      c.strokeStyle = '#c99a2a'; c.lineWidth = 1.8 * S; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 14 * S, -34 * S, 10.5 * S, 0, TAU); c.stroke(); } c.beginPath(); c.moveTo(-3.5 * S, -35 * S); c.lineTo(3.5 * S, -35 * S); c.stroke();
      for (let i = 0; i < 3; i++) { const a = t * 1.4 + i * TAU / 3; star(c, Math.cos(a) * 40 * S, -(H + 4) * S + Math.sin(a) * 9 * S, 4 * S, '#ffe27a'); }
    } else {
      for (const sx of [-1, 1]) heart(c, sx * 25 * S, -24 * S, 4.5 * S, '#ff6f96');
      for (let i = 0; i < 2; i++) { const p = (t * 0.5 + i * 0.5) % 1; c.globalAlpha = 1 - p; heart(c, (i ? 30 : -32) * S, -(H - 10 + p * 30) * S, 5 * S, '#ff8fb0'); } c.globalAlpha = 1;
      if (!body) for (let i = 0; i < 5; i++) { const x = (-20 + i * 10) * S, y = -6 * S + Math.abs(i - 2) * -3 * S; flower(c, x, y, 3.6 * S, '#ffd1e3', '#ff7fae', 5, t); }
    }
    c.restore();
  }
  function leaf(c, x, y, len, wid, ang, col, lo, s) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(len * 0.3, -wid, len * 0.75, -wid, len, 0);
    c.bezierCurveTo(len * 0.75, wid * 0.8, len * 0.3, wid * 0.8, 0, 0);
    const g = c.createLinearGradient(0, -wid, 0, wid); g.addColorStop(0, col); g.addColorStop(1, lo);
    c.fillStyle = g; c.fill(); c.strokeStyle = mix(lo, '#000000', 0.25); c.lineWidth = 1.8 * s; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.2 * s;
    c.beginPath(); c.moveTo(len * 0.1, 0); c.quadraticCurveTo(len * 0.5, -wid * 0.15, len * 0.85, 0); c.stroke();
    c.restore();
  }
  A.leaf = leaf;
  const OAK = [['#ffcf5c', '#c07a18'], ['#f59a3c', '#b04a16'], ['#e0683a', '#8f2c14'], ['#c98a4a', '#7a4a20']];
  A.oak = function (c, x, y, s, r, i, flip) { // 마른 참나무 잎(둥글게 패인 가장자리). s 1 = 길이 20, flip = 뒤집히며 납작해진 정도 -1..1
    const p = bake('oak' + i, 20, 28, 10, 14, c => {
      const L = 22, e = v => 6.6 * (0.1 + 0.9 * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.95)), 0.6)) * (0.7 + 0.3 * v) * (0.56 + 0.44 * Math.pow(Math.abs(Math.sin(v * Math.PI * 4)), 0.55)) * (v > 0.94 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.94) / 0.06, 2))) : 1);
      c.translate(0, 10); c.strokeStyle = '#6b3a18'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(0.6, 1.4, -0.4, 3.2); c.stroke();
      c.beginPath(); c.moveTo(0, 0); for (let k = 0; k <= 44; k++) c.lineTo(e(k / 44), -k / 44 * L); for (let k = 44; k >= 0; k--) c.lineTo(-e(k / 44), -k / 44 * L); c.closePath();
      c.fillStyle = lg(c, -5, -L, 5, 0, OAK[i]); c.fill(); c.strokeStyle = mix(OAK[i][1], '#2a0f04', 0.45); c.lineWidth = 0.8; c.stroke();
      c.strokeStyle = 'rgba(255,240,200,0.75)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, -0.6); c.lineTo(0, -L + 2.4); c.stroke(); c.lineWidth = 0.45; c.beginPath(); for (let k = 1; k < 5; k++) for (const q of [-1, 1]) { const Y = -L * (k * 0.2 - 0.08); c.moveTo(0, Y); c.lineTo(q * e(k * 0.2 + 0.06) * 0.72, Y - 3); } c.stroke();
    });
    c.save(); c.translate(x, y); c.rotate(r); c.scale(1, Math.max(0.28, Math.abs(flip))); if (flip < 0) c.globalAlpha *= 0.92; put(c, p, 0, 0, s); c.restore();
  };
  A.drip = function (c, x, y, r, ang) { // 튀는 물방울. ang = 날아가는 쪽
    c.save(); c.translate(x, y); c.rotate(ang + Math.PI / 2); c.beginPath(); c.moveTo(0, r * 1.9); c.bezierCurveTo(r * 0.5, r * 0.9, r, r * 0.5, r, -r * 0.1); c.arc(0, -r * 0.1, r, 0, Math.PI, true); c.bezierCurveTo(-r, r * 0.5, -r * 0.5, r * 0.9, 0, r * 1.9); c.closePath();
    const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#bfeaff'); g.addColorStop(1, '#4fb2e6'); c.fillStyle = g; c.fill(); c.strokeStyle = '#2f86bd'; c.lineWidth = 0.9; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(-r * 0.36, -r * 0.42, r * 0.26, r * 0.18, -0.6, 0, TAU); c.fill(); c.restore();
  };

  function drawSprout(c, x, y, S, P, st, br, t) {
    const sw = Math.sin(t * 2.2) * 0.12;
    c.save(); c.translate(x, y); c.rotate(sw);
    c.strokeStyle = P.leafLo; c.lineWidth = 3 * S; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 2 * S); c.quadraticCurveTo(2 * S, -8 * S, 0, -14 * S); c.stroke();
    if (st === 1) { leaf(c, 0, -13 * S, 16 * S, 6 * S, -2.6, P.leaf, P.leafLo, S); leaf(c, 0, -13 * S, 16 * S, 6 * S, -0.5, P.leaf, P.leafLo, S); }
    else if (st === 2) { leaf(c, 0, -13 * S, 22 * S, 8 * S, -2.7, P.leaf, P.leafLo, S); leaf(c, 0, -13 * S, 22 * S, 8 * S, -0.45, P.leaf, P.leafLo, S); leaf(c, 0, -14 * S, 14 * S, 5 * S, -1.6, P.leaf, P.leafLo, S); }
    else {
      leaf(c, 0, -13 * S, 24 * S, 8.5 * S, -2.75, P.leaf, P.leafLo, S); leaf(c, 0, -13 * S, 24 * S, 8.5 * S, -0.4, P.leaf, P.leafLo, S);
      if (br === 'power') { // 도토리 모자 갈래
        c.translate(0, -18 * S);
        acornShape(c, 0, 0, 0.75 * S);
      } else if (br === 'wise') { // 별꽃 갈래
        c.translate(0, -20 * S); flower(c, 0, 0, 9 * S, '#fff6b8', '#ffd24a', 5, t);
        glow(c, 0, 0, 22 * S, '#fff0a0', 0.5);
      } else { // 하트 꽃봉오리 갈래
        c.translate(0, -20 * S); flower(c, 0, 0, 9 * S, '#ffd1e3', '#ff7fae', 6, t);
      }
    }
    c.restore();
  }

  function flower(c, x, y, r, a, b, n, t) {
    c.save(); c.translate(x, y); c.rotate((t || 0) * 0.3);
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate(i / n * TAU);
      const g = c.createLinearGradient(0, 0, 0, -r * 1.4); g.addColorStop(0, b); g.addColorStop(1, a);
      c.fillStyle = g; c.strokeStyle = mix(b, '#000000', 0.3); c.lineWidth = r * 0.12;
      c.beginPath(); c.ellipse(0, -r * 0.75, r * 0.5, r * 0.8, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
    }
    c.fillStyle = '#ffcf4d'; c.beginPath(); c.arc(0, 0, r * 0.38, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(-r * 0.1, -r * 0.12, r * 0.13, 0, TAU); c.fill();
    c.restore();
  }
  A.flower = flower;

  function drawSeed(c, s, P, t) {
    const w = Math.sin(t * 2) * 0.06;
    c.save(); c.rotate(w);
    c.beginPath(); c.moveTo(0, -46 * s);
    c.bezierCurveTo(22 * s, -40 * s, 26 * s, -6 * s, 0, 2 * s);
    c.bezierCurveTo(-26 * s, -6 * s, -22 * s, -40 * s, 0, -46 * s);
    const g = c.createRadialGradient(-8 * s, -30 * s, 2 * s, 0, -20 * s, 34 * s);
    g.addColorStop(0, '#fff3d6'); g.addColorStop(0.5, '#e9b878'); g.addColorStop(1, '#a86c3a');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#6e4224'; c.lineWidth = 2.4 * s; c.stroke();
    c.strokeStyle = 'rgba(110,66,36,0.4)'; c.lineWidth = 1.6 * s;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 8 * s, -38 * s); c.quadraticCurveTo(i * 12 * s, -20 * s, i * 6 * s, -4 * s); c.stroke(); }
    // 감은 눈
    c.strokeStyle = '#3a2a2a'; c.lineWidth = 2.2 * s; c.lineCap = 'round';
    for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 7 * s, -20 * s, 3.6 * s, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
    leaf(c, 0, -45 * s, 12 * s, 4.5 * s, -1.2, P.leaf, P.leafLo, s);
    c.restore();
  }

  function acornShape(c, x, y, s) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(-12 * s, -2 * s); c.bezierCurveTo(-13 * s, 14 * s, -4 * s, 22 * s, 0, 24 * s); c.bezierCurveTo(4 * s, 22 * s, 13 * s, 14 * s, 12 * s, -2 * s); c.closePath();
    const g = c.createLinearGradient(-12 * s, 0, 12 * s, 0); g.addColorStop(0, '#f2b26b'); g.addColorStop(0.5, '#d27e3c'); g.addColorStop(1, '#9c5525');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#5f3216'; c.lineWidth = 1.8 * s; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(-5 * s, 6 * s, 2.4 * s, 5 * s, 0.2, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-15 * s, 0); c.bezierCurveTo(-15 * s, -12 * s, 15 * s, -12 * s, 15 * s, 0); c.quadraticCurveTo(0, 5 * s, -15 * s, 0);
    const g2 = c.createLinearGradient(0, -12 * s, 0, 4 * s); g2.addColorStop(0, '#a77a4c'); g2.addColorStop(1, '#6d4524');
    c.fillStyle = g2; c.fill(); c.stroke();
    c.strokeStyle = 'rgba(60,30,10,0.45)'; c.lineWidth = 1 * s;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 5 * s - 3 * s, -6 * s); c.lineTo(i * 5 * s + 3 * s, 0); c.stroke(); }
    c.strokeStyle = '#5f3216'; c.lineWidth = 2.4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -9 * s); c.quadraticCurveTo(2 * s, -14 * s, 5 * s, -15 * s); c.stroke();
    c.restore();
  }
  A.acorn = acornShape;

  function drawScarf(c, S, col, Wd) {
    c.save();
    c.beginPath(); c.moveTo(-Wd * 0.86 * S, -20 * S); c.quadraticCurveTo(0, -8 * S, Wd * 0.86 * S, -20 * S);
    c.lineTo(Wd * 0.9 * S, -13 * S); c.quadraticCurveTo(0, 0, -Wd * 0.9 * S, -13 * S); c.closePath();
    const g = c.createLinearGradient(0, -20 * S, 0, -6 * S); g.addColorStop(0, mix(col, '#ffffff', 0.3)); g.addColorStop(1, mix(col, '#000000', 0.2));
    c.fillStyle = g; c.fill(); c.strokeStyle = mix(col, '#000000', 0.45); c.lineWidth = 2 * S; c.stroke();
    c.beginPath(); c.moveTo(14 * S, -10 * S); c.quadraticCurveTo(20 * S, 4 * S, 16 * S, 10 * S); c.lineTo(24 * S, 8 * S); c.quadraticCurveTo(26 * S, -2 * S, 22 * S, -11 * S); c.closePath();
    c.fill(); c.stroke();
    c.restore();
  }
  function drawHanbok(c, S, Wd) { // 3D 그림을 못 받았을 때만 쓰는 간단한 두루마기(다홍 몸판·남색 깃·색동 소매)
    c.save(); c.lineJoin = 'round'; const L = '#5c1a30';
    for (const sx of [-1, 1]) { c.save(); c.translate(sx * Wd * 0.86 * S, -33 * S); c.rotate(-sx * 0.5); c.beginPath(); c.moveTo(-6 * S, 0); c.lineTo(6 * S, 0); c.lineTo(11 * S, 20 * S); c.lineTo(-11 * S, 20 * S); c.closePath(); c.save(); c.clip(); ['#e8425a', '#ffc93a', '#3fae74', '#fff6e6', '#3f7fdc', '#ff93b8', '#2b3f8f'].forEach((q, i) => { c.fillStyle = q; c.fillRect(-14 * S, i * 2.9 * S, 28 * S, 3 * S); }); c.restore(); c.strokeStyle = L; c.lineWidth = 1.8 * S; c.stroke(); c.restore(); }
    c.beginPath(); c.moveTo(-Wd * 0.94 * S, -30 * S); c.quadraticCurveTo(0, 2 * S, Wd * 0.94 * S, -30 * S); c.lineTo((Wd + 4) * S, -2 * S); c.quadraticCurveTo(0, 5 * S, -(Wd + 4) * S, -2 * S); c.closePath();
    const g = c.createLinearGradient(0, -30 * S, 0, 2 * S); g.addColorStop(0, '#ff6a78'); g.addColorStop(1, '#b8233f'); c.fillStyle = g; c.fill(); c.strokeStyle = L; c.lineWidth = 2 * S; c.stroke();
    c.lineCap = 'round'; for (const [q, w, d] of [['#2b3f8f', 5, 0], ['#fffaf0', 2, -2.4]]) { c.strokeStyle = q; c.lineWidth = w * S; c.beginPath(); c.moveTo(-Wd * 0.92 * S, (-29 + d) * S); c.quadraticCurveTo(0, (3 + d) * S, Wd * 0.92 * S, (-29 + d) * S); c.stroke(); }
    c.strokeStyle = '#ffd45e'; c.lineWidth = 3.4 * S; c.beginPath(); c.moveTo(-4 * S, -12 * S); c.quadraticCurveTo(-3 * S, -5 * S, -5 * S, 0); c.moveTo(-4 * S, -12 * S); c.quadraticCurveTo(4 * S, -18 * S, 7 * S, -12 * S); c.quadraticCurveTo(4 * S, -8 * S, -4 * S, -12 * S); c.stroke();
    c.restore();
  }
  function drawBag(c, S, Wd) {
    c.save(); c.translate(-Wd * 0.85 * S, -18 * S);
    rr(c, -10 * S, -12 * S, 16 * S, 20 * S, 5 * S);
    const g = c.createLinearGradient(-10 * S, 0, 6 * S, 0); g.addColorStop(0, '#f6c27a'); g.addColorStop(1, '#c9813f');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#7a4a22'; c.lineWidth = 2 * S; c.stroke();
    c.fillStyle = '#e39a50'; rr(c, -10 * S, -12 * S, 16 * S, 8 * S, 4 * S); c.fill(); c.stroke();
    c.restore();
  }
  function drawHat(c, S, H, kind) {
    c.save(); c.translate(0, -H * S + 4 * S);
    if (kind === 'straw') {
      c.beginPath(); c.ellipse(0, 2 * S, 34 * S, 8 * S, 0, 0, TAU);
      const g = c.createLinearGradient(0, -6 * S, 0, 10 * S); g.addColorStop(0, '#fbe3a2'); g.addColorStop(1, '#d6a95a');
      c.fillStyle = g; c.fill(); c.strokeStyle = '#8f6a2c'; c.lineWidth = 2 * S; c.stroke();
      c.beginPath(); c.moveTo(-18 * S, 0); c.bezierCurveTo(-18 * S, -22 * S, 18 * S, -22 * S, 18 * S, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ff7f8e'; c.fillRect(-18 * S, -6 * S, 36 * S, 5 * S);
    }
    c.restore();
  }

  // ── 재료·요리 아이콘
  A.mushroom = function (c, x, y, s, col) {
    col = col || '#ff7d6b';
    c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(-6 * s, 0); c.quadraticCurveTo(-7 * s, 14 * s, -4 * s, 16 * s); c.lineTo(4 * s, 16 * s); c.quadraticCurveTo(7 * s, 14 * s, 6 * s, 0); c.closePath();
    const sg = c.createLinearGradient(-6 * s, 0, 6 * s, 0); sg.addColorStop(0, '#fffaf0'); sg.addColorStop(1, '#e3d3bb');
    c.fillStyle = sg; c.fill(); c.strokeStyle = '#8a6b52'; c.lineWidth = 1.6 * s; c.stroke();
    c.beginPath(); c.moveTo(-16 * s, 2 * s); c.bezierCurveTo(-16 * s, -18 * s, 16 * s, -18 * s, 16 * s, 2 * s); c.quadraticCurveTo(0, 6 * s, -16 * s, 2 * s);
    const g = c.createRadialGradient(-5 * s, -8 * s, 1, 0, -4 * s, 18 * s); g.addColorStop(0, mix(col, '#ffffff', 0.45)); g.addColorStop(1, mix(col, '#000000', 0.2));
    c.fillStyle = g; c.fill(); c.strokeStyle = mix(col, '#000000', 0.5); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.9)';
    [[-7, -5, 3], [4, -9, 2.4], [8, -2, 2]].forEach(p => { c.beginPath(); c.arc(p[0] * s, p[1] * s, p[2] * s, 0, TAU); c.fill(); });
    c.restore();
  };
  A.berry = function (c, x, y, s) {
    c.save(); c.translate(x, y);
    [[-6, 2], [6, 2], [0, -6]].forEach(p => {
      const g = c.createRadialGradient(p[0] * s - 2 * s, p[1] * s - 3 * s, 0.5, p[0] * s, p[1] * s, 8 * s);
      g.addColorStop(0, '#ffb3c8'); g.addColorStop(0.5, '#e8466c'); g.addColorStop(1, '#9c1f45');
      c.fillStyle = g; c.strokeStyle = '#6e1230'; c.lineWidth = 1.4 * s; c.beginPath(); c.arc(p[0] * s, p[1] * s, 7 * s, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(p[0] * s - 2.5 * s, p[1] * s - 2.5 * s, 1.8 * s, 0, TAU); c.fill();
    });
    leaf(c, 0, -12 * s, 10 * s, 3.5 * s, -0.6, '#8fdc6a', '#3f8a3a', s);
    c.restore();
  };
  A.honey = function (c, x, y, s) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(-10 * s, -8 * s); c.bezierCurveTo(-16 * s, 0, -14 * s, 14 * s, 0, 15 * s); c.bezierCurveTo(14 * s, 14 * s, 16 * s, 0, 10 * s, -8 * s); c.closePath();
    const g = c.createLinearGradient(-14 * s, 0, 14 * s, 0); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, '#ffb52e'); g.addColorStop(1, '#c97a10');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#7d4a08'; c.lineWidth = 1.6 * s; c.stroke();
    rr(c, -11 * s, -14 * s, 22 * s, 7 * s, 3 * s); c.fillStyle = '#e46e6e'; c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(-6 * s, 2 * s, 2.4 * s, 6 * s, 0.2, 0, TAU); c.fill();
    c.restore();
  };
  A.starfruit = function (c, x, y, s) {
    c.save(); c.translate(x, y);
    c.beginPath();
    for (let i = 0; i < 10; i++) { const r = (i % 2 ? 6 : 14) * s, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath();
    const g = c.createRadialGradient(-3 * s, -4 * s, 1, 0, 0, 15 * s); g.addColorStop(0, '#fffbd0'); g.addColorStop(0.6, '#ffd84a'); g.addColorStop(1, '#e09a12');
    c.fillStyle = g; c.lineJoin = 'round'; c.fill(); c.strokeStyle = '#8a5a06'; c.lineWidth = 1.6 * s; c.stroke();
    glow(c, 0, 0, 22 * s, '#fff2a0', 0.35);
    c.restore();
  };
  A.bowl = function (c, x, y, s, soup) {
    soup = soup || '#f2c47a';
    c.save(); c.translate(x, y);
    c.beginPath(); c.ellipse(0, 0, 24 * s, 8 * s, 0, 0, TAU);
    c.fillStyle = soup; c.fill();
    const sg = c.createRadialGradient(-6 * s, -2 * s, 1, 0, 0, 24 * s); sg.addColorStop(0, 'rgba(255,255,255,0.6)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sg; c.fill();
    c.beginPath(); c.moveTo(-24 * s, 0); c.bezierCurveTo(-22 * s, 22 * s, 22 * s, 22 * s, 24 * s, 0); c.ellipse(0, 0, 24 * s, 8 * s, 0, 0, Math.PI);
    const bg = c.createLinearGradient(-24 * s, 0, 24 * s, 0); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.6, '#cfe6f2'); bg.addColorStop(1, '#8fb3c8');
    c.fillStyle = bg; c.fill(); c.strokeStyle = '#4f7690'; c.lineWidth = 1.8 * s; c.stroke();
    c.beginPath(); c.ellipse(0, 0, 24 * s, 8 * s, 0, 0, TAU); c.stroke();
    c.strokeStyle = '#7fb0d6'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(-16 * s, 9 * s); c.quadraticCurveTo(0, 15 * s, 16 * s, 9 * s); c.stroke();
    c.restore();
  };
  A.steam = function (c, x, y, s, t) {
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.6 + i / 3) % 1;
      c.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - ph)) + ')'; c.lineWidth = 3 * s;
      c.beginPath();
      const bx = x + (i - 1) * 9 * s, by = y - ph * 26 * s;
      c.moveTo(bx, by); c.bezierCurveTo(bx + 6 * s, by - 6 * s, bx - 6 * s, by - 12 * s, bx, by - 18 * s); c.stroke();
    }
    c.restore();
  };
  // 도토리(게임 안 돈) 아이콘
  A.coinAcorn = function (c, x, y, s) { acornShape(c, x, y - 6 * s, 0.62 * s); };
  // 5락실 코인 아이콘(사이트 공통)
  A.coin5 = function (c, x, y, s) {
    c.save(); c.translate(x, y);
    const g = c.createRadialGradient(-3 * s, -3 * s, 1, 0, 0, 10 * s); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.6, '#ffcc33'); g.addColorStop(1, '#c98a00');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 10 * s, 0, TAU); c.fill(); c.strokeStyle = '#8a5a00'; c.lineWidth = 1.5 * s; c.stroke();
    c.fillStyle = '#8a5a00'; c.font = 'bold ' + (11 * s) + 'px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('5', 0, 1 * s);
    c.restore();
  };

  // ── 가구
  A.plant = function (c, x, y, s, t) {
    c.save(); c.translate(x, y);
    const sw = Math.sin((t || 0) * 1.4) * 0.04;
    c.save(); c.rotate(sw);
    const leaves = [[-2.3, 40], [-1.9, 46], [-1.4, 50], [-1.0, 44], [-0.7, 38], [-2.0, 30], [-1.2, 34]];
    leaves.forEach((l, i) => leaf(c, 0, -26 * s, l[1] * s, 10 * s, l[0], i % 2 ? '#8ed46d' : '#6cc160', '#2f7a3e', s));
    c.restore();
    c.beginPath(); c.moveTo(-18 * s, -28 * s); c.lineTo(18 * s, -28 * s); c.lineTo(13 * s, 0); c.lineTo(-13 * s, 0); c.closePath();
    const g = c.createLinearGradient(-18 * s, 0, 18 * s, 0); g.addColorStop(0, '#f7a97f'); g.addColorStop(0.6, '#d9714f'); g.addColorStop(1, '#a24c35');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#6e2f20'; c.lineWidth = 2 * s; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-18 * s, -28 * s, 36 * s, 5 * s);
    c.restore();
  };
  A.lamp = function (c, x, y, s, on) {
    c.save(); c.translate(x, y);
    c.strokeStyle = '#6b4a3a'; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -110 * s); c.stroke();
    c.fillStyle = '#6b4a3a'; c.beginPath(); c.ellipse(0, 0, 18 * s, 5 * s, 0, 0, TAU); c.fill();
    if (on) glow(c, 0, -112 * s, 120 * s, '#ffcf7a', 0.45);
    c.beginPath(); c.moveTo(-14 * s, -128 * s); c.lineTo(14 * s, -128 * s); c.lineTo(24 * s, -102 * s); c.lineTo(-24 * s, -102 * s); c.closePath();
    const g = c.createLinearGradient(0, -128 * s, 0, -102 * s); g.addColorStop(0, '#fff2c2'); g.addColorStop(1, '#ffc46b');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#a6702e'; c.lineWidth = 2 * s; c.stroke();
    c.restore();
  };
  A.shelf = function (c, x, y, w, h, s) {
    c.save(); c.translate(x, y);
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#c88a5a'); g.addColorStop(1, '#8f5a36');
    rr(c, 0, 0, w, h, 6 * s); c.fillStyle = g; c.fill(); c.strokeStyle = '#5a3420'; c.lineWidth = 2 * s; c.stroke();
    const rows = 3, rh = (h - 12 * s) / rows;
    const cols = ['#e8726b', '#f5c45a', '#7cc3a8', '#7aa0e0', '#c995e6', '#f19ab8', '#9bd27a'];
    let k = 0;
    for (let r = 0; r < rows; r++) {
      const ry = 6 * s + r * rh;
      c.fillStyle = '#5e3a24'; c.fillRect(6 * s, ry, w - 12 * s, rh - 4 * s);
      c.fillStyle = '#a56b42'; c.fillRect(4 * s, ry + rh - 5 * s, w - 8 * s, 5 * s);
      let bx = 9 * s;
      while (bx < w - 18 * s) {
        const bw = (6 + ((k * 7) % 5)) * s, bh = rh - (10 + (k * 3) % 8) * s;
        if (r === 1 && k % 6 === 3) { // 작은 화분 장식
          A.plant(c, bx + 10 * s, ry + rh - 5 * s, 0.3 * s, 0); bx += 22 * s; k++; continue;
        }
        const col = cols[k % cols.length];
        const bg = c.createLinearGradient(bx, 0, bx + bw, 0); bg.addColorStop(0, mix(col, '#ffffff', 0.25)); bg.addColorStop(1, mix(col, '#000000', 0.2));
        c.fillStyle = bg; rr(c, bx, ry + rh - 5 * s - bh, bw, bh, 1.5 * s); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(bx + 1 * s, ry + rh - 5 * s - bh + 4 * s, bw - 2 * s, 1.5 * s);
        bx += bw + 1.5 * s; k++;
      }
    }
    c.restore();
  };
  A.cushion = function (c, x, y, s, col) {
    col = col || '#ffb3c1';
    c.save(); c.translate(x, y);
    c.beginPath(); c.ellipse(0, 0, 62 * s, 22 * s, 0, 0, TAU);
    const g = c.createRadialGradient(-14 * s, -8 * s, 4 * s, 0, 0, 64 * s); g.addColorStop(0, mix(col, '#ffffff', 0.55)); g.addColorStop(0.7, col); g.addColorStop(1, mix(col, '#000000', 0.25));
    c.fillStyle = g; c.fill(); c.strokeStyle = mix(col, '#000000', 0.45); c.lineWidth = 2.2 * s; c.stroke();
    c.beginPath(); c.ellipse(0, -2 * s, 44 * s, 13 * s, 0, 0, TAU); c.strokeStyle = rgba('#ffffff', 0.5); c.lineWidth = 2 * s; c.setLineDash([4 * s, 5 * s]); c.stroke(); c.setLineDash([]);
    c.restore();
  };
  A.table = function (c, x, y, s, t) {
    c.save(); c.translate(x, y);
    c.fillStyle = '#7a4b2f'; [-22, 22].forEach(lx => { rr(c, lx * s - 3 * s, -30 * s, 6 * s, 30 * s, 2 * s); c.fill(); });
    c.beginPath(); c.ellipse(0, -32 * s, 36 * s, 10 * s, 0, 0, TAU);
    const g = c.createLinearGradient(0, -42 * s, 0, -22 * s); g.addColorStop(0, '#e2a874'); g.addColorStop(1, '#a5683f');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#5a3420'; c.lineWidth = 2 * s; c.stroke();
    // 찻잔
    c.save(); c.translate(6 * s, -38 * s);
    c.beginPath(); c.moveTo(-8 * s, -10 * s); c.lineTo(8 * s, -10 * s); c.quadraticCurveTo(8 * s, 2 * s, 0, 2 * s); c.quadraticCurveTo(-8 * s, 2 * s, -8 * s, -10 * s);
    c.fillStyle = '#fff8ee'; c.fill(); c.strokeStyle = '#a07a6a'; c.lineWidth = 1.5 * s; c.stroke();
    c.beginPath(); c.arc(9 * s, -5 * s, 3.5 * s, -1.4, 1.4); c.stroke();
    c.fillStyle = '#c98a5a'; c.beginPath(); c.ellipse(0, -10 * s, 8 * s, 2 * s, 0, 0, TAU); c.fill();
    A.steam(c, 0, -12 * s, 0.6 * s, t || 0);
    c.restore();
    A.berry(c, -16 * s, -40 * s, 0.55 * s);
    c.restore();
  };

  // ── 아지트 방 배경 (w×h 영역, 바닥선 floorY)
  A.room = function (c, w, h, floorY, t, night, wp) {
    wp = wp || { a: '#fbe6cf', b: '#f4cfae', dot: '#e59a8a' };
    // 벽
    const wg = c.createLinearGradient(0, 0, 0, floorY);
    wg.addColorStop(0, night ? mix(wp.a, '#3a2f5e', 0.2) : wp.a); wg.addColorStop(1, night ? mix(wp.b, '#3a2f5e', 0.16) : wp.b); // 밤 색조는 벽에 0.2 이하(꾸민 벽색이 밤에도 보이게)
    c.fillStyle = wg; c.fillRect(0, 0, w, floorY);
    // 벽지 무늬(작은 꽃)
    c.save(); c.globalAlpha = night ? 0.18 : 0.22;
    for (let yy = 18; yy < floorY - 80; yy += 34) for (let xx = (yy / 34 % 2) * 17 + 10; xx < w; xx += 34) {
      c.fillStyle = wp.dot; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(xx + Math.cos(i * 1.57) * 3, yy + Math.sin(i * 1.57) * 3, 2.4, 0, TAU); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(xx, yy, 1.4, 0, TAU); c.fill();
    }
    c.restore();
    // 아래 벽 판자
    const wy = floorY - 70;
    const pg = c.createLinearGradient(0, wy, 0, floorY); pg.addColorStop(0, night ? '#6e4c48' : '#d9a27a'); pg.addColorStop(1, night ? '#57393a' : '#b97e57');
    c.fillStyle = pg; c.fillRect(0, wy, w, 70);
    c.fillStyle = night ? '#8a6158' : '#eab894'; c.fillRect(0, wy - 6, w, 8);
    c.strokeStyle = 'rgba(80,40,20,0.25)'; c.lineWidth = 2;
    for (let xx = 24; xx < w; xx += 48) { c.beginPath(); c.moveTo(xx, wy + 4); c.lineTo(xx, floorY); c.stroke(); }
    // 바닥 나무판(원근)
    const fg = c.createLinearGradient(0, floorY, 0, h);
    fg.addColorStop(0, night ? '#7a5446' : '#d79a68'); fg.addColorStop(1, night ? '#4d3330' : '#a8693f');
    c.fillStyle = fg; c.fillRect(0, floorY, w, h - floorY);
    c.strokeStyle = 'rgba(70,35,15,0.28)'; c.lineWidth = 1.6;
    const vx = w / 2, vy = floorY - 420;
    for (let i = -Math.max(12, Math.ceil(w / 92) + 4), iN = -i; i <= iN; i++) { const bx = w / 2 + i * 46; /* 넓은 방(PC)도 끝까지 판자 */ c.beginPath(); c.moveTo(vx + (bx - vx) * ((floorY - vy) / (h - vy)), floorY); c.lineTo(bx, h); c.stroke(); }
    for (let k = 1; k < 8; k++) { const yy = floorY + (h - floorY) * Math.pow(k / 8, 1.5); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(0, yy); c.lineTo(w, yy); c.stroke(); c.globalAlpha = 1; }
    // 나무 결(판자마다 짧은 물결선)
    c.strokeStyle = night ? 'rgba(40,20,15,0.22)' : 'rgba(110,60,25,0.2)'; c.lineWidth = 1.1;
    for (let k = 0; k < 26; k++) { const gx = (k * 97) % w, gy = floorY + 20 + ((k * 53) % (h - floorY - 30)), L = 30 + (k % 3) * 16; c.beginPath(); c.moveTo(gx, gy); c.bezierCurveTo(gx + L * 0.3, gy - 3, gx + L * 0.6, gy + 3, gx + L, gy); c.stroke(); }
    // 벽-바닥 만나는 곳 어두운 띠(접지감)
    const ab = c.createLinearGradient(0, floorY, 0, floorY + 24); ab.addColorStop(0, 'rgba(50,25,15,0.38)'); ab.addColorStop(1, 'rgba(50,25,15,0)');
    c.fillStyle = ab; c.fillRect(0, floorY, w, 24);
    const ab2 = c.createLinearGradient(0, floorY - 70, 0, floorY - 52); ab2.addColorStop(0, 'rgba(50,25,15,0.18)'); ab2.addColorStop(1, 'rgba(50,25,15,0)');
    c.fillStyle = ab2; c.fillRect(0, floorY - 64, w, 18);
  };
  A.window = function (c, x, y, w, h, t, night, cc) {
    cc = cc || ['#ff9eae', '#ffc4cd', '#f2879a', '#c25b6e'];
    c.save(); c.translate(x, y);
    // 틀
    const R = w / 2;
    const frame = () => { c.beginPath(); c.moveTo(0, h); c.lineTo(0, R); c.arc(R, R, R, Math.PI, 0); c.lineTo(w, h); c.closePath(); };
    c.save(); frame(); c.clip();
    const sk = c.createLinearGradient(0, 0, 0, h);
    if (night) { sk.addColorStop(0, '#1c2350'); sk.addColorStop(1, '#5a4c8a'); } else { sk.addColorStop(0, '#8fd0ff'); sk.addColorStop(0.7, '#ffe0b5'); sk.addColorStop(1, '#ffc49a'); }
    c.fillStyle = sk; c.fillRect(0, 0, w, h);
    if (night) {
      for (let i = 0; i < 26; i++) { const sx = (i * 73) % w, sy = (i * 41) % (h * 0.6); const a = 0.5 + 0.5 * Math.sin(t * 2 + i); c.fillStyle = 'rgba(255,255,230,' + a + ')'; c.beginPath(); c.arc(sx, sy, 1.2 + (i % 3) * 0.5, 0, TAU); c.fill(); }
      glow(c, w * 0.7, h * 0.28, 50, '#fff4c8', 0.5);
      c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(w * 0.7, h * 0.28, 14, 0, TAU); c.fill();
      c.fillStyle = night ? '#1c2350' : '#fff'; c.beginPath(); c.arc(w * 0.7 + 6, h * 0.28 - 4, 12, 0, TAU); c.fill();
    } else {
      glow(c, w * 0.25, h * 0.3, 70, '#fff7d0', 0.55);
      // 구름
      c.fillStyle = 'rgba(255,255,255,0.9)';
      const cx = (t * 6) % (w + 60) - 30;
      [[0, 0, 14], [14, -6, 16], [30, 0, 12]].forEach(p => { c.beginPath(); c.arc(cx + p[0], h * 0.25 + p[1], p[2], 0, TAU); c.fill(); });
    }
    // 먼 숲 언덕
    c.fillStyle = night ? '#2c3a5e' : '#9ad08a';
    c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.72); c.bezierCurveTo(w * 0.3, h * 0.6, w * 0.6, h * 0.8, w, h * 0.66); c.lineTo(w, h); c.fill();
    c.fillStyle = night ? '#223050' : '#6fb56d';
    for (let i = 0; i < 6; i++) { const tx = i * w / 5 + 6, ty = h * 0.78 - (i % 2) * 8; c.beginPath(); c.moveTo(tx, ty - 26); c.lineTo(tx + 12, ty + 6); c.lineTo(tx - 12, ty + 6); c.fill(); }
    c.fillStyle = night ? '#1b2644' : '#5aa15e'; c.fillRect(0, h * 0.86, w, h);
    c.restore();
    frame(); c.lineWidth = 9; c.strokeStyle = night ? '#8e6a6a' : '#fff4e6'; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#8a5a3e'; c.stroke();
    c.lineWidth = 5; c.strokeStyle = night ? '#8e6a6a' : '#fff4e6';
    c.beginPath(); c.moveTo(R, 6); c.lineTo(R, h); c.moveTo(0, h * 0.55); c.lineTo(w, h * 0.55); c.stroke();
    // 창틀 아래 받침
    rr(c, -10, h - 2, w + 20, 12, 4); c.fillStyle = night ? '#9a7466' : '#f6dcc0'; c.fill(); c.strokeStyle = '#8a5a3e'; c.lineWidth = 2; c.stroke();
    // 커튼
    for (const side of [0, 1]) {
      c.save(); if (side) { c.translate(w, 0); c.scale(-1, 1); }
      c.beginPath(); c.moveTo(-18, -8); c.lineTo(28, -8); c.bezierCurveTo(30, h * 0.35, 6, h * 0.5, 16, h * 0.62); c.bezierCurveTo(4, h * 0.75, -4, h * 0.95, -14, h + 18); c.lineTo(-18, h + 18); c.closePath();
      const cg = c.createLinearGradient(-18, 0, 28, 0); const nd = v => night ? mix(v, '#3a2f5e', 0.4) : v;
      cg.addColorStop(0, nd(cc[0])); cg.addColorStop(0.5, nd(cc[1])); cg.addColorStop(1, nd(cc[2]));
      c.fillStyle = cg; c.fill(); c.strokeStyle = nd(cc[3]); c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(4, -6); c.quadraticCurveTo(2, h * 0.5, -6, h + 14); c.stroke();
      c.fillStyle = '#ffd36b'; rr(c, 4, h * 0.58, 16, 7, 3); c.fill();
      c.restore();
    }
    c.fillStyle = '#8a5a3e'; rr(c, -26, -14, w + 52, 7, 3); c.fill();
    c.restore();
  };
  // ── 놀이 소품(바닥에 놓는 것): ball 털실 공 · tent 꼬마 텐트 · pouf 구름 쿠션. y = 바닥 닿는 곳, pl = 몽글이가 노는 시간
  // 텐트 문 구멍(몽글이가 안에 들어갔을 때 이 모양으로만 보임) — 경로만 만듦(호출한 쪽에서 clip)
  A.tentDoor = function (c, x, y, s) { c.moveTo(x - 25 * s, y); c.quadraticCurveTo(x, y - 96 * s, x + 25 * s, y); c.closePath(); };
  A.toy = function (c, k, x, y, t, pl, s, part) {
    s = s || 1; c.save(); c.translate(x, y); c.scale(s, s);
    if (part === 'front' && k === 'pouf') { // 구름 쿠션 앞자락: 위에 앉은 몽글이의 엉덩이를 폭 감쌈(쿠션이 몸 앞에 보이게)
      const g = c.createLinearGradient(0, -26, 0, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9ccf5');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -10, 42, 11, 0, 0, TAU); c.moveTo(-18, -14); c.ellipse(-24, -14, 15, 9, 0, 0, TAU); c.moveTo(38, -14); c.ellipse(24, -14, 15, 9, 0, 0, TAU); c.fill();
      c.strokeStyle = '#a996d8'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -10, 42, 11, 0, 0.1, Math.PI - 0.1); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(-20, -19, 8, 2.6, -0.15, 0, TAU); c.ellipse(20, -19, 7, 2.4, 0.15, 0, TAU); c.fill();
      c.restore(); return;
    }
    if (part === 'front') { // 텐트 앞 깔개: 안에 들어간 몽글이의 아래 절반을 가림
      const g = c.createLinearGradient(0, -24, 0, 2); g.addColorStop(0, '#ffe7c2'); g.addColorStop(1, '#e6b98a');
      c.beginPath(); c.moveTo(-31, 2); c.quadraticCurveTo(-30, -22, -16, -24); c.quadraticCurveTo(0, -18, 16, -24); c.quadraticCurveTo(30, -22, 31, 2); c.closePath();
      c.fillStyle = g; c.fill(); c.strokeStyle = '#a5735a'; c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = 'rgba(255,140,150,0.7)'; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(-26, -8); c.quadraticCurveTo(0, -4, 26, -8); c.stroke(); c.setLineDash([]);
      c.restore(); return;
    }
    if (s >= 1) { c.fillStyle = 'rgba(60,30,20,0.22)'; c.beginPath(); c.ellipse(0, 0, k === 'tent' ? 50 : k === 'pouf' ? 44 : 18, k === 'tent' ? 8 : 6, 0, 0, TAU); c.fill(); }
    if (k === 'ball') {
      c.translate(0, -15); c.rotate(pl ? x / 15 : 0.3); // 굴러간 거리만큼 돎
      const g = c.createRadialGradient(-5, -6, 2, 0, 0, 16); g.addColorStop(0, '#ffd0dc'); g.addColorStop(1, '#f07a9a'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(160,50,80,0.55)'; c.lineWidth = 1.4; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(0, 0, 15, 5 + i * 3, i * 0.8, 0, TAU); c.stroke(); }
      c.strokeStyle = '#f07a9a'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, 8); c.quadraticCurveTo(26, 18, 34, 12); c.stroke();
    } else if (k === 'tent') {
      c.beginPath(); c.moveTo(-46, 0); c.lineTo(0, -78); c.lineTo(46, 0); c.closePath();
      const g = c.createLinearGradient(-46, 0, 46, 0); g.addColorStop(0, '#fff3dc'); g.addColorStop(0.5, '#ffe2b8'); g.addColorStop(1, '#e8bf8a'); c.fillStyle = g; c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(255,140,150,0.5)'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 14 - 4, 0); c.lineTo(0, -78); c.lineTo(i * 14 + 4, 0); c.fill(); } c.restore();
      c.strokeStyle = '#a5735a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-46, 0); c.lineTo(0, -78); c.lineTo(46, 0); c.stroke();
      c.beginPath(); A.tentDoor(c, 0, 0, 1); const dg = c.createLinearGradient(0, -48, 0, 0); dg.addColorStop(0, '#4a3442'); dg.addColorStop(1, '#7a5a68'); c.fillStyle = dg; c.fill(); // 큰 문(안이 보임)
      c.strokeStyle = '#a5735a'; c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = '#8a6a5a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -78); c.lineTo(0, -94); c.stroke(); c.fillStyle = '#7cc3a8'; c.beginPath(); c.moveTo(0, -94); c.lineTo(14, -89); c.lineTo(0, -84); c.fill();
    } else if (k === 'pouf') {
      const g = c.createLinearGradient(0, -34, 0, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9ccf5');
      c.fillStyle = g; c.strokeStyle = '#a996d8'; c.lineWidth = 2; c.beginPath();
      c.ellipse(0, -12, 40, 13, 0, 0, TAU); c.moveTo(-14, -24); c.ellipse(-16, -22, 16, 11, 0, 0, TAU); c.moveTo(30, -22); c.ellipse(14, -24, 18, 12, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0, -12, 40, 13, 0, 0.1, Math.PI - 0.1); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(-12, -28, 8, 3, -0.2, 0, TAU); c.fill();
    }
    c.restore();
  };
  // ── 해달 병풍: 여섯 폭에 이어진 그림(해·달·다섯 봉우리·폭포·소나무·물결)을 한 번 그려 두고, 접힌 각도대로 기울여 세움. (x, y) = 바닥 가운데
  let BY = null;
  function byungPic() {
    if (BY) return BY; const k = 5, w = 162, h = 84, o = document.createElement('canvas'); o.width = w * k; o.height = h * k; const c = o.getContext('2d'); c.scale(k, k);
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#27549c'); g.addColorStop(0.45, '#6ea9cf'); g.addColorStop(0.75, '#f3e3b4'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // 오색구름
    const cloud = (x, y, s, a) => { c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = a; c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(-9, 0, 3.4, 0, TAU); c.arc(-3, -2.4, 4.6, 0, TAU); c.arc(4, -1, 4, 0, TAU); c.arc(10, 0.8, 2.8, 0, TAU); c.fill(); c.fillRect(-12, 0, 25, 3); c.strokeStyle = '#d8a955'; c.lineWidth = 0.6; for (const q of [-7, 1, 8]) { c.beginPath(); c.arc(q, 0.6, 1.8, Math.PI, TAU * 0.98); c.stroke(); } c.restore(); };
    // 해와 달
    const orb = (x, y, r, a, b) => { const q = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1); q.addColorStop(0, rgba(a, 0.55)); q.addColorStop(1, rgba(a, 0)); c.fillStyle = q; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.fill(); c.fillStyle = b; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#ffe08a'; c.lineWidth = 0.9; c.stroke(); };
    orb(121.5, 14, 7, '#ff9a6a', '#e4402f'); orb(40.5, 14, 7, '#fff3cf', '#fffbea'); cloud(14, 14, 0.74, 0.9); cloud(148, 14, 0.74, 0.9); cloud(67, 8, 0.6, 0.8); cloud(96, 9, 0.6, 0.8); // 해·달은 접히는 금에 걸리지 않게 폭 가운데로
    // 다섯 봉우리(뒤에서 앞으로) — 푸른 산 + 금빛 결
    const peak = (x, top, hw, a, b) => { c.beginPath(); c.moveTo(x - hw, h); c.bezierCurveTo(x - hw * 0.75, h * 0.7, x - hw * 0.42, top + 6, x - hw * 0.16, top + 1); c.quadraticCurveTo(x, top - 2.5, x + hw * 0.16, top + 1); c.bezierCurveTo(x + hw * 0.42, top + 6, x + hw * 0.75, h * 0.7, x + hw, h); c.closePath(); const q = c.createLinearGradient(x - hw * 0.4, top, x + hw * 0.3, h * 0.9); q.addColorStop(0, a); q.addColorStop(0.55, b); q.addColorStop(1, '#174a5e'); c.fillStyle = q; c.fill(); c.strokeStyle = '#f0cf74'; c.lineWidth = 0.9; c.stroke();
      c.save(); c.clip(); c.strokeStyle = 'rgba(240,207,116,0.55)'; c.lineWidth = 0.6; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x - hw * 0.1 * i, top + 5 * i); c.quadraticCurveTo(x - hw * 0.2 * i, top + 11 * i, x - hw * 0.17 * i, h); c.moveTo(x + hw * 0.1 * i, top + 5 * i); c.quadraticCurveTo(x + hw * 0.2 * i, top + 11 * i, x + hw * 0.17 * i, h); c.stroke(); } c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.ellipse(x - hw * 0.12, top + 11, hw * 0.16, 9, 0.35, 0, TAU); c.fill(); c.restore(); };
    peak(46, 27, 25, '#5fc0a8', '#2f8f8a'); peak(116, 27, 25, '#5fc0a8', '#2f8f8a'); peak(81, 16, 29, '#74cfae', '#2c8a80'); peak(17, 40, 26, '#7ccf94', '#2f8a6a'); peak(145, 40, 26, '#7ccf94', '#2f8a6a');
    // 폭포 두 줄기
    for (const x of [62, 100]) { const q = c.createLinearGradient(0, 40, 0, 74); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#bfe6f5'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 1.4, 41); c.quadraticCurveTo(x + (x < 81 ? 2 : -2), 56, x - 3, 74); c.lineTo(x + 3, 74); c.quadraticCurveTo(x + (x < 81 ? 4 : 1), 56, x + 1.4, 41); c.fill(); }
    // 소나무
    const pine = (x, y, sx) => { c.save(); c.translate(x, y); c.scale(sx, 1); c.strokeStyle = '#a4472c'; c.lineCap = 'round'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-5, -14, 1, -24); c.quadraticCurveTo(5, -32, 0, -40); c.stroke(); c.lineWidth = 1.7; c.beginPath(); c.moveTo(-2, -15); c.quadraticCurveTo(7, -18, 12, -21); c.moveTo(1, -26); c.quadraticCurveTo(-6, -29, -9, -32); c.stroke();
      for (const [px, py, r] of [[13, -23, 7.4], [-10, -34, 7], [1, -43, 8.4], [8, -35, 6], [-2, -26, 5]]) { const q = c.createLinearGradient(0, py - r * 0.6, 0, py + r * 0.5); q.addColorStop(0, '#58b070'); q.addColorStop(1, '#1d5c44'); c.fillStyle = q; c.beginPath(); c.ellipse(px, py, r, r * 0.56, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(215,240,160,0.75)'; c.lineWidth = 0.55; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(px, py + r * 0.36); c.lineTo(px + i * r * 0.25, py - r * 0.36 + Math.abs(i) * 0.5); c.stroke(); } } c.restore(); };
    pine(13, 76, 1); pine(149, 76, -1);
    // 물결: 겹비늘 + 흰 물머리
    for (let r = 0; r < 4; r++) for (let i = -1; i < 24; i++) { const x = i * 7.4 + (r % 2) * 3.7, y = 72 + r * 3.7; for (const [q, m] of [['#1f5fa0', 4.6], ['#5fa8dc', 3.3], ['#d8f1ff', 2], ['#1f5fa0', 1.1]]) { c.fillStyle = q; c.beginPath(); c.arc(x, y + 4.4, m, Math.PI, TAU); c.fill(); } }
    c.strokeStyle = '#ffffff'; c.lineWidth = 1; for (const x of [34, 81, 128]) { c.beginPath(); c.arc(x - 3, 71.5, 3, Math.PI, TAU * 0.95); c.stroke(); c.beginPath(); c.arc(x + 3, 71.5, 2.4, Math.PI, TAU); c.stroke(); }
    // 학 한 쌍
    const crane = (x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s * f, s); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-3, -8, -11, -9); c.quadraticCurveTo(-6, -3, -4, 1); c.quadraticCurveTo(-9, 1, -13, 4); c.quadraticCurveTo(-4, 5, 2, 3); c.quadraticCurveTo(8, -7, 13, -7); c.quadraticCurveTo(10, -1, 4, 2); c.closePath(); c.fill(); c.strokeStyle = '#26324e'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-11, -9); c.lineTo(-8, -5); c.moveTo(13, -7); c.lineTo(10, -3); c.moveTo(-13, 4); c.lineTo(-18, 6); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(3, 2); c.quadraticCurveTo(9, 3, 12, 1); c.stroke(); c.fillStyle = '#e4402f'; c.beginPath(); c.arc(12.6, 0.6, 1.2, 0, TAU); c.fill(); c.restore(); };
    crane(68, 27, 0.6, 1); crane(95, 35, 0.5, -1);
    BY = o; return o;
  }
  A.byung = function (c, x, y, s, nt) {
    const pic = byungPic(), n = 6, pw = 27, ph = 114, top = 13, bot = 17, fy = i => (i % 2 ? -4 : 3); // 짝수 접힘 = 앞으로 나온 모서리
    c.save(); c.translate(x, y); c.scale(s, s);
    const sh = c.createLinearGradient(0, -3, 0, 9); sh.addColorStop(0, 'rgba(40,20,20,0.42)'); sh.addColorStop(1, 'rgba(40,20,20,0)'); c.fillStyle = sh; c.beginPath(); c.moveTo(-n * pw / 2 - 2, -4); for (let i = 0; i <= n; i++) c.lineTo((i - n / 2) * pw, fy(i) + 6); c.lineTo(n * pw / 2 + 2, -4); c.closePath(); c.fill();
    for (let i = 0; i < n; i++) {
      const x0 = (i - n / 2) * pw; c.save(); c.transform(1, (fy(i + 1) - fy(i)) / pw, 0, 1, x0, fy(i) - ph);
      c.fillStyle = '#6b2f1f'; c.fillRect(0, 0, pw, ph); // 옻칠 테
      const g = c.createLinearGradient(0, 0, 0, ph); g.addColorStop(0, '#2e4a96'); g.addColorStop(1, '#1f3270'); c.fillStyle = g; c.fillRect(1.6, 1.6, pw - 3.2, ph - 3.2); // 쪽빛 비단
      c.drawImage(pic, i * pic.width / n, 0, pic.width / n, pic.height, 3.2, top, pw - 6.4, ph - top - bot);
      c.strokeStyle = '#e9c56a'; c.lineWidth = 0.9; c.strokeRect(3.2, top, pw - 6.4, ph - top - bot);
      c.fillStyle = '#e9c56a'; for (const [qx, qy, r] of [[pw / 2, 7.4, 2], [pw / 2 - 6, 7.4, 1], [pw / 2 + 6, 7.4, 1]]) { c.beginPath(); c.arc(qx, qy, r, 0, TAU); c.fill(); } // 위 비단의 금 무늬
      flower(c, pw / 2, ph - 8.8, 3.4, '#ffd98a', '#e08a4a', 5, 0); c.fillStyle = '#e9c56a'; c.fillRect(4, ph - 3.6, pw - 8, 0.9);
      const d = c.createLinearGradient(0, 0, pw, 0); if (i % 2) { d.addColorStop(0, 'rgba(20,8,30,0.34)'); d.addColorStop(1, 'rgba(20,8,30,0.06)'); } else { d.addColorStop(0, 'rgba(255,240,210,0.16)'); d.addColorStop(1, 'rgba(20,8,30,0.2)'); } c.fillStyle = d; c.fillRect(0, 0, pw, ph); // 접힌 면마다 다른 그늘
      if (nt) { c.fillStyle = 'rgba(38,24,66,0.26)'; c.fillRect(0, 0, pw, ph); }
      c.fillStyle = '#d9a94e'; c.fillRect(0, 0, 2.2, 5); c.fillRect(0, ph - 5, 2.2, 5); c.fillRect(pw - 2.2, 0, 2.2, 5); c.fillRect(pw - 2.2, ph - 5, 2.2, 5); // 놋쇠 귀장식
      c.restore();
    }
    c.restore();
  };
  // ── 청사초롱: 위는 붉은 비단·아래는 푸른 비단, 휘어진 등걸이에 걸려 살랑거림. 밤에는 벽과 바닥이 은은하게 밝아짐. (x, y) = 받침 가운데
  A.cho = function (c, x, y, s, t, nt) {
    const fl = 0.9 + 0.06 * Math.sin(t * 6.3) + 0.04 * Math.sin(t * 11.7 + 1), sw = Math.sin(t * 1.25) * 0.055;
    c.save(); c.translate(x, y); c.scale(s, s);
    if (s > 0.5) { c.save(); c.scale(1, 0.24); const q = c.createRadialGradient(8, 0, 2, 8, 0, 60); q.addColorStop(0, 'rgba(255,170,90,' + (nt ? 0.42 * fl : 0.16) + ')'); q.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = q; c.beginPath(); c.arc(8, 0, 60, 0, TAU); c.fill(); c.restore(); }
    // 받침과 휜 기둥(검붉은 옻칠)
    c.fillStyle = 'rgba(40,18,16,0.35)'; c.beginPath(); c.ellipse(1, 2, 17, 4.6, 0, 0, TAU); c.fill();
    let g = c.createLinearGradient(-15, 0, 15, 0); g.addColorStop(0, '#8a3a26'); g.addColorStop(0.35, '#d0704a'); g.addColorStop(1, '#4e1c12'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -1.5, 15, 4.6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, -5, 9, 3, 0, 0, TAU); c.fill();
    c.lineCap = 'round'; for (const [w, q] of [[5.4, '#3a120c'], [3.6, '#8f3b27'], [1.1, '#e79a72']]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); const o = w < 2 ? -0.9 : 0; c.moveTo(o, -5); c.lineTo(o, -118); c.bezierCurveTo(o, -142, 22, -146, 25 + o, -130); c.stroke(); }
    c.fillStyle = '#e9c56a'; for (const yy of [-18, -62, -106]) { c.fillRect(-3.2, yy, 6.4, 2.4); }
    c.beginPath(); c.arc(25, -129, 2.6, 0, TAU); c.fill();
    // 등: 고리에서 흔들림
    c.translate(25, -128); c.rotate(sw);
    if (s > 0.5) { glow(c, 0, 34, nt ? 74 : 50, '#ffb066', (nt ? 0.62 : 0.3) * fl); }
    c.strokeStyle = '#c9402f'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.stroke();
    const cap = (yy, w0, w1, hh) => { const q = c.createLinearGradient(-w1, 0, w1, 0); q.addColorStop(0, '#2a1420'); q.addColorStop(0.35, '#6a3a4c'); q.addColorStop(1, '#1c0c16'); c.fillStyle = q; c.beginPath(); c.moveTo(-w0, yy); c.lineTo(w0, yy); c.lineTo(w1, yy + hh); c.lineTo(-w1, yy + hh); c.closePath(); c.fill(); c.fillStyle = '#f0cf74'; c.fillRect(-w1, yy + (w1 > w0 ? hh - 1.4 : 0), w1 * 2, 1.4); };
    // 비단 몸통
    const side = r => { c.beginPath(); c.moveTo(-14, 14); c.bezierCurveTo(-18.5, 24, -18.5, 46, -14, 56); c.lineTo(14, 56); c.bezierCurveTo(18.5, 46, 18.5, 24, 14, 14); c.closePath(); }; side(); c.save(); c.clip();
    g = c.createLinearGradient(0, 14, 0, 35); g.addColorStop(0, '#d92f3a'); g.addColorStop(1, '#ff6a55'); c.fillStyle = g; c.fillRect(-20, 13, 40, 22); g = c.createLinearGradient(0, 35, 0, 57); g.addColorStop(0, '#4f8df0'); g.addColorStop(1, '#2a4fb8'); c.fillStyle = g; c.fillRect(-20, 35, 40, 22);
    const li = c.createRadialGradient(0, 36, 1, 0, 36, 21); li.addColorStop(0, 'rgba(255,250,205,' + (0.96 * fl).toFixed(3) + ')'); li.addColorStop(0.42, 'rgba(255,214,130,' + (0.6 * fl).toFixed(3) + ')'); li.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = li; c.fillRect(-20, 13, 40, 44);
    c.lineWidth = 0.9; for (const q of [-13.4, -9, -3.4, 3.4, 9, 13.4]) { c.strokeStyle = 'rgba(70,12,40,0.38)'; c.beginPath(); c.moveTo(q * 0.86, 13); c.quadraticCurveTo(q * 1.2, 35, q * 0.86, 57); c.stroke(); } // 비단 주름
    const ed = c.createLinearGradient(-18, 0, 18, 0); ed.addColorStop(0, 'rgba(50,6,40,0.42)'); ed.addColorStop(0.24, 'rgba(50,6,40,0)'); ed.addColorStop(0.76, 'rgba(50,6,40,0)'); ed.addColorStop(1, 'rgba(50,6,40,0.42)'); c.fillStyle = ed; c.fillRect(-20, 13, 40, 44);
    c.restore(); c.fillStyle = '#f6d67e'; c.fillRect(-17, 34.1, 34, 1.9); side(); c.strokeStyle = '#4a1526'; c.lineWidth = 1.5; c.stroke();
    cap(8.6, 9, 16, 6); cap(55.4, 16, 10, 5.6);
    // 술 세 갈래
    [[-9, '#ff6a55', '#c9402f'], [0, '#ffd772', '#d99a2e'], [9, '#7db4ff', '#2f5cc4']].forEach(([q, a, b], i) => { c.save(); c.translate(q, i === 1 ? 61 : 60); c.rotate(-sw * 1.6 + Math.sin(t * 1.9 + i * 1.3) * 0.09); c.strokeStyle = b; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 5); c.stroke(); c.fillStyle = '#f0cf74'; c.beginPath(); c.arc(0, 6, 2, 0, TAU); c.fill(); const L = i === 1 ? 17 : 13, tg = c.createLinearGradient(0, 7, 0, 7 + L); tg.addColorStop(0, a); tg.addColorStop(1, b); c.fillStyle = tg; c.beginPath(); c.moveTo(-1.6, 7); c.lineTo(1.6, 7); c.lineTo(3, 7 + L); c.lineTo(-3, 7 + L); c.closePath(); c.fill(); c.strokeStyle = 'rgba(60,10,20,0.3)'; c.lineWidth = 0.6; for (const l of [-1, 0, 1]) { c.beginPath(); c.moveTo(l * 0.7, 8); c.lineTo(l * 1.6, 6 + L); c.stroke(); } c.restore(); });
    c.restore();
  };
  // ── 화분 자리 소품(계절): 그림은 하나에 파일 하나(/js/skin/mongle-pot-<id>.js). 놓았거나 꾸미기 창에서 볼 때만 받아 옴(mongle.js potIn), 그 전에는 초록 화분
  // 멈춘 부분은 한 번 구워 두고 바람·불빛·날개만 매 장 그림. (x, y) = 바닥 가운데, s 1 = 약 90x135
  const BAKED = {};
  function bake(key, w, h, ax, ay, draw) { let p = BAKED[key]; if (p) return p; const k = 4, o = document.createElement('canvas'); o.width = w * k; o.height = h * k; const c = o.getContext('2d'); c.scale(k, k); c.translate(ax, ay); c.lineJoin = c.lineCap = 'round'; draw(c); return (BAKED[key] = { o, w, h, ax, ay }); }
  function put(c, p, x, y, s, r) { c.save(); c.translate(x, y); if (r) c.rotate(r); if (s && s !== 1) c.scale(s, s); c.imageSmoothingQuality = 'high'; c.drawImage(p.o, -p.ax, -p.ay, p.w, p.h); c.restore(); }
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function lg(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((q, i) => g.addColorStop(i / (st.length - 1), q)); return g; }
  function rg(c, x, y, r, st, r0) { const g = c.createRadialGradient(x, y, r0 || 0, x, y, r); st.forEach((q, i) => g.addColorStop(i / (st.length - 1), q)); return g; }
  function floorSh(c, x, y, rx, ry, a) { c.save(); c.translate(x, y); c.scale(1, ry / rx); c.fillStyle = rg(c, 0, 0, rx, ['rgba(50,22,12,' + a + ')', 'rgba(50,22,12,' + a * 0.7 + ')', 'rgba(50,22,12,0)']); c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); }
  const KIT = { TAU, rr, glow, mix, rgba, star, heart, leaf, bake, put, rnd, lg, rg, floorSh }, POTS = {};
  A.pot = function (c, k, x, y, s, t, nt) {
    const F = W.NRS && W.NRS['mongle-pot-' + k], f = POTS[k] || (F && (POTS[k] = F(KIT)));
    if (!f) { A.plant(c, x, y, 0.9 * s, t); return; }
    c.save(); c.translate(x, y); c.scale(s, s); f(c, t || 0, nt); c.restore();
  };
  A.rug = function (c, x, y, rx, ry, col) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    const g = c.createRadialGradient(0, -ry * 0.3, 4, 0, 0, rx); g.addColorStop(0, mix(col, '#ffffff', 0.35)); g.addColorStop(1, col);
    c.fillStyle = g; c.fill(); c.strokeStyle = mix(col, '#000000', 0.3); c.lineWidth = 2; c.stroke();
    c.beginPath(); c.ellipse(0, 0, rx * 0.82, ry * 0.78, 0, 0, TAU); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; c.setLineDash([8, 6]); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.ellipse(0, 0, rx * 0.55, ry * 0.5, 0, 0, TAU); c.strokeStyle = mix(col, '#ffffff', 0.5); c.lineWidth = 2; c.stroke();
    c.restore();
  };

  // ── 산책 지도 배경
  A.walkMap = function (c, w, h, t) {
    const sk = c.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, '#aee3ff'); sk.addColorStop(0.45, '#e9f8ff'); sk.addColorStop(0.46, '#c5ecaa'); sk.addColorStop(1, '#8dcf7c');
    c.fillStyle = sk; c.fillRect(0, 0, w, h);
    glow(c, w * 0.82, h * 0.12, 90, '#fff7c2', 0.6);
    c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(w * 0.82, h * 0.12, 18, 0, TAU); c.fill();
    // 먼 산
    const hill = (yy, amp, col, ph) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let xx = 0; xx <= w; xx += 8) c.lineTo(xx, yy + Math.sin(xx / w * 5 + ph) * amp + Math.sin(xx / w * 13 + ph) * amp * 0.3); c.lineTo(w, h); c.fill(); };
    hill(h * 0.4, 14, '#b9d9e8', 0); hill(h * 0.46, 12, '#a6dc94', 1.3); hill(h * 0.56, 16, '#8fcf7f', 2.4); hill(h * 0.7, 18, '#7cc271', 4);
    // 호수
    c.beginPath(); c.ellipse(w * 0.78, h * 0.5, 54, 14, 0, 0, TAU);
    const lg = c.createLinearGradient(0, h * 0.47, 0, h * 0.53); lg.addColorStop(0, '#9fd8ff'); lg.addColorStop(1, '#5aa8e0');
    c.fillStyle = lg; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(w * 0.72, h * 0.5); c.lineTo(w * 0.8, h * 0.5); c.stroke();
    // 나무들
    const tree = (x, y, s, col) => {
      c.fillStyle = '#7a4e2e'; rr(c, x - 3 * s, y - 14 * s, 6 * s, 16 * s, 2 * s); c.fill();
      [[0, -30, 16], [-10, -22, 12], [10, -22, 12], [0, -40, 11]].forEach(p => {
        const g = c.createRadialGradient(x + p[0] * s - 4 * s, y + p[1] * s - 5 * s, 1, x + p[0] * s, y + p[1] * s, p[2] * s);
        g.addColorStop(0, mix(col, '#ffffff', 0.35)); g.addColorStop(1, mix(col, '#000000', 0.15));
        c.fillStyle = g; c.beginPath(); c.arc(x + p[0] * s, y + p[1] * s, p[2] * s, 0, TAU); c.fill();
      });
    };
    for (let i = 0; i < 9; i++) tree(20 + i * 47 + (i % 2) * 10, h * 0.52 + (i % 3) * 6, 0.55, i % 3 ? '#4fa860' : '#3e9455');
    tree(36, h * 0.86, 1.1, '#5ab865'); tree(w - 34, h * 0.9, 1.2, '#4aa45a');
    // 버섯 숲
    for (let i = 0; i < 4; i++) A.mushroom(c, w * 0.18 + i * 14, h * 0.62 + (i % 2) * 6, 0.45 + (i % 2) * 0.15, i % 2 ? '#ff9b6b' : '#ff6b7d');
    // 꽃
    for (let i = 0; i < 18; i++) { const fx = (i * 97) % w, fy = h * 0.72 + ((i * 53) % (h * 0.25)); flower(c, fx, fy, 3.2, i % 2 ? '#fff' : '#ffd1e3', i % 2 ? '#ffd24a' : '#ff7fae', 5, 0); }
    // 길(점선 오솔길)
    c.save(); c.strokeStyle = '#f3dfb4'; c.lineWidth = 16; c.lineCap = 'round';
    c.beginPath(); c.moveTo(w * 0.5, h); c.bezierCurveTo(w * 0.2, h * 0.85, w * 0.15, h * 0.72, w * 0.25, h * 0.64); c.bezierCurveTo(w * 0.45, h * 0.55, w * 0.6, h * 0.62, w * 0.72, h * 0.54);
    c.stroke(); c.strokeStyle = 'rgba(160,120,70,0.35)'; c.lineWidth = 2; c.setLineDash([2, 10]); c.stroke(); c.restore();
  };

  // 지도 핀
  A.pin = function (c, x, y, s, col, label, sub, fs) { // fs: 이름표 글씨 크기를 따로 줄 때(가로로 눕힌 휴대폰)
    c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-4 * s, -8 * s, -12 * s, -14 * s, -12 * s, -22 * s); c.arc(0, -22 * s, 12 * s, Math.PI, 0); c.bezierCurveTo(12 * s, -14 * s, 4 * s, -8 * s, 0, 0);
    const g = c.createLinearGradient(-12 * s, -34 * s, 12 * s, 0); g.addColorStop(0, mix(col, '#ffffff', 0.4)); g.addColorStop(1, mix(col, '#000000', 0.2));
    c.fillStyle = g; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4 * s; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -22 * s, 5 * s, 0, TAU); c.fill();
    if (label && fs) {
      c.font = fs + 'px Jua, sans-serif'; c.textAlign = 'center'; const tw = c.measureText(label).width + fs * 0.9, bh = fs * 1.4, by = Math.max(-37 * s - bh, 3 - y);
      rr(c, -tw / 2, by, tw, bh, bh / 2); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fill(); c.strokeStyle = mix(col, '#000000', 0.2); c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#4a3a3a'; c.textBaseline = 'middle'; c.fillText(label, 0, by + bh * 0.52);
    } else if (label) {
      c.font = (13 * s) + 'px Jua, sans-serif'; c.textAlign = 'center';
      const tw = c.measureText(label).width + 16 * s;
      rr(c, -tw / 2, -62 * s, tw, 22 * s, 11 * s); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fill(); c.strokeStyle = mix(col, '#000000', 0.2); c.lineWidth = 1.5 * s; c.stroke();
      c.fillStyle = '#4a3a3a'; c.textBaseline = 'middle'; c.fillText(label, 0, -50.5 * s);
      if (sub) { c.font = (12.5 * s) + 'px Jua, sans-serif'; c.fillStyle = '#fff'; c.lineWidth = 3 * s; c.strokeStyle = 'rgba(70,50,40,0.6)'; c.strokeText(sub, 0, -70 * s); c.fillText(sub, 0, -70 * s); }
    }
    c.restore();
  };

  // ── 허브(들꽃 언덕 재료)
  A.herb = function (c, x, y, s) {
    c.save(); c.translate(x, y);
    c.strokeStyle = '#3f7a3a'; c.lineWidth = 2 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 14 * s); c.quadraticCurveTo(-1 * s, 0, 0, -10 * s); c.stroke();
    [[-2.5, 12, -2], [-0.6, 12, -2], [-2.2, 10, 4], [-0.9, 10, 4], [-1.6, 11, -10]].forEach(l => leaf(c, 0, l[2] * s, l[1] * s, 4.5 * s, l[0], '#9be07a', '#3f8a3a', s));
    c.fillStyle = '#d6a4ff'; [[-6, -14], [5, -12], [0, -18]].forEach(p => { c.beginPath(); c.arc(p[0] * s, p[1] * s, 2.4 * s, 0, TAU); c.fill(); });
    c.restore();
  };
  // ── 요리 그림 (kind: soup|mochi|jelly|tea|parfait|mush)
  A.dish = function (c, x, y, s, d, t) {
    t = t || 0;
    c.save(); c.translate(x, y);
    const plate = () => { c.beginPath(); c.ellipse(0, 6 * s, 26 * s, 8 * s, 0, 0, TAU); const g = c.createLinearGradient(0, 0, 0, 14 * s); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cfe0ea'); c.fillStyle = g; c.fill(); c.strokeStyle = '#7d9cb0'; c.lineWidth = 1.6 * s; c.stroke(); };
    if (d.k === 'soup' || d.k === 'mush') { A.bowl(c, 0, 0, s, d.c); if (d.k === 'mush') { A.mushroom(c, -8 * s, -2 * s, 0.35 * s, '#ff7d6b'); A.herb(c, 9 * s, -3 * s, 0.35 * s); } else { A.berry(c, 6 * s, -3 * s, 0.35 * s); A.mushroom(c, -9 * s, -2 * s, 0.32 * s, '#ff9b6b'); } A.steam(c, 0, -8 * s, 0.6 * s, t); }
    else if (d.k === 'mochi') {
      plate();
      [[-9, 0], [9, 0], [0, -8]].forEach((p, i) => { c.beginPath(); c.ellipse(p[0] * s, p[1] * s, 10 * s, 8 * s, 0, 0, TAU); const g = c.createRadialGradient(p[0] * s - 3 * s, p[1] * s - 3 * s, 1, p[0] * s, p[1] * s, 11 * s); g.addColorStop(0, '#fff'); g.addColorStop(1, i === 2 ? '#ffb3c8' : '#ffd9e4'); c.fillStyle = g; c.fill(); c.strokeStyle = '#d0798f'; c.lineWidth = 1.4 * s; c.stroke(); });
      c.fillStyle = '#ffb52e'; c.beginPath(); c.ellipse(0, -13 * s, 6 * s, 2.5 * s, 0, 0, TAU); c.fill();
      A.berry(c, 0, -18 * s, 0.3 * s);
    } else if (d.k === 'jelly') {
      plate(); const w = 1 + Math.sin(t * 6) * 0.04;
      c.save(); c.scale(w, 2 - w);
      c.beginPath(); c.moveTo(-16 * s, 6 * s); c.bezierCurveTo(-18 * s, -20 * s, 18 * s, -20 * s, 16 * s, 6 * s); c.closePath();
      const g = c.createLinearGradient(-16 * s, -18 * s, 16 * s, 6 * s); g.addColorStop(0, 'rgba(200,230,255,0.95)'); g.addColorStop(1, 'rgba(110,150,240,0.95)');
      c.fillStyle = g; c.fill(); c.strokeStyle = '#4b63b0'; c.lineWidth = 1.5 * s; c.stroke(); c.restore();
      A.starfruit(c, 0, -8 * s, 0.45 * s);
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(-8 * s, -6 * s, 2 * s, 5 * s, 0.3, 0, TAU); c.fill();
    } else if (d.k === 'tea') {
      c.beginPath(); c.ellipse(0, 8 * s, 22 * s, 6 * s, 0, 0, TAU); c.fillStyle = '#e9eef2'; c.fill(); c.strokeStyle = '#8fa3b0'; c.lineWidth = 1.4 * s; c.stroke();
      c.beginPath(); c.moveTo(-14 * s, -10 * s); c.lineTo(14 * s, -10 * s); c.quadraticCurveTo(14 * s, 8 * s, 0, 8 * s); c.quadraticCurveTo(-14 * s, 8 * s, -14 * s, -10 * s);
      const g = c.createLinearGradient(-14 * s, 0, 14 * s, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, '#d8e6c8'); c.fillStyle = g; c.fill(); c.strokeStyle = '#6f8a5a'; c.stroke();
      c.beginPath(); c.arc(16 * s, -3 * s, 5 * s, -1.4, 1.4); c.stroke();
      c.fillStyle = d.c; c.beginPath(); c.ellipse(0, -10 * s, 14 * s, 3.4 * s, 0, 0, TAU); c.fill();
      leaf(c, -4 * s, -11 * s, 9 * s, 3 * s, -0.3, '#9be07a', '#3f8a3a', s);
      A.steam(c, 0, -14 * s, 0.6 * s, t);
    } else if (d.k === 'parfait') {
      c.beginPath(); c.moveTo(-14 * s, -24 * s); c.lineTo(14 * s, -24 * s); c.lineTo(8 * s, 4 * s); c.lineTo(-8 * s, 4 * s); c.closePath();
      c.save(); c.clip();
      [['#fff1d6', -24], ['#ff9fb8', -16], ['#ffe08a', -8], ['#c9b3ff', 0]].forEach(l => { c.fillStyle = l[0]; c.fillRect(-16 * s, l[1] * s, 32 * s, 8 * s); });
      c.restore(); c.strokeStyle = 'rgba(120,140,170,0.9)'; c.lineWidth = 1.6 * s; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(-11 * s, -22 * s, 3 * s, 22 * s);
      c.fillStyle = '#cfe0ea'; c.fillRect(-2 * s, 4 * s, 4 * s, 8 * s); c.beginPath(); c.ellipse(0, 13 * s, 12 * s, 3.5 * s, 0, 0, TAU); c.fill();
      c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(-6 * s, -26 * s, 7 * s, 0, TAU); c.arc(6 * s, -26 * s, 7 * s, 0, TAU); c.arc(0, -31 * s, 7 * s, 0, TAU); c.fill();
      A.starfruit(c, 4 * s, -38 * s, 0.4 * s); A.berry(c, -7 * s, -34 * s, 0.3 * s);
      glow(c, 0, -30 * s, 26 * s, '#fff2a0', 0.3);
    } else { // 수상한 죽
      A.bowl(c, 0, 0, s, '#a7a08a');
      c.fillStyle = 'rgba(90,80,60,0.5)'; [[-8, -1], [6, 1], [0, -3]].forEach(p => { c.beginPath(); c.arc(p[0] * s, p[1] * s, 2.2 * s, 0, TAU); c.fill(); });
      A.steam(c, 0, -6 * s, 0.6 * s, t);
    }
    c.restore();
  };
  // ── 산책 엽서 그림 (kind 0 들꽃 언덕 · 1 버섯 숲 · 2 별빛 호수), v = 엽서 번호(0..2)
  A.scene = function (c, w, h, kind, v, t, pal) {
    c.save();
    const sk = c.createLinearGradient(0, 0, 0, h);
    if (kind === 0) { sk.addColorStop(0, '#9fdcff'); sk.addColorStop(1, '#fff3d6'); }
    else if (kind === 1) { sk.addColorStop(0, '#5f9a7a'); sk.addColorStop(1, '#d8ecc0'); }
    else { sk.addColorStop(0, '#141a46'); sk.addColorStop(1, '#5a4f9a'); }
    c.fillStyle = sk; c.fillRect(0, 0, w, h);
    if (kind === 2) { for (let i = 0; i < 40; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t + i)); c.fillStyle = 'rgba(255,255,220,' + a + ')'; c.beginPath(); c.arc((i * 71) % w, (i * 37) % (h * 0.55), 0.6 + (i % 3) * 0.5, 0, TAU); c.fill(); } glow(c, w * 0.75, h * 0.22, h * 0.25, '#fff4c8', 0.6); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(w * 0.75, h * 0.22, h * 0.07, 0, TAU); c.fill(); }
    else glow(c, w * 0.8, h * 0.15, h * 0.4, '#fff7c2', kind === 0 ? 0.6 : 0.3);
    const hill = (yy, col, ph, amp) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let xx = 0; xx <= w; xx += 6) c.lineTo(xx, yy + Math.sin(xx / w * 5 + ph) * amp); c.lineTo(w, h); c.fill(); };
    if (kind === 0) { hill(h * 0.55, '#b7e39a', 0, h * 0.04); hill(h * 0.7, '#93d27c', 2, h * 0.05); for (let i = 0; i < 30; i++) flower(c, (i * 53) % w, h * 0.66 + ((i * 29) % (h * 0.32)), h * 0.025, ['#fff', '#ffd1e3', '#fff3a0'][i % 3], ['#ffd24a', '#ff7fae', '#ffb52e'][i % 3], 5, 0); }
    else if (kind === 1) {
      for (let i = 0; i < 7; i++) { const tx = i * w / 6, th = h * (0.6 + (i % 2) * 0.15); c.fillStyle = i % 2 ? '#3d6e52' : '#2f5c45'; rr(c, tx - w * 0.03, h - th, w * 0.06, th, 6); c.fill(); c.fillStyle = i % 2 ? '#4f8a5f' : '#447d55'; c.beginPath(); c.arc(tx, h - th, w * 0.12, 0, TAU); c.fill(); }
      hill(h * 0.78, '#7bb26a', 1, h * 0.03);
      for (let i = 0; i < 6; i++) A.mushroom(c, w * 0.1 + i * w * 0.16, h * 0.84 + (i % 2) * h * 0.04, h * 0.007 * (1 + (i % 3) * 0.3), i % 2 ? '#ff9b6b' : '#ff6b7d');
      for (let i = 0; i < 10; i++) glow(c, (i * 97) % w, h * 0.3 + (i * 41) % (h * 0.4), h * 0.04, '#e8ffb0', 0.5);
    } else {
      hill(h * 0.6, '#2c3a6e', 0, h * 0.03);
      c.beginPath(); c.ellipse(w * 0.5, h * 0.78, w * 0.42, h * 0.12, 0, 0, TAU); const lg = c.createLinearGradient(0, h * 0.66, 0, h * 0.9); lg.addColorStop(0, '#7f8fe0'); lg.addColorStop(1, '#2c3a8a'); c.fillStyle = lg; c.fill();
      for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,220,0.7)'; c.fillRect(w * 0.15 + (i * 37) % (w * 0.7), h * 0.72 + (i * 13) % (h * 0.12), 6, 1.5); }
      c.fillStyle = '#1f2a55'; c.fillRect(0, h * 0.9, w, h);
      for (let i = 0; i < 8; i++) glow(c, (i * 83 + 20) % w, h * 0.45 + (i * 29) % (h * 0.3), h * 0.03, '#d6ff8a', 0.7);
    }
    // 엽서마다 다른 소품
    const props = [
      [() => butterfly(c, w * 0.7, h * 0.4, h * 0.012, t), () => A.honey(c, w * 0.72, h * 0.8, h * 0.012), () => { // 편지 봉투: 덮개 선 + 하트 봉인 + 우표
        const ex = w * 0.62, ey = h * 0.52, ew = w * 0.2, eh = h * 0.18; rr(c, ex, ey, ew, eh, 8); c.fillStyle = '#ffd1e3'; c.fill(); c.strokeStyle = '#c45a92'; c.lineWidth = 2; c.stroke();
        c.lineJoin = 'round'; c.beginPath(); c.moveTo(ex + 4, ey + 4); c.lineTo(ex + ew / 2, ey + eh * 0.58); c.lineTo(ex + ew - 4, ey + 4); c.stroke();
        c.lineWidth = 1.5; c.beginPath(); c.moveTo(ex + 4, ey + eh - 4); c.lineTo(ex + ew * 0.36, ey + eh * 0.5); c.moveTo(ex + ew - 4, ey + eh - 4); c.lineTo(ex + ew * 0.64, ey + eh * 0.5); c.stroke();
        heart(c, ex + ew / 2, ey + eh * 0.55, eh * 0.13, '#ff5f86');
        rr(c, ex + ew - eh * 0.36, ey + eh * 0.1, eh * 0.26, eh * 0.3, 2); c.fillStyle = '#fff3a0'; c.fill(); c.strokeStyle = '#e0a030'; c.lineWidth = 1; c.stroke(); }],
      [() => A.mushroom(c, w * 0.72, h * 0.78, h * 0.02, '#ff6b7d'), () => squirrel(c, w * 0.72, h * 0.82, h * 0.011), () => { for (let i = 0; i < 5; i++) glow(c, w * (0.6 + i * 0.06), h * (0.5 + Math.sin(i) * 0.08), h * 0.06, '#e8ffb0', 0.9); }],
      [() => { for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(255,255,220,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * (0.2 + i * 0.2), h * 0.1); c.lineTo(w * (0.15 + i * 0.2), h * 0.25); c.stroke(); } }, () => A.starfruit(c, w * 0.72, h * 0.62, h * 0.016), () => { c.beginPath(); c.ellipse(w * 0.7, h * 0.78, w * 0.08, h * 0.02, 0, 0, TAU); c.fillStyle = '#ffd36b'; c.fill(); glow(c, w * 0.7, h * 0.75, h * 0.12, '#ffe08a', 0.7); }],
    ];
    props[kind][v % 3]();
    A.mongle(c, w * 0.36, h * 0.9, h * 0.0062, { stage: 2, pal: pal || 'mint', t: t, mood: 'happy', bag: true, look: 1 });
    c.restore();
  };
  function butterfly(c, x, y, s, t) {
    c.save(); c.translate(x, y); const f = Math.abs(Math.sin(t * 8)) * 0.7 + 0.3;
    for (const sx of [-1, 1]) { c.save(); c.scale(sx * f, 1); c.beginPath(); c.ellipse(8 * s, -5 * s, 9 * s, 7 * s, -0.4, 0, TAU); c.ellipse(7 * s, 6 * s, 6 * s, 5 * s, 0.4, 0, TAU); const g = c.createRadialGradient(6 * s, 0, 1, 6 * s, 0, 12 * s); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#ff9a5c'); c.fillStyle = g; c.fill(); c.strokeStyle = '#a0522d'; c.lineWidth = 1 * s; c.stroke(); c.restore(); }
    c.fillStyle = '#5a3a2a'; c.beginPath(); c.ellipse(0, 0, 1.6 * s, 8 * s, 0, 0, TAU); c.fill();
    c.restore();
  }
  function squirrel(c, x, y, s) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(10 * s, 0); c.bezierCurveTo(34 * s, -6 * s, 34 * s, -40 * s, 14 * s, -36 * s); c.bezierCurveTo(26 * s, -28 * s, 22 * s, -10 * s, 8 * s, -8 * s); c.closePath();
    c.fillStyle = '#d98a4a'; c.fill(); c.strokeStyle = '#7a4520'; c.lineWidth = 1.5 * s; c.stroke();
    c.beginPath(); c.ellipse(0, -10 * s, 11 * s, 12 * s, 0, 0, TAU); c.fillStyle = '#e9a060'; c.fill(); c.stroke();
    c.beginPath(); c.arc(-2 * s, -26 * s, 9 * s, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-8 * s, -32 * s); c.lineTo(-6 * s, -40 * s); c.lineTo(-2 * s, -33 * s); c.fill(); c.stroke();
    c.fillStyle = '#2b1d24'; c.beginPath(); c.arc(-5 * s, -27 * s, 1.8 * s, 0, TAU); c.fill();
    c.fillStyle = '#fff3e0'; c.beginPath(); c.ellipse(-2 * s, -8 * s, 6 * s, 7 * s, 0, 0, TAU); c.fill();
    c.restore();
  }
  A.butterfly = butterfly;

  W.MongleArt = A;
})(window);
