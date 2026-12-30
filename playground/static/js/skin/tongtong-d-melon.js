/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 통통 네온런 스킨 '수박 통통'(2027-06-28): 한입 베어 문 수박이 흰 코고무신을 신고 뛴다. 뛰면 씨를 퉤 뱉고, 덩굴손이 용수철처럼 튕긴다
(window.NRS=window.NRS||{})['tongtong-d-melon']=A=>{
const {uni,rim,lgr,rgr,dot,inR,hash}=A,D='#0c3018',PI=Math.PI;
let last=0,tl=0,tv=0,sx=0;
const fit=g=>{g.translate(0,-.12);g.scale(.9,.9)};// 다리가 보이게 몸을 줄이고 올린다
const step=now=>{const dt=Math.min(.05,Math.max(0,now-last));last=now;if(!dt)return;const P=A.P,to=P.g?0:Math.max(-1,Math.min(1,(P.vy||0)/14));tv+=((to-tl)*170-tv*7)*dt;tl+=tv*dt};
// 껍질은 온전한 공, 베어 문 오른쪽은 속살이 한 겹 안쪽
const BITE=[[.36,-.93],[.02,-.58],[-.13,-.12],[-.04,.36],[.3,.9]];
const bite=(q,d=0)=>{BITE.forEach((p,i)=>{if(!i){q.moveTo(p[0]+d,p[1]);return}const o=BITE[i-1];q.quadraticCurveTo((o[0]+p[0])/2-.17+d,(o[1]+p[1])/2+(i<3?-.02:.05),p[0]+d,p[1])})};
const shell=q=>q.arc(0,0,1,0,7);
const fleshP=q=>{bite(q);q.bezierCurveTo(.7,.86,.95,.5,.955,.03);q.bezierCurveTo(.95,-.46,.72,-.82,.36,-.93);q.closePath()};
const outP=q=>{q.moveTo(.36,-.93);q.arc(0,0,1,-1.2,1.25,true);q.bezierCurveTo(.7,.86,.955,.5,.96,.03);q.bezierCurveTo(.955,-.46,.72,-.82,.36,-.93);q.closePath()};
// 공 위의 줄무늬 자리: 꼭지에서 아래로 내려오는 경도선
const pt=(l,f)=>{const x=Math.sin(f)*Math.cos(l),y=-Math.cos(f),z=Math.sin(f)*Math.sin(l),Y=y*.89+z*.455,Z=-y*.455+z*.89,b=.26;return [x*Math.cos(b)+Y*Math.sin(b),-x*Math.sin(b)+Y*Math.cos(b),Z]};
const body=()=>uni('ml',3,g=>{fit(g);
 rim(g,D,[outP]);
 g.save();g.beginPath();outP(g);g.clip();
 g.fillStyle=rgr(g,-.36,-.46,.05,-.05,.02,1.1,'#d3f08a','#8fcf4c','#4fa63a','#1f6b2c');g.fillRect(-1.1,-1.1,2.2,2.2);
 for(let s=0;s<9;s++){const l0=s*PI*2/9+.35,L=[],R=[];for(let i=0;i<=26;i++){const f=.1+i/26*2.9,w=(.15+.05*hash(s*7))*Math.pow(Math.sin(f),.35),j=(i%2?1.5:.62)*(.75+hash(s*31+i)*.6),k=(i%2?.6:1.45)*(.75+hash(s*17+i*3)*.6),a=pt(l0-w*j,f),b=pt(l0+w*k,f);if(a[2]>-.12)L.push(a);if(b[2]>-.12)R.push(b)}if(L.length<3||R.length<3)continue;
  for(const [c,e] of [['rgba(26,92,42,.55)',1],['#134f29',.72]]){g.fillStyle=c;g.beginPath();const m=(p,q)=>[p[0]*e+q[0]*(1-e),p[1]*e+q[1]*(1-e)],n=Math.min(L.length,R.length);for(let i=0;i<n;i++)i?g.lineTo(...m(L[i],R[i])):g.moveTo(...m(L[i],R[i]));for(let i=n-1;i>=0;i--)g.lineTo(...m(R[i],L[i]));g.closePath();g.fill()}}
 // 껍질 결: 줄 사이 가는 얼룩
 for(let i=0;i<60;i++){const p=pt(hash(i*3)*6.28,.3+hash(i*5)*2.3);if(p[2]<.1)continue;g.strokeStyle=i%2?'rgba(224,248,170,.4)':'rgba(24,90,40,.35)';g.lineWidth=.018;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0]+.05*(hash(i)-.5),p[1]+.09);g.stroke()}
 g.fillStyle=lgr(g,-.7,-.7,.5,1,'rgba(6,40,24,0)','rgba(6,40,24,.02)','rgba(6,40,24,.5)');g.fillRect(-1.1,-1.1,2.2,2.2);
 g.strokeStyle='rgba(190,240,190,.5)';g.lineWidth=.05;g.beginPath();g.arc(0,0,.93,1.75,2.7);g.stroke();
 // 속살: 연두 → 또렷한 흰 속껍질 띠 → 분홍 → 빨강
 g.save();g.beginPath();fleshP(g);g.clip();
 g.fillStyle=rgr(g,.5,-.16,.05,.52,.0,1,'#ff8074','#f84a44','#ea2d36','#d9223a');g.fillRect(-.4,-1,1.5,2);
 for(const [c,w] of [['rgba(255,158,142,.75)',.27],['#fbffee',.19],['#b9e38a',.06]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();fleshP(g);g.stroke()}
 // 속살 결과 씨
 g.lineCap='round';for(let i=0;i<46;i++){const a=hash(i*3)*6.28,k=.2+hash(i*7)*.55,x=.52+Math.cos(a)*k*.75,y=Math.sin(a)*k*1.1;g.strokeStyle=i%2?'rgba(255,190,176,.5)':'rgba(190,20,40,.28)';g.lineWidth=.02;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*.06,y+Math.sin(a)*.06);g.stroke()}
 for(const [x,y,r] of [[.27,-.55,.5],[.53,-.68,0],[.74,-.47,-.5],[.13,.24,1.2],[.33,.6,2.5],[.57,.63,3.1],[.77,.42,-2.2]]){g.save();g.translate(x,y);g.rotate(r);dot(g,.01,.02,.06,.085,'rgba(150,10,30,.4)');seedP(g,.075,'#33160f');g.restore()}
 g.fillStyle=lgr(g,0,-.9,0,.95,'rgba(255,255,255,.16)','rgba(120,0,24,0)','rgba(110,0,30,.3)');g.fillRect(-.3,-1,1.5,2);dot(g,.22,.2,.12,.07,'rgba(255,170,160,.75)');dot(g,.79,.18,.07,.06,'rgba(255,170,160,.75)');g.restore();
 // 껍질 두께
 g.strokeStyle='#1d6a30';g.lineWidth=.05;g.beginPath();bite(g);g.stroke();
 // 물에 담가 둔 듯 맺힌 물방울
 dot(g,-.48,-.52,.2,.1,'rgba(255,255,255,.5)',-.75);dot(g,-.68,-.3,.05,.085,'rgba(255,255,255,.45)',.3);
 for(const [x,y,s] of [[-.62,.06,.07],[-.4,.3,.05],[-.74,.36,.045],[-.24,-.3,.045],[-.3,.66,.055]]){dot(g,x+.012,y+.02,s,s*1.15,'rgba(4,44,24,.4)');dot(g,x,y,s,s*1.15,'rgba(206,248,214,.55)');dot(g,x-s*.3,y-s*.4,s*.35,s*.35,'#fff');dot(g,x+s*.2,y+s*.55,s*.5,s*.24,'rgba(255,255,255,.55)')}
 g.restore()});
