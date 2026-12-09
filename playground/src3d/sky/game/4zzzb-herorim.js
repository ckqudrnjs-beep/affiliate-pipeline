// 12/9 블라인드 3차 '회색 기사가 땅·적에 묻힌다' → 주인공 짙은 테 바깥에 직업 색 띠를 한 겹 더(방패지기 파랑 등). PC·폰 같음, 글자 없음. 끄개 HROUT.off
const HROUT = { off: 0 };
{ const f = heroRim; heroRim = function (P, fr, X, Y) { const im = IM[P.cls], C = CLASSES[P.cls]; if (!HROUT.off && !R33.off && im && (im.complete || im.width) && C && C.col && typeof heroSil === 'function') {
    const sc = HERO_SC, w = HCH[0] * sc, h = HCH[1] * sc, L = X - HCH[2] * sc, T = Y - HCH[3] * sc, M = x.getTransform(), o = 1 / ((Math.hypot(M.a, M.b) / lay.dpr) || 1), r = (TOUCH.on ? 4.2 : 5.6) * o, cs = heroSil(im, fr, P.dir, C.col);
    x.save(); x.shadowBlur = 0; x.globalAlpha = .95; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.drawImage(cs, L + Math.cos(a) * r, T + Math.sin(a) * r, w, h); } x.restore(); }
  return f.apply(this, arguments); }; }
