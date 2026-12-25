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
ART.bed=function(g,x,y,p){const wet=p.s===2&&p.w;put(g,'bed'+(p.s===0?'h'+Math.min(2,p.h||0):wet?'w':'t'),24,24,0,0,x,y,g=>{
 if(p.s===0){R(g,P.soilL,0,0,24,24);R(g,P.soil,0,22,24,2);R(g,P.soil,0,0,1,24);for(const [a,b,w] of [[3,4,3],[15,7,3],[7,14,2],[18,17,2],[10,10,2]]){R(g,P.woodL,a,b,w,1);R(g,P.soil,a,b+1,w,1)}R(g,P.roofL,19,4,2,2);R(g,P.roofL,3,18,2,1);
  if(p.h>=1){R(g,P.soilD,2,9,9,1);R(g,P.soilD,10,10,7,1);R(g,P.soil,4,12,8,2)}if(p.h>=2)R(g,P.soilD,7,16,11,1);return}
 R(g,P.soilD,0,0,24,24);const a=wet?P.wet:P.soil,b=wet?P.soilD:P.soilL;for(let i=0;i<4;i++){R(g,a,1,i*6,22,5);R(g,b,1,i*6,22,1);for(let q=0;q<4;q++)R(g,wet?P.ink:P.soilD,2+Math.floor(hash(i,q,71)*19),i*6+2+(q%2),1,1)}if(wet){R(g,P.blue,5,9,2,1);R(g,P.blue,16,15,2,1)}})};
// 작물(두둑 위): 네 포기. o={sx 흔들림, st 늘어남}
const CP=[[-3,-13],[19,-13],[-3,11],[19,11]];
ART.crop=function(g,x,y,c,stage,mode,q,o){o=o||{};const im=CROP[c+stage+mode+(q>=3?3:2)];if(!im)return;const u=up(im),ox=Math.round(o.sx||0),st=Math.round(o.st||0);for(const [a,b] of CP)g.drawImage(u,x+a+ox,y+b-st,32,32+st)};
ART.vinylCover=function(g,x,y){g.globalAlpha=.82;put(g,'cover',24,24,0,0,x,y,g=>{R(g,P.vinyl,1,3,22,18);R(g,P.white,1,3,22,1);for(let i=4;i<23;i+=6)R(g,P.white,i,4,1,16);R(g,P.snowS,0,5,1,15);R(g,P.snowS,23,5,1,15);R(g,P.soilL,0,20,24,2)});g.globalAlpha=1};
ART.naengi=function(g,x,y,ready,o){o=o||{};const im=CROP['naengi'+(ready?3:1)+'03'];if(!im)return;const u=up(im),ox=Math.round(o.sx||0),st=Math.round(o.st||0);for(const [a,b] of ready?[[-26,-26],[-4,-22],[-18,-6]]:[[-16,-14]])g.drawImage(u,x+a+ox,y+b-st,32,32+st)};   // x·y = 포기 무더기 가운데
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
ART.hen=function(g,x,y,f,fl){put(g,'hen'+f+(fl?1:0),18,16,9,13,x,y,(g,x,y)=>{const d=fl?-1:1;sh(g,x-4,y,9,1,.3);R(g,P.ink,x-4,y-7,9,7);R(g,P.white,x-3,y-6,7,5);R(g,P.snowS,x-3,y-3,5,2);const hy=f===2?y-5:y-10;R(g,P.ink,x+(d>0?2:-6),hy-1,5,6);R(g,P.white,x+(d>0?3:-5),hy,3,4);R(g,P.red,x+(d>0?3:-4),hy-1,2,1);R(g,P.coin,x+(d>0?6:-6),hy+2,1,1);R(g,P.orange,x-1+(f===1?1:0),y-1,1,2);R(g,P.orange,x+2-(f===1?1:0),y-1,1,2)})};
ART.dog=function(g,x,y,f,fl){put(g,'dog'+(f?1:0)+(fl?1:0),28,16,14,14,x,y,(g,x,y)=>{const d=fl?-1:1,hx=x+6*d;sh(g,x-6,y,13,1,.3);R(g,P.ink,x-6,y-8,13,6);R(g,P.ink,hx-3,y-11,7,7);R(g,P.straw,x-5,y-7,11,4);R(g,P.straw,hx-2,y-10,5,5);R(g,P.ink,hx+d,y-8,1,1);R(g,P.ink,x-5+(f?1:0),y-2,2,2);R(g,P.ink,x+4-(f?1:0),y-2,2,2);R(g,P.ink,x-8*d,y-9+(f?1:0),2,3)})};
const hatP=(g,x,y,k,t)=>{if(k==='hknit'){R(g,P.ink,x-4,y-3,9,5);R(g,P.red,x-3,y-2,7,3);R(g,P.white,x-3,y,7,1);R(g,P.white,x,y-4,1,1)}
 else if(k==='hred'){R(g,P.ink,x-4,y-3,8,4);R(g,P.ink,x+3,y,4,2);R(g,P.red,x-3,y-2,6,2);R(g,P.redD,x+3,y,3,1)}
 else{t=t?1:0;R(g,P.ink,x-6,y-1+t,13,3);R(g,P.ink,x-3,y-4,7,4);R(g,P.straw,x-5,y+t,11,1);R(g,P.straw,x-2,y-3,5,3);R(g,P.red,x-2,y-1,5,1)}};
