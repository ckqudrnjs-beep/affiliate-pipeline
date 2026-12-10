/* ---------- run3b 화면 한 벌 (12/8 BK + PC 스팀 시험 평가 둘: '나무 조각 틀은 AI 티 · 하늘길 창은 꾸밈 없는 웹 틀 · 두 말투가 섞임') ----------
   한 가지 말투로: 평평한 짙은 판(따뜻한 석판색) · 강조색 하나(#ffb547) · 1~2px 얇은 테 · 주아 글꼴 크기 차례 · 넉넉한 틈 · 그림자 조금.
   나무 틀·모서리 징·번들거리는 그라데이션·이모지 없음. RPG 창·HUD·하늘길(지도·보상·끝 화면)·말풍선 설명·알림 모두 같은 틀.
   1) 창(DOM) CSS 한 장(#sk-ui9-css) — render 때마다 head 맨 끝으로 옮겨 앞 파일 CSS를 이김.
   2) 캔버스 HUD: 판(rpgPlate·rpgRing)·기술 줄 판자·생명/바람 그릇·키캡·적 깃발·할 일 카드·바닥 이름표·나침반 테를 평평하게.
   3) 보스 체력: 위쪽 띠 전체 너비, 맨 나중에 그려 아무것도 못 덮음. 하늘길 정보 알약은 맨 위 줄(메뉴 단추 왼쪽)로 올려 보스 띠·적 깃발과 안 겹침.
   4) 알림 정리: 업적 알림은 화면 가장자리(PC 왼쪽 위·휴대폰 왼쪽 가운데)로, 안내는 한 번에 하나(처음 안내가 있으면 조작 안내 숨김,
      위 알림·큰 띠·보스 싸움 동안 처음 안내 숨김), 연속 처치 알약은 위 알림이 떠 있는 동안 쉼.
   5) 제목 화면: 회색 덩어리 → 1장 하늘 그림(static/img/sky/sky1.webp) 장면. 스팀판(app://)에선 '설치 없이 무료'를 뺌.
      휴대폰은 '이 직업으로 시작' 옆에 '하늘길 도전'을 나란히(스크롤 없이 보임).
   6) 기술 그림: 칠한 그림(skicons) 대신 평평한 두 빛깔 그림(속성 색 바탕 + 크림색 모양 + 짙은 테, 궁극은 강조색 바탕).
      직업 얼굴: 평평한 바탕 + 짙은 외곽선으로 2D 화면에 붙게.
   7) 하늘길 지도: 철사 그림 → 하늘길(작은 떠 있는 섬 표 · 바람 줄 · 휘어진 바람길). 보상 카드: 유물마다 선 그림 + 등급 테 + '어떻게 엮이나' 한 줄.
   끄개(전/후 비교): __sky.ui9().off = 1 → 다음 render부터 예전 모양(CSS는 html.u9off로 꺼짐). */
