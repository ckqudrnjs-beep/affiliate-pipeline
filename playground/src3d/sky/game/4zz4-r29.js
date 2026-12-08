/* ---------- r29 (PC 블라인드 평가 r28: '02 프레임 숫자 20fps' · '주인공 옆 검은 선 그림' · '주인공이 흐린 유령' · '창 아래 기술 칸이 비침') ----------
   1) 주인공 그림을 '꽉 찬 그림'으로: 그림 칸의 반투명 화소(바람술사 지팡이 머리·옷 가장자리 등)로 몸 뒤 직업 색 테·바닥이 비쳐 유령처럼 보였음
      → 직업 그림마다 한 번 알파를 올린 사본(R29.sol)을 만들어 drawHero 동안만 바꿔 씀. 바람술사는 옷이 거의 흰 회색이라 대비를 조금 올리고 살짝 어둡게.
      맞을 때 흰 번쩍임(sprite flash, 더하기)도 주인공에겐 안 씀(맞은 칸 그림·찌그러짐이 맡음).
   2) 가리는 소품(4zv-melee.js mzProp): '거의 투명(14%) + 짙은 테'가 주인공 옆 검은 선 그림(와이어프레임)처럼 보였음 → 테 없이 55%로만 옅게.
      주인공은 어차피 맨 위에 그린다(4zq-hero.js).
   3) 사진 모드(shotMode)에선 '프레임 보기' 글씨를 숨김 — 이 컨테이너(GPU 없음) FPS는 성능 증거가 아님.
   4) PC에서 큰 창(.sk-pn)이 열려 있으면 캔버스(세계·기술 칸·위 메뉴) 위에 어두운 막을 덮어 창 아래로 비치는 기술 칸이 안 읽히게. 휴대폰은 그대로. */
const R29 = { sol: new WeakMap(), hero: 0, off: 0, flt: { windcaller: 'contrast(1.2) brightness(.9)' }, noDim: new Set(['talk', 'stuck', 'fb', 'demo', 'end']) }; /* 작은 대화·안내 창은 싸움 화면 위라 안 어둡게 */
function r29Solid(im, cls) { if (R29.off || !im || !im.complete || !im.naturalWidth) return im; let c = R29.sol.get(im); if (c) return c;
  try { const w = im.naturalWidth, h = im.naturalHeight; c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    if (R29.flt[cls] && 'filter' in g) g.filter = R29.flt[cls]; g.drawImage(im, 0, 0); g.filter = 'none';
    const d = g.getImageData(0, 0, w, h), a = d.data; for (let i = 3; i < a.length; i += 4) { const v = a[i]; if (v < 250) a[i] = v < 24 ? 0 : Math.min(255, (v - 24) * 2.4); } g.putImageData(d, 0, 0);
    c.src = 'r29sol:' + (im.src || cls); c.complete = true; c.naturalWidth = w; c.naturalHeight = h; } catch (e) { c = im; }
  R29.sol.set(im, c); return c; }
{ const f = drawHero; drawHero = function (P) { const k = P && P.cls, im = k && IM[k], s = r29Solid(im, k); if (!s || s === im) return f.apply(this, arguments);
    IM[k] = s; R29.hero = 1; try { return f.apply(this, arguments); } finally { IM[k] = im; R29.hero = 0; } }; }
{ const f = sprite; sprite = function (im, cw, ch, ax, ay, fr, row, X, Y, sc, flash, alpha) { if (R29.hero && flash) arguments[10] = 0; return f.apply(this, arguments); }; }
mzProp = function (o, im, m, X, Y, W, H, fade) { const tg = fade < .99 ? 1 : 0; o._mz = o._mz == null ? tg : o._mz + (tg - o._mz) * .22; if (o._mz < .02) o._mz = 0;
  x.globalAlpha = 1 - o._mz * .45; x.drawImage(im, m[0], m[1], m[2], m[3], X, Y, W, H); x.globalAlpha = 1; };
{ const f = perfTick; perfTick = function () { const r = f.apply(this, arguments); if (typeof SHOT !== 'undefined' && SHOT && PERF.el) PERF.el.hidden = true; return r; }; }
{ const f = draw; draw = function () { const r = f.apply(this, arguments);
    if (G && PANEL && !R29.noDim.has(PANEL) && !TOUCH.on && !isTouch()) { try { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(12,9,6,.62)'; x.fillRect(0, 0, x.canvas.width, x.canvas.height); x.restore(); } catch (e) {} }
    return r; }; }
if (DEBUG) window.__r29 = R29;
