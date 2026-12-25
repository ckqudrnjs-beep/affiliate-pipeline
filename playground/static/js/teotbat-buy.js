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
// 사면 무엇이 달라지는지 한 줄(가게 창에서만)
const WHY={bench:'장날, 서서 기다리던 어르신들이 앉아 쉬어요',lamp:'밤 골목이 환해져요. 늦은 걸음이 느긋해져요',seat:'툇마루 끝에 할머니 자리가 생겨요',tofu:'한 상 차리는 날, 두부 한 접시가 올라요',oil:'한 상 차리는 날, 나물에 고소한 냄새가 돌아요',tteok:'한 상 차리는 날, 떡 한 접시가 나와요'};
// 돈 모을 목표 하나: 맡아 둔 것(보자기 매듭)이 먼저, 없으면 살 수 있는 것 가운데 가장 가까운 것. 저장된 것에서 셈한다(새 칸 없음)
function goal(S){if(!S||!(S.day>=8))return null;const c=bigs(S).concat(foods(S)).filter(x=>!has(S,x.id)),h=of(S).hold,it=c.find(x=>x.id===h)||c.slice().sort((a,b)=>a.p-b.p)[0];return it?{id:it.id,n:it.n,f:Math.max(0,Math.min(1,(S.coins||0)/it.p))}:null}
const goalSay=q=>q.n+' — '+(q.f>=1?'주머니가 찼다. 장날에 살 수 있다':q.f>=.66?'주머니가 묵직하다':q.f>=.33?'주머니가 반쯤 찼다':'주머니가 아직 가볍다');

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
// 주머니: 찬 만큼 배가 부르고(f 0~1), 다 차면 동전이 입에 보인다. (x,y) = 바닥 가운데
function pouch(g,x,y,f,t){f=Math.max(0,Math.min(1,f||0));const R=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x+a),Math.round(y+b),w,h)},hw=6+Math.round(f*6),bh=12+Math.round(f*8),top=-bh,half=r=>Math.max(3,Math.round(hw*Math.sqrt(Math.max(.2,1-Math.pow(((r+1)/bh-.62)/.62,2)))));
 for(let r=0;r<bh;r+=2){const h=half(r);R('#2b1b2e',-h-1,top+r-1,h*2+2,4)}
 for(let r=0;r<bh;r+=2){const h=half(r);R('#d8452f',-h,top+r,h*2,2);R('#f07a5a',-h+1,top+r,Math.max(1,Math.round(h*.6)),2);R('#a52f22',h-2,top+r,2,2)}R('#a52f22',-half(bh-2)+1,-2,half(bh-2)*2-2,2);
 /* 찬 만큼 배에 동전 자국 */for(let i=0;i<Math.round(f*3);i++)R('#ffb199',-1+i*3-Math.round(f*3),-5-i%2*4,2,2);
 /* 조인 목·끈·주름 */R('#2b1b2e',-4,top-3,8,4);R('#ffd24a',-3,top-2,6,2);R('#2b1b2e',-6,top-8,12,6);R('#d8452f',-5,top-7,10,4);R('#f07a5a',-4,top-7,3,2);R('#a52f22',-1,top-5,1,2);R('#a52f22',2,top-5,1,2);R('#ffd24a',3,top-1,2,5);
 if(f>=1){const b=Math.floor((t||0)*3)%2;R('#2b1b2e',-4,top-14-b,8,7);R('#ffd24a',-3,top-13-b,6,5);R('#fff3b0',-2,top-12-b,2,2);R('#fff3b0',hw+3,top+2+b*2,2,2);R('#fff3b0',-hw-5,top+8-b*2,2,2)}}
