/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 그림·소리 모음.
   그림: 전부 코드로 찍은 픽셀(외부 그림 파일·이모지·AI 그림 없음). 한 팔레트 32색, 작은 캔버스에 미리 그려 두고 정수 배율로 키운다.
   소리: 웹오디오 합성(효과음 + 잔잔한 오음 음계 배경음). 외부 음원 없음. */
(function(){
'use strict';
// ── 팔레트(32색): 겨울 끝 시골 — 흙·짚·기와·장독·비닐 + 봄 연두
const P={ink:'#2a1c16',soilD:'#4a2f1f',soil:'#6e4a30',soilL:'#93673f',wet:'#3a2518',snow:'#f1f3ee',snowS:'#c5cfd0',dry:'#a59a68',
 grass:'#6f9b3d',grassL:'#a5c95a',straw:'#e0bd72',strawD:'#a8823f',roof:'#4c5664',roofL:'#74839a',wood:'#8b5a33',woodL:'#b98149',
 wall:'#eadfc8',jar:'#6a3824',vinyl:'#d6ecf2',leafD:'#2f6a33',leaf:'#4f9a3e',leafL:'#8cc657',skin:'#f2c79e',skinD:'#d0956b',
 red:'#cf4b3c',redD:'#8e2f27',blue:'#3f6fae',navy:'#273b63',white:'#fbf7ec',coin:'#f2c443',purple:'#7d4f93',orange:'#e8823a'};

// ── 작은 픽셀 그림 만들기: 칠하고 나서 빈 칸 중 칠한 칸과 맞닿은 곳에 테두리를 자동으로 두른다
function spr(w,h,paint,ol){const g=new Array(w*h).fill(null);
 const A={w,h,p(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<w&&y<h)g[y*w+x]=c},r(x,y,ww,hh,c){for(let j=0;j<hh;j++)for(let i=0;i<ww;i++)A.p(x+i,y+j,c)},
  get(x,y){return x>=0&&y>=0&&x<w&&y<h?g[y*w+x]:null},clr(x,y){if(x>=0&&y>=0&&x<w&&y<h)g[y*w+x]=null}};
 paint(A);
 if(ol!==false){const oc=ol||P.ink,add=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(g[y*w+x])continue;if(A.get(x-1,y)||A.get(x+1,y)||A.get(x,y-1)||A.get(x,y+1))add.push(y*w+x)}add.forEach(i=>g[i]=oc)}
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 for(let i=0;i<w*h;i++)if(g[i]){x.fillStyle=g[i];x.fillRect(i%w,(i/w)|0,1,1)}return c}
// 결정적인 잡음(같은 자리는 늘 같은 무늬)
function hash(x,y,s){let h=(x*374761393+y*668265263+(s||0)*1442695041)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296}