const UI9 = { off: 0, bandL0: 10, rel: {} };
const U9A = '#ffb547';
const U9C = { bg: '#211d1a', bg2: '#2a2521', bg3: '#332d28', ln: '#3d3631', ln2: '#564c43', tx: '#ece3d3', dim: '#a6998a' };
/* ---------- 1) 창 CSS ---------- */
const U9S = 'html:not(.u9off) .sk-ov';
const U9CSS = [
  /* 바탕·판 */
  `${U9S} .sk-pn{background:rgba(14,12,10,.52)!important}`,
  `${U9S} .sk-bx{background:${U9C.bg}!important;border:1px solid ${U9C.ln2}!important;border-image:none!important;border-radius:8px!important;box-shadow:0 10px 30px rgba(0,0,0,.35)!important;filter:none!important;color:${U9C.tx};padding:16px 20px!important}`,
  `${U9S} .sk-bx h3{color:${U9C.tx}!important;font-size:20px!important;letter-spacing:.02em!important;text-shadow:none!important;text-align:left!important;padding:0 40px 10px 0!important;margin:0 0 12px!important;border-bottom:1px solid ${U9C.ln}!important;border-image:none!important}`,
  `${U9S} .sk-bx h3 small{color:${U9C.dim}!important;font-size:13px}`,
  `${U9S} .sk-bx h4{color:${U9A}!important;font-size:13px!important;letter-spacing:.04em!important;margin:14px 0 6px!important}${U9S} .sk-bx h4::before{content:none!important}`,
  `${U9S} .sk-x{width:30px!important;height:30px!important;border-radius:6px!important;background:transparent!important;border:1px solid ${U9C.ln2}!important;box-shadow:none!important;color:${U9C.tx}!important;text-shadow:none!important;font-size:15px!important;font-weight:400!important}${U9S} .sk-x:hover{border-color:${U9A}!important;color:${U9A}!important}`,
  /* 단추 */
  `${U9S} .sk-b,${U9S} .sk-b:not(.p):not(.g){background:${U9C.bg3}!important;border:1px solid ${U9C.ln2}!important;border-image:none!important;border-radius:6px!important;box-shadow:none!important;color:${U9C.tx}!important;text-shadow:none!important;padding:6px 12px!important;filter:none!important}`,
  `${U9S} .sk-b:not(:disabled):hover{border-color:${U9A}!important;filter:none!important}${U9S} .sk-b:not(:disabled):active{transform:translateY(1px)}`,
  `${U9S} .sk-b.p{background:${U9A}!important;border-color:${U9A}!important;color:#231707!important}${U9S} .sk-b.p:not(:disabled):hover{background:#ffc46c!important}`,
  `${U9S} .sk-b.g{background:transparent!important;border:1px solid ${U9A}!important;color:${U9A}!important}`,
  `${U9S} .sk-b:disabled{opacity:.4!important;filter:none!important}`,
  `@media (max-height:560px){${U9S} .sk-b,${U9S} .sk-b:not(.p):not(.g){padding:4px 9px!important}${U9S} .sk-bx{padding:10px 12px!important}${U9S} .sk-bx h3{font-size:17px!important;padding-bottom:6px!important;margin-bottom:8px!important}}`,
  /* 칸·카드 */
  `${U9S} .sk-card,${U9S} .sk-kit{background:${U9C.bg2}!important;border:1px solid ${U9C.ln}!important;border-radius:6px!important;box-shadow:none!important}`,
  `${U9S} .sk-pn .sk-kit{color:${U9C.tx}!important}${U9S} .sk-pn .sk-kit .m{color:${U9C.dim}!important}${U9S} .sk-pn .sk-kit [style*="color:#2e8a3e"]{color:#9fe8a0!important}`,
  `${U9S} .sk-card .m{color:${U9C.dim}!important}${U9S} .sk-card .st{color:#c9b693!important}`,
  `${U9S} .sk-row{border-bottom:1px solid ${U9C.ln}!important}`,
  `${U9S} .sk-c{background:${U9C.bg2}!important;border:1px solid ${U9C.ln}!important;border-radius:6px!important;box-shadow:none!important}${U9S} .sk-c.on{outline:2px solid ${U9A}!important;outline-offset:0}`,
  `${U9S} .sk-c.r1{border:2px solid #5b9be6!important}${U9S} .sk-c.r2{border:2px solid #e2bd3a!important}${U9S} .sk-c.r3{border:2px solid #ef8a3a!important}${U9S} .sk-c.r4{border:2px solid #4fbf6a!important}${U9S} .sk-c.cu{box-shadow:inset 0 0 0 2px #d0504a!important}`,
  `${U9S} .sk-c i{text-shadow:0 1px 0 #000!important}`,
  `${U9S} .sk-doll{background:#1b1815!important;border:1px solid ${U9C.ln}!important;border-radius:8px!important}${U9S} .sk-doll .bd canvas{filter:none!important}`,
  `${U9S} .sk-br,${U9S} .sk-tn,${U9S} .sk-cx,${U9S} .sk-cdesc,${U9S} .sk-tray{background:${U9C.bg2}!important;border:1px solid ${U9C.ln}!important;border-radius:6px!important;box-shadow:none!important}`,
  `${U9S} .sk-s.on{background:rgba(255,181,71,.12)!important;box-shadow:inset 0 0 0 1px ${U9A}!important}${U9S} .sk-ult{background:rgba(255,181,71,.08)!important;border:1px solid rgba(255,181,71,.55)!important}`,
  `${U9S} .sk-tn.mx{background:rgba(255,181,71,.16)!important;border-color:${U9A}!important}${U9S} .sk-tn.cap.mx{background:${U9A}!important;color:#231707!important}${U9S} .sk-tn.on,${U9S} .sk-cx.me{border-color:${U9A}!important}`,
  `${U9S} .sk-cl{background:${U9C.bg2}!important;border:1px solid ${U9C.ln}!important;border-radius:8px!important;box-shadow:none!important}${U9S} .sk-cl.on{border:2px solid ${U9A}!important;box-shadow:none!important}${U9S} .sk-cl small{color:${U9C.dim}!important}`,
  `${U9S} .sk-talk .sk-npcf{background:${U9C.bg3}!important;box-shadow:0 0 0 1px ${U9C.ln2}!important;border-radius:8px!important}`,
  `${U9S} .sk-bx.sk-more::after,${U9S} .sk-cm::after{background:linear-gradient(rgba(33,29,26,0),${U9C.bg} 70%)!important;color:${U9A}!important;margin:0 -6px -2px!important}`,
  `${U9S} .sk-toast{background:${U9C.bg3}!important;border:1px solid ${U9C.ln2}!important;border-radius:6px!important;color:${U9C.tx}!important;box-shadow:none!important}`,
  `${U9S} .sk-pn input,${U9S} .sk-pn textarea,${U9S} .sk-pn select{background:#151210!important;border:1px solid ${U9C.ln2}!important;border-radius:6px!important}`,
  `${U9S} .sk-map canvas{border-radius:6px!important}`,
  /* 휴대폰 꽉 찬 창(.sk-fit): 테 두께 1px */
  `@media (max-height:560px){${U9S} .sk-pn .sk-bx,${U9S} .sk-pn .sk-bx.sk-fit{border-width:1px!important;border-image:none!important}}`,
  /* 설명 칸(PC 마우스)·바로 끼기 알약·업적 알림 */
  `${U9S} .sk-pn .pctip{background:${U9C.bg}!important;border:1px solid ${U9C.ln2}!important;border-radius:8px!important;box-shadow:0 8px 20px rgba(0,0,0,.35)!important}`,
  `${U9S} .sk-upchip{background:${U9C.bg}!important;border:1px solid ${U9A}!important;box-shadow:none!important;border-radius:6px!important}${U9S} .sk-upchip i{background:${U9A}!important;border-radius:4px!important}`,
  `${U9S} #r37t{left:16px!important;top:16px!important;bottom:auto!important;transform:translate(-24px,0)!important;background:${U9C.bg}!important;border:1px solid ${U9C.ln2}!important;border-left:3px solid ${U9A}!important;border-radius:6px!important;box-shadow:0 6px 16px rgba(0,0,0,.3)!important;max-width:min(40vw,440px)!important;padding:8px 14px 8px 10px!important;font-size:13px!important}`,
  `${U9S} #r37t.on{transform:translate(0,0)!important}${U9S} #r37t i{font-size:20px!important}${U9S} #r37t b{color:${U9A}!important;font-size:14px!important}${U9S} #r37t small{font-size:12px!important;color:${U9C.dim}!important}`,
  `${U9S}:has(.sk-pn:not([hidden])) #r37t{visibility:hidden!important}`,
  `@media (max-height:560px){${U9S} #r37t{top:auto!important;bottom:150px!important;left:12px!important;max-width:46vw!important;padding:5px 10px 5px 8px!important}${U9S} #r37t b{font-size:12.5px!important}${U9S} #r37t small{font-size:10.5px!important}}`,
  /* 제목 화면 */
  `${U9S} .sk-pn:has(.sk-title){background:linear-gradient(rgba(14,12,10,0) 30%,rgba(14,12,10,.38))!important}`,
  `${U9S} .sk-bx.sk-title{text-align:center;background:rgba(33,29,26,.94)!important}${U9S} .sk-title .t{color:${U9C.tx}!important;text-shadow:none!important;font-size:38px!important;letter-spacing:.04em!important}${U9S} .sk-title .s{color:${U9A}!important;letter-spacing:.12em!important;font-size:13px!important}`,
  `${U9S} .sk-title p{color:${U9C.dim}!important}${U9S} .sk-title .sk-cl canvas{display:block;margin:0 auto}`,
  `${U9S} .sk-title .u9act{display:flex;gap:10px;justify-content:center;align-items:stretch;flex-wrap:wrap;margin:10px 0 0}${U9S} .sk-title .u9act>.sk-b{margin:0!important;padding:9px 18px!important;font-size:15px!important}`,
  `${U9S} .sk-title .rn-entry{background:transparent!important;border:0!important;padding:0!important;margin:0!important;display:flex;gap:10px;align-items:center;flex:0 1 auto;max-width:none!important}`,
  `${U9S} .sk-title .rn-entry .rn-b{background:transparent!important;border:1px solid ${U9A}!important;color:${U9A}!important;border-radius:6px!important;padding:9px 18px!important;font-size:15px!important}${U9S} .sk-title .rn-entry .rn-b.o{border-color:${U9C.ln2}!important;color:${U9C.tx}!important}`,
  `${U9S} .sk-title .rn-entry small{color:${U9C.dim}!important;flex:none!important;text-align:left}`,
  `@media (max-height:560px){${U9S} .sk-title .t{font-size:22px!important}${U9S} .sk-title .s{font-size:11px!important;margin-bottom:2px!important}${U9S} .sk-title .sk-cls{margin:4px 0!important;gap:5px!important}${U9S} .sk-bx.sk-title .sk-cl canvas{width:54px!important;height:58px!important}`
    + `${U9S} .sk-title .u9act{margin-top:4px;gap:8px;flex-wrap:nowrap}${U9S} .sk-title .u9act>.sk-b,${U9S} .sk-title .rn-entry .rn-b{padding:6px 12px!important;font-size:13px!important}${U9S} .sk-title .rn-entry small{display:none}${U9S} .sk-title>p:last-child{display:none}${U9S} .sk-title .sk-cdesc{font-size:11.5px!important;margin:2px 0!important;padding:3px 8px!important}}`,
  /* ---- 하늘길 창: 같은 판·같은 카드 ---- */
  `${U9S} .sk-pn.rnp{background:rgba(14,12,10,.55)!important}`,
  `${U9S} .sk-pn .rn{background:${U9C.bg}!important;border:1px solid ${U9C.ln2}!important;border-radius:8px!important;color:${U9C.tx}!important;box-shadow:0 10px 30px rgba(0,0,0,.35)!important;padding:18px 22px!important}`,
  `${U9S} .sk-pn .rn h2{color:${U9C.tx}!important;font-size:22px!important;font-weight:400!important}${U9S} .sk-pn .rn .rn-sub{color:${U9C.dim}!important}`,
  `${U9S} .sk-pn .rn .rn-b{background:${U9C.bg3}!important;border:1px solid ${U9C.ln2}!important;color:${U9C.tx}!important;border-radius:6px!important;font-weight:400!important}${U9S} .sk-pn .rn .rn-b.a{background:${U9A}!important;border-color:${U9A}!important;color:#231707!important}${U9S} .sk-pn .rn .rn-b:hover{border-color:${U9A}!important}`,
  `${U9S} .sk-pn .rn .rn-card{background:${U9C.bg2}!important;border:1px solid ${U9C.ln}!important;border-radius:8px!important;padding:14px!important;position:relative}${U9S} .sk-pn .rn .rn-card:hover,${U9S} .sk-pn .rn .rn-card:focus{border-color:${U9A}!important}`,
  `${U9S} .sk-pn .rn .rn-card .k{font-weight:400!important;color:${U9A}!important;font-size:12px!important}${U9S} .sk-pn .rn .rn-card b{font-weight:400!important;font-size:18px!important;color:${U9C.tx}!important}${U9S} .sk-pn .rn .rn-card p{color:${U9C.dim}!important;font-size:13.5px!important}`,
  `${U9S} .sk-pn .rn .rn-card .tg{border-color:${U9C.ln2}!important;color:${U9C.tx}!important;font-weight:400!important}`,
  `${U9S} .sk-pn .rn .rn-card.u9r,${U9S} .sk-pn .rn .rn-card.u9s{padding-left:76px!important;min-height:96px}${U9S} .sk-pn .rn .u9ic img{width:44px;height:44px;border-radius:5px;display:block}${U9S} .sk-pn .rn .u9s .u9ic{border:0;background:none;width:48px;height:48px}${U9S} .sk-pn .rn .u9ic{position:absolute;left:14px;top:14px;width:48px;height:48px;border-radius:8px;background:#1b1815;border:2px solid;display:grid;place-items:center}`,
  `${U9S} .sk-pn .rn .u9ic svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}${U9S} .sk-pn .rn .u9ic.t0{color:#d8cdbb;border-color:#6b6055}${U9S} .sk-pn .rn .u9ic.t1{color:#8fc3ef;border-color:#5b9be6}${U9S} .sk-pn .rn .u9ic.t2{color:${U9A};border-color:${U9A}}`,
  `${U9S} .sk-pn .rn .rn-card{display:flex!important;flex-direction:column;align-items:flex-start;justify-content:flex-start}${U9S} .sk-pn .rn .rn-card>*{max-width:100%}${U9S} .sk-pn .rn .u9tr{display:inline;margin-left:8px;font-size:11px;color:${U9C.dim}}${U9S} .sk-pn .rn .u9cb{display:block;margin-top:8px;padding-top:7px;border-top:1px solid ${U9C.ln};font-style:normal;font-size:12.5px;color:#e6c993;line-height:1.4}`,
  `${U9S} .sk-pn .rn .u9li{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:4px;border:1.5px solid;margin-right:6px;vertical-align:-5px}${U9S} .sk-pn .rn .u9li svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`,
  `${U9S} .sk-pn .rn .u9li.t0{color:#d8cdbb;border-color:#6b6055}${U9S} .sk-pn .rn .u9li.t1{color:#8fc3ef;border-color:#5b9be6}${U9S} .sk-pn .rn .u9li.t2{color:${U9A};border-color:${U9A}}`,
  `${U9S} .sk-pn .rn .rn-stat div{background:${U9C.bg2}!important;border:1px solid ${U9C.ln};border-radius:6px!important}${U9S} .sk-pn .rn .rn-stat b{font-weight:400!important;color:${U9C.tx}!important}${U9S} .sk-pn .rn .rn-stat small{color:${U9C.dim}!important}`,
  `${U9S} .sk-pn .rn .rn-side h4{color:${U9A}!important;font-weight:400!important}${U9S} .sk-pn .rn .rn-li div{border-bottom:1px solid ${U9C.ln}!important}${U9S} .sk-pn .rn .rn-li b{font-weight:400!important;color:${U9C.tx}!important}${U9S} .sk-pn .rn .rn-li span{color:${U9C.dim}!important}`,
  `${U9S} .sk-pn .rn .rn-big{font-weight:400!important;font-size:56px!important;color:${U9A}!important}${U9S} .sk-pn .rn .rn-msg{font-weight:400!important}`,
  `${U9S} .sk-pn .rn .rn-map{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)!important}${U9S} .sk-pn .rn svg.u9m{background:#222a30;border:1px solid ${U9C.ln};border-radius:8px}`,
  `${U9S} .sk-pn .rn .rn-leg{color:${U9C.dim}!important}${U9S} .sk-pn .rn .rn-leg span{display:inline-flex;align-items:center;gap:4px}${U9S} .sk-pn .rn .rn-leg svg{width:18px!important;height:18px!important}`,
  `${U9S} .sk-pn .rn svg .av .u9ring{animation:u9pu 1.4s ease-in-out infinite}@keyframes u9pu{50%{opacity:.35}}`,
  `${U9S} .sk-pn .rn.u9end{max-width:720px!important}${U9S} .sk-pn .rn.u9end .rn-stat{grid-template-columns:repeat(3,minmax(0,1fr))!important}`,
  `@media (max-height:460px){${U9S} .sk-pn .rn.u9end .rn-stat{grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:4px!important;margin:4px 0!important}${U9S} .sk-pn .rn.u9end .rn-li div{padding:1px 0!important}${U9S} .sk-pn .rn.u9end .rn-row{margin-top:6px!important}}`,
  `@media (max-height:460px){${U9S} .sk-pn .rn{padding:10px 14px!important}${U9S} .sk-pn .rn h2{font-size:17px!important}${U9S} .sk-pn .rn .rn-card{padding:9px 10px!important}${U9S} .sk-pn .rn .rn-card.u9r,${U9S} .sk-pn .rn .rn-card.u9s{padding-left:56px!important;min-height:0}${U9S} .sk-pn .rn .u9ic img{width:36px;height:36px}${U9S} .sk-pn .rn .u9ic{left:9px;top:9px;width:38px;height:38px}${U9S} .sk-pn .rn .u9ic svg{width:24px;height:24px}`
    + `${U9S} .sk-pn .rn .rn-card b{font-size:15px!important}${U9S} .sk-pn .rn .rn-card p{font-size:12px!important}${U9S} .sk-pn .rn .u9cb{margin-top:4px;padding-top:4px;font-size:11px}${U9S} .sk-pn .rn .rn-big{font-size:34px!important}}`,
  /* ---- 다른 파일 창들(사다리·숙련·기술 칸 등)의 둥근 금빛 테 → 얇은 테 ---- */
  `${U9S} .sk-pn .r37nx,${U9S} .sk-pn .r37row{background:rgba(255,181,71,.08)!important;border:1px solid rgba(255,181,71,.5)!important;border-radius:6px!important}${U9S} .sk-pn .r37c{border-radius:6px!important;border-width:1px!important}${U9S} .sk-pn .r37c.clm{box-shadow:none!important}`,
  `${U9S} .sk-pn .r37rk{background:${U9A}!important;border:0!important;box-shadow:none!important;color:#231707!important}`,
].join('\n');
function u9Css() { if (typeof document === 'undefined') return; let st = document.getElementById('sk-ui9-css'); if (!st) { st = document.createElement('style'); st.id = 'sk-ui9-css'; st.textContent = U9CSS; }
  if (document.head.lastElementChild !== st) document.head.appendChild(st); document.documentElement.classList.toggle('u9off', !!UI9.off); }
{ const f = render; render = function () { const r = f.apply(this, arguments); try { u9Css(); u9Post(); } catch (e) {} return r; }; }
{ const f = openPanel; openPanel = function () { u9Css(); return f.apply(this, arguments); }; }

