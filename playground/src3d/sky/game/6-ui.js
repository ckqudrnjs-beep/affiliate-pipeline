
/* =================== 화면(DOM)·입력·소리 =================== */
let panel, raf = 0, last = 0, acc = 0, PANEL = null, SEL = null, SHOP = null;
const TOUCH = { on: false, pad: null, held: {} }, KEYS = {};
function css() {
  const st = document.createElement('style');
  st.textContent = '.sk-ov [hidden]{display:none!important}.sk-ov{position:fixed;inset:0;z-index:9999;background:#9cc8e8;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;font-family:system-ui,-apple-system,"Noto Sans KR",sans-serif;color:#3a2e22}.sk-ov canvas{box-shadow:none!important}.sk-ov>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
    + '.sk-pn{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;background:rgba(40,52,64,.45);padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) 8px max(8px,env(safe-area-inset-left))}'
    + '@keyframes skPop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}.sk-bx.sk-more::after{content:attr(data-more);position:sticky;bottom:-12px;display:block;text-align:center;font:800 11px system-ui;color:#fff;background:linear-gradient(rgba(184,154,106,0),#b89a6a 70%);padding:12px 0 4px;margin:0 -14px -12px;pointer-events:none}.sk-mg{display:grid;grid-template-columns:1fr 1fr;gap:4px}.sk-mg .sk-b{margin:0;width:100%}'
    + '.sk-bx{background:linear-gradient(#fbf6ea,#efe5d0);border:2px solid #b89a6a;border-radius:16px;box-shadow:0 10px 40px rgba(30,20,10,.35),inset 0 0 0 3px #fffaf0;max-width:min(860px,100%);max-height:100%;width:100%;overflow:auto;padding:12px 14px;position:relative}'
    + '.sk-bx h3{margin:0 0 8px;font-size:17px;color:#5a3e22}.sk-bx h4{margin:10px 0 6px;font-size:13px;color:#7a5a32}.sk-x{position:sticky;top:0;float:right;border:0;background:#c8a06a;color:#fff;border-radius:10px;width:32px;height:32px;font-size:16px;cursor:pointer;z-index:2}'
    + '.sk-kit{background:#fff6e2;border:1px solid #e2c99a;border-radius:10px;padding:6px 8px;margin:4px 0;font-size:12.5px;line-height:1.45}.sk-kit .sk-b{margin:0 6px 2px 0}.sk-kit .m{color:#7a6448}.sk-afk{display:flex;flex-wrap:wrap;gap:2px;margin-top:4px}.sk-afk .sk-b{font-size:11.5px;padding:5px 8px;margin:0}.sk-afk .sk-b.p{background:#ffe9b0;border-color:#d4a020}.sk-b{border:1.5px solid #b89a6a;background:#fffaf0;color:#5a3e22;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin:3px}.sk-b.p{background:#4f9fc8;border-color:#3a7fa8;color:#fff}.sk-b.g{background:#7ab85a;border-color:#5a9a3a;color:#fff}.sk-b:disabled{opacity:.45;cursor:default}'
    + '.sk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:5px}.sk-c{aspect-ratio:1;border-radius:9px;background:#e6dac0;border:1.5px solid #c8b088;position:relative;cursor:pointer;display:flex;align-items:center;justify-content:center}.sk-c canvas{width:84%;height:84%}.sk-c.on{outline:3px solid #4f9fc8}.sk-c i{position:absolute;right:2px;bottom:0;font-style:normal;font-size:10px;font-weight:800;color:#5a3e22;text-shadow:0 0 2px #fff}.sk-c b{position:absolute;left:3px;top:1px;font-size:10px;color:#a88a5a}.sk-c.r1{border-color:#3a8ae8;background:#dcebfb;box-shadow:inset 0 0 0 1px #6ab4ff}.sk-c.r2{border-color:#d8a800;background:#fbf0c8;box-shadow:inset 0 0 0 1px #ffd23a,0 0 6px #ffd23a88}.sk-c.r3{border-color:#e8661a;background:#fde0c8;box-shadow:inset 0 0 0 1px #ff8a3a,0 0 8px #ff8a3aaa}.sk-c.r4{border-color:#28b04a;background:#dcf6e0;box-shadow:inset 0 0 0 1px #5ee07a,0 0 8px #5ee07aaa}.sk-c.cu{box-shadow:inset 0 0 0 2px #a83a3a}'
    + '.sk-eq{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}@media (max-width:520px){.sk-eq{grid-template-columns:repeat(5,minmax(0,1fr))}}'
    + '.sk-fit{display:flex;flex-direction:column;overflow:hidden}.sk-cm::after{content:attr(data-more);position:sticky;bottom:-1px;display:block;text-align:center;font:800 11px system-ui;color:#f2cf86;background:linear-gradient(rgba(27,21,16,0),rgba(27,21,16,.95) 65%);padding:14px 0 3px;margin-top:-10px;pointer-events:none;z-index:2}.sk-fit>.sk-two{flex:1;min-height:0}.sk-fit>.sk-two>div{overflow:auto;min-height:0;overscroll-behavior:contain}.sk-cmp{display:grid;grid-template-columns:1fr 1fr;gap:6px;align-items:start}.sk-cmp .sk-card{font-size:11.5px;line-height:1.4;padding:6px 8px}.sk-cmp .sk-card .n{font-size:13px}.sk-cmp>div>.m{font-size:10.5px;color:#8a7458;margin:0 0 2px}.sk-acts{display:flex;flex-wrap:wrap;margin:-3px -3px 4px}.sk-fit>.sk-x{position:absolute;top:8px;right:8px}.sk-fit>h3{padding-right:40px}.sk-stg{display:grid;grid-template-columns:1fr 1fr;column-gap:10px}.sk-stg .sk-b{padding:3px 9px}'
    + '.sk-skw{grid-template-columns:3fr 2fr}.sk-skw .sk-sk{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.sk-skw .sk-br{padding:4px}.sk-skw .sk-s{padding:3px 4px;gap:5px;align-items:center}.sk-skw .sk-s canvas{width:32px;height:32px}.sk-skw .sk-s .f{font-size:11px;line-height:1.3}.sk-skw .sk-s b{font-size:12px}.sk-ult{margin-top:6px;border:1.5px solid #e8b05a;background:#fff6e4;border-radius:10px;padding:5px 8px;font-size:11.5px;line-height:1.4}.sk-skd .sk-card{font-size:12px;line-height:1.45}.sk-skd .sk-b.fk{display:block;width:calc(100% - 6px);text-align:left;font-size:11.5px;font-weight:600;padding:5px 8px}.sk-f2{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;width:calc(100% - 6px);margin:0 0 3px}.sk-skd .sk-f2 .sk-b.fk{width:auto;margin:0;font-size:10.5px;line-height:1.25;padding:4px 5px}.sk-skd h4{margin:6px 0 2px}'
    + '@media (max-height:560px){.sk-fit .sk-two{grid-template-columns:1.45fr 1fr}.sk-eq .sk-c{aspect-ratio:1.2}.sk-bx.sk-title .t{font-size:24px;margin:0}.sk-bx.sk-title .s{margin-bottom:4px}.sk-bx.sk-title>p:first-of-type{display:none}.sk-bx.sk-title .sk-cl canvas{width:62px;height:66px}.sk-bx.sk-title .sk-cl{padding:3px 2px}.sk-bx.sk-title .sk-cdesc{margin:4px 0}.sk-bx{padding:8px 10px}.sk-bx h3{font-size:15px;margin:0 0 4px}.sk-bx h4{margin:4px 0 3px;font-size:12px}.sk-x{width:28px;height:28px}.sk-two{gap:8px}.sk-fit .sk-grid{grid-template-columns:repeat(10,minmax(0,1fr));gap:3px}.sk-fit .sk-eq{gap:3px}.sk-c b{font-size:8.5px}.sk-c{border-radius:7px}.sk-b{padding:5px 9px;font-size:12px;margin:2px}.sk-card{font-size:11.5px;line-height:1.4;padding:6px 8px}.sk-card .n{font-size:13.5px}.sk-row{padding:2px 0;font-size:12px}.sk-hd{display:none}.sk-skw .sk-s canvas{width:28px;height:28px}.sk-skw .sk-s b{white-space:nowrap;font-size:11.5px}.sk-skw .sk-s .f{min-width:0;overflow:hidden}'
    + '.sk-fit .sk-doll{grid-template-columns:86px minmax(90px,1fr) 86px;padding:5px}.sk-fit .sk-doll .cl{display:grid;grid-template-columns:1fr 1fr;gap:3px}.sk-fit .sk-doll .bt{grid-template-columns:repeat(3,40px);gap:3px}.sk-fit .sk-doll .bd canvas{width:84px;height:90px}}'
    + '.sk-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media (max-width:640px){.sk-two{grid-template-columns:1fr}}'
    + '.sk-card{background:#fffaf0;border:1.5px solid #c8b088;border-radius:12px;padding:8px 10px;font-size:12.5px;line-height:1.55}.sk-card .n{font-size:15px;font-weight:800}.sk-card .m{color:#8a7458;font-size:11.5px}.sk-card .a{color:#3a7fa8}.sk-card .h{color:#9a7ad8}.sk-card .bad{color:#c84a3a}.sk-card .st{color:#7a5a32;font-style:italic;font-size:11.5px}'
    + '.sk-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed #d8c8a8;font-size:13px}.sk-row .f{flex:1}.sk-row small{color:#8a7458}'
    + '.sk-talk .sk-npcf{float:left;width:64px;height:68px;margin:-2px 12px 4px -2px;border-radius:12px;background:radial-gradient(circle at 50% 40%,#fff6e0,#e8d6b0);box-shadow:0 1px 3px rgba(0,0,0,.18)}.sk-talk{max-width:640px;height:auto;flex:none}.sk-pn:has(.sk-talk){align-items:flex-end;background:rgba(40,52,64,.18)}.sk-talk p{font-size:14.5px;line-height:1.7;margin:6px 0}.sk-talk .who{font-weight:800;color:#7a5a32}'
    + '.sk-title{max-width:760px;text-align:center}.sk-title .t{font-size:34px;font-weight:900;letter-spacing:.06em;color:#3a5a7a;margin:6px 0 0;text-shadow:0 2px 0 #fff}.sk-title .s{color:#7a8aa0;font-size:12px;letter-spacing:.3em;margin-bottom:10px}'
    + '.sk-cls{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:10px 0 6px}.sk-cdesc{font-size:12.5px;color:#5a4a36;background:#fffaf0;border:1px dashed #c8b088;border-radius:10px;padding:6px 10px;margin:0 0 8px;line-height:1.6}.sk-cl{border:2px solid #c8b088;border-radius:14px;background:#fffaf0;padding:6px 2px;cursor:pointer;text-align:center}.sk-cl.on{border-color:#4f9fc8;box-shadow:0 0 0 3px #4f9fc844}.sk-cl canvas{width:84px;height:90px}.sk-cl b{display:block;font-size:14px;white-space:nowrap}.sk-cl small{display:block;font-size:11.5px;color:#7a6a58;line-height:1.5}'
    + '.sk-sk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}@media (max-width:640px){.sk-sk{grid-template-columns:1fr}}.sk-br{background:#fffaf0;border:1.5px solid #c8b088;border-radius:12px;padding:6px}.sk-br h4{margin:2px 0 6px;text-align:center}.sk-s{display:flex;gap:8px;align-items:flex-start;padding:5px;border-radius:9px;cursor:pointer}.sk-s.on{background:#e2f0f8}.sk-s canvas{width:42px;height:42px;flex:none}.sk-s .f{flex:1;font-size:12px;line-height:1.45}.sk-s b{font-size:13px}.sk-s .lk{opacity:.45}'
    + '.sk-doll{display:grid;grid-template-columns:54px minmax(120px,1fr) 54px;gap:6px;align-items:start;background:radial-gradient(circle at 50% 42%,#fffaf0,#e6d8bc);border:1.5px solid #c8b088;border-radius:14px;padding:8px}.sk-doll .cl{display:flex;flex-direction:column;gap:5px}.sk-doll .bd{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%}.sk-doll .bd canvas{width:150px;height:160px;filter:drop-shadow(0 6px 4px rgba(60,40,20,.25))}.sk-doll .bd b{font-size:14px;color:#5a3e22}.sk-doll .bt{grid-column:1/4;display:grid;grid-template-columns:repeat(3,54px);justify-content:center;gap:6px}.sk-doll .sk-c b{font-size:9px}@media (max-height:520px){.sk-doll{grid-template-columns:44px minmax(100px,1fr) 44px;padding:6px}.sk-doll .cl{gap:3px}.sk-doll .bt{grid-template-columns:repeat(3,44px);gap:4px}.sk-doll .bd canvas{width:110px;height:118px}}'
    + '.sk-map canvas{width:100%;border-radius:12px;display:block;background:#bfe0f4}.sk-lg{display:flex;flex-wrap:wrap;gap:10px;font-size:11.5px;color:#7a6a58;margin-top:6px}.sk-lg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:-1px}'
    + '.sk-rot{position:absolute;inset:0;z-index:5;display:none;align-items:center;justify-content:center;text-align:center;color:#fff;font-size:20px;font-weight:800;background:#3a5a7af2;padding:20px}@media (orientation:portrait) and (pointer:coarse){.sk-ov.play .sk-rot{display:flex}}';
  st.textContent += '.sk-hexw{display:flex;justify-content:center}.sk-hex{position:relative;width:300px;height:300px;margin:4px auto;flex:none}.sk-hx{position:absolute;width:62px;height:54px;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:#d8c8a8;cursor:pointer;display:flex;align-items:center;justify-content:center}.sk-hx::before{content:"";position:absolute;inset:3px;clip-path:inherit;background:#efe4cc}.sk-hx.ctr::before{background:radial-gradient(#fff6d8,#ead6a8)}.sk-hx.ctr{background:#d8a84a}.sk-hx.on{background:#3a7fa8}.sk-hx.lk{background:#fff3c0}'
    + '.sk-gem{position:relative;width:30px;height:30px;transform:rotate(45deg);border-radius:6px;box-shadow:inset -4px -4px 0 rgba(0,0,0,.18),inset 3px 3px 0 rgba(255,255,255,.45),0 0 10px var(--g)}.sk-gem i{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transform:rotate(-45deg);font-style:normal;font-size:11px;font-weight:900;color:#fff;text-shadow:0 1px 2px #0008}'
    + '.sk-tray{display:flex;flex-wrap:wrap;gap:6px;min-height:44px;padding:6px;border:1.5px dashed #c8b088;border-radius:12px;background:#f6eedc}.sk-tr{width:40px;height:40px;border-radius:9px;display:flex;align-items:center;justify-content:center;cursor:pointer;border:1.5px solid transparent}.sk-tr.on{border-color:#3a7fa8;background:#dff0fb}'
    + '.sk-c u{position:absolute;left:4px;right:4px;bottom:3px;height:3px;border-radius:2px;background:#d8c8e8;overflow:hidden;text-decoration:none}.sk-c u b{display:block;height:100%;background:#9a6ae8}.sk-c em{position:absolute;right:2px;top:0;font-style:normal;font-size:11px;color:#9a6ae8;text-shadow:0 0 3px #fff}'
    + '.sk-cxg{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:5px}.sk-cx{position:relative;background:#fffaf0;border:2px solid #d8c8a8;border-radius:10px;padding:4px 6px;font-size:11.5px;line-height:1.25}.sk-cx b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sk-cx i{font-style:normal;color:#8a7458;font-size:10.5px}.sk-cx s{position:absolute;right:4px;top:2px;text-decoration:none;color:#d8a020;font-size:11px}.sk-cx.no{opacity:.45}.sk-cx.me{border-color:#3a7fa8}.sk-tr{align-self:stretch;width:100%;box-sizing:border-box;padding:0 2px;display:flex;gap:4px;justify-content:center;margin:3px 0}.sk-tn{position:relative;flex:1;min-width:0;background:#fffaf0;border:2px solid #d8c8a8;border-radius:10px;padding:3px 4px;font-size:11px;line-height:1.2;text-align:center;cursor:pointer}.sk-tn b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px}.sk-tn i{font-style:normal;color:#8a7458;font-size:10.5px}.sk-tn.on{border-color:#3a7fa8;box-shadow:0 0 0 2px #7fd1ff}.sk-tn.lk{opacity:.5}.sk-tn.mx{background:#fff1c4;border-color:#d8a83a}.sk-tn.cap b{white-space:normal}.sk-tn.cap{margin:5px 2px 2px;background:#fff3da;border-color:#e0b060}.sk-tn.cap.mx{background:linear-gradient(#ffe9a8,#ffd166);border-color:#b0802a}.sk-c .lk{position:absolute;left:1px;top:-1px;font-size:10px;text-decoration:none;z-index:1}.sk-c .ua{position:absolute;right:1px;bottom:0;font-size:12px;font-weight:900;color:#1f9a36;text-decoration:none;z-index:1;text-shadow:0 0 3px #fff,0 0 3px #fff}.sk-c.nw>canvas{opacity:.38;filter:grayscale(.7)}.sk-c .nd{position:absolute;right:3px;top:3px;width:8px;height:8px;border-radius:50%;background:#ff5a4a;box-shadow:0 0 0 1.5px #fff;z-index:1}.sk-c.sv{border-color:#d0402a;box-shadow:0 0 0 2px #d0402a}.sk-c.sv::after{content:"✓";position:absolute;right:2px;top:-1px;font-size:13px;font-weight:900;color:#fff;background:#d0402a;border-radius:0 7px 0 7px;padding:0 3px;z-index:1}.sk-c.no{opacity:.35}'
    + '.sk-tame{height:7px;border-radius:4px;background:#e6dcf4;overflow:hidden;margin:3px 0}.sk-tame b{display:block;height:100%;background:linear-gradient(90deg,#b49aff,#7a4ae8)}';
  st.textContent += RPGCSS + RPGART + LOOTCSS;
  st.textContent += SK3CSS; /* 셋째 기술: 휴대폰 기술 창 갈래 칸을 두 줄로(기술 | 트리 칸) */
  document.head.appendChild(st);
}
function mkDom() {
  css(); ov = document.createElement('div'); ov.className = 'sk-ov'; ov.hidden = true;
  cv = document.createElement('canvas'); x = cv.getContext('2d', { alpha: false }); ov.appendChild(cv);
  panel = document.createElement('div'); panel.className = 'sk-pn'; panel.hidden = true; ov.appendChild(panel);
  const rot = document.createElement('div'); rot.className = 'sk-rot'; rot.innerHTML = '↻<br>휴대폰을 가로로 돌려 주세요'; ov.appendChild(rot);
  document.body.appendChild(ov);
  addEventListener('resize', () => { if (!ov.hidden) layout(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && !PANEL) openPanel('menu'); if (document.hidden) { save(); cloudFlush(); } });
  input();
}
function layout() {
  const cw = ov.clientWidth || innerWidth, ch = ov.clientHeight || innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, OPT.q === 'lo' ? 1 : 2); if (cw * ch * dpr * dpr > 3.2e6) dpr = Math.sqrt(3.2e6 / (cw * ch));
  const Z = clamp(Math.min(ch / 350, cw / 740), .88, 1.5); // 폰 가로(412px)에서 약 1.18배 — 캐릭터가 무리에 묻히지 않게
  lay = { cw, ch, dpr, Z }; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); x.imageSmoothingQuality = 'high';
  TOUCH.on = matchMedia('(pointer:coarse)').matches || DEBUG && /touch/.test(location.hash);
  if (!TILES || TILES.S !== Z * dpr * 1.3) TILES = bakeTiles(Z * dpr * 1.3); /* 카메라 당김(4zf-zoom)에도 바닥이 흐리지 않게 */
}
const KM = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyZ: 'atk' }; /* 12/7: Z 누르고 있으면 가까운 적 공격 */
function inputVec() {
  let sx = 0, sy = 0; if (KEYS.l) sx--; if (KEYS.r) sx++; if (KEYS.u) sy--; if (KEYS.d) sy++;
  if (TOUCH.pad && (TOUCH.pad.dx || TOUCH.pad.dy)) { sx = TOUCH.pad.dx; sy = TOUCH.pad.dy; if (hyp(sx, sy) < .25) return [0, 0]; }
  if (PAD.dx || PAD.dy) { sx = PAD.dx; sy = PAD.dy; } // 게임패드 왼쪽 스틱
  if (!sx && !sy) return [0, 0]; // 마우스 이동은 P.path 로(누르고 있으면 계속 갱신)
  return scr2w(sx, sy);
}
const inputHeld = k => !!TOUCH.held[k] || (k === 'atk' && (MOUSE.atk || KEYS.atk));
const MOUSE = { x: 0, y: 0, down: 0, atk: 0 };
function mouseWorld() { const V = view(); return unIso((MOUSE.x - V.ox) / V.Z, (MOUSE.y - V.oy) / V.Z); }
function hitBtn(px, py) { for (const b of BTN) if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b; return null; }
const PKEY = { KeyI: 'inv', KeyC: 'char', KeyS: 'skill', KeyM: 'map', Tab: 'map', KeyJ: 'quest', KeyB: 'board', KeyK: 'codex' };
function press(k, down) {
  if (!G) return; const P = G.P;
  if (k === 'atk') { TOUCH.held.atk = down; if (down) { P.tgt = null; basicAttack(); } return; }
  if (!down) return;
  if (k[0] === 's' && k.length === 2) { P.aimLock = false; P.aim = null; castSkill(+k[1]); }
  else if (k === 'pot' || k === 'wpot') drink(k); else if (k === 'dodge') doDodge(); else if (k === 'use') interact();
  else if (['inv', 'char', 'skill', 'map', 'menu'].includes(k)) openPanel(k);
}
// 화면을 누른 곳: 사람·표지·끊긴 다리·떨어진 물건이면 그쪽으로 가서 쓰기, 아니면 그냥 이동
function clickWorld(px, py) {
  const P = G.P, Wd = G.Wd, V = view(), [wx, wy] = unIso((px - V.ox) / V.Z, (py - V.oy) / V.Z), Z = V.Z;
  const onScr = (ex, ey, h) => { const [sx, sy] = iso(ex, ey), X = V.ox + sx * Z, Y = V.oy + sy * Z; return Math.abs(px - X) < 20 * Z && py > Y - h * Z && py < Y + 8 * Z; };
  P.tgt = null; P.goal = null;
  for (const k in Wd.npcAt) { const [nx, ny] = Wd.npcAt[k]; if (onScr(nx, ny, 56)) { P.goal = { k: 'npc', id: k, x: nx, y: ny, r: 1.4 }; P.path = [nx + .6, ny + .6]; return; } }
  for (const w of Wd.wps) if (onScr(w.x, w.y, 60)) { if (w.on) P.goal = { k: 'wp', x: w.x, y: w.y, r: 1.3 }; P.path = [w.x + .5, w.y + .5]; return; }
  const d = G.drops.find(d => onScr(d.x, d.y, 30)); if (d) { P.path = [d.x, d.y]; return; }
  { const m = mobAt(wx, wy); if (m && !m.dead) { P.tgt = m; P.path = null; return; } } /* 12/7 디아블로 '엄마 테스트': 적을 왼쪽 클릭하면 다가가서 계속 공격 */
  const b = Wd.bridges[Wd.bq]; if (b.broken) for (const c of b.cells) { const cx = c % Wd.W + .5, cy = ((c / Wd.W) | 0) + .5; if (hyp(wx - cx, wy - cy) < 1.2) { P.goal = { k: 'bridge', x: cx, y: cy, r: 2.1 }; let best = null, bd = 1e9; for (const e of b.ends) { const ex = e % Wd.W + .5, ey = ((e / Wd.W) | 0) + .5, dd = hyp(ex - P.x, ey - P.y); if (dd < bd) { bd = dd; best = [ex, ey]; } } P.path = best || [cx, cy]; return; } }
  { const b2 = Wd.bridges[Wd.bq2]; if (b2 && b2.broken) for (const c of b2.cells) { const cx = c % Wd.W + .5, cy = ((c / Wd.W) | 0) + .5; if (hyp(wx - cx, wy - cy) < 1.2) { let best = null, bd = 1e9; for (const e of b2.ends) { const ex = e % Wd.W + .5, ey = ((e / Wd.W) | 0) + .5, dd = hyp(ex - P.x, ey - P.y); if (dd < bd) { bd = dd; best = [ex, ey]; } } P.path = best || [cx, cy]; return; } } }
  P.path = [wx, wy];
}
function input() {
  optInit(); padInit();
  addEventListener('keydown', e => {
    if (ov.hidden) return; if (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) { if (e.code === 'Escape') closePanel(); return; } if (KM[e.code]) { KEYS[KM[e.code]] = 1; e.preventDefault(); }
    if (e.code === 'Tab') e.preventDefault(); if (e.repeat) return; const c = e.code;
    if (c === 'Escape') { if (PANEL) { if (PANEL !== 'title') closePanel(); } else openPanel('menu'); return; }
    if (PANEL) { if (PANEL === 'title') return; if (PKEY[c]) { if (PANEL === PKEY[c]) closePanel(); else { SEL = null; SHOP = null; openPanel(PKEY[c]); } } return; }
    if (!G) return;
    if (/^Digit[1-4]$/.test(c)) { G.P.aimLock = !!MOUSE.in; if (MOUSE.in) { const [wx, wy] = mouseWorld(), dx = wx - G.P.x, dy = wy - G.P.y, d = hyp(dx, dy) || 1; G.P.aim = [dx / d, dy / d]; G.P.dir = w2dir(dx, dy); } castSkill(+c[5] - 1); }
    else if (c === 'Space') { doDodge(); e.preventDefault(); } else if (c === 'KeyQ') drink('pot'); else if (c === 'KeyR') drink('wpot'); else if (c === 'KeyF' || c === 'KeyE') interact();
    else if (PKEY[c]) openPanel(PKEY[c]);
  });
  addEventListener('keyup', e => { if (KM[e.code]) KEYS[KM[e.code]] = 0; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (!G || PANEL) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; const b = hitBtn(px, py);
    if (e.pointerType === 'touch' || TOUCH.on && e.pointerType !== 'mouse') { TOUCH.on = true; if (b) { press(b.k, 1); TOUCH.ids = TOUCH.ids || {}; TOUCH.ids[e.pointerId] = b.k; return; }
      if (px < lay.cw * .45) { TOUCH.pad = { id: e.pointerId, x0: px, y0: py, dx: 0, dy: 0 }; } else clickWorld(px, py); return; }
    if (b) { press(b.k, 1); return; }
    MOUSE.x = px; MOUSE.y = py; MOUSE.in = 1;
    if (e.button === 2 || e.button === 0 && e.shiftKey) { MOUSE.atk = 1; return; } /* Shift+왼쪽 클릭 = 제자리 공격 */
    if (e.button === 0) { MOUSE.down = 1; clickWorld(px, py); }
  });
  addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (TOUCH.pad && e.pointerId === TOUCH.pad.id) { const dx = px - TOUCH.pad.x0, dy = py - TOUCH.pad.y0, d = hyp(dx, dy), m = Math.min(1, d / 44); TOUCH.pad.dx = d ? dx / d * m : 0; TOUCH.pad.dy = d ? dy / d * m : 0; return; }
    if (e.pointerType !== 'mouse') return;
    MOUSE.x = px; MOUSE.y = py; MOUSE.in = 1; MOUSE.down = e.buttons & 1 ? MOUSE.down : 0; MOUSE.atk = e.buttons & 2 || e.buttons & 1 && e.shiftKey && MOUSE.atk ? 1 : 0;
    if (MOUSE.down && G && !PANEL) { const P = G.P; if (!P.goal && !P.tgt) { const [wx, wy] = mouseWorld(); P.path = [wx, wy]; } } });
  setInterval(() => { if (MOUSE.down && G && !PANEL && !G.P.goal && !TOUCH.on) { const [wx, wy] = mouseWorld(); G.P.path = [wx, wy]; } }, 120); // 누른 채 가만히 있어도 계속 따라감
  const up = e => { if (TOUCH.pad && e.pointerId === TOUCH.pad.id) TOUCH.pad = null; if (TOUCH.ids && TOUCH.ids[e.pointerId]) { press(TOUCH.ids[e.pointerId], 0); delete TOUCH.ids[e.pointerId]; }
    if (e.pointerType === 'mouse') { MOUSE.down = e.buttons & 1 ? MOUSE.down : 0; MOUSE.atk = e.buttons & 2 || e.buttons & 1 && e.shiftKey && MOUSE.atk ? 1 : 0; } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('blur', () => { MOUSE.down = 0; MOUSE.atk = 0; for (const k in KEYS) KEYS[k] = 0; });
}
function mobAt(wx, wy) { let b = null, bd = .9; for (const m of G.mobs) { if (m.dead) continue; const d = hyp(m.x - wx + .3, m.y - wy + .3); if (d < bd + m.r) { bd = d; b = m; } } return b; }

