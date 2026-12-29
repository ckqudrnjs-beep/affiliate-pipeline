/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 그리기 표 ART. 게임(teotbat.js)은 화면에 그릴 때 이 표의 함수만 부른다(직접 fillRect 하지 않음).
   새 그림체로 바꾸는 법: 같은 이름의 함수를 가진 파일을 이 파일 뒤에 불러 Object.assign(TBDraw,{...}) 하면 된다(일부만 바꿔도 됨).
   약속: g = 2D 캔버스, x·y = 화면 틀 픽셀(PC 한 화면 640×360, 휴대폰 세로 390×844). 땅에 서는 것(사람·물건)은 발밑 가운데, 타일·판·아이콘은 왼쪽 위.
   확대(×3·×4)는 게임이 맡는다. 사람 키가 바뀌면 PH 만 바꾸면 말풍선·머리 위 글자가 따라온다. 필요한 그림 목록: project-files 5raksil-farm/그림-목록.md
   지금 그림은 틀 공사용 임시 그림: 옛 작은 스프라이트를 반 크기로 그려 두 배로 부드럽게 키운 것(put·up). 아래 숫자 가운데 put 안쪽은 모두 '반 크기' 좌표. */
(function(){
'use strict';
const A=window.TBArt;if(!A)return;const {P,PEOPLE,MAG,CROP,BUNDLE,ICON,hash}=A;
const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const sh=(g,x,y,w,h,a)=>{g.globalAlpha=a||.28;g.fillStyle=P.ink;g.fillRect(x,y,w,h);g.globalAlpha=1};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// 두 배 키우기: 계단 모서리를 한 픽셀씩 메워(EPX) 큰 네모가 안 보이게
function epx(c){const w=c.width,h=c.height,a=new Uint32Array(c.getContext('2d').getImageData(0,0,w,h).data.buffer),o=mk(w*2,h*2),og=o.getContext('2d'),im=og.createImageData(w*2,h*2),b=new Uint32Array(im.data.buffer);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=a[i],u=y?a[i-w]:p,d=y<h-1?a[i+w]:p,l=x?a[i-1]:p,r=x<w-1?a[i+1]:p,j=y*4*w+x*2;let q=p,s=p,t=p,v=p;
  if(u!==d&&l!==r){if(l===u)q=l;if(u===r)s=r;if(l===d)t=l;if(d===r)v=r}b[j]=q;b[j+1]=s;b[j+w*2]=t;b[j+w*2+1]=v}
 og.putImageData(im,0,0);return o}
const upM=new WeakMap(),up=c=>{let u=upM.get(c);if(!u){u=epx(c);upM.set(c,u)}return u};
// 한 번 그려 두고 다시 쓰는 그림. w·h·ax·ay·paint 안쪽 = 반 크기, x·y = 화면 틀 픽셀. paint(g, ax, ay)
const cache={};function cached(key,w,h,paint,ax,ay){let c=cache[key];if(!c){const t=mk(w,h);paint(t.getContext('2d'),ax,ay);c=cache[key]=epx(t)}return c}
const put=(g,key,w,h,ax,ay,x,y,paint)=>g.drawImage(cached(key,w,h,paint,ax,ay),Math.round(x)-ax*2,Math.round(y)-ay*2);
function blit(g,c,x,y,fl){if(!c)return;x=Math.round(x);y=Math.round(y);if(fl){g.save();g.translate(x+c.width,y);g.scale(-1,1);g.drawImage(c,0,0);g.restore()}else g.drawImage(c,x,y)}
const blit2=(g,c,x,y,fl)=>{if(c)blit(g,up(c),x,y,fl)};

const ART={PW:28,PH:38,T:24};
// ───────── 땅: 지도(타일 표) 한 장을 통째로 그려 캔버스로 돌려준다. o={sp:0 겨울~1 봄}. 새 그림은 24×24 타일로 채워도 되고 이렇게 통째로 그려도 된다
const lat=(w,h,sc,seed)=>{const gw=Math.ceil(w/sc)+2,gh=Math.ceil(h/sc)+2,v=new Float32Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)v[y*gw+x]=hash(x,y,seed);const o=new Float32Array(w*h);
 for(let y=0;y<h;y++){const fy=y/sc,iy=fy|0,ty=fy-iy,sy=ty*ty*(3-2*ty);for(let x=0;x<w;x++){const fx=x/sc,ix=fx|0,tx=fx-ix,sx=tx*tx*(3-2*tx),i=iy*gw+ix;o[y*w+x]=(v[i]+(v[i+1]-v[i])*sx)*(1-sy)+(v[i+gw]+(v[i+gw+1]-v[i+gw])*sx)*sy}}return o};