/* ---------- 2) 캔버스 HUD 판 ---------- */
function u9Box(X, Y, w, h, r, hot, a) { x.fillStyle = `rgba(33,29,26,${a == null ? .9 : a})`; rr(X, Y, w, h, Math.min(r, 6)); x.fill(); x.strokeStyle = hot ? U9A : 'rgba(255,240,220,.16)'; x.lineWidth = hot ? 1.6 : 1; rr(X + .5, Y + .5, w - 1, h - 1, Math.min(r, 6)); x.stroke(); }
{ const f = rpgPlate; rpgPlate = function (X, Y, w, h, r, hot) { if (UI9.off) return f.apply(this, arguments); u9Box(X, Y, w, h, r, hot); }; }
{ const f = rpgRing; rpgRing = function (cx, cy, r) { if (UI9.off) return f.apply(this, arguments); x.fillStyle = 'rgba(33,29,26,.86)'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,240,220,.2)'; x.lineWidth = 1.2; x.stroke(); }; }
{ const f = plank; plank = function (X, Y, w, h, s) { if (UI9.off) return f.apply(this, arguments); u9Box(X, Y, w, h, 6 * s, 0, .78); }; }
/* 생명·바람 그릇: 둥근 그릇 하나, 평평한 물빛 + 윗줄 한 가닥 */
function u9Orb(cx, cy, R, f, s, label, c, c2) { x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fillStyle = 'rgba(24,21,18,.92)'; x.fill(); x.clip();
  const top = cy - R, bot = cy + R, ly = bot - (bot - top) * clamp(f, 0, 1); x.fillStyle = c; x.beginPath(); x.moveTo(cx - R, bot); x.lineTo(cx - R, ly); for (let i = 0; i <= 10; i++) x.lineTo(cx - R + R * 2 * i / 10, ly + Math.sin(G.t * 2.4 + i * .9) * R * .025); x.lineTo(cx + R, bot); x.closePath(); x.fill();
  x.strokeStyle = c2; x.lineWidth = 2 * s; x.beginPath(); for (let i = 0; i <= 10; i++) { const px = cx - R + R * 2 * i / 10, py = ly + Math.sin(G.t * 2.4 + i * .9) * R * .025; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); x.restore();
  x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.strokeStyle = '#120f0d'; x.lineWidth = 2.5 * s; x.stroke(); x.beginPath(); x.arc(cx, cy, R + 1.6 * s, 0, TAU); x.strokeStyle = 'rgba(255,240,220,.22)'; x.lineWidth = 1; x.stroke();
  { x.save(); x.font = `800 ${11.5 * s}px system-ui`; const w = x.measureText(label).width, k = Math.min(1, R * 1.72 / Math.max(1, w)); x.restore(); vesselText(cx, cy + 4 * s * k, label, s * k); } /* 12/9 r45 '1498 / 1498'이 원 밖으로 넘침: 원 너비에 맞춰 줄임 */ }
{ const f = isleVessel; isleVessel = function (cx, cy, R, fr, s, label) { if (UI9.off) return f.apply(this, arguments); u9Orb(cx, cy, R * .8, fr, s, label, '#c8423a', '#ff8a74'); }; }
{ const f = windVessel; windVessel = function (cx, cy, R, fr, s, label) { if (UI9.off) return f.apply(this, arguments); u9Orb(cx, cy, R * .86, fr, s, label, '#2f7ec0', '#8fd0ff'); }; }
{ const f = keycap; keycap = function (X, Y, t, s, hot) { if (UI9.off) return f.apply(this, arguments); x.save(); x.font = `800 ${Math.round(8.5 * s)}px system-ui`; const h = Math.round(12.5 * s), w = Math.max(h, x.measureText(t).width + 7 * s);
    x.fillStyle = hot ? U9A : '#16130f'; rr(X, Y, w, h, 3 * s); x.fill(); x.strokeStyle = hot ? U9A : 'rgba(255,240,220,.3)'; x.lineWidth = 1; x.stroke();
    x.fillStyle = hot ? '#231707' : '#ece3d3'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, X + w / 2, Y + h / 2 + .5); x.restore(); return w; }; }
{ const f = pennant; pennant = function (cx, Y, w, m, k) { if (UI9.off) return f.apply(this, arguments); k = k || 1; const h = 30 * k; u9Box(cx - w / 2, Y, w, h, 6 * k, 0);
    x.font = `800 ${11.5 * k}px system-ui`; x.textAlign = 'center'; x.fillStyle = m.elite ? m.E[1] : m.D.mini ? '#d8a0ff' : U9C.tx; x.fillText(m.D.n + '  ' + lvT(m.lv), cx, Y + 12.5 * k);
    const bw = w - 20 * k; x.fillStyle = '#120f0d'; x.fillRect(cx - bw / 2, Y + 18 * k, bw, 6 * k); x.fillStyle = '#d9483b'; x.fillRect(cx - bw / 2, Y + 18 * k, bw * clamp(m.hp / m.mhp, 0, 1), 6 * k); }; }
{ const f = cloudCard; cloudCard = function (X, Y, w, h) { if (UI9.off) return f.apply(this, arguments); x.fillStyle = 'rgba(33,29,26,.78)'; rr(X, Y, w, h, 6); x.fill(); x.fillStyle = U9A; x.fillRect(X + w - 2, Y + 6, 2, h - 12); }; }
{ const f = ui8Plate; ui8Plate = function (a, txt) { if (UI9.off) return f.apply(this, arguments); const s = txt != null ? txt : a.s, it = a.it, rar = a.eq && it && it.r >= 1, col = it ? itemColor(it) : '#f0e6d2', gem = a.eq && it && it.r >= 2, gw = gem ? 9 : 0, w = a.w + gw, X = a.sx - w / 2, Y = a.ty, h = a.hh;
    x.fillStyle = 'rgba(33,29,26,.9)'; rr(X, Y, w, h, 4); x.fill(); x.strokeStyle = rar ? col : 'rgba(255,240,220,.22)'; x.lineWidth = a.hi ? 1.5 : 1; rr(X + .5, Y + .5, w - 1, h - 1, 4); x.stroke();
    if (gem) { x.fillStyle = col; x.fillRect(X + 4, Y + h / 2 - 2.5, 5, 5); }
    x.textAlign = 'center'; x.fillStyle = rar ? col : '#ece3d3'; x.fillText(s, a.sx + gw / 2, Y + h - 3.5); }; }