/* ---------- 소리(코드로 합성) ---------- */
const A = { ctx: null, muted: false };
function audioInit() { try { A.muted = localStorage.getItem('sky_mute') === '1'; } catch (e) {} if (A.ctx) { A.ctx.resume(); return; } try { A.ctx = new (window.AudioContext || window.webkitAudioContext)(); A.root = A.ctx.createGain(); A.root.connect(A.ctx.destination); A.mus = A.ctx.createGain(); A.mus.connect(A.root); A.master = A.ctx.createGain(); A.master.connect(A.root); optAudio(); wind(); } catch (e) {} }
function tone(f, d, type, v, f2, delay) { const c = A.ctx; if (!c || A.muted) return; const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v || .2, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(A.master); o.start(t); o.stop(t + d + .02); }
function noise(d, v, fq, q, delay) { const c = A.ctx; if (!c || A.muted) return; const t = c.currentTime + (delay || 0), n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq || 1200; f.Q.value = q || 1; const g = c.createGain(); g.gain.setValueAtTime(v || .2, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(g); g.connect(A.master); s.start(t); }
function sfx(k) {
  if (!A.ctx || A.muted) return;
  switch (k) {
    case 'hit': noise(.08, .3, 900, 1.5); tone(180, .08, 'triangle', .15, 90); break; case 'crit': noise(.12, .4, 1400, 1); tone(320, .12, 'square', .1, 120); break;
    case 'hurt': tone(220, .15, 'sawtooth', .12, 110); break; case 'block': tone(900, .08, 'square', .08, 600); break;
    case 'coin': tone(1320, .08, 'triangle', .12); tone(1760, .12, 'triangle', .1, null, .06); break; case 'pick': tone(660, .08, 'triangle', .12, 990); break;
    case 'lvl': [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .15, null, i * .09)); break;
    case 'dodge': noise(.25, .25, 700, .7); break; case 'shoot': noise(.14, .18, 1600, 2); break;
    case 'line': case 'nova': noise(.16, .3, 1100, 1.2); break; case 'cone': noise(.3, .35, 600, .6); break; case 'buff': case 'shield': tone(392, .4, 'sine', .14, 523); break;
    case 'shout': tone(160, .35, 'sawtooth', .12, 120); break; case 'flag': tone(523, .3, 'triangle', .12, 659); break; case 'twister': case 'gust': noise(.6, .3, 500, .5); break;
    case 'bolt': case 'chain': noise(.12, .35, 3000, 2); tone(1200, .1, 'square', .06, 300); break; case 'mist': noise(.8, .15, 400, .4); break;
    case 'slam': tone(70, .4, 'sine', .4, 40); noise(.3, .3, 300, .7); rsx('boss', .5, .9 + Math.random() * .15); break; case 'die': tone(330, .8, 'triangle', .15, 110); break; case 'fall': tone(700, .5, 'sine', .12, 120); break;
    case 'bell': tone(660, .9, 'sine', .12, 640); tone(1320, .6, 'sine', .05, 1300); tone(990, .7, 'triangle', .04); break;
    case 'no': tone(200, .1, 'square', .06); break; case 'drink': tone(520, .15, 'sine', .12, 780); break;
    case 'ench': tone(880, .3, 'triangle', .14, 1320); break; case 'fail': tone(300, .4, 'sawtooth', .1, 120); break;
  }
}
function wind() { // 잔잔한 바람 + 가끔 피리 소리
  const c = A.ctx, n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .995 + (Math.random() * 2 - 1) * .02; d[i] = l; }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = c.createGain(); g.gain.value = .5; s.connect(f); f.connect(g); g.connect(A.mus || A.master); s.start();
  const sc = [392, 440, 523, 587, 659, 784]; setInterval(() => { if (!G || PANEL || ov.hidden || ambOn() || Math.random() < .5) return; const f0 = pick(sc); tone(f0, 1.6, 'sine', .035); if (Math.random() < .5) tone(pick(sc) / 2, 2.2, 'triangle', .025, null, .4); }, 2600);
}

