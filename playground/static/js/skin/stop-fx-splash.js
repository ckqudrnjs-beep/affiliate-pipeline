/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 딱 멈춰 맞힘 효과 '물보라 팡'(2027-05-31): 막대가 게이지 윗변을 내리쳐 물 왕관이 솟고, 왕관 끝에서 떨어져 나온 물방울이 포물선으로 날아 틀 위에 톡톡 떨어진다
(window.NRS=window.NRS||{})['stop-fx-splash']=A=>{
const {sin,cos,abs,min,max,PI,exp,sqrt,hypot,ceil}=Math,TAU=PI*2,EL=.27,H=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)}; // EL 둥근 것을 비스듬히 본 납작함
const rnd=(a,b)=>a+Math.random()*(b-a),ease=(t,k)=>1-exp(-t*k),sat=v=>A.clamp(v,0,1);
const lin=(C,x0,y0,x1,y1,q)=>{const g=C.createLinearGradient(x0,y0,x1,y1);q.forEach(([o,c])=>g.addColorStop(o,c));return g},rad=(C,x,y,r0,r1,q)=>{const g=C.createRadialGradient(x,y,r0,x,y,r1);q.forEach(([o,c])=>g.addColorStop(o,c));return g};
// 물방울: 렌즈처럼 위는 어둡고(뒤집혀 비친 바닥) 아래에 하늘빛이 고인다. 왼쪽 위에 빛 한 점
const DR=12,drop=()=>A.art('splashdrop',DR*2,DR*2,C=>{C.translate(DR,DR);const B=()=>{C.beginPath();C.arc(0,0,10,0,7)};
 B();C.fillStyle=rad(C,.5,2,1,11.4,[[0,'rgba(196,242,255,.8)'],[.45,'rgba(104,200,255,.8)'],[.8,'rgba(38,128,236,.9)'],[1,'rgba(12,58,160,.95)']]);C.fill();C.save();B();C.clip();
 C.fillStyle=lin(C,0,-10,0,1,[[0,'rgba(8,34,120,.6)'],[1,'rgba(8,34,120,0)']]);C.fillRect(-10,-10,20,11);
 C.save();C.translate(1.4,5);C.scale(1,.56);C.fillStyle=rad(C,0,0,0,9,[[0,'rgba(255,255,255,1)'],[.5,'rgba(214,250,255,.85)'],[1,'rgba(150,232,255,0)']]);C.fillRect(-9,-9,18,18);C.restore();C.restore();
 C.save();C.translate(-3.7,-4.1);C.rotate(-.75);C.fillStyle='#fff';C.beginPath();C.ellipse(0,0,3.1,1.9,0,0,7);C.fill();C.restore();
 B();C.strokeStyle=lin(C,-7,-7,7,7,[[0,'rgba(8,34,110,0)'],[.4,'rgba(8,34,110,.3)'],[1,'rgba(8,34,110,.95)']]);C.lineWidth=1;C.stroke()});
// 왕관 벽: 위로 벌어진 둥근 물막을 앞에서 본 것. 옆 가장자리는 겹쳐 보여 짙고, 물결은 벽을 따라 솟는다. 테두리 높이가 RY, 밑이 WH
const WW=92,WH=84,RY=38,wall=()=>A.art('splashwall',WW,WH,C=>{const d=max(1,A.d),W=ceil(WW*d),h=ceil(WH*d),o=document.createElement('canvas'),O=o.getContext('2d');o.width=W;o.height=h;O.scale(W/WW,h/WH);
 O.fillStyle=lin(O,0,0,WW,0,[[0,'rgba(120,208,255,1)'],[.03,'rgba(222,250,255,1)'],[.1,'rgba(44,132,238,.92)'],[.28,'rgba(84,186,255,.72)'],[.46,'rgba(136,218,255,.62)'],[.7,'rgba(52,150,244,.74)'],[.91,'rgba(18,86,204,.92)'],[.97,'rgba(176,240,255,1)'],[1,'rgba(10,52,150,1)']]);O.fillRect(0,0,WW,WH);
 for(let i=0;i<96;i++){const a=H(i)*PI,X=WW/2+cos(a)*WW*.48,w=(.4+3*H(i+9)**2)*sin(a)+.25,y=H(i+17)*WH-12,l=16+40*H(i+23),q=(H(i+41)-.5)*4;O.fillStyle=`rgba(${['8,60,176','236,252,255','128,214,255'][i%3]},${(.16+.5*H(i+31)).toFixed(2)})`;O.beginPath();O.moveTo(X,y);O.quadraticCurveTo(X+w+q,y+l*.35,X,y+l);O.quadraticCurveTo(X-w+q,y+l*.5,X,y);O.fill()}
 for(let j=0;j<h;j++){const v=(WH-(j+.5)/h*WH)/(WH-RY),w=.55+.36*min(1.25,v)**1.7;C.drawImage(o,0,j,W,1,WW/2*(1-w),j*WH/h,WW*w,WH/h)}
 C.globalCompositeOperation='destination-in';C.fillStyle=lin(C,0,0,0,WH,[[0,'rgba(0,0,0,0)'],[.2,'#000'],[.82,'#000'],[.91,'rgba(0,0,0,.72)'],[.99,'rgba(0,0,0,0)']]);C.fillRect(0,0,WW,WH)});