/* 나침반 테: 금빛 굵은 테 → 얇은 석판 테 + 북쪽 강조 눈금 */
{ const f = compassWind; compassWind = function () { UI9.mm = 1; return f.apply(this, arguments); }; }
{ const f = minimap; minimap = function (R, T, s) { UI9.mm = 0; const r = f.apply(this, arguments); if (UI9.off || !UI9.mm) return r; const w = 112 * s, ccx = R - w / 2, ccy = T + w / 2, cr = w / 2;
    x.beginPath(); x.arc(ccx, ccy, cr - 2.5 * s, 0, TAU); x.strokeStyle = U9C.bg; x.lineWidth = 6 * s; x.stroke(); x.beginPath(); x.arc(ccx, ccy, cr, 0, TAU); x.strokeStyle = 'rgba(255,240,220,.22)'; x.lineWidth = 1; x.stroke();
    x.fillStyle = U9A; x.beginPath(); x.moveTo(ccx, ccy - cr - 2 * s); x.lineTo(ccx - 4 * s, ccy - cr + 6 * s); x.lineTo(ccx + 4 * s, ccy - cr + 6 * s); x.closePath(); x.fill(); compassWind(ccx, ccy, cr - 12 * s, s); return r; }; }

/* ---------- 3) 보스 체력 띠 + 4) 알림 정리 ---------- */
{ const f = hudStat; hudStat = function () { const r = f.apply(this, arguments); UI9.bandL0 = r; return r; }; }
function u9Boss() { if (!G || !G.P || r27Up() || G.ci && G.ci.who === 'bi') return null; return G.mobs.find(m => m.D.boss && !m.dead && m.st !== 'idle') || G.mobs.find(m => m.D.mini && !m.dead && m.st !== 'idle' && hyp(m.x - G.P.x, m.y - G.P.y) < 10) || null; }
function u9BossBar() { const boss = u9Boss(); UI9.boss = boss; if (!boss || !G.bossBandR) return; const { cw, ch } = lay, s = hudS(cw, ch), k = hudK(cw, ch), touch = TOUCH.on;
  const L = UI9.bandL0 + 16, Rr = cw - SAFE_R() - 10 - 112 * s - 10, Y = 8 + (touch ? 40 : 32) * s + 6, H = 34 * k, w = Rr - L; if (w < 120) return;
  x.save(); x.fillStyle = U9C.bg; rr(L, Y, w, H, 6 * k); x.fill(); x.strokeStyle = 'rgba(255,240,220,.18)'; x.lineWidth = 1; rr(L + .5, Y + .5, w - 1, H - 1, 6 * k); x.stroke();
  const pad = 10 * k, fz = 13 * k, col = boss.D.mini ? '#a06ad8' : '#d9483b', f = clamp(boss.hp / boss.mhp, 0, 1);
  x.font = `800 ${fz}px system-ui`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = U9C.tx; x.fillText(boss.D.n + '  ' + lvT(boss.lv), L + pad, Y + 14 * k);
  x.textAlign = 'right'; x.fillStyle = U9C.dim; x.fillText(Math.ceil(f * 100) + '%', L + w - pad, Y + 14 * k);
  const by = Y + 20 * k, bh = 8 * k; x.fillStyle = '#120f0d'; x.fillRect(L + pad, by, w - pad * 2, bh); x.fillStyle = col; x.fillRect(L + pad, by, (w - pad * 2) * f, bh);
  x.fillStyle = 'rgba(33,29,26,.9)'; for (const q of [.25, .5, .75]) x.fillRect(L + pad + (w - pad * 2) * q - 1, by, 2, bh);
  x.restore(); G.bossBandR = [L, Y + H, L + w]; }
{ const f = hud; hud = function () { const r = f.apply(this, arguments); if (!UI9.off && G && G.P && !G.noHud) { try { u9BossBar(); } catch (e) {} } return r; }; }
/* 하늘길 정보 알약: 맨 위 줄로(예전엔 보스 띠·적 깃발 자리에 겹쳐 그려 가렸음). 휴대폰은 그릇과 메뉴 단추 사이 가운데 */
{ const f = rnHud; rnHud = function () { if (UI9.off || !G || !G.P) return f.apply(this, arguments); const { cw, ch } = lay, s = hudS(cw, ch), k = hudK(cw, ch), touch = TOUCH.on, mb = (touch ? 40 : 32) * s, mw = mb * (touch ? 1.35 : 1.6), mx = cw - SAFE_R() - 10 - 112 * s - 8 - (mw + 4) * 4 - mb - 4;
    const L = touch ? UI9.bandL0 : 0, cx = touch ? (L + mx) / 2 : Math.min(cw / 2, mx / 2 + 20), dy = 8 - (touch ? 50 : 44) * k; x.save(); x.translate(cx - cw / 2, dy); try { return f.apply(this, arguments); } finally { x.restore(); } }; }
