/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별빛 요격대 기체 '바다거북'(2027-06-28): 위에서 본 바다거북. 앞지느러미를 크게 저어 나가고 젖은 등딱지에 물빛이 일렁인다. 지나간 자리에 공기 방울
(window.NRS=window.NRS||{})['starlight-d-turtle']=A=>{
const {TAU,PS,INK,clamp,craft,oval,lgr,rgr,mixc,spr,layer,lagX,tailX,lean,rnd}=A,{sin,cos,pow,PI}=Math,one=v=>Math.min(1,v),mode=(x,m)=>{x.globalCompositeOperation=m},N=24,FPS=13,Z=1.08,SK=['#3a261c','#523520','#1f4745','#634426','#42382c'];
const hv=i=>{const v=sin(i*127.1)*43758.5453;return v-Math.floor(v)},flip=P=>P.map(p=>[-p[0],p[1]]),mir=P=>[...P,...flip(P.filter(p=>p[0]>.01)).reverse()],mx=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],mid=P=>[0,1].map(k=>P.reduce((s,p)=>s+p[k],0)/P.length);
// 매끈한 고리 / 잉크 테 두른 덩어리 / 모서리를 k 만큼 둥글리고 안으로 g 만큼 줄인 판
const sm=(x,P)=>{const n=P.length;x.beginPath();x.moveTo(...P[0]);for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];x.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,...c)}x.closePath()};
const blob=(x,P,w,c)=>{sm(x,P);x.strokeStyle=INK;x.lineWidth=w;x.stroke();x.fillStyle=c;x.fill()};
const plate=(x,P,g,k=.22)=>{const m=mid(P),Q=P.map(p=>mx(p,m,g/(Math.hypot(m[0]-p[0],m[1]-p[1])||1))),n=Q.length;x.moveTo(...mx(Q[0],Q[1],k));for(let i=1;i<=n;i++){const a=Q[i-1],b=Q[i%n],c=Q[(i+1)%n];x.lineTo(...mx(a,b,1-k));x.quadraticCurveTo(...b,...mx(b,c,k))}x.closePath()};
const tile=(x,P,c,g,k)=>{x.fillStyle=c;x.beginPath();plate(x,P,g,k);x.fill()};
// 등딱지 판 [모서리들, 결이 퍼지는 자란 자리]: 가장자리(이음의 안쪽 x,y·바깥 x,y), 목 뒤, 양옆 네 쌍, 가운데 다섯
const SEAM=[[6.8,-21.9,7.2,-26.6],[12.2,-20,14.2,-24.6],[16.6,-15.8,19.8,-19.4],[19.4,-10.6,23.4,-12],[20.4,-5,24.9,-4.8],[20.4,.8,25.1,1.6],[19.4,6.8,24.1,8.2],[17.4,12.6,21.7,14.8],[14.4,17.8,18,21],[10.8,22.2,13.2,26.6],[6.4,26,7.4,31.2],[1.5,27.8,1.7,33.4]],EG=[[0,-25.4]];
const two=([P,o])=>[[P,o],[flip(P),[-o[0],o[1]]]],ALL=[...SEAM.slice(1).flatMap((b,i)=>{const a=SEAM[i],o=[(a[2]+b[2])*.515,(a[3]+b[3])*.513];EG.push([a[2],a[3]],o);return two([[[a[0],a[1]],[a[2],a[3]],o,[b[2],b[3]],[b[0],b[1]]],[b[2]*.97,b[3]*.97]])}),[mir([[0,-25.4],[7.2,-26.6],[6.8,-21.9]]),[0,-22.4]],
 ...[[[[8,-21.6],[12.4,-20],[16.6,-15.8],[19.2,-10.8],[9.4,-9],[5.6,-14.6]],[9.8,-11]],[[[9.4,-9],[19.2,-10.8],[20.4,-4],[20.4,2],[9.6,1.8],[5.8,-3.6]],[10,-.2]],[[[9.6,1.8],[20.4,2],[19,8.4],[15.8,15.6],[8,12.6],[5.4,7.4]],[8.8,10.6]],[[[8,12.6],[15.8,15.6],[12.6,20.4],[7.6,25],[4,17.8]],[6.4,18.8]]].flatMap(two),
 ...[[[0,-22.2],[8,-21.6],[5.6,-14.6]],[[5.6,-14.6],[9.4,-9],[5.8,-3.6]],[[5.8,-3.6],[9.6,1.8],[5.4,7.4]],[[5.4,7.4],[8,12.6],[4,17.8]],[[4,17.8],[7.6,25],[2.4,27.6]]].map((P,i)=>[mir(P),[0,[-15.6,-5,5.8,16.2,26][i]]])],EDGE=mir([...EG,[1.7,33.4]]);