let nz=null;const rgb=h=>{const n=parseInt(h.slice(1),16);return (0xff000000|(n&255)<<16|(n&0xff00)|(n>>16))>>>0};
ART.ground=function(M,o){const sp=o.sp,t=12,W=M.rows[0].length*t,H=M.rows.length*t,c=mk(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),b=new Uint32Array(im.data.buffer),C={};for(const k in P)if(typeof P[k]==='string'&&P[k][0]==='#')C[k]=rgb(P[k]);
 if(!nz||nz.W!==W||nz.H!==H)nz={W,H,a:lat(W,H,7,201),b:lat(W,H,7,202),c:lat(W,H,13,203),d:lat(W,H,4,204),e:lat(W,H,40,205)};
 const at=(x,y)=>{const r=M.rows[Math.max(0,Math.min(M.rows.length-1,(y/t)|0))];return r[Math.max(0,Math.min(r.length-1,(x/t)|0))]},wet=k=>k==='w'||k==='B'||k==='b';
 const K=new Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,k0=at(x,y);K[i]='Bbthc'.includes(k0)?k0:(k=>'Bbthc'.includes(k)?k0:k)(at(x+(nz.a[i]-.5)*11,y+(nz.b[i]-.5)*11))}
 const th=.36*(1-sp)*(1-sp),ice=sp<.35;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,k=K[i],n=hash(x,y,9),m=hash(x>>1,y>>1,10),sn=nz.c[i]*.75+nz.d[i]*.25,far=nz.e[i];let q;
  if(k==='B')q=y%t===0&&K[i-W]!=='B'?C.ink:(x%6===5?C.soilD:n>.9?C.wood:C.woodL);
  else if(k==='b')q=(at(x-2,y)!=='b'||at(x+2,y)!=='b')?C.wood:(y%6===5?C.soilD:n>.9?C.wood:C.woodL);
  else if(k==='w'){const u1=y>1&&!wet(K[i-W]),u4=y>4&&!wet(K[i-W*4]),l1=x&&!wet(K[i-1]),r1=x<W-1&&!wet(K[i+1]);q=u1||l1||r1?C.soilD:u4?(ice?C.snowS:C.navy):ice?(nz.d[i]>.66?C.white:n>.97?C.snowS:C.vinyl):(nz.d[i]>.7&&y%3===0?C.vinyl:nz.d[i]<.22?C.navy:C.blue)}
  else if(k==='c'){const j=Math.floor(y/7),X=x+(j%2)*5,cx=Math.floor(X/10),h=hash(cx,j,5);q=y%7===6||X%10===9?C.roof:y%7===0?C.white:h>.6?C.snowS:h>.25?C.wall:C.roofL}
  else if(k==='t'){const r=y%6;q=r===5?C.soilD:r===0?C.soilL:n>.93?C.soilD:C.soil;if(sn<th)q=r>3?C.snowS:C.snow}
  else if(k==='h'){const r=y%6;q=r===5?C.soilD:(r===4?C.soil:(m>.4+(r===0?.35:0)?(n>.7?C.leafL:C.leaf):r>2?C.leafD:C.soil))}
  else if(k==='s'){q=n>.97?C.soilL:n<.03?C.soilD:C.soil;if(m>.99)q=C.soilL}
  else if(k==='r'||k==='p'){q=n>.985?C.straw:n<.02?C.soil:C.soilL;if(k==='r'&&m<.05)q=C.soil;if(sn<th*.35)q=C.snowS}
  else if(k==='y'||k==='d'){q=n>.99?C.straw:n<.015?C.soil:m<.03?C.woodL:C.soilL;if(sn<th*.55)q=sn<th*.55-.04?C.snow:C.snowS}
  else{const mt=k==='m',gr=far<sp*1.05;q=gr?(n>.975?C.leaf:n>.93?C.grassL:C.grass):(n>.975?C.strawD:n>.93?C.straw:C.dry);if(mt)q=gr?(n>.93?C.leaf:C.leafD):(n>.96?C.woodL:m>.93?C.soilL:C.soil);if(sn<th+(mt?.1*(1-sp):0))q=sn<th-.04?(n>.96?C.snowS:C.snow):C.snowS}
  b[i]=q}
 // 흙과 풀의 경계에 얇은 그늘
 for(let y=1;y<H;y++)for(let x=1;x<W;x++){const i=y*W+x,k=K[i],u=K[i-W];if('rpysd'.includes(k)&&'gkml'.includes(u))b[i]=C.soil;else if(k==='s'&&'yrd'.includes(u))b[i]=C.soilD}
 g.putImageData(im,0,0);
 // 풀 포기·들풀·갈대·돌
 for(let y=0;y<H;y+=5)for(let x=0;x<W;x+=6){const k=K[y*W+x],h=hash(x,y,21),X=x+Math.floor(hash(x,y,22)*4),Y=y+Math.floor(hash(x,y,23)*3),gr=sp>.5,D=gr?P.leaf:P.strawD,E=gr?P.leafL:P.straw;
  if(k==='g'&&h>.86||k==='l'&&h>.52){R(g,D,X,Y+1,1,3);R(g,E,X+1,Y,1,4);R(g,D,X+2,Y+1,1,3);if(gr&&h>.96)R(g,P.white,X+1,Y-1,1,1)}
  else if(k==='k'&&h>.35){R(g,D,X,Y,1,5);R(g,E,X+1,Y-3,1,8);R(g,D,X+3,Y-1,1,6)}
  else if('yrd'.includes(k)&&h>.96){R(g,P.soil,X,Y+1,4,1);R(g,P.roofL,X,Y,3,1)}}
 return epx(c)};
