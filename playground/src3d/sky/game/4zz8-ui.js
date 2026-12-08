/* r34 (BK 12/8 '창 표시·상태 창·바닥 아이템 글자가 부자연스럽다'): 화면 글씨·이름표·알약을 게임 그림체 한 벌로.
   1) 글꼴: 웹 기본 글꼴(system-ui) → 둥근 게임 글꼴 주아(Jua, SIL OFL, /fonts/sky-jua.woff2 — 게임 글자만 남긴 작은 판).
      캔버스 글씨는 font 값의 system-ui 앞에 끼워 넣고, 창(DOM)은 CSS로. 한 굵기뿐이라 굵기 범위를 100~900으로 적어 가짜 굵게(번짐)를 막음.
   2) 바닥 이름표·'전리품 +N' 알약: 검은 상자 → 창과 같은 짙은 나무빛 판 + 등급 빛 얇은 테 + 왼쪽 등급 보석, 글씨에 얇은 그림자.
   3) '▲ 더 좋은 … · 바로 끼기' 알약: 민트색 웹 단추 → 나무 판 + 금빛 테, ▲는 초록, '바로 끼기'는 금빛 작은 패.
   4) 캐릭터 창 '지금 수치': 한 덩어리 글 → 이름 | 값 두 칸 줄. */
const UI8 = { font: '"SkyJua",', ok: 0, fc: new Map() };
(() => { if (typeof document === 'undefined') return;
  const st = document.createElement('style');
  st.textContent = '@font-face{font-family:"SkyJua";src:url(/fonts/sky-jua.woff2) format("woff2");font-weight:100 900;font-style:normal;font-display:swap}'
    + '.sk-ov,.sk-ov *{font-family:"SkyJua",system-ui,-apple-system,"Noto Sans KR",sans-serif!important;font-synthesis:none}'
    + '.sk-ov{letter-spacing:.01em}'
    /* 바로 끼기 알약 */
    + '.sk-upchip{background:linear-gradient(#4a3826,#2c2016)!important;color:#f3e6cc!important;border:1.5px solid #c9a05a!important;box-shadow:0 2px 0 rgba(0,0,0,.45),inset 0 1px 0 rgba(255,236,200,.18)!important;padding:7px 8px 7px 14px!important;font-size:14px!important;font-weight:400!important;display:flex!important;align-items:center;gap:8px}'
    + '.sk-upchip b{color:#8fe39a;font-weight:400}.sk-upchip em{font-style:normal;color:#ffd98a}.sk-upchip i{font-style:normal;background:linear-gradient(#e9c06a,#b88a3a);color:#2c2016;border-radius:999px;padding:3px 10px;font-size:12.5px}'
    + '.sk-upchip:hover{filter:brightness(1.08)}'
    /* 지금 수치 표 */
    + '.sk-st8{display:grid;grid-template-columns:1fr 1fr;gap:1px 14px}.sk-st8 div{display:flex;justify-content:space-between;gap:6px;padding:1px 0;line-height:1.35;border-bottom:1px dashed rgba(200,176,136,.28)}'
    + '.sk-st8 span{opacity:.72}.sk-st8 b{font-weight:400;text-align:right}.sk-st8 .w{grid-column:1/3}';
  document.head.appendChild(st);
  try { document.fonts.load('16px "SkyJua"', '\uAC00\uB098 ABC 123').then(() => { UI8.ok = 1; }, () => {}); } catch (e) {}
  /* 캔버스 font: system-ui 앞에 주아를 끼움(한 번 바꾼 값은 기억) */
  const P = CanvasRenderingContext2D.prototype, D = Object.getOwnPropertyDescriptor(P, 'font');
  if (D && D.set) Object.defineProperty(P, 'font', { configurable: true, get: D.get, set(v) { let w = UI8.fc.get(v); if (w === undefined) { w = typeof v === 'string' && v.includes('system-ui') && !v.includes('SkyJua') ? v.replace(/system-ui/, UI8.font + 'system-ui') : v; if (UI8.fc.size < 600) UI8.fc.set(v, w); } D.set.call(this, w); } });
})();
/* 등급 보석(작은 마름모) */
function ui8Gem(cx, cy, r, c) { x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r * .8, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r * .8, cy); x.closePath(); x.fillStyle = c; x.fill(); x.strokeStyle = 'rgba(255,248,230,.55)'; x.lineWidth = .7; x.stroke(); }
/* 바닥 이름표 한 장: a = { sx, ty, w, hh, s, it, eq, hi }, txt = 쓸 글씨(없으면 a.s) */
function ui8Plate(a, txt) { const s = txt != null ? txt : a.s, it = a.it, rar = a.eq && it && it.r >= 1, col = it ? itemColor(it) : '#f0e6d2', gem = a.eq && it && it.r >= 2, gw = gem ? 9 : 0, w = a.w + gw, X = a.sx - w / 2, Y = a.ty, h = a.hh;
  x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowOffsetY = 1.5; x.shadowBlur = 2;
  const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(70,54,36,.9)'); g.addColorStop(1, 'rgba(34,25,16,.92)'); x.fillStyle = g; rr(X, Y, w, h, h * .38); x.fill(); x.restore();
  x.strokeStyle = rar ? col : 'rgba(230,205,160,.38)'; x.lineWidth = a.hi ? 1.4 : 1; rr(X + .5, Y + .5, w - 1, h - 1, h * .36); x.stroke();
  x.strokeStyle = 'rgba(255,238,205,.14)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X + h * .4, Y + 1.5); x.lineTo(X + w - h * .4, Y + 1.5); x.stroke();
  if (gem) ui8Gem(X + 7, Y + h / 2, 3.6, col);
  x.textAlign = 'center'; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillText(s, a.sx + gw / 2, Y + h - 3.5 + .8); x.fillStyle = rar ? col : '#efe4cf'; x.fillText(s, a.sx + gw / 2, Y + h - 3.5); }
/* 캐릭터 창 '지금 수치' → 두 칸 표 */
function ui8Stats() { if (typeof PANEL === 'undefined' || PANEL !== 'char' || !panel) return; for (const h4 of panel.querySelectorAll('h4')) { const c = h4.nextElementSibling; if (!c || !c.classList.contains('sk-card') || c.dataset.u8 || !/<br>/.test(c.innerHTML)) continue;
  const segs = c.innerHTML.split(/<br\s*\/?>/).flatMap(l => l.split(' · ')).map(t => t.trim()).filter(Boolean); if (segs.length < 5) continue;
  const row = t => { let m = t.match(/^([^:：]{1,14})[:：]\s*(.+)$/); if (m) return `<div class="w"><span>${m[1]}</span><b>${m[2]}</b></div>`; /* '피해: 작은 적 …' 처럼 쌍점 있으면 한 줄 넓게 */
    m = t.match(/^([^\d+\-~]*?)\s*((?:초당|per sec\S*)?\s*[+\-]?\d.*)$/i); return m && m[1] ? `<div${t.length > 30 ? ' class="w"' : ''}><span>${m[1]}</span><b>${m[2]}</b></div>` : `<div class="w"><span>${t}</span></div>`; };
  c.dataset.u8 = 1; c.innerHTML = '<div class="sk-st8">' + segs.map(row).join('') + '</div>'; } }
{ const f = render; render = function () { const r = f.apply(this, arguments); try { ui8Stats(); } catch (e) {} return r; }; }
