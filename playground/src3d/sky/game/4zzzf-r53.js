/* r53(12/10 평가 '화면에 마우스 표시가 없음' 4/7): PC 기술 줄 왼쪽 위에 작은 마우스 그림 — 왼쪽 단추 이동·적 누르면 공격, 오른쪽 단추 제자리 공격. 3레벨 뒤에도 늘 보임(글씨 줄은 3레벨까지) */
const R53 = { off: /r53off/.test(location.hash) };
function r53Mouse(g, s) {
  const mx = g.L + 6 * s, my = g.top - 30 * s, w = 13 * s, h = 19 * s; x.save();
  x.fillStyle = 'rgba(24,17,10,.88)'; rr(mx - 3 * s, my - 3 * s, w + 6 * s, h + 6 * s, 6 * s); x.fill();
  x.fillStyle = '#f3ead2'; rr(mx, my, w, h, w / 2); x.fill();
  x.fillStyle = '#7fd0f0'; x.beginPath(); x.moveTo(mx + w / 2, my); x.lineTo(mx + w / 2, my + h * .45); x.lineTo(mx, my + h * .45); x.arcTo(mx, my, mx + w / 2, my, w / 2); x.closePath(); x.fill();
  x.fillStyle = '#ffb04a'; x.beginPath(); x.moveTo(mx + w / 2, my); x.lineTo(mx + w / 2, my + h * .45); x.lineTo(mx + w, my + h * .45); x.arcTo(mx + w, my, mx + w / 2, my, w / 2); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(40,28,16,.9)'; x.lineWidth = Math.max(1, s * .8); rr(mx, my, w, h, w / 2); x.stroke(); x.beginPath(); x.moveTo(mx + w / 2, my); x.lineTo(mx + w / 2, my + h * .45); x.moveTo(mx, my + h * .45); x.lineTo(mx + w, my + h * .45); x.stroke();
  x.font = `800 ${Math.round(9.5 * s)}px system-ui`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.6)';
  const a = LANG === 'en' ? 'Move' : '이동', b = LANG === 'en' ? 'Attack' : '공격', tx = mx + w + 7 * s; x.strokeText(a, tx, my + h * .28); x.fillStyle = '#9fdcf5'; x.fillText(a, tx, my + h * .28);
  x.strokeText(b, tx, my + h * .78); x.fillStyle = '#ffc77a'; x.fillText(b, tx, my + h * .78); x.restore(); }
{ const f = pcBar; pcBar = function (cw, ch, s) { const r = f.apply(this, arguments); if (!R53.off && !isTouch()) r53Mouse(pcGeo(cw, ch, s), s); return r; }; }
/* r53(평가 '층마다 똑같은 초록 땅'): 바람탑 한 판의 2층은 가을 주황빛, 3층은 서늘한 물빛 — 섬 윗면 그림(캐시)에 색만 입힘(밝기는 그대로, 'color' 섞기). #r53off 로 끔 */
const R53FL = [null, ['#e08a2a', .5], ['#6aa8c8', .42]];
{ const f = islandTop; islandTop = function (Wd, s, g, T) { const fl = !R53.off && G && G.run && RN && RN.S ? (RN.S.f | 0) : 0, k = R53FL[fl] ? fl : 0;
    if (g._r53 !== k) { g.tc = null; g._r53 = k; }
    const had = g.tc, c = f.apply(this, arguments); if (c && c !== had && k) { const S = g.tcS || Math.min(T.S, 2.4, Math.sqrt(3.5e6 / ((g.maxx - g.minx + 20) * (g.maxy - g.miny + 20)))), pad = 10, q = c.getContext('2d');
      q.save(); q.setTransform(S, 0, 0, S, (pad - g.minx) * S, (pad - g.miny) * S); q.clip(g.top); q.globalCompositeOperation = 'color'; q.globalAlpha = R53FL[k][1]; q.fillStyle = R53FL[k][0]; q.fillRect(g.minx - pad, g.miny - pad, g.maxx - g.minx + pad * 2, g.maxy - g.miny + pad * 2); q.restore(); }
    return c; }; }
