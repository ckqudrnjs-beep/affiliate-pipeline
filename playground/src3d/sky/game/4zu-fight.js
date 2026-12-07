/* ---------- r22 싸움 화면 (r21 평가 전투 7 · 분위기 6.5~7) ----------
   1) 이름 카드: 싸움 중(ztFight)엔 떠오르는 이름 카드를 띄우지 않고 바닥 이름표 → '전리품 +N' 알약으로 바로 접음(4zt-calm.js).
      피해 숫자는 바닥 이름표·이름 카드·정예 이름·역할 이름판 칸을 피해서 뜸(5-draw.js PLC에 LBR을 넣음).
      역할 이름판(방패병·무당·부름꾼)은 바닥에 그리면 앞 적에 반쯤 가려 'Shieldk'처럼 잘려 보였음 → 적 그림 뒤(위층)에 그림.
   2) 알림: 위 띠(보스 체력·적 깃발) 밑으로 한 칸 띄움. 설명이 붙은 알림(안내)은 이 기기에서 3번 넘게 봤으면
      띠가 있을 땐(보스·정예 싸움) 아예 안 띄우고, 없을 땐 짧게(약 2초)만. 횟수는 localStorage 'sky_tipn'.
   3) 굴 어둠: 어둠 빛깔을 덮은 뒤 주인공·정령을 한 번 더(85% 밝기) 그려 검은 덩어리가 되지 않게.
   4) 효과 덩어리: 주인공 둘레(6칸)에 효과가 10개를 넘으면 가장 새 8개만 그대로, 나머지 효과·알갱이는 옅게(45%·60%),
      더하기 빛은 주인공 몸 칸에 빛 예산을 먼저 잡아 두어 하얗게 타지 않게. 적 공격 예고(mtele·mclaw)는 그대로. */
const ZU = { am: 1, np: [], fn: -1, old: null, many: false };
/* 정예 머리 위 이름(5-draw.js drawMob)이 그려진 칸을 기억 → 피해 숫자가 피함 */
{ const f = drawMob; drawMob = function (m) { const r = f.apply(this, arguments);
    if (m.elite && !m.dead && !m.D.big && G.t - (m.hitAt || -9) > 3 && G.tgtM !== m && MC[m.D.spr] && IM[m.D.spr]) { const c = MC[m.D.spr], [sx, sy0] = iso(m.x, m.y), sy = sy0 + (m.toss ? tossY(m) : (m.fy || 0) * 30) + (m.hangY || 0) - liftZ(m), top = sy - c[3] * .5 * 1.22 - 2;
      x.font = '700 9px system-ui'; ZU.np.push([sx, top - 7, x.measureText(m.E[0] + ' ' + m.D.n).width / 2 + 3, 13]); }
    return r; }; }
/* 역할 이름판: 바닥 차례에서는 건너뛰고 적을 다 그린 뒤 그림 */
{ const f = roleGround; roleGround = function (top) { if (!top) return; return f.apply(this, arguments); };
  ZU.role = f; }
function zuRoles(LBR) { if (TOSS.hud) return; ZU.role(); const k = r26RoleK(); x.font = `800 ${10 * k}px system-ui`; for (const m of G.mobs) { if (!m.role || m.dead) continue; const [sx, sy] = iso(m.x, m.y); LBR.push([sx, sy + 8 + 6.5 * k, x.measureText(ROLE[m.role][0]).width / 2 + 6 * k, 15 * k]); } }
{ const f = lootCards; lootCards = function (LBR) { if (G.lootC && G.lootC.length && ztFight()) { for (const d of G.lootC) d.rvX = 0; G.lootC = []; } /* 싸움 중엔 이름 카드 대신 알약 */
    const r = f.apply(this, arguments); if (LBR) { zuRoles(LBR); for (const q of ZU.np) LBR.push(q); } ZU.np.length = 0; return r; }; }