// ───────── 텃밭 두둑 48×48. s 0 굳은 흙(h 0~2 = 고른 정도) 1 고른 흙 2 심은 칸, w 물 줌
// 작물(두둑 위): 네 포기. o={sx 흔들림, st 늘어남}
// ───────── 사람: dir 0 앞 1 뒤 2 오른쪽 3 왼쪽, fr 0 서기 1·2 걷기, pose crouch·crouchB·up·sit. sq 0~1 눌림
ART.shadow=function(g,x,y,w){g.globalAlpha=.32;g.fillStyle=P.ink;x=Math.round(x);y=Math.round(y);g.fillRect(x-(w>>1)+3,y-3,w-6,1);g.fillRect(x-(w>>1)+1,y-2,w-2,4);g.fillRect(x-(w>>1)+3,y+2,w-6,1);g.globalAlpha=1};
ART.who=function(g,k,x,y,dir,fr,pose,o){const m=PEOPLE[k];if(!m)return;o=o||{};const c=pose&&m[pose]?m[pose]:m[(dir===3?2:dir)+''+(fr||0)];if(!c)return;const u=up(c),fl=dir===3||o.flip;if(!o.noShadow)ART.shadow(g,x,y,24);
 const sq=o.sq>0?Math.round(o.sq*6):0;x=Math.round(x);y=Math.round(y);if(sq){g.save();if(fl){g.translate(x+14,y-34+sq);g.scale(-1,1);g.drawImage(u,0,0,28,36-sq)}else g.drawImage(u,x-14,y-34+sq,28,36-sq);g.restore()}else blit(g,u,x-14,y-34,fl)};