// ── 사람: o = 겉모습, dir 0 앞 1 뒤 2 옆(오른쪽), fr 0 서기 1·2 걷기, pose ''|'crouch'|'up'|'sit'
function person(o,dir,fr,pose){return spr(14,18,g=>{
 const K=!!o.kid,cr=pose==='crouch'?2:pose==='sit'?3:0,hy=(K?4:1)+cr,by=hy+7,ly=by+(K?3:5)-(cr?Math.min(cr,2):0),W=o.wide?1:0;
 const pants=o.pants,shoe=o.shoe||P.ink,top=o.top,vest=o.vest;
 // 다리
 if(pose==='sit'){g.r(4,ly-1,6,2,pants);g.r(3,ly+1,3,1,shoe);g.r(8,ly+1,3,1,shoe)}
 else if(pose==='crouch'){g.r(3,ly,3,2,pants);g.r(8,ly,3,2,pants);g.r(2,ly+2,3,1,shoe);g.r(9,ly+2,3,1,shoe)}
 else if(dir===2){if(fr===1){g.r(4,ly,2,2,pants);g.r(8,ly,2,2,pants);g.r(4,ly+2,2,1,shoe);g.r(8,ly+2,3,1,shoe)}else{g.r(6,ly,2,2,pants);g.r(6,ly+2,3,1,shoe)}}
 else{const a=fr===1?1:0,b=fr===2?1:0;g.r(4,ly,2,2-a,pants);g.r(4,ly+2-a,2,1,shoe);g.r(8,ly,2,2-b,pants);g.r(8,ly+2-b,2,1,shoe)}
 // 몸통
 const bw=8+W*2,bx=3-W,bh=ly-by;g.r(bx,by,bw,bh,vest||top);
 if(vest&&dir!==1){g.r(6,by,2,bh,top)}
 if(o.flower&&dir!==1)for(let j=0;j<bh;j++)for(let i=0;i<bw;i++)if((i+j*2)%4===0&&!(vest&&(bx+i===6||bx+i===7)))g.p(bx+i,by+j,o.flower);
 if(o.apron&&dir!==1){g.r(5,by+1,4,bh+(K?0:1),o.apron);g.p(5,by,o.apron);g.p(8,by,o.apron)}
 if(o.scarf){g.r(4,by,6,1,o.scarf);if(dir===0)g.p(8,by+1,o.scarf)}
 if(o.pack&&dir!==0){if(dir===1)g.r(4,by,6,bh,o.pack);else g.r(2,by,3,bh,o.pack)}
 // 팔
 const sl=vest?top:(o.sleeve||top),sk=o.skin;
 if(pose==='up'){g.r(bx-1,by-3,1,4,sl);g.r(bx+bw,by-3,1,4,sl);g.p(bx-1,by-4,sk);g.p(bx+bw,by-4,sk)}
 else if(pose==='crouch'){g.r(bx,by+1,1,2,sl);g.r(bx+bw-1,by+1,1,2,sl);g.r(5,by+bh-1,4,1,sk)}
 else if(dir===2){const sw=fr===1?1:fr===2?-1:0;g.r(6+sw,by+1,2,3,sl);g.p(6+sw,by+4,sk);g.p(7+sw,by+4,sk)}
 else{const s1=fr===1?-1:0,s2=fr===2?-1:0;g.r(bx-1,by,1,3+s1+1,sl);g.p(bx-1,by+4+s1,sk);g.r(bx+bw,by,1,3+s2+1,sl);g.p(bx+bw,by+4+s2,sk)}
 // 머리
 const hc=o.hair,hl=o.hairL||hc;g.r(3,hy,8,7,sk);
 if(dir===1){g.r(3,hy,8,7,hc);g.r(4,hy+1,6,1,hl)}
 else if(dir===2){g.r(3,hy,4,7,hc);g.r(3,hy,8,2,hc);g.p(11,hy+4,sk);g.p(9,hy+3,P.ink);g.p(7,hy+4,P.skinD);if(o.stache)g.r(9,hy+5,2,1,P.ink)}
 else{g.r(3,hy,8,2,hc);g.p(3,hy+2,hc);g.p(10,hy+2,hc);g.r(4,hy,6,1,hl);g.p(5,hy+3,P.ink);g.p(8,hy+3,P.ink);g.p(4,hy+4,P.skinD);g.p(9,hy+4,P.skinD);
  if(o.stache)g.r(5,hy+5,4,1,P.ink);else if(o.smile)g.r(6,hy+5,2,1,P.redD)}
 // 머리 모양·모자
 const hs=o.style;
 if(hs==='beanie'){g.r(3,hy-1,8,3,o.hat);g.r(3,hy+1,8,1,o.hatD);g.r(6,hy-2,2,1,o.hatD);if(dir!==1){g.p(3,hy+2,hc);g.p(10,hy+2,hc)}}
 else if(hs==='perm'){for(let i=0;i<8;i+=2){g.p(3+i,hy-1,hc);g.p(4+i,hy-1,hl)}g.r(2,hy,1,4,hc);g.r(11,hy,1,4,hc);if(dir===1)g.r(2,hy,10,6,hc);
  for(let i=0;i<8;i+=3)g.p(3+i,hy,hl)}
 else if(hs==='cap'){g.r(3,hy-1,8,2,o.hat);if(dir===0)g.r(2,hy+1,10,1,o.hatD);else if(dir===2)g.r(8,hy+1,4,1,o.hatD);g.p(6,hy-1,o.hatD)}
 else if(hs==='band'){g.r(3,hy-1,8,1,hc);g.r(3,hy+1,8,1,P.white);if(dir===2)g.r(3,hy+1,8,1,P.white)}
 else if(hs==='bun'){g.r(5,hy-2,4,2,hc);g.p(6,hy-2,hl)}
 },P.ink)}