ART.hat=function(g,x,y,k,tilt){put(g,'hat'+(k||'')+(tilt?1:0),16,10,8,6,x,y,(g,x,y)=>hatP(g,x,y,k,tilt))};
// ───────── 물건(발밑 가운데). o = 지도 옵션 + {sp, clock, S 꾸미기·상태}
const prop=ART.prop={};
function roof(g,x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const row=Math.floor(j/4),k=(i+row*2)%6;let c=P.roof;if(j%4===0)c=P.ink;else if(k===0||j%4===1)c=P.roofL;R(g,c,x+i,y+j,1,1)}}
function snowOn(g,x,y,w){R(g,P.snow,x,y,w,2);for(let i=0;i<w;i+=7)R(g,P.snow,x+i,y+2,4,1)}
prop.house=function(g,x,y,o){const sn=o.sp<.5?1:0;put(g,'house'+sn,92,80,46,78,x,y,g=>{ // 할머니 집: 기와지붕·창호지 문·마루(누르는 곳)
  sh(g,6,74,82,5,.3);R(g,P.ink,3,2,86,46);roof(g,4,3,84,44);R(g,P.roofL,3,46,86,1);R(g,P.ink,0,47,92,2);R(g,P.ink,0,44,3,3);R(g,P.ink,89,44,3,3);if(sn){snowOn(g,10,3,26);snowOn(g,50,7,22)}
  R(g,P.wall,7,49,78,14);sh(g,7,49,78,2,.25);for(const px of [7,27,45,63,83])R(g,P.wood,px,49,2,14);for(const [a,b] of [[9,27],[29,45],[47,63],[65,83]]){R(g,P.white,a+1,50,b-a-2,12);for(let i=a+1;i<b-1;i+=3)R(g,P.woodL,i,50,1,12);R(g,P.woodL,a+1,55,b-a-2,1)}
  R(g,P.ink,8,62,76,10);R(g,P.woodL,9,63,74,7);for(let i=9;i<83;i+=5)R(g,P.wood,i,63,1,7);R(g,P.wood,9,70,74,1);R(g,P.ink,11,72,3,4);R(g,P.ink,78,72,3,4);R(g,P.roofL,37,73,18,4);R(g,P.snowS,38,73,16,1);
  R(g,P.white,41,71,3,2);R(g,P.white,46,71,3,2); // 고무신
  R(g,P.ink,72,0,11,13);R(g,P.soil,73,2,9,10);R(g,P.soilL,73,2,9,1);R(g,P.roof,71,0,13,2)})};
prop.neighbor=function(g,x,y,o){const v=o.v||0,sn=o.sp<.5?1:0;put(g,'nb'+v+sn,92,74,46,72,x,y,g=>{sh(g,6,68,82,5,.3);R(g,P.ink,3,2,86,42);
  if(v===2){for(let j=0;j<40;j++)R(g,j%5===0?P.wood:j%5<3?P.straw:P.strawD,4,3+j,84,1)}else if(v===1){for(let j=0;j<40;j++)R(g,j%5===0?P.redD:j%5===1?P.orange:P.red,4,3+j,84,1)}else roof(g,4,3,84,40);
  R(g,P.ink,1,43,90,2);if(sn)snowOn(g,14,3,40);R(g,P.wall,7,45,78,24);sh(g,7,45,78,3,.25);R(g,P.soilL,7,65,78,4);R(g,P.wood,38,48,18,21);R(g,P.woodL,40,50,14,19);R(g,P.wood,47,50,1,19);for(const a of [14,64]){R(g,P.wood,a,50,16,11);R(g,P.vinyl,a+1,51,14,9);R(g,P.wood,a+7,51,1,9)}})};
prop.jars=function(g,x,y){put(g,'jars',36,30,18,27,x,y,g=>{R(g,P.ink,0,4,36,25);R(g,P.roof,1,5,34,23);R(g,P.roofL,1,5,34,2);const j=(a,b,r)=>{for(let q=-r;q<=r;q++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,q*1.1);if(d<=r+.3)R(g,d>r-.8?P.ink:(i<-r/3&&q<0?P.woodL:P.jar),a+i,b+q,1,1)}R(g,P.ink,a-r+1,b-r-1,2*r-1,3);R(g,P.soilD,a-r+2,b-r-1,2*r-3,1)};j(8,10,6);j(23,10,6);j(6,21,5);j(18,21,5);j(29,21,4)})};
prop.jarsS=function(g,x,y){put(g,'jarsS',20,18,10,16,x,y,g=>{sh(g,1,14,18,3);for(const [a,h] of [[1,14],[11,10]]){R(g,P.ink,a,16-h,8,h);R(g,P.jar,a+1,17-h,6,h-2);R(g,P.woodL,a+2,19-h,1,h-6)}})};
prop.woodpile=function(g,x,y){put(g,'woodpile',28,18,14,16,x,y,g=>{sh(g,1,14,27,3);for(let j=0;j<3;j++)for(let i=0;i<5-(j%2);i++){const a=1+i*5+(j%2)*2,b=11-j*5;R(g,P.ink,a,b,6,6);R(g,P.woodL,a+1,b+1,4,4);R(g,P.wood,a+2,b+2,2,2)}})};
prop.stack=function(g,x,y){put(g,'stack',22,24,11,22,x,y,g=>{sh(g,1,20,20,3);R(g,P.ink,2,8,18,14);R(g,P.ink,5,3,12,6);R(g,P.strawD,3,9,16,12);R(g,P.straw,5,5,10,14);R(g,P.wood,3,14,16,1);R(g,P.strawD,10,1,2,4)})};
prop.laundry=function(g,x,y,o){const wv=Math.floor(o.clock*2+x)%4===0?1:0;put(g,'laundry'+(o.v||0)+wv,48,28,24,26,x,y,(g,x,y)=>{const w=wv;sh(g,x-22,y-1,44,2,.2);R(g,P.wood,x-22,y-24,2,24);R(g,P.wood,x+20,y-24,2,24);R(g,P.ink,x-20,y-22,40,1);
 const c=o.v?[P.red,P.white,P.purple]:[P.white,P.blue,P.wall];[[-17,10],[-4,8],[8,10]].forEach(([a,b],i)=>{R(g,P.ink,x+a-1,y-21,b+2,14+w);R(g,c[i],x+a,y-21,b,13+w);R(g,P.snowS,x+a+b-2,y-20,1,12)})})};