/* ---------- 창(패널) ---------- */
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function closePanel() { PANEL = null; SEL = null; SHOP = null; SALV = null; SALVC = 0; panel.hidden = true; panel.innerHTML = ''; last = performance.now(); chipHide(); if (G) { calc(G.P); save(); } }
function openPanel(k, arg) { PANEL = k; panel.hidden = false; SEL = arg != null && k !== 'talk' ? SEL : SEL; render(arg); chipHide(); }
function iconCanvas(it, s) { const c = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = s * d; const g = c.getContext('2d'); g.scale(d, d); drawIcon(it, 0, 0, s, g); return c; }
function tameBar(it) { if (!it || it.g || !it.hid || !it.id) return ''; return it.tame >= TAME_N ? '<em>✦</em>' : `<u><b style="width:${Math.round((it.tame || 0) / TAME_N * 100)}%"></b></u>`; }
function cell(it, k, extra) { const up = it && !it.g && k[0] !== 'e' && G && G.P && !SALV ? gearUp(G.P, it) : 0, r = (it && !it.g ? ' r' + it.r : '') + (up === 1 ? ' up' : up === -1 ? ' nw' : ''), sv = SALV && PANEL === 'inv' && k[0] === 'i' && it ? (SALV.has(it.uid) ? ' sv' : salvOk(it) ? '' : ' no') : ''; return `<div class="sk-c${r}${it && it.st === -1 && it.id ? ' cu' : ''}${SEL === k && !sv ? ' on' : ''}${sv}" data-c="${k}">${extra || ''}${it && it.lk ? '<s class="lk">' + r33g('lock') + '</s>' : ''}${up === 1 ? '<s class="ua">▲</s>' : ''}${it && it.nw && k[0] === 'i' ? '<s class="nd"></s>' : ''}${it ? '<span data-ic="' + k + '"></span>' : ''}${tameBar(it)}${it && it.n > 1 ? '<i>' + it.n + '</i>' : it && it.en ? '<i>+' + it.en + '</i>' : ''}</div>`; }
function fillIcons(map) { panel.querySelectorAll('[data-ic]').forEach(el => { const it = map(el.dataset.ic); if (!it) return; const sz = +el.dataset.sz || 48, c = iconCanvas(it, sz); if (el.dataset.sz) c.style.width = c.style.height = sz + 'px'; el.replaceWith(c); }); }
function itemCard(it, P, cmp) {
  if (!it) return ''; const b = it.g ? null : BASE[it.b], L = [];
  L.push(`<div class="n" style="color:${it.g ? '#5a3e22' : shade(itemColor(it))}">${esc(itemName(it))}</div>`);
  if (it.g) { L.push(`<div class="m">${esc(GOODS[it.g].d)}</div>`); return '<div class="sk-card">' + L.join('') + '</div>'; }
  L.push(`<div class="m">${RAR[it.r].n} · ${SLOTN[b.s === 'ring' ? 'ring1' : b.s]}${b.cls ? ' · ' + CLASSES[b.cls].name + ' 전용' : ''} · ${b.lv}레벨 · 무게 ${weightOf({ ...it, n: 1 })}${it.n > 1 ? ' · ' + it.n + '개 묶음' : ''}</div>`);
  const m = itemMods({ ...it, af: [], hid: null }, {});
  if (m.dmg) L.push(`작은 적 피해 <b>${m.dmg[0]}~${m.dmg[1]}</b> · 큰 적 피해 <b>${m.dmg[2]}~${m.dmg[3]}</b>`);
  if (WTP[it.tp]) L.push(`<div class="a">무기 성격 <b>${WTP[it.tp][0]}</b>: ${WTP[it.tp][4]}</div>`);
  if (m.ac) L.push(`<div>방어력 <b>${m.ac}</b>${b.blk ? ' · 막기 ' + b.blk + '%' : ''}</div>`);
  if (b.sail) L.push(`<div>활공 ${b.sail[0]}칸 · 다시 쓰기 ${b.sail[1]}초</div>`);
  for (const k in b.fix || {}) L.push(`<div class="a">${afxText(k, b.fix[k], P.cls)}</div>`);
  if (!it.id) L.push('<div class="m">감정하면 옵션이 보여요 (이야기꾼 솔바람 · 살펴보기 쪽지)</div>');
  else { for (const [k, v] of it.af) L.push(AFXK[k].pw ? `<div class="a" style="color:#e0a020">✦ ${afxText(k, v, P.cls)}</div>` : `<div class="a">${afxText(k, v, P.cls)}</div>`); if (it.u && it.id && UPW[it.u]) L.push(`<div class="a" style="color:#e0a020">✦ ${afxText(UPW[it.u][0], UPW[it.u][1], P.cls)}</div>`); if (it.u && it.id) L.push(ufocText(it, P.cls), grailText(it)); if (it.hid) L.push(it.tame >= TAME_N ? `<div class="h">✦ 길들임 완료: <b>${afxText(it.hid[0], it.hid[1], P.cls)}</b></div>` : `<div class="h">길들이기 ${it.tame || 0}/${TAME_N} · 숨은 옵션 1개 <b>잠김</b></div><div class="sk-tame"><b style="width:${Math.round((it.tame || 0) / TAME_N * 100)}%"></b></div><div class="m" style="font-size:11px">입고 밑것을 ${TAME_N - (it.tame || 0)}마리 더 쓰러뜨리면 숨은 옵션이 열려요.</div>`); }
  if (it.set && it.id) { const S = SETS[it.set], n = setCount(P)[it.set] || 0; L.push(`<div class="h">「${S.n}」 ${n}/${S.parts.length}</div>`); for (const [c, fx] of S.bonus) L.push(`<div class="${n >= c ? 'a' : 'm'}">${c}벌: ${fx.map(([k, v]) => afxText(k, v, P.cls)).join(', ')}</div>`); }
  if (it.u && it.id) L.push(`<div class="st">${esc(UNIQ.find(u => u.id === it.u).story)}</div>`);
  if (it.st === 1) L.push('<div class="a">축복: 기본 수치 +1, 강화 실패 1번 막아 줌</div>'); if (it.st === -1 && it.id) L.push('<div class="bad">저주: 기본 수치 -1, 맑은 샘물로 정화하기 전엔 벗을 수 없음</div>');
  const why = canWear(P, it); if (why) L.push(`<div class="bad">${esc(why)}</div>`);
  L.push(runeCard(it, P)); L.push(`<div class="m">팔 때 ${priceOf(it)}G</div>`);
  return '<div class="sk-card">' + L.join('') + '</div>' + (cmp ? '<div class="m" style="font-size:11px;margin:6px 0 2px">지금 낀 것</div>' + itemCard(cmp, P) : '');
}
function shade(c) { const r = RAR.find(r => r.c === c); return r ? r.d : c; }
// 부위별 말: [끼울 때, 뺄 때]
const EQV = { weapon: ['무기 들기', '가방에 넣기'], off: ['손에 들기', '가방에 넣기'], helm: ['쓰기', '벗기'], armor: ['입기', '벗기'], legs: ['입기', '벗기'], inner: ['받쳐 입기', '벗기'], cloak: ['두르기', '벗기'], gloves: ['끼기', '벗기'], belt: ['매기', '풀기'], boots: ['신기', '벗기'], amulet: ['걸기', '빼기'], ear: ['달기', '빼기'], ring: ['끼기', '빼기'], ring1: ['끼기', '빼기'], ring2: ['끼기', '빼기'], sail: ['달기', '떼기'] };
function eqVerb(s, off) { return (EQV[s] || ['입기', '벗기'])[off ? 1 : 0]; }
function wearWhy(P, it) { const why = canWear(P, it); if (!why) return ''; const b = BASE[it.b]; return b.cls && b.cls !== P.cls ? why + ' · 지금 직업: ' + CLASSES[P.cls].name : why; }
// 가방 칸을 두 번 누르면(더블클릭·더블탭) 빈 부위에 바로 끼운다
let DBL = { k: null, t: 0 };
// 돌려주는 값: null(장비 아님) · ''(꼈음) · 안내 문구
function dblEquip(k) { const P = G.P, i = +k.slice(1), it = P.inv[i]; if (!it || it.g) return null; const why = wearWhy(P, it); if (why) return why;
  const s = slotFor(P, it); if (P.eq[s]) return SLOTN[s] + ' 칸이 차 있어요 · 「' + eqVerb(BASE[it.b].s) + '」를 누르면 바꿔 껴요';
  equip(single(i)); SEL = null; return ''; }