// 등장인물 겉모습
const CAST={
 me:{skin:P.skin,hair:P.soilD,style:'beanie',hat:P.red,hatD:P.redD,top:P.wall,vest:P.leafD,pants:P.navy,shoe:P.ink,scarf:P.coin},
 sunja:{skin:P.skin,hair:P.snowS,hairL:P.snow,style:'perm',top:P.white,flower:P.red,vest:P.purple,pants:P.blue,shoe:P.soilD},
 boss:{skin:P.skin,hair:P.ink,style:'band',top:P.navy,apron:P.white,pants:P.soilD,wide:1,stache:1},
 kid:{skin:P.skin,hair:P.ink,style:'cap',hat:P.coin,hatD:P.orange,top:P.red,pants:P.blue,kid:1,pack:P.navy,smile:1},
 v1:{skin:P.skin,hair:P.soil,hairL:P.soilL,style:'perm',top:P.red,pants:P.ink,smile:1},
 v2:{skin:P.skinD,hair:P.ink,style:'cap',hat:P.navy,hatD:P.ink,top:P.wood,pants:P.navy},
 v3:{skin:P.skin,hair:P.snowS,style:'bun',top:P.leaf,flower:P.coin,pants:P.purple,smile:1},
 v4:{skin:P.skin,hair:P.ink,style:'short',top:P.blue,scarf:P.white,pants:P.ink},
 v5:{skin:P.skinD,hair:P.ink,style:'band',top:P.blue,apron:P.white,pants:P.soilD,wide:1},
 v6:{skin:P.skin,hair:P.soilD,style:'cap',hat:P.red,hatD:P.redD,top:P.straw,pants:P.navy,stache:1},
 v7:{skin:P.skinD,hair:P.snowS,hairL:P.snow,style:'short',top:P.wood,pants:P.ink,stache:1},
 v8:{skin:P.skin,hair:P.soilD,style:'bun',top:P.orange,flower:P.white,pants:P.navy,smile:1},
 // 장날 무리 손님(12/25 장날 다시 기획): 등산복 부부·세 자매·학원 형제·경로당 할아버지들, 잔칫집 아주머니·새댁
 h1:{skin:P.skinD,hair:P.ink,style:'cap',hat:P.orange,hatD:P.red,top:P.orange,scarf:P.navy,pants:P.navy,smile:1},
 h2:{skin:P.skin,hair:P.soilD,style:'cap',hat:P.leafL,hatD:P.leafD,top:P.leaf,scarf:P.coin,pants:P.navy},
 s1:{skin:P.skin,hair:P.ink,style:'perm',top:P.red,flower:P.white,pants:P.navy,smile:1},
 s2:{skin:P.skin,hair:P.soil,hairL:P.soilL,style:'perm',top:P.purple,flower:P.coin,pants:P.ink,smile:1},
 s3:{skin:P.skinD,hair:P.soilD,style:'bun',top:P.orange,flower:P.red,pants:P.soilD,smile:1},
 b1:{skin:P.skin,hair:P.ink,style:'cap',hat:P.blue,hatD:P.navy,top:P.blue,pants:P.ink,kid:1,pack:P.red,smile:1},
 b2:{skin:P.skin,hair:P.soilD,style:'short',top:P.leaf,pants:P.navy,kid:1,pack:P.coin},
 g1:{skin:P.skinD,hair:P.snowS,style:'cap',hat:P.roof,hatD:P.ink,top:P.wall,pants:P.soilD,stache:1},
 g2:{skin:P.skin,hair:P.snowS,hairL:P.snow,style:'short',top:P.wood,pants:P.ink,stache:1,smile:1},
 g3:{skin:P.skinD,hair:P.snow,style:'cap',hat:P.strawD,hatD:P.wood,top:P.roofL,pants:P.navy},
 party:{skin:P.skin,hair:P.ink,style:'perm',top:P.red,apron:P.coin,flower:P.coin,pants:P.purple,smile:1},
 bride:{skin:P.skin,hair:P.soilD,style:'bun',top:P.straw,scarf:P.red,flower:P.red,pants:P.navy,smile:1}
};
const PEOPLE={};
function sprites(){for(const k in CAST){const o=CAST[k],m=PEOPLE[k]={};for(let d=0;d<3;d++)for(let f=0;f<3;f++)m[d+''+f]=person(o,d,f,'');m.crouch=person(o,0,0,'crouch');m.crouchB=person(o,1,0,'crouch');m.up=person(o,0,0,'up');m.sit=person(o,0,0,'sit')}}