prop.coop=function(g,x,y){put(g,'coop',52,38,26,36,x,y,g=>{sh(g,2,32,49,4);R(g,P.ink,2,12,48,22);R(g,P.wood,3,13,46,20);for(let i=3;i<49;i+=5)R(g,P.soil,i,13,1,20);R(g,P.ink,6,18,14,15);R(g,P.soilD,7,19,12,14);R(g,P.ink,25,17,21,12);R(g,P.straw,26,18,19,10);for(let i=26;i<45;i+=4)R(g,P.wood,i,18,1,10);R(g,P.wood,26,22,19,1);R(g,P.ink,0,2,52,12);R(g,P.strawD,1,3,50,10);R(g,P.straw,1,3,50,3);for(let i=3;i<50;i+=6)R(g,P.wood,i,6,1,7)})};
prop.pump=function(g,x,y,o){put(g,'pump'+(o.pump?1:0)+(o.S.can<5?1:0),40,34,18,31,x,y,(g,x,y)=>{x-=9;const up=o.pump;sh(g,x,y-1,20,2);R(g,P.ink,x+3,y-22,8,22);R(g,P.navy,x+4,y-21,6,20);R(g,P.roofL,x+5,y-20,1,18);R(g,P.ink,x+10,y-17,6,4);R(g,P.navy,x+10,y-16,5,2);
 if(up)R(g,P.ink,x+1,y-25,12,2);else{R(g,P.ink,x,y-29,2,9);R(g,P.ink,x+1,y-23,7,2)}R(g,P.ink,x+9,y-9,13,9);R(g,P.roofL,x+10,y-8,11,7);R(g,o.S.can<5?P.blue:P.vinyl,x+11,y-7,9,3)})};
prop.persimmon=function(g,x,y,o){const b=o.sp>.6?1:0;put(g,'pers'+b,48,56,24,54,x,y,g=>{sh(g,12,51,24,4);const ln=(x0,y0,x1,y1,w)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let i=0;i<=n;i++){const a=Math.round(x0+(x1-x0)*i/n),c=Math.round(y0+(y1-y0)*i/n);R(g,P.ink,a-1,c,w+2,2)}for(let i=0;i<=n;i++){const a=Math.round(x0+(x1-x0)*i/n),c=Math.round(y0+(y1-y0)*i/n);R(g,P.wood,a,c,w,1)}};
  R(g,P.ink,20,26,9,28);R(g,P.wood,21,27,7,26);R(g,P.woodL,22,28,2,22);ln(23,28,8,14,2);ln(26,28,40,12,2);ln(24,28,22,8,2);ln(12,18,4,18,1);ln(36,17,45,20,1);ln(23,16,31,6,1);
  if(b)for(const [a,c] of [[5,11],[13,10],[38,8],[43,15],[24,4],[30,2]]){R(g,P.leafL,a,c,3,2);R(g,P.leaf,a+1,c+2,2,1)}for(const [a,c] of [[6,20],[39,19]]){R(g,P.ink,a-1,c-1,6,6);R(g,P.orange,a,c,4,4);R(g,P.coin,a,c,1,1)}})};
prop.scarecrow=function(g,x,y,o){put(g,'scare'+Math.round(o.wob||0)+(o.noHat?1:0)+(o.lost?1:0)+(o.S.eq.hat||''),28,40,14,37,x,y,(g,x,y)=>{const w=Math.round(o.wob||0);sh(g,x-6,y-1,12,2);R(g,P.ink,x-1,y-26,3,27);R(g,P.ink,x-11,y-19,23,3);R(g,P.wood,x,y-25,1,25);R(g,P.wood,x-10,y-18,21,1);R(g,P.ink,x-6,y-18,13,12);R(g,P.straw,x-5,y-17,11,10);R(g,P.red,x-5,y-13,11,1);R(g,P.blue,x-3,y-11,3,3);
 R(g,P.ink,x-4+w,y-28,9,9);R(g,P.wall,x-3+w,y-27,7,7);R(g,P.ink,x-2+w,y-25,1,2);R(g,P.ink,x+2+w,y-25,1,2);R(g,P.ink,x-1+w,y-22,3,1);if(!o.noHat)hatP(g,x+w+(o.lost?2:0),y-28,o.S.eq.hat,o.lost)})};
