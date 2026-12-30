/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 통통 네온런 스킨 '다람쥐 통통'(2027-11-01): 등에 검은 줄 다섯이 난 우리나라 다람쥐. 도토리를 안고 두 발로 뛴다. 풍성한 꼬리는 뛰면 뒤로 뻗고, 내려앉으면 볼이 통통 튄다
(window.NRS=window.NRS||{})['tongtong-d-squirrel']=A=>{
const {uni,rim,lgr,rgr,dot,inR,eyes,hash}=A,D='#3a1a0c',K='#3f1d0e',PI=Math.PI;
// 꼬리·볼은 용수철처럼 늦게 따라온다. tl 1 = 뒤로 뻗기(솟을 때), 0 = 쉴 때 S 자, -1 = 위로 서기(떨어질 때)
let last=0,tl=0,tv=0,ck=0,cv=0,wasG=1,up=0,sx=0;
const step=now=>{const dt=Math.min(.05,Math.max(0,now-last));last=now;if(!dt)return;const P=A.P,to=P.g?0:Math.max(-.8,Math.min(1,((P.vy||0)+6)/16));tv+=((to-tl)*120-tv*10)*dt;tl+=tv*dt;if(P.g&&!wasG)cv=3.4;wasG=P.g;cv+=(-ck*330-cv*11)*dt;ck+=cv*dt;up+=((P.g?0:1)-up)*Math.min(1,dt*16)};
// 꼬리 등뼈: 자세 셋의 각도를 섞어 뿌리(엉덩이)부터 끝까지 이어 간다
const KA=[[-3.0,-3.35,-3.3,-2.95,-2.3,-1.2],[-3.1,-2.55,-1.65,-.95,-1.7,-3.7],[-2.9,-1.9,-1.4,-1.2,-1.8,-3.3]];
const ang=(t,L)=>{const f=t*5,i=Math.min(4,f|0),u=f-i,s=u*u*(3-2*u),v=k=>k[i]+(k[i+1]-k[i])*s,r=v(KA[1]);return r+(v(KA[L>0?0:2])-r)*Math.abs(L)};
const bone=L=>{const p=[];let x=-.5,y=.46;for(let i=0;i<=40;i++){const a=ang(i/40,L),c=Math.cos(a),s=Math.sin(a);p.push([x,y,c,s]);x+=c*.07;y+=s*.07}return p};
const wide=t=>.5*(t<.46?.46+.54*Math.sin(t/.46*PI/2):Math.pow(Math.cos((t-.46)/.54*PI/2),.9));
// 등뼈 t 자리에서 옆으로 u(1 = 바깥 가장자리)
const at=(p,t,u)=>{const f=Math.max(0,Math.min(.9999,t))*40,i=f|0,k=f-i,a=p[i],b=p[i+1],m=j=>a[j]+(b[j]-a[j])*k,w=wide(t)*u;return[m(0)+m(3)*w,m(1)-m(2)*w]};
// 결 따라 누운 털뭉치로 된 둘레
const fur=(p,m,e,n,sd)=>q=>{const Z=.8,S=u=>Array.from({length:n},(_,j)=>{const c=i=>(i+(i>0&&i<n?.7*(hash(sd+i*13+(u>0?0:50))-.5):0))/n*Z,a=c(j),b=c(j+1),h=hash(sd+j*7+(u>0?0:50));return[at(p,a,u*m),at(p,a+(b-a)*.62,u*(m+e*.45)),at(p,b+.03,u*(m+e*(.55+.7*h))),at(p,b-.005,u*(m+e*.25))]}),L=S(1),R=S(-1);q.moveTo(...L[0][0]);L.forEach((a,j)=>{q.quadraticCurveTo(...a[1],...a[2]);q.quadraticCurveTo(...a[3],...(j<n-1?L[j+1][0]:at(p,Z,m)))});q.quadraticCurveTo(...at(p,.93,m*1.1),...at(p,1,0));q.quadraticCurveTo(...at(p,.93,-m*1.1),...at(p,Z,-m));for(let j=n-1;j>=0;j--){if(j<n-1)q.lineTo(...R[j+1][0]);q.quadraticCurveTo(...R[j][3],...R[j][2]);q.quadraticCurveTo(...R[j][1],...R[j][0])}q.closePath()};
const TX=-1.42,TY=-.42,TZ=4.1;
const tailC=k=>uni('sqt'+k,TZ,g=>{const p=bone(k*.2),F=fur(p,1,.16,6,31);g.translate(-TX,-TY);rim(g,D,[F]);
 g.fillStyle='#f8d6a4';g.beginPath();F(g);g.fill();g.save();g.clip();
 for(const [m,e,c,n,sd] of [[.74,.24,'#e6a35a',7,40],[.46,.26,'#bd6d30',7,80],[.13,.12,K,8,120]]){g.fillStyle=c;g.beginPath();fur(p,m,e,n,sd)(g);g.fill()}
 // 긴 털 한 올 한 올: 뿌리와 끝이 뾰족하고 결 따라 휜다
 for(let i=0;i<84;i++){const u=-.96+1.92*hash(i*7+1),t=hash(i*11+5)*.78,d=.16+.2*hash(i*3),f=Math.abs(u),w=.014+.014*hash(i*5);g.fillStyle=i%3?(f>.5?'rgba(255,250,232,.85)':'rgba(255,190,112,.6)'):(f>.6?'rgba(176,96,40,.5)':'rgba(70,28,8,.5)');const a=at(p,t,u),b=at(p,t+d*.55,u*1.02),c=at(p,t+d,u*1.14),n=[(c[1]-a[1])*w/d,-(c[0]-a[0])*w/d];g.beginPath();g.moveTo(...a);g.quadraticCurveTo(b[0]+n[0]*.4,b[1]+n[1]*.4,...c);g.quadraticCurveTo(b[0]-n[0]*.4,b[1]-n[1]*.4,...a);g.fill()}
 g.fillStyle=lgr(g,-2.1,-1.3,-.5,.3,'rgba(255,248,220,.3)','rgba(255,248,220,0)','rgba(86,30,8,.42)');g.fillRect(-3.4,-2.6,4.4,4.4);g.restore()});
// 구운 자세 사이는 휘는 방향(최소제곱으로 구한 변형)으로 이어 준다
const LM={},lin=k=>{const a=bone(k*.2-.1),b=bone(k*.2+.1);let A=0,B=0,C=0,e=0,f=0,h=0,i=0;bone(k*.2).forEach(([x,y],j)=>{x+=.5;y-=.46;const u=(b[j][0]-a[j][0])*5,v=(b[j][1]-a[j][1])*5;A+=x*x;B+=x*y;C+=y*y;e+=u*x;f+=u*y;h+=v*x;i+=v*y});const d=A*C-B*B;return[(e*C-f*B)/d,(h*C-i*B)/d,(f*A-e*B)/d,(i*A-h*B)/d]};
const tail=(g,now)=>{const L=tl+Math.sin(now*4.6)*.07,k=Math.max(-6,Math.min(6,Math.round(L/.2))),m=LM[k]||(LM[k]=lin(k)),d=L-k*.2;g.save();g.translate(-.5,.46);g.transform(1+d*m[0],d*m[1],d*m[2],1+d*m[3],0,0);g.drawImage(tailC(k),TX+.5-TZ/2,TY-.46-TZ/2,TZ,TZ);g.restore()};
const ear=(X,Y,ro,k)=>q=>{const c=Math.cos(ro)*k,n=Math.sin(ro)*k,P=(a,b)=>[X+a*c-b*n,Y+a*n+b*c];q.moveTo(...P(-.21,.18));q.bezierCurveTo(...P(-.28,-.2),...P(-.13,-.34),...P(.02,-.34));q.bezierCurveTo(...P(.18,-.34),...P(.28,-.14),...P(.22,.18));q.closePath()};
const E1=ear(-.16,-.82,-.24,1),E2=ear(.72,-.74,.42,.86);
// 몸: 볼이 불룩한 둥근 몸
const B=q=>{q.moveTo(-.98,.06);q.bezierCurveTo(-1.0,-.54,-.56,-.9,.16,-.9);q.bezierCurveTo(.74,-.9,1.02,-.54,1.06,-.12);q.bezierCurveTo(1.18,.02,1.2,.34,1.0,.44);q.bezierCurveTo(.86,.76,.5,.88,.08,.88);q.bezierCurveTo(-.6,.88,-.96,.62,-.98,.06);q.closePath()};
// 등줄: 목덜미에서 엉덩이로, 양 끝이 가늘게 빠지는 띠
const SP=k=>[[-.47+k*.108,-.73+k*k*.009],[-1.04+k*.162,-.43+k*.078],[-.9+k*.075,.34+k*.085]];
const band=(g,k,w,c)=>{const [a,b,e]=SP(k),L=[],R=[];for(let i=0;i<=18;i++){const t=i/18,s=1-t,x=s*s*a[0]+2*s*t*b[0]+t*t*e[0],y=s*s*a[1]+2*s*t*b[1]+t*t*e[1],dx=s*(b[0]-a[0])+t*(e[0]-b[0]),dy=s*(b[1]-a[1])+t*(e[1]-b[1]),l=Math.hypot(dx,dy),z=w/2*Math.pow(Math.sin(PI*t),.62)*(1+.16*(hash(i*3+k*41)-.5));L.push([x+dy/l*z,y-dx/l*z]);R.unshift([x-dy/l*z,y+dx/l*z])}g.fillStyle=c;g.beginPath();[...L,...R].forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fill()};
const body=()=>uni('sqb',3.2,g=>{
 rim(g,D,[E1,E2,B]);
 for(const E of [E1,E2]){g.fillStyle=lgr(g,0,-1.2,0,-.6,'#f3b468','#b9622a');g.beginPath();E(g);g.fill()}
 dot(g,-.14,-.86,.11,.16,'#6d3018',-.24);dot(g,-.125,-.82,.08,.11,'#f2a58c',-.24);dot(g,.715,-.8,.095,.14,'#6d3018',.42);dot(g,.7,-.765,.065,.1,'#f2a58c',.42);
 g.save();g.beginPath();B(g);g.clip();
 g.fillStyle=rgr(g,-.12,-.5,.08,.05,.0,1.1,'#ffcf8c','#eea04e','#cd742f','#8f4319');g.fillRect(-1.3,-1.3,2.7,2.6);
 for(const [k,c] of [[.5,'#fff0cd'],[1.5,'#e9bd84'],[2.5,'#e9bd84'],[3.5,'#fff0cd']])band(g,k,.1,c);
 for(let k=0;k<5;k++)band(g,k,[.075,.085,.09,.09,.08][k],K);
 g.fillStyle=lgr(g,-.6,-.6,.7,1,'rgba(90,30,8,0)','rgba(90,30,8,0)','rgba(90,30,8,.3)');g.fillRect(-1.3,-1.3,2.7,2.6);
 // 배와 볼·턱: 이어진 크림색 털
 g.fillStyle=rgr(g,.56,.8,.1,.56,.86,.56,'#fff4de','#ffe9c4','rgba(250,206,142,0)');g.fillRect(-.2,.2,1.4,.8);
 // 넓적다리: 앞쪽 선 하나와 옅은 빛
 g.fillStyle=rgr(g,-.5,.34,.02,-.4,.5,.4,'rgba(255,206,132,.75)','rgba(255,190,110,.35)','rgba(255,190,110,0)');g.fillRect(-1,0,1.1,1);g.strokeStyle='rgba(96,38,12,.62)';g.lineWidth=.036;g.lineCap='round';g.beginPath();g.ellipse(-.4,.54,.36,.33,-.15,-1.75,.75);g.stroke();
 // 짧은 털
 for(let i=0;i<46;i++){const f=i%2,x=f?-.42+hash(i*7)*.4:-.2+hash(i*7)*1.0,y=f?-.12+hash(i*5)*.8:-.84+hash(i*5)*.42,a=Math.atan2(y-.2,x-.7),l=.05+.06*hash(i*3);g.strokeStyle=i%3?'rgba(255,226,170,.5)':'rgba(120,52,16,.4)';g.lineWidth=.016;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.6,y+Math.sin(a)*l*.6-.008,x+Math.cos(a+.25)*l,y+Math.sin(a+.25)*l);g.stroke()}
 g.fillStyle='rgba(120,52,16,.3)';g.beginPath();g.ellipse(.12,.36,.34,.24,.1,0,7);g.fill();
 g.fillStyle=lgr(g,0,-.1,0,.55,'#fffaf0','#fff1d8','#f7d6a6');g.beginPath();g.moveTo(-.16,.2);g.bezierCurveTo(-.14,.0,.14,-.06,.36,.04);g.quadraticCurveTo(.6,-.02,.84,.04);g.bezierCurveTo(1.0,-.02,1.3,.0,1.3,.2);g.bezierCurveTo(1.3,.5,.9,.6,.72,.42);g.quadraticCurveTo(.6,.4,.5,.44);g.bezierCurveTo(.3,.64,-.18,.56,-.16,.2);g.fill();
 // 눈을 두른 옅은 고리, 눈꼬리에서 귀로 가는 검은 줄
 g.fillStyle='#fff3dc';g.beginPath();g.ellipse(.27,-.15,.175,.215,-.12,0,7);g.ellipse(.855,-.15,.155,.205,.12,0,7);g.fill();
 const Q=(c,...L)=>{g.fillStyle=c;g.beginPath();for(const [a,b,c,d,e,f,h,i,j,k] of L){g.moveTo(a,b);g.quadraticCurveTo(c,d,e,f);g.quadraticCurveTo(h,i,j,k);g.closePath()}g.fill()};
 Q(K,[.2,-.19,.03,-.19,-.2,-.31,.0,-.07,.2,-.09],[.92,-.19,1.02,-.2,1.12,-.29,1.04,-.08,.92,-.1],[.44,-.98,.545,-.68,.585,-.37,.645,-.68,.57,-.98]);Q('#8c4218',[.32,-.95,.41,-.72,.46,-.53,.47,-.75,.39,-.95],[.66,-.92,.68,-.7,.7,-.53,.75,-.73,.73,-.9]);
 g.restore();
 // 코와 입
 g.fillStyle='#5a2a22';g.beginPath();g.moveTo(.5,.0);g.quadraticCurveTo(.61,-.06,.72,.0);g.quadraticCurveTo(.7,.1,.61,.115);g.quadraticCurveTo(.52,.1,.5,.0);g.fill();dot(g,.57,.005,.035,.02,'rgba(255,255,255,.7)');
 g.strokeStyle=D;g.lineWidth=.04;g.lineCap='round';g.beginPath();g.moveTo(.61,.11);g.lineTo(.61,.19);g.moveTo(.61,.19);g.quadraticCurveTo(.55,.27,.45,.23);g.moveTo(.61,.19);g.quadraticCurveTo(.67,.27,.77,.23);g.stroke();g.fillStyle='#fffdf4';g.strokeStyle=D;g.lineWidth=.026;g.beginPath();g.rect(.545,.225,.065,.095);g.rect(.612,.225,.065,.095);g.fill();g.stroke()});
