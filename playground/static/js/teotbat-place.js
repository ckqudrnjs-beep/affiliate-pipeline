/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 곳(부엌·방·버스 정류장…)·손에 드는 물건·이야기 신호 그림을 ART 에 붙이는 자리.
   그림은 화가의 새그림-3(teotbat-fa-place.js → FarmArt3). 무거워서 게임이 열린 뒤 뒤에서 불러오고, 오기 전엔 어두운 판만 깐다.
   여기서 새로 그린 자리표시: 방(room)·공·앞치마·끈·연필·초대장·단추·장갑·딸기·그림자 둘. 바꾸려면 함수 몸만 바꾼다(그림-목록.md) */
(function(){'use strict';
const ART=window.TBDraw;if(!ART)return;
const me=document.currentScript&&document.currentScript.src,F=()=>window.FarmArt3,C={},once=(k,f)=>C[k]||(C[k]=f());let asked=0;
ART.loadPlaces=function(){if(asked||F())return;asked=1;const s=document.createElement('script');s.src=me?me.replace('teotbat-place','teotbat-fa-place'):'/js/teotbat-fa-place.js';s.async=true;s.onerror=()=>{setTimeout(()=>{asked=0},4000)};s.onload=setup;document.head.appendChild(s)};
let IT={},spr=null,okd=0;   // okd: 여기 그림 준비가 끝났나(화가 그림에 같은 이름의 장면이 있어도 상관없게)
function setup(){const A=F();if(!A||okd)return;okd=1;const J=window.FarmArt2;if(J&&J.CAST)for(const k of ['twiglady','grinder'])if(A.CAST[k]&&!J.CAST[k])J.CAST[k]=A.CAST[k];const {Px,P,Items}=A,{ell,rect,rr,cap,poly,rot,or,vn}=A._;spr=(w,h,f)=>{const s=new Px(w,h);f(s);return s.outline().cv()};
 // 방(첫날 밤): 한지 문·선반·이불. 화가가 그려 주면 이 함수만 바꾼다
 if(!A.SCREENS.room)A.SCREENS.room=(kind,o)=>A.stage(kind,o,Z=>{const {W,H,ph,bg}=Z,fl=ph?560:270,cx=W/2;bg.each((x,y)=>{if(y>=fl){const b=Math.floor((y-fl)/44),e=(y-fl)%44===0||(x+b*37)%110===0;return e?P.must.c[1]:P.straw.c[vn(x/50,y/20,b)>.6?3:2]}if(y>fl-12)return P.wood.c[y===fl-12?3:1];return P.cream.c[vn(x/50,y/40,5)>.56?2:3]});
  for(const x of ph?[14,412]:[92,392,694])bg.part(rect(x,0,14,fl),P.wood,{r:3,base:.5,fn:(a,b)=>vn(a/3,b/24,3)>.62?-.15:0});bg.part(rect(-2,ph?150:48,W+4,12),P.wood,{r:2,base:.5,line:false});
  const dx=ph?60:150,dy=ph?210:74,dw=ph?130:150,dh=ph?210:150;bg.blit(A.paperDoor(dw,dh,1),dx,dy);
  const sh=A.Room.shelf(ph?150:160,[Items.bojagi(0),A.Goods.jar(20,26)].concat(ph?[]:[A.Goods.jar(24,30)]));bg.blit(sh,ph?236:420,ph?240:92);
  // 할머니가 쓰던 것들: 벽의 가족사진·달력·걸어 둔 조끼와 밀짚모자, 반닫이 위에 갠 이불
  bg.blit(spr2(74,54,s=>{s.part(rr(0,0,70,50,2),P.wood,{r:3,base:.55});s.part(rect(5,5,60,40),P.cream,{r:1,base:.9,line:false});s.part(rect(8,8,54,34),P.sky,{r:1,base:.75,line:false});s.part((x,y)=>rect(8,8,54,34)(x,y)&&y>32,P.leaf,{r:1,base:.6,line:false});for(const [x,h,c,b] of [[20,3,P.green,P.silver],[33,6,P.must,P.black],[46,1,P.coral,P.brown]]){s.part(rr(x-6,25+h,13,42-25-h,4),c,{r:2,base:.6});s.part(ell(x,20+h,5.4,5.4),P.skin,{r:2,base:.7});s.part((X,Y)=>ell(x,18+h,6.2,5)(X,Y)&&Y<18+h,b,{r:1,base:.6})}}),ph?326:318,ph?178:92);
  bg.blit(spr2(44,58,s=>{s.part(rr(0,0,40,54,1),P.cream,{r:1,base:.95});s.part(rect(0,0,40,20),P.navy,{r:1,base:.5,line:false});s.part(ell(28,9,4.6,4.6),P.must,{r:1,base:.85,line:false});s.part((x,y)=>y>13&&y<20&&y>18-Math.sin(x/6)*3,P.leaf,{r:1,base:.4,line:false});for(let j=0;j<4;j++)for(let i=0;i<6;i++)s.box(4+i*6,25+j*7,3,2,j===1&&i===2?P.red.c[1]:P.wood.c[3])}),ph?214:334,ph?300:156);
  bg.blit(spr2(ph?84:92,86,s=>{const w=ph?80:88;s.part(rr(0,0,w,7,2),P.wood,{r:2,base:.6});for(const x of [14,w-20])s.part(cap(x,7,x,12,1.6,1.6),P.wood,{r:1,base:.4});s.part(or(rr(4,14,30,46,6),poly([[4,20],[0,48],[8,48]])),P.green,{r:4,base:.5});s.part(poly([[13,13],[25,13],[19,30]]),P.cream,{r:1,base:.8});s.box(18,30,2,28,P.green.c[0]);for(const y of [36,46,55])s.box(21,y,2,2,P.must.c[2]);const h=w-18;s.part(ell(h,30,17,17),P.straw,{r:5,base:.6,fn:(x,y)=>Math.round(Math.hypot(x-h,y-30))%4===0?-.16:0});s.part(ell(h,29,8.6,8.6),P.straw,{r:3,base:.75});s.part((x,y)=>{const d=Math.hypot(x-h,y-29);return d<9.6&&d>7.4},P.red,{r:1,base:.5,line:false})}),ph?40:592,ph?430:104);
  const [cX,cY]=ph?[262,560]:[448,270];
  Z.put(spr2(ph?158:172,104,s=>{const w=ph?154:168;for(const [y,c,x0,w0] of [[0,P.pink,14,w-40],[13,P.sky,10,w-30],[26,P.coral,6,w-20]]){s.part(rr(x0,y,w0,16,7),c,{r:3,base:.6});s.part(rr(x0+w0-26,y+1,22,13,6),P.cream,{r:2,base:.85,line:false})}s.part(rr(0,41,w,58,3),P.wood,{r:4,base:.42,fn:(x,y)=>vn(x/22,y/3,9)>.62?-.12:0});s.part(rect(4,60,w-8,2),P.wood,{r:1,base:.2,line:false});for(const x of [3,w-13])for(const y of [43,89])s.part(rect(x,y,10,8),P.must,{r:1,base:.6});s.part(rr(w/2-11,52,22,24,3),P.must,{r:2,base:.65});s.part(ell(w/2,66,3.4,3.4),P.brown,{r:1,base:.3})}),cX+(ph?77:84),cY+12,100);
  // 방바닥: 반짇고리와 라디오, 돋보기
  Z.put(spr2(46,34,s=>{s.part(ell(21,20,20,11),P.straw,{r:3,base:.5,fn:(x,y)=>(x+y*2)%7<2?-.16:0});s.part(ell(21,15,18,7),P.brown,{r:1,base:.3});for(const [x,y,c] of [[12,12,P.red],[22,10,P.sky],[31,13,P.must]])s.part(ell(x,y,5.4,5.4),c,{r:2,base:.65,fn:(X,Y)=>(X+Y)%4===0?-.15:0})}),ph?330:214,fl+(ph?210:52),30);
  Z.put(spr2(58,42,s=>{s.part(cap(44,14,52,0,.9,.9),P.stone,{r:1});s.part(rr(0,13,54,26,4),P.red,{r:4,base:.5});s.part(ell(15,26,9,9),P.cream,{r:2,base:.7,fn:(x,y)=>(x+y)%3===0?-.3:0});s.part(rr(29,18,20,8,1),P.cream,{r:1,base:.95});s.box(37,19,1,6,P.red.c[1]);for(const x of [33,44])s.part(ell(x,32,3,3),P.must,{r:1,base:.7})}),ph?60:148,fl+(ph?62:40),39);
  Z.put(spr2(170,58,s=>{s.part(rr(0,14,164,38,12),P.sky,{r:5,base:.6});s.part(rr(6,6,52,24,8),P.white,{r:4,base:.8});s.part(rr(54,16,106,32,10),P.coral,{r:5,base:.6});for(let i=0;i<4;i++)s.box(66+i*25,18,3,28,P.cream.c[2])}),ph?250:520,fl+(ph?120:86),50);
  Z.put(A.Room.soban(84),ph?130:300,fl+(ph?150:80),34);Z.put(Items.tornBook?spr2(40,24,s=>{s.part(rr(1,3,34,17,2),P.red,{r:1});s.part(rr(4,5,28,12,1),P.cream,{r:1,base:.9})}):0,ph?130:300,fl+(ph?128:58),14,0);
  Z.who([A.sit('me',{turn:1,mood:'smile'}),A.sit('me',{turn:1,mood:'smile',bob:1})],ph?200:374,fl+(ph?170:98),.7);
  return {shade:.24,mood:'indoor',light(M){M.fill(4.4).edge=2;M.shade(Z.sst,0,0,1);M.lamp(dx+dw/2,dy+dh*.6,150,4,1).glass(dx+5,dy+5,dw-10,dh-10,9.8);M.spot(ph?200:380,fl+60,170,90,3);const wx=dx+(ph?-30:20),wy=fl+8,wh=ph?150:74,ww=dw*1.05;M.each((x,y,v)=>{const b=(y-wy)/wh,a=(x-wx-b*(ph?40:70))/ww;if(b<0||b>1||a<0||a>1)return;return Math.abs((a*4)%1-.5)>.44||Math.abs((b*3)%1-.5)>.45?undefined:v+2.2*(1-b*.5)})}}});
 function spr2(w,h,f){const s=new Px(w,h);f(s);return s.outline()}
 const LO={rglove:k=>spr(60,64,s=>{s.part(rr(14,26,30,30,8),P.coral,{r:4,base:k?.45:.62});for(let i=0;i<4;i++)s.part(cap(18+i*7.4,30,17+i*8,10+(i%3)*3,3.6,3.2),P.coral,{r:2,base:k?.45:.64});s.part(cap(44,40,54,30,3.8,3.2),P.coral,{r:2,base:.6});s.part(rr(12,52,34,8,3),P.coral,{r:2,base:.8});if(k)for(const [x,y] of [[24,38],[34,45],[29,31]]){s.part(ell(x,y,3,2.4),P.white,{r:1,base:.85});s.box(x-1,y-1,1,1,P.sky.c[2])}}),
  tag:k=>spr(50,64,s=>{s.part(poly([[8,4],[40,4],[40,44],[24,60],[8,44]]),P.white,{r:3,base:.82});if(k)for(let i=0;i<13;i++)s.box(9,7+i*3,i%5?6:11,1,P.navy.c[1]);else for(const [x,y,w] of [[14,14,16],[13,20,20],[17,26,11],[14,32,14]])s.part(ell(x+w/2,y,w/2,2.4),P.sky,{r:1,base:.55,line:false})}),
  tub:k=>spr(66,60,s=>{if(k){s.part(ell(32,30,27,22),P.must,{r:4,base:.6});s.part(ell(32,30,22,17),P.cream,{r:2,base:.6});s.part(rot(32,30,15,11,.12),P.white,{r:1,base:.95});for(let i=0;i<4;i++){s.box(20,22+i*5,25,1,P.sky.c[2]);s.box(20+i*8,22,1,16,P.sky.c[2])}for(const [x,y] of [[22,24],[29,25],[37,24],[23,30],[31,30]])s.box(x,y,3,2,P.navy.c[1]);s.box(29,34,12,1,P.red.c[2]);s.box(37,31,2,3,P.red.c[2])}else{s.part(rr(16,20,34,36,5),P.must,{r:4,base:.55});s.part(rr(13,12,40,10,4),P.must,{r:3,base:.75});s.part(rr(20,30,26,14,2),P.cream,{r:1,base:.8});for(const x of [24,30,37])s.part(cap(x,37,x+2,33,1,1),P.wood,{r:1})}})};
 const BJ=k=>spr(92,86,s=>{s.part(rr(8,26,72,52,14),P.pink,{r:6,base:.6});for(const [x,y] of [[22,42],[40,60],[62,46],[30,66],[66,66]])s.part(ell(x,y,3.4,3.4),P.red,{r:1,base:.7,line:false});if(k){s.part(ell(44,36,33,20),P.sky,{r:4,base:.7});s.part(ell(44,34,27,15),P.sky,{r:2,base:.85});s.part(rr(27,27,34,14,2),P.white,{r:1,base:.95});for(const [x,w] of [[32,6],[41,5],[49,7]])s.box(x,33,w,2,P.navy.c[1])}else{s.part(cap(44,30,16,10,7,4),P.pink,{r:3,base:.75});s.part(cap(44,30,78,22,6,3),P.pink,{r:3,base:.7});s.part(cap(44,30,58,4,6,3.4),P.pink,{r:3,base:.8});s.part(cap(42,32,30,46,5,3),P.pink,{r:2,base:.6});s.part(ell(44,30,10,8),P.red,{r:3,base:.6})}});
 IT={rglove_f:()=>LO.rglove(0),rglove_b:()=>LO.rglove(1),tag_f:()=>LO.tag(0),tag_b:()=>LO.tag(1),tub_f:()=>LO.tub(0),tub_b:()=>LO.tub(1),rglove:()=>LO.rglove(0),tag:()=>LO.tag(0),tub:()=>LO.tub(0),carry_rglove:()=>LO.rglove(0),carry_tag:()=>LO.tag(0),carry_tub:()=>LO.tub(0),bojagi_knot:()=>BJ(0),bojagi_lid:()=>BJ(1),
  homi:()=>Items.homi().cv(),hoe:()=>Items.homi().cv(),bojagi:()=>Items.bojagi(0).cv(),paper:()=>Items.note(1).cv(),slip:()=>Items.note(1).cv(),letter:()=>Items.note(1).cv(),slips:()=>Items.note(1).cv(),
  dish:()=>chip(A.dish('namul').cv()),bowl:()=>A.dish('soup').cv(),photo:()=>Items.photo(48,36).cv(),
  ball:()=>spr(40,40,s=>{s.part(ell(19,20,15,15),P.white,{r:5,k:1.6,base:.7});for(const [x,y,r] of [[19,20,4.4],[8,13,3],[30,13,3],[10,30,3],[28,30,3]])s.part(ell(x,y,r,r),P.navy,{r:1,base:.4})}),
  apron:()=>spr(42,44,s=>{s.part(rr(6,12,28,26,4),P.sky,{r:3,base:.6});s.part(cap(8,13,14,3,1.4,1.4),P.sky,{r:1});s.part(cap(32,13,26,3,1.4,1.4),P.sky,{r:1});s.part(rr(12,22,16,11,2),P.cream,{r:1,base:.75})}),
  rope:()=>spr(46,42,s=>{for(let i=0;i<4;i++)s.part((x,y)=>{const d=Math.hypot(x-20,(y-20)*1.2);return d<16-i*3.4&&d>13.4-i*3.4},P.straw,{r:1,base:.5+i*.08});s.part(cap(30,28,42,37,1.8,1.6),P.straw,{r:1})}),
  pencil:()=>spr(46,36,s=>{s.part(cap(9,28,30,12,4,4),P.must,{r:2,base:.65});s.part(poly([[27,8],[35,15],[40,4]]),P.cream,{r:1,base:.75});s.box(37,5,3,3,P.navy.c[0])}),
  invite:()=>spr(46,36,s=>{s.part(rr(3,4,38,26,3),P.cream,{r:2,base:.85});s.part(poly([[3,4],[41,4],[22,20]]),P.pink,{r:1,base:.7});s.part(ell(22,18,4,4),P.red,{r:1})}),
  button:()=>spr(34,34,s=>{s.part(ell(16,16,13,13),P.sky,{r:4,base:.55});s.part(ell(16,16,8.6,8.6),P.sky,{r:1,base:.35});for(const [x,y] of [[12,12],[20,12],[12,20],[20,20]])s.box(x-1,y-1,3,3,P.navy.c[0])}),
  glove:()=>spr(38,42,s=>{s.part(rr(8,16,20,20,6),P.red,{r:3,base:.6});for(let i=0;i<4;i++)s.part(cap(11+i*5,18,11+i*5,8+(i%2)*2,2.6,2.4),P.red,{r:1,base:.65});s.part(cap(29,26,34,20,2.6,2.2),P.red,{r:1});s.part(rr(8,34,20,6,2),P.cream,{r:1})}),
  strawberry:()=>spr(36,38,s=>{s.part(or(ell(17,18,12,9),poly([[6,20],[28,20],[17,34]])),P.red,{r:4,base:.6});for(const [x,y] of [[12,18],[18,22],[23,17],[15,26],[20,29]])s.box(x,y,2,1,P.must.c[3]);s.part(poly([[7,11],[17,4],[27,11],[17,16]]),P.leaf,{r:2,base:.6})}),
  // 불 켜진 창과 거기서 나오는 손(소매 빛깔이 집마다 다르다)
  arm_hall:()=>arm(P.coral),arm_truck:()=>arm(P.navy),arm_jihouse:()=>arm(P.sky),arm_bus:()=>arm(P.lime),
  litwin:()=>spr(164,112,s=>{s.part(rr(2,2,158,104,4),P.wood,{r:3,base:.5});s.part(rect(10,10,142,86),P.must,{r:1,base:.85,line:false,fn:(x,y)=>(x+y*2)%46<3?.2:0});for(const x of [44,116])s.part(rect(x,10,3,86),P.wood,{r:1,base:.4,line:false});s.part(rect(10,52,70,3),P.wood,{r:1,base:.4,line:false});s.part(rect(80,10,36,86),P.brown,{r:1,base:.12,line:false});s.part(rr(0,96,162,10,2),P.wood,{r:2,base:.7})}),
  // 문고리: 집마다 다른 문(한지 문·초록 철문·파란 나무 문)
  door_jiyoung:()=>door(P.must,1),door_mikyung:()=>door(P.leaf,0),door_junho:()=>door(P.sky,2),
  // 창문 손·문고리로 돌아오는 것 열여섯(기획-2판-방식 「점수 올리기 1」)
  candy:()=>spr(42,34,s=>{for(const [x,y,c] of [[13,20,P.red],[27,13,P.must]]){s.part(poly([[x-11,y-5],[x-5,y],[x-11,y+5]]),c,{r:1,base:.75});s.part(poly([[x+11,y-5],[x+5,y],[x+11,y+5]]),c,{r:1,base:.75});s.part(ell(x,y,7,6),c,{r:2,base:.6,fn:a=>(a-x)%5===0?.25:0})}}),
  pop:()=>spr(42,38,s=>{s.part(poly([[8,20],[32,20],[29,34],[11,34]]),P.cream,{r:2,base:.75});for(const [x,y,r] of [[12,17,6],[20,11,7],[29,17,6],[21,18,6]])s.part(ell(x,y,r,r-1),P.straw,{r:2,base:.75})}),
  marble:()=>spr(30,30,s=>{s.part(ell(14,14,11,11),P.sky,{r:4,base:.6});s.part(rot(14,15,7,2.6,.7),P.coral,{r:1,base:.6});s.box(9,8,3,3,P.white.c[3])}),
  mint:()=>spr(38,32,s=>{s.part(ell(18,16,14,10),P.white,{r:3,base:.8});s.part(ell(18,16,5,3.4),P.lime,{r:1,base:.6})}),
  bag:()=>spr(42,34,s=>{s.part(poly([[4,8],[36,8],[36,27],[4,27]]),P.sky,{r:1,base:.75});s.part(poly([[4,8],[36,8],[20,21]]),P.sky,{r:1,base:.55});s.part(poly([[4,27],[16,17],[4,8]]),P.sky,{r:1,base:.85})}),
  box:()=>spr(44,36,s=>{s.part(poly([[6,15],[36,15],[33,32],[9,32]]),P.cream,{r:2,base:.7});s.part(poly([[6,15],[14,6],[28,6],[36,15]]),P.cream,{r:1,base:.9});s.part(poly([[12,14],[17,9],[25,9],[30,14]]),P.brown,{r:1,base:.35})}),
  eggroll:()=>spr(46,34,s=>{s.part(rr(3,16,38,14,3),P.cream,{r:2,base:.7});for(let i=0;i<4;i++){s.part(ell(9+i*9,14,5.6,6),P.must,{r:2,base:.75});s.part(ell(9+i*9,14,2.4,2.6),P.leaf,{r:1,base:.6})}}),
  knot:()=>spr(38,38,s=>{s.part(ell(18,20,13,13),P.coral,{r:4,base:.6});for(const a of [0,1.05,2.1])s.part((x,y)=>{const u=(x-18)*Math.cos(a)+(y-20)*Math.sin(a);return Math.hypot(x-18,y-20)<13&&Math.abs(u)<1.4},P.coral,{r:1,base:.35,line:false});s.part(cap(18,8,24,2,1.6,1.4),P.coral,{r:1})}),
  news:()=>spr(44,36,s=>{s.part(poly([[4,8],[34,4],[38,28],[8,32]]),P.cream,{r:1,base:.7});for(let i=0;i<4;i++)s.box(11,12+i*4,i%2?20:15,1,P.brown.c[1]);for(const [x,y] of [[28,12],[31,20],[14,27],[25,25]])s.box(x,y,2,2,P.sky.c[3])}),
  anchovy:()=>spr(44,34,s=>{for(const [x,y,a] of [[13,12,.3],[27,10,-.25],[16,21,-.2],[29,20,.25],[21,27,.05]]){s.part(rot(x,y,8,2.4,a),P.sky,{r:1,base:.7});s.box(x-6,Math.round(y-1),1,1,P.navy.c[0])}}),
  bristle:()=>spr(34,40,s=>{s.part(cap(17,36,20,4,1.4,.9),P.straw,{r:1,base:.65});s.part(cap(17,30,10,10,1,.8),P.straw,{r:1,base:.5});s.part(rr(12,28,10,4,1),P.red,{r:1})}),
  fish:()=>spr(48,30,s=>{s.part(ell(19,14,15,8),P.must,{r:3,base:.6});s.part(poly([[31,14],[42,5],[42,23]]),P.must,{r:1,base:.45});s.box(9,11,2,2,P.navy.c[0]);s.part(cap(16,9,16,19,.8,.8),P.brown,{r:1,line:false})}),
  screw:()=>spr(30,36,s=>{s.part(rr(6,4,17,7,3),P.sky,{r:2,base:.55});s.box(10,7,9,1,P.navy.c[0]);s.part(poly([[10,11],[19,11],[15,31]]),P.sky,{r:1,base:.65,fn:(x,y)=>(y+(x>>1))%4===0?-.35:0})}),
  stones:()=>spr(52,28,s=>{for(const [x,r] of [[10,8],[25,6],[36,4.4],[44,3]])s.part(ell(x,23-r*.8,r,r*.8),P.silver||P.cream,{r:2,base:.5})}),
  sheet:()=>spr(42,34,s=>{for(let i=0;i<4;i++)s.part(rr(4,24-i*6,32,7,2),P.white,{r:1,base:.65+i*.08});s.box(9,8,8,1,P.white.c[3])}),
  petal:()=>spr(34,34,s=>{for(let i=0;i<5;i++){const a=i*1.257-1.57;s.part(ell(16+Math.cos(a)*7.5,16+Math.sin(a)*7.5,5,5),P.white,{r:2,base:.85})}s.part(ell(16,16,3.6,3.6),P.must,{r:1,base:.65})}),
  // 부탁한 사람을 알아보는 단서(18일)
  lens2:()=>spr(48,38,s=>{for(const [x,y] of [[12,12],[26,25]]){for(const d of [0,14])s.part(ell(x+d,y,5,5),P.sky,{r:1,base:.9,line:false});for(const d of [0,14])s.part((a,b)=>{const q=Math.hypot(a-x-d,b-y);return q<7&&q>4.4},P.brown,{r:1,base:.5});s.part(cap(x+6,y,x+8,y,1,1),P.brown,{r:1})}}),
  rice:()=>spr(46,36,s=>{s.part(ell(20,14,14,8),P.white,{r:3,base:.9});s.part(poly([[4,15],[36,15],[29,31],[11,31]]),P.sky,{r:3,base:.6});s.part(cap(34,4,24,14,1.3,1.1),P.straw,{r:1})}),
  medicine:()=>spr(30,42,s=>{s.part(rr(6,13,17,24,3),P.brown,{r:3,base:.6});s.part(rr(9,5,11,8,2),P.white,{r:1,base:.8});s.part(rr(8,20,13,9,1),P.cream,{r:1,base:.85})}),
  chili:()=>spr(40,42,s=>{s.part(rr(5,8,28,29,4),P.red,{r:4,base:.6});s.part(rr(5,8,28,5,2),P.white,{r:1,base:.8});s.part(rot(18,24,8,3,.6),P.coral,{r:1,base:.85});s.part(cap(24,18,28,15,1.2,1),P.leaf,{r:1})}),
  apron2:()=>spr(48,40,s=>{s.part(poly([[6,6],[38,4],[42,32],[24,36],[4,30]]),P.pink,{r:3,base:.6,fn:(x,y)=>(x+y*2)%9===0?-.2:0});s.part(ell(12,14,6,5),P.straw,{r:2,base:.75});s.part(ell(33,17,6,5),P.straw,{r:2,base:.75})}),
  word:()=>spr(46,40,s=>{s.part(or(rr(3,3,38,24,9),poly([[16,25],[26,25],[18,35]])),P.white,{r:1,base:.9});sprout(s,22,22)})};
 for(const k of ['dallae','bomdong','ssuk'])if(!C['v'+k])C['v'+k]=A.plant(k,3).cv();
 function arm(c){return spr(92,56,s=>{s.part(cap(2,14,44,30,11,9),c,{r:4,base:.6});s.part(cap(40,29,48,32,9.4,9),P.cream,{r:2,base:.75});s.part(ell(60,36,12,9),P.skin||P.cream,{r:3,base:.72});for(const [x,y] of [[78,32],[80,37],[78,42],[73,46]])s.part(cap(66,37,x,y,3.4,3),P.skin||P.cream,{r:1,base:.76});s.part(cap(58,30,66,22,3.4,3),P.skin||P.cream,{r:1,base:.76})})}
 function door(c,k){return spr(96,132,s=>{s.part(rr(2,2,90,126,3),P.wood,{r:3,base:.4});s.part(rect(9,9,76,118),c,{r:2,base:.55,line:false,fn:(x,y)=>k===2&&x%13===0?-.3:vn(x/5,y/30,k+3)>.6?-.08:0});if(k===1){s.part(rect(15,16,64,56),P.cream,{r:1,base:.9,line:false});for(let i=1;i<4;i++)s.part(rect(15+i*16-1,16,2,56),P.wood,{r:1,base:.4,line:false});for(let i=1;i<4;i++)s.part(rect(15,16+i*14-1,64,2),P.wood,{r:1,base:.4,line:false})}else if(k===0){s.part(rr(16,17,62,34,3),c,{r:2,base:.35});s.part(rr(16,84,62,34,3),c,{r:2,base:.35})}else{s.part(rect(9,34,76,6),P.wood,{r:1,base:.6,line:false});s.part(rect(9,100,76,6),P.wood,{r:1,base:.6,line:false})}s.part((x,y)=>{const q=Math.hypot(x-68,y-80);return q<8&&q>4.6},P.must,{r:2,base:.65});s.part(ell(68,72,3.4,3.4),P.must,{r:1,base:.75})})}
 function sprout(s,x,y){s.part(cap(x,y,x,y-7,1.2,1),P.leaf,{r:1});s.part(rot(x-5,y-10,5,2.8,.6),P.leaf,{r:1,base:.6});s.part(rot(x+5,y-10,5,2.8,-.6),P.lime,{r:1,base:.7})}
 C.sprout=spr(26,26,s=>sprout(s,12,20));
 // 도윤이 상추 화분: 여섯째 날 준 모종. pot0(목마름) → pot3(활짝)
 for(let i=0;i<4;i++)C['pot'+i]=spr(44,46,s=>{s.part(poly([[11,28],[33,28],[30,43],[14,43]]),P.clay,{r:2,base:.55});s.part(rr(9,25,26,6,2),P.clay,{r:1,base:.75});s.part(ell(22,27,10,2),P.earth||P.brown,{r:1,base:.4});const n=5+i*2,R=6+i*2.4;for(let k=0;k<n;k++){const a=-Math.PI*(.12+.76*k/(n-1)),dr=i?0:5;s.part(rot(22+Math.cos(a)*R,25+Math.sin(a)*R*.8+dr*Math.abs(Math.cos(a)),5+i*.7,3+i*.6,a+(i?0:Math.cos(a)*.8)),k%2?P.leaf:P.lime,{r:2,base:.6})}if(i)s.part(ell(22,21-i*2,4+i,3+i*.7),P.lime,{r:2,base:.8})})}
// 이 나간 접시: 4일에 건네고 8일에 돌아오는 바로 그 접시(여기 한 곳에서만 그린다)
function chip(c){const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const g=o.getContext('2d');g.drawImage(c,0,0);const x=Math.round(c.width*.79),y=Math.round(c.height*.33);g.clearRect(x,y,7,4);g.clearRect(x+1,y+4,4,2);g.fillStyle='#3d2027';for(const [a,b] of [[-1,0],[-1,1],[0,2],[0,3],[1,4],[1,5],[2,6],[3,6],[4,5],[5,4],[6,3],[6,2]])g.fillRect(x+a,y+b,1,1);g.fillStyle='#f3c24f';g.fillRect(x+2,y+7,2,1);return o}
ART.emptyDish=()=>{const A=F();if(!A)return null;return once('edish',()=>{const {Px,P}=A,s=new Px(52,42);A.bowl(s,25,16,21,8,13,P.white);return chip(s.outline().cv())})};
// 화가의 물건(Props)이 오면 그것부터, 없으면 여기 임시 그림
const PROP=id=>{for(const A of [F(),window.FarmArt]){const f=A&&A.Props&&A.Props[id];if(typeof f==='function')try{const c=f();return c&&c.cv?c.cv():c}catch(e){}}return null};
ART.hasProp=id=>!!PROP(id);
const ALIAS={twig:'twig_0',rglove:'rglove_f',tag:'tag_f',tub:'tub_f'};
ART.itemC=id=>{id=ALIAS[id]||id;if(C['i'+id])return C['i'+id];if(!F())return null;const q=PROP(id);if(q)return C['i'+id]=q;if(IT[id])return C['i'+id]=IT[id]();return null};
// 물건을 가운데 (x,y) 에. k = 배율
ART.item=function(g,id,x,y,k){const c=ART.itemC(id);k=k||1;if(ALIAS[id]){ART.fit(g,id,x,y,54*k,54*k);return}if(c)g.drawImage(c,Math.round(x-c.width*k/2),Math.round(y-c.height*k/2),c.width*k,c.height*k);else if(ART.bundle)ART.bundle(g,id,x-15,y-15,2)};
// 칸에 맞춰 넣기(비율 그대로, 작은 그림은 정수배로 키움)
ART.fit=function(g,id,x,y,w,h){const c=ART.itemC(id);if(!c)return;let k=Math.min(w/c.width,h/c.height);if(k>1)k=Math.max(1,Math.floor(k*2)/2);const sm=g.imageSmoothingEnabled;if(k<1)g.imageSmoothingEnabled=true;g.drawImage(c,Math.round(x-c.width*k/2),Math.round(y-c.height*k/2),Math.round(c.width*k),Math.round(c.height*k));g.imageSmoothingEnabled=sm};
// 화가의 물건을 발(foot)·가운데(cx)에 맞춰. o = 단계 숫자나 옵션. 한 번만 굽는다
ART.prop=function(g,id,o,x,y,k){if(!F())return;const c=once('pp'+id+JSON.stringify(o||0),()=>{const f=F().Props&&F().Props[id];if(!f)return {c:ART.itemC(id)};const s=f(o||undefined);return {c:s.cv(),f:s.foot,x:s.cx}});if(!c.c)return;k=k||1;const sm=g.imageSmoothingEnabled;if(k<1)g.imageSmoothingEnabled=true;g.drawImage(c.c,x-(c.x??c.c.width/2)*k,y-(c.f??c.c.height)*k,c.c.width*k,c.c.height*k);g.imageSmoothingEnabled=sm};
ART.hasPlace=id=>!!(F()&&F().SCREENS[id]);
ART.ready3=()=>F()&&okd?1:0;
ART.spark=function(g,x,y,n){g.fillStyle='#fff7e2';g.fillRect(x-n,y,n*2+1,1);g.fillRect(x,y-n,1,n*2+1);g.fillRect(x-1,y-1,3,3)};
ART.sprout=function(g,x,y,q){const c=C.sprout;if(!c)return;const h=Math.max(1,Math.round(26*Math.min(1,q*2.4)));g.drawImage(c,0,26-h,26,h,Math.round(x-13),Math.round(y-h),26,h)};
ART.herb=k=>C['v'+k]||null;ART.pot=i=>C['pot'+i]||null;
ART.dishC=k=>{const A=F(),n={dallae:'bibim',beomuri:'ssuk',geotjeori:'geot'}[k]||k;return A?once('d'+k,()=>A.dish(n).cv()):null};
// ── 들나물(캐기 전). 발 기준점 가운데
ART.wild=function(g,k,x,y,dx,up){const c=ART.herb(k);if(c)g.drawImage(c,Math.round(x-c.width/2+(dx||0)),Math.round(y-c.height+3-(up||0)))};
// ── 곳 한 장면. 마지막 셋만 들고 있는다. 1초에 열두 번만 새로 그린다
const ST=new Map();let pc=null,pk='',pt=-1;
ART.placeReady=()=>!!(F()&&okd);
function stageOf(id,kind,o){const k=id+kind+JSON.stringify(o||{},(a,b)=>typeof b==='function'?'f':b)+(o&&o.key||'');let s=ST.get(k);if(!s){const A=F();if(o&&o.sn!=null)o=Object.assign({},o,{sil:o.sn?ART.silhouette(o.sn):()=>{}});s=A.SCREENS[id](kind,o||{});ST.set(k,s);if(ST.size>3)ST.delete(ST.keys().next().value)}return [s,k]}
// 일꾼(TBBake)이 있으면 장면은 일꾼이 그려 보낸 한 장을 받아 깐다. 첫 장이 오기 전엔 어두운 판, 오면 스르르 밝아진다
const DIM={phone:[440,940],pc:[800,450]},bk=()=>window.TBBake&&TBBake.on?TBBake:null;let vw=0,vh=0;ART.placeView=(w,h)=>{vw=w;vh=h};
const ask=(b,id,o,t,w,h,phone)=>{const kind=phone?'phone':'pc',[sw,sh]=DIM[kind],q=Math.max(1,w/sw,h/sh),W=Math.ceil(w/q),H=Math.ceil(h/q),key=id+'|'+kind+JSON.stringify(o||{});return {key,W,H,bmp:b.frame(key,id,kind,o||{},t,W,H)}},SEEN={},PV={};
ART.placePrep=(id,o,phone)=>{const b=bk();if(b){if(vw)ask(b,id,o,0,vw,vh,phone);return}if(ART.placeReady())try{stageOf(id,phone?'phone':'pc',o)}catch(e){}};
ART.place=function(g,id,o,t,w,h,phone){const b=bk();if(b){const r=ask(b,id,o,t,w,h,phone);if(!b.bad(r.key)){g.fillStyle='#2b1b2c';g.fillRect(0,0,w,h);const u=PV.id===id&&PV.p===!!phone&&PV.key!==r.key?b.peek(PV.key):null;/* 같은 곳의 다른 모습을 기다리는 동안엔 아까 그림을 그대로 둔다 */if(u)g.drawImage(u,0,0,u.width,u.height,0,0,w,h);if(!r.bmp){delete SEEN[r.key];return !!u}const n=performance.now(),a=Math.min(1,(n-(SEEN[r.key]||(SEEN[r.key]=n-60)))/220),ga=g.globalAlpha;g.globalAlpha=ga*a;g.drawImage(r.bmp,0,0,r.bmp.width,r.bmp.height,0,0,w,h);g.globalAlpha=ga;if(a>=1){PV.id=id;PV.p=!!phone;PV.key=r.key}return true}}
 if(!ART.placeReady()){ART.loadPlaces();g.fillStyle='#2b1b2c';g.fillRect(0,0,w,h);return false}
 const [s,k]=stageOf(id,phone?'phone':'pc',o),q=Math.max(1,w/s.W,h/s.H),W=Math.ceil(w/q),H=Math.ceil(h/q),tt=Math.floor(t*12); ART.placeQ=q;if(!pc)pc=document.createElement('canvas');
 if(pk!==k+W+'x'+H||pt!==tt){if(pc.width!==W||pc.height!==H){pc.width=W;pc.height=H}pk=k+W+'x'+H;pt=tt;const c=pc.getContext('2d');c.setTransform(1,0,0,1,0,0);s.draw(c,t,W,H)}
 g.drawImage(pc,0,0,W,H,0,0,w,h);return true};
// 남의 창 그림자: 접시 하나에 머리 여럿(사람 수 n)
ART.silhouette=n=>(s,w,h,c)=>{const b=h-12;for(let i=0;i<n;i++){const x=w/2+(i-(n-1)/2)*(n>3?26:40),r=n>3?9:11,y=b-34+(i%2)*4;s.each((X,Y,q)=>q&&(Math.hypot(X-x,Y-y)<r||(Y>y+r-4&&Y<b&&Math.abs(X-x)<r*(.7+(Y-y-r)*.03)))?c:undefined)}s.each((X,Y,q)=>q&&Y>b-9&&Y<b-4&&Math.abs(X-w/2)<24?c:undefined)};
// ── 이야기 신호 그림. 없으면 false(소리만)
const CARDS=['tear','photo_old','slip_fall','slip_fit','bojagi','sign_up','cushions','two_shadow','lights','foot_marks'];
ART.cueCard=function(g,id,cx,cy,t,o){const A=F();if(!CARDS.includes(id)||!A||!okd)return false;const I=A.Items,a=Math.min(1,t/.35);g.globalAlpha=a;g.fillStyle='rgba(43,27,44,.62)';g.fillRect(0,0,g.canvas.width,g.canvas.height);const put=(c,x,y,k)=>g.drawImage(c,Math.round(x-c.width*k/2),Math.round(y-c.height*k/2),c.width*k,c.height*k);
 if(id==='tear')put(once('tb0',()=>I.tornBook(0).cv()),cx,cy,1.5);
 else if(id==='slip_fit'){const f=Math.round(Math.max(0,Math.min(1,(t-.8)/1.6))*8)/8;put(once('tb'+f,()=>I.tornBook(f).cv()),cx,cy,1.5)}
 else if(id==='bojagi')put(once('boj',()=>I.bojagi(0).cv()),cx,cy,3);
 else if(id==='photo_old')put(once('oph',()=>I.photo(150,104).cv()),cx,cy,2);
 else if(id==='slip_fall'){const q=Math.min(1,t/.9);put(once('nt',()=>I.note().cv()),cx+Math.sin(q*6)*14*(1-q),cy-90+q*q*90,1)}
 else if(id==='sign_up'){const k=Math.max(0,((o&&o.sign)||1)-1);put(once('sg'+k,()=>I.sign(k).cv()),cx,cy+Math.min(0,-70+t*120),2)}
 else if(id==='cushions'){for(let i=0;i<20;i++)if(t>i*.07)put(once('cu'+i%8,()=>I.cushion(i%8).cv()),cx+(i%5-2)*42,cy+(Math.floor(i/5)-1.5)*28,1)}
 else if(id==='foot_marks'){const c=once('fm',()=>A.Props.foot_marks().cv()),k=Math.min(1,t/1.3);cx=Math.round(cx);cy=Math.round(cy);ART.panel(g,cx-112,cy-40,224,80,'paper');g.fillStyle='#c79a63';g.fillRect(cx-106,cy-34,212,66);g.fillStyle='#b5854f';for(let i=0;i<46;i++)g.fillRect(cx-104+(i*53)%206,cy-32+(i*37)%62,2+i%3,1);g.drawImage(c,0,0,Math.max(1,Math.round(c.width*k)),c.height,Math.round(cx-c.width/2),Math.round(cy-c.height/2),Math.max(1,Math.round(c.width*k)),c.height)}
 else if(id==='two_shadow'){g.fillStyle='#f2a643';g.fillRect(cx-100,cy-60,200,84);g.fillStyle='#f3c24f';g.fillRect(cx-100,cy-60,200,30);g.fillStyle='#7f4b38';g.fillRect(cx-100,cy+24,200,30);g.fillStyle='#3d2027';for(const [x,k] of [[-22,1],[24,.92]]){g.beginPath();g.ellipse(cx+x,cy-6,11*k,12*k,0,0,7);g.fill();g.beginPath();g.ellipse(cx+x,cy+22,17*k,20*k,0,Math.PI,0);g.fill()}}
 else if(id==='lights'){for(let i=0;i<9;i++){const x=cx-104+i*24,y=cy-6+(i*17)%30;g.fillStyle='#34467f';g.fillRect(x-1,y-6,21,6);g.fillStyle='#232c4a';g.fillRect(x,y,19,40);if(t>.3+i*.2){g.fillStyle='#ffd985';g.fillRect(x+5,y+9,8,8)}}}
 g.globalAlpha=1;return true};
})();