// 밑동을 감싸는 물거품: 벽이 물에 잠기는 자리가 칼로 자른 듯하지 않게 부옇게 인다. 0 은 온 둘레, 1 은 앞쪽만(옆으로 갈수록 옅게)
const FO=84,FR=26,foam=v=>A.art('splashfoam'+v,FO,FO*.42,C=>{C.translate(FO/2,FO*.21);for(const q of [0,1])for(let i=0;i<84;i++){const a=(i+H(i))/84*TAU,b=sin(a),r=FR+(H(i+50)-.3)*9,e=1.1+2.7*H(i+90)**2,X=cos(a)*r,Y=b*r*EL+(q?-.6:1.1);C.globalAlpha=v?sat(b*3.2):1;C.fillStyle=rad(C,X,Y,0,e+1,q?[[0,'rgba(255,255,255,.95)'],[.45,'rgba(236,252,255,.75)'],[1,'rgba(190,236,255,0)']]:[[0,'rgba(30,120,220,.5)'],[1,'rgba(30,120,220,0)']]);C.fillRect(X-6,Y-6,12,12)}});
// 날아가는 쪽으로 늘어난 물방울(그림은 돌리지 않아 빛은 늘 왼쪽 위)
let E;const bead=(x,X,Y,r,vx,vy,k,al)=>{if(al<.02||r<.1)return;const c=drop(),v=hypot(vx,vy)||1,a=vx/v,b=vy/v,k1=r/10*(1+k),k2=r/10/(1+k*.55),D=E.a;x.setTransform((a*a*k1+b*b*k2)*D,a*b*(k1-k2)*D,a*b*(k1-k2)*D,(b*b*k1+a*a*k2)*D,X*D+E.e,Y*D+E.f);x.globalAlpha=al;x.drawImage(c.cv,-DR,-DR,DR*2,DR*2)},base=x=>x.setTransform(E.a,0,0,E.d,E.e,E.f);
const BAKE=[drop,wall,()=>foam(0),()=>foam(1)];let tm=0;const bake=i=>{if(BAKE[i]){BAKE[i]();tm=setTimeout(bake,40,i+1)}};tm=setTimeout(bake,200,0);addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(bake,300,0)}); // 맞힌 순간에 굽느라 끊기지 않게 시작 화면에서 미리 굽는다
const T1=.17,T2=.4,TJ=.4; // 왕관이 꺼지기 시작하는 때, 다 가라앉는 때, 물기둥 끝 방울이 떨어져 나오는 때
// 왕관 모양: 각도 a 에서 테두리의 [반지름, 높이, 물줄기 정도]. 물줄기(F)마다 뾰족하게 솟고, 꺼질 때는 골이 먼저 주저앉으며 낮은 물결로 번진다(틀 끝이 가까우면 L 까지만)
const shape=(p,t)=>{const u=p.u,k=u*p.z,fall=t>T1?min(1,(t-T1)/(T2-T1)):0,h0=p.H*(.36+.64*ease(t,18)),R0=k*(8+8*ease(t,13)+16*t),w=k*(2+15*ease(t,8)),lim=r=>r+(min(r,p.L)-r)*fall,Rb=lim(R0+w*fall*.9),Rt=lim(R0+w*(1+fall*.25)),L=ease(t,12);
 return{h0,Rb,Rt,fall,el:EL*(1-fall*.62),at:a=>{let b=0,l=0;for(const f of p.F){let d=abs(a-f.a)%TAU;d=d>PI?TAU-d:d;const e=exp(-d/f.w);b+=e;l+=e*f.l*u*L}b=min(1,b);const k=1-fall**(1.05+1.5*b);return[Rt*(1+.05*sin(a*3+p.s*3))+l*.5,(h0*(1+.1*sin(a*2+p.s)+.09*sin(a*5+p.s*2))+l)*k,b]}}};