// 판 하나: 왼쪽 위 황갈 → 올리브 → 오른쪽 아래 청록. 자란 자리에서 퍼지는 결, 나이테, 볼록한 모서리
const scute=(x,P,o,i)=>{const r=rnd(i*37+11),[X,Y]=mid(P),R=Math.max(...P.map(p=>Math.hypot(p[0]-o[0],p[1]-o[1]))),big=i>22,n=big?11:5,h=R*.8,t=clamp((X*.9+Y+22)/50+(r()-.5)*.4,0,1),b=t<.5?mixc('#d98d22','#96983a',t*2):mixc('#96983a','#268c80',t*2-1);
 x.save();tile(x,P,rgr(x,...o,R,[mixc(b,'#ffe3a0',.5),b,mixc(b,'#24150f',.42)]),.34);x.clip();
 const ray=(a,w,q0,q1,c,al)=>{x.fillStyle=c;x.globalAlpha=al;x.beginPath();x.moveTo(o[0]+cos(a)*q0*R,o[1]+sin(a)*q0*R);for(const j of [1,2,3,-3,-2,-1]){const u=Math.abs(j)/3,q=(q0+(q1-q0)*u)*R,n=a+Math.sign(j)*w*pow(u,.7)*(.7+r()*.6);x.lineTo(o[0]+cos(n)*q,o[1]+sin(n)*q)}x.fill()};
 for(let k=0;k<n;k++)ray((k+r()*.8)/n*TAU,.09+r()*.15,.12+r()*.25,.8+r()*.4,SK[r()*5|0],.5+r()*.35);
 for(let k=0;k<n*1.6;k++)ray(r()*TAU,.025+r()*.05,r()*.2,.55+r()*.5,['#f0c263','#ffe39a','#c9c36c','#8cc0a4','#d98f3a'][r()*5|0],.4+r()*.45);
 x.lineWidth=.4;x.strokeStyle='#24130c';x.globalAlpha=.24;if(big)for(const k of [.62,.76,.88]){x.beginPath();plate(x,P.map(p=>mx(o,p,k)),0,.3);x.stroke()}
 x.globalAlpha=1;x.beginPath();plate(x,P,.3);x.strokeStyle=lgr(x,X-h,Y-h,X+h,Y+h,['rgba(255,240,190,.95)',[.42,'rgba(255,225,150,.28)'],[.6,'rgba(40,18,10,.1)'],'rgba(26,12,12,.7)']);x.lineWidth=big?1.9:1.3;x.stroke();x.restore()};