function slotFor(P, it) { const s = BASE[it.b].s; if (s === 'ring') return !P.eq.ring1 ? 'ring1' : !P.eq.ring2 ? 'ring2' : 'ring1'; return s; }
function equip(i) { const P = G.P, it = P.inv[i], why = wearWhy(P, it); if (why) { toast(why); return; } const s = slotFor(P, it), old = P.eq[s]; if (old && old.st === -1 && old.id) { toast('저주받은 장비는 정화하기 전에 벗을 수 없어요'); return; } P.inv.splice(i, 1); if (old) P.inv.push(old); P.eq[s] = it; if (it.st === -1) it.id = true; calc(P); }
function unequip(s) { const P = G.P, it = P.eq[s]; if (!it) return; if (it.st === -1 && it.id) { toast('저주받은 장비는 정화하기 전에 벗을 수 없어요'); return; } if (P.inv.length >= INV_MAX || bagWeight(P) + weightOf(it) > bagCap(P) * 1.5) { toast('가방이 가득 찼어요'); return; } P.inv.push(it); delete P.eq[s]; calc(P); }
let toastT = 0; function toast(s) { const t = panel.querySelector('.sk-toast'); if (t) { t.textContent = s; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { t.style.opacity = 0; }, 1800); } else if (G) say(s, '#fff', 1); }
const TOAST = '<div class="sk-toast" style="position:sticky;bottom:0;margin-top:8px;background:#5a3e22;color:#fff;border-radius:10px;padding:7px 10px;font-size:13px;opacity:0;transition:opacity .3s;text-align:center">.</div>';
function render(arg) {
  const P = G && G.P, k = PANEL; let h = '';
  const X = '<button class="sk-x" data-a="x" aria-label="닫기">✕</button>';
  if (k === 'inv') {
    const sel = SEL, si = sel && sel[0] === 'i' ? +sel.slice(1) : -1, ss = sel && sel[0] === 'e' ? sel.slice(1) : null, it = si >= 0 ? P.inv[si] : ss ? P.eq[ss] : null;
    h = `<div class="sk-bx sk-fit">${X}<h3>가방 <small style="font-size:12px;color:#8a7458">${P.gold.toLocaleString()}G · ${P.inv.length}/${INV_MAX}칸 · ${bagWeight(P) > bagCap(P) ? '<b style="color:#d0402a">무게 ' + bagWeight(P) + '/' + bagCap(P) + ' · 무거워서 걸음이 느려요</b>' : '무게 ' + bagWeight(P) + '/' + bagCap(P)}${SHOP ? ' · 상점: 물건을 눌러 팔기' : ''}</small></h3><div class="sk-two"><div><h4>입은 장비</h4><div class="sk-eq">${SLOTS.map(([s, n]) => cell(P.eq[s], 'e' + s, '<b>' + n + '</b>')).join('')}</div><h4>가방</h4><div class="sk-grid">${[...Array(P.inv.length > INV_N ? INV_MAX : INV_N)].map((_, i) => cell(P.inv[i], 'i' + i)).join('')}</div></div><div>`;
    if (SALV) h += salvHtml();
    else if (it) { const cmp = si >= 0 && !it.g ? P.eq[slotFor(P, it)] : null; let acts = '';
      if (si >= 0) { if (it.g === 'pot' || it.g === 'wpot') acts += `<button class="sk-b g" data-a="use">마시기</button>`; if (!it.g) { const why = wearWhy(P, it); acts += `<button class="sk-b p" data-a="eq" ${why ? 'disabled' : ''}>${eqVerb(BASE[it.b].s)}</button>`; acts += runeActs(P, it); if (why) acts += `<p style="color:#c84a3a;font-size:12px;font-weight:700;margin:2px 4px;width:100%">${esc(why)}</p>`; } if (it.g === 'look') acts += '<p class="m" style="font-size:11.5px">감정 안 된 장비를 고른 뒤 「쪽지로 감정」</p>'; if (!it.g && !it.id && count('look')) acts += `<button class="sk-b" data-a="lookit">쪽지로 감정</button>`; if (it.g === 'pure' || !it.g && it.st === -1 && count('pure')) acts += ''; if (it.lk) {} else if (SHOP) acts += `<button class="sk-b" data-a="sell">팔기 ${priceOf(it)}G</button>`; else acts += DSURE === it ? `<button class="sk-b" data-a="drop" style="color:#c84a3a;border-color:#c84a3a">내려놓을까요?${it.n > 1 ? ' (×' + it.n + ' 모두)' : ''} 한 번 더 누르세요</button>` : `<button class="sk-b" data-a="drop" style="margin-left:10px">내려놓기</button>`; if (!it.g) acts += `<button class="sk-b" data-a="lock">${it.lk ? '잠금 풀기' : '잠그기'}</button>`; const sv1 = !it.lk && salvageOf(it); if (sv1) acts += SVSURE === it ? `<button class="sk-b" data-a="bsalv" style="color:#c84a3a;border-color:#c84a3a">${GOODS[sv1[0]].n} ${sv1[1]}개로 분해할까요? 한 번 더 누르세요</button>` : '<button class="sk-b" data-a="bsalv">분해</button>'; if (salvageOf(it)) acts += '<button class="sk-b" data-a="svon">여러 개 분해</button>'; }
      else acts += `<button class="sk-b" data-a="uneq">${eqVerb(ss, 1)}</button>` + (it.st === -1 && count('pure') ? `<button class="sk-b g" data-a="purify">샘물로 정화</button>` : '');
      h += (si >= 0 && !it.g ? gearCmpHtml(P, it, sel) : '') + '<div class="sk-acts">' + acts + '</div>' + (cmp ? `<div class="sk-cmp"><div><div class="m">고른 것</div>${itemCard(it, P)}</div><div><div class="m">지금 낀 것</div>${itemCard(cmp, P)}</div></div>` : itemCard(it, P)); } else h += kitHtml(P) + asellBtn(P) + '<p class="m" style="font-size:12.5px;color:#8a7458">물건을 누르면 자세히 보여요. 같은 부위 장비와 비교해 줘요. 장비를 두 번 누르면 빈 칸에 바로 껴요.</p><p class="m" style="font-size:12px;color:#8a7458;margin:2px 0"><b style="color:#1f9a36">▲</b> 지금 낀 것보다 좋아요 · 흐린 칸은 못 껴요 · <b style="color:#ff5a4a">●</b> 새로 주운 것</p><div class="sk-acts"><button class="sk-b" data-a="bsort">정리</button><button class="sk-b" data-a="svon">여러 개 분해</button></div>';
    if (SHOP) h += shopHtml(); h += '</div></div>' + TOAST + '</div>';
  } else if (k === 'char') {
    const ss = SEL && SEL[0] === 'e' ? SEL.slice(1) : null, it = ss ? P.eq[ss] : null, sl = q => cell(P.eq[q], 'e' + q, '<b>' + SLOTN[q] + '</b>');
    h = `<div class="sk-bx sk-fit" style="max-width:820px">${X}<h3>캐릭터 <small style="font-size:12px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 방어력 ${P.ac} · 생명력 ${P.mhp}</small></h3><div class="sk-two"><div>
      <div class="sk-doll"><div class="cl">${['helm', 'ear', 'amulet', 'armor', 'inner', 'gloves'].map(sl).join('')}</div><div class="bd"><span data-po="${P.cls}"></span><b>${CLASSES[P.cls].name}</b><small style="color:#8a7458;font-size:11px">이음꾼 · ${P.lv}레벨</small></div><div class="cl">${['cloak', 'belt', 'legs', 'boots', 'ring1', 'ring2'].map(sl).join('')}</div><div class="bt">${['weapon', 'off', 'sail'].map(sl).join('')}</div></div>
      <p class="m sk-hd" style="font-size:11.5px;color:#8a7458;margin:6px 2px">칸을 누르면 가방에서 그 부위에 낄 것과 바꿨을 때 능력 변화가 보여요.</p></div><div>`;
    if (it) h += itemCard(it, P) + `<button class="sk-b" data-a="uneq">${eqVerb(ss, 1)}</button>` + (it.st === -1 && count('pure') ? `<button class="sk-b g" data-a="purify">샘물로 정화</button>` : '') + `<button class="sk-b" data-a="nosel">능력 보기</button>`;
    else { h += `<h4 style="margin-top:0">능력 <small style="color:#8a7458">남은 점수 ${P.pts}</small></h4>`;
      h += '<div class="sk-stg">'; for (const [s2, n, d] of STATS) h += `<div class="sk-row"><div class="f"><b>${n}</b> ${P.st[s2]} <small class="sk-hd">(${CLASSES[P.cls].stat[s2]} + 올림 ${P.sp[s2] || 0})</small><br class="sk-hd"><small class="sk-hd">${d}</small></div><button class="sk-b" data-a="st" data-s="${s2}" ${P.pts ? '' : 'disabled'}>+1</button></div>`;
      const big = P.dmg; h += `</div><h4>지금 수치</h4><div class="sk-card">생명력 ${P.mhp} · 바람 ${P.mwind} (초당 +${P.wreg.toFixed(1)})<br>피해: 작은 적 ${big[0]}~${big[1]} / 큰 적 ${big[2]}~${big[3]} · 피해 증가 +${Math.round(P.dmgp)}%<br>방어력 ${P.ac} (맞을 확률 ${Math.round(clamp(.92 - P.ac * .008, .55, .95) * 100)}%)${P.blk ? ' · 막기 ' + Math.round(P.blk) + '%' : ''}<br>공격 속도 초당 ${P.aspd.toFixed(2)}번 · 치명타 ${P.crit.toFixed(1)}% · 이동 ${P.move.toFixed(1)}<br>돛: 활공 ${P.sail[0]}칸 / ${P.sail[1]}초${P.find ? ' · 좋은 물건 +' + P.find + '%' : ''}${luckLine(P)}${P.xpm > 1 ? ' · 경험치 보너스 +' + Math.round((P.xpm - 1) * 100) + '%' : ''}<br>쓰러뜨린 밑것들 ${P.kills}마리 · 경험 ${P.xp}/${xpNeed(P.lv)}</div>${respecBtn('rs')}`; }
    if (!it) h += wingHtml(P);
    h += '</div></div>' + TOAST + '</div>';
  } else if (k === 'dg') { h = dgHtml();
  } else if (k === 'dgw') { h = wkHtml(X);
  } else if (k === 'map') {
    h = `<div class="sk-bx sk-map" style="max-width:900px">${X}<h3>지도 <small style="font-size:12px;color:#8a7458">${CHAPS[G.Wd.ch][0].replace(' · ', ' ')}</small></h3><canvas data-map></canvas><div class="sk-lg"><span><i style="background:#fff;border:2px solid #3a5a7a"></i>나</span><span><i style="background:#ffd166"></i>마을 사람</span><span><i style="background:#9fe4ff"></i>바람개비 표지</span><span><i style="background:#ff6a4a"></i>할 일 목표</span><span><i style="background:#c8a070"></i>다리</span><span><i style="background:#e8604a"></i>적 무리</span><span><i style="background:#5a2a8a"></i>어둠 굴</span><span><i style="background:#e0a010"></i>놀이판 ★</span><span><i style="background:#7fd1ff"></i>바람 사당</span><span style="color:#8a7458">M · TAB으로 열고 닫아요</span></div></div>`;
  } else if (k === 'skill') {
    const sel = SEL; h = `<div class="sk-bx sk-fit">${X}<h3>기술 <small style="font-size:12px;color:#8a7458">남은 점수 <b style="color:#3a7fa8">${P.skp}</b> · 같은 갈래끼리 점수당 피해 +3.5%</small></h3><div class="sk-two sk-skw"><div><div style="margin:-2px -3px 4px"><button class="sk-b p" data-a="board" ${P.lv >= BOARD_LV ? '' : 'disabled'}>◆ 나침반판 (B)${P.lv >= BOARD_LV ? '' : ' · ' + lvT(BOARD_LV)}</button>${respecBtn('rk')}${P.lv >= DUAL_LV ? `<button class="sk-b${P.dual ? '' : ' p'}" data-sk="DUAL">★ 두 번째 갈래</button>` : ''}</div><div class="sk-sk">`;
    BRANCH[P.cls].forEach((bn, bi) => { h += `<div class="sk-br"><h4>${bn}</h4>`; let sj = 0; for (const s of SKILLS[P.cls].filter(q => q.br === bi)) { const lv = P.sk[s.id] || 0, lk = P.lv < s.req; h += `<div class="sk-s${sel === s.id ? ' on' : ''}" data-sk="${s.id}"><span data-si="${s.id}"></span><div class="f ${lk ? 'lk' : ''}"><b>${s.name}</b><br>${lv}/${SK_MAX}${P.skb[bi] && lv ? ' (+' + P.skb[bi] + ')' : ''}${lk ? ' · ' + lvT(s.req) : ''}${P.slots.includes(s.id) ? ` · <b style="color:#3a7fa8">${P.slots.indexOf(s.id) + 1}번</b>` : ''}</div></div>`; if (sj < 2) h += '<div class="sk-tr">' + tChip(P, 'b' + bi + 'n' + sj * 2, sel) + tChip(P, 'b' + bi + 'n' + (sj * 2 + 1), sel) + '</div>'; sj++; } h += tCapChip(P, bi, sel) + '</div>'; });
    h += '</div>'; { const U = ULT[P.cls], on = P.lv >= U.req; h += `<div class="sk-ult"><b style="color:#b0702a">궁극 · ${U.name}</b> ${on ? '<small style="color:#3a7fa8">익힘 · 4번 칸</small>' : '<small style="color:#a88a5a">' + lvT(U.req) + '에 저절로</small>'} <small>· ${U.cd}초</small><span class="sk-hd"><br>${esc(U.desc)}</span></div>`; }
    h += dualRow(P, sel);
    h += '</div><div class="sk-skd">';
    const s = sel && sel !== 'DUAL' && skFind(P, sel);
    if (sel === 'DUAL') h += dualCard(P);
    else if (sel && sel[0] === 'T') h += tCard(P, sel.slice(1));
    else if (s) { const lv = P.sk[s.id] || 0; h += `<div class="sk-card"><b style="font-size:14px">${s.name}</b> ${lv}/${SK_MAX}${P.lv < s.req ? ' · ' + lvT(s.req) + '부터' : ''}<br>${esc(s.desc)}<br>속성 ${elTag(P, s)}${WVT[s.id] ? ' · 바람 성질 <b style="color:#3a7fa8">' + WVN[WVT[s.id]] + '</b>' : ''}<br><small style="color:#8a7458">바람 ${s.cost} · 다시 쓰기 ${s.cd}초</small>${synText(P, s)}${dualSynText(P, s)}</div><div style="margin:4px -3px 0">`;
      h += `<button class="sk-b g" data-a="learn" ${P.skp && lv < SK_MAX && P.lv >= s.req ? '' : 'disabled'}>배우기 +1</button> `; if (lv) h += [0, 1, 2, 3].filter(i => P.slots[i] !== 'ult').map(i => `<button class="sk-b${P.slots[i] === s.id ? ' p' : ''}" data-a="slot" data-i="${i}">${i + 1}번 칸</button>`).join('');
      h += `</div><h4>갈래 고르기 (기술 5레벨)</h4>` + s.fork.map((f, i) => `<button class="sk-b fk${P.fork[s.id] === i ? ' p' : ''}" data-a="fork" data-i="${i}" ${lv >= 5 && P.fork[s.id] == null ? '' : 'disabled'}><b>${f[0]}</b>: ${esc(f[1])}</button>`).join('') + (P.fork[s.id] != null ? '<p class="m" style="font-size:11px">갈래는 다시 나누기로만 바꿀 수 있어요.</p>' : '');
      { const F = fork2Of(s), SH = s.m ? FORK2S : FORK2BS, b2 = (f, i, inner) => `<button class="sk-b fk${P.fork2[s.id] === i ? ' p' : ''}" data-a="fork2" data-i="${i}" title="${esc(f[1])}" ${lv >= 10 && P.fork2[s.id] == null ? '' : 'disabled'}>${inner}</button>`; /* 12/7 r16: 바람 셋은 한 줄에 짧게, 넷째(기술마다 하나뿐)는 넓게 → 휴대폰에서 예전보다 낮음 */
        h += `<h4>두 번째 갈래 (기술 10레벨)</h4><div class="sk-f2">` + F.slice(0, 3).map((f, i) => b2(f, i, `<b>${f[0]}</b><br>${SH[i]}`)).join('') + '</div>' + (F[3] ? b2(F[3], 3, `<b style="color:#b0702a">★ ${F[3][0]}</b> <small>이 기술만</small>: ${esc(F[3][1])}`) : ''); } }
    else if (P.lv < 8) h += '<p style="font-size:12.5px;color:#8a7458;margin:4px 0">왼쪽 기술을 누르면 설명·배우기·칸 놓기·갈래 고르기가 여기 나와요.</p><p style="font-size:12px;color:#8a7458;margin:4px 0">기술 사이의 작은 칸은 기술트리예요. 같은 기술 점수로 찍고, 다 찍을 수는 없어요. ★ 끝판 칸은 세 갈래 중 하나만 고를 수 있어요.</p>';
    if (!s || sel === 'DUAL') h += wvHtml(P) + spHtml(P);
    h += '</div></div>' + TOAST + '</div>';
  } else if (k === 'board') h = boardHtml();
  else if (k === 'codex') h = codexHtml(X);
  else if (k === 'jr') h = jrHtml(X);
  else if (k === 'demo') h = demoHtml(X);
  else if (k === 'stuck') h = stuckHtml(X);
  else if (k === 'run') h = runHtml(X); /* r23 판 끝 요약(4zv-run.js) */
  else if (k === 'daily') h = dailyHtml(X);
  else if (k === 'stash') h = stashHtml(X);
  else if (k === 'talk') h = talkHtml(arg);
  else if (k === 'smith') h = smithHtml();
  else if (k === 'travel') { h = `<div class="sk-bx" style="max-width:420px">${X}<h3>바람개비 표지</h3>${G.Wd.wps.map((w, i) => `<div class="sk-row"><div class="f"><b>${w.n}</b></div><button class="sk-b p" data-a="go" data-i="${i}" ${w.on ? '' : 'disabled'}>${w.on ? '날아가기' : '아직 잠김'}</button></div>`).join('')}${chapHtml()}${roamHtml()}${wkRow()}</div>`; }
  else if (k === 'quest') { h = `<div class="sk-bx" style="max-width:560px">${X}<h3>할 일</h3>`; const nx = Object.keys(QUESTS).find(id => !P.q[id] && qCh(id) === G.Wd.ch && qAvail(id)); if (nx && !Object.keys(QUESTS).some(id => P.q[id] && P.q[id].s < 3)) h += `<p class="m" style="font-size:13px;line-height:1.6;padding:8px 10px;background:#fff6dc;border-radius:8px">지금 받은 일이 없어요. 마을의 <b>${NPCDEF[QUESTS[nx].from].n}</b>에게 가까이 가서 말을 걸어 보세요 (머리 위 <b>!</b> 표시).</p>${G.Wd.npcAt[QUESTS[nx].from] ? `<button class="sk-b p" data-a="gonpc" data-id="${QUESTS[nx].from}">${NPCDEF[QUESTS[nx].from].n}에게 데려다 주기</button>` : ''}`; for (const id in QUESTS) { const q = P.q[id], Q = QUESTS[id]; if (!q) continue; h += `<div class="sk-row"><div class="f"><b>${Q.n}</b> ${q.s === 3 ? '✔' : q.s === 2 ? '(보고하기)' : ''}<br><small>${esc(Q.goal)} · ${NPCDEF[Q.from].n}</small></div></div>`; } h += '</div>'; }
  else if (k === 'menu') { h = `<div class="sk-bx" style="max-width:420px;text-align:center">${X}<h3>잠깐 쉬기</h3><button class="sk-b p" data-a="x" style="width:100%">계속하기</button><div class="sk-mg"><button class="sk-b" data-a="jr">여정</button><button class="sk-b" data-a="quest">할 일 보기</button><button class="sk-b" data-a="rank">순위</button><button class="sk-b" data-a="codex">하늘 도감</button><button class="sk-b" data-a="opt">설정</button><button class="sk-b" data-a="lang">${LANG === 'en' ? '한국어' : 'English'}</button><button class="sk-b" data-a="fb" data-w="menu">의견 보내기</button><button class="sk-b" data-a="help">조작법</button><button class="sk-b" data-a="title">저장하고 처음 화면으로</button><button class="sk-b" data-a="quit">저장하고 나가기</button></div><p class="m" style="font-size:11.5px;color:#8a7458;margin-top:8px">기록은 10초마다, 그리고 창을 닫을 때 이 기기에 저장돼요.</p></div>`; }
  else if (k === 'opt') h = optHtml(X);
  else if (k === 'help') { h = `<div class="sk-bx" style="max-width:600px">${X}<h3>조작법</h3><div class="sk-card"><b>PC</b><br>마우스 왼쪽: 이동 (누르고 있으면 따라가요 · 사람·표지·다리를 누르면 가서 말 걸기)<br>마우스 오른쪽: 공격 (누르고 있으면 계속 · 적을 누르면 다가가서 공격)<br>1~4: 기술 (마우스 쪽으로 · 4번은 궁극 기술) · Q 민들레 차 · R 바람 사탕 · 스페이스 돛 활공(피하기)<br>I 가방 · C 캐릭터 · S 기술 · M 지도 · B 나침반판 · J 할 일 · K 도감 · F 말 걸기 · Esc 쉬기<br><br><b>휴대폰</b> (가로 화면)<br>왼쪽 아무 곳이나 끌어서 이동 · 오른쪽 큰 버튼 공격(누르고 있으면 계속, 가까운 적을 알아서 노려요) · 둘레 버튼 기술 4개(금색 테두리가 궁극 기술) · 돛·차·사탕 버튼 · 사람이나 물건을 톡 누르면 그쪽으로 가요.<br><br><b>요령</b>: 방패지기는 적을 섬 끝으로 밀어 떨어뜨릴 수 있어요(보상은 조금 줄어요). 쉬고 돌아오면 순풍(경험치 2배)이 쌓여 있어요.</div></div>`; }
  else if (k === 'end') h = endHtml().replace('<button class="sk-b p" data-a="x">', '<button class="sk-b g" data-a="fb" data-w="end">이 장 어땠어요?</button> <button class="sk-b p" data-a="x">');
  else if (k === 'fb') h = fbHtml(X);
  else if (k === 'rank') h = rankHtml(X);
  panel.innerHTML = k === 'help' || k === 'opt' ? enFix(h) : uiFix(h); /* r23a: PC는 '누르면/Tap' → '클릭하면/Click', 영어 '1 postcards' → '1 postcard'(4zv-pc.js) */ bindPanel(arg);
  if (k === 'inv') fillIcons(c => c[0] === 'e' ? P.eq[c.slice(1)] : c[0] === 'i' ? P.inv[+c.slice(1)] : c[0] === 'b' ? SHOP[+c.slice(1)] : null);
  if (k === 'stash') fillIcons(c => c[0] === 'i' ? P.inv[+c.slice(1)] : c[0] === 's' ? (P.stash || [])[+c.slice(1)] : c[0] === 'l' ? (P.lost || [])[+c.slice(1)] : null);
  if (k === 'char') { fillIcons(c => c[0] === 'e' ? P.eq[c.slice(1)] : null); panel.querySelectorAll('[data-po]').forEach(el => el.replaceWith(portrait(el.dataset.po, 150))); }
  if (k === 'map') drawMap(panel.querySelector('[data-map]'));
  if (k === 'board') CONF = null;
  if (k === 'smith') fillIcons(c => c[0] === 'e' ? P.eq[c.slice(1)] : P.inv[+c.slice(1)]);
  if (k === 'skill') panel.querySelectorAll('[data-si]').forEach(el => { const s = skFind(P, el.dataset.si), c = document.createElement('canvas'), d = 2; c.width = c.height = 42 * d; const g = c.getContext('2d'); g.scale(d, d); drawSkillIcon(g, s, 0, 0, 42, P.cls); el.replaceWith(c); });
}
let CONF = null; // 한 번 더 눌러 확인
const respecCost = P => 30 * P.lv;
function respecBtn(kind) { const P = G.P, free = !P.flags[kind], cost = respecCost(P), what = kind === 'rs' ? '능력 점수' : '기술 점수';
  return `<button class="sk-b${CONF === kind ? ' p' : ''}" data-a="respec" data-k="${kind}" ${free || P.gold >= cost ? '' : 'disabled'}>${CONF === kind ? '정말 다시 나눌까요? 한 번 더 누르세요' : (kind === 'rs' ? `<span class="sk-hd">능력 점수 </span>다시 나누기 (${free ? '무료 1번' : cost + 'G'})` : `<span class="sk-hd">기술 점수 </span>다시 나누기 (${free ? '무료 1번' : cost + 'G'})`) /* r23a: 한 덩어리로 번역('Reset skill points') */}</button>`; }
function doRespec(kind) { const P = G.P, free = !P.flags[kind], cost = respecCost(P); if (!free && P.gold < cost) { toast('골드가 모자라요'); return; } if (free) P.flags[kind] = 1; else P.gold -= cost;
  if (kind === 'rs') { let n = 0; for (const k in P.sp) n += P.sp[k]; P.sp = {}; P.pts += n; toast('능력 점수 ' + n + '점을 돌려받았어요'); }
  else { const st = CLS_START[P.cls][2]; let n = treeSpent(P); P.tree = {}; for (const k in P.sk) n += P.sk[k]; n -= 1; P.sk = { [st]: 1 }; P.dual = null; P.fork = {}; P.fork2 = {}; if (P.flags.spr) P.flags.spr.br = ""; P.cdx = {}; P.skp += Math.max(0, n); P.slots = P.slots.map(x2 => x2 === 'ult' ? 'ult' : null); autoSlots(P); toast('기술 점수 ' + Math.max(0, n) + '점을 돌려받았어요. 갈래도 다시 고를 수 있어요'); }
  calc(P); sfx('ench'); }