// ── 까치(검정·흰 배·푸른 날개깃) 앉기 2장 + 날기 2장
const MAG={};
function magpie(){
 const base=(g,f)=>{const yb=f?1:0;g.r(3,3+yb,5,4,P.ink);g.r(4,5+yb,3,2,P.white);g.r(7,1+yb,3,3,P.ink);g.p(9,2+yb,P.white);g.p(10,3+yb,P.strawD);g.r(0,4+yb,3,1,P.navy);g.r(1,5+yb,2,1,P.ink);g.r(4,3+yb,3,1,P.blue);g.p(4,7+yb,P.strawD);g.p(6,7+yb,P.strawD)};
 MAG.sit0=spr(12,10,g=>base(g,0),P.navy);MAG.sit1=spr(12,10,g=>base(g,1),P.navy);
 const fly=(g,u)=>{g.r(3,4,6,3,P.ink);g.r(4,6,4,1,P.white);g.r(8,2,3,3,P.ink);g.p(10,3,P.white);g.p(11,4,P.strawD);g.r(0,5,3,1,P.navy);
  if(u){g.r(3,0,2,4,P.ink);g.r(5,1,2,3,P.blue);g.p(5,0,P.white)}else{g.r(3,7,3,2,P.ink);g.r(5,7,2,1,P.blue);g.p(4,9,P.white)}};
 MAG.fly0=spr(13,11,g=>fly(g,1),P.navy);MAG.fly1=spr(13,11,g=>fly(g,0),P.navy)}

// ── 작물: 시금치·냉이·열무·상추·쪽파·씨감자 / 단계 0 씨 1 싹 2 어린 잎 3 다 자람 / mode 0 보통 1 목마름(누렇게) 2 서리(하얗게)
const CROP={};
function leafCol(mode){return mode===1?[P.strawD,P.dry,P.straw]:mode===2?[P.leafD,P.snowS,P.snow]:[P.leafD,P.leaf,P.leafL]}
function crop(t,st,mode,q){return spr(16,16,g=>{const [d,m,l]=leafCol(mode);
 if(st===0){g.r(6,11,4,2,P.soilL);g.p(7,11,P.soilD);g.p(9,12,P.soilD);return}
 if(st===1){if(t==='jjokpa'){g.r(7,8,1,5,m);g.r(9,9,1,4,l)}else if(t==='gamja'){g.r(7,9,2,3,P.purple);g.p(7,8,P.leafL);g.p(8,8,P.leaf)}else{g.r(7,10,1,3,m);g.r(5,9,2,2,l);g.r(9,9,2,2,m)}return}
 const big=st===3,qq=q||2;
 if(t==='spinach'){const n=big?6:3;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+.4,R=big?4.2:2.6,x=8+Math.cos(a)*R,y=10+Math.sin(a)*R*.7;g.r(x-1.5,y-1.5,3+(big?1:0),3,i%2?m:d);g.p(x,y-1,l)}g.r(7,10,2,2,P.redD);if(big){g.r(6,6,4,3,m);g.p(7,6,l)}}
 else if(t==='naengi'){const n=big?8:5;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,R=big?5:3,x=8+Math.cos(a)*R,y=11+Math.sin(a)*R*.55;g.r(x-1,y,2,1,m);g.p(x+(i%2?1:-1),y-1,i%2?l:d)}g.r(7,10,2,2,d);if(big){g.p(8,7,P.white);g.p(7,6,P.white);g.r(8,8,1,2,m)}}
 else if(t==='yeolmu'){const n=big?5:3;for(let i=0;i<n;i++){const x=4+i*(big?2:3),hh=big?7+(i%2)*2:4;g.r(x,13-hh,2,hh,i%2?m:d);g.p(x,13-hh,l);g.p(x+1,13-hh+2,l)}if(big){g.r(6,12,4,2,P.white);g.p(9,12,P.vinyl)}}
 else if(t==='sangchu'){const R=big?5:3;for(let y=-R;y<=R;y++)for(let x=-R-1;x<=R+1;x++){const r=Math.hypot(x*.85,y*1.2);if(r<=R+.3)g.p(8+x,10+y*.8,r>R-1.2?(hash(x,y,3)>.5?l:m):(hash(x,y,5)>.6?l:m))}if(big){g.p(8,8,P.white);g.r(6,6,4,1,l)}}
 else if(t==='jjokpa'){const n=big?5:3;for(let i=0;i<n;i++){const x=5+i*(big?1.5:2.5),hh=big?9+(i%3):5;g.r(x,13-hh,1,hh,i%2?l:m)}g.r(5,12,big?7:5,2,P.white)}
 else if(t==='gamja'){g.r(6,9,4,4,P.purple);g.r(7,6,2,3,P.leaf);g.p(6,6,P.leafL);g.p(9,7,P.leafL)}
 if(big&&qq>=3&&mode===0){g.p(3,5,P.coin);g.p(12,4,P.coin)}
 },leafCol(mode)[0]==P.leafD?P.leafD:P.strawD)}