const shell=x=>{sm(x,EDGE);x.strokeStyle='rgba(12,8,26,.34)';x.lineWidth=4.6;x.stroke();blob(x,EDGE,2,'#24150f');ALL.forEach(([P,o],i)=>scute(x,P,o,i));
 // 둥근 등: 왼쪽 위가 밝고 오른쪽 아래는 물빛 그늘
 x.save();sm(x,EDGE);x.clip();x.fillStyle=rgr(x,-9,-11,46,['rgba(255,247,214,.3)',[.3,'rgba(255,240,200,.05)'],[.55,'rgba(8,34,52,.08)'],[.8,'rgba(6,24,50,.34)'],'rgba(6,20,48,.5)']);x.fillRect(-30,-32,60,70);
 // 젖은 윤기: 판마다 흰 초승달과 청록 되비침, 하늘빛 띠
 const lune=(P,d,c)=>{x.save();x.beginPath();plate(x,P,.95,.3);x.clip();x.beginPath();x.rect(-40,-40,80,90);plate(x,P.map(p=>[p[0]+d,p[1]+d*1.17]),.95,.3);x.fillStyle=c;x.fill('evenodd');x.restore()};
 ALL.forEach(([P],i)=>{const [X,Y]=mid(P),k=i>22?1:.7;lune(P,1.15*k,`rgba(255,253,240,${pow(clamp(1-Math.hypot(X+13,Y+13)/34,0,1),1.2)*.8})`);lune(P,-.95*k,`rgba(112,236,222,${clamp((X+Y-8)/26,0,1)*.5})`)});
 x.beginPath();ALL.forEach(([P])=>plate(x,P,1));x.clip();x.fillStyle=lgr(x,-22,-12,-8,-4,['rgba(255,255,255,.7)',[.5,'rgba(255,255,255,.3)'],'rgba(255,255,255,0)']);x.beginPath();x.moveTo(-23.5,5);x.bezierCurveTo(-25,-9,-19,-21,-5,-24.5);x.bezierCurveTo(-12.4,-19.5,-18,-12,-18.8,-4);x.quadraticCurveTo(-19.8,2,-23.5,5);x.fill();x.restore()};
// 지느러미: 휘는 뼈대(어깨 각 a, 휨 b, 길이 L)를 따라 s 0~1, 옆 o -1(앞날)~1(뒷날). T = 앞뒤 너비 표
const tab=(T,s)=>{const f=s*(T.length-1),i=Math.min(T.length-2,f|0);return T[i]+(T[i+1]-T[i])*(f-i)};
const limb=(bx,by,a,b,L,T,th,wk)=>{const S=[[bx,by,a]];for(let i=1;i<=30;i++){const p=S[i-1],q=a+b*pow(i/30,1.25);S.push([p[0]+cos(q)*L/30,p[1]+sin(q)*L/30,q])}
 return(s,o)=>{const f=clamp(s,0,.9999)*30,i=f|0,u=f-i,p=S[i],n=S[i+1],q=p[2]+(n[2]-p[2])*u,w=tab(T[o<0?0:1],s)*wk*o,X=p[0]+(n[0]-p[0])*u-sin(q)*w,Y=p[1]+(n[1]-p[1])*u+cos(q)*w,d=X-bx,z=1+d*sin(th)*.005;return[(bx+d*cos(th))*z,Y*z]}};
const TF=[[5.6,6.8,7.2,6.9,6.2,5.4,4.6,4,3.4,2.5,0],[8,9.2,9,8.2,7,6,5.2,4.6,4,2.9,0]],TB=[[3.4,4.4,5.4,6.2,6.6,6.3,5,3,0],[3.6,4.8,5.8,6.6,7,6.8,5.8,3.8,0]];
// 비늘 줄 lanes = [앞쪽 o, 뒤쪽 o, 장 수, 끝나는 s]. 크림색 살에 짙은 비늘, 빛은 비늘 위에만. q = 물결 빛
const fin=(x,M,lanes,sd,s,q)=>{const E=[],Z=[],r=rnd(sd),J=(a,b,c)=>[a+(r()-.5)*.02,b+(r()-.5)*.13+(c||0)],l=s<0?1:.5;for(let i=0;i<40;i++)E.push(i<20?M(i/20,-1):M(2-i/20,1));
 blob(x,E,1.8,lgr(x,...M(.3,-1),...M(.4,1),['#fff0c2','#eacb90','#c39f69']));x.save();x.clip();
 for(const [o0,o1,n,s1] of lanes)for(let i=0;i<n;i++){const a=s1*(i+.06)/n,d=s1/n,P=[J(a,o0),J(a+d*.5,o0,-.04),J(a+d,o0),J(a+d,o1),J(a+d*.5,o1,.04),J(a,o1)].map(p=>M(...p));tile(x,P,SK[r()*5|0],.42,.26);Z.push(P)}
 const ed=(o,c,w,p,e)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();for(let i=0;i<=12;i++)x.lineTo(...M(p+(e-p)*i/12,o));x.stroke()};
 ed(.75,'rgba(14,20,40,.24)',6,0,.95);ed(-.62,`rgba(255,214,140,${l*.24})`,3.6,.04,.92);ed(1.04,'#ffedc0',1.5,.2,.96);x.save();x.beginPath();for(const P of Z)plate(x,P,.8,.3);x.clip();ed(-.8,`rgba(255,240,205,${l*.72})`,1.4,.1,.84);ed(-.3,`rgba(255,236,196,${l*.3})`,1,.16,.6);x.restore();
 sm(x,E);x.fillStyle=lgr(x,...M(0,0),...M(.3,0),['rgba(14,10,32,.62)','rgba(14,10,32,0)']);x.fill();if(q){x.globalAlpha=.4;x.drawImage(q,-6,-44,96,108)}x.restore()};
