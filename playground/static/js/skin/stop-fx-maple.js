/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 딱 멈춰 맞힘 효과 '단풍 팡'(2027-10-04): 막대 끝에서 큼직한 붉은 단풍잎 하나가 확 펴지고, 그 둘레를 잎들이 넓은 회오리로 감아 돈다. 바람이 풀리면 좌우로 시소를 타며 내려와 틀 위에 눕는다
(window.NRS=window.NRS||{})['stop-fx-maple']=A=>{
const {sin,cos,abs,min,max,PI,exp,ceil,round}=Math,TAU=PI*2,N=9,PW=30,PH=32,HW=[12.6,12,10,7,5.4,7,10,12,12.6]; // N 돌린 모습 장수, PW·PH 잎 칸, HW 모습마다 그림 반폭
const rnd=(a,b)=>a+Math.random()*(b-a),sat=v=>A.clamp(v,0,1),pol=(x,k)=>1-(1-min(1,x))**k;
// 단풍잎: 버들잎 꼴 갈래 일곱이 한 점(J)에서 손가락처럼 펴진다. 갈래마다 [각도, 길이], 세 가지 모양. 가장자리는 끝을 향한 잔톱니
const J=4.4,R=14,LBS=[[[-2.02,.5],[-1.27,.8],[-.62,.97],[.02,1.06],[.64,.95],[1.25,.77],[1.98,.47]],[[-2.12,.42],[-1.38,.72],[-.7,.98],[-.05,1.07],[.58,.9],[1.17,.86],[1.86,.55]],[[-1.9,.55],[-1.14,.88],[-.52,.9],[.07,1.02],[.68,1],[1.32,.74],[2.08,.4]]];
const pt=(a,l,w)=>[(sin(a)*l+cos(a)*w)*R,J+(-cos(a)*l+sin(a)*w)*R],path=Q=>'M'+Q.map(q=>q.map(v=>v.toFixed(2)).join(' ')).join('L')+'Z',wd=(s,L)=>.71*L**.8*s**.9*(1-s)**1.2;
const edge=(a,L,m)=>{const K=L>.7?8:5,Q=[];for(let k=1;k<K;k++){const s=k/K,e=min(.985,(k+.62)/K);Q.push(pt(a,L*s,m*(wd(s,L)-.008)),pt(a,L*e,m*(wd(e,L)+.022*(1-e*.45))))}return Q};
const LEAF=LBS.map(B=>new Path2D(B.map(([a,L])=>path([pt(a,-.04,0),...edge(a,L,-1),pt(a,L*1.02,0),...edge(a,L,1).reverse()])).join(''))),HALF=LBS.map(B=>new Path2D(B.map(([a,L])=>path([pt(a,L*.3,0),...edge(a,L,1).filter((_,i)=>i>3),pt(a,L*1.02,0)])).join(''))); // HALF 갈래마다 그늘진 반쪽
// 색: 진홍, 주홍, 금빛 주황. [속, 가운데, 바깥, 끝, 뒷면 속, 뒷면 끝]
const COL=[['#ff6a34','#ee2a26','#d01030','#8e0826','#ff8f58','#dc3c34'],['#ffb03c','#fb6f2a','#e8431c','#ac200e','#ffc26c','#f07c2e'],['#ffe06a','#ffbc2e','#f58a1c','#c6500c','#ffe484','#f8ae3a']];
// v 색, bk 뒷면, q 짙기(-3 그늘 ~ 3 밝음), b 주인공 잎(잎맥이 촘촘하고 외곽선이 가늘다)
const flat=(C,v,bk,q,b)=>{const c=COL[v],P=LEAF[v],G=(x,y,r,s)=>{const g=C.createRadialGradient(x,y,0,x,y,r);s.forEach(([o,k])=>g.addColorStop(o,k));return g},ln=(a,b,w,s)=>{C.strokeStyle=s;C.lineWidth=w;C.beginPath();C.moveTo(...a);C.lineTo(...b);C.stroke()};C.lineJoin=C.lineCap='round';if(bk)C.scale(-1,1);
 for(const [s,w] of [['#4a0a10',b?1.7:2],[bk?'#e09a7a':['#d8383c','#e0602c','#e8983a'][v],b?.95:1.05]]){C.strokeStyle=s;C.lineWidth=w;C.beginPath();C.moveTo(0,J-1);C.quadraticCurveTo(.2,J+5,1.9,J+9.2);C.stroke()} // 가는 잎자루
 C.strokeStyle='#5a0a16';C.lineWidth=b?.9:1.35;C.stroke(P);C.fillStyle=G(0,J,15.5,bk?[[0,c[4]],[1,c[5]]]:[[0,c[0]],[.34,c[1]],[.74,c[2]],[1,c[3]]]);C.fill(P);
 C.save();C.clip(P);C.fillStyle=bk?'rgba(110,20,20,.16)':'rgba(90,0,26,.2)';C.fill(HALF[v]);if(!bk){C.fillStyle=G(-5,-5,10,[[0,'rgba(255,214,150,.3)'],[1,'rgba(255,214,150,0)']]);C.fillRect(-16,-17,32,34)}
 LBS[v].forEach(([a,L])=>{const e=bk?'rgba(120,30,30,.45)':'rgba(255,206,130,.62)',j=pt(a,0,0);ln(j,pt(a,L*.42,0),.62,e);ln(j,pt(a,L*.93,0),.32,e);if(L>.6)for(const m of [-1,1])for(const s of b?[.3,.4,.5,.6,.7,.79]:[.42,.6,.75])ln(pt(a,L*s,0),pt(a,L*(s+.13),m*wd(s,L)*.8),b?.15:.2,e)});
 C.fillStyle=q<0?`rgba(58,2,26,${-q*.15})`:`rgba(255,${[120,176,226][v]},${[70,90,130][v]},${q*.07})`;C.fillRect(-16,-17,32,34);C.restore()};
// 살짝 오므린 잎을 세로축으로 반 바퀴 돌린 N장. 가는 띠로 나눠 굽은 면에 붙이고, 길이로도 휘어 끝이 처진다. 주인공 잎(b)은 두 배 남짓 큰 원본
const sheet=(v,b)=>{const Q=(A.d<1.5?1.6:1)*(b?2.3:1.3);return A.art('maple'+v+(b?'b':''),PW*N*Q,PH*Q,C=>{C.scale(Q,Q);const d=max(1,A.d)*Q,W=ceil(PW*d),H=ceil(PH*d),mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},tex=[0,1].map(k=>[-3,-2,-1,0,1,2,3].map(q=>{const c=mk(),g=c.getContext('2d');g.scale(W/PW,H/PH);g.translate(PW/2,PH/2);flat(g,v,k,q,b);return c}));
 const M=20,B=.66,r=12.6,o=mk(),O=o.getContext('2d'),k=W/PW;for(let n=0;n<N;n++){const f=PI*n/(N-1),X=u=>(sin(u*B)*cos(f)-(1-cos(u*B)-.5*(1-cos(B)))*sin(f))/B*r,Z=u=>sin(u*B)*sin(f)+(1-cos(u*B))*cos(f),L=[];
  for(let i=0;i<M;i++)L.push(-1+2*i/M);L.sort((a,b)=>Z(a+1/M)-Z(b+1/M));O.clearRect(0,0,W,H);
  for(const u of L){const a=(u+1/M)*B,x0=X(u),x1=X(u+2/M),bk=cos(a+f)<0,l=cos(a+f-.62)*(bk?-1:1),q=round(A.clamp(l*3.8-1,-3,3));O.drawImage(tex[+bk][q+3],((bk?-u-2/M:u)*r+PW/2)*k,0,2/M*r*k,H,(PW/2+min(x0,x1)-.2)*k,0,(abs(x1-x0)+.4)*k,H)}
  for(let j=0;j<PH;j+=.5){const y=(j+.25-PH/2)/14;C.drawImage(o,0,j*k,W,k/2,n*PW+sin(f)*3.6*(.4-min(1,y*y)),j,PW,.53)}}})};