function boardHtml() {
  const P = G.P, B = P.board, I = boardInfo(P), sum = boardSum(P), sel = SEL, w = 62, hh = 54;
  const gem = (sh, sz) => `<div class="sk-gem" style="--g:${SHARD[sh.c].c};background:${SHARD[sh.c].c};width:${sz}px;height:${sz}px${sh.q === 3 ? ';outline:2px solid #fff6c0' : ''}"><i>${'◆'.repeat(sh.q)}</i></div>`;
  let cells = ''; HEX.forEach(([q, r], i) => { const x2 = 150 - w / 2 + q * w * .75, y2 = 150 - hh / 2 + (r + q / 2) * hh, sh = B[i], lk = sh && HEXN[i].some(n => B[n] && B[n].c === sh.c);
    cells += `<div class="sk-hx${i === HEXC ? ' ctr' : ''}${sel === 'b' + i ? ' on' : ''}${lk ? ' lk' : ''}" data-a="hx" data-i="${i}" style="left:${x2}px;top:${y2}px">${sh ? gem(sh, 26) : i === HEXC ? '<small style="position:relative;font-size:10px;color:#a8803a;font-weight:800">바람눈</small>' : ''}</div>`; });
  const fxs = Object.entries(sum).filter(([, v]) => v).map(([k, v]) => afxText(k, Math.round(v * 10) / 10, P.cls)).join(' · ') || '아직 없어요';
  const sets = Object.keys(SHARD).map(c => `<div class="${I.sets[c] ? 'a' : 'm'}"><b style="color:${SHARD[c].c}">${SHARD[c].n} 3개 잇기</b>: ${SHARD[c].set.map(([k, v]) => afxText(k, v, P.cls)).join(', ')}${I.sets[c] ? ' ✓' : ''}</div>`).join('') + `<div class="${I.trio ? 'a' : 'm'}"><b>세 바람</b>(세 색 모두 잇기): ${TRIO.map(([k, v]) => afxText(k, v, P.cls)).join(', ')}${I.trio ? ' ✓' : ''}</div>`;
  // 합치기: 같은 색·품질 3개 → 한 단계 위
  const groups = {}; P.shd.forEach(sh => { if (sh.q < 3) { const k = sh.c + sh.q; groups[k] = (groups[k] || 0) + 1; } });
  const merges = Object.entries(groups).filter(([, n]) => n >= 3).map(([k]) => `<button class="sk-b" data-a="merge" data-k="${k}">${SHARD[k.slice(0, -1)].n} ${SHQ[+k.slice(-1)]} 3개 → ${SHQ[+k.slice(-1) + 1]}</button>`).join('');
  const ts = sel && sel[0] === 't' ? P.shd[+sel.slice(1)] : sel && sel[0] === 'b' ? B[+sel.slice(1)] : null;
  return `<div class="sk-bx" style="max-width:820px"><button class="sk-x" data-a="x">✕</button><h3>나침반판 <small style="font-size:12px;color:#8a7458">바람 조각을 끼워 힘을 얻어요 · 둥지지기·우두머리가 조각을 줘요</small></h3><div class="sk-two"><div><div class="sk-hexw"><div class="sk-hex">${cells}</div></div>
    <h4>조각 주머니 <small style="color:#8a7458">${P.shd.length}/${SHD_MAX} · 누르고 판의 칸을 누르면 끼워요</small></h4><div class="sk-tray">${P.shd.map((sh, i) => `<div class="sk-tr${sel === 't' + i ? ' on' : ''}" data-a="tr" data-i="${i}">${gem(sh, 24)}</div>`).join('') || '<small style="color:#8a7458;padding:8px">비어 있어요</small>'}</div>${merges ? '<h4>합치기</h4>' + merges : ''}</div><div>
    ${ts ? `<div class="sk-card"><div class="n" style="color:${shade(SHARD[ts.c].c)}">${shardName(ts)}</div><div class="m">${SHARD[ts.c].d}</div>${SHARD[ts.c].fx.map(([k, v]) => '<div class="a">' + afxText(k, v * ts.q, P.cls) + ' (기본)</div>').join('')}<div class="m" style="font-size:11px">둘레에 같은 색이 있으면 1개마다 +25%, 가운데 바람눈은 1.5배</div>${sel[0] === 'b' ? '<button class="sk-b" data-a="unhx">주머니로 빼기</button>' : ''}</div>` : '<p class="m" style="font-size:12.5px;color:#8a7458">같은 색 조각을 붙여 놓을수록 세져요. 같은 색 3개를 이으면 보너스, 세 색을 다 이으면 「세 바람」이 켜져요. 언제든 무료로 바꿔 끼울 수 있어요.</p>'}
    <h4>지금 얻는 힘</h4><div class="sk-card">${fxs}</div><h4>잇기 보너스</h4><div class="sk-card">${sets}</div>
    <button class="sk-b" data-a="skillp">← 기술로</button></div></div>${TOAST}</div>`;
}
function shopHtml() { const td = SHOP.filter(it => it.today), jk = G.P.inv.filter(it => !it.g && it.r === 0 && !it.lk), jg = jk.reduce((a, it) => a + priceOf(it) * (it.n || 1), 0); return `<h4>얼레의 물건 <small style="color:#8a7458">(누르면 사기 · 자정에 물건이 바뀌어요)</small></h4>${td.length ? '<p class="m" style="font-size:11.5px;color:#b0702a">오늘만: ' + td.map(it => it.g ? GOODS[it.g].n : itemName(it)).join(', ') + '</p>' : ''}<div class="sk-grid">${SHOP.map((it, i) => cell(it, 'b' + i)).join('')}</div>` + (SEL && SEL[0] === 'b' ? itemCard(SHOP[+SEL.slice(1)], G.P, null) + `<button class="sk-b g" data-a="buy">사기 ${buyPrice(SHOP[+SEL.slice(1)])}G</button>` : '') + (jk.length ? `<h4>한꺼번에 팔기</h4><button class="sk-b" data-a="selljunk">보통 장비 ${jk.length}개 팔기 (+${jg}G)</button>` : '') + coinHtml(); }
function coinHtml() { const B = opts.bonus; if (!B) return ''; const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), used = G.P.flags.coinDay === day ? G.P.flags.coinN || 0 : 0; return `<h4>5락실 코인 바꾸기</h4><p class="m" style="font-size:11.5px;color:#8a7458">코인 1개 = 200G, 하루 5개까지 (보유 ${B.coins()}개, 오늘 ${used}/5)</p><button class="sk-b" data-a="coin" ${B.coins() > 0 && used < 5 ? '' : 'disabled'}>1개 → 200G</button>`; }
const buyPrice = it => it.pr ? it.pr : it.g ? GOODS[it.g].price : priceOf(it) * 4;
function talkHtml(id) {
  const P = G.P, N = NPCDEF[id]; let lines = [], btns = [];
  const q = qid => P.q[qid];
  let goalT = ''; const offer = qid => { const Q = QUESTS[qid]; lines = Q.talk; goalT = Q.goal || ''; btns.push(`<button class="sk-b p" data-a="accept" data-q="${qid}">맡을게요</button>`); };
  const finish = qid => { lines = QUESTS[qid].done; btns.push(`<button class="sk-b g" data-a="finish" data-q="${qid}">보상 받기</button>`); };
  if (G.Wd.ch >= 2) { const r = (G.Wd.ch >= 4 ? talkX : G.Wd.ch === 3 ? talk3 : talk2)(id, offer, finish); if (r.lines) lines = r.lines; btns.push(...r.btns); }
  else {
  if (id === 'chief') { if (!q('q1')) offer('q1'); else if (q('q1').s === 2) finish('q1'); else if (q('q1').s === 3 && !q('q3')) offer('q3'); else if (q('q3') && q('q3').s === 2 && P.flags[wpk('바람개비 언덕')]) finish('q3'); else if (q('q3') && q('q3').s === 2) lines = ['우두머리를 쓰러뜨렸다고? 언덕의 바람개비 표지에 손을 얹어 주게. 그래야 바람이 섬에 돌아오네.']; else if (q('q3') && q('q3').s === 3 && !q('q5')) offer('q5'); else if (q('q5') && q('q5').s === 2) finish('q5'); else if (q('q5') && q('q5').s === 1) lines = ['둥지 껍질은 들판과 늪의 둥지지기가 떨군다네. 세 개 모아 바람개비 언덕 동쪽 끊긴 다리로 가게.']; else if (q('q5') && q('q5').s === 3 && !q('q7')) offer('q7'); else if (q('q7') && q('q7').s === 2 && P.flags[wpk('둥지섬')]) finish('q7'); else if (q('q7') && q('q7').s === 2) lines = ['큰 왜가리를 쓰러뜨렸다고?! 둥지섬 바람개비 표지에 손을 얹어 주게. 바람이 돌아오게.']; else if (q('q7') && q('q7').s === 1) lines = ['둥지섬은 갈대 늪 맨 끝일세. 녀석이 성나면 하늘에서 깃털이 쏟아진다니 붉은 자리를 피하게.']; else if (q('q7') && q('q7').s === 3) lines = ['민들레 섬이 더는 가라앉지 않네. 이음꾼, 정말 고맙네.', '바람개비 표지에 녹슨 풍차 군도로 가는 바람길이 열렸네. 준비되면 건너가 보게.']; else lines = ['널빤지는 들판 밑것들이 물고 다닌다네. 다리는 마을 동쪽 들판 너머, 맨 위쪽 섬 끝에 있지.']; }
  if (id === 'sage') { if (!q('q2')) offer('q2'); else if (q('q2').s === 2) finish('q2'); else if (P.flags.bridge2 && q('q2').s === 3 && !q('q6')) offer('q6'); else if (q('q6') && q('q6').s === 2) finish('q6'); else lines = ['큰바람은 원래 세상을 한 바퀴 돌면서 섬마다 숨을 불어넣었대. 그게 멎었으니 뜸돌도 잠들어 가는 거야.', '감정 안 된 물건이 있으면 보여 줘. 하나에 15G면 봐 줄게.'];
    const n = P.inv.filter(it => !it.g && !it.id).length; btns.push(`<button class="sk-b" data-a="ident" ${n && P.gold >= 15 ? '' : 'disabled'}>감정하기 (${n}개 · 개당 15G)</button>`); }
  if (id === 'smith') { if (!q('q4')) offer('q4'); else if (q('q4').s === 1 && count('hone') >= 3) { lines = ['오, 숫돌 세 개 가져왔구나!']; btns.push(`<button class="sk-b g" data-a="finish" data-q="q4">숫돌 건네기</button>`); } else lines = ['강화든 옵션 다시 굴리기든 맡겨. 무기는 +6, 방어구는 +4까지 안전해.']; btns.push(`<button class="sk-b p" data-a="smith">대장간 열기</button>`); }
  if (id === 'merchant') { lines = ['어서 와. 다리가 끊겨서 나도 이 섬에 발이 묶였지 뭐야. 필요한 거 있어?']; btns.push(`<button class="sk-b p" data-a="shop">사고팔기</button>`); }
  }
  return `<div class="sk-bx sk-talk"><button class="sk-x" data-a="x">✕</button>${npcFace(id)}<div class="who">${N.n}</div>${talkBody(lines, goalT)}<div>${btns.join('')}<button class="sk-b" data-a="x">닫기</button></div>${TOAST}</div>`;
}
function smithHtml() {
  const P = G.P, sel = SEL, it = sel ? (sel[0] === 'e' ? P.eq[sel.slice(1)] : P.inv[+sel.slice(1)]) : null;
  let h = `<div class="sk-bx"><button class="sk-x" data-a="x">✕</button><h3>${NPCDEF.smith.n.replace('대장장이 ', '')}의 대장간 <small style="font-size:12px;color:#8a7458">숫돌 ${count('hone')} · 아교 ${count('glue')} · 축복 숫돌 ${count('bhone')} · 축복 아교 ${count('bglue')} · ${P.gold}G</small></h3><div class="sk-two"><div><h4>입은 장비</h4><div class="sk-eq">${SLOTS.map(([s, n]) => cell(P.eq[s], 'e' + s, '<b>' + n + '</b>')).join('')}</div><h4>가방</h4><div class="sk-grid">${P.inv.map((x2, i) => x2.g ? '' : cell(x2, 'i' + i)).join('')}</div></div><div>`;
  if (it && !it.g) { const kind = encKind(BASE[it.b]); h += itemCard(it, P);
    if (kind) { const next = it.en + 1, safe = next <= SAFE[kind], rate = safe ? 1 : (ENCH_RATE[kind][next] || 0); const mat = kind === 'weapon' ? ['hone', 'bhone'] : ['glue', 'bglue'];
      h += `<h4>강화 (+${it.en} → +${next}) · 성공 ${Math.round(rate * 100)}%${safe ? ' · 안전' : ' · 실패하면 한 단계 내려감'}</h4><button class="sk-b p" data-a="ench" data-m="${mat[0]}" ${count(mat[0]) && it.en < MAXENCH ? '' : 'disabled'}>${GOODS[mat[0]].n}로 강화</button><button class="sk-b g" data-a="ench" data-m="${mat[1]}" ${count(mat[1]) && it.en < MAXENCH ? '' : 'disabled'}>${GOODS[mat[1]].n}로 강화</button>`; }
    else h += '<p class="m" style="font-size:12px">장신구는 강화할 수 없어요.</p>';
    { const sv = sel[0] === 'i' && salvageOf(it); if (sv && it.lk) h += '<h4>분해하기</h4><p class="m" style="font-size:11.5px">잠근 장비예요. 가방에서 잠금을 풀면 분해할 수 있어요.</p>'; else if (sv) h += `<h4>분해하기</h4><p class="m" style="font-size:11.5px">이 장비를 부숴서 ${GOODS[sv[0]].n} ${sv[1]}개로 바꿔요. 되돌릴 수 없어요.</p><button class="sk-b" data-a="salv">분해하기</button><button class="sk-b" data-a="svon">여러 개 분해</button>`; }
    if ((it.r === 1 || it.r === 2) && it.id) { const cost = rerollCost(it), mat = kind === 'weapon' ? 'hone' : 'glue'; h += `<h4>옵션 다시 굴리기</h4><p class="m" style="font-size:11.5px">무작위 옵션 하나를 새로 굴려요. ${cost}G${kind ? ' + ' + GOODS[mat].n + ' 1' : ''}</p>${afkHtml(it)}<button class="sk-b" data-a="reroll" ${P.gold >= cost && (!kind || count(mat)) ? '' : 'disabled'}>다시 굴리기</button>`; }
  } else h += '<p style="font-size:12.5px;color:#8a7458">강화하거나 옵션을 다시 굴릴 장비를 고르세요.<br>무기 +6 · 방어구 +4까지는 100% 성공, 그 위는 실패하면 한 단계 내려가요. 축복 받은 장비는 실패를 한 번 막아 줘요.</p><button class="sk-b" data-a="svon">여러 개 분해</button>';
  return h + '</div></div>' + TOAST + '</div>';
}
function endHtml() { const P = G.P; if (G.Wd.ch >= 4) return endHtmlX(); if (G.Wd.ch === 3) return endHtml3(); if (G.Wd.ch === 2) return endHtml2(); if (P.q.q7 && P.q.q7.s === 3) return `<div class="sk-bx sk-talk" style="text-align:center"><h3>1장 「민들레 섬」 끝</h3><p>큰 왜가리의 날개 밑에 갇혀 있던 바람이 풀려나 섬 밑으로 스며들었다.</p><p>민들레 섬은 더는 가라앉지 않는다. 하지만 큰바람이 멎은 까닭은 아직 저 너머, 녹슨 풍차 군도에 있다.</p><p style="font-size:13px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 쓰러뜨린 밑것들 ${P.kills}마리 · 플레이 ${Math.round(P.play / 60)}분<br>바람개비 표지(이동)의 「바람길」에서 2장 녹슨 풍차 군도로 건너갈 수 있어요.</p><button class="sk-b p" data-a="x">계속 둘러보기</button></div>`;
  return `<div class="sk-bx sk-talk" style="text-align:center"><h3>1장 「민들레 섬」 앞부분 끝</h3><p>바람개비가 다시 돌기 시작했다. 아주 약하지만, 분명히 바람이다.</p><p>그런데 저 멀리 둥지섬 쪽 하늘에서 커다란 날개 그림자가 구름을 가르고 지나갔다…</p><p style="font-size:13px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 쓰러뜨린 밑것들 ${P.kills}마리 · 플레이 ${Math.round(P.play / 60)}분<br>촌장 들메에게 다시 말을 걸면 1장 뒷부분(갈대 늪·둥지섬)이 이어져요.</p><button class="sk-b p" data-a="x">계속 둘러보기</button></div>`; }