const LF=[[-1.12,-.48,9,.97],[-.48,0,11,.9],[0,.42,11,.82],[.42,.86,10,.92]],LB=[[-1.1,-.5,7,.96],[-.5,-.04,7,.93],[-.04,.42,7,.9],[.42,.86,7,.93]];
const HP=[[[.3,-44.2],[2.2,-43.4],[3.6,-40.6],[.3,-39.8]],[[2.4,-39.4],[4.5,-39.8],[5.3,-35.9],[2.5,-35.4]],[[.3,-30.2],[3.2,-31.6],[4.6,-27.6],[.3,-26.2]],[[3.7,-34.9],[6.4,-35.2],[6.7,-32.2],[3.6,-32]],[[3.9,-31.2],[6.4,-31.4],[5.6,-28.2],[5,-28]]],HC=[[[0,-39.3],[1.9,-38.4],[1.9,-36.2],[0,-35]],[[0,-34.4],[2.3,-35],[3.1,-32.4],[0,-30.6]]].map(mir);
const head=x=>{blob(x,mir([[0,-34],[5,-33.4],[6.6,-29],[8.4,-24],[12,-18],[2,-15]]),1.8,lgr(x,-7,-28,8,-20,['#e6cd97','#b29466','#7a6549']));x.strokeStyle='rgba(58,38,28,.6)';x.lineWidth=.9;x.beginPath();for(const y of [-27.4,-25,-22.8]){x.moveTo(-8.4,y);x.quadraticCurveTo(0,y+2.6,8.4,y)}x.stroke();x.translate(0,-3.4);
 blob(x,mir([[0,-46],[2.9,-45],[5.4,-41.8],[7.1,-37.4],[7.3,-32.8],[6.2,-29.2],[5,-25.6],[1.4,-23]]),1.8,lgr(x,-6,-44,7,-28,['#fff3cb','#ecd29a','#b8965f']));x.save();x.clip();
 HP.concat(HP.map(flip),HC).forEach((P,i)=>tile(x,P,SK[(i*3+1)%5],.1,.25));x.fillStyle=rgr(x,-2.8,-40.5,14,['rgba(255,252,235,.5)',[.34,'rgba(255,250,225,.1)'],[.6,'rgba(12,20,44,.1)'],'rgba(12,16,44,.5)']);x.fillRect(-10,-48,20,28);x.restore();
 // 위 절반이 눈꺼풀에 덮인 작은 눈
 for(const s of [-1,1]){const a=s*6.3,o=s*-.3;oval(x,a,-39.5,1.9,2.5,INK,o);oval(x,a,-39.2,1.45,2,rgr(x,a,-37.4,3,['#a06a30','#2e1a14','#0a0608']),o);oval(x,a-.4,-38.7,.35,.4,'#fff');x.beginPath();x.ellipse(a,-39.5,1.9,2.5,-o,PI,TAU);x.fillStyle=lgr(x,a-2,-42,a+2,-39,['#f3dda9','#a97f4c']);x.fill();x.strokeStyle=INK;x.lineWidth=.55;x.stroke()}};
