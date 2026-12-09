/* 4zzu-herovis.js — 주인공이 바닥에 묻힘(12/9 r43 평가: '회색 주인공이 베이지 바닥과 섞임').
   방패지기 갑옷이 무채색 회색이라 밝은 흙·풀 바닥과 명도가 비슷했음 → 그림 사본(4zz4-r29.js r29Solid)에서
   채도 낮은 화소(갑옷)만 푸른 강철빛으로 물들이고 조금 어둡게·대비 있게. 방패·창 자루(채도 있는 색)는 그대로.
   #skydebug-hvoff 로 끔. */
const HVIS = { off: /hvoff/.test(location.hash), tint: { warden: [.78, .9, 1.2, .55, .9] } }; /* r,g,b 배율, 섞는 양, 밝기 */
function hvTint(c, t) { try { const g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, c.width, c.height), a = d.data, [tr, tg, tb, mx, br] = t;
    for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < 8) continue; const r = a[i], gg = a[i + 1], b = a[i + 2], M = Math.max(r, gg, b), m = Math.min(r, gg, b), s = M ? (M - m) / M : 0; if (s > .22) continue;
      const k = mx * (1 - s / .22), L = (r * .3 + gg * .59 + b * .11), Lc = Math.max(0, Math.min(255, (L - 128) * 1.15 + 128)) * br;
      a[i] = r + (Math.min(255, Lc * tr) - r) * k; a[i + 1] = gg + (Math.min(255, Lc * tg) - gg) * k; a[i + 2] = b + (Math.min(255, Lc * tb) - b) * k; }
    g.putImageData(d, 0, 0); } catch (e) { } }
{ const f = r29Solid; r29Solid = function (im, cls) { const c = f.apply(this, arguments), t = HVIS.tint[cls]; if (HVIS.off || !t || !c || c === im || c._hv || !c.getContext) return c; c._hv = 1; hvTint(c, t); return c; }; }