// 마루에 걸터앉은 모습(다리가 마루 앞으로 내려온다). x 가운데, y 마루 끝선
ART.sitMe=function(g,x,y){const m=PEOPLE.me;if(!m||!m.sit)return;const c=m.sit;g.drawImage(up(c),0,0,c.width*2,30,Math.round(x)-c.width,Math.round(y)-30,c.width*2,30);put(g,'legs',14,8,7,0,x,y,g=>{for(const a of [3,8]){R(g,P.ink,a,0,4,5);R(g,P.navy,a+1,0,2,4);R(g,P.ink,a-1,4,5,3);R(g,P.white,a,5,3,1)}})};
// 얼굴 칸(대사창·손님 줄·장 사진): 정사각 w×w
ART.face=function(g,k,x,y,w){const m=PEOPLE[k];R(g,P.ink,x,y,w,w);R(g,P.straw,x+1,y+1,w-2,w-2);if(!m)return;const q=w-2;if(q<24){const s=12*Math.max(1,Math.floor(q/12)),o=((q-s)>>1)+1;g.drawImage(m['00'],1,0,12,12,x+o,y+w-1-s,s,s)}else{const s=24*Math.floor(q/24),o=((q-s)>>1)+1;g.drawImage(up(m['00']),2,0,24,24,x+o,y+w-1-s,s,s)}};
// 손에 든 도구. 괭이 ph 0 치켜듦 1 내려침 2 따라 내려감 / 물뿌리개 t 0·1
ART.hoe=function(g,x,y,dir,ph){const f=dir===3?-1:1,hx=[-8,10,6][ph]*f,hy=[54,28,32][ph];blit2(g,ICON.hoe,x+(dir===3?-26:-2)+hx,y-hy,dir===3);if(ph===1)for(const [a,b,h] of [[20,-28,8],[24,-24,6]])R(g,P.white,Math.round(x)+a*f,Math.round(y)+b,2,h)};
ART.can=function(g,x,y,dir,t,clock){const f=dir===3?-1:1;x=Math.round(x);y=Math.round(y);blit2(g,ICON.can,x+(dir===3?-34:6)+t*f*2,y-30+t*4,dir===3);const sx=x+(dir===3?-36:34),fl=Math.floor(clock*16)%3;for(let k=0;k<5;k++)R(g,k%2?P.vinyl:P.blue,sx+(k%3)*3*f,y-22+((k*6+fl*5)%20),2,4)};
ART.box=function(g,x,y){put(g,'box',24,14,12,12,x,y,g=>{R(g,P.ink,1,2,22,11);R(g,P.woodL,2,3,20,9);R(g,P.wood,2,7,20,1);R(g,P.wood,11,3,1,9)})};   // 도윤이가 올라선 상자
// ───────── 동물·움직이는 것
ART.magpie=function(g,x,y,st,fl){blit2(g,MAG[st],x-12,y-18,fl)};
ART.ball=function(g,x,y,z){sh(g,Math.round(x)-6,Math.round(y)+1,13,2,.3);put(g,'ball',9,9,4,4,x,y-z-3,(g,x,y)=>{R(g,P.ink,x-3,y-2,7,5);R(g,P.ink,x-2,y-3,5,7);R(g,P.white,x-2,y-2,5,5);R(g,P.red,x-2,y,5,1);R(g,P.red,x,y-2,1,5)})};
const hatP=(g,x,y,k,t)=>{if(k==='hknit'){R(g,P.ink,x-4,y-3,9,5);R(g,P.red,x-3,y-2,7,3);R(g,P.white,x-3,y,7,1);R(g,P.white,x,y-4,1,1)}
 else if(k==='hred'){R(g,P.ink,x-4,y-3,8,4);R(g,P.ink,x+3,y,4,2);R(g,P.red,x-3,y-2,6,2);R(g,P.redD,x+3,y,3,1)}
 else{t=t?1:0;R(g,P.ink,x-6,y-1+t,13,3);R(g,P.ink,x-3,y-4,7,4);R(g,P.straw,x-5,y+t,11,1);R(g,P.straw,x-2,y-3,5,3);R(g,P.red,x-2,y-1,5,1)}};