// 사기 전·후 작은 그림(가게 창): 왼쪽이 지금, 오른쪽이 사고 난 뒤. (x,y) = 왼쪽 위, 높이 h
function fore(g,id,x,y,h,t){const R=(c,a,b,w,q)=>{g.fillStyle=c;g.fillRect(Math.round(x+a),Math.round(y+b),w,q)},by=y+h-2,arrow=ax=>{R('#6b3a26',ax,h/2-1,8,2);R('#6b3a26',ax+6,h/2-3,2,6);R('#6b3a26',ax+8,h/2-2,2,4)};
 if(id==='bench'){draw(g,'crate',x+13,by,.6);draw(g,'crate',x+35,by,.6);arrow(50);draw(g,'bench',x+92,by,.5);return 126}
 if(id==='seat'){draw(g,'cushion',x+18,by,.8);arrow(40);draw(g,'seat',x+72,by,.62);return 96}
 if(id==='lamp'){R('#2a3768',0,2,34,h-4);R('#46588e',4,h-10,26,2);R('#1c2748',14,6,3,h-14);arrow(40);R('#2a3768',56,2,34,h-4);R('#46588e',60,h-10,26,2);R('#1c2748',70,6,3,h-14);glow(g,x+72,y+8,20,.75+.1*Math.sin((t||0)*3));R('#ffe9a8',69,4,5,5);return 92}
 /* 먹을 것: 빈 접시 → 담긴 접시 */const dish=(ax,full)=>{R('#2b1b2e',ax,h-9,28,6);R('#f4ead6',ax+1,h-8,26,4);R('#cdbfa6',ax+4,h-5,20,1);if(full){const c=id==='tofu'?['#fffaf0','#e6dcc6']:id==='oil'?['#7fae4e','#e9c46a']:['#fdf3f0','#e58aa2'];R('#2b1b2e',ax+6,h-17,16,9);R(c[0],ax+7,h-16,14,8);R(c[1],ax+7,h-11,14,3);R(c[1],ax+13,h-16,2,8)}};dish(0,0);arrow(34);dish(48,1);return 78}