prop.wallV=function(g,x,y,o){put(g,'wallV'+o.len,14,(o.len>>1)+2,4,0,x,y,(g,x,y)=>{for(let q=0;q<(o.len>>1);q+=8){R(g,P.ink,x-3,y+q,11,8);R(g,hash(1,q,61)>.5?P.roofL:P.snowS,x-1,y+q+1,8,3);R(g,hash(1,q,62)>.5?P.roofL:P.snowS,x-1+(q%16?3:0),y+q+5,5,2);R(g,P.roof,x-3,y+q,2,8)}sh(g,x+8,y,3,(o.len>>1),.2)})};
prop.fenceV=function(g,x,y,o){put(g,'fenceV'+o.len+o.S.eq.fence,10,(o.len>>1)+12,4,6,x,y,(g,x,y)=>{const st=o.S.eq.fence,po=st==='fpaint'?P.blue:P.strawD,ra=st==='fpaint'?P.white:P.straw;for(let q=0;q+6<=(o.len>>1);q+=7){R(g,P.ink,x-2,y+q-5,5,11);R(g,po,x-1,y+q-4,3,9);R(g,ra,x-1,y+q-4,3,1);if(st==='fflower'&&q%14===0){R(g,P.leaf,x-3,y+q,2,3);R(g,q%28?P.red:P.white,x-3,y+q-1,2,2)}}})};
prop.fenceH=function(g,x,y,o){put(g,'fenceH'+o.len+o.S.eq.fence,(o.len>>1)+6,20,2,15,x,y,(g,x,y)=>{const st=o.S.eq.fence,po=st==='fpaint'?P.blue:P.strawD,ra=st==='fpaint'?P.white:P.straw;sh(g,x,y,(o.len>>1),2,.2);R(g,P.ink,x,y-9,(o.len>>1),3);for(let q=0;q<(o.len>>1);q+=8){R(g,P.ink,x+q-1,y-13,5,14);R(g,po,x+q,y-12,3,12);R(g,ra,x+q,y-12,3,1)}R(g,ra,x,y-8,(o.len>>1),1);
 if(st==='fflower')for(let q=4;q<(o.len>>1);q+=12){R(g,P.leaf,x+q-1,y-9,5,2);R(g,q%24===4?P.red:P.white,x+q,y-11,2,2)}})};
prop.pole=function(g,x,y,o){if(!o.hide)put(g,'pole',20,66,10,62,x,y,(g,x,y)=>{sh(g,x-3,y,9,2);R(g,P.ink,x-2,y-60,5,61);R(g,P.wood,x-1,y-59,3,59);R(g,P.woodL,x-1,y-59,1,59);R(g,P.ink,x-8,y-56,17,3);R(g,P.woodL,x-7,y-56,15,1)});
 if(o.wire){g.globalAlpha=.5;for(let i=0;i<o.wire;i+=3)R(g,P.ink,Math.round(x)+i,Math.round(y)-112+Math.round(Math.sin(i/o.wire*Math.PI)*18),3,1);g.globalAlpha=1}};
prop.mailbox=function(g,x,y){put(g,'mail',18,24,8,21,x,y,(g,x,y)=>{sh(g,x-4,y-1,9,2);R(g,P.ink,x-1,y-10,3,10);R(g,P.ink,x-6,y-19,13,10);R(g,P.red,x-5,y-18,11,8);R(g,P.white,x-3,y-15,6,1)})};
prop.sign=function(g,x,y){put(g,'sign',24,26,11,23,x,y,(g,x,y)=>{sh(g,x-4,y-1,9,2);R(g,P.ink,x-1,y-16,3,16);R(g,P.ink,x-9,y-22,19,9);R(g,P.woodL,x-8,y-21,17,7);R(g,P.wood,x-5,y-18,8,1);R(g,P.wood,x+2,y-20,1,5)})};
prop.tree=function(g,x,y,o){const k=o.k,b=o.sp>.6?1:0;const crown=(g,cs,c)=>{for(const [cx,cy,r] of cs)for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j)*1.05);R(g,P.ink,cx-w,cy+j,w*2+1,1)}for(const [cx,cy,r0] of cs){const r=r0-1;for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j)*1.05);R(g,c[0],cx-w,cy+j,w*2+1,1);if(j<r*.35)R(g,c[1],cx-w,cy+j,Math.max(1,w*2-3),1);if(j<-r*.3)R(g,c[2],cx-w+1,cy+j,Math.max(1,w),1)}}};
 if(k==='pine')put(g,'pine',38,56,19,53,x,y,g=>{sh(g,7,50,24,5);R(g,P.ink,16,40,7,14);R(g,P.wood,17,41,5,12);for(const [cy,w,h] of [[34,17,14],[23,14,13],[12,10,12]]){for(let j=0;j<h;j++){const ww=Math.round(w*(j+2)/(h+1));R(g,P.ink,19-ww-1,cy-h+j+8,ww*2+3,2);R(g,j>h-4?P.leafD:P.leaf,19-ww,cy-h+j+8,ww*2+1,1);if(j<h-5)R(g,P.leafL,19-ww+1,cy-h+j+8,Math.max(1,ww>>1),1)}}});
 else if(k==='big')put(g,'big'+b,78,92,39,88,x,y,g=>{sh(g,14,84,52,6);R(g,P.ink,32,48,15,41);R(g,P.wood,33,49,13,39);R(g,P.woodL,35,50,3,36);crown(g,[[20,40,17],[58,40,17],[39,26,24],[39,46,16]],b?[P.leafD,P.leaf,P.leafL]:[P.soil,P.wood,P.woodL])});
 else if(k==='plum'&&b)put(g,'plum1',40,46,20,43,x,y,g=>{sh(g,8,40,24,4);R(g,P.ink,17,24,7,19);R(g,P.wood,18,25,5,17);crown(g,[[12,20,10],[27,20,10],[20,13,12]],[P.snowS,P.wall,P.white]);for(let i=0;i<16;i++)R(g,i%3?P.red:P.skin,5+Math.floor(hash(i,1,88)*28),7+Math.floor(hash(i,2,88)*19),1,1)});
 else put(g,'bare',40,46,20,43,x,y,g=>{sh(g,9,40,22,4);R(g,P.ink,17,20,7,23);R(g,P.wood,18,21,5,21);R(g,P.woodL,19,22,1,18);const br=(x0,y0,x1,y1)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let i=0;i<=n;i++){const a=Math.round(x0+(x1-x0)*i/n),c=Math.round(y0+(y1-y0)*i/n);R(g,P.ink,a,c,2,2);if(i%3)R(g,P.woodL,a,c,1,1)}};br(19,23,6,10);br(21,23,33,9);br(20,22,19,4);br(11,15,3,16);br(28,14,37,16);br(20,12,27,3)})};