// 볼 주머니: 내려앉으면 통통 튄다
const cheek=()=>uni('sqck',1,g=>{g.fillStyle=lgr(g,0,-.26,0,.28,'rgba(255,248,232,0)','#fff3dc','#f8d9ab');g.beginPath();g.ellipse(0,0,.29,.26,0,0,7);g.fill();dot(g,.0,.02,.13,.08,'rgba(255,122,96,.42)');g.strokeStyle='rgba(120,54,20,.4)';g.lineWidth=.03;g.lineCap='round';g.beginPath();g.ellipse(0,0,.28,.25,0,.7,2.9);g.stroke()});
// 도토리
const nutP=q=>{q.moveTo(-.2,-.06);q.bezierCurveTo(-.23,.16,-.1,.3,0,.36);q.bezierCurveTo(.1,.3,.23,.16,.2,-.06);q.closePath()},capP=q=>{q.moveTo(-.26,-.02);q.bezierCurveTo(-.3,-.24,-.13,-.3,0,-.3);q.bezierCurveTo(.13,-.3,.3,-.24,.26,-.02);q.quadraticCurveTo(0,.07,-.26,-.02);q.closePath()};
const nut=(k=1)=>uni('sqnut'+k,1.2*k,g=>{g.scale(k,k);g.lineCap='round';rim(g,D,[nutP,capP],.62);g.strokeStyle=D;g.lineWidth=.085;g.beginPath();g.moveTo(0,-.28);g.lineTo(.015,-.33);g.stroke();g.fillStyle=lgr(g,-.2,0,.22,.1,'#ffd58a','#d98a34','#9a5015');g.beginPath();nutP(g);g.fill();g.strokeStyle='rgba(110,54,10,.45)';g.lineWidth=.02;g.beginPath();g.moveTo(-.05,.02);g.quadraticCurveTo(-.06,.2,-.01,.33);g.moveTo(.08,.02);g.quadraticCurveTo(.08,.2,.02,.33);g.stroke();dot(g,-.1,.1,.03,.09,'rgba(255,255,255,.75)',.1);
 g.fillStyle=lgr(g,-.25,-.3,.25,0,'#b98652','#7c4a22','#4e2a10');g.beginPath();capP(g);g.fill();g.save();g.clip();g.strokeStyle='rgba(255,222,168,.5)';g.lineWidth=.02;for(let j=0;j<4;j++)for(let i=0;i<7;i++){const x=-.24+i*.08+(j%2)*.04,y=-.27+j*.075;g.beginPath();g.arc(x,y,.04,.3,2.8);g.stroke()}g.restore()});