// ───────── 밭의 작은 발견(10~22일, 날마다 하나)과 밤 공책의 '내일 볼 것' 한 줄. 그림만 놓이고, 누르면 한 줄. 안 눌러도 그만이다
// 그림은 다른 물건과 같은 점 크기로 칸(w×h)에 찍고 테두리는 구울 때 두른다. e(x,y,rx,ry,색) 동그라미 · r 네모 · l 줄 · p 점
const leaf2=(q,x,y,s)=>{for(let i=0;i<9;i++){q.r('#3f7d3a',x+s*i,y-Math.round(Math.sin(i/9*2.6)*6),2,3);q.r(i<6?'#8fd05c':'#b9e57a',x+s*i,y-Math.round(Math.sin(i/9*2.6)*6),1,2)}};
const FIND={10:['떡잎 두 장. 심은 적 없는 자리다.',26,20,q=>{q.e(13,18,8,2.6,'#6b4128');q.e(13,17,6,1.6,'#8a5a34');q.r('#5f9f45',12,8,2,10);q.r('#a6dc6c',12,8,1,9);q.e(7,7,5.6,3.4,'#4f963f');q.e(7,6,4.6,2.2,'#8fd05c');q.e(19,6,5.6,3.4,'#4f963f');q.e(19,5,4.6,2.2,'#a6dc6c');q.r('#cdf09a',4,5,4,1);q.r('#cdf09a',17,4,4,1)}],
 11:['참새 발자국이 고랑을 건너갔다.',44,16,q=>{[[4,11],[13,6],[22,11],[31,6],[40,11]].forEach(([x,y])=>{q.l(x,y+3,x,y-2,'#5b3520');q.l(x,y,x-3,y-3,'#5b3520');q.l(x,y,x+3,y-3,'#5b3520');q.p(x+1,y+3,'#c98f58');q.p(x-2,y-3,'#c98f58')})},1],
 12:['개미 줄이 밭둑을 넘어 이사 간다.',46,12,(q,f)=>{for(let i=0;i<5;i++){const x=4+i*9,y=8-(i%2);q.r('#2b1b2e',x-3,y-1,2,2);q.p(x-1,y,'#2b1b2e');q.r('#4a2a2c',x,y-1,3,2);q.p(x+1,y-1,'#8a5a48');q.p(x-3+(i+f)%2,y+1,'#2b1b2e');q.p(x+1-(i+f)%2,y+1,'#2b1b2e');if(i%2){q.r('#fffaf0',x-1,y-4,3,2);q.p(x+1,y-3,'#d8c8a8')}}},1],
 13:['호미 자국에 빗물이 고였다.',38,16,q=>{q.e(19,9,18,6.5,'#6b4128');q.e(19,9,15.5,5,'#3f6fb0');q.e(19,8,14,3.8,'#6fa8e0');q.r('#d8f0ff',10,6,9,1);q.r('#d8f0ff',22,9,5,1);q.r('#a9d4f5',13,10,7,1);q.p(30,4,'#c98f58');q.p(6,12,'#c98f58')},1],
 14:['지렁이가 나왔다. 흙이 좋다는 뜻이다.',32,16,(q,f)=>{q.e(6,13,6,2.4,'#6b4128');for(let i=0;i<24;i++){const y=9-Math.round(Math.sin(i/4+f*1.2)*2.4);q.r('#b85a62',5+i,y,1,4);q.r(i%4===3?'#d8808a':'#f0a4a4',5+i,y,1,2)}q.r('#f7c8c0',11,7,4,1);q.p(27,8,'#2b1b2e')}],
 15:['거미줄에 물방울이 조르르 달렸다.',30,28,q=>{q.r('#6b4128',2,3,2,25);q.r('#8a5a34',2,3,1,25);q.r('#6b4128',26,3,2,25);q.r('#8a5a34',26,3,1,25);const c=[15,13];for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;q.l(c[0],c[1],Math.round(c[0]+Math.cos(a)*11),Math.round(c[1]+Math.sin(a)*10),'#e8e4f0')}for(const R of [4,7,10])for(let i=0;i<8;i++){const a=i*Math.PI/4+.2,b=a+Math.PI/4;q.l(Math.round(c[0]+Math.cos(a)*R),Math.round(c[1]+Math.sin(a)*R*.92),Math.round(c[0]+Math.cos(b)*R),Math.round(c[1]+Math.sin(b)*R*.92),'#cfd8e8')}[[8,17],[13,20],[19,19],[22,14],[11,9],[18,8]].forEach(([x,y])=>{q.r('#8fc4f0',x,y,2,2);q.p(x,y,'#ffffff')})},1],
 16:['까치 깃털 하나. 끝이 파랗다.',30,22,q=>{for(let i=0;i<24;i++){const x=3+i,y=19-Math.round(i*.68),w=i<4?0:Math.round(Math.sin((i-4)/20*2.7)*4.4);if(w){q.r(i>13?'#2f5fa8':'#3a3346',x,y-w,1,w);q.r(i>13?'#6fa8e0':'#fffaf0',x,y+1,1,Math.max(1,w-1))}q.p(x,y,i<8?'#e9dcc0':'#b8b0c4')}q.r('#9fd0ff',20,4,3,1)}],
 17:['민들레가 폈다. 밭에서 제일 먼저 핀 꽃이다.',30,26,q=>{leaf2(q,14,24,-1);leaf2(q,16,24,1);q.r('#5f9f45',14,11,2,13);q.r('#a6dc6c',14,11,1,12);q.e(15,8,7.5,6.2,'#d99a1c');for(let i=0;i<12;i++){const a=i*Math.PI/6;q.r('#ffd24a',Math.round(15+Math.cos(a)*6),Math.round(7+Math.sin(a)*4.6),2,2)}q.e(15,7,4.6,3.6,'#ffe27a');q.e(15,7,2,1.6,'#f0b430');q.r('#fff3b0',12,4,3,1);q.r('#5f9f45',23,17,1,7);q.e(23,15,2.6,2.6,'#ffd24a')}],
 18:['달팽이가 두둑을 오른다. 서두르는 기색이 없다.',32,22,(q,f)=>{q.e(16,19,14,2.4,'#b89a78');q.e(16,18,13,1.8,'#e9d0a8');q.e(25,15,3.4,4,'#e9d0a8');q.l(26,12,27+f,7,'#e9d0a8');q.l(24,12,23+f,7,'#e9d0a8');q.p(27+f,6,'#2b1b2e');q.p(23+f,6,'#2b1b2e');q.e(13,11,8.4,7.6,'#a5602f');q.e(12,10,6.8,6,'#d08a4c');q.e(13,11,4.2,3.8,'#a5602f');q.e(12,10,2.6,2.4,'#e9b070');q.r('#f7d8a0',7,6,4,1)}],
 19:['안개가 잎마다 구슬을 달아 놓았다.',34,22,q=>{leaf2(q,16,20,-1);leaf2(q,18,20,1);for(let i=0;i<11;i++){q.r('#3f7d3a',16,9+i,3,1);q.p(17,9+i,'#8fd05c')}q.e(17,7,3.6,5,'#4f963f');q.e(17,6,2.4,3.6,'#8fd05c');[[7,14],[12,12],[17,4],[23,12],[28,15]].forEach(([x,y])=>{q.e(x,y,2,2,'#8fc4f0');q.r('#ffffff',x-1,y-1,1,1)})}],
 20:['무당벌레 한 마리. 진딧물 잡으러 왔나 보다.',26,20,(q,f)=>{for(let i=0;i<3;i++){q.r('#2b1b2e',5+(i+f)%2,11+i*2,2,1);q.r('#2b1b2e',19-(i+f)%2,11+i*2,2,1)}q.e(13,6,4,3,'#2b1b2e');q.p(11,5,'#ffffff');q.p(15,5,'#ffffff');q.e(13,12,7,6,'#a8281f');q.e(12.5,11,6,4.6,'#e04a35');q.r('#2b1b2e',13,7,1,11);[[9,10],[16,10],[10,14],[16,14]].forEach(([x,y])=>q.r('#2b1b2e',x,y,2,2));q.r('#ff9a80',9,8,3,1);q.l(11,4,9,1,'#2b1b2e');q.l(15,4,17,1,'#2b1b2e')}],
 21:['밭둑에도 제비꽃이 번졌다.',40,24,q=>{[[9,22],[20,23],[31,22]].forEach(([x,y],i)=>{leaf2(q,x-1,y,-1);if(i<2)leaf2(q,x+1,y,1)});[[8,9],[20,6],[31,10]].forEach(([x,y])=>{q.r('#5f9f45',x,y+2,1,12);q.e(x-2,y-2,2.2,2.2,'#7a4fb8');q.e(x+3,y-2,2.2,2.2,'#7a4fb8');q.e(x-2,y+1,2,1.8,'#9b6bd0');q.e(x+3,y+1,2,1.8,'#9b6bd0');q.e(x+.5,y+2,2,2.2,'#b98ae8');q.r('#ffd24a',x,y,2,1);q.p(x-3,y-3,'#d0b0f4')})}],
 22:['흰나비가 밭 위를 돈다. 올해 첫 나비다.',28,22,(q,f)=>{const w=f?3:7;q.e(13-w,7,w,5.4,'#cfc8d8');q.e(15+w,7,w,5.4,'#cfc8d8');q.e(13-w,6,w-1,4.4,'#fffaf0');q.e(15+w,6,w-1,4.4,'#fffaf0');q.e(13-w*.7,14,w*.7,4,'#e4dcec');q.e(15+w*.7,14,w*.7,4,'#e4dcec');if(!f){q.r('#6b6078',3,8,2,2);q.r('#6b6078',24,8,2,2);q.r('#8a8098',2,3,3,1);q.r('#8a8098',24,3,3,1);q.r('#d8cbe4',9,10,1,4);q.r('#d8cbe4',19,10,1,4)}q.r('#4a3a48',13,5,2,12);q.l(13,4,10,1,'#4a3a48');q.l(15,4,18,1,'#4a3a48')}]};