ART.hat=function(g,x,y,k,tilt){put(g,'hat'+(k||'')+(tilt?1:0),16,10,8,6,x,y,(g,x,y)=>hatP(g,x,y,k,tilt))};
// ───────── 물건(발밑 가운데). o = 지도 옵션 + {sp, clock, S 꾸미기·상태}
function roof(g,x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const row=Math.floor(j/4),k=(i+row*2)%6;let c=P.roof;if(j%4===0)c=P.ink;else if(k===0||j%4===1)c=P.roofL;R(g,c,x+i,y+j,1,1)}}
// ── 장터 물건
// 우리 좌판(폭 w 화면 틀 픽셀): 탁자와 차양을 따로 그려 주인공이 그 사이에 선다. x 가운데, y 탁자 발치
// 손님 앞 멍석(누르지 않음)
// ───────── 아이콘·채소·판. k = 배율(1 = 작은 그림 그대로, 2 = 두 배)
ART.icon=function(g,n,x,y,k){const c=ICON[n];if(c)blit(g,k===2?up(c):c,x,y)};
ART.iconSize=(n,k)=>{const c=ICON[n];return c?[c.width*(k||1),c.height*(k||1)]:[0,0]};
ART.bundle=function(g,t,x,y,k){const c=BUNDLE[t];if(c)blit(g,k===1?c:up(c),x,y)};                                   // 한 단: k 2 = 28×28(세상·큰 창), 1 = 14×14(작은 줄)
ART.basket=function(g,x,y,t,n,red){x=Math.round(x);y=Math.round(y);sh(g,x-17,y-2,34,3);if(t&&n>0){if(n>2)blit2(g,BUNDLE[t],x-14,y-46);if(n>1)blit2(g,BUNDLE[t],x-4,y-40);blit2(g,BUNDLE[t],x-22,y-39)}blit2(g,ICON.basket,x-16,y-23);if(red){R(g,P.ink,x-15,y-16,30,7);R(g,P.red,x-14,y-15,28,5);R(g,P.red,x-3,y-11,3,8);R(g,P.red,x+2,y-11,3,7)}};   // 좌판 위 바구니(발밑 가운데), n = 남은 단 수
ART.bowl=function(g,x,y,f,k,low){blit(g,k===2?up(ICON.bowlE):ICON.bowlE,x,y);const h=Math.ceil(4*f)*k;if(h>0){R(g,P.ink,x+3*k,y+5*k-h-1,8*k,1);R(g,P.white,x+3*k,y+5*k-h,8*k,h)}if(low)R(g,P.red,x+6*k,y-2*k,2*k,2*k)};   // 밥그릇 = 오늘 기운(f 0~1)
ART.panel=function(g,x,y,w,h,st){const c=st==='wood'?[P.wood,P.soil,P.woodL]:st==='dark'?[P.navy,P.ink,P.roof]:st==='green'?[P.leafD,P.leaf,P.leafL]:st==='red'?[P.redD,P.red,P.orange]:st==='dim'?[P.soilD,P.roof,P.roofL]:[P.wood,P.wall,P.white];
 R(g,P.ink,x+2,y,w-4,h);R(g,P.ink,x,y+2,w,h-4);R(g,P.ink,x+1,y+1,w-2,h-2);R(g,c[0],x+2,y+1,w-4,h-2);R(g,c[0],x+1,y+2,w-2,h-4);R(g,c[1],x+3,y+3,w-6,h-6);R(g,c[2],x+3,y+3,w-6,1)};
