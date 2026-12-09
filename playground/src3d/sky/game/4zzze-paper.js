/* 12/9 BK 결정 '지금 배경에 맞춰 적·인물 다시': 일반 적 그림은 손그림 한 장(src3d/sky/paper)에서 만든 칸 그림.
   장마다 덧칠(MOBPAL 빛깔·몸 비율·머리 장식)과 어두운 몸 밝히기는 3D 회색 그림용이라 손그림에는 끈다.
   역할 빛깔(쏘개·부푼·던지개 D.tint)은 알아보는 데 필요해서 얹되 옅게(.38 → .3).
   끄기(예전 3D 그림으로): 그림 파일을 project-files 5raksil-sky/sprite-3d-backup 에서 되돌리고 이 파일 삭제 */
const PAPER = new Set(['heron', 'fluffking', 'creaker', 'rustship', 'oldtree', 'whale', 'gatekeeper', 'windlord', 'bird', 'fluff', 'seed', 'keeper', 'mudfluff', 'bogpod', 'heronling', 'shellsnail', 'rustfluff', 'boltpod', 'rustcrow', 'scarecrow', 'cogkeeper', 'saltfluff', 'barnpod', 'gull', 'crab', 'barnkeeper',
  'mossfluff', 'thornpod', 'mothbird', 'rootling', 'rootkeeper', 'stormfluff', 'sparkpod', 'stormbird', 'stormling', 'stormkeeper', 'dustfluff', 'stonepod', 'ashbird', 'stoneguard', 'stonekeeper', 'galefluff', 'galepod', 'galebird', 'galeling', 'galekeeper', 'sailray']);
for (const k of PAPER) { delete MOBPAL[k]; MLUM[k] = 255; }
{ const f = mobPaint; mobPaint = function (im, D, C, lk0) { if (!PAPER.has(D.spr) || D.boss) return f.apply(this, arguments); const key = D.spr + '|' + (D.tint || ''); if (C[key]) return C[key];
  if (!D.tint) return C[key] = im;
  try { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .3; g.fillStyle = D.tint; g.fillRect(0, 0, w, h); return C[key] = cv; } catch (e) { return C[key] = im; } }; }
/* 무리가 빽빽할 때 보통 적을 옅게(4zz2-r27) — 손그림은 회색으로 죽어 보여서 덜 옅게 */
{ const C = new WeakMap(); r27DimIm = function (im) { if (!im || !(im.naturalWidth || im.width)) return im; let c = C.get(im); if (c) return c;
  try { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if ('filter' in g) { g.filter = 'saturate(.78) brightness(.93)'; g.drawImage(im, 0, 0); g.filter = 'none'; } else g.drawImage(im, 0, 0); } catch (e) { c = im; }
  C.set(im, c); return c; }; }