// f 돌린 각에 맞는 모습을 골라 찍는다. a 누운 방향, s 크기, k 앞뒤로 기운 납작함, fl 틀 위에 누운 납작함, r 누운 자리의 기울기. save·restore 없이 자리를 바로 적어 가볍다
let E;const put=(x,S,X,Y,a,s,f,k,fl,al,r)=>{if(al<.02)return;f%=TAU;if(f<0)f+=TAU;const g=f>PI?-1:1,i=round((g<0?TAU-f:f)/PI*(N-1)),w=S.cv.width/N,h=HW[i]/PW*w,H=S.cv.height,D=E.a,m=cos(a)*D*s,n=sin(a)*D*s,c=Math.sqrt(1-r*r),o=n*g*fl,q=m*k*fl;x.setTransform(m*g*c-o*r,m*g*r+o*c,-n*k*c-q*r,q*c-n*k*r,X*D+E.e,Y*D+E.f);x.globalAlpha=al;x.drawImage(S.cv,(i+.5)*w-h,H*.11,h*2,H*.86,-HW[i],-.39*PH,HW[i]*2,.86*PH)};
let tm=0;const bake=i=>{if(i<4){sheet(i%3,i>2);tm=setTimeout(bake,40,i+1)}};tm=setTimeout(bake,200,0);addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(bake,300,0)}); // 맞힌 순간에 굽느라 끊기지 않게 시작 화면에서 미리 굽는다
// 막대 앞은 언제나 막대 차례: 지금 낀 막대(A.bar)의 꼭대기와 몸 모양만큼 비워 두고 찍어서 잎이 그 뒤로 지나가 보인다. [게이지 윗변에서 잰 높이, 반폭]
let hk,hp;const hole=(x,X,g)=>{const b=A.bar||'',q=b+g.gh+'_'+A.W;if(q!==hk){hk=q;const z=A.W<480?1:1.24,w=!b?4.5:b==='yut'?A.yutW(g)/2+1.6:/^(gold|ice|rainbow)$/.test(b)?A.barW(g)/2+2:({pencil:7.3,corn:7.6}[b]||6.6)*(g.gh+26)/75,t=[[-25,8.3],[-22.2,8.7]],
 Q=[...({'':[[-19.5,11.2],[-10.6,3.7],[-7.5,w]],gold:[[-33,7.9],[-26.2,10.2],[-19,5.4],[-12,w]],ice:[[-22.8,.8],[-11,w],[-9.8,10.6],[-4,9.6],[2,w]],rainbow:[[-10,3.6],[-7,9],[-1.5,13],[3.5,13],[8,10.6],[9,w/z]].map(([y,a])=>[y*z-17,a*z]),pencil:[...t,[-16.4,5],[-15,w*.9],[-13,w]]}[b]||[...t,[-13.4,3.2],[-12.6,w*.6],[-9.5,w]]),[g.gh+24,w]];
 hp=new Path2D('M-400-400H400V400H-400ZM'+[...Q,...Q.map(([y,a])=>[y,-a]).reverse()].map(([y,a])=>a.toFixed(2)+' '+y.toFixed(2)).join('L')+'Z')}x.setTransform(E);x.translate(X,g.gy-g.gh/2);x.clip(hp,'evenodd')};