/* 안내는 한 번에 하나: 처음 안내(tutDraw)가 뜨면 PC 조작 안내 줄(3레벨까지)은 숨김. 큰 띠·보스·위 알림 동안 처음 안내 숨김 */
const u9MsgOn = () => !!(G && G.msg && G.msg.some(m => m.t < 4.5));
const u9TutOn = () => { const P = G && G.P; return !!(P && P.flags.tut != null && P.flags.tut < 9 && !PANEL && G.Wd && G.Wd.ch === 1); };
{ const f = tutDraw; tutDraw = function () { if (!UI9.off && (G.cut && G.cut.t > .02 || G.ci || u9Boss())) return; return f.apply(this, arguments); }; }
{ const f = pcBar; pcBar = function () { const P = G.P; if (UI9.off || P.lv >= 4 || !u9TutOn()) return f.apply(this, arguments); const lv = P.lv; P.lv = 4; try { return f.apply(this, arguments); } finally { P.lv = lv; } }; }
{ const f = annBusy; annBusy = function () { return f.apply(this, arguments) || !UI9.off && u9MsgOn(); }; }

/* ---------- 5) 제목 화면 ---------- */
{ const f = draw; draw = function () { const r = f.apply(this, arguments); if (UI9.off || G || PANEL !== 'title') return r; const im = skyImg(1); if (!im) return r; const { cw, ch } = lay, sc = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), w = im.naturalWidth * sc, h = im.naturalHeight * sc;
    x.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h); return r; }; }