function crops(){for(const t of ['spinach','naengi','yeolmu','sangchu','jjokpa','gamja'])for(let s=0;s<4;s++)for(let m=0;m<3;m++)for(let q=2;q<=3;q++)CROP[t+s+m+q]=crop(t,s,m,q)}
// 묶음(판매·바구니 그림): 짚끈으로 묶은 한 단
const BUNDLE={};
function bundles(){const L=[P.leafD,P.leaf,P.leafL];
 const mk=(t)=>spr(14,14,g=>{const [d,m,l]=L;
  if(t==='spinach'){for(let i=0;i<5;i++){g.r(2+i*2,2+(i%2),3,5,i%2?m:d);g.p(3+i*2,2+(i%2),l)}g.r(5,7,4,5,P.redD);g.r(6,7,2,5,P.red)}
  else if(t==='naengi'){for(let i=0;i<6;i++){g.r(1+i*2,3+(i%3),2,3,i%2?l:m)}g.r(5,6,4,2,d);g.r(6,8,2,5,P.white);g.p(6,12,P.wall)}
  else if(t==='yeolmu'){for(let i=0;i<4;i++){g.r(3+i*2,1,2,7,i%2?m:d);g.p(3+i*2,1,l)}g.r(4,8,6,4,P.white);g.r(5,12,4,1,P.white)}
  else if(t==='sangchu'){for(let y=0;y<8;y++)for(let x=0;x<11;x++){if(Math.hypot((x-5)*.9,(y-4)*1.1)<5)g.p(1+x,2+y,hash(x,y,9)>.55?l:m)}g.r(5,10,3,2,P.white)}
  else if(t==='jjokpa'){for(let i=0;i<6;i++)g.r(3+i,0+(i%2),1,9,i%2?l:m);g.r(3,9,6,4,P.white)}
  else if(t==='dallae'){for(let i=0;i<5;i++){g.r(3+i*2,1+(i*3)%4,1,9,i%2?l:m)}for(let i=0;i<3;i++){g.r(3+i*3,10,2,2,P.white);g.p(3+i*3,12,P.wall)}}
  else if(t==='bomdong'){for(let y=0;y<10;y++)for(let x=0;x<13;x++){const q=Math.hypot((x-6)*.8,(y-5)*1.1);if(q<5.2)g.p(x,2+y,q<1.8?P.coin:q<3.4?l:hash(x,y,4)>.5?m:d)}}
  else if(t==='ssuk'){for(let i=0;i<5;i++){const x=2+i*2;g.r(x,3+(i%2)*2,1,7,d);for(let j=0;j<3;j++){g.p(x-1,4+(i%2)*2+j*2,m);g.p(x+1,3+(i%2)*2+j*2,P.snowS)}}}
  g.r(3,8,8,1,P.straw);g.p(10,9,P.strawD)});
 for(const t of ['spinach','naengi','yeolmu','sangchu','jjokpa','dallae','bomdong','ssuk'])BUNDLE[t]=mk(t)}

