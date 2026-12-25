/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 손놀이: 부엌 손놀림 여섯 + 작은 놀이 아홉. 네 가지 손맛(문지르기·때 맞추기·자리 누르기·움직이는 것 잡기)만 쓴다.
   지는 일이 없다: 두 번 놓치면 말없이 느려지고 넓어진다. 모두 엄지 하나(누르기·문지르기)로 된다. 화면 좌표만 쓴다.
   TBPlay.open(id,cook,tip,L) → {upd(dt),draw(U),down(x,y),move(x,y),up(x,y),auto(),done} · U={g,L,tx,ART,clock,sfx,panel} */
(function(){'use strict';
const COOK={namul:['rub','namul'],dallae:['rub','bibim'],geotjeori:['rub','geot',1],soup:['gauge','soup',2],pajeon:['gauge','pajeon',1],beomuri:['gauge','ssuk',2]};
const PLAY={sprout:'spots',eyes:'spots',plant:'spots',ditch:'spots',fog:'fog',ball:'ball',popcorn:'gauge',vinyl:'vinyl',table:'rub'};
const lerp=(a,b,q)=>a+(b-a)*q;
function open(id,cook,tip,L){const c=cook?COOK[id]:null,mech=c?c[0]:PLAY[id];if(!mech)return null;const W=L.W,H=L.H,cx=W/2,cy=Math.round(H*(L.mode==='P'?.44:.46)),o={id,mech,tip,t:0,T:0,p:0,n:0,miss:0,done:0,end:0,px:null,fx:[],msg:'',mt:0,cook:c&&c[1]};
 const say=s=>{o.msg=s;o.mt=1},win=()=>{if(!o.end){o.end=.9;o.snd='happy'}},burst=(x,y,n,cols,v)=>{for(let i=0;i<n;i++){const a=Math.random()*6.28,s=(v||60)*(.4+Math.random());o.fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,l:.7,c:cols[i%cols.length],s:2+i%3})}};
 const tol=()=>o.miss>=2?1.7:1,slow=()=>o.miss>=2?.6:1;
 // ── 자리
 if(mech==='spots'){const N=id==='ditch'?6:id==='plant'?5:6;o.sp=[];for(let i=0;i<N;i++){const P2=L.mode==='P',cols=3;let x,y;if(id==='ditch'){x=cx+(i-(N-1)/2)*Math.min(58,(W-60)/N);y=cy-34+i*14+(i%2)*8}else if(id==='plant'){x=cx+(i-(N-1)/2)*Math.min(66,(W-50)/N);y=cy+18}else{x=cx+(i%cols-1)*Math.min(92,(W-70)/3);y=cy-34+Math.floor(i/cols)*74}o.sp.push({x,y,d:0,q:0})}o.order=id==='ditch'||id==='plant';o.box={x:cx-Math.min(W/2-10,160),y:cy-92,w:Math.min(W-20,320),h:184}}
 if(mech==='ball'){o.b={x:cx+W*.36,z:0,dir:-1,sp:150};o.need=3}
 if(mech==='vinyl'){o.b={x:cx,y:cy};o.need=3}
 if(mech==='fog'){o.need=3;o.side=1}
 if(mech==='gauge'){o.need=c?c[2]:1;o.m=0;o.dir=1}
 const near=(q,x,y,r)=>Math.hypot(x-q.x,y-q.y)<r*tol();
 function spot(x,y,tap){const L2=o.sp,first=L2.findIndex(q=>!q.d);for(let i=0;i<L2.length;i++){const q=L2[i];if(q.d||!near(q,x,y,30))continue;if(o.order&&i!==first){if(tap){o.miss++;o.snd='shake'}return}q.d=1;o.snd=id==='eyes'?'thunk':id==='ditch'?'water':'plant';burst(q.x,q.y,8,['#e8b878','#ffe9cb','#8ab85a'],50);if(L2.every(v=>v.d))win();return}if(tap&&!L2.some(q=>near(q,x,y,30)))o.miss++}
 o.down=(x,y)=>{if(o.end||o.done)return;o.px=x;o.py=y;o.dn=1;
  if(mech==='rub'){o.p+=.035;o.T+=.12;o.snd='step'}
  else if(mech==='gauge'){const z=.13*tol();if(Math.abs(o.m-.54)<z&&o.t>.5){o.n++;o.snd=id==='popcorn'?'pop':'water';o.hit=.35;burst(cx,cy-20,id==='popcorn'?46:16,['#fff7e2','#ffe486','#ffffff'],id==='popcorn'?210:90);if(o.n>=o.need)win();else say('좋다, 한 번 더')}else if(o.t>.5){o.miss++;o.snd='shake';say(o.m<.54?'아직이다':'조금 늦었다')}}
  else if(mech==='spots')spot(x,y,true);
  else if(mech==='ball'){if(o.b.dir<0&&o.b.x<cx-W*.02&&o.b.x>cx-W*.34*tol()){o.b.dir=1;o.b.sp=(170+o.n*30)*slow();o.n++;o.snd='bounce';burst(o.b.x,cy+34,8,['#c9a67a','#ffffff'],60);say(['톡!','와!','한 번 더!'][o.n%3]);if(o.n>=o.need)win()}else if(o.b.dir<0){o.miss++;say('조금 더 가까이 오면')}}
  else if(mech==='vinyl'){if(near(o.b,x,y,46)){o.n++;o.snd='plant';burst(o.b.x,o.b.y,14,['#ffffff','#dbe8f4'],90);if(o.n>=o.need)win();else say(['잡았… 놓쳤다!','끝을 잡았다!'][o.n-1]||'')}else{o.miss++;o.snd='step'}}
  else if(mech==='fog'){const s=x<W/3?0:x<W*2/3?1:2;if(s===o.side){o.n++;o.snd='happy';burst(W*(s+.5)/3,cy,12,['#ffe486','#ffffff'],70);if(o.n>=o.need)win();else{o.side=(s+1+o.n%2)%3;o.t2=0}}else{o.miss++;o.snd='shake';say('그쪽 아니야~')}}};
 o.move=(x,y)=>{if(!o.dn||o.end)return;const d=Math.hypot(x-o.px,y-o.py);o.px=x;o.py=y;if(mech==='rub'){if(c&&c[2]&&d>W*.09){if(o.mt<=0)say('살살, 자는 애 이불 덮듯이');return}const k=d/(W*3.4);o.p+=k;o.T+=k*5;if(Math.random()<.12)o.snd='shake'}else if(mech==='spots'&&id!=='eyes')spot(x,y,false)};
 o.up=()=>{o.dn=0};
 o.auto=()=>{if(mech==='rub'){o.p+=.2;o.T+=.5}else{o.n=9;if(o.sp)o.sp.forEach(q=>q.d=1);win()}};
 o.upd=dt=>{o.t+=dt;if(o.mt>0)o.mt-=dt;if(o.hit>0)o.hit-=dt;for(let i=o.fx.length-1;i>=0;i--){const f=o.fx[i];f.l-=dt;f.vy+=220*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.l<=0)o.fx.splice(i,1)}
  if(o.end){o.end-=dt;if(o.end<=0)o.done=1;return}
  if(mech==='rub'){if(o.dn){o.p+=dt*.03;o.T+=dt*.25}if(o.p>=1)win()}
  if(mech==='gauge'){o.T+=dt;const v=(id==='popcorn'?.36:.5)*slow();o.m+=v*dt*o.dir;if(o.m>=1){o.m=1;o.dir=-1}if(o.m<=0){o.m=0;o.dir=1}}
  if(mech==='ball'){const b=o.b;b.x+=b.dir*b.sp*(W/640+.35)*slow()*dt;b.z=Math.abs(Math.sin(o.t*5))*12;if(b.x>cx+W*.36){b.dir=-1;b.sp=130+o.n*18}if(b.x<cx-W*.4){o.miss++;b.dir=1;b.sp=150;say('도윤이가 다시 굴려 준다')}}
  if(mech==='vinyl'){const v=(o.vt=(o.vt||0)+dt*slow()*(1+.12*o.n));o.b.x=cx+Math.sin(v*1.5)*W*.3;o.b.y=cy+Math.sin(v*2.3+1)*H*.12-10}
  if(mech==='fog')o.t2=(o.t2||0)+dt};
 o.draw=U=>{const {g,tx,ART,clock}=U,F=L.f,P2=L.mode==='P',A=window.FarmArt3,I=A&&A.Items,img=(k,f)=>(o['_'+k]||(o['_'+k]=f().cv())),put=(cv,x,y,k)=>{k=k||1;g.drawImage(cv,Math.round(x-cv.width*k/2),Math.round(y-cv.height*k/2),cv.width*k,cv.height*k)};
  if(o.cook)ART.place(g,'cook',{k:o.cook},o.T*1.8+.3,W,H,P2);
  else{g.fillStyle=id==='fog'?'rgba(219,232,244,.82)':'rgba(43,27,44,.5)';g.fillRect(0,0,W,H)}
  if(mech==='spots'){const b=o.box;ART.panel(g,b.x,b.y,b.w,b.h,id==='sprout'||id==='eyes'?'paper':'wood');
   if(id==='ditch'){g.fillStyle='#4866a4';o.sp.forEach((q,i)=>{if(i&&q.d){const a=o.sp[i-1];for(let k=0;k<=10;k++)g.fillRect(Math.round(lerp(a.x,q.x,k/10))-7,Math.round(lerp(a.y,q.y,k/10))-5,14,10)}})}
   o.sp.forEach((q,i)=>{if(q.d&&q.q<1)q.q=Math.min(1,q.q+.08);const nx=o.order&&!q.d&&o.sp.findIndex(v=>!v.d)===i;
    if(id==='sprout'||id==='eyes'){if(I)put(img('po'+(q.d?1:0)+i%2,()=>I.potato(q.d?1:0,i%2)),q.x+(id==='eyes'&&q.d?-8:0),q.y-Math.sin(q.q*3.14)*16,2);if(id==='eyes'){if(q.d&&I)put(img('po1'+(i+1)%2,()=>I.potato(1,(i+1)%2)),q.x+14,q.y+6,1);else{g.fillStyle='#bd343b';for(let k=-24;k<24;k+=8)g.fillRect(Math.round(q.x+k*.3),Math.round(q.y+k),2,4)}}if(!q.d)ART.mark(g,q.x-28,q.y-28,56,56,.35+.3*Math.sin(clock*5+i))}
    else if(id==='plant'){g.fillStyle='#3d2027';g.beginPath();g.ellipse(q.x,q.y,20,9,0,0,7);g.fill();if(q.d&&I)put(img('ps',()=>I.potato(1)),q.x,q.y-6,1);if(nx)ART.icon(g,'arrow',q.x-9,q.y-52+Math.sin(clock*6)*4,2)}
    else{g.fillStyle=q.d?'#7fb0dd':'#5c3330';g.beginPath();g.ellipse(q.x,q.y,13,9,0,0,7);g.fill();if(nx)ART.icon(g,'arrow',q.x-9,q.y-44+Math.sin(clock*6)*4,2)}})}
  if(mech==='ball'){const gy=cy+46;ART.panel(g,cx-Math.min(W/2-8,250),cy-80,Math.min(W-16,500),170,'green');const mx=cx-W*(P2?.3:.24),kx=cx+W*(P2?.36:.27);ART.who(g,'me',mx,gy+6,2,o.b.dir<0?0:1,null);ART.who(g,'doyun',kx,gy+6,3,o.b.dir>0?0:1,null);ART.item(g,'ball',o.b.x,gy-14-o.b.z,1);if(o.b.dir<0&&o.b.x<cx-W*.02)ART.ring(g,o.b.x,gy-14-o.b.z,28,1,true)}
  if(mech==='vinyl'){const x=o.b.x,y=o.b.y;g.globalAlpha=.82;for(let i=0;i<13;i++){const X=Math.round(x-52+i*8),Y=Math.round(y+Math.sin(clock*7+i*.6)*9-20+Math.abs(i-6)*1.6);g.fillStyle=i%3?'#f3f8fb':'#dbe8f4';g.fillRect(X,Y,8,44)}g.globalAlpha=1;g.fillStyle='#8aa6cf';for(let i=0;i<13;i++)g.fillRect(Math.round(x-52+i*8),Math.round(y+Math.sin(clock*7+i*.6)*9-22+Math.abs(i-6)*1.6),8,2);ART.icon(g,'hand',x-9,y-6,2)}
  if(mech==='fog'){for(let i=0;i<3;i++){const x=W*(i+.5)/3;if(i===o.side){const q=(o.t2*1.1)%1;g.globalAlpha=.7*(1-q);ART.ring(g,x,cy,18+q*40,1,false);g.globalAlpha=1;tx('여기~',x,cy-10-q*22,F.l,'#4866a4','center',{ol:'#ffffff',a:1-q*.6})}}g.globalAlpha=.6;g.fillStyle='#ffffff';for(let i=0;i<14;i++)g.fillRect(Math.round((i*97+clock*20*(1+i%3))%(W+160)-160),Math.round(cy-90+(i*37)%180),150,10);g.globalAlpha=1}
  if(id==='popcorn'){const s=o.m>.35?Math.round(Math.sin(clock*60)*2*o.m):0,x=cx+s,y=cy-10;g.fillStyle='#3d2027';g.fillRect(x-60,y+34,8,34);g.fillRect(x+52,y+34,8,34);const big=o._mc||(I&&(o._mc=(()=>{const {Px,P}=A,{ell,rr,cap}=A._,q=new Px(150,96);q.part(rr(14,20,112,54,26),P.iron,{r:9,k:1.5,base:.5});q.part(ell(26,47,12,26),P.iron,{r:3,base:.65});q.part(ell(116,47,12,26),P.iron,{r:3,base:.65});q.part(cap(126,47,144,47,3,3),P.wood,{r:1});q.part(ell(70,16,9,9),P.stone,{r:2,base:.75});q.part(rr(66,8,8,10,2),P.red,{r:1});return q.outline()})().cv()));if(big)put(big,x,y+8,1.4);if(A&&A.smoke)A.smoke(g,x+30,y-50,clock,1.2+o.m*2,8);if(o.hit>0&&!U.calm){g.globalAlpha=o.hit*1.6;g.fillStyle='#fff7e2';g.fillRect(0,0,W,H);g.globalAlpha=1}if(o.n)tx('뻥!',cx,cy-70,F.x*1.1,'#fff7e2','center',{ol:'#3d2027'})}
  if(id==='table'){const w=Math.min(W-40,300),x=cx-w/2;ART.panel(g,x,cy-60,w,120,'wood');g.globalAlpha=Math.max(0,1-o.p)*.8;g.fillStyle='#c9b8a4';for(let i=0;i<120;i++)g.fillRect(Math.round(x+8+(i*53)%(w-22)),Math.round(cy-50+(i*31)%98),8,6);g.globalAlpha=1;if(o.dn){g.fillStyle='#fff7e2';g.fillRect(Math.round(o.px)-14,Math.round(o.py)-10,28,20)}}
  for(const f of o.fx)ART.dot(g,f.x,f.y,f.s,f.c);
  // 아래 판: 손놀림 한 줄 + 눈금(숫자 없음)
  const bar=mech==='rub'||mech==='gauge',lines=U.wrap(o.tip||'',F.m,Math.min(W-40,340)),w=Math.min(W-16,Math.max(230,...lines.map(s=>U.tw(s,F.m)))+28),h=Math.round(lines.length*F.m*1.32+(bar?28:12)+6),x=Math.round((W-w)/2),y=H-h-(P2?Math.round(H*.07):10);U.panel(x,y,w,h,'paper');lines.forEach((s,i)=>tx(s,cx,y+8+i*F.m*1.32,F.m,'#3d2027','center'));
  if(bar){const bx=x+16,bw=w-32,by=y+h-20;g.fillStyle='#8a5340';g.fillRect(bx-1,by-1,bw+2,12);g.fillStyle='#f3dfb8';g.fillRect(bx,by,bw,10);if(mech==='rub'){g.fillStyle='#7fc161';g.fillRect(bx,by,Math.round(bw*Math.min(1,o.p)),10)}else{const z=.13*tol();g.fillStyle='#7fc161';g.fillRect(Math.round(bx+bw*(.54-z)),by,Math.round(bw*z*2),10)}ART.sprout(g,bx+bw*(mech==='rub'?Math.min(1,o.p):o.m),by+8,1)}
  if(o.mt>0)tx(o.msg,cx,y-F.l*1.7,F.l,'#fff7e2','center',{ol:'#3d2027',a:Math.min(1,o.mt*3)});
  if(o.end>0)tx(o.cook?'됐다!':id==='popcorn'?'':'됐다!',cx,cy-20,F.x,'#f3c24f','center',{ol:'#3d2027'})};
 return o}
window.TBPlay={open,COOK,PLAY};
})();