const u9Sub = () => '7장 · 직업 5개';
{ const f = title; title = function () { const r = f.apply(this, arguments); if (UI9.off) return r; try { u9Css(); const box = panel.querySelector('.sk-title'); if (!box) return r;
    if (!DEMO) { const sb = box.querySelector('.s'); if (sb) sb.textContent = u9Sub(); } /* 스팀판(app://)은 '설치 없이 무료'가 틀린 말 */
    const st = [...box.querySelectorAll('[data-a="start"]')], en = box.querySelector('.rn-entry'); if (st.length) { const row = document.createElement('div'); row.className = 'u9act'; st[0].before(row); st.forEach(b => row.appendChild(b)); if (en) row.appendChild(en); } } catch (e) {} return r; }; }
/* 직업 얼굴: 평평한 바탕 + 짙은 외곽선 */
{ const f = portrait; portrait = function (cls, w) { const c = f.apply(this, arguments); if (UI9.off) return c; const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d');
    const paint = () => { const W = o.width, H = o.height; g.clearRect(0, 0, W, H); g.fillStyle = (CLSC[cls] || '#ffffff') + '2e'; g.beginPath(); g.arc(W / 2, H * .5, W * .42, 0, TAU); g.fill();
      const t = document.createElement('canvas'); t.width = W; t.height = H; const tg = t.getContext('2d'); tg.drawImage(c, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = '#120f0d'; tg.fillRect(0, 0, W, H);
      const d = Math.max(2, W * .025); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.drawImage(t, Math.cos(a) * d, Math.sin(a) * d); } g.drawImage(c, 0, 0); };
    paint(); if (typeof CI_HAS !== 'undefined' && CI_HAS.has(cls) && CI_IM[cls] && !(CI_IM[cls].complete && CI_IM[cls].naturalWidth)) CI_IM[cls].addEventListener('load', () => setTimeout(paint, 0), { once: true });
    o.style.cssText = c.style.cssText; return o; }; }

/* ---------- 6) 기술 그림: 평평한 두 빛깔 ---------- */
const U9IC = {}, U9EL = { phys: '#7a6248', fire: '#a8492a', bolt: '#2f6fa3', wind: '#3f7f55', ult: U9A };
function u9SkIcon(s, cls, orig) { if (!window.U9SKI && typeof r33Icon === 'function' && !(typeof R33 !== 'undefined' && R33.off)) { const r = r33Icon(s, cls); if (r) return r; } const e = typeof r33El === 'function' ? r33El(s, cls) : 'phys', key = cls + '|' + s.id + '|' + e; if (U9IC[key]) return U9IC[key];
  const S = 96, gl = document.createElement('canvas'); gl.width = gl.height = S; const q = gl.getContext('2d');
  /* 예전 선 그림 길(그라데이션 바탕은 투명으로)로 모양만 뽑음 */
  const cl = q.createLinearGradient; q.createLinearGradient = function () { const gr = cl.apply(this, arguments); gr.addColorStop = function () {}; return gr; };
  const sk = IM.skicons, r0 = typeof R33 !== 'undefined' ? R33.off : 0; IM.skicons = null; if (typeof R33 !== 'undefined') R33.off = 1;
  try { orig(q, s, 0, 0, S, cls); } catch (er) {} finally { IM.skicons = sk; if (typeof R33 !== 'undefined') R33.off = r0; }
  const tint = c => { const t = document.createElement('canvas'); t.width = t.height = S; const tg = t.getContext('2d'); tg.drawImage(gl, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = c; tg.fillRect(0, 0, S, S); return t; };
  const ult = e === 'ult', cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  g.fillStyle = U9EL[e] || U9EL.phys; g.beginPath(); rrp(g, 3, 3, S - 6, S - 6, 12); g.fill();
  const dk = tint('#15110e'), fg = tint(ult ? '#231707' : '#f6ecd8'); if (!ult) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.drawImage(dk, Math.cos(a) * 2.5, Math.sin(a) * 2.5); } g.drawImage(fg, 0, 0);
  g.beginPath(); rrp(g, 3, 3, S - 6, S - 6, 12); g.lineWidth = 2; g.strokeStyle = '#15110e'; g.stroke(); return U9IC[key] = cv; }
let U9DSK = null;
/* 12/8 BK '기술 아이콘이??': 평평한 두 빛깔 기호로 바꾸니 r33 그림 아이콘(속성 테·색 몸)보다 밋밋하고 기술이 안 읽힘 → 기술 칸·창은 r33 그림 아이콘으로 되돌림(U9SKI=1이면 평평한 것) */
{ const f = drawSkillIcon; U9DSK = f; drawSkillIcon = function (g, s, X, Y, sz, cls) { if (UI9.off || !s || !window.U9SKI) return f.apply(this, arguments); const c = u9SkIcon(s, s.dual || cls, f); g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(c, X, Y, sz, sz); g.restore(); }; }