ART.slot=function(g,x,y,w,h,on){R(g,P.ink,x+1,y,w-2,h);R(g,P.ink,x,y+1,w,h-2);R(g,on?P.coin:P.wood,x+1,y+1,w-2,h-2);R(g,on?P.straw:P.wall,x+3,y+3,w-6,h-6)};
ART.pips=function(g,x,y,n,max,on,off,k){k=k||1;for(let i=0;i<max;i++){R(g,P.ink,x+i*4*k,y,3*k,5*k);R(g,P[i<n?on:off],x+i*4*k+1,y+1,3*k-2,5*k-2)}};   // 개수는 숫자 대신 눈금
ART.coins=function(g,x,y,n,cols,k){k=k||1;const c=k===2?up(ICON.coinS):ICON.coinS,show=Math.min(n,cols*5);for(let i=0;i<show;i++)blit(g,c,x+Math.floor(i/5)*7*k,y-(i%5)*2*k);if(n>show){R(g,P.coin,x+cols*7*k-1,y-7*k,2,2);R(g,P.coin,x+cols*7*k-1,y-4*k,2,2)}};   // 다섯 닢씩 쌓은 더미
ART.sunBar=function(g,x,y,w,f,night,k){const s=11*k;R(g,P.ink,x,y+(s>>1)-2,w,5);R(g,P.soilL,x+1,y+(s>>1)-1,w-2,3);R(g,f>.72?P.orange:P.coin,x+1,y+(s>>1)-1,Math.round((w-2)*f),3);ART.icon(g,night?'moon':'sun',x+Math.round((w-s)*f),y,k)};
// 말풍선: x 가운데, y 꼬리 끝. edge 테두리 색 이름, n 단 수, o={wait, regular, preview, urge, clock}
ART.ring=function(g,x,y,r,f,hot){g.lineWidth=5;g.strokeStyle=P.ink;g.beginPath();g.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*f);g.stroke();g.lineWidth=3;g.strokeStyle=hot?P.red:P.coin;g.beginPath();g.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*f);g.stroke()};
ART.mark=function(g,x,y,w,h,a){g.globalAlpha=a;const l=Math.round(Math.min(w,h)*.3);for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){const X=i?x+w-l:x,Y=j?y+h-3:y,X2=i?x+w-3:x,Y2=j?y+h-l:y;R(g,P.ink,X-1,Y-1,l+2,5);R(g,P.ink,X2-1,Y2-1,5,l+2)}for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){R(g,P.coin,i?x+w-l:x,j?y+h-3:y,l,3);R(g,P.coin,i?x+w-3:x,j?y+h-l:y,3,l)}g.globalAlpha=1};   // 누를 칸 네 귀퉁이
ART.dot=function(g,x,y,s,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),s,s)};
ART.press=function(g,x,y,w,h,k,a){if(k==='dark'){g.globalAlpha=a;R(g,P.wet,x,y,w,h)}else if(k==='flash'){R(g,P.white,x-2,y-2,w+4,3);R(g,P.white,x-2,y+h-1,w+4,3);R(g,P.white,x-2,y-2,3,h+4);R(g,P.white,x+w-1,y-2,3,h+4)}else{g.globalAlpha=.22*a;R(g,P.ink,x,y,w,h);ART.mark(g,x,y,w,h,a)}g.globalAlpha=1};
ART.glow=function(g,x,y,r,c){const q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,c||'rgba(242,196,67,.5)');q.addColorStop(1,'rgba(242,196,67,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)};
// ───────── 큰 그림
ART.sunset=function(g,W,h){const b=[P.navy,P.purple,P.redD,P.red,P.orange,P.coin,P.straw,P.wall],n=8,bh=h/n;for(let i=0;i<n;i++)R(g,b[i],0,Math.floor(bh*i),W,Math.ceil(bh)+1); // 8단 + 바둑 무늬 섞기
 for(let i=1;i<n;i++){const y=Math.floor(bh*i);for(let j=-3;j<3;j++)for(let x=(j&1);x<W;x+=(j===-3||j===2)?4:2)R(g,j<0?b[i]:b[i-1],x,y+j,1,1)}
 for(let x=0;x<W;x++){const a=Math.round(Math.sin(x*.021)*7+Math.sin(x*.05+2)*4),c=Math.round(Math.sin(x*.013+1)*8);R(g,P.purple,x,h-18+c,1,18-c);R(g,P.leafD,x,h-8+(a>>1),1,9-(a>>1))}};
const stewP=(g,X,Y,clock)=>{const el=(cx,cy,rx,ry,c)=>{g.fillStyle=c;for(let j=-ry;j<=ry;j++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(j*j)/(ry*ry))));if(w>0)g.fillRect(cx-w,cy+j,w*2+1,1)}};
 el(X,Y+22,23,3,P.snowS);el(X,Y+9,21,13,P.ink);el(X,Y+8,20,12,P.jar);el(X-11,Y+11,3,5,P.wood);R(g,P.ink,X-19,Y+12,39,1);R(g,P.ink,X-27,Y+1,6,4);R(g,P.ink,X+22,Y+1,6,4);R(g,P.jar,X-26,Y+2,4,2);R(g,P.jar,X+23,Y+2,4,2);
 el(X,Y,22,7,P.ink);el(X,Y,21,6,P.jar);el(X,Y,18,5,P.ink);el(X,Y,17,4,P.strawD);el(X+2,Y-1,10,2,P.straw);R(g,P.wood,X-15,Y-5,9,1);for(const [a,b] of [[-12,-1],[-7,2],[-2,-2],[5,1],[10,-2],[13,1],[-10,2]])R(g,P.leaf,X+a,Y+b,3,1);for(const [a,b] of [[-11,0],[-1,-1],[11,-1],[6,2]])R(g,P.leafD,X+a,Y+b,2,1);for(const [a,b] of [[-5,-1],[2,1],[8,-2]])R(g,P.white,X+a,Y+b,3,2);
 for(const k of [0,1])for(let i=0;i<10;i++){g.globalAlpha=Math.max(0,.85-i*.08);R(g,P.white,X-7+k*14+Math.round(Math.sin(clock*4+i*.7+k*2)*2),Y-8-i*2-Math.round((clock*6)%2),2,2)}g.globalAlpha=1};