// ── 아이콘(물뿌리개·호미·씨앗 주머니·바구니·동전·밥그릇·공책·비닐·소리·닫기·화살표·하트·해·달)
const ICON={};
function icons(){
 ICON.can=spr(14,12,g=>{g.r(3,4,7,6,P.blue);g.r(4,5,5,1,P.vinyl);g.r(10,5,3,1,P.blue);g.r(12,3,2,2,P.blue);g.r(4,2,5,1,P.navy);g.p(3,3,P.navy);g.p(9,3,P.navy)});
 ICON.canE=spr(14,12,g=>{g.r(3,4,7,6,P.roofL);g.r(10,5,3,1,P.roofL);g.r(12,3,2,2,P.roofL);g.r(4,2,5,1,P.roof)});
 ICON.hoe=spr(14,14,g=>{for(let i=0;i<9;i++)g.p(3+i,11-i,P.woodL);for(let i=0;i<9;i++)g.p(4+i,11-i,P.wood);g.r(9,1,4,2,P.roofL);g.r(11,3,2,2,P.roof)});
 ICON.seed=spr(12,13,g=>{g.r(3,4,6,7,P.straw);g.r(2,6,8,5,P.straw);g.r(4,3,4,1,P.strawD);g.r(5,1,2,2,P.redD);g.p(5,7,P.strawD);g.p(7,8,P.strawD)});
 ICON.basket=spr(16,12,g=>{g.r(2,5,12,6,P.woodL);for(let i=0;i<12;i+=2)g.r(2+i,5,1,6,P.wood);g.r(1,4,14,1,P.wood);g.r(4,1,1,3,P.wood);g.r(11,1,1,3,P.wood);g.r(4,1,8,1,P.wood)});
 ICON.coin=spr(9,9,g=>{g.r(2,1,5,7,P.coin);g.r(1,2,7,5,P.coin);g.r(3,3,3,3,P.strawD);g.p(4,4,P.coin);g.p(2,2,P.white)});
 ICON.coinS=spr(7,7,g=>{g.r(1,2,5,3,P.coin);g.r(2,1,3,5,P.coin);g.p(3,3,P.strawD);g.p(2,2,P.white)});
 ICON.bowl=spr(14,11,g=>{g.r(2,5,10,4,P.blue);g.r(3,9,8,1,P.navy);g.r(4,4,6,1,P.white);g.r(3,3,8,2,P.white);g.r(5,2,4,1,P.white);g.p(4,6,P.vinyl);g.p(9,7,P.white)});
 ICON.bowlE=spr(14,11,g=>{g.r(2,5,10,4,P.blue);g.r(3,9,8,1,P.navy);g.r(3,5,8,1,P.navy);g.p(4,6,P.vinyl)});
 ICON.note=spr(13,14,g=>{g.r(2,1,9,11,P.wall);g.r(2,1,2,11,P.redD);for(let y=3;y<11;y+=2)g.r(5,y,5,1,P.snowS);g.p(3,3,P.straw);g.p(3,7,P.straw)});
 ICON.vinyl=spr(14,10,g=>{g.r(2,2,10,6,P.vinyl);g.r(2,2,10,1,P.white);g.r(1,3,1,4,P.snowS);g.r(12,3,1,4,P.snowS);g.p(5,4,P.white)});
 ICON.spk=spr(13,12,g=>{g.r(2,4,3,4,P.white);g.r(5,3,1,6,P.white);g.r(6,2,1,8,P.white);g.p(9,3,P.coin);g.r(10,4,1,4,P.coin);g.p(9,8,P.coin)});
 ICON.spkX=spr(13,12,g=>{g.r(2,4,3,4,P.snowS);g.r(5,3,1,6,P.snowS);g.r(6,2,1,8,P.snowS);g.p(8,4,P.red);g.p(9,5,P.red);g.p(10,6,P.red);g.p(10,4,P.red);g.p(8,6,P.red)});
 ICON.x=spr(11,11,g=>{for(let i=0;i<6;i++){g.p(2+i,2+i,P.white);g.p(3+i,2+i,P.white);g.p(8-i,2+i,P.white);g.p(7-i,2+i,P.white)}});
 ICON.heart=spr(9,8,g=>{g.r(1,1,3,3,P.red);g.r(5,1,3,3,P.red);g.r(2,3,5,2,P.red);g.r(3,5,3,1,P.red);g.p(4,6,P.red);g.p(2,1,P.white)});
 ICON.arrow=spr(9,8,g=>{g.r(3,0,3,3,P.coin);g.r(1,3,7,1,P.coin);g.r(2,4,5,1,P.coin);g.r(3,5,3,1,P.coin);g.p(4,6,P.coin)});
 ICON.sun=spr(11,11,g=>{g.r(3,3,5,5,P.coin);g.r(2,4,7,3,P.coin);g.r(4,2,3,7,P.coin);g.p(5,0,P.orange);g.p(5,10,P.orange);g.p(0,5,P.orange);g.p(10,5,P.orange);g.p(4,4,P.white)});
 ICON.moon=spr(10,10,g=>{g.r(3,1,4,8,P.wall);g.r(2,2,2,6,P.wall);g.r(6,2,1,2,null);g.clr(6,2);g.clr(6,3);g.clr(5,2);g.p(3,3,P.white)});
 ICON.drop=spr(6,8,g=>{g.p(2,1,P.blue);g.r(2,2,2,2,P.blue);g.r(1,4,4,2,P.blue);g.p(2,4,P.vinyl)},P.navy);
 ICON.hand=spr(10,10,g=>{g.r(2,4,6,5,P.skin);g.r(3,1,1,4,P.skin);g.r(5,2,1,3,P.skin);g.r(7,3,1,2,P.skin);g.p(1,5,P.skin)});
 ICON.stamp=spr(20,20,g=>{for(let y=0;y<20;y++)for(let x=0;x<20;x++){const r=Math.hypot(x-9.5,y-9.5);if(r<9.5&&r>7.6)g.p(x,y,P.red)}for(let i=0;i<5;i++){g.p(7+i,9+(i<2?i:4-i)*-1+2,P.red)}},false);
 ICON.feather=spr(5,5,g=>{g.p(1,3,P.ink);g.p(2,2,P.ink);g.p(3,1,P.white)},false);
}