/* ---------- 7) 하늘길 지도·보상·끝 화면 ---------- */
/* 유물 선 그림(24칸) · 등급 테(0 흔함 · 1 드묾 · 2 귀함 — 그림 차례만, 놀이 수치 아님) · 엮이는 법 한 줄 */
const U9R = {
  domino: [0, '<circle cx="6" cy="16" r="3"/><circle cx="13" cy="12" r="3"/><circle cx="20" cy="8" r="3"/><path d="M3 21l4-2M10 17l4-2"/>', '밀기 기술로 무리 한가운데를 치면 줄줄이 날아가요'],
  fbolt: [1, '<path d="M14 2L7 13h5l-2 9 8-12h-5l2-8z"/>', '번개 기술 바로 뒤 밀기를 이으면 어디서든 날아가요'],
  wchain: [2, '<rect x="3" y="9" width="8" height="6" rx="3"/><rect x="13" y="9" width="8" height="6" rx="3"/><path d="M10 12h4"/>', '성질이 다른 기술 둘을 번갈아 쓰면 배수가 쌓여요'],
  finisher: [1, '<path d="M4 18c4-1 7-5 8-12M12 6c2 5 5 8 9 9"/><path d="M8 20h8"/>', '평타 세 번째 마무리를 섬 끝 쪽으로 넣어요'],
  purse: [0, '<path d="M7 8h10l2 12H5L7 8z"/><path d="M9 8c0-3 6-3 6 0"/><circle cx="12" cy="14" r="2"/>', '멀리 날릴수록 금화 — 장터에서 더 사요'],
  lowsky: [1, '<path d="M3 15h18M6 19h12"/><path d="M8 11c0-3 3-5 6-4 2-2 5 0 5 2"/>', '어떤 날리기든 길어져 점수 배수와 잘 맞아요'],
  rewind: [1, '<path d="M5 12a7 7 0 1 0 2-5"/><path d="M5 4v4h4"/>', '날린 뒤 바로 기술을 다시 쓰니 연쇄가 이어져요'],
  pullring: [1, '<circle cx="12" cy="12" r="7"/><path d="M12 5v4M12 15v4M5 12h4M15 12h4"/>', '끌기 기술로 띄운 뒤 밀면 섬 가운데서도 날아가요'],
  bstorm: [2, '<path d="M4 12h16M12 4v16"/><circle cx="12" cy="12" r="3"/><path d="M6 6l2 2M16 16l2 2M18 6l-2 2M6 18l2-2"/>', '묶기로 붙잡아 쓰러뜨리면 둘레 적이 섬 끝으로 밀려나요'],
  draft: [0, '<path d="M12 20s-7-4-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 6-7 10-7 10z"/>', '자주 날릴수록 오래 버텨요'],
  sailram: [1, '<path d="M12 3v15M12 4l7 11h-7M5 19h14"/>', '구르기로 무리를 뚫으며 섬 끝으로 밀어요'],
  echo: [2, '<path d="M8 6a8 8 0 0 0 0 12M12 8a5 5 0 0 0 0 8M16 10a2 2 0 0 0 0 4"/>', '성질을 번갈아 쓰는 손에 — 엮기가 잦을수록 커요'],
  eye: [2, '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', '여러 마리를 한 번에 날리면 연쇄가 빨리 쌓여요'],
  glass: [1, '<path d="M8 3h8l-1 8a3 3 0 0 1-6 0L8 3zM12 14v6M8 21h8"/>', '빨리 끝내는 판에 — 구르기를 자주 써요'],
  kite: [0, '<path d="M12 2l6 8-6 8-6-8 6-8z"/><path d="M12 18c0 2-2 3-4 4"/>', '정예를 섬 끝으로 몰아 날리면 점수가 커요'] };
const U9TN = ['흔함', '드묾', '귀함'];
const u9Svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
function u9RelOf(id) { const r = U9R[id]; const R = typeof RNRI !== 'undefined' && RNRI[id]; return r ? { t: R && R.rar != null ? R.rar : r[0], p: r[1], c: r[2] } : { t: R && R.rar != null ? R.rar : 0, p: '<circle cx="12" cy="12" r="7"/>', c: '' }; }
{ const f = rnCard; rnCard = function (o, i, extra) { let h = f.apply(this, arguments); if (UI9.off || !o) return h; if (o.k !== 'relic') return u9CardIc(h, o); if (!o.id) return h; const R = u9RelOf(o.id);
    h = h.replace('class="rn-card', 'class="rn-card u9r').replace('<span class="k">', `<span class="u9ic t${R.t}">${u9Svg(R.p)}</span><span class="k">`);
    return h.replace(/<\/button>$/, `${R.c ? `<em class="u9cb">${rnEsc(R.c)}</em>` : ''}</button>`).replace('</span><b>', `<span class="u9tr">${rnEsc(U9TN[R.t] || '')}</span></span><b>`); }; }