// 물결 빛: 가까운 두 점까지 거리 차가 작은 곳이 밝은 그물이 된다. 한 바퀴 돌면 이어진다
const WS=Array.from({length:26},(_,i)=>[hv(i+2)*84-6,hv(i+31)*96-6,3+hv(i+7)*3,hv(i+50)*TAU]);
const caus=p=>{const [c,q]=layer(96,108,1),I=q.createImageData(96,108),S=WS.map(([a,b,r,h])=>[a+cos(p+h)*r,b+sin(p+h)*r]);for(let i=0;i<10368;i++){const X=i%96,y=i/96|0,m=X*.75+sin(y*.17+p)*2.6+sin(y*.41+X*.1)*.9,n=y*.75+sin(X*.19+p+2)*2.6+sin(X*.37-y*.1)*.9;let a=1e9,b=1e9;for(const s of S){const u=m-s[0],v=n-s[1],d=u*u+v*v;if(d<a){b=a;a=d}else if(d<b)b=d}I.data.set([255,248,206,255*pow(Math.max(0,1-(Math.sqrt(b)-Math.sqrt(a))/3.2),2.2)],i*4)}q.putImageData(I,0,0);return c};
const BK={},bake=(x,fn,w,h)=>{const k=x.getTransform().a,n=fn.name+k;if(!BK[n]){const [v,q]=layer(w,h,k);q.translate(w/2,h/2);q.lineJoin=q.lineCap='round';fn(q);BK[n]=v}x.drawImage(BK[n],-w/2,-h/2,BK[n].width/k,BK[n].height/k)};
// 24장: 힘껏 뒤로 젓고 천천히 되돌린다
const PH=f=>{const p=((f+2)%N)/N;return p<.45?p/.45*PI:PI+(p-.45)/.55*PI},up=v=>Math.max(0,v),arm=ph=>{const v=sin(ph),l=sin(ph-.3);return limb(14.5,-13.5,.12-cos(ph)*.68,.5-(l>0?l*.98:l*.62),49,TF,-v*.34,1-.1*up(v))};
const mk=(c,f)=>{const ph=PH(f),FR=arm(ph),q=caus(((f+2)%N)/N*TAU),lr=(x,d)=>{for(const s of [-1,1]){x.save();x.scale(s,1);d(s);x.restore()}};if(!f)BU=[2.5,4.5,7.4].map(bub);
 return craft(154,130,.38,x=>{x.scale(Z,Z);x.translate(0,-1.3*sin(ph-.7));lr(x,s=>fin(x,limb(12.5,17,1+sin(ph-1.2+s*.45)*.24,.34+sin(ph-1.9+s*.45)*.3,24,TB,0,1),LB,s+40,s));
  blob(x,[[-3.4,29],[0,28],[3.4,29],[2,35],[.9,39.6],[-.2,40.4],[-.9,38.6],[-1.8,35]],1.6,lgr(x,-3,32,3,36,['#e6cd97','#8d7049']));x.save();x.translate(0,-1.4*up(sin(ph-.5)));bake(x,head,34,108);x.restore();lr(x,s=>fin(x,FR,LF,s+80,s,q));
  bake(x,shell,62,80);x.save();sm(x,EDGE);x.clip();mode(x,'overlay');x.globalAlpha=.75;x.drawImage(q,-36,-40,72,81);x.restore()},c,1.25,1.05)};
