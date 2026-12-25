/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 동전 쓸 곳(3회차 1번): 가게 앞에 걸린 큰 것 셋 + 23일 상차림 재료 셋. 값과 글을 이 한 곳에 모은다. 게임(teotbat.js)은 자리와 때만 안다.
   안 사도 손해가 없다: 이웃 것이 놓이고 아무도 '없다'고 말하지 않는다. 값은 가게 창 안에서만 보인다
   저장 칸 S.buy = {bench|lamp|seat|tofu|oil|tteok: 산 날(1~24), hold: 맡아 둔 큰 것}. profile.js 의 cleanTb 도 같은 모양을 본다(tests/test_teotbat_buy.py)
   그림: 산 것은 화가의 FarmArt3.Props3(props-3.js), 안 샀을 때 나오는 사과 상자·방석은 여기서 간단히 */
(function(root){'use strict';
const BIG=[{id:'bench',n:'긴 의자',p:14,from:8},{id:'lamp',n:'골목 등',p:22,from:13},{id:'seat',n:'할머니 밭의자',p:30,from:8}],
 FOOD=[{id:'tofu',n:'두부',p:3},{id:'oil',n:'들기름',p:4},{id:'tteok',n:'절편',p:5}],ALL=BIG.concat(FOOD);
// 글(이야기 편 줄 모양 그대로)
const LINES={bench:['손: 이제 서서 안 기다려도 되네. 오래 있다 갈게.'],lamp:['*골목이 환하다. 막차 타러 뛰던 지영 씨가 오늘은 걸어간다.'],seat:['할: 이런 걸 뭐 하러 샀냐.','*앉아서 안 일어나신다.'],
 tofu:['손: 두부가 있네! 우리 돌쟁이도 먹겠다. 이제 막 이가 났거든.'],oil:['*들기름 냄새가 난다. 담 너머로 얼굴이 셋 올라온다.'],tteok:['도: 떡이다! 꿀은요? 꿀은 제가 들고 있을게요.'],errand:['정: 읍내 가는 김에 사 올게요. 제 것도 아닌데 신나네요.']};
const of=S=>S&&S.buy||{},has=(S,id)=>!!of(S)[id],int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
function valid(b){return b===undefined||!!b&&typeof b==='object'&&!Array.isArray(b)&&Object.entries(b).every(([k,v])=>k==='hold'?BIG.some(x=>x.id===v):ALL.some(x=>x.id===k)&&int(v,1,24))}
const bigs=S=>BIG.filter(x=>S.day>=x.from||has(S,x.id)),foods=S=>S.day>=18&&S.day<=22?FOOD:[],left=S=>foods(S).filter(x=>!has(S,x.id));
// 산다: 동전이 모자라면 아무 일도 없다
function buy(S,id){const it=ALL.find(x=>x.id===id);if(!it||has(S,id)||S.coins<it.p||!(bigs(S).includes(it)||foods(S).includes(it)))return false;S.coins-=it.p;S.buy=Object.assign({},of(S),{[id]:S.day});if(S.buy.hold===id)delete S.buy.hold;return true}
function hold(S,id){if(has(S,id)||!bigs(S).some(x=>x.id===id))return;const b=Object.assign({},of(S));if(b.hold===id)delete b.hold;else b.hold=id;S.buy=b}

// ───────── 그림
const C={},F1=()=>root.FarmArt,P3=()=>root.FarmArt3&&root.FarmArt3.Props3;
const D={crate:[36,30,(s,{rr,rect},P)=>{s.part(rr(3,5,29,22,2),P.straw,{r:1,base:.55});for(const y of [5,13,21])s.part(rect(3,y,29,5),P.wood,{r:1,base:.66});for(const x of [4,27])s.part(rect(x,5,4,22),P.wood,{r:1,base:.42})}],
 cushion:[40,16,(s,{rr,ell},P)=>{s.part(rr(3,4,33,9,4),P.sky,{r:3,base:.66});for(const x of [11,19,27])s.part(ell(x,8,1.6,1.4),P.white,{r:1,base:.8,line:false})}]};
function art(id){if(C[id])return C[id];const A=F1();if(id==='bench'||id==='seat'){const Q=P3();return Q?C[id]=Q[id](1).cv():null}const d=D[id];if(!A||!d)return null;const s=new A.Px(d[0]+2,d[1]+2);d[2](s,A._,A.P);return C[id]=s.outline().cv()}
function draw(g,id,x,y,k){const c=art(id);if(!c)return;k=k||1;g.drawImage(c,Math.round(x-c.width*k/2),Math.round(y-c.height*k),Math.round(c.width*k),Math.round(c.height*k))}
// 가게 창 그림(높이 44 칸). k 배로 키운다
function shop(g,id,cx,y,k){const Q=P3();if(!Q){if(root.TBDraw&&TBDraw.loadPlaces)TBDraw.loadPlaces();return}const c=C['s'+id]||(C['s'+id]=Q.icon(id).cv());g.drawImage(c,Math.round(cx-c.width*k/2),Math.round(y+(44-c.height)*k/2),Math.round(c.width*k),Math.round(c.height*k))}
// 앉은 사람: 발 자리(x,y)에 맞춘다
function sit(g,who,x,y,o,fl){const A=F1();if(!A||!A.sit||!A.CAST[who])return;const q=A.sit(who,o||{});g.save();g.translate(Math.round(x),Math.round(y));if(fl)g.scale(-1,1);g.drawImage(q.c,-q.cx,-q.foot);g.restore()}
// 보자기 매듭: 맡아 둔 표시
function knot(g,x,y){g.fillStyle='#2b1b2e';g.fillRect(x-10,y-5,20,10);g.fillStyle='#e58aa2';g.fillRect(x-9,y-4,7,8);g.fillRect(x+2,y-4,7,8);g.fillStyle='#c9536f';g.fillRect(x-3,y-3,6,6)}
function glow(g,x,y,r,a){const q=g.createRadialGradient(x,y,2,x,y,r);q.addColorStop(0,'rgba(255,214,130,'+a+')');q.addColorStop(.5,'rgba(255,190,100,'+a*.4+')');q.addColorStop(1,'rgba(255,180,90,0)');g.save();g.globalCompositeOperation='lighter';g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore()}
// 마당에 놓을 것(화가 그림): [{y, draw(g)}]
const farm=(kind,o)=>{const Q=P3();return Q?Q.farm(kind,o):[]},spot=(kind,k)=>P3()?P3().SPOT[kind][k]:null;
root.TBBuy={BIG,FOOD,ALL,LINES,of,has,valid,bigs,foods,left,buy,hold,draw,shop,sit,knot,glow,farm,spot};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TBBuy;
})(typeof window!=='undefined'?window:globalThis);