function bindPanel(arg) {
  // 창이 화면보다 길면 아래에 '더 있어요' 표시(끝까지 내리면 사라짐) (2026-12-05)
  // 12/7 r5 '기술 창이 844에서 잘림': 한 화면 창 안에서 따로 굴러가는 칸도 아래가 남으면 '▼ 아래에 더 있어요'를 띄움
  panel.querySelectorAll('.sk-fit>.sk-two>div').forEach(c => { c.dataset.more = '▼ 아래에 더 있어요'; const f = () => c.classList.toggle('sk-cm', c.scrollHeight - c.scrollTop - c.clientHeight > 8); requestAnimationFrame(f); c.addEventListener('scroll', f, { passive: true }); });
  { const bx = panel.querySelector('.sk-bx'); if (bx && !bx.classList.contains('sk-fit')) { bx.dataset.more = '▼ 아래에 더 있어요'; const f = () => bx.classList.toggle('sk-more', bx.scrollHeight - bx.scrollTop - bx.clientHeight > 8); requestAnimationFrame(f); bx.addEventListener('scroll', f, { passive: true }); } }
  panel.onclick = e => {
    const t = e.target.closest('[data-a],[data-c],[data-sk],[data-tn]'); if (!t) { if (e.target === panel && PANEL !== 'title') closePanel(); return; }
    const P = G && G.P, a = t.dataset.a;
    if (a && a.startsWith('fb') && fbAct(a, t)) return;
    if (a && a.startsWith('rk') && rkAct(a, t)) return;
    if (a === 'rank') { openPanel('rank'); return; }
    if (t.dataset.c && PANEL === 'stash') { stashMove(t.dataset.c); render(arg); return; }
    if (a && a.startsWith('sv') && salvAct(a, t)) return;
    if (t.dataset.c && PANEL === 'inv' && SALV) { if (t.dataset.c[0] === 'i') salvToggle(+t.dataset.c.slice(1)); else if (t.dataset.c[0] === 'e') { toast('입은 장비는 분해할 수 없어요 · 먼저 벗어 주세요'); return; } render(arg); return; }
    if (t.dataset.c && PANEL === 'inv' && t.dataset.c[0] === 'i') { const now = performance.now(), k = t.dataset.c, d = DBL.k === k && now - DBL.t < 400; DBL = { k: d ? null : k, t: now }; const m = d ? dblEquip(k) : null; if (m != null) { if (m) SEL = k; render(arg); if (m) toast(m); return; } }
    if (t.dataset.c) { SEL = t.dataset.c; if (SEL[0] === 'i' && PANEL === 'inv' && P.inv[+SEL.slice(1)]) delete P.inv[+SEL.slice(1)].nw; render(arg); return; }
    if (t.dataset.sk) { SEL = t.dataset.sk; render(); return; }
    if (t.dataset.tn) { SEL = 'T' + t.dataset.tn; render(); return; }
    // 내려놓기는 한 번 더 눌러야 실행(2026-11-17 레딧 피드백: 폰에서 「마시기」 옆이라 잘못 눌러 물약 묶음이 통째로 버려짐)
    if (a !== 'bsalv') SVSURE = null; else if (SEL && SEL[0] === 'i' && SVSURE !== P.inv[+SEL.slice(1)]) { SVSURE = P.inv[+SEL.slice(1)]; render(arg); return; } else { SVSURE = null; if (SEL && SEL[0] === 'i') { const i = single(+SEL.slice(1)); if (P.inv[i] && !P.inv[i].lk) salvage(i); SEL = null; } render(); return; }
    if (a === 'codex') { openPanel('codex'); return; }
    if (a === 'jr') { openPanel('jr'); return; }
    if (a === 'ease') { jrEase(); closePanel(); return; }
    if (PANEL === 'stuck' && (a === 'char' || a === 'skill' || a === 'inv')) { openPanel(a); return; }
    if (a === 'tlearn') { if (SEL && SEL[0] === 'T') tLearn(P, SEL.slice(1)); render(); return; }
    if (a === 'wing') { const i = +t.dataset.i; P.flags.wing = i; if (i >= 0) sfx('pick'); render(); return; }
    if (a === 'bsort') { bagSort(P); SEL = null; toast('부위·등급 순서로 정리했어요'); render(); return; }
    if (a !== 'drop') DSURE = null; else if (SEL && SEL[0] === 'i' && DSURE !== P.inv[+SEL.slice(1)]) { DSURE = P.inv[+SEL.slice(1)]; render(arg); return; } else DSURE = null;
    if (SEL && SEL[0] === 'i' && ['eq', 'drop', 'sell', 'lookit', 'ench', 'reroll', 'afk', 'salv'].includes(a)) SEL = 'i' + single(+SEL.slice(1));
    if (a === 'x') { closePanel(); if (PANEL === null && G && G.endNext) { G.endNext = 0; openPanel('end'); } return; }
    if (a === 'stv') { STV = t.dataset.v; render(); return; }
    if (a === 'lostx') { const m = stashMove('lostx'); render(); if (m) toast(m); return; }
    if (a === 'eq') { equip(+SEL.slice(1)); SEL = null; render(); }
    else if (a === 'uneq') { unequip(SEL.slice(1)); SEL = null; render(); }
    else if (a === 'nosel') { SEL = null; render(); }
    else if (a === 'rune') { const it = P.inv[+SEL.slice(1)]; runeInsert(P, it, t.dataset.r); render(); }
    else if (a === 'dgc') { DGSEL[t.dataset.k] = !DGSEL[t.dataset.k]; render(); }
    else if (a === 'dgd') { DGDEP = Math.max(1, Math.min(dgDeep(G.P), (DGDEP || 1) + +t.dataset.k)); render(); }
    else if (a === 'dgin') { const o = DGO; closePanel(); if (o) dgEnter(o); }
    else if (a === 'dgw') { openPanel('dgw'); return; }
    else if (a === 'wkd') { WKDEP = Math.max(1, Math.min(wkTop(G.P), (WKDEP || 1) + +t.dataset.k)); render(); }
    else if (a === 'wkin') { closePanel(); wkStart(WKDEP); return; }
    else if (a === 'asell') { P.flags.asell = ((P.flags.asell || 0) + 1) % 3; save(); render(); }
    else if (a === 'use') { const it = P.inv[+SEL.slice(1)]; drink(it.g); if (!P.inv.includes(it)) SEL = null; render(); }
    else if (a === 'drop') { const it = P.inv.splice(+SEL.slice(1), 1)[0]; G.drops.push({ x: P.x + .4, y: P.y + .4, it, t: -1, mine: 1 }); SEL = null; render(); }
    else if (a === 'sell') { const i = +SEL.slice(1), it = P.inv[i]; P.gold += priceOf(it); P.inv.splice(i, 1); SEL = null; sfx('coin'); render(); }
    else if (a === 'buy') { const it = SHOP[+SEL.slice(1)], pr = buyPrice(it); if (P.gold < pr) { toast('골드가 모자라요'); return; } const c = it.g ? goods(it.g) : it; if (!addInv(c)) { toast('가방이 가득 찼어요'); return; } P.gold -= pr; if (!it.g || it.sk) { shopBought(it); SHOP.splice(SHOP.indexOf(it), 1); SEL = null; } sfx('coin'); render(); }
    else if (a === 'selljunk') { let g = 0; P.inv = P.inv.filter(it => { if (!it.g && it.r === 0 && !it.lk) { g += priceOf(it) * (it.n || 1); return false; } return true; }); P.gold += g; SEL = null; sfx('coin'); render(); toast(g + 'G 받았어요'); }
    else if (a === 'coin') { const B = opts.bonus, day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); if (P.flags.coinDay !== day) { P.flags.coinDay = day; P.flags.coinN = 0; } if (P.flags.coinN >= 5 || !B.spend(1)) return; P.flags.coinN++; P.gold += 200; sfx('coin'); render(); }
    else if (a === 'lookit') { const it = P.inv[+SEL.slice(1)]; if (useGood('look')) { it.id = true; sfx('ench'); SEL = 'i' + P.inv.indexOf(it); } render(); }
    else if (a === 'purify') { const it = P.eq[SEL.slice(1)]; if (useGood('pure')) { it.st = 0; calc(P); sfx('ench'); toast('정화했어요'); } render(); }
    else if (a === 'st') { if (P.pts > 0) { P.pts--; P.sp[t.dataset.s] = (P.sp[t.dataset.s] || 0) + 1; calc(P); } render(); }
    else if (a === 'dual') { dualPick(P, t.dataset.c2, +t.dataset.b); if (P.dual) { SEL = dualSk(P)[0].id; toast('두 번째 갈래: ' + CLASSES[P.dual.c].name + ' · ' + BRANCH[P.dual.c][P.dual.b]); } render(); }
    else if (a === 'learn') { const s = skFind(P, SEL); if (P.skp > 0 && P.lv >= s.req && (P.sk[s.id] || 0) < SK_MAX) { P.skp--; P.sk[s.id] = (P.sk[s.id] || 0) + 1; autoSlots(P); if (P.sk[s.id] === 5) toast('5레벨! 갈래를 고를 수 있어요'); if (P.sk[s.id] === 10) toast('10레벨! 두 번째 갈래를 고를 수 있어요'); } render(); }
    else if (a === 'fork2') { const s = skFind(P, SEL); if ((P.sk[s.id] || 0) >= 10 && P.fork2[s.id] == null) { P.fork2[s.id] = +t.dataset.i; toast('「' + fork2Of(s)[+t.dataset.i][0] + '」 갈래를 골랐어요'); } render(); }
    else if (a === 'dclaim') { claimTask(+t.dataset.i); render(); }
    else if (a === 'errs') { errandSend(+t.dataset.i); render(); }
    else if (a === 'errc') { errandClaim(); render(); }
    else if (a === 'salv') { if (SEL && SEL[0] === 'i' && !P.inv[+SEL.slice(1)].lk) { salvage(+SEL.slice(1)); SEL = null; render(); } }
    else if (a === 'svon') { const it = SEL && SEL[0] === 'i' ? P.inv[+SEL.slice(1)] : null; PANEL = 'inv'; SALV = new Set(); SALVC = 0; if (salvOk(it)) SALV.add(it.uid); SEL = null; render(); }
    else if (a === 'lock') { const it = SEL && SEL[0] === 'i' ? P.inv[+SEL.slice(1)] : null; if (it && !it.g) { if (it.lk) delete it.lk; else it.lk = 1; toast(it.lk ? '잠갔어요 · 팔기·분해·내려놓기에서 빠져요' : '잠금을 풀었어요'); } render(); }
    else if (a === 'slot') { const i = +t.dataset.i, o = P.slots.indexOf(SEL); if (o >= 0) P.slots[o] = P.slots[i]; P.slots[i] = SEL; render(); }
    else if (a === 'fork') { const s = skFind(P, SEL); if ((P.sk[s.id] || 0) >= 5 && P.fork[s.id] == null) { P.fork[s.id] = +t.dataset.i; toast('「' + s.fork[+t.dataset.i][0] + '」 갈래를 골랐어요'); } render(); }
    else if (a === 'chap') { goChapter(+t.dataset.i); return; }
    else if (a === 'diff') { setDiff(+t.dataset.i); return; }
    else if (a === 'spb') { const S = spOf(P); if (S.lv >= 5 && !S.br && SPB[t.dataset.i]) { S.br = t.dataset.i; toast('「' + SPB[S.br].n + '」(으)로 자랐어요'); save(); } render(); }
    else if (a === 'spp') { spPick(+t.dataset.k, +t.dataset.i); render(); }
    else if (a === 'roam') { roamOpen(); return; }
    else if (a === 'twgo') { twStart(+t.dataset.i); return; }
    else if (a === 'go') { const w = G.Wd.wps[+t.dataset.i]; P.x = w.x + .8; P.y = w.y + .8; G.cam = [P.x, P.y]; closePanel(); sfx('dodge'); }
    else if (a === 'accept') { qSet(t.dataset.q, 1); toast('「' + QUESTS[t.dataset.q].n + '」을(를) 맡았어요'); closePanel(); }
    else if (a === 'finish') finishQuest(t.dataset.q);
    else if (a === 'ident') { let n = 0; for (const it of P.inv) if (!it.g && !it.id && P.gold >= 15) { P.gold -= 15; it.id = true; n++; } toast(n + '개 감정했어요'); sfx('ench'); render(arg); }
    else if (a === 'smith') { PANEL = 'smith'; SEL = null; render(); }
    else if (a === 'shop') { PANEL = 'inv'; SHOP = shopFresh(); SEL = null; render(); }
    else if (a === 'ench') { const it = SEL[0] === 'e' ? P.eq[SEL.slice(1)] : P.inv[+SEL.slice(1)], m = t.dataset.m; if (!count(m)) return; const r = enchant(it, m); if (!r.ok) { toast(r.msg); return; } useGood(m); calc(P); render(); toast(r.msg); forgeEnch(it, r); }
    else if (a === 'kit') { const K = kitCached(P), n = kitApply(P, K.plan); KITC = null; if (n) { sfx('pick'); toast(n + '군데 바꿔 입었어요'); save(); } render(); }
    else if (a === 'afk') { const it = SEL[0] === 'e' ? P.eq[SEL.slice(1)] : P.inv[+SEL.slice(1)], i = +t.dataset.i; if (it) { if (it.afk === i) delete it.afk; else it.afk = i; } render(); }
    else if (a === 'reroll') { const it = SEL[0] === 'e' ? P.eq[SEL.slice(1)] : P.inv[+SEL.slice(1)], kind = encKind(BASE[it.b]), cost = rerollCost(it); if (P.gold < cost) return; if (kind && !useGood(kind === 'weapon' ? 'hone' : 'glue')) return; P.gold -= cost; const i = reroll(it); calc(P); render(); if (i === false) toast('바뀌지 않았어요'); else { const tx = afxText(it.af[i][0], it.af[i][1], P.cls); toast('새 옵션: ' + tx); forgeFx(it, 'reroll', '새 옵션!', tx); } }
    else if (a === 'respec') { const kd = t.dataset.k; if (CONF === kd) { CONF = null; doRespec(kd); } else CONF = kd; render(); }
    else if (a === 'board') { PANEL = 'board'; SEL = null; render(); }
    else if (a === 'skillp') { PANEL = 'skill'; SEL = null; render(); }
    else if (a === 'tr') { const k2 = 't' + t.dataset.i; if (SEL && SEL[0] === 'b') { const bi = +SEL.slice(1), ti = +t.dataset.i, o = P.board[bi]; P.board[bi] = P.shd[ti]; P.shd.splice(ti, 1); if (o) P.shd.push(o); SEL = null; calc(P); sfx('pick'); } else SEL = SEL === k2 ? null : k2; render(); }
    else if (a === 'hx') { const i = +t.dataset.i, B = P.board; if (SEL && SEL[0] === 't') { const ti = +SEL.slice(1), o = B[i]; B[i] = P.shd[ti]; P.shd.splice(ti, 1); if (o) P.shd.push(o); SEL = null; calc(P); sfx('pick'); }
      else if (SEL && SEL[0] === 'b' && SEL !== 'b' + i) { const j = +SEL.slice(1); [B[i], B[j]] = [B[j], B[i]]; SEL = null; calc(P); sfx('pick'); } else SEL = B[i] || SEL === 'b' + i ? (SEL === 'b' + i ? null : 'b' + i) : null; render(); }
    else if (a === 'unhx') { const i = +SEL.slice(1); if (P.board[i] && P.shd.length < SHD_MAX) { P.shd.push(P.board[i]); P.board[i] = null; calc(P); } SEL = null; render(); }
    else if (a === 'merge') { const c = t.dataset.k.slice(0, -1), q = +t.dataset.k.slice(-1); let n = 0; P.shd = P.shd.filter(sh => { if (n < 3 && sh.c === c && sh.q === q) { n++; return false; } return true; }); if (n === 3) { P.shd.push({ c, q: q + 1 }); sfx('ench'); toast(SHARD[c].n + ' ' + SHQ[q + 1] + '을 만들었어요'); } SEL = null; render(); }
    else if (a === 'gonpc') { const id = t.dataset.id, at = G.Wd.npcAt[id]; if (at) { G.P.goal = { k: 'npc', id, x: at[0], y: at[1], r: 1.4 }; G.P.path = [at[0] + .6, at[1] + .6]; } closePanel(); } // 할 일 창에서 바로 걸어가기 (2026-12-05)
    else if (a === 'quest') { PANEL = 'quest'; render(); } else if (a === 'help') { PANEL = 'help'; render(); } else if (a === 'opt') { PANEL = 'opt'; render(); } else if (a.startsWith('o:')) optAct(a.slice(2));
    else if (a === 'lang') { save(); cloudFlush(); location.href = LANG === 'en' ? '/games/sky' : '/en/sky'; }
    else if (a === 'mute') { A.muted = !A.muted; try { localStorage.setItem('sky_mute', A.muted ? '1' : '0'); } catch (er) {} optAudio(); render(); }
    else if (a === 'title') { save(); G = null; title(); }
    else if (a === 'quit') { save(); close(); }
    else if (a === 'pick') { TSEL = t.dataset.cls; title(); }
    else if (a === 'start') { // 기록이 있는데 '처음부터'를 누르면 한 번 더 확인(한 번에 지워지지 않게, 2026-12-05)
      if (t.dataset.n === '1' && loadSave(TSEL) && !t.dataset.ok) { const o = t.textContent; t.dataset.ok = '1'; t.textContent = tapW('정말 지울까요? 한 번 더 누르면 지워져요'); t.style.background = '#e8604e'; t.style.color = '#fff'; setTimeout(() => { if (t.isConnected) { delete t.dataset.ok; t.textContent = o; t.style.background = t.style.color = ''; } }, 3500); return; }
      startFrom(t.dataset.n === '1'); }
  };
}
function drawMap(c) {
  if (!c) return; const PCM = typeof pcpOn === 'function' && pcpOn(), Wd = G.Wd, P = G.P, w = Math.min(PCM ? 1340 : 860, (panel.clientWidth || innerWidth) - 60), d = Math.min(2, window.devicePixelRatio || 1), F = PCM ? clamp(w / 900, 1, 1.4) : 1, LQ = []; if (PCM && c.parentNode) c.parentNode.style.maxWidth = (w + 60) + 'px'; /* r30 스토어 02 '지도': PC는 크게, 이름표는 겹치지 않게(LQ), 지금 할 일까지 가는 길(점선) */
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const s2 of Wd.masses || Wd.islands) for (const [a, b] of s2.poly) { const [sx, sy] = iso(a, b); /* r35: 땅 그림은 덩어리(masses) */ x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
  const pad = 30, sc = Math.min((w - pad * 2) / (x1 - x0), ((PCM ? innerHeight - 300 : Math.max(innerHeight * .62, innerHeight - 125)) - pad * 2) / (y1 - y0 + 30)), h = (y1 - y0 + 30) * sc + pad * 2;
  c.width = w * d; c.height = h * d; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(d, d);
  const M = (a, b) => { const [sx, sy] = iso(a, b); return [pad + (sx - x0) * sc, pad + (sy - y0) * sc]; };
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#9ccbea'); bg.addColorStop(1, '#e4f0f6'); g.fillStyle = bg; g.fillRect(0, 0, w, h); /* 1208 디자인: 낮 구름 몇 점 */ g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 9; i++) { const cx = (i * 263 + 71) % w, cy = h * (.25 + ((i * 37) % 60) / 100); for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(cx + j * 22 - 33, cy - (j % 2) * 7, 26, 11, 0, 0, TAU); g.fill(); } }
  const pth = (pts, dy) => { g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b + dy) : g.moveTo(a, b + dy)); g.closePath(); };
  for (const s2 of Wd.order || Wd.islands) { const pts = s2.poly.map(([a, b]) => M(a, b)), D = 12 * F; /* 1208 디자인: 섬 아래 구름 그림자 + 흙 절벽 두께 + 층 줄 + 풀 윗면 결 */
    pth(pts, D + 10 * F); g.fillStyle = 'rgba(70,110,150,.16)'; g.fill();
    for (let k = D; k > 0; k -= 2) { pth(pts, k); g.fillStyle = k > D * .6 ? '#5e4330' : k > D * .3 ? '#7a5a3e' : '#8f6c48'; g.fill(); }
    pth(pts, 3 * F); g.fillStyle = '#6b8f3a'; g.fill();
    pth(pts, 0); const gr = g.createLinearGradient(0, Math.min(...pts.map(p => p[1])), 0, Math.max(...pts.map(p => p[1]))); gr.addColorStop(0, s2.kind === 'town' ? '#b8e094' : '#a6d67c'); gr.addColorStop(1, s2.kind === 'rock' ? '#86a868' : '#7fb85a'); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(70,110,40,.55)'; g.lineWidth = 1.2; g.stroke(); }
  for (const r of Wd.rifts || []) { const pts = r35RiftPoly(r).map(([a, b]) => { const [ux, uy] = unIso(a, b); return M(ux, uy); }), D = 6 * F; /* r35 갈라진 틈 — 1208: 하늘이 보이는 구멍 + 안쪽 흙벽 + 어두운 테 */
    g.save(); pth(pts, 0); g.clip(); g.fillStyle = '#6e5644'; g.fill(); pth(pts, D); const sk = g.createLinearGradient(0, Math.min(...pts.map(p => p[1])), 0, Math.max(...pts.map(p => p[1])) + D); sk.addColorStop(0, '#8fc0e4'); sk.addColorStop(1, '#e6f3fb'); g.fillStyle = sk; g.fill(); g.restore();
    pth(pts, 0); g.strokeStyle = '#3e2a18'; g.lineWidth = 1.6; g.stroke(); }
  for (const L of Wd.links || []) { const [a, b] = M(...L.pa), [c, d] = M(...L.pb), op = !(Wd.bridges[L.ia] || {}).broken; g.save(); g.setLineDash([5, 5]); g.strokeStyle = op ? 'rgba(255,255,255,.95)' : 'rgba(150,120,100,.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2, (b + d) / 2 - 18, c, d); g.stroke(); g.restore(); } /* r35 하늘 건너기 길 */
  for (const b of Wd.bridges) { g.fillStyle = b.broken ? '#8a6a50' : '#c8a070'; for (const i of b.cells) { const [a, bb] = M(i % Wd.W + .5, ((i / Wd.W) | 0) + .5); g.fillRect(a - 2.5, bb - 1.5, 5, 3); } if (b.broken) { const i = b.cells[b.cells.length >> 1], [a, bb] = M(i % Wd.W + .5, ((i / Wd.W) | 0) + .5); LQ.push(['끊어진 다리', a, bb - 8, 700, 11, '#a83a2a', 3]); } }
  const T = Wd.islands[Wd.town]; { const [a, b] = M(T.cx, T.cy); g.fillStyle = '#d8d0c0'; g.beginPath(); g.ellipse(a, b, 3.2 * sc * 32, 3.2 * sc * 16, 0, 0, TAU); g.fill(); }
  g.textAlign = 'center';
  const lab = (s2, t) => { const [a, b] = M(s2.cx, s2.cy - s2.r * .9); LQ.push([t, a, b, 800, 12, '#3a4a2a', 2]); };
  for (const s2 of Wd.islands) if (s2.name) lab(s2, s2.name);
  if (G.today != null) { const s2 = Wd.islands[G.today], [a, b] = M(s2.cx, s2.cy - s2.r * .9); LQ.push(['★ 오늘의 섬', a, b + 15, 800, 11, '#c07a10', 1]); }
  if (G.chest) { const [a, b] = M(G.chest.x, G.chest.y); g.fillStyle = '#ffd166'; g.strokeStyle = '#7a5a20'; g.lineWidth = 1.5; g.fillRect(a - 5, b - 4, 10, 8); g.strokeRect(a - 5, b - 4, 10, 8); }
  if (Wd.signAt && P.daily) { const [a, b] = M(...Wd.signAt); g.fillStyle = '#e8b05a'; g.strokeStyle = '#7a5a20'; g.lineWidth = 1.2; g.fillRect(a - 4, b - 4, 8, 8); g.strokeRect(a - 4, b - 4, 8, 8); }
  for (const k2 in Wd.npcAt) { const [a, b] = M(...Wd.npcAt[k2]); g.fillStyle = '#ffd166'; g.strokeStyle = '#7a5a20'; g.lineWidth = 1.2; g.beginPath(); g.arc(a, b, 4, 0, TAU); g.fill(); g.stroke(); }
  for (const wp of Wd.wps) { const [a, b] = M(wp.x, wp.y); g.fillStyle = wp.on ? '#9fe4ff' : '#c8c0b0'; g.strokeStyle = '#3a5a7a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, b - 7); g.lineTo(a + 5, b); g.lineTo(a, b + 7); g.lineTo(a - 5, b); g.closePath(); g.fill(); g.stroke(); }
  // 적 무리(빨간 점) · 어둠 굴 · 바람 사당 · 놀이판 (12/6 TAB 큰 지도)
  for (const pk of G.packs) if (pk.mobs && pk.mobs.some(m => !m.dead)) { const [a, b] = M(pk.x, pk.y); g.fillStyle = pk.boss ? '#c02a2a' : '#e8604a'; g.globalAlpha = .75; g.beginPath(); g.arc(a, b, pk.boss ? 5 : 3, 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (FUN && FUN.wd === Wd) for (const o of FUN.o) { const [a, b] = M(o.x, o.y);
    if (o.k === 'dg') { g.fillStyle = '#3a1a5a'; g.strokeStyle = '#c9a8ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(a - 8, b + 5); g.quadraticCurveTo(a, b - 14, a + 8, b + 5); g.closePath(); g.fill(); g.stroke(); LQ.push([`어둠 굴 Lv ${o.lv || dgLv(o)}`, a, b + 18, 800, 11, '#5a2a8a', 2]); }
    else if (o.k === 'shrine') { g.fillStyle = FUN_SHR[o.b][2]; g.strokeStyle = '#2a3a4a'; g.lineWidth = 1.5; g.fillRect(a - 3, b - 7, 6, 10); g.strokeRect(a - 3, b - 7, 6, 10); }
    else if (o.k === 'ev') { g.font = '900 15px system-ui'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText('★', a, b + 5); g.fillStyle = o.cd > 0 ? '#b0a080' : '#e0a010'; g.fillText('★', a, b + 5); } }
  // 할 일 목표
  const goals = questGoals();
  mapRoute(g, M, F, goals.length ? goals[0] : G.today != null ? [Wd.islands[G.today].cx, Wd.islands[G.today].cy] : null);
  for (const [gx, gy] of goals) { const [a, b] = M(gx, gy); g.strokeStyle = '#ff6a4a'; g.lineWidth = 2.5; g.beginPath(); g.arc(a, b, 9, 0, TAU); g.stroke(); g.fillStyle = '#ff6a4a'; g.font = '900 13px system-ui'; g.fillText('!', a, b - 12); }
  { const [a, b] = M(P.x, P.y); g.fillStyle = '#fff'; g.strokeStyle = '#3a5a7a'; g.lineWidth = 2.5; g.beginPath(); g.arc(a, b, 6, 0, TAU); g.fill(); g.stroke(); LQ.unshift(['나', a, b - 11, 800, 11, '#3a5a7a', 0]); }
  mapLabels(g, LQ, F, w, h);
}
/* r30: 지도 이름표 — 중요한 것(나·오늘의 섬·섬 이름…)부터 자리를 잡고, 겹치면 위·아래·옆으로 비킴. 옅은 흰 바탕 알약 위에 */
function mapLabels(g, LQ, F, W, H) { const put = []; LQ.sort((p, q) => p[6] - q[6]);
  for (const [t, a, b, wt, fs, col] of LQ) { g.font = `${wt} ${Math.round(fs * F)}px system-ui`; const tw = g.measureText(t).width + 10 * F, th = (fs + 6) * F; let best = null;
    for (const [dx, dy] of [[0, 0], [0, -th - 2], [0, th + 2], [tw * .6, 0], [-tw * .6, 0], [0, -2 * th - 4], [0, 2 * th + 4], [tw * .6, -th], [-tw * .6, -th]]) { const cx = clamp(a + dx, tw / 2 + 2, W - tw / 2 - 2), cy = clamp(b + dy, th, H - 4), r = [cx - tw / 2, cy - th + 3 * F, cx + tw / 2, cy + 3 * F];
      if (!put.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) { best = [cx, cy, r]; break; } }
    if (!best) continue; put.push(best[2]); const [cx, cy, r] = best; g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.roundRect ? g.roundRect(r[0], r[1], r[2] - r[0], r[3] - r[1], 5 * F) : g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); g.fill(); g.fillStyle = col; g.textAlign = 'center'; g.fillText(t, cx, cy); } }
/* r30: 지도에 '나 → 지금 할 일(없으면 오늘의 섬)' 길을 점선으로 — 걸을 수 있는 칸(다리 포함)으로 너비 우선 찾기 */
function mapRoute(g, M, F, to) { const Wd = G.Wd, P = G.P; if (!to || Wd.W * Wd.H > 90000) return; const W = Wd.W, idx = (a, b) => (b | 0) * W + (a | 0), s0 = idx(P.x, P.y), s1 = idx(to[0], to[1]); if (s0 === s1) return;
  const prev = new Int32Array(W * Wd.H).fill(-1), Q = [s0]; prev[s0] = s0; let ok = false;
  for (let qi = 0; qi < Q.length && !ok; qi++) { const c = Q[qi], cx = c % W, cy = (c / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= Wd.H) continue; const n = ny * W + nx; if (prev[n] >= 0) continue; if (n !== s1 && !walk(Wd, nx + .5, ny + .5)) continue; prev[n] = c; if (n === s1) { ok = true; break; } Q.push(n); }
    if (!ok && Wd.links) for (const L of Wd.links) for (const sd of [0, 1]) { const p = sd ? L.pb : L.pa; if (idx(p[0], p[1]) !== c || !r35Open(L, sd)) continue; const q = sd ? L.ra : L.rb, n = idx(q[0], q[1]); if (prev[n] < 0) { prev[n] = c; if (n === s1) ok = true; Q.push(n); } } } /* r35: 바람 발판 → 건너편 */
  if (!ok) return; const L = []; for (let c = s1; c !== s0; c = prev[c]) L.push(c); L.push(s0); L.reverse(); const pts = L.filter((c, i) => i % 3 === 0 || i === L.length - 1).map(c => M(c % W + .5, ((c / W) | 0) + .5));
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 6 * F; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
  g.strokeStyle = '#e8642a'; g.lineWidth = 3 * F; g.setLineDash([8 * F, 6 * F]); g.stroke(); g.restore(); }
// 지금 할 일 목표 자리들(지도·화면 가장자리 화살표가 같이 쓴다, 2026-12-05)
function questGoals() { const Wd = G.Wd, P = G.P, goals = []; const q = P.q; const bq = Wd.bridges[Wd.bq];
  if (Wd.ch === 3) ch3Goals(Wd, P, goals);
  if (Wd.ch >= 4) chXGoals(Wd, P, goals);
  else if (Wd.ch === 2) { if (q.q9 && q.q9.s === 1) { const i = bq.cells[bq.cells.length >> 1]; goals.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]); }
    if (q.q12 && q.q12.s === 1) { const H2 = Wd.islands[Wd.hill]; goals.push([H2.cx, H2.cy]); }
    if (q.q12 && q.q12.s === 2 && !P.flags[wpk('큰 풍차섬')]) goals.push([Wd.wps[2].x, Wd.wps[2].y]); }
  else {
  if (q.q1 && q.q1.s === 1) { const i = bq.cells[bq.cells.length >> 1]; goals.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]); }
  if (q.q3 && q.q3.s === 1) { const H2 = Wd.islands[Wd.hill]; goals.push([H2.cx, H2.cy]); }
  if (q.q3 && q.q3.s === 2 && !P.flags[wpk('바람개비 언덕')]) goals.push([Wd.wps[1].x, Wd.wps[1].y]);
  if (q.q5 && q.q5.s === 1) { const b2 = Wd.bridges[Wd.bq2], i = b2.cells[b2.cells.length >> 1]; goals.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]); }
  if (q.q7 && q.q7.s === 1) { const N2 = Wd.islands[Wd.nestI]; goals.push([N2.cx, N2.cy]); }
  if (q.q7 && q.q7.s === 2 && !P.flags[wpk('둥지섬')]) goals.push([Wd.wps[3].x, Wd.wps[3].y]); }
  for (const id in q) if (q[id].s === 2 && qCh(id) === Wd.ch && !(id === 'q7' && !P.flags[wpk('둥지섬')]) && !(id === 'q3' && !P.flags[wpk('바람개비 언덕')]) && !(id === 'q12' && !P.flags[wpk('큰 풍차섬')]) && !(id === 'q17' && !P.flags[wpk('녹슨 정박장')]) && !(CHX[Wd.ch] && id === CHX[Wd.ch].qid[4] && !P.flags[wpk(CHX[Wd.ch].hill)])) goals.push(Wd.npcAt[QUESTS[id].from]);
  return goals.filter(Boolean); }