// 공기 방울(작은·중간·큰): 가장자리가 밝은 얇은 막, 왼쪽 위 창빛, 오른쪽 아래 되비침
let BU;const bub=r=>A.sprite(r*2+3,r*2+3,x=>{oval(x,0,0,r,r,rgr(x,0,0,r,['rgba(120,220,255,.1)',[.55,'rgba(120,220,255,.16)'],[.8,'rgba(150,234,255,.5)'],[.93,'#d6fbff'],'rgba(190,244,255,0)']));x.scale(r/8,r/8);
 x.fillStyle='#fff';x.beginPath();x.moveTo(-5.9,-.8);x.quadraticCurveTo(-5.2,-5.4,-.4,-6);x.quadraticCurveTo(-3.2,-3.8,-3.6,-.6);x.quadraticCurveTo(-4.8,.4,-5.9,-.8);x.fill();x.strokeStyle='rgba(140,255,232,.8)';x.lineWidth=1.3;x.beginPath();x.arc(0,0,5.4,.35,1.25);x.stroke()});
const TIP=Array.from({length:N},(_,f)=>[...arm(PH(f))(.94,.2).map(v=>v*.38*PS*Z),up(sin(PH(f)))]);
// 물결 고리: 안쪽으로 옅어지는 물벽 + 물마루 + 돌려 얹은 포말(foam)
const wave=(x,X,Y,R,w,k,f,F)=>{const al=x.globalAlpha,n=Math.min(46,R*.2+9|0),P=(t,d)=>{const q=R*(1+.02*sin(t*5+k*2+f*2)+.012*sin(t*9-f*5+k))+d;return[X+cos(t)*q,Y+sin(t)*q]},band=(c,d0,d1)=>{x.fillStyle=c;x.beginPath();for(let i=0;i<242;i++){const o=i<121,t=(o?i:241-i)/120*TAU;x.lineTo(...P(t,w*(o?d1:d0)(t)))}x.fill()};
 band(rgr(x,X,Y,R*1.05,['rgba(20,110,150,0)',[up(1-w*2.4/R),'rgba(20,110,150,0)'],[up(1-w*.9/R),'rgba(30,140,165,.55)'],'rgba(96,226,220,.85)']),()=>-Math.min(R/w*.9,2.4),()=>0);
 band('#dffdf6',t=>-.13-.07*sin(t*7+k)-.05*sin(t*17+k*3),()=>0);
 for(let i=0;i<n;i++){const t=(i+hv(i+k*9)*.8)/n*TAU,p=P(t,0);if(p[0]>-20&&p[0]<380&&p[1]>-20&&p[1]<660)spr(x,F[i%3],...p,t+PI/2,w*(.03+hv(i*3+k)*.028),al)}};