// 점들을 꺾지 않고 둥글게 잇는다
const sm=(x,Q)=>{const n=Q.length-1;for(let i=1;i<n;i++)x.quadraticCurveTo(Q[i][0],Q[i][1],(Q[i][0]+Q[i+1][0])/2,(Q[i][1]+Q[i+1][1])/2);x.lineTo(Q[n][0],Q[n][1])};
// 틀 위로 번지는 물결 한 겹
const ripple=(x,X,Y,r,k,al,u)=>{x.globalAlpha=al*.7;x.strokeStyle='#0d3f9a';x.lineWidth=(.5+1.7*al)*u;x.beginPath();x.ellipse(X,Y,r,r*k,0,0,7);x.stroke();x.globalAlpha=al;x.strokeStyle='#d9f8ff';x.lineWidth=(.3+.8*al)*u;x.stroke()};
// 가운데서 뒤늦게 솟는 물기둥: 밑은 퍼지고 목은 잘록잘록하다. 끝에 맺힌 방울이 똑 떨어져 나온다
const jet=(x,p,y0)=>{const u=p.u,e=p.t-.2,T=.4;if(e<=0||e>=T)return;const h=p.J*sin(PI*min(1,e/T*(1.25-.25*e/T)))**.8,W=[],f=p.F[p.F.length-1];for(let i=0;i<=9;i++){const v=i/9;W.push([u*(7*exp(-v*8)+(1.75-.75*v)*(1+.22*sin(v*11-p.t*34)*v))*(i>8?.3:1),y0+u-h*v+(i===8?h/9-u:0)])}
 const D=W.map(([w,Y])=>[p.cx+w,Y]),N=D.slice(2);x.globalAlpha=1;x.beginPath();x.moveTo(N[0][0],N[0][1]);sm(x,N);x.strokeStyle='rgba(8,42,130,.6)';x.lineWidth=1.3*u;x.stroke();x.beginPath();x.moveTo(p.cx-W[0][0],W[0][1]);sm(x,[...W.map(([w,Y])=>[p.cx-w,Y]),...D.reverse()]);x.fillStyle=lin(x,p.cx-3*u,0,p.cx+3*u,0,[[0,'#2a80e4'],[.28,'#ecfcff'],[.45,'#74cbff'],[.66,'#2f8bea'],[.86,'#a8e8ff'],[1,'#1b5cc4']]);x.fill();x.fillStyle=lin(x,0,y0-6*u,0,y0+u,[[0,'rgba(196,240,255,0)'],[1,'rgba(204,242,255,.85)']]);x.fill();
 if(p.t<TJ){bead(x,p.cx,y0-h,p.M[p.M.length-1].r*u*(.35+.65*e/(TJ-.2)),0,-1,.1,1);base(x)}};
