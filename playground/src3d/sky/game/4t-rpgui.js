// 창·메뉴 RPG풍 겉모습(BK 12/6 '보드판이 아닌 RPG에 적합한 디자인'): 어두운 가죽·나무 판 + 금테 + 모서리 징, 보석 단추.
// 예전 밝은 양피지 CSS 뒤에 덧붙여 덮어쓴다(6-ui.js css()). 글 안에 박힌 밝은 배경용 글자색도 여기서 밝게 바꾼다.
const RPG = { ink: '#efe2c4', dim: '#b8a382', gold: '#e8c374', gold2: '#8a6a3a', blue: '#8fd0ff', red: '#ff8f7f', green: '#9fe8a0' };
// 캔버스(화면 위 단추·상태창)에서 쓰는 판 그리기: 어두운 판 + 금테
function rpgPlate(X, Y, w, h, r, hot) { const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(58,44,30,.9)'); g.addColorStop(1, 'rgba(24,18,13,.9)');
  x.fillStyle = g; rr(X, Y, w, h, r); x.fill(); x.strokeStyle = hot ? '#ffd27a' : 'rgba(214,170,96,.85)'; x.lineWidth = hot ? 2 : 1.4; x.stroke();
  x.strokeStyle = 'rgba(255,230,180,.12)'; x.lineWidth = 1; rr(X + 2.5, Y + 2.5, w - 5, h - 5, Math.max(2, r - 2)); x.stroke(); }