const foam=i=>A.sprite(34,24,x=>{const r=rnd(i*9+4),z=()=>r()*2-1,d=(n,f)=>{for(let j=0;j<n;j++){const [a,b,q]=f();oval(x,a,b,q,q*(.6+r()*.4),'#fff',r()*3)}};d(24,()=>{const u=z();return[u*14,2.6*u*u-1.5+r()*3.4,(1-u*u*.7)*(1+r()*2.2)]});d(9,()=>[z()*13,-3-r()*7,.35+r()*.75]);d(10,()=>[z()*14,4+r()*6,.4+r()*.8]);mode(x,'destination-out');d(13,()=>[z()*12,r()*4,.4+r()*.9])});
return{mk,n:N,fps:FPS,sr:48,my:42,
 back(x){const lag=lagX(),g=A.G,t0=Math.floor(g.t*FPS);lean(lag,.16);x.save();
  // 지느러미 끝이 물을 가른 자리에 잔방울이 호를 그리며 남는다(힘껏 저을 때 많이)
  for(let j=0;j<15;j++){const k=t0-j,u=g.t-k/FPS,q=u/1.15,T=TIP[(k+N)%N];if(T&&T[2]>.12&&q<1)for(const s of [-1,1]){const h=hv(k*3+s);spr(x,BU[h>.72?1:0],tailX(lag,u*.5,60*q)+s*(T[0]-1-h*8)+sin(u*9+k)*1.6,g.py+T[1]+3+u*74+hv(k+s*7)*8,0,(.62+h*.38)*(1-q*.3),(1-q)*one(T[2]*1.3))}}
  // 꼬리 뒤로 큰 방울이 비틀거리며 떠나다 톡 터진다
  for(let i=0;i<9;i++){const u=g.t*.62+i*.618,n=Math.floor(u),q=u-n,h=hv(i+n*37),X=tailX(lag,q*.5,110*q)+(hv(i*3+n)-.5)*36*(1+q*.4)+sin(g.t*3.4+i*2.1)*4*q,Y=g.py+26+q*(74+h*30),b=h>.62?2:1,z=(.55+(h*7%1)*.3)*(.6+q*.5),e=(q-.9)*10,R=z*(b>1?7:4.4);
   if(e<0)spr(x,BU[b],X,Y,sin(g.t*3+i)*.3,z,one(q*9)*(1-q*.35));else for(let d=0;d<6;d++){const n=d*1.05+h*6,r=R*(.9+e*(.7+hv(d+i)*.8));x.globalAlpha=(1-e)*.85;oval(x,X+cos(n)*r,Y+sin(n)*r+e*e*3,R*.2*(1-e*.6),R*.2*(1-e*.6),'#d6f8ff')}}
  x.restore()},
 // 필살기: 물속 빛살, 물결 고리, 큰 거북. NV = 물빛 장막(내 기체 둘레는 맑게), 포말 셋
 nv:()=>{const [c,x]=layer(184,320,1.6);x.fillStyle=lgr(x,0,0,0,320,['#137c90','#0a5a78',[.7,'#06405f'],'#04243f']);x.globalAlpha=.56;x.fillRect(0,0,184,320);mode(x,'lighter');for(let i=0;i<11;i++){const z=.8+hv(i+5)*.5;x.save();x.translate(i*20-24+hv(i)*8,110+hv(i+9)*30);x.rotate(-.3-hv(i+2)*.07);x.scale(z,z*1.3);for(let y=0;y<230;y+=2){const w=9+y*.1,q=y/230;x.globalAlpha=(.24+.4*hv(i+3))*one(q*9)*pow(1-q,1.3);x.fillStyle=lgr(x,-w,0,w,0,['rgba(150,236,226,0)',[.3,'rgba(150,236,226,.3)'],[.5,'rgba(206,255,244,.7)'],[.62,'rgba(150,236,226,.36)'],'rgba(150,236,226,0)']);x.fillRect(-w,y-115,w*2,2)}x.restore()}
  mode(x,'destination-out');x.globalAlpha=1;x.fillStyle=rgr(x,92,160,34,['#000',[.3,'rgba(0,0,0,.8)'],'rgba(0,0,0,0)']);x.fillRect(50,120,84,80);return[{c,w:184,h:320},[0,1,2].map(foam)]},
 nova(x,{cx,cy,f,a,NV}){if(!NV)return;const e=1-pow(1-f,1.9),u=one(f*9)*one(a*2.4),W=A.W,H=A.H,g=A.G,fr=A.SP.fr;mode(x,'source-over');spr(x,NV[0],g.px,g.py,0,4.2,u);
  for(let k=1;k>=0;k--){const q=clamp(f*1.18-k*.17,0,1);x.globalAlpha=one((1-q)*1.8)*(1-k*.2);if(q)wave(x,cx,cy,16+(1-pow(1-q,1.7))*(620-k*110),(34-k*8)*(.5+q*.9),k,f,NV[1])}
  mode(x,'lighter');if(fr&&fr.ok)spr(x,fr[(22+f*17|0)%N],cx+(W/2-cx)*e,cy-30-e*(cy-H*.3),(W/2-cx)*.0012*(1-e),PS*(1+e*2.3),one(a*1.7)*.62);
  mode(x,'source-over');for(let i=0;i<30;i++){const h=hv(i+20),n=hv(i)*TAU,r=20+e*(90+h*330);spr(x,BU[i%3?1:2],cx+cos(n)*r+sin(f*12+i)*5,cy+sin(n)*r*.9-e*70,0,.6+h*.6,u)}
 }}};