prop.bamboo=function(g,x,y){put(g,'bamboo',60,64,30,60,x,y,g=>{sh(g,2,57,56,5);for(let i=0;i<11;i++){const a=3+i*5+(i*7)%3,t=2+(i*11)%13;R(g,P.ink,a-1,t,4,58-t);R(g,i%2?P.leaf:P.leafD,a,t,2,58-t);for(let q=t+5;q<56;q+=8)R(g,P.leafL,a,q,2,1);R(g,P.leaf,a+2,t+3,6,2);R(g,P.leafD,a-5,t+8,5,2);R(g,P.leafL,a+2,t+14,5,1);R(g,P.leafD,a-4,t+22,4,2)}})};
prop.vinylhouse=function(g,x,y){put(g,'vh',94,44,47,41,x,y,g=>{sh(g,3,38,90,5);R(g,P.ink,2,8,90,33);R(g,P.ink,8,3,78,6);R(g,P.vinyl,3,9,88,31);R(g,P.white,9,4,76,5);for(let i=3;i<91;i+=11)R(g,P.snowS,i,6,2,34);R(g,P.snowS,3,24,88,1);R(g,P.wood,40,20,14,20);R(g,P.woodL,41,21,12,19)})};
prop.snowman=function(g,x,y,o){put(g,'snow'+(Math.floor(o.clock*4)%2),32,26,14,23,x,y,(g,x,y)=>{const f=Math.floor(o.clock*4)%2;sh(g,x-8,y-1,16,2);R(g,P.ink,x-7,y-11,15,11);R(g,P.ink,x-5,y-20,11,10);R(g,P.white,x-6,y-10,13,9);R(g,P.white,x-4,y-19,9,8);R(g,P.snowS,x-6,y-3,13,2);R(g,P.ink,x-2,y-17,1,1);R(g,P.ink,x+2,y-17,1,1);R(g,P.orange,x,y-15,4,1);R(g,P.red,x-5,y-12,11,2);R(g,P.red,x+4,y-11,2,4+f);R(g,P.wood,x-11,y-10,5,1);R(g,P.wood,x+7,y-11,5,1)})};
prop.bench=function(g,x,y){put(g,'bench',34,14,17,10,x,y,(g,x,y)=>{sh(g,x-15,y,30,2);R(g,P.ink,x-15,y-8,30,5);R(g,P.woodL,x-14,y-7,28,3);R(g,P.soilD,x-12,y-3,2,4);R(g,P.soilD,x+10,y-3,2,4)})};
// ── 장터 물건
const GOODS={fish:[P.roofL,P.white],puff:[P.white,P.straw],fruit:[P.orange,P.coin],herb:[P.leafD,P.leafL]};
function canopy(g,x,y,w,h,c1,c2,flower){R(g,P.ink,x-1,y-1,w+2,h+2);for(let i=0;i<w;i+=8){const c=(i/8)%2?c2:c1;R(g,c,x+i,y,Math.min(8,w-i),h);R(g,P.ink,x+i,y+h,Math.min(8,w-i),5);R(g,c,x+i+1,y+h-1,Math.min(6,w-i),5)}g.globalAlpha=.18;R(g,P.ink,x,y+h-6,w,6);R(g,P.white,x,y,w,3);g.globalAlpha=1;if(flower)for(let i=6;i<w-4;i+=13){R(g,i%2?P.red:P.purple,x+i,y+5+(i%3)*3,3,3);R(g,P.leaf,x+i+3,y+7+(i%3)*3,2,1)}}
prop.stall=function(g,x,y,o){const w=47;put(g,'stall'+o.c+o.g,w+6,56,(w>>1)+3,53,x,y,g=>{sh(g,4,51,w,4);R(g,P.wood,5,14,2,38);R(g,P.wood,w-1,14,2,38);R(g,P.ink,3,35,w,17);R(g,P.woodL,4,36,w-2,6);R(g,P.wood,4,42,w-2,9);for(let i=4;i<w;i+=9)R(g,P.soil,i,42,1,9);
  const [a,b]=GOODS[o.g]||GOODS.herb;for(let i=0;i<4;i++){const q=5+i*11;R(g,P.ink,q,30,10,8);R(g,P.wood,q+1,34,8,3);R(g,a,q+1,31,8,3);R(g,b,q+2,31,2,1);R(g,b,q+5,32,3,1)}canopy(g,3,2,w,13,P[o.c],P.white)})};