const draw=(x,p)=>{const t=p.t,u=p.u,g=A.G(),top=g.gy-g.gh/2-10,cx=p.cx,y0=top+2*u,veil=(a,b)=>max(sat((b-p.yS-10)/14),sat((abs(a-A.W/2)-58)/16)),on=X=>X>g.gx+12&&X<g.gx+g.gw-12;x.translate(-p.x,-p.y);E=x.getTransform();x.lineJoin=x.lineCap='round';
 if(t<.77){x.save();x.beginPath();x.rect(g.gx+5,top-9*u,g.gw-10,30*u);x.clip();for(const d of [0,.12,.27]){const e=t-d;if(e>0&&e<.5)ripple(x,cx,y0+u,u*12+max(4*u,min(44*u,p.L-22*u))*ease(e,5),.1,1-e/.5,u)}x.restore()}
 if(t>=T2)jet(x,p,y0);else{const S=shape(p,t),wt=wall(),al=1-S.fall**2.4,pt=(a,k)=>{const [r,h,b]=S.at(a),R=k?r:S.Rb,hh=k?h:0;return[cx+cos(a)*R+p.sk*hh,y0-hh+sin(a)*R*S.el,b,abs(sin(a))]},ring=v=>{const m=FO*S.Rb/FR,n=m*.42*S.el/EL;x.globalAlpha=al*min(1,t*16);x.drawImage(foam(v).cv,cx-m/2,y0-n/2,m,n);x.globalAlpha=al}
  for(const b of [1,0]){const Q=p.A[b].map(a=>pt(a,1)),L=Q[0],M=Q[Q.length-1],s=b?PI:0,e=b?TAU:PI,B0=pt(s,0),B1=pt(e,0),yb=y0+S.Rb*S.el,hug=(q,P,B)=>{const v=(B[1]-q[1])/(B[1]-P[1]);if(v>0&&v<1){const s=(1.1-sqrt(1.21-.4*v))/.2,X=B[0]+(P[0]-B[0])*s*(.4+.6*s);q[0]=P[0]<cx?max(q[0],X):min(q[0],X)}},sy=(S.h0*(1-S.fall*.6)+S.Rb*S.el)/(WH-RY),sx=max(S.Rt/.91,S.Rb/.55)*1.02,dn=k=>Q.map(q=>[q[0],q[1]+u*(3.3-2.3*q[2])*k*(b?.75:1)*(.3+.7*q[3])]),cv=V=>{x.beginPath();x.moveTo(V[0][0],V[0][1]);sm(x,V)};if(!b)jet(x,p,y0);x.globalAlpha=al;if(b)ring(0);Q.forEach((q,i)=>i*2<Q.length?hug(q,L,B0):hug(q,M,B1));
   cv(Q.filter(q=>q[0]>cx-.4*S.Rt));x.strokeStyle=lin(x,cx-S.Rt,0,cx+S.Rt,0,[[.3,'rgba(8,42,130,0)'],[1,'rgba(8,42,130,.75)']]);x.lineWidth=1.7*u;x.stroke(); // 짙은 선은 빛을 등진 오른쪽 바깥에만
   x.save();x.beginPath();x.moveTo(L[0],L[1]);sm(x,Q);x.quadraticCurveTo(B1[0]+(M[0]-B1[0])*.2,B1[1]+(M[1]-B1[1])*.55,B1[0],B1[1]);x.ellipse(cx,y0,S.Rb,S.Rb*S.el,0,e,s,!0);x.quadraticCurveTo(B0[0]+(L[0]-B0[0])*.2,B0[1]+(L[1]-B0[1])*.55,L[0],L[1]);x.clip();
   x.fillStyle=lin(x,0,y0-p.H,0,yb-9*u,b?[[0,'rgba(12,62,170,1)'],[1,'rgba(12,62,170,0)']]:[[0,'rgba(48,140,240,.9)'],[1,'rgba(48,140,240,0)']]);x.fillRect(cx-90*u,top-90*u,180*u,130*u); // 벽 그림이 못 미치는 높은 물줄기 끝까지 물빛을 깐다
   x.transform(b?-1:1,0,-p.sk,1,(b?2*cx:0)+p.sk*y0,0);if(b)x.globalAlpha=al*.62;x.drawImage(wt.cv,cx-sx,yb-WH*sy,sx*2,WH*sy);x.globalAlpha=al;
   x.setTransform(E);cv(dn(1.25));x.strokeStyle=b?'rgba(8,40,130,.34)':'rgba(10,70,180,.4)';x.lineWidth=2.8*u;x.stroke();
   // 물마루: 골에서는 두툼하고 물줄기에서는 가늘다. 아래로는 벽에 부드러운 그늘, 위로는 군데군데 흰 빛
   cv(Q);{const V=dn(1).reverse();x.lineTo(V[0][0],V[0][1]);sm(x,V)}x.closePath();x.fillStyle=b?lin(x,cx-S.Rt,0,cx+S.Rt,0,[[0,'#d3f2ff'],[.1,'#86cffa'],[.22,'#dff6ff'],[.34,'#9ad8fc'],[.5,'#56aef0'],[.62,'#a6dcfb'],[.74,'#4a9fe8'],[1,'#3a90e0']]):lin(x,cx-S.Rt,0,cx+S.Rt,0,[[0,'#d2f5ff'],[.45,'#9ce2ff'],[1,'#69c0f8']]);x.fill();
   if(!b){cv(Q.map(q=>[q[0],q[1]+.7*u]));x.strokeStyle=lin(x,cx-S.Rt,0,cx+S.Rt,0,[.95,.3,.95,.9,.15,.5,.95,.15,.1,.8,.3].map((v,i)=>[i/10,`rgba(255,255,255,${v})`]));x.lineWidth=1.2*u;x.stroke()}x.restore();
   if(!b)ring(1);
   for(const f of p.F)if((sin(f.a)<0)==b&&t<=f.t){const [X,Y]=pt(f.a,1);bead(x,X,Y,f.r*u*min(1,.55+t*5),p.sk,-1,.12,al);base(x)}}
 }
 // 떨어져 나온 물방울: 포물선으로 날아 틀에 닿으면 톡 튄다
 for(const f of p.M){if(t<f.t)continue;if(!f.o){if(f.J)f.o=[cx,y0-p.J];else{const S=shape(p,f.t),[r,h]=S.at(f.a);f.o=[cx+cos(f.a)*r+p.sk*h,y0-h+sin(f.a)*r*EL]}}const e=t-f.t,yL=y0+sin(f.a)*4*u,X=f.o[0]+f.vx*e,Y=f.o[1]-f.vy*e+p.G*e*e/2,vy=-f.vy+p.G*e,r=f.r*u;
  if(!f.hit&&Y>=yL&&vy>0&&on(X)){f.hit=e;f.hx=X}
  if(f.hit){const q=(e-f.hit)/.22;if(q<1){base(x);ripple(x,f.hx,yL+u,r*(.8+3*q),.24,1-q,u*.8);for(const m of [-1,.15,1])bead(x,f.hx+m*r*4.4*q,yL-(17*q-18*q*q)*u*(1.25-abs(m)*.45),r*.45,m,-1,.2,1-q)}continue}
  bead(x,X,Y,r*(1+.07*sin(e*38)),f.vx,vy,min(.55,hypot(f.vx,vy)/620),veil(X,Y)*sat((p.l-t)/.15))}
 base(x);
};
return{pop(X,Y,big){const g=A.G(),low=A.H<400&&A.W>A.H,u=A.clamp(g.gh/46,1,1.4)*(!low&&A.W>600?1.15:1),z=low?.66:1,F=[],n=big?13:11,a0=rnd(0,TAU),tr=A.trail,dir=tr.length>1?Math.sign(tr[tr.length-1]-tr[0]):0;
 for(let i=0;i<n;i++){const a=(a0+(i+rnd(-.3,.3))/n*TAU)%TAU,c=cos(a),sp=rnd(40,125)*u;F.push({a,w:rnd(.07,.13),l:rnd(6,18)*z,r:rnd(1.9,4),t:rnd(.09,.18),vx:c*sp+dir*26*u,vy:(rnd(120,235)+(big?25:0))*sqrt(z)*u})}
 // 테두리를 따라가는 각도들: 물줄기 둘레는 촘촘하게(뒤쪽 반, 앞쪽 반)
 const R=[0,1].map(b=>{const L=[];const T=F.filter(f=>(f.a>PI)==b).map(f=>f.a),far=(a,m)=>T.every(v=>abs(v-a)>m);for(let i=0;i<=22;i++){const a=b*PI+i/22*PI;if(i%22<1||far(a,.07))L.push(a)}for(const f of F)for(const d of [-.035,0,.035]){const a=f.a+d;if(a>b*PI&&a<b*PI+PI)L.push(a)}return L.sort((p,q)=>p-q)});
 // 왕관에서 튄 잔 물보라와 물기둥 끝 방울
 const M=[...F];for(let i=0;i<(big?18:12);i++){const a=F[i%n].a+rnd(-.2,.2);M.push({a,r:rnd(.8,1.7),t:rnd(.02,.12),vx:cos(a)*rnd(60,190)*u+dir*26*u,vy:rnd(110,270)*sqrt(z)*u})}
 const J=(big?36:20)*u*z;M.push({J:1,a:PI/2,r:big?4.4:3.4,t:TJ,vx:0,vy:(big?120:80)*sqrt(z)*u});
 A.fx.push({x:X,y:Y,vx:0,vy:0,g:0,t:0,l:1.1,cx:X,z:low?.86:1,yS:low?A.H*.173+10:A.H*.22,u,H:(big?33:28)*u*z,G:900*u,L:min(X-g.gx,g.gx+g.gw-X)-4,J,s:rnd(0,6),sk:dir*.16,F,M,A:R,f:draw});
 A.tone(360,.13,.045,'sine',940);A.tone(820,.07,.028,'sine',1650,.15);A.tone(1040,.07,.022,'sine',2050,TJ);if(big)A.tone(1300,.06,.018,'sine',2400,.58)}}};