// 앞발(손)과 뒷발
const paw=()=>uni('sqpaw',.8,g=>{const F=q=>q.ellipse(0,0,.13,.105,.2,0,7);rim(g,D,[F],.5);g.fillStyle=lgr(g,0,-.12,0,.12,'#ffe6bc','#e4a25c');g.beginPath();F(g);g.fill();g.strokeStyle='rgba(74,32,12,.7)';g.lineWidth=.022;g.lineCap='round';g.beginPath();for(const y of [-.045,.005,.055]){g.moveTo(.05,y);g.lineTo(.125,y)}g.stroke()});
const foot=()=>uni('sqft',1.1,g=>{const F=q=>{q.moveTo(-.25,.03);q.bezierCurveTo(-.28,-.12,-.1,-.16,.02,-.1);q.quadraticCurveTo(.12,-.13,.17,-.075);q.quadraticCurveTo(.26,-.1,.27,-.02);q.quadraticCurveTo(.35,.0,.31,.07);q.quadraticCurveTo(.27,.11,.18,.1);q.lineTo(-.14,.1);q.quadraticCurveTo(-.24,.1,-.25,.03);q.closePath()};rim(g,D,[F],.55);g.fillStyle=lgr(g,0,-.12,0,.11,'#ffdca4','#f0b066','#cf8038');g.beginPath();F(g);g.fill();g.strokeStyle='rgba(74,32,12,.75)';g.lineWidth=.026;g.lineCap='round';g.beginPath();g.moveTo(.16,-.07);g.lineTo(.2,-.015);g.moveTo(.26,-.015);g.lineTo(.22,.035);g.stroke()});
const put=(g,c,r,k=1)=>g.drawImage(c,-c._w*k/2/r,-c._h*k/2/r,c._w*k/r,c._h*k/r);
const limb=(g,f,w,c)=>{for(const [q,z] of [[D,.07],[c,0]]){g.strokeStyle=q;g.lineWidth=w+z;g.beginPath();f(g);g.stroke()}};
// 뒷다리: 땅에선 번갈아 딛고, 뛰면 앞뒤로 쭉 편다. 정강이는 몸 뒤(k 0), 앞쪽 발은 몸 앞(k 1)
const LEG=[[-.34,.7,0,-.66,.9,.95],[.52,.66,PI,.88,.84,-.5]];
const leg=(g,r,x,n,k)=>{const [hx,hy,o,ax,ay,ar]=LEG[n],q=x*5.2+o,c=Math.max(0,Math.cos(q)),s=Math.sin(q),m=(a,b)=>a+(b-a)*up,X=m(hx+.04+s*.32,ax),Y=m(.95-c*.2,ay),t=m(c*(s<0?.55:-.3),ar);if(k){g.save();g.translate(X,Y);g.rotate(t);put(g,foot(),r);g.restore()}else limb(g,p=>{p.moveTo(hx,hy);p.lineTo(X-Math.cos(t)*.12,Y-Math.sin(t)*.12-.02)},.18,'#d9863a')};
const leaf=(g,l,c,v)=>{g.fillStyle=c;g.beginPath();g.moveTo(-l,0);g.bezierCurveTo(-l*.5,-l*.75,l*.45,-l*.62,l,0);g.bezierCurveTo(l*.45,l*.62,-l*.5,l*.75,-l,0);g.fill();g.strokeStyle=v;g.lineWidth=l*.13;g.lineCap='round';g.beginPath();g.moveTo(-l*1.4,l*.12);g.quadraticCurveTo(-l*.4,l*.05,l*.7,0);for(const x of [-.35,.05]){g.moveTo(l*x,l*.03);g.lineTo(l*(x+.3),-l*.34);g.moveTo(l*x,l*.03);g.lineTo(l*(x+.3),l*.36)}g.stroke()};
const LC=['#ff7a3d','#ffc23d','#e8432e','#ffa02e'];
return{gl:'rgba(255,186,110,0.7)',c:['#ffe2b0','#e8964a','#7c3a18'],hit:'255,190,110',b:body,
 u(r,x,now){step(now);sx=x;inR(r,g=>{tail(g,now);leg(g,r,x,0,0);leg(g,r,x,1,0);leg(g,r,x,1,1)})},
 o(r,b,now,pulse,ref){inR(r,g=>{const w=Math.sin(now*15)*(1-up);
  if(ref){g.save();g.beginPath();g.rect(-4,-3,6,6);B(g);g.clip('evenodd');tail(g,now);g.restore();leg(g,r,sx,1,1)}
  leg(g,r,sx,0,1);
  const y=.63+w*.022-up*.03;limb(g,p=>{p.moveTo(.1,.42);p.quadraticCurveTo(.04,.7,.33,y+.1)},.15,'#e59a4a');limb(g,p=>{p.moveTo(1.0,.4);p.quadraticCurveTo(1.06,.62,.88,y+.1)},.13,'#d9863a');
  for(const [X,Y,k] of [[.12,.25,1],[.98,.24,.66]]){g.save();g.translate(X,Y+ck*.1);g.scale(k*(1+ck*.5),k*(1-ck*.35));put(g,cheek(),r);g.restore()}
  eyes(g,[[.29,-.14],[.84,-.14]],b,.105,.15,'#1c0d08');
  g.save();g.translate(.61,y);g.rotate(-.12+w*.05+up*.14);put(g,nut(),r,.82);g.restore();
  for(const [X,s] of [[.385,1],[.845,-1]]){g.save();g.translate(X,y+.11);g.scale(s,1);g.rotate(-.25);put(g,paw(),r);g.restore()}})},
 tr(X,Y,r,a,id,now){if(id%3)return;const c=A.cx,h=hash(id*3+1);c.save();c.globalAlpha=Math.min(1,a*1.4);c.translate(X-r*.25,Y+(h-.5)*r*1.2+(1-a)*r*.5+Math.sin(now*4+id)*r*.12);c.rotate(Math.sin(now*3.2+id)*.9+h*3);leaf(c,r*(.13+.13*a),LC[id%4],'rgba(110,40,8,.65)');c.restore()},
 fx(k,add,x,y,rnd){if(k==='jump')for(let i=0;i<5;i++)add({sh:'sqleaf',x:x-.1+(i-2)*.15,y:y+.12,vx:-1.5+(i-2)*.9,vy:1.6+rnd()*1.8,s:9+rnd()*3,g:.13,l:.95,c:LC[i%4],r:rnd()*6,vr:(rnd()-.5)*7});else{for(let i=0;i<4;i++)add({sh:'sqleaf',x:x+(i-1.5)*.2,y:y+.06,vx:(i-1.5)*1.5,vy:1.3+rnd(),s:8,g:.2,l:.7,c:LC[(i+1)%4],r:rnd()*6,vr:(rnd()-.5)*9});add({sh:'sqnut',x:x+.3,y:y+.1,vx:1.6,vy:2.6,s:11,g:.8,bo:1,l:.8,c:'#d98a34',r:.4,vr:8})}},
 burst:[['sqnut',7,15,['#d98a34'],.8,1],['sqleaf',11,15,LC,.2,0],['sqfur',8,10,['#e8a254','#cf7a30','#f3c98a'],.2,0]],
 sh:{sqleaf(p,X,Y,r){const c=A.cx;c.save();c.translate(X,Y);c.rotate(p.r=(p.r||0)+(p.vr||0)*.016);leaf(c,r*.5,p.c,'rgba(110,40,8,.7)');c.restore()},
  sqnut(p,X,Y,r){const c=A.cx,z=r*1.55;c.save();c.translate(X,Y);c.rotate(p.r=(p.r||0)+(p.vr||0)*.016);c.drawImage(nut(2),-z/2,-z/2,z,z);c.restore()},
  sqfur(p,X,Y,r){const c=A.cx,z=r*.55,Q=(a,b,d,e)=>c.quadraticCurveTo(a*z,b*z,d*z,e*z);c.save();c.translate(X,Y);c.rotate(p.r=(p.r||0)+(p.vr||0)*.016);c.fillStyle=p.c;c.beginPath();c.moveTo(-z,z*.05);Q(-.2,-.62,1,-.62);Q(.5,-.4,.24,-.18);Q(.6,-.26,1,-.04);Q(.46,-.04,.16,.12);Q(.42,.12,.62,.34);Q(-.3,.46,-1,.05);c.fill();c.strokeStyle='rgba(110,48,14,.45)';c.lineWidth=z*.08;c.beginPath();c.moveTo(-z*.7,z*.02);Q(-.2,-.2,.24,-.18);c.moveTo(-z*.6,z*.1);Q(-.2,.08,.16,.12);c.stroke();c.restore()}}}};