ART.stew=function(g,x,y,clock){const f=Math.floor(clock*8)%16;put(g,'stew'+f,64,64,32,30,x,y,(g,X,Y)=>stewP(g,X,Y,f/8))};   // 냉이된장국 뚝배기 128×128
// 장 사진: 얼굴 줄 + 손 흔듦·반짝(글자·숫자 없음)
ART.photo=function(g,x,y,w,h,ph,clock){x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);R(g,P.ink,x-1,y-1,w+2,h+2);R(g,P.white,x,y,w,h);R(g,P.straw,x+3,y+3,w-6,h-10);for(let i=0;i<w-6;i+=8)R(g,(i/8)%2?P.white:P.orange,x+3+i,y+3,Math.min(8,w-6-i),6);const f=(ph&&ph.f)||[];if(!f.length){blit2(g,ICON.basket,x+(w>>1)-16,y+h-32);return}
 const n=f.length,st=Math.min(30,Math.floor((w-36)/Math.max(1,n-1))),x0=x+Math.round((w-28-st*(n-1))/2);for(let i=0;i<n;i++){const k=f[i],m=PEOPLE[k],X=x0+i*st,Y=y+h-7-26;if(!m)continue;const hop=ph.c&&ph.c.includes(k)?Math.floor(clock*4+i)%2*2:0;g.drawImage(up(m['00']),0,0,28,26,X,Y-hop,28,26);if(hop){R(g,P.coin,X+12,Y-6,2,2);R(g,P.coin,X+4,Y-3,2,2)}if(ph.w&&ph.w.includes(k)){const u=Math.floor(clock*3+i)%2*2;R(g,P.ink,X+21,Y+6-u,6,8);R(g,P.skin,X+22,Y+7-u,4,5)}}};
ART.stampRing=function(g,x,y,w,on,red,big){R(g,P.ink,x,y,w,w);R(g,P.wall,x+1,y+1,w-2,w-2);if(!on)return;const c=x+w/2,d=y+w/2,r=(w-5)/2+(big?2:0);g.lineWidth=2;g.strokeStyle=red?P.red:P.redD;g.beginPath();g.arc(c,d,r,0,Math.PI*2);g.stroke();R(g,red?P.red:P.redD,Math.round(c-2),Math.round(d-2),4,4)};
ART.plate=function(g,x,y,k){put(g,'plate'+k,12,8,6,4,x,y,(g,x,y)=>{R(g,P.ink,x-4,y,9,4);R(g,P.white,x-3,y+1,7,2);if(k==='cake'){R(g,P.red,x-2,y-1,2,2);R(g,P.wall,x+1,y-1,2,2)}else R(g,P.coin,x-1,y,3,1)})};
ART.sprout=function(g,x,y,f){const im=CROP['gamja'+(f?1:2)+'03'];if(im)blit2(g,im,x-16,y-28)};   // 씨감자 싹(1장 끝)
window.TBDraw=ART;
})();