/* 기술·회복 카드에도 같은 평평한 그림 */
const U9GL = { heal: '<path d="M12 20s-7-4-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 6-7 10-7 10z"/>', nat: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3"/>' }; U9GL.pot = U9GL.heal;
function u9CardIc(h, o) { try { const P = G && G.P, s = o.id && P && (skFind(P, o.id) || (SKILLS[P.cls] || []).find(q => q.id === o.id));
    if (s) { const c = u9SkIcon(s, s.dual || P.cls, U9DSK); const src = c.u9url || (c.u9url = c.toDataURL()); return h.replace('class="rn-card', 'class="rn-card u9s').replace('<span class="k">', `<span class="u9ic"><img alt="" src="${src}"></span><span class="k">`); }
    const gl = U9GL[o.k]; if (gl) return h.replace('class="rn-card', 'class="rn-card u9r').replace('<span class="k">', `<span class="u9ic t0">${u9Svg(gl)}</span><span class="k">`); } catch (e) {} return h; }
/* 지도 칸 모양(섬 위에 얹는 작은 흰 그림) */
function u9Glyph(t, cx, cy, r, col) { const st = `fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;
  if (t === 'elite') return `<path ${st} d="M${cx - r} ${cy + r * .7}L${cx + r} ${cy - r * .9}M${cx - r * .2} ${cy - r * .2}l${r * .6} ${r * .6}"/><path ${st} d="M${cx + r} ${cy + r * .7}L${cx - r} ${cy - r * .9}"/>`;
  if (t === 'shop') return `<path ${st} d="M${cx - r * .8} ${cy - r * .2}h${r * 1.6}l-${r * .25} ${r}h-${r * 1.1}z"/><path ${st} d="M${cx - r * .4} ${cy - r * .2}c0-${r * .9} ${r * .8}-${r * .9} ${r * .8} 0"/>`;
  if (t === 'event') return `<path ${st} d="M${cx - r * .45} ${cy - r * .5}a${r * .45} ${r * .45} 0 1 1 ${r * .55} ${r * .45}c-${r * .1} ${r * .1}-${r * .1} ${r * .3}-${r * .1} ${r * .45}"/><circle cx="${cx}" cy="${cy + r * .85}" r="${r * .12}" fill="${col}"/>`;
  if (t === 'well') return `<path ${st} d="M${cx} ${cy - r}c${r * .7} ${r * .8} ${r * .7} ${r * 1.6} 0 ${r * 1.8}c-${r * .7}-${r * .2}-${r * .7}-${r} 0-${r * 1.8}z"/>`;
  if (t === 'boss') return `<path ${st} d="M${cx - r} ${cy + r * .6}V${cy - r * .5}l${r * .5} ${r * .45}L${cx} ${cy - r}l${r * .5} ${r * .55}L${cx + r} ${cy - r * .5}V${cy + r * .6}z"/>`;
  return `<path ${st} d="M${cx + r * .8} ${cy - r * .8}L${cx - r * .35} ${cy + r * .35}M${cx - r * .7} ${cy}l${r * .7} ${r * .7}M${cx - r * .55} ${cy + r * .55}l-${r * .3} ${r * .3}"/>`; }
function u9IsleSvg(cx, cy, r, top, side, stroke) { return `<path d="M${cx - r} ${cy}L${cx - r * .55} ${cy + r * .7}L${cx - r * .2} ${cy + r * .75}L${cx} ${cy + r * 1.35}L${cx + r * .25} ${cy + r * .8}L${cx + r * .62} ${cy + r * .6}L${cx + r} ${cy}Z" fill="${side}"/><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * .42}" fill="${top}" stroke="${stroke}" stroke-width="1.5"/>`; }
{ const f = rnMapSvg; rnMapSvg = function () { if (UI9.off) return f.apply(this, arguments); const S = RN.S, N = rnNodes(), av = new Set(rnAvail().map(n => n.id)), done = new Set(S.path[S.f]), mr = Math.max(4, ...N.map(n => n.r)), W = 320, H = 400;
    const X = n => 34 + n.x * (W - 68), Y = n => H - 40 - n.r * ((H - 90) / mr);
    let bg = ''; for (let i = 0; i < 7; i++) { const y = 26 + i * 56 + (i % 2) * 10, x0 = (i * 53) % 90 - 20; bg += `<path d="M${x0} ${y}q40 -10 80 0t80 0" fill="none" stroke="rgba(214,232,245,.09)" stroke-width="2" stroke-linecap="round"/>`; }
    let e = ''; for (const a of N) for (const j of a.nx) { const b = N[j], on = done.has(a.id) && (done.has(b.id) || av.has(b.id)), go = S.at === a.id && av.has(b.id), mx = (X(a) + X(b)) / 2 + (X(b) - X(a) === 0 ? 10 : 0), my = (Y(a) + Y(b)) / 2;
        e += `<path d="M${X(a)} ${Y(a)}Q${mx + (X(b) > X(a) ? -14 : 14)} ${my} ${X(b)} ${Y(b)}" fill="none" stroke="${go ? U9A : on ? '#b59a72' : 'rgba(236,227,211,.18)'}" stroke-width="${go ? 2.4 : 1.6}" stroke-dasharray="${go ? '6 5' : on ? '0' : '2 5'}" stroke-linecap="round"/>`; }
    let nd = ''; for (const n of N) { const isA = av.has(n.id), isD = done.has(n.id), boss = n.t === 'boss', r = boss ? 26 : 19, cx = X(n), cy = Y(n), top = isA ? '#7fae6f' : isD ? '#5e7356' : '#4a5446', side = isA ? '#8a6a4c' : isD ? '#5c4a3a' : '#3c3530', gc = isA ? '#fffaf0' : isD ? '#d9cbb3' : '#a69b8c';
      nd += `<g ${isA ? `class="av" data-r="go" data-n="${n.id}" style="cursor:pointer"` : ''}>${isA ? `<circle cx="${cx}" cy="${cy}" r="${r + 14}" fill="transparent"/><ellipse class="u9ring" cx="${cx}" cy="${cy}" rx="${r + 6}" ry="${(r + 6) * .5}" fill="none" stroke="${U9A}" stroke-width="2"/>` : ''}${u9IsleSvg(cx, cy, r, top, side, isA ? U9A : 'rgba(0,0,0,.35)')}${u9Glyph(n.t, cx, cy - r * .1, r * .48, gc)}`
        + (isA ? `<text x="${cx}" y="${cy + r + 18}" text-anchor="middle" fill="${U9A}" style="font:13px SkyJua,system-ui,sans-serif">${rnEsc(RNT[n.t])}</text>` : '') + '</g>';
      if (S.at === n.id) nd += `<path d="M${cx} ${cy - r * .4}v-${r + 8}" stroke="${U9C.tx}" stroke-width="1.6"/><path d="M${cx} ${cy - r * .4 - r - 8}l11 4-11 4z" fill="${U9A}"/>`; }
    return `<svg class="u9m" viewBox="0 0 ${W} ${H}" role="img">${bg}${e}${nd}</svg>`; }; }
const u9Leg = () => ['fight', 'elite', 'well', 'shop', 'event', 'boss'].map(t => `<span><svg viewBox="-12 -12 24 24">${u9Glyph(t, 0, 0, 8, U9C.dim)}</svg>${rnEsc(RNT[t])}</span>`).join('');
/* 창 뒤처리: 지도 범례 · 가진 유물 줄에 작은 그림 · 끝 화면 너비 */
function u9Post() { if (UI9.off || typeof PANEL === 'undefined' || PANEL !== 'run' || !panel) return; const U = RN.ui; if (!U) return;
  const lg = panel.querySelector('.rn-leg'); if (lg && !lg.dataset.u9) { lg.dataset.u9 = 1; lg.innerHTML = u9Leg(); }
  const byN = {}; for (const r of RNR) byN[r.n] = r.id;
  panel.querySelectorAll('.rn-li b').forEach(b => { if (b.dataset.u9) return; const id = byN[b.textContent]; if (!id) return; b.dataset.u9 = 1; const R = u9RelOf(id); b.insertAdjacentHTML('afterbegin', `<i class="u9li t${R.t}">${u9Svg(R.p)}</i>`); });
  if (U.k === 'end') { const bx = panel.querySelector('.rn'); if (bx) bx.classList.add('u9end'); } }
{ const f = rnRender; rnRender = function () { const r = f.apply(this, arguments); try { u9Css(); u9Post(); } catch (e) {} return r; }; }

/* 시험 도구 */
{ const f = update; update = function () { if (DEBUG && window.__sky && !window.__sky.ui9) window.__sky.ui9 = () => UI9; return f.apply(this, arguments); }; }
{ const f = title; title = function () { const r = f.apply(this, arguments); if (DEBUG && window.__sky && !window.__sky.ui9) window.__sky.ui9 = () => UI9; return r; }; }