// 우리 좌판(폭 w 화면 틀 픽셀): 탁자와 차양을 따로 그려 주인공이 그 사이에 선다. x 가운데, y 탁자 발치
ART.ourStallTable=function(g,x,y,w,o){const gf=o.gift||{},h=w>>1;put(g,'tab'+w+(gf.fan?1:0)+(gf.hat?1:0)+(gf.sign?1:0),h+4,34,(h>>1)+2,30,x,y,(g,x,y)=>{w=h;const a=x-(w>>1);sh(g,a+2,y-1,w,4,.28);R(g,P.ink,a,y-27,w,27);R(g,P.woodL,a+1,y-26,w-2,11);R(g,P.wood,a+1,y-15,w-2,14);for(let i=0;i<w;i+=13)R(g,P.soil,a+i,y-15,1,14);R(g,P.straw,a+1,y-26,w-2,1);
 if(gf.fan){R(g,P.ink,a+w-17,y-12,13,8);for(let i=0;i<11;i++)R(g,i%2?P.red:P.white,a+w-16+i,y-11,1,6)}if(gf.hat){R(g,P.ink,a+5,y-9,15,3);R(g,P.ink,a+8,y-12,9,4);R(g,P.straw,a+6,y-8,13,1);R(g,P.straw,a+9,y-11,7,3);R(g,P.red,a+9,y-9,7,1)}
 if(gf.sign){R(g,P.ink,a+(w>>1)-17,y-15,34,14);R(g,P.wall,a+(w>>1)-16,y-14,32,12);g.drawImage(BUNDLE.sangchu,a+(w>>1)-16,y-15);R(g,P.red,a+(w>>1)+2,y-11,2,2);R(g,P.red,a+(w>>1)+5,y-11,2,2);R(g,P.red,a+(w>>1)+2,y-9,5,2)}})};
ART.ourStallRoof=function(g,x,y,w,cloth){const h=w>>1;put(g,'roof'+w+(cloth||''),h+8,72,(h>>1)+4,70,x,y,(g,x,y)=>{w=h;const a=x-(w>>1),top=y-65;R(g,P.wood,a+3,top+14,3,28);R(g,P.wood,a+w-6,top+14,3,28);canopy(g,a-2,top,w+4,18,cloth==='cred'?P.red:cloth==='cblue'?P.blue:P.wall,cloth==='cred'||cloth==='cblue'?P.white:cloth==='cflower'?P.wall:P.snowS,cloth==='cflower')})};
ART.crate=function(g,x,y){put(g,'crate',30,12,15,10,x,y,(g,x,y)=>{R(g,P.ink,x-14,y-8,28,9);R(g,P.wood,x-13,y-7,26,7);R(g,P.woodL,x-13,y-7,26,2)})};
prop.shop=function(g,x,y,o){const w=o.w,k=o.k,sn=o.sp<.5?1:0;put(g,'shop'+w+k+sn,w+8,64,(w>>1)+4,61,x,y,g=>{sh(g,4,59,w,5);const wall=[P.wall,P.snowS,P.straw,P.wall][k],rc=[P.leafD,P.navy,P.redD,P.soilD][k];R(g,P.ink,3,12,w+2,50);R(g,wall,4,13,w,48);R(g,P.ink,0,0,w+8,15);R(g,rc,1,1,w+6,13);for(let i=4;i<w+6;i+=6)R(g,P.ink,i,3,1,11);if(sn)snowOn(g,8,1,w>>1);R(g,P.ink,8,17,w-8,11);R(g,P.wood,9,18,w-10,9);
  // 그림 간판(글자 없음)
  const c=4+(w>>1);if(k===0){R(g,P.white,c-9,20,18,5);R(g,P.leafL,c-9,22,18,1)}else if(k===1){R(g,P.roofL,c-8,21,14,2);R(g,P.woodL,c+4,19,3,7)}else if(k===2){R(g,P.red,c-3,18,2,9);R(g,P.white,c-1,18,2,9);R(g,P.blue,c+1,18,2,9)}else{R(g,P.coin,c-7,20,6,5);R(g,P.orange,c+1,20,6,5)}
  R(g,P.ink,12,32,w-46,19);R(g,P.vinyl,13,33,w-48,17);R(g,P.white,15,35,6,10);R(g,P.wood,13,42,w-48,1);R(g,P.soilL,4,55,w,6);R(g,P.ink,w-26,31,22,30);R(g,P.woodL,w-25,32,20,29);R(g,P.vinyl,w-22,35,14,12)})};