/* ---------- 2) 알림 ---------- */
const TIPN = (() => { try { return JSON.parse(localStorage.getItem('sky_tipn') || '{}') || {}; } catch (e) { return {}; } })();
function tipCount(m) { if (m.zn == null) { const k = seenKey(m.s); m.zn = TIPN[k] = Math.min(99, (TIPN[k] || 0) + 1); try { localStorage.setItem('sky_tipn', JSON.stringify(TIPN)); } catch (e) {} } return m.zn; }
{ const f = msgDraw; msgDraw = function (m, cx, y, mw, s) { const band = y > 8 + (TOUCH.on ? 40 : 32) * s + 12; /* 위에 보스 띠·적 깃발이 있음 */
    if (m.tip == null) m.tip = !!msgSplit(m.s)[1]; if (m.tip && tipCount(m) > 3) { if (band) return 0; if (m.t < 2.6) m.t = 2.6; } /* 여러 번 본 안내: 싸움 띠가 있으면 안 띄우고, 아니면 2초만 */
    const g = band ? 10 * s : 0, h = f.call(this, m, cx, y + g, mw, s); return h ? h + g : 0; }; }
/* ---------- 3) 굴 어둠 뒤 주인공 ---------- */
function zuHero(V) { const P = G.P; if (!P || P.dead || TOSS.hud || G.ci) return; const d = lay.dpr; x.save(); x.setTransform(d * V.Z, 0, 0, d * V.Z, d * V.ox, d * V.oy); x.globalAlpha = 1;
  if (OPT.q !== 'lo') x.filter = 'brightness(0.85)'; const sq = P._sq; drawHero(P); P._sq = sq; /* 눌림 시간은 한 번만 줄게 */ spDraw(P); x.filter = 'none'; x.restore(); x.globalAlpha = 1; x.shadowBlur = 0; }
/* ---------- 4) 효과 덩어리 ---------- */
const ZU_KEEP = 8, ZU_MANY = 10, ZU_RAW = new Set(['mtele', 'mclaw', 'lvl']);
function zuAlpha() { if (ZU.ga) return; const D = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha'); if (!D || !D.set) { ZU.ga = 2; return; }
  Object.defineProperty(x, 'globalAlpha', { configurable: true, get() { return D.get.call(this) / ZU.am; }, set(v) { if (v >= 0 && v <= 1) D.set.call(this, v * ZU.am); } }); ZU.ga = 1; }
function zuFrame() { if (ZU.fn === G.drawN) return; ZU.fn = G.drawN; const P = G.P, N = []; for (const f of G.fx) if (f.t >= 0 && !ZU_RAW.has(f.k) && hyp(f.x - P.x, f.y - P.y) < 6) N.push(f);
  ZU.many = N.length > ZU_MANY && !ZU.off; ZU.n = N.length; ZU.old = null; if (!ZU.many) return; N.sort((a, b) => a.t - b.t); ZU.old = new Set(N.slice(ZU_KEEP)); zuAlpha();
  const [hx, hy] = iso(P.x, P.y); lightW(hx, hy - 30, 34, .55); /* 주인공 몸 칸 빛 예산을 먼저 잡음 → 그 칸 더하기 빛은 절반쯤만 */ }
{ const f = drawFx; drawFx = function (q) { zuFrame(); if (!ZU.old || !ZU.old.has(q) || ZU.ga !== 1) return f.apply(this, arguments);
    ZU.am = .45; x.globalAlpha = 1; try { return f.apply(this, arguments); } finally { ZU.am = 1; x.globalAlpha = 1; } }; }
{ const f = drawParts; drawParts = function () { if (!ZU.many || ZU.ga !== 1 || ZU.fn !== G.drawN) return f.apply(this, arguments);
    ZU.am = .6; x.globalAlpha = 1; try { return f.apply(this, arguments); } finally { ZU.am = 1; x.globalAlpha = 1; } }; }