// ── 바닥 타일·물건(테두리 없이, 무늬는 결정적 잡음)
const TILE={};
function tiles(){
 TILE.hard=[0,1,2].map(k=>spr(16,16,g=>{g.r(0,0,16,16,P.soil);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const n=hash(x,y,7);if(n>.86)g.p(x,y,P.soilL);else if(n<.1)g.p(x,y,P.soilD)}
  g.r(3,4,2,1,P.snowS);g.r(10,9,3,1,P.snow);g.p(6,12,P.snowS);g.p(12,3,P.roofL);
  if(k>=1){g.r(2,6,6,1,P.soilD);g.r(7,7,4,1,P.soilD)}if(k>=2){g.r(5,10,7,1,P.soilD);g.r(3,3,4,1,P.soilD);g.clr(10,9);g.clr(11,9)}},false));
 TILE.till=spr(16,16,g=>{g.r(0,0,16,16,P.soilD);for(let y=1;y<16;y+=4){g.r(0,y,16,2,P.soil);g.r(0,y,16,1,P.soilL)}for(let x=0;x<16;x++)if(hash(x,3,11)>.8)g.p(x,(x*7)%16,P.soilL)},false);
 TILE.wet=spr(16,16,g=>{g.r(0,0,16,16,P.wet);for(let y=1;y<16;y+=4){g.r(0,y,16,2,P.soilD);g.r(0,y,16,1,P.soil)}g.p(4,6,P.blue);g.p(11,10,P.blue)},false);
 TILE.cover=spr(16,16,g=>{g.r(1,3,14,11,P.vinyl);g.r(1,3,14,1,P.white);g.r(2,6,4,1,P.white);g.r(0,4,1,9,P.snowS);g.r(15,4,1,9,P.snowS);g.r(0,13,16,2,P.soilL)},false);
}

// ── 소리
const SND={ctx:null,master:null,bgmG:null,muted:false,nextT:0,step:0,mode:'day',timer:0};
SND.init=function(){if(SND.ctx)return;try{const A=window.AudioContext||window.webkitAudioContext;SND.ctx=new A();SND.master=SND.ctx.createGain();SND.master.gain.value=SND.muted?0:.7;SND.master.connect(SND.ctx.destination);
 SND.bgmG=SND.ctx.createGain();SND.bgmG.gain.value=.16;SND.bgmG.connect(SND.master);SND.noiseBuf=SND.ctx.createBuffer(1,SND.ctx.sampleRate*.6,SND.ctx.sampleRate);const d=SND.noiseBuf.getChannelData(0);let s=1;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/1073741823-1}}catch(e){SND.ctx=null}};