prop.gukbap=function(g,x,y,o){const w=o.w,sn=o.sp<.5?1:0;put(g,'gukbap'+sn,w+8,68,(w>>1)+4,65,x,y,g=>{sh(g,4,63,w,5);R(g,P.ink,3,14,w+2,52);R(g,P.wall,4,15,w,50);R(g,P.ink,0,0,w+8,20);roof(g,1,1,w+6,18);if(sn)snowOn(g,10,1,44);R(g,P.ink,12,22,46,14);R(g,P.wood,13,23,44,12);
  R(g,P.wood,8,38,50,27);for(const a of [10,34]){R(g,P.white,a,40,22,24);for(let i=5;i<22;i+=5)R(g,P.woodL,a+i,40,1,24);R(g,P.woodL,a,51,22,1)}R(g,P.ink,68,28,30,20);R(g,P.woodL,69,29,28,18);R(g,P.vinyl,71,31,11,14);R(g,P.vinyl,84,31,11,14);R(g,P.soilL,60,58,44,7);R(g,P.wood,64,24,1,34)})};
ART.gukbapSign={dx:-40,dy:-92};   // 가게 발밑 가운데에서 간판 글자 자리까지
prop.pot=function(g,x,y){put(g,'pot',40,34,20,31,x,y,g=>{sh(g,3,29,34,4);R(g,P.ink,4,14,32,18);R(g,P.soilL,5,15,30,16);for(let i=0;i<30;i+=6)R(g,P.soil,5+i,15+(i%4),1,16);R(g,P.ink,13,20,14,12);R(g,P.orange,15,24,10,8);R(g,P.coin,18,27,4,5);R(g,P.ink,1,6,38,9);R(g,P.roof,2,7,36,7);R(g,P.roofL,3,7,34,2);R(g,P.straw,6,8,28,2);R(g,P.leaf,10,8,3,1);R(g,P.leaf,22,8,3,1)})};ART.potSteam={dx:0,dy:-52};
prop.crates=function(g,x,y){put(g,'crates',30,26,15,23,x,y,g=>{sh(g,1,21,28,3);R(g,P.ink,1,10,28,14);R(g,P.woodL,2,11,26,12);R(g,P.wood,2,16,26,1);R(g,P.wood,15,11,1,12);R(g,P.leaf,4,6,8,5);R(g,P.leafL,5,6,4,2);R(g,P.orange,18,7,7,4)})};
// 손님 앞 멍석(누르지 않음)
prop.rug=function(g,x,y,o){const w=o.w>>1,h=o.h>>1;put(g,'rug'+w,w,h,w>>1,h-2,x,y,g=>{R(g,P.ink,0,0,w,h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)R(g,(x+((y>>1)%2)*2)%4<2?P.straw:P.strawD,x,y,1,1);R(g,P.redD,3,1,1,h-2);R(g,P.redD,w-4,1,1,h-2)})};
prop.mat=function(g,x,y,o){put(g,'mat'+o.g,76,34,38,30,x,y,g=>{R(g,P.ink,0,10,76,22);for(let i=0;i<74;i+=3)for(let j=0;j<20;j+=4)R(g,(i+j)%2?P.straw:P.strawD,1+i,11+j,3,4);const ks=['spinach','naengi','yeolmu','sangchu','jjokpa'];for(let i=0;i<3;i++){R(g,P.ink,6+i*23,16,20,11);R(g,P.woodL,7+i*23,20,18,6);g.drawImage(BUNDLE[ks[(o.g+i)%5]],9+i*23,7)}})};
prop.handcart=function(g,x,y){put(g,'handcart',52,32,26,29,x,y,g=>{sh(g,4,27,44,4);R(g,P.ink,4,8,36,15);R(g,P.wood,5,9,34,13);R(g,P.woodL,5,9,34,3);R(g,P.ink,39,12,12,2);for(let i=0;i<4;i++)g.drawImage(BUNDLE[['yeolmu','sangchu','jjokpa','naengi'][i]],5+i*8,-3);for(const a of [12,32]){R(g,P.ink,a-5,18,11,11);R(g,P.roofL,a-4,19,9,9);R(g,P.ink,a-1,22,3,3)}})};
prop.well=function(g,x,y){put(g,'well',34,42,17,39,x,y,g=>{sh(g,2,37,31,4);R(g,P.ink,3,20,28,20);for(let j=0;j<18;j+=5)for(let i=0;i<26;i+=6)R(g,(i+j)%4?P.roofL:P.snowS,4+i+((j/5)%2?1:0),21+j,5,4);R(g,P.navy,8,20,18,5);R(g,P.wood,4,2,3,20);R(g,P.wood,27,2,3,20);R(g,P.ink,2,0,30,4);R(g,P.woodL,3,1,28,2);R(g,P.ink,16,4,1,9);R(g,P.woodL,13,12,8,6)})};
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
ART.coinTub=function(g,x,y,n,upp){x=Math.round(x);y=Math.round(y);sh(g,x-17,y-2,34,3);const c=up(ICON.coinS);for(let i=0;i<Math.min(15,n);i++)blit(g,c,x-20+(i%3)*12,y-26-Math.floor(i/3)*4-(upp?2:0));blit2(g,ICON.basket,x-16,y-23)};
ART.sunBar=function(g,x,y,w,f,night,k){const s=11*k;R(g,P.ink,x,y+(s>>1)-2,w,5);R(g,P.soilL,x+1,y+(s>>1)-1,w-2,3);R(g,f>.72?P.orange:P.coin,x+1,y+(s>>1)-1,Math.round((w-2)*f),3);ART.icon(g,night?'moon':'sun',x+Math.round((w-s)*f),y,k)};
ART.days=function(g,x,y,cw,day,done,mk){for(let d=1;d<=8;d++){const X=x+(d-1)*cw,now=d===day;R(g,P.ink,X,y,cw-1,6);R(g,now?P.coin:mk(d)?P.red:P.wall,X+1,y+1,cw-3,4);if(d<day||(now&&done))R(g,P.soilL,X+1,y+2,cw-3,2)}};   // 여덟 날 칸(빨강 = 장날)
// 말풍선: x 가운데, y 꼬리 끝. edge 테두리 색 이름, n 단 수, o={wait, regular, preview, urge, clock}
ART.bubble=function(g,x,y,t,edge,n,o){o=o||{};x=Math.round(x);y=Math.round(y);const w=n>1?50:40,h=36,X=x-(w>>1),Y=y-h-7;R(g,P.ink,X+3,Y,w-6,h);R(g,P.ink,X,Y+3,w,h-6);R(g,P.ink,X+1,Y+1,w-2,h-2);R(g,P[edge],X+3,Y+1,w-6,h-2);R(g,P[edge],X+1,Y+3,w-2,h-6);R(g,P.white,X+4,Y+3,w-8,h-6);R(g,P.white,X+3,Y+4,w-6,h-8);
 for(let i=0;i<7;i++){const v=7-i;R(g,P.ink,x-v,y-7+i,v*2,1);if(v>1)R(g,P[edge],x-v+1,y-7+i,v*2-2,1)}R(g,P[edge],x-6,y-8,12,1);
 if(n>1){blit2(g,BUNDLE[t],X+2,Y+4);blit2(g,BUNDLE[t],X+20,Y+4);blit2(g,BUNDLE[t],X+11,Y+2)}else blit2(g,BUNDLE[t],x-14,Y+4);if(o.regular)blit2(g,ICON.heart,X+w-12,Y-7);if(o.wait)for(let k=0;k<3;k++)if(Math.floor(o.clock*6)%3>=k)R(g,P.soil,X+11+k*7,Y+h-7,4,4);if(o.urge&&Math.floor(o.clock*4)%2){R(g,P.white,X-7,Y+8,5,2);R(g,P.white,X-7,Y+16,5,2)}return {x:X,y:Y,w,h}};