function finishQuest(id) {
  const P = G.P, q = P.q[id]; if (!q) return;
  if (qCh(id) >= 4) { const R = finishX(id); if (!R) return; sfx('lvl'); save(); closePanel(); say('「' + QUESTS[id].n + '」 완료! 경험치 ' + R[0] + ', ' + R[1] + 'G', '#ffd166'); const I = CHX[qCh(id)].qid; if (id === I[0] || id === I[1]) setTimeout(() => talk('chief'), 300); if (id === I[4]) setTimeout(() => openPanel('end'), 400); return; }
  if (qCh(id) === 3) { const R = finish3(id); if (!R) return; sfx('lvl'); save(); closePanel(); say('「' + QUESTS[id].n + '」 완료! 경험치 ' + R[0] + ', ' + R[1] + 'G', '#ffd166'); if (id === 'q13' || id === 'q14') setTimeout(() => talk('chief'), 300); if (id === 'q17') setTimeout(() => openPanel('end'), 400); return; }
  if (qCh(id) === 2) { const R = finish2(id); if (!R) return; sfx('lvl'); save(); closePanel(); say('「' + QUESTS[id].n + '」 완료! 경험치 ' + R[0] + ', ' + R[1] + 'G', '#ffd166'); if (id === 'q8' || id === 'q9') setTimeout(() => talk('chief'), 300); if (id === 'q12') setTimeout(() => openPanel('end'), 400); return; }
  if (id === 'q4') { if (!useGood('hone', 3)) return; addInv(goods('bhone')); }
  q.s = 3; const R = { q1: [150, 80], q2: [120, 50], q3: [500, 200], q4: [80, 30], q5: [700, 250], q6: [900, 300], q7: [2500, 800] }[id]; gainXp(R[0]); P.gold += R[1];
  if (id === 'q1') addInv(makeItem(CLS_START[P.cls][3], 1, 4, { id: 1, st: 0 }));
  if (id === 'q2') { const it = makeItem('ring1', 2, 5, { id: 1, st: 0 }); addInv(it); setTimeout(() => say(RAR[2].n + ' 장비! ' + itemName(it), RAR[2].c), 1600); }
  if (id === 'q3') addInv(makeItem('sail1', 2, 9, { id: 1, st: 1 }));
  if (id === 'q5') addInv(makeItem('boots1', 2, 12, { id: 1, st: 1 }));
  if (id === 'q6') addInv(makeItem('ear1', 2, 13, { id: 1, st: 1 }));
  if (id === 'q7') { addInv(makeItem('sail2', 2, 16, { id: 1, st: 1 })); addInv(goods('bhone')); addInv(goods('bglue')); }
  sfx('lvl'); save(); closePanel(); say('「' + QUESTS[id].n + '」 완료! 경험치 ' + R[0] + ', ' + R[1] + 'G', '#ffd166');
  if (id === 'q1') setTimeout(() => talk('chief'), 300);
  if (id === 'q3') setTimeout(() => openPanel('end'), 400);
  if (id === 'q5') setTimeout(() => talk('chief'), 300);
  if (id === 'q7') setTimeout(() => openPanel('end'), 400);
}
const NFACE = {}; // NPC 대화창 얼굴: 3D 모델로 뽑은 npc.webp 첫 칸 윗부분 (2026-12-06)
function npcFace(id) { const r = NPCK.indexOf(id); if (r < 0 || !IM.npc) return ''; if (!NFACE[id]) { const c = document.createElement('canvas'); c.width = 144; c.height = 152; const g = c.getContext('2d'); g.drawImage(IM.npc, 20, r * HC[1] + 6, 72, 76, 0, 0, 144, 152); NFACE[id] = c.toDataURL(); } return '<img class="sk-npcf" alt="" src="' + NFACE[id] + '">'; }
function talk(id, auto) { if (!G) return; if (auto && PANEL) return; openPanel('talk', id); }

