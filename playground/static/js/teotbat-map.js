/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 지도(타일 표 + 물건 자리 + 화면 모서리 표). 그림도 규칙도 없다: 어디에 무엇이 있는지만 적는다.
   장터 한 칸 = 24픽셀, 48×40칸(1152×960). 한 화면 = PC 640×360, 휴대폰 세로 390×844. 밭 지도(farmPc 800×450, farmPhone 440×940)는 그림 배치를 그대로 쓰므로 teotbat-skin.js 에 있다. 물건 x·y 는 발밑 가운데(그림이 바닥에 닿는 점).
   타일 글자
    g 풀밭  l 들(냉이 나는 마른 풀)  m 뒷산  k 물가 풀  w 개울(못 지나감)  B 가로 다리  b 세로 다리
    y 마당 흙  s 텃밭 둘레 흙  r 흙길  p 오솔길  t 갈아 둔 이웃 밭  h 보리밭  c 장터 돌바닥  d 장터 흙바닥 */
(function(){
'use strict';
const MARKET_PC=[
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'gggggggggggggggggggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggggggggggggggggggg',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  'gggggggggggggggggggggggggggggggggggggggggggggggg'];
const MARKET_PHONE=[
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  'gggggggggggggggggggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggggggggggggggggggg',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'dddddddddddddddddddddddddddddddddddddddddddddddd',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'cccccccccccccccccccccccccccccccccccccccccccccccc',
  'dddddddddddddddddddddddppddddddddddddddddddddddd',
  'kkkkkkkkkkkkkkkkkkkkkkkppkkkkkkkkkkkkkkkkkkkkkkk',
  'wwwwwwwwwwwwwwwwwwwwwwwbbwwwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwwwwbbwwwwwwwwwwwwwwwwwwwwwww',
  'kkkkkkkkkkkkkkkkkkkkkkkppkkkkkkkkkkkkkkkkkkkkkkk',
  'gggggggggggggggggggggggppggggggggggggggggggggggg',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'tttttttttttttttttttttttttttttttttttttttttttttttt',
  'tttttttttttttttttttttttttttttttttttttttttttttttt'];
// 물건: [이름, x, y, 옵션]. solid:[왼쪽, 위, 오른쪽, 아래] = 못 지나가는 네모(발 기준 상대 좌표)
const O=(n,x,y,o)=>Object.assign({n,x,y},o||{});
const PINE={k:'pine',solid:[-6,-8,6,0]},BARE={k:'bare',solid:[-6,-8,6,0]},PLUM={k:'plum',solid:[-6,-8,6,0]},HOUSE=[-88,-120,88,-2],STACK={solid:[-18,-12,18,0]};
// ── 장터: 화면 모양마다 배치 표가 다르다(후보 그림의 장터 화면과 같은 자리). TC = 우리 좌판 가운데, TY = 좌판 차양 꼭대기, 손님 발 = TY+188
const TC=576;
function mkMarket(name,rows,TY,p){const F=TY+188;return Object.assign({name,rows,tc:TC,ty:TY,
 counter:{x:TC+72,y:F,gap:48},k:2.4,                                // 줄: 맨 앞 손님 x, 간격. 옛 화면(칸 20픽셀)의 2.4배 → 걷는 시간은 그대로
 front:[{x:TC-36,y:TY+92},{x:TC+18,y:TY+92}],back:{x:TC+72,y:TY+92},coin:{x:TC-84,y:TY+92},me:{x:TC-8,y:TY+82},
 share:[{x:TC-60,y:F-4},{x:TC+36,y:F-4}],stall:{x:TC,y:TY+133,w:214}},p,{obj:p.obj.map(([n,x,y,o])=>O(n,TC+x,TY+y,o))})}
const SH=(w,k)=>({w,k});
const marketPc=mkMarket('market',MARKET_PC,384,{focus:{x:TC+16,y:480},boss:{x:TC+190,y:462},lanes:[384+238,384+254,384+268],back_lanes:[384+62],
 sellers:[{x:TC-240,y:384+30,who:'v5'},{x:TC-136,y:384+26,who:'v6'},{x:TC+292,y:384+152,who:'v7'},{x:TC-404,y:384+30,who:'v8'},{x:TC-250,y:384+336,who:'v3'},{x:TC-90,y:384+336,who:'v6'},{x:TC+70,y:384+336,who:'v8'},{x:TC+230,y:384+336,who:'v5'}],
 obj:[['shop',-330,34,SH(88,1)],['shop',-222,34,SH(80,0)],['shop',-34,34,SH(86,3)],['gukbap',222,38,{w:100}],['shop',434,34,SH(90,2)],['tree',84,20,{k:'pine'}],['tree',-126,14,{k:'pine'}],['shop',-506,34,SH(80,2)],
  ['pot',146,76],['stall',-240,62,{c:'orange',g:'fish'}],['stall',-136,58,{c:'blue',g:'puff'}],['stall',292,184,{c:'blue',g:'fruit'}],['stall',-404,62,{c:'blue',g:'herb'}],['stall',420,120,{c:'orange',g:'puff'}],
  ['tree',-272,206,{k:'plum'}],['crates',-190,82],['jarsS',214,200],['handcart',-226,226],['well',-360,220],['jarsS',324,92],['crates',340,196],['bench',470,214],
  ['rug',0,198,{w:240,h:46}],['pole',-300,40,{wire:380}],['pole',80,40,{wire:380}],['pole',460,40,{wire:380}],
  ['mat',-250,342,{g:0}],['mat',-90,342,{g:1}],['mat',70,342,{g:2}],['mat',230,342,{g:3}],['mat',390,342,{g:4}],['mat',-410,342,{g:2}],
  ['neighbor',-420,-90,{v:1}],['neighbor',-170,-96,{v:2}],['neighbor',90,-96,{}],['neighbor',330,-92,{v:1}],['tree',-290,-70,{k:'pine'}],['tree',-40,-60,{k:'bare'}],['tree',210,-70,{k:'pine'}],['tree',480,-60,{k:'pine'}],['tree',-300,-190,{k:'pine'}],['tree',-60,-180,{k:'pine'}],['tree',160,-200,{k:'pine'}],['tree',400,-190,{k:'pine'}],
  ['tree',-330,470,{k:'bare'}],['tree',320,470,{k:'pine'}]]});
const marketPhone=mkMarket('marketP',MARKET_PHONE,456,{focus:{x:TC,y:506},boss:{x:TC-2,y:456-124},lanes:[456+244,456+258,456+272],back_lanes:[456-84,456-68],
 sellers:[{x:TC-143,y:456-176,who:'v5'},{x:TC+146,y:456-36,who:'v6'},{x:TC-146,y:456-20,who:'v7'},{x:TC-120,y:456+318,who:'v3'},{x:TC+122,y:456+318,who:'v8'}],
 obj:[['shop',-150,-204,SH(84,0)],['shop',-340,-204,SH(90,1)],['gukbap',78,-160,{w:100}],['shop',290,-204,SH(90,2)],['pot',-48,-118],['stall',-143,-144,{c:'orange',g:'fish'}],['stall',146,-4,{c:'blue',g:'puff'}],['stall',-146,12,{c:'blue',g:'fruit'}],['stall',300,-4,{c:'orange',g:'herb'}],['stall',-300,12,{c:'orange',g:'puff'}],
  ['jarsS',176,-150],['crates',-60,-28],['crates',62,-24],['tree',-176,196,{k:'plum'}],['tree',176,150,{k:'bare'}],['well',160,214],['handcart',-150,226],['jarsS',150,40],
  ['rug',0,198,{w:240,h:46}],['pole',-190,-60,{wire:380}],['pole',190,-60,{wire:380}],['mat',-120,324,{g:0}],['mat',122,324,{g:3}],['mat',290,324,{g:2}],['mat',-290,324,{g:1}],
  ['bench',-60,310],['neighbor',-130,-300,{v:1}],['neighbor',110,-306,{v:2}],['tree',-10,-280,{k:'pine'}],['tree',190,-330,{k:'pine'}],['tree',-180,-380,{k:'pine'}],['tree',20,-390,{k:'pine'}],
  ['tree',-150,408,{k:'bare'}],['tree',150,408,{k:'pine'}],['sign',44,420]]});
// ───────── 화면 모서리 표(장터·밭 공통). 왼쪽 위에서 잰 값, 오른쪽·아래에 붙는 것은 음수
const UI={pc:{day:[8,8],btn:{r:8,y:8,w:26,h:28,gap:3},dock:[8,-8],guests:[-8,-8,132,47,5]},phone:{day:[8,8],btn:{r:8,y:8,w:38,h:36,gap:6},dock:[8,-8],guests:[-8,-8,150,47,5]}};
window.TBMap={T:24,W:48,H:40,marketPc,marketPhone,UI};
})();