ART.tie=function(g,xa,xb,y,t,bob){xa=Math.round(xa);xb=Math.round(xb);y=Math.round(y);R(g,P.ink,xa-2,y-1,xb-xa+4,6);R(g,P.ink,xa-2,y-1,6,12);R(g,P.ink,xb-4,y-1,6,12);R(g,P.coin,xa-1,y,xb-xa+2,4);R(g,P.coin,xa-1,y,4,10);R(g,P.coin,xb-3,y,4,10);R(g,P.straw,xa+3,y,xb-xa-6,1);const m=Math.round((xa+xb)/2);ART.slot(g,m-18,y-36-bob,36,36,true);blit2(g,BUNDLE[t],m-14,y-33-bob)}; // 같은 한 단을 바라는 두 사람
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
ART.flower=function(g,x,y){for(const [a,b] of [[0,-6],[6,0],[0,6],[-6,0]])R(g,P.red,x+a-3,y+b-3,6,6);R(g,P.coin,x-3,y-3,6,6)};
ART.plate=function(g,x,y,k){put(g,'plate'+k,12,8,6,4,x,y,(g,x,y)=>{R(g,P.ink,x-4,y,9,4);R(g,P.white,x-3,y+1,7,2);if(k==='cake'){R(g,P.red,x-2,y-1,2,2);R(g,P.wall,x+1,y-1,2,2)}else R(g,P.coin,x-1,y,3,1)})};
ART.shopItem=function(g,it,x,y){put(g,'item'+it.id,20,20,0,0,x,y,g=>{if(it.k==='seed'){g.drawImage(ICON.seed,0,0);g.drawImage(BUNDLE[it.id],6,6)}else if(it.k==='tool')g.drawImage(ICON.vinyl,2,4);   // 가게 물건 40×40
 else if(it.k==='cloth'){const c1=it.id==='cred'?P.red:it.id==='cblue'?P.blue:P.wall;R(g,P.ink,0,3,18,13);for(let i=0;i<16;i++)R(g,Math.floor(i/4)%2?P.white:c1,1+i,4,1,11);if(it.id==='cflower'){R(g,P.red,4,7,3,3);R(g,P.purple,11,10,3,3)}}
 else if(it.k==='hat')hatP(g,9,11,it.id,false);
 else{const po=it.id==='fpaint'?P.blue:P.strawD;for(let i=0;i<4;i++){R(g,P.ink,i*5,2,4,14);R(g,po,1+i*5,3,2,12)}R(g,it.id==='fpaint'?P.white:P.straw,0,7,19,2);if(it.id==='fflower'){R(g,P.red,2,5,2,2);R(g,P.red,12,5,2,2);R(g,P.leaf,4,7,3,2)}}})};
ART.sprout=function(g,x,y,f){const im=CROP['gamja'+(f?1:2)+'03'];if(im)blit2(g,im,x-16,y-28)};   // 씨감자 싹(1장 끝)
window.TBDraw=ART;
})();