function rpgRing(cx, cy, r) { const g = x.createRadialGradient(cx, cy - r * .3, r * .1, cx, cy, r); g.addColorStop(0, 'rgba(70,54,36,.85)'); g.addColorStop(1, 'rgba(22,17,12,.88)');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.strokeStyle = 'rgba(214,170,96,.9)'; x.lineWidth = 1.8; x.stroke(); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, r - 2.5, 0, TAU); x.stroke(); }
const STUD = c => `radial-gradient(circle at 9px 9px,${c} 0 2.6px,#3a2a14 3.4px,transparent 4.2px),radial-gradient(circle at calc(100% - 9px) 9px,${c} 0 2.6px,#3a2a14 3.4px,transparent 4.2px),radial-gradient(circle at 9px calc(100% - 9px),${c} 0 2.6px,#3a2a14 3.4px,transparent 4.2px),radial-gradient(circle at calc(100% - 9px) calc(100% - 9px),${c} 0 2.6px,#3a2a14 3.4px,transparent 4.2px)`;
const RPGCSS = ''
  + '.sk-pn input,.sk-pn textarea,.sk-pn select{background:#15110c!important;color:#efe2c4!important;border:1px solid #8a6a3a!important;border-radius:6px}.sk-pn input::placeholder,.sk-pn textarea::placeholder{color:#8a7a60}'
  + '.sk-pn{background:radial-gradient(ellipse at center,rgba(10,8,6,.35),rgba(10,8,6,.7))}'
  + `.sk-bx{color:${RPG.ink};background:${STUD('#f2cf86')},radial-gradient(ellipse at 50% 0%,rgba(255,200,120,.10),transparent 60%),repeating-linear-gradient(90deg,rgba(255,255,255,.012) 0 2px,rgba(0,0,0,.025) 2px 5px),linear-gradient(#2e2419,#1b1510);border:2px solid #9a7440;border-radius:10px;box-shadow:0 0 0 1px #000,inset 0 0 0 1px rgba(255,215,140,.28),inset 0 0 0 5px #17120d,inset 0 0 0 6px rgba(160,120,64,.55),0 14px 44px rgba(0,0,0,.65);padding:14px 16px}`
  + `.sk-bx h3{color:${RPG.gold};text-align:center;letter-spacing:.05em;text-shadow:0 1px 0 #000,0 0 10px rgba(240,190,90,.25);padding:0 34px 6px;margin:0 0 8px;border-bottom:1px solid;border-image:linear-gradient(90deg,transparent,#c9a25a 20%,#f2d38a 50%,#c9a25a 80%,transparent) 1}`
  + `.sk-bx h3 small{margin-left:6px;letter-spacing:0;font-weight:600;text-shadow:none}.sk-fit>.sk-toast{position:absolute!important;left:16px;right:16px;bottom:12px;margin:0!important;z-index:4;pointer-events:none}.sk-bx h4{color:#e0bb72;letter-spacing:.03em}.sk-bx h4::before{content:"◆ ";color:#a07a3a;font-size:.8em}`
  + `.sk-x{border-radius:50%;background:radial-gradient(circle at 40% 35%,#c4584a,#6a2018);border:1.5px solid #e0b46a;box-shadow:0 2px 0 #000a;color:#ffe8d0;text-shadow:0 1px 0 #000}`
  + `.sk-b{border:1px solid #8a6a3a;background:linear-gradient(#4c3b29,#2c2219);color:${RPG.ink};border-radius:6px;box-shadow:inset 0 1px 0 rgba(255,230,180,.2),inset 0 -2px 0 rgba(0,0,0,.35),0 2px 0 rgba(0,0,0,.55);text-shadow:0 1px 0 #000}`
  + '.sk-b:not(:disabled):hover{border-color:#e0b46a;filter:brightness(1.12)}.sk-b:not(:disabled):active{transform:translateY(1px);box-shadow:inset 0 1px 0 rgba(255,230,180,.15),0 1px 0 rgba(0,0,0,.55)}'
  + '.sk-b.p{background:linear-gradient(#4a8cc4,#22476e);border-color:#a8d4f4;color:#fff}.sk-b.g{background:linear-gradient(#6aa84a,#34601f);border-color:#c4ec94;color:#fff}.sk-b:disabled{opacity:.4;filter:grayscale(.4)}'
  + `.sk-card{background:linear-gradient(rgba(0,0,0,.30),rgba(0,0,0,.22));border:1px solid #5e4a30;border-radius:6px;box-shadow:inset 0 0 0 1px rgba(255,220,160,.05)}.sk-card .m{color:${RPG.dim}}.sk-card .a{color:${RPG.blue}}.sk-card .h{color:#c8b0ff}.sk-card .bad{color:${RPG.red}}.sk-card .st{color:#d0b080}`
  + `.sk-row{border-bottom:1px solid rgba(200,160,100,.16)}.sk-row small{color:${RPG.dim}}`
  // 가방 칸: 어두운 홈 + 등급 빛
  + '.sk-c{background:radial-gradient(circle at 50% 40%,#3a2f24,#16110c);border:1px solid #5e4a30;border-radius:6px;box-shadow:inset 0 2px 6px rgba(0,0,0,.6)}.sk-c.on{outline:2px solid #ffd27a}.sk-c i{color:#fff;text-shadow:0 1px 2px #000}.sk-c b{color:#b89a6a}'
  + '.sk-c.r1{border-color:#4a8ae8;background:radial-gradient(circle at 50% 40%,#22406a,#0e1828);box-shadow:inset 0 0 0 1px #6ab4ff55}.sk-c.r2{border-color:#e0b000;background:radial-gradient(circle at 50% 40%,#5a4410,#1e160a);box-shadow:inset 0 0 0 1px #ffd23a66,0 0 7px #ffd23a66}'
  + '.sk-c.r3{border-color:#f07a2a;background:radial-gradient(circle at 50% 40%,#5a2a10,#1e0e06);box-shadow:inset 0 0 0 1px #ff8a3a66,0 0 8px #ff8a3a88}.sk-c.r4{border-color:#38c05a;background:radial-gradient(circle at 50% 40%,#16502a,#08180e);box-shadow:inset 0 0 0 1px #5ee07a66,0 0 8px #5ee07a88}.sk-c.cu{box-shadow:inset 0 0 0 2px #d0504a}'
  + '.sk-doll{background:radial-gradient(circle at 50% 42%,#3c3024,#15110c);border:1px solid #5e4a30;border-radius:8px}.sk-doll .bd b{color:#f2cf86}.sk-doll .bd canvas{filter:drop-shadow(0 6px 6px rgba(0,0,0,.6))}'
  + '.sk-br,.sk-tn,.sk-cx,.sk-cl,.sk-cdesc{background:rgba(0,0,0,.26);border-color:#5e4a30;color:inherit}.sk-tray{background:rgba(0,0,0,.25);border-color:#6a5434}.sk-tr.on{background:rgba(80,150,210,.25)}'
  + '.sk-s.on{background:rgba(90,160,220,.22);box-shadow:inset 0 0 0 1px #6ab4ff88}.sk-ult{background:rgba(232,176,90,.12);border-color:#c8963a}'
  + '.sk-tn.mx{background:rgba(232,176,90,.22);border-color:#d8a83a}.sk-tn.cap{background:rgba(232,176,90,.12);border-color:#c8963a}.sk-tn.cap.mx{background:linear-gradient(#8a6420,#5a3e10);border-color:#ffd27a}.sk-tn.on{border-color:#6ab4ff}.sk-cx s{color:#ffd23a}.sk-cx.me{border-color:#6ab4ff}'
  + '.sk-hx{background:#6a5434}.sk-hx::before{background:#2a2119}.sk-hx.ctr::before{background:radial-gradient(#5a4428,#2a2119)}.sk-hx.lk{background:#8a7040}.sk-hx.on{background:#4a8cc4}'
  + `.sk-cl.on{border-color:#6ab4ff;box-shadow:0 0 0 3px #6ab4ff44,inset 0 0 18px rgba(106,180,255,.18)}.sk-cl small,.sk-lg{color:${RPG.dim}}`
  + `.sk-title .t{color:${RPG.gold};text-shadow:0 2px 0 #000,0 0 18px rgba(240,190,90,.35)}.sk-title .s{color:#c9b48a}.sk-talk .who{color:${RPG.gold}}.sk-talk .sk-npcf{background:radial-gradient(circle at 50% 40%,#5a4834,#221a12);box-shadow:0 0 0 1.5px #9a7440,0 2px 6px rgba(0,0,0,.5)}`
  + '.sk-pn:has(.sk-talk){background:linear-gradient(transparent 40%,rgba(10,8,6,.45))}.sk-bx.sk-more::after{background:linear-gradient(rgba(27,21,16,0),#1b1510 70%);color:#f2cf86}.sk-toast{border:1px solid #9a7440}'
  // 글 속에 박힌 밝은 바탕용 색 → 어두운 판에서 읽히게
  + '.sk-pn [style*="color:#8a7458"],.sk-pn [style*="color:#a88a5a"],.sk-pn [style*="color:#7a6a58"],.sk-pn [style*="color:#5a4a36"],.sk-pn [style*="color:#7a8aa0"]{color:#b8a382!important}'
  + '.sk-pn [style*="color:#5a3e22"],.sk-pn [style*="color:#3a2e22"]{color:#efe2c4!important}.sk-pn [style*="color:#7a5a32"]{color:#e0bb72!important}.sk-pn [style*="color:#3a7fa8"],.sk-pn [style*="color:#3a5a7a"]{color:#8fd0ff!important}'
  + '.sk-pn [style*="color:#c84a3a"],.sk-pn [style*="color:#d0402a"]{color:#ff8f7f!important}.sk-pn [style*="color:#2e8a3e"],.sk-pn [style*="color:#1f9a36"]{color:#9fe8a0!important}.sk-pn [style*="color:#b0702a"],.sk-pn [style*="color:#b0802a"],.sk-pn [style*="color:#a8803a"]{color:#f0b85a!important}'
  + '.sk-pn [style*="background:#fff6e4"],.sk-pn [style*="background:#fff6dc"],.sk-pn [style*="background:#fff3da"],.sk-pn [style*="background:#fffaf0"],.sk-pn [style*="background:#efe4cc"],.sk-pn [style*="background:#f6eedc"]{background:rgba(232,176,90,.13)!important}';