/* ---------- 처음 화면 ---------- */
let TSEL = 'warden', STARTING = 0, TPICK = 0, DSURE = null, SVSURE = null;
const HEADK = ['warden', 'drifter', 'windcaller', 'trapper', 'ringer'];
// 직업 초상: 컷인 일러스트(힉스필드)가 있으면 윗몸을 잘라 쓰고, 아직 안 받았으면 3D 그림 → 받으면 바꿈 (2026-12-06)
function ciCrop(g, im, W, H, top) { const sw = im.naturalWidth * .82, sh = sw * H / W, sx = (im.naturalWidth - sw) / 2, sy = im.naturalHeight * (top || 0); g.clearRect(0, 0, W, H); g.drawImage(im, sx, sy, sw, Math.min(sh, im.naturalHeight - sy), 0, 0, W, Math.min(H, (im.naturalHeight - sy) * W / sw)); }
function portrait(cls, w) { const c = document.createElement('canvas'), d = 2; c.width = w * d; c.height = w * 1.07 * d; const g = c.getContext('2d');
  const ci = ciImg(cls); if (ci) { ciCrop(g, ci, c.width, c.height, .02); return c; } if (CI_HAS.has(cls)) CI_IM[cls].addEventListener('load', () => ciCrop(g, CI_IM[cls], c.width, c.height, .02), { once: true });
  if (IM[cls]) g.drawImage(IM[cls], HCH[2] - 56, 2 * HCH[1] + HCH[3] - 100, 112, 120, 0, 0, c.width, c.height); else if (IM.heads) g.drawImage(IM.heads, HEADK.indexOf(cls) * HC[0], 0, HC[0], HC[1], 0, 0, c.width, c.height); return c; }
let PULLED = 0;
function title() {
  PANEL = 'title'; panel.hidden = false; ov.classList.remove('play');
  const sv = Object.fromEntries(Object.keys(CLASSES).map(k => [k, loadSave(k)]));
  // 처음 열 때는 마지막으로 한 직업을 골라 둔다(2026-11-17 레딧 피드백: 다른 직업이 열려 기록이 사라진 줄 앎)
  if (!TPICK) { TPICK = 1; let bt = 0; for (const k in sv) if (sv[k] && (sv[k].t || 0) > bt) { bt = sv[k].t || 0; TSEL = k; } }
  const s = sv[TSEL];
  panel.innerHTML = `<div class="sk-bx sk-title"><button class="sk-x" data-a="quit" aria-label="나가기">✕</button><div class="t">끊어진 하늘</div><div class="s">7장 · 직업 5개 · 설치 없이 무료</div><p style="font-size:13px;line-height:1.7;color:#5a4a36;margin:4px 0">${STORY_INTRO.map(esc).join('<br>')}</p><div class="sk-cls">${Object.keys(CLASSES).map(k => `<div class="sk-cl${TSEL === k ? ' on' : ''}" data-a="pick" data-cls="${k}"><span data-po="${k}"></span><b>${CLASSES[k].name}</b><small style="color:#3a7fa8;margin-top:2px">${sv[k] ? lvT(sv[k].lv) : k === 'warden' && !Object.values(sv).some(Boolean) ? '처음이라면 추천' : '새 이음꾼'}</small></div>`).join('')}</div><div class="sk-cdesc"><b>${CLASSES[TSEL].name}</b> · ${esc(CLASSES[TSEL].desc)}</div>
    ${s ? `<button class="sk-b p" data-a="start" data-n="0">${CLASSES[TSEL].name} 이어하기 (${s.lv}레벨)</button><button class="sk-b" data-a="start" data-n="1">처음부터 (기록 지움)</button>` : `<button class="sk-b p" data-a="start" data-n="1">이 직업으로 시작</button>`}
    <p style="font-size:11px;color:#8a7458;margin:8px 0 0">${pcode() ? '기록은 이 기기와 5락실 프로필(복구 코드)에 저장돼요. 다른 기기에서도 같은 복구 코드로 이어 할 수 있어요.' : '기록은 이 기기에 저장돼요. 5락실 프로필을 만들면 다른 기기에서도 이어 할 수 있어요.'}${PULLED ? ' · 다른 기기 기록을 불러왔어요' : ''}</p></div>`;
  panel.querySelectorAll('[data-po]').forEach(el => el.replaceWith(portrait(el.dataset.po, 84))); bindPanel();
}
function startFrom(fresh) {
  if (fresh && loadSave(TSEL) && !panel.querySelector('[data-sure]')) { const b = panel.querySelector('[data-n="1"]'); b.dataset.sure = 1; b.textContent = tapW('정말 지울까요? 한 번 더 누르면 지워져요'); return; }
  const S = fresh ? newSave(TSEL) : loadSave(TSEL); if (STARTING) return; STARTING = 1;
  const go = () => { STARTING = 0; PANEL = null; panel.hidden = true; panel.innerHTML = ''; ov.classList.add('play'); MINI = null; startGame(S); save(); last = performance.now(); };
  if (IM[S.cls]) return go(); panel.querySelectorAll('[data-a="start"]').forEach(b => { b.disabled = true; b.textContent = '불러오는 중…'; }); return loadHero(S.cls).then(go);
}

/* ---------- 반복 ---------- */
function loop(t) {
  raf = requestAnimationFrame(loop); perfTick(t - last); const dt = Math.min(.1, (t - last) / 1000); last = t;
  if (G && !PANEL) { acc += dt; let n = 0; while (acc >= STEP && n < 6) { update(STEP); acc -= STEP; n++; } if (n === 6) acc = 0; }
  draw();
}
function fs() { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) return; const r = ov.requestFullscreen || ov.webkitRequestFullscreen; if (!r) return; try { const p = r.call(ov, { navigationUI: 'hide' }); if (p && p.then) p.then(() => layout()).catch(() => {}); } catch (e) {} }
function open() { ov.hidden = false; document.documentElement.style.overflow = 'hidden'; layout(); audioInit(); if (TOUCH.on) fs(); G = null; Promise.all([assets(), cloudPull().then(n => { PULLED = n || 0; })]).then(() => { layout(); title(); }); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
function close() { save(); cloudFlush(); cancelAnimationFrame(raf); ov.hidden = true; document.documentElement.style.overflow = ''; panel.hidden = true; PANEL = null; if (A.ctx) A.ctx.suspend(); const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} } const P = G && G.P; G = null; opts.onExit && opts.onExit(P ? { lv: P.lv, cls: P.cls } : null); }
window.SkyGame = {
  boot(o) { opts = o || {}; if (!ov) mkDom(); assets();
    if (DEBUG) window.__sky = { open, G: () => G, mobdef: () => MOBDEF, build: (lv, en) => { const P = G.P; P.flags.sk20 = 1; /* r26: 새 캐릭터에 build하면 다음 프레임 skMigrate가 '기술 점수를 돌려 드렸어요' 알림 + 기술 칸 비움 → 옮김 표를 먼저 */ if (P.lv < lv) gainXp(xpNeed(P.lv) * (lv - P.lv) * 3); if (P.lv < lv) { P.pts += 5 * (lv - P.lv); P.skp += lv - P.lv; } P.lv = Math.max(P.lv, lv); /* r16 'Lv56인데 한 자리 피해': 시험 캐릭터가 레벨만 올라 점수·무기가 빠졌음 → 점수를 먼저 나눠 무기 조건을 채움 */ { const st = CLASSES[P.cls].stat, top = Object.keys(st).filter(k => k !== 'vit').sort((a2, b2) => st[b2] - st[a2]); /* 12/7 종지기는 vit가 가장 커서 망치 조건(힘)을 못 채웠음 → 시험 캐릭터는 vit 빼고 주 능력 */ P.sp = P.sp || {}; P.sp[top[0]] = (P.sp[top[0]] || 0) + Math.ceil(P.pts * .6); P.sp.vit = (P.sp.vit || 0) + Math.floor(P.pts * .4); P.pts = 0; calc(P); } for (const s of ["weapon", "off", "helm", "armor", "legs", "inner", "cloak", "gloves", "belt", "boots", "ring1", "ring2", "amulet", "ear", "sail"]) { let it = null; for (let k = 0; k < 3000; k++) { const d = rollDrop(lv, 400, P.cls); if (d.g || !(d.r >= 2)) continue; d.id = true; if (canWear(P, d)) continue; const bs = BASE[d.b].s; if (bs !== s && !(bs === "ring" && /^ring/.test(s))) continue; it = d; break; } if (it) { if (encKind(BASE[it.b])) it.en = en || 5; P.eq[s] = it; } } const sk = SKILLS[P.cls].map(s => s.id); for (const id of sk) P.sk[id] = Math.min(12, 2 + (lv >> 2)); P.slots = [sk[0], sk[1], sk[2], P.lv >= 6 ? "ult" : sk[3]]; for (const id of sk) if (P.fork[id] == null) P.fork[id] = 0; { const st = CLASSES[P.cls].stat, top = Object.keys(st).filter(k => k !== 'vit').sort((a2, b2) => st[b2] - st[a2]); /* 12/7 종지기는 vit가 가장 커서 망치 조건(힘)을 못 채웠음 → 시험 캐릭터는 vit 빼고 주 능력 */ P.sp = P.sp || {}; P.sp[top[0]] = (P.sp[top[0]] || 0) + Math.ceil(P.pts * .6); P.sp.vit = (P.sp.vit || 0) + Math.floor(P.pts * .4); P.pts = 0; P.skp = 0; P.flags.wv = { LP: 25, UP: 25, BS: 25, PB: 25, SL: 25 }; } /* r30 'Lv36~48인데 30G — 시험 저장 같음': 레벨에 맞는 골드·경험치 막대·처치 수·물약·하루 의뢰 진행 */ P.gold = Math.max(P.gold || 0, Math.round(lv * lv * 6 + lv * 45 + (lv * 37) % 100)); if (P.xp < xpNeed(P.lv) * .3) P.xp = Math.floor(xpNeed(P.lv) * .42); P.kills = Math.max(P.kills || 0, lv * 64); P.flags.tut = 9; P.flags.wvTip = 1; P.flags.wlTip = 1; for (const k in FOE_KIND) P.flags['foe_' + k] = 1; /* r31: 다 키운 시험 캐릭터는 처음 안내(바람 엮기!·쏘개는 멀리서…)를 이미 본 것으로 — 싸움 사진에 안내 상자가 남았음 */ { const pt = P.inv.find(q => q.g === 'pot'); if (pt) pt.n = Math.max(pt.n || 1, 4); else addInv(goods('pot', 4)); } { const D = P.daily; if (D && D.tasks && !D.tasks.some(q => q.got)) { D.tasks.forEach((q, i) => { if (i === 0) { q.c = q.n; q.got = 1; } else q.c = Math.min(q.n - 1, Math.floor(q.n * .5)); }); D.isleN = Math.max(D.isleN || 0, 6); } } calc(P); P.hp = P.mhp; P.wind = P.mwind; return Object.keys(P.eq).filter(k => P.eq[k]).length; }, drop: (l, f) => rollDrop(l, f || 0, G.P.cls), luck: () => luckBonus(G.P), reroll: it => reroll(it), shop: () => makeShop(), spawn: (t, x, y, lv, el) => { const m = mkMob(t, x, y, lv || G.P.lv, el || 0); /* r27: el = 정예(ELITE 번호+1) — 시험 사진이 한글 정예 이름을 직접 넣어 영어 판에 한글이 나오던 것 */ m.st = "chase"; G.mobs.push(m); return m; }, isl: () => ISL, knock: (m, dx, dy, f) => knock(m, dx, dy, f), holeAt: (x, y) => holeAt(G.Wd, x, y), cam: (v) => { OPT.cam = v; if (G) G.camZ = 0; }, trk: () => TRK && { ch: TRK.ch, ok: TRK.ok, bad: TRK.bad, t: TRK.el.currentTime }, CHX, data: () => ({ BASES, GOODS, UNIQ, C2: C2BASES.map(b => b.id), C3: C3BASES.map(b => b.id) }), start(cls, fresh) { TSEL = cls || 'warden'; return startFrom(fresh !== false); }, loadHero, skills() { return SKILLS[G.P.cls].map(s => s.id); }, step(n) { for (let i = 0; i < n; i++) update(STEP); }, draw, god(b) { G.god = b; }, tp(x2, y2) { G.P.x = x2; G.P.y = y2; G.cam = [x2, y2]; }, panel: openPanel, close: closePanel, give(id, r) { addInv(makeItem(id, r || 0, 5)); }, goods(g, n) { addInv(goods(g, n)); }, lv(n) { gainXp(xpNeed(G.P.lv) * n); }, keys: KEYS, press, talk, layout, hit: hitMob, basic: resolveBasic, toss: () => TOSS, tossEdge, dualPick, dualSk, skList, tb: () => TB, tbGust, tbOnToss, rword: () => RWORD, perf: () => ({ all: perfStat(PERF.all), boss: perfStat(PERF.boss) }), forge: forgeFx, forgeEnch, forgeAt(ms) { cancelAnimationFrame(FORGE.raf); for (let t = 0; t <= ms; t += 1000 / 60) FORGE.frame(FORGE.t0 + t); cancelAnimationFrame(FORGE.raf); }, ench(i, m) { const it = G.P.inv[i]; it.id = true; const r = enchant(it, m); calc(G.P); forgeEnch(it, r); return r; }, dbg: { drawParts, drawFx, drawMob, drawDrop, drawHero, hud, view }, chap: goChapter, fq: finishQuest, audio: () => (audioInit(), A), ult: castUlt, wingCheck, gearUp, upChipTick, chUniq, rollDrop, mkUniq, chD, FOE_OF, UQ_POOL, walk: (x2, y2) => walk(G.Wd, x2, y2), fun: () => FUN, mouse: () => MOUSE, touch: () => TOUCH, trkWant, bedWant, bed: () => BED && { k: BED.k, t: BED.el.currentTime }, btns: () => BTN.map(b => ({ k: b.k, x: b.x, y: b.y, w: b.w, h: b.h })), w2s(wx, wy) { const V = view(), [a, b2] = iso(wx, wy); return [a * V.Z + V.ox, b2 * V.Z + V.oy]; }, funRunner, funEvStart, funBoom, runeInsert, runeWord, asellOk, dgGo, dgOn, say, dTask, msgSplit, zu: () => ZU, wvTipSay: () => say('바람 엮기! 성질이 다른 기술을 이어 맞히면 터져요(기술 창에서 확인)', '#9fe4ff'), ufocOf, ambOn, AMB, grail(i) { const R = GRAIL[i], it = makeItem(R.base, 3, 40, { u: R.id }); it.id = true; const s = BASE[R.base].s; G.P.eq[s === 'ring' ? 'ring1' : s] = it; calc(G.P); return [R.g, G.P.mhp, JSON.stringify(G.P.gfx), G.P.crit, G.P.skb.join('')]; }, ungrail() { for (const k in G.P.eq) if (G.P.eq[k] && G.P.eq[k].u && GRK[G.P.eq[k].u]) delete G.P.eq[k]; calc(G.P); }, grailDrop, synS, hz: () => HZ.length, twPrize, twMods, cx: () => codexHtml(''), amb: () => AMBS && { ch: AMBS.ch, step: AMBS.step, fight: AMBS.fight, boss: AMBS.boss }, calc, cast: castSkill, demo: () => ({ DEMO, lock: [3, 4, 7].map(demoLock) }), jrDie, jrNow, jr: () => JR, skLv, shotMode, brand: v => (PCB.s = v || null), pvStat, itemCard: (it) => itemCard(it, G.P) };
    return { open }; },
};
})();