SND.resume=function(){SND.init();if(SND.ctx&&SND.ctx.state==='suspended')SND.ctx.resume().catch(()=>{})};
SND.setMute=function(m){SND.muted=m;if(SND.master)SND.master.gain.setTargetAtTime(m?0:.7,SND.ctx.currentTime,.03)};
SND.tone=function(f,d,type,vol,f2,at,out){const c=SND.ctx;if(!c)return;const t=c.currentTime+(at||0),o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.2,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(out||SND.master);o.start(t);o.stop(t+d+.05)};
SND.noise=function(d,vol,freq,type,at,q){const c=SND.ctx;if(!c)return;const t=c.currentTime+(at||0),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=SND.noiseBuf;f.type=type||'lowpass';f.frequency.value=freq||1000;f.Q.value=q||.8;
 g.gain.setValueAtTime(vol||.2,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(SND.master);s.start(t);s.stop(t+d+.05)};
SND.sfx=function(n){if(!SND.ctx||SND.muted)return;const T=SND.tone,N=SND.noise;
 if(n==='hoe'){N(.09,.35,700,'lowpass');T(110,.12,'triangle',.3,60);N(.05,.12,2400,'bandpass',.03,2)}
 else if(n==='water'){const c=SND.ctx,t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=SND.noiseBuf;f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(3200,t);f.frequency.exponentialRampToValueAtTime(1200,t+.45);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.5);s.connect(f);f.connect(g);g.connect(SND.master);s.start(t);s.stop(t+.55);for(let i=0;i<4;i++)T(900+i*170,.05,'sine',.06,1500+i*200,.08+i*.08)}
 else if(n==='pull'){T(260,.16,'square',.07,820);N(.12,.25,1800,'bandpass',.12,1.5);T(780,.12,'triangle',.2,1240,.14);T(1560,.08,'sine',.08,null,.2)}
 else if(n==='thunk'){T(95,.14,'sine',.34,48);N(.03,.2,320,'lowpass')}
 else if(n==='crumble'){for(let i=0;i<4;i++)N(.035,.09-i*.015,500+i*260,'bandpass',.04+i*.035,1.4)}
 else if(n==='shake'){N(.06,.06,500,'lowpass')}
 else if(n==='coin'){T(1318,.09,'square',.05);T(1318,.2,'sine',.15);T(1976,.28,'sine',.13,null,.07)}
 else if(n==='magpie'){for(let i=0;i<2;i++){T(1900,.07,'sawtooth',.05,1100,i*.13);N(.05,.06,3000,'bandpass',i*.13,3)}}
 else if(n==='shoo'){N(.2,.18,1200,'highpass');T(600,.14,'triangle',.08,300)}
 else if(n==='step'){N(.025,.03,900,'lowpass')}
 else if(n==='ui'){T(660,.07,'triangle',.12);T(990,.06,'triangle',.07,null,.04)}
 else if(n==='plant'){T(520,.1,'triangle',.14,780);N(.05,.1,600,'lowpass',.02)}
 else if(n==='pump'){T(150,.12,'square',.05,90);N(.18,.12,800,'lowpass',.05)}
 else if(n==='frost'){for(let i=0;i<5;i++)T(2200+i*330,.4,'sine',.03,null,i*.07)}
 else if(n==='happy'){[523,659,784,1046].forEach((f,i)=>T(f,.22,'triangle',.12,null,i*.08))}
 else if(n==='nope'){T(330,.12,'triangle',.1,260);T(260,.14,'triangle',.08,220,.1)}
 else if(n==='talk'){T(380+Math.random()*120,.04,'triangle',.05)}
 else if(n==='bounce'){T(200,.1,'sine',.18,120);N(.04,.08,500,'lowpass')}
};
// 배경음: 평조(솔라도레미) 오음 음계, 천천히 걷는 가락 + 낮은 받침음. 모드: day(낮) night(밤) market(장터, 조금 빠르고 나무 딱딱이)
const SC=[392,440,523.3,587.3,659.3,784,880,1046.5];
SND.bgm=function(on,mode){if(mode)SND.mode=mode;clearInterval(SND.timer);SND.timer=0;if(!on||!SND.ctx)return;SND.nextT=SND.ctx.currentTime+.1;SND.timer=setInterval(SND.sched,120)};
let mel=3;
SND.sched=function(){const c=SND.ctx;if(!c||SND.muted)return;const bpm=SND.mode==='market'?96:SND.mode==='night'?58:74,b=60/bpm/2;
 while(SND.nextT<c.currentTime+.4){const t=SND.nextT-c.currentTime,st=SND.step++,bar=(st>>3)%8;
  if(st%16===0){const root=[0,3,2,4,0,3,1,0][bar>>0]%5;[SC[root]/4,SC[root+2]/4].forEach(f=>SND.tone(f,b*15,'sine',.22,null,t,SND.bgmG))}
  const rest=(SND.mode==='night'?(st%4!==0):(hash(st,bar,2)<.35))||st%8===7;
  if(!rest){mel=Math.max(0,Math.min(7,mel+[-1,1,-2,2,0,1,-1][Math.floor(hash(st,1,9)*7)]));SND.tone(SC[mel]*(SND.mode==='night'?.5:1),b*(SND.mode==='night'?3.5:1.8),'triangle',.13,null,t,SND.bgmG);SND.tone(SC[mel]*2,b*.6,'sine',.03,null,t,SND.bgmG)}
  if(SND.mode==='market'&&st%2===0)SND.noise(.03,st%4===0?.08:.04,st%4===0?1400:2600,'bandpass',t,4);
  SND.nextT+=b}};

window.TBArt={P,spr,hash,PEOPLE,MAG,CROP,BUNDLE,ICON,TILE,SND,build(){sprites();magpie();crops();bundles();icons();tiles()}};
})();