const find=d=>FIND[d]?{t:FIND[d][0],w:FIND[d][1],h:FIND[d][2]}:null,FBK={};
// 한 장 굽기: 점 표에 그린 뒤 바깥 테두리를 한 점 두른다(땅에 눌린 자국 flat 은 테두리 없이)
function findBake(d,f){const k=d+'_'+f;if(FBK[k])return FBK[k];const [,w,h,paint,flat]=FIND[d],W=w+2,H=h+2,a=new Array(W*H).fill(null),p=(x,y,c)=>{x=Math.round(x)+1;y=Math.round(y)+1;if(x>=1&&y>=1&&x<=w&&y<=h)a[y*W+x]=c},
 q={p,r:(c,x,y,rw,rh)=>{for(let j=0;j<rh;j++)for(let i=0;i<rw;i++)p(x+i,y+j,c)},e:(cx,cy,rx,ry,c)=>{for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1.02)p(x,y,c)},l:(x0,y0,x1,y1,c)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)p(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,c)}};
 paint(q,f);const o=a.slice();if(!flat)for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!a[y*W+x]&&((x&&a[y*W+x-1])||(x<W-1&&a[y*W+x+1])||(y&&a[(y-1)*W+x])||(y<H-1&&a[(y+1)*W+x])))o[y*W+x]='#2b1b2e';
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');o.forEach((v,i)=>{if(v){g.fillStyle=v;g.fillRect(i%W,Math.floor(i/W),1,1)}});return FBK[k]=c}
// (x,y) = 바닥 가운데. 가끔 폴짝 뛰고(나비는 날고 개미는 걷는다), seen 전에는 반짝인다
function findDraw(g,d,x,y,t,seen){const f=FIND[d];if(!f)return;const w=f[1],h=f[2],flat=f[4],u=t%2.6,hop=d===22?12+Math.round(Math.abs(Math.sin(t*2.1))*6):!flat&&u<.3?Math.round(Math.sin(u/.3*Math.PI)*3):0,fr=d===22?Math.floor(t*6)%2:d===12||d===20?Math.floor(t*5)%2:Math.floor(t*1.2)%2,dx=d===12?Math.floor(t*4)%9:d===22?Math.round(Math.sin(t*1.3)*8):d===14||d===18||d===20?Math.round(Math.sin(t*.8)*3):0,X=Math.round(x-w/2+dx),Y=Math.round(y-h-hop);
 if(!flat){g.fillStyle='rgba(43,27,46,.25)';g.fillRect(X+4,Math.round(y-1),w-6,3)}g.drawImage(findBake(d,fr),X-1,Y-1);
 if(!seen){const a=Math.floor(t*4)%8,sx=x+[-1,1,0,1][a%4]*(w/2+3),sy=y-h-2+(a%3)*5;if(a<4){g.fillStyle='#fffbe0';g.fillRect(Math.round(sx),Math.round(sy)-3,1,7);g.fillRect(Math.round(sx)-3,Math.round(sy),7,1);g.fillRect(Math.round(sx)-1,Math.round(sy)-1,3,3)}twinkle(g,x,y-h/2,w*.6+10,(t%3)/1.5,t)}}   // 아직 안 본 날은 별이 한 바퀴씩 돈다