// 씨 한 톨(뾰족한 쪽이 위)
const seedP=(g,s,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,-s*1.25);g.bezierCurveTo(s*.55,-s*.6,s*.86,s*.1,s*.7,s*.62);g.bezierCurveTo(s*.4,s*1.25,-s*.4,s*1.25,-s*.7,s*.62);g.bezierCurveTo(-s*.86,s*.1,-s*.55,-s*.6,0,-s*1.25);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.ellipse(-s*.25,s*.1,s*.14,s*.34,.25,0,7);g.fill()};
// 흰 코고무신: 앞코가 살짝 들리고 신울이 낮다
const shoe=()=>uni('mlshoe',1.2,g=>{const S=q=>{q.moveTo(-.33,-.12);q.bezierCurveTo(-.38,.0,-.38,.14,-.24,.15);q.lineTo(.12,.15);q.bezierCurveTo(.28,.15,.41,.06,.47,-.15);q.bezierCurveTo(.38,-.09,.32,-.11,.22,-.13);q.quadraticCurveTo(.12,-.15,.07,-.11);q.quadraticCurveTo(-.12,.0,-.33,-.12);q.closePath()};rim(g,'#33505a',[S],.55);g.fillStyle=lgr(g,0,-.14,0,.16,'#ffffff','#f4f8fb','#b3c9d5');g.beginPath();S(g);g.fill();g.save();g.clip();
 g.fillStyle='#6d8894';g.beginPath();g.moveTo(-.36,-.16);g.lineTo(.08,-.16);g.quadraticCurveTo(-.1,.025,-.31,-.075);g.closePath();g.fill();
 g.strokeStyle='#8fabb8';g.lineWidth=.022;g.lineCap='round';g.beginPath();g.moveTo(-.33,.1);g.lineTo(.12,.1);g.bezierCurveTo(.27,.1,.36,.02,.42,-.1);g.stroke();g.strokeStyle='rgba(120,150,164,.6)';g.beginPath();g.moveTo(.44,-.13);g.quadraticCurveTo(.3,-.07,.15,-.115);g.stroke();dot(g,-.2,.03,.09,.025,'#fff',.08);g.restore()});