const W0=9.5,W1=14,EL=.27; // 회오리 도는 빠르기와 느려짐, 비스듬히 본 납작함
const spin=e=>W0*e-W1*e*e/2;
const draw=(x,p)=>{if(!A.run)return;const t=p.t,u=p.u,g=A.G(),top=g.gy-g.gh/2-10,cx=p.cx,y0=top-7*u,S=[sheet(0),sheet(1),sheet(2),sheet(0,1)],L=p.L,z=p.z,rh=g.gh/2+10,bend=X=>A.clamp((max(0,X-g.gx-g.gw+g.gh/2)-max(0,g.gx+g.gh/2-X))/rh,-.94,.94),rim=X=>g.gy-rh*Math.sqrt(1-bend(X)**2),tr=A.trail,bx=tr.length?tr[tr.length-1]:cx,pop=t<.07?.4+.78*t/.07:1.18-.18*pol((t-.07)/.12,2);x.translate(-p.x,-p.y);E=x.getTransform();
 for(const q of L){const e=max(0,t-q.d),c=min(e,q.T),w=e-c,j=pol(c/.24,3),h=q.h+(q.H-q.h)*j,r=q.r*(.4+.6*j)*u*z,th=q.a+p.s*spin(c),om=(W0-W1*c)*p.s,o=q.o*w+q.p,sg=sin(o)-sin(q.p),B=q.i>2,el=sin(th)<0?EL*.4:EL;
  q.Z=B?.5:sin(th);q.al=1;q.F=B?q.f*(1-pol(e/.16,2))+.4*sin(e*4.6)+.5*sg:q.r1?q.f+c*q.m+q.m*.16*(1-exp(-w*6))+.7*sg:q.f+.7*sin(e*q.m*.7+q.p);q.A=q.b+(B?.22*p.s*pol(e/.4,2):p.s*c*q.v)+.5*sg*min(1,w*4);q.K=1-.3*min(1,w*4)*abs(sin(o*.5+q.p));
  q.X=cx+cos(th)*r+(-sin(th)*r*om*(1-exp(-5.2*w))/5.2)+sg*q.w*u*z;q.Y=y0-h*u*z+sin(th)*r*el+(w?cos(th)*r*el*om*(1-exp(-7*w))/7+q.g*u*(w-(1-exp(-6*w))/6)-abs(sg)*2.4*u:0);
  const out=min(1,(p.l-t)/.24);q.S=q.s*u*(B?1:1+.2*q.Z)*pop*(.6+.4*out);q.al=min(1,out*1.5);q.R=0;
  // 내려오다 틀 윗변에 닿은 잎은 그 자리에 눕는다
  if(!q.st&&w>.05){const b=bend(q.X),v=q.Y-rim(q.X);if(abs(b)<.6){if(v>-6.5*q.S&&v<16*u)q.st=[e,q.X,q.A,q.F,q.Y]}else if(v>0)q.X+=(b<0?-1:1)*v*.7*min(1,(w-.05)*8)}q.L=1;
  if(q.st){const [e0,X0,a0,f0,Y0]=q.st,k=min(1,(e-e0)/.12);q.X=X0+(cos(o)>0?1:-1)*5*u*k*(2-k)*q.w/9;q.Y=Y0+(rim(q.X)+u-Y0)*k;q.R=k*bend(q.X);q.A=a0+(round(a0/PI-.5)*PI+PI/2-a0)*k*.8;q.F=f0+(round(f0/PI)*PI-f0)*k;q.K+=(1-q.K)*k;q.L=1-.56*k;q.Z=.5}else q.al*=max(sat((q.Y-9*q.S-p.yS-7)/12),sat((abs(q.X-A.W/2)-62)/16))} // STAGE 글자 앞에서만 옅어진다
 /* 오려 내는 일(hole)은 비싸서 한 장면에 한 번만: 막대에 걸리는 첫 잎에서 켜고 끝까지 둔다(안 걸리는 잎은 오려도 그대로다) */
 L.sort((a,b)=>a.Z-b.Z);let on=0;for(const q of L){if(!on&&abs(q.X-bx)<12+15*q.S&&q.Y>top-24-15*q.S){on=1;x.save();hole(x,bx,g)}put(x,S[q.i],q.X,q.Y,q.A,q.S,q.F,q.K,q.L,q.al,q.R)}if(on)x.restore();x.setTransform(E);
};
return{pop(X,Y,big){const g=A.G(),low=A.H<400&&A.W>A.H,u=A.clamp(g.gh/46,1,1.4)*(!low&&A.W>600?1.15:1),z=low?.8:1,yS=low?A.H*.173+10:A.H*.22,L=[],n=big?14:9,tr=A.trail,s=tr.length>1&&tr[tr.length-1]<tr[0]?-1:1,a0=rnd(0,TAU),
 sky=g.gy-g.gh/2-10-yS,HM=min(big?72:64,(sky-(abs(X-A.W/2)<125?20+15*u:22))/u/z-7),hs=(big?2.45:2.15)*(low?.84:1); // 잎이 STAGE 글자까지 올라가지 않는 높이, 큰 잎 크기
 for(let i=0;i<n;i++){const v=(i+.5)/n;L.push({a:a0+i*2.4+rnd(-.2,.2),h:rnd(4,14),H:11+v*(HM-11),r:(32+44*v**.7)*rnd(.94,1.08)*(big?1.1:1),d:i%3?rnd(0,.03):0,T:rnd(.3,.42),s:rnd(.98,1.32)*(low?.86:1),r1:i%4===2,f:(i%7===4?PI:0)+rnd(-.3,.3),m:rnd(6,10)*(i%2?-1:1),b:rnd(0,TAU),v:rnd(2,5),o:rnd(7.5,9.5),p:rnd(0,TAU),w:rnd(6,14),g:rnd(46,116),i:[0,1,0,2,0,1,0][i%7]})}
 L.push({a:0,h:12,H:min(big?37:34,HM-6,((sky-19)/u-7-9*hs)/z),r:0,d:0,T:.42,s:hs,f:-1.5*s,b:-.2*s,o:7,p:0,w:11,g:78,i:3});
 A.fx.push({x:X,y:Y,vx:0,vy:0,g:0,t:0,l:1.25,cx:X,yS,u,z,s,L,f:draw});
 [294,370,440,587].forEach((f,i)=>A.tone(f,.2,.034,'triangle',f*1.12,i*.06))}}};