// 산 것이 처음 보이는 순간의 반짝임: (x,y) 둘레로 a(0~1) 동안 별이 돈다
function twinkle(g,x,y,r,a,t){if(a<=0||a>=1)return;const n=7;for(let i=0;i<n;i++){const q=i/n*Math.PI*2+t*1.5,R2=r*(.55+.45*Math.sin(a*Math.PI)),sx=Math.round(x+Math.cos(q)*R2),sy=Math.round(y+Math.sin(q)*R2*.55),s=(i+Math.floor(t*6))%3?1:2;g.fillStyle=i%2?'#fff3b0':'#ffffff';g.globalAlpha=Math.min(1,(1-a)*2.2);g.fillRect(sx-s,sy-3*s,2*s,6*s);g.fillRect(sx-3*s,sy-s,6*s,2*s);g.globalAlpha=1}}
// 산 다음 날 아침 마당에서 한 줄
const FIRST={bench:'마당에 긴 의자를 놓았다. 장날엔 좌판 옆으로 간다.',seat:'툇마루 끝에 밭의자를 놓았다. 할머니 자리다.'};
// 밤 공책 '내일 볼 것': 그날 밤에 보이는 것만 적는다(다음 날 밭·장에서 그대로 만난다)
const TOM={1:'내일 아침, 밭이 얼마나 달라졌나 보자.',2:'내일은 첫 장날. 바구니를 내놓았다.',3:'내일은 빈 칸부터 채우자.',4:'들 한쪽에 실 같은 풀이 올라온다.',5:'밭 끝에 납작한 잎 하나. 내일 가 보자.',6:'내일 아침엔 싹부터 들여다보자.',
 7:'내일은 장날. 냉이 찾는 이가 있겠다.',8:'내일 들나물은 또 다른 데 난다.',9:'두둑 옆 흙이 볼록하다. 내일 보자.',10:'산에 남은 눈이 내일이면 다 녹겠다.',11:'밭 옆 묵은 고랑이 눈에 밟힌다.',12:'내일은 장날. 하늘이 낮다.',
 13:'비 맞은 밭. 내일은 고랑 물길부터 보자.',14:'처마 밑 거미줄, 내일이면 다 짓겠다.',15:'감나무 눈이 내일쯤 트겠다.',16:'민들레 봉오리, 내일이면 필까.',17:'내일은 장날. 보따리는 묶어 두었다.',18:'공기가 눅눅하다. 내일은 뿌옇겠다.',
 19:'해가 길어졌다. 내일은 밭이 일찍 깬다.',20:'댓돌 틈에 보랏빛. 내일이면 알겠다.',21:'담 밑에 번데기 껍질. 내일은 뭐가 날까.',22:'꽃망울이 내일 아침엔 다 피겠다.',23:'내일은 감자 심는 날.'};
const tom=d=>TOM[d]||'';
// 마당에 놓을 것(화가 그림): [{y, draw(g)}]
const farm=(kind,o)=>{const Q=P3();return Q?Q.farm(kind,o):[]},spot=(kind,k)=>P3()?P3().SPOT[kind][k]:null;
root.TBBuy={BIG,FOOD,ALL,LINES,WHY,of,has,valid,bigs,foods,left,buy,hold,goal,goalSay,find,findDraw,twinkle,FIRST,tom,draw,shop,sit,knot,glow,pouch,fore,farm,spot};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TBBuy;
})(typeof window!=='undefined'?window:globalThis);