// 힉스필드 UI 그림 1장(12/6 BK '크레딧 사용해요', 3크레딧): 창 테두리·나무 단추·가방 칸·붉은 보석. 테두리는 border-image(9칸 늘이기), 바깥으로 살짝 내밀어 안쪽 자리를 덜 먹게.
const UIU = n => `url(${IMG}ui_${n}.webp?v=__ASSETV__)`;
const RPGART = ''
  + `.sk-pn{padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) 14px max(14px,env(safe-area-inset-left))}`
  + `.sk-bx{border:36px solid transparent;border-image:${UIU('panel')} 200 / 36px / 12px stretch;background:${UIU('leather')} center/150px repeat,#2a1a14;background-clip:border-box;box-shadow:none;padding:2px 6px;border-radius:0;filter:drop-shadow(0 10px 24px rgba(0,0,0,.55))}`
  + '@media (max-height:560px){.sk-bx{border-width:26px;border-image-width:26px;border-image-outset:12px;padding:0 4px}}'
  + `.sk-x{background:${UIU('gem')} center/contain no-repeat;border:0;box-shadow:none;width:34px;height:34px;color:#fff;font-weight:900;text-shadow:0 1px 2px #000}`
  + `.sk-b:not(.p):not(.g){border:7px solid transparent;border-image:${UIU('btn')} 40 fill / 7px stretch;background:none;box-shadow:none;border-radius:0;padding:2px 8px}`
  + '@media (max-height:560px){.sk-b:not(.p):not(.g){padding:0 6px}}'
  + `.sk-c:not(.r1):not(.r2):not(.r3):not(.r4){background:${UIU('slot')} center/100% 100%;border-color:transparent;box-shadow:none}`
  + '.sk-bx.sk-more::after{background:linear-gradient(rgba(42,26,20,0),#2a1a14 70%);margin:0 -6px -2px}.sk-fit>.sk-toast{left:6px;right:6px;bottom:4px}';