const LF=q=>{q.moveTo(0,0);q.bezierCurveTo(-.1,-.16,-.26,-.12,-.3,-.24);q.bezierCurveTo(-.42,-.18,-.46,-.3,-.56,-.24);q.bezierCurveTo(-.6,-.1,-.5,-.06,-.52,.04);q.bezierCurveTo(-.44,.06,-.42,.14,-.32,.12);q.bezierCurveTo(-.24,.2,-.1,.14,0,0);q.closePath()};
const leaf=()=>uni('mlleaf',1.5,g=>{g.translate(.28,.03);rim(g,D,[LF],.62);g.fillStyle=lgr(g,-.2,-.25,-.2,.16,'#b4e86a','#55ab3c','#2b7a34');g.beginPath();LF(g);g.fill();g.strokeStyle='rgba(222,250,170,.85)';g.lineWidth=.022;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-.25,-.02,-.5,-.12);g.moveTo(-.2,-.01);g.lineTo(-.3,-.15);g.moveTo(-.28,-.02);g.lineTo(-.34,.07);g.stroke()});
const put=(g,c,r,k=1)=>g.drawImage(c,-c._w*k/2/r,-c._h*k/2/r,c._w*k/r,c._h*k/r);
const slice=(c,z)=>{c.lineJoin='round';c.beginPath();c.moveTo(0,-z);c.lineTo(z*.92,z*.55);c.quadraticCurveTo(0,z*1.02,-z*.92,z*.55);c.closePath();c.strokeStyle='#fff';c.lineWidth=z*.38;c.stroke();c.strokeStyle=D;c.lineWidth=z*.22;c.stroke();c.fillStyle='#1f7a34';c.fill();c.fillStyle='#e6f7c6';c.beginPath();c.moveTo(0,-z);c.lineTo(z*.82,z*.38);c.quadraticCurveTo(0,z*.8,-z*.82,z*.38);c.closePath();c.fill();c.fillStyle='#f2413e';c.beginPath();c.moveTo(0,-z);c.lineTo(z*.73,z*.22);c.quadraticCurveTo(0,z*.6,-z*.73,z*.22);c.closePath();c.fill();c.fillStyle='rgba(255,170,150,.55)';c.beginPath();c.moveTo(0,-z*.9);c.lineTo(-z*.12,z*.36);c.lineTo(-z*.66,z*.2);c.closePath();c.fill();c.fillStyle='#33160f';for(const [x,y] of [[-.26,.08],[.05,-.2],[.3,.12],[.02,.3]]){c.beginPath();c.ellipse(x*z,y*z,z*.055,z*.1,x,0,7);c.fill()}};
const LG=[[-.3,0],[.28,PI]];
// 다리: 땅에선 번갈아 딛고, 뛰면 앞뒤로 벌린다. 다리는 늘 신 안까지 이어진다
const legs=(g,r,x,ref)=>{const G=A.P.g;g.lineCap='round';for(const [bx,o] of LG){const q=x*5.2+o,c=Math.max(0,Math.cos(q)),k=Math.sin(q),fx=G?bx+k*.3:bx+(o?.24:-.26),fy=G?.92-c*.2:.98,t=G?c*(k<0?.55:-.3):(o?-.32:.5),C=Math.cos(t),S=Math.sin(t);
 if(!ref){g.beginPath();g.moveTo(bx,.6);g.quadraticCurveTo((bx+fx)/2+.04,(.6+fy)/2-.02,fx-.13*C+.06*S,fy-.13*S-.06*C);for(const [w,c] of [[.3,'#fff'],[.23,D],[.13,'#6cbb46']]){g.strokeStyle=c;g.lineWidth=w;g.stroke()}}
 g.save();g.translate(fx,fy);g.rotate(t);put(g,shoe(),r,.84);g.restore()}};
return{gl:'rgba(255,120,110,0.62)',c:['#dff5a8','#4fa63a','#134f29'],hit:'255,120,110',b:body,
 u(r,x,now){step(now);sx=x;inR(r,g=>legs(g,r,x))},
 o(r,b,now,pulse,ref){inR(r,g=>{const air=!A.P.g&&!ref,x=now*15;if(ref)legs(g,r,sx,1);fit(g);
  // 씨 눈: 깜박이면 가늘어진다
  for(const [X,Y,s] of [[.34,-.14,.155],[.79,-.14,.14]]){g.save();g.translate(X,Y);g.scale(1,b);seedP(g,s,'#25100b');if(b>.5){dot(g,s*.22,-s*.2,s*.3,s*.3,'#fff')}g.restore()}
  // 입: 달릴 때는 방긋, 뛰면 동그랗게 모아 씨를 뱉는다
  if(air){dot(g,.6,.2,.115,.13,'#7a0c1c');dot(g,.6,.255,.07,.055,'#ff9a92')}else{g.fillStyle='#7a0c1c';g.beginPath();g.moveTo(.42,.1);g.quadraticCurveTo(.58,.16,.75,.1);g.bezierCurveTo(.76,.34,.42,.36,.42,.1);g.fill();dot(g,.59,.255,.09,.045,'#ff9a92')}
  // 꼭지와 덩굴손: 용수철이 늦게 따라온다
  const X0=-.25,Y0=-1.0,L=.92+.16*Math.sin(x*.5)*.3-tl*.3,dr=tl*.62+Math.sin(x*.62)*.05,cur=()=>{g.beginPath();g.moveTo(X0,Y0+.02);g.quadraticCurveTo(X0-.02,Y0-.2,X0-.16,Y0-.24);const n=46;for(let i=0;i<=n;i++){const t=i/n,a=t*PI*6.2-1.2,R=.125*(1-t*.55);g.lineTo(X0-.18-t*L+Math.cos(a)*R*.8,Y0-.24+t*t*dr+t*.16+Math.sin(a)*R)}};
  for(const [w,c] of [[.19,'#fff'],[.12,D],[.055,'#8ed24e']]){g.strokeStyle=c;g.lineWidth=w;cur();g.stroke()}
  g.save();g.translate(X0+.05,Y0+.0);g.rotate(.18+tl*.35+Math.sin(x*.5)*.04);g.translate(-.28,-.03);put(g,leaf(),r);g.restore();
  for(const [w,c] of [[.24,D],[.14,'#7a9a3e'],[.05,'#c3d97c']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(X0,Y0+.06);g.quadraticCurveTo(X0-.01,Y0-.1,X0+.06,Y0-.17);g.stroke()}})},
 tr(X,Y,r,a,id,now){const c=A.cx,h=hash(id*3+1);if(id%2)return;c.save();c.globalAlpha=Math.min(1,a*1.3);c.translate(X-r*.2,Y+(h-.45)*r*1.3+(1-a)*(1-a)*r*.7);if(id%4){c.rotate(h*6+now*2);seedP(c,r*(.07+.07*a),'#2b120c')}else{const z=r*(.08+.1*a);c.fillStyle='rgba(180,240,255,.85)';c.beginPath();c.ellipse(0,0,z,z*1.15,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(-z*.3,-z*.35,z*.32,0,7);c.fill()}c.restore()},
 fx(k,add,x,y,rnd){if(k==='jump')for(let i=0;i<3;i++)add({sh:'mlseed',x:x+.26+i*.06,y:y+.42-i*.05,vx:9.4+i*1.6,vy:14.6-i*2.1+rnd(),s:4.4,g:2.3,l:.75,c:'#2b120c',r:1.9+i*.4,vr:4});for(let i=0;i<5;i++)add({sh:'mljuice',x:x+(i-2)*.16,y:y+.06,vx:(i-2)*1.3-(k==='jump'?1:0),vy:1.7+rnd()*1.6,s:5+rnd()*2,g:.6,l:.6,c:i%2?'#c8f4ff':'#ff8f8a'})},
 burst:[['mlslice',7,15,['#f2413e'],.62,1],['mlseed',12,7,['#2b120c'],.6,1],['mljuice',8,11,['#ff6d66','#ff9a90','#c8f4ff'],.55,0]],
 sh:{// 즙(붉은)과 물(푸른) 방울: 날아가는 쪽으로 꼬리가 선다
  mljuice(p,X,Y,r){const c=A.cx,B=p.c>'#d';c.save();c.translate(X,Y);c.rotate(Math.atan2(p.vx,p.vy));c.beginPath();c.moveTo(0,-r*.74);c.quadraticCurveTo(r*.08,-r*.3,r*.25,-r*.02);c.arc(0,r*.12,r*.29,-.5,3.64);c.quadraticCurveTo(-r*.08,-r*.3,0,-r*.74);c.closePath();c.lineJoin='round';for(const [k,w] of [['#fff',.32],[B?'#7a0c1c':'#1c5b78',.17]]){c.strokeStyle=k;c.lineWidth=r*w;c.stroke()}c.fillStyle=p.c;c.fill();dot(c,-r*.1,r*.08,r*.055,r*.1,'rgba(255,255,255,.9)',.35);c.restore()},
  mlseed(p,X,Y,r){const c=A.cx;c.save();c.translate(X,Y);c.rotate(p.r=(p.r||0)+(p.vr||0)*.016);c.strokeStyle='#ffe9dc';c.lineWidth=r*.18;c.lineJoin='round';const z=r*.42;c.beginPath();c.moveTo(0,-z*1.25);c.bezierCurveTo(z*.55,-z*.6,z*.86,z*.1,z*.7,z*.62);c.bezierCurveTo(z*.4,z*1.25,-z*.4,z*1.25,-z*.7,z*.62);c.bezierCurveTo(-z*.86,z*.1,-z*.55,-z*.6,0,-z*1.25);c.stroke();seedP(c,z,p.c);c.restore()},
  mlslice(p,X,Y,r){const c=A.cx;c.save();c.translate(X,Y);c.rotate(p.r=(p.r||0)+(p.vr||0)*.016);slice(c,r*.72);c.restore()}}}};
