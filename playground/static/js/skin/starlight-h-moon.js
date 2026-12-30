/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별빛 요격대 배경 '보름달 은하'(2027-09-06, 추석): 화면에 다 안 들어오는 큰 보름달이 천천히 지나가고, 그 앞으로 비늘구름과 기러기 떼가 흐른다
(()=>{
const {sin,cos,max,min,sqrt,exp,abs,pow,acos,atan2,PI,round,floor,ceil}=Math,TAU=PI*2,D2=PI/180,W=360,H=640,cl=v=>v<0?0:v>1?1:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const rnd=s=>()=>(s=s*16807%2147483647)/2147483647,hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),css=(c,a=1)=>`rgba(${c.map(v=>v|0).join()},${a})`,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const cvs=(w,h,k)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);const x=c.getContext('2d');x.scale(k,k);x.lineCap=x.lineJoin='round';return[c,x]};
const glow=(x,a,b,r,c,al)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,c);g.addColorStop(.35,c+'70');g.addColorStop(1,c+'00');x.globalAlpha=al;x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2);x.globalAlpha=1};
// 화면 화소에 꼭 맞춘 사본을 만들어 두고 그대로 찍는다(매번 늘려 그리는 것보다 아홉 배쯤 빠르다). 화소가 아주 촘촘한 폰은 기억 자리를 아끼려고 그냥 그린다
// ZM 은 화면 배율. 화소가 성긴 PC 에서는 자리를 반올림하지 않는다(천천히 움직일 때 톡톡 끊겨 보이지 않게)
let ZM=2;const stamp=(x,o,X,Y,w,h)=>{x.save();x.translate(X,Y);const t=x.getTransform(),s=abs(t.a)+abs(t.b);if(s>2.7)x.drawImage(o.c,0,0,w,h);else{const k=[t.a,t.b,t.c,t.d].map(v=>round(v*500)).join();
 if(o.k!==k){const P=[0,1,2,3].map(i=>[t.a*w*(i&1)+t.c*h*(i>>1),t.b*w*(i&1)+t.d*h*(i>>1)]),q=(f,j)=>f(...P.map(p=>p[j])),a=floor(q(min,0)),b=floor(q(min,1)),[d,g]=cvs(q(max,0)-a+1,q(max,1)-b+1,1);g.imageSmoothingQuality='high';g.setTransform(t.a,t.b,t.c,t.d,-a,-b);g.drawImage(o.c,0,0,w,h);Object.assign(o,{k,d,a,b})}
 const r=ZM<2?v=>v:round;x.setTransform(1,0,0,1,r(t.e+o.a),r(t.f+o.b));x.drawImage(o.d,0,0)}x.restore()};
const field=(r,a,b)=>{const T=Float32Array.from({length:a*b},r);return(u,v)=>{let i=floor(u),j=floor(v);const s=u-i,t=v-j,p=s*s*(3-2*s),q=t*t*(3-2*t);i%=a;if(i<0)i+=a;j%=b;if(j<0)j+=b;const k=i+1<a?i+1:0,l=(j+1<b?j+1:0)*a;j*=a;return(T[j+i]*(1-p)+T[j+k]*p)*(1-q)+(T[l+i]*(1-p)+T[l+k]*p)*q}};
/* ── 보름달 ── 반지름 1 인 원판 위 자리. 바다(어두운 들판)는 [x,y,반폭,반높이,기운 각,짙기]. 멀리서 보면 절구 앞에 선 토끼로 보인다 */
const MR=174,SEA=[[-.42,-.62,.085,.215,-27,.88],[-.17,-.64,.075,.2,7,.82],[-.245,-.31,.19,.15,16,1],[-.48,-.03,.25,.25,-28,.98],[-.5,.28,.29,.26,12,1.02],[-.28,.55,.22,.085,6,.8],[-.13,.03,.16,.062,-20,.76],[.1,-.07,.062,.12,6,.6],[.115,.14,.05,.12,3,.52],[.17,.43,.185,.125,-5,.96],[.18,.6,.11,.085,0,.74],[.57,-.46,.14,.11,24,.85],[.38,-.67,.09,.045,-20,.32],[.73,-.08,.075,.13,10,.45],[.52,.1,.1,.05,-30,.22],[-.87,.08,.03,.08,0,.6],[-.02,-.9,.2,.04,4,.35]],
 // 빛줄기 뻗은 구덩이 [x,y,반지름,번짐,빛줄기 길이,세기]
 RAY=[[.47,.74,.03,.13,.62,1],[-.37,.14,.022,.08,.16,.52],[-.67,.21,.014,.05,.11,.42],[-.71,-.2,.012,.04,.08,.6],[.35,-.3,.012,.05,.12,.6],[.75,.27,.012,.045,.1,.5],[.04,-.5,.01,.035,.07,.45]];
// 바다 가장자리와 빛줄기는 부드러우니 얼굴은 반 크기(304)로 셈해 먼저 내보이고, 608 로 키운 뒤 잔결과 구덩이만 또렷하게 얹는다
function* moon(){let N=304,[c,x]=cvs(N,N,1),I=x.createImageData(N,N),D=I.data,r=rnd(41),f1=field(r,16,16),f2=field(r,37,37),f3=field(r,73,73),f4=field(r,128,128),f5=field(r,211,211),w1=field(r,16,16),w2=field(r,16,16),an=field(r,48,8),S=SEA.map(([a,b,rx,ry,t,k])=>[a,b,1/rx,1/ry,cos(t*D2),sin(t*D2),k,min(rx,ry),max(rx,ry)*(1+.031/min(rx,ry))]);
 for(let Y=0;Y<N;Y++){if(Y%8==7)yield;const v=(Y+.5)/N*2-1,E=S.filter(s=>abs(v-s[1])<s[8]+.12);for(let X=0;X<N;X++){const u=(X+.5)/N*2-1,d=sqrt(u*u+v*v);if(d>1.03)continue;const zz=sqrt(max(0,1-d*d)),e=d>.001?acos(zz)/d:1,U=u*e*3+8,V=v*e*3+8,
  a1=w1(U*1.3,V*1.3)-.5,a2=w2(U*1.3+4,V*1.3+9)-.5,b1=f2(U*3.1,V*3.1)-.5,b2=f3(U*7,V*7)-.5,gx=u+a1*.1+b1*.075+b2*.05,gy=v+a2*.1+(f2(U*3.1+11,V*3.1+5)-.5)*.075+(f3(U*7+3,V*7+8)-.5)*.05;
  // 바다: 타원마다 가장자리를 흩트리고, 겹친 곳은 더 짙은 쪽을 따른다
  let se=0;for(let i=0;i<E.length;i++){const s=E[i],dx=gx-s[0],dy=gy-s[1];if(abs(dx)>s[8])continue;const p=(dx*s[4]+dy*s[5])*s[2],q2=(dy*s[4]-dx*s[5])*s[3],h=(1-sqrt(p*p+q2*q2))*s[7];if(h<-.03)continue;const g=s[6]*sm(-.026,.026,h)*(.82+.18*cl(h*9));se=max(se,g)+min(se,g)*.1}
  // 빛줄기: 구덩이에서 뻗는 방향마다 밝기가 다르고, 멀어지며 끊긴다
  let ry=0;for(let i=0;i<7;i++){const [a,b,R,s,l,k]=RAY[i],dx=u-a,dy=v-b,D=sqrt(dx*dx+dy*dy);if(D>l*3)continue;const t=atan2(dy,dx)/TAU*48,n=pow(an(t*.5,1)*.5+an(t,3)*.35+a1*.15+.12,1.9)*.62;ry+=k*(exp(-D*D/(s*s))*.4+n*exp(-D/l)*cl(D/R-.6)*(.35+1.1*f2(U*2.6+2,V*2.6))*.55)}
  const n=f1(U*1.7,V*1.7),s2=cl(se),hi=.64+.11*(n-.5)+.1*b1+.08*b2,lo=.3+.1*(f2(U*2.2+20,V*2.2+3)-.5)+.05*b1+.04*b2;
  let L=hi+(lo-hi)*s2;L+=ry*(.92-L);const z=(Y*N+X)*4,wa=cl((n-.4)*1.6)*(1-s2)*.4;L*=.84+.16*pow(zz,.5)-.06*u-.07*v;
  D[z]=L*(180-s2*32+wa*30);D[z+1]=L*(198-s2*14+wa*12);D[z+2]=L*(236+s2*14-wa*16);D[z+3]=255}}
 x.putImageData(I,0,0);yield c;
 const h=c;N=608;[c,x]=cvs(N,N,1);x.imageSmoothingQuality='high';x.drawImage(h,0,0,N,N);const G=x.getImageData(0,0,N,N),E=G.data;for(let Y=0;Y<N;Y++){if(Y%16==15)yield;for(let X=0;X<N;X++){const z=(Y*N+X)*4;if(!E[z+3])continue;const g=1+.085*(f4(X*.18,Y*.18)+f5(X*.34,Y*.34)-1);E[z]*=g;E[z+1]*=g;E[z+2]*=g}}x.putImageData(G,0,0);
 // 구덩이: 가장자리로 갈수록 납작하게. 왼쪽 위에서 빛이 드니 안쪽은 왼쪽 위가 그늘, 오른쪽 아래가 밝다
 x.setTransform(N/2,0,0,N/2,N/2,N/2);const put=(a,b,f)=>{const d=Math.hypot(a,b),z=sqrt(max(.04,1-d*d)),t=atan2(b,a);x.save();x.translate(a,b);x.rotate(t);x.scale(z,1);x.rotate(-t);f();x.restore()};yield;
 const crater=(R,k)=>{for(const [c,o,a] of [['#10172f',-.16,.42],['#dbe5fb',.16,.4]]){const g=x.createRadialGradient(-o*R*2.4,-o*R*2.4,R*.62,0,0,R);g.addColorStop(0,c+'00');g.addColorStop(.85,c);g.addColorStop(1,c+'00');x.globalAlpha=a*k;x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,TAU);x.fill()}};
 for(let i=0;i<1500;i++){const t=r()*TAU,d=sqrt(r())*.985,a=cos(t)*d,b=sin(t)*d,R=.0032+.016*pow(r(),2.4)+.026*pow(r(),18);let s=0;for(const [p,o,ix,iy,co,si,k] of S){const dx=a-p,dy=b-o,e=(dx*co+dy*si)*ix,g=(dy*co-dx*si)*iy;if(k>.5&&e*e+g*g<1.1){s=1;break}}if(s&&r()<.86)continue;
  if(R<.0062){x.globalAlpha=(s?.2:.32)*r()+.05;x.fillStyle=r()<.55?'#dfe8ff':'#1a2242';x.beginPath();x.arc(a,b,R*.8,0,TAU);x.fill()}else put(a,b,()=>crater(R,s?.45:.45+r()*.55));if(i%60==59)yield}
 for(const [a,b,R] of RAY)put(a,b,()=>{glow2(x,0,0,R*1.8,'#e6edff',.45);crater(R,1.25)});return c}
const glow2=(x,a,b,r,c,al)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,c);g.addColorStop(.4,c+'60');g.addColorStop(1,c+'00');x.globalAlpha=al;x.fillStyle=g;x.beginPath();x.arc(a,b,r,0,TAU);x.fill();x.globalAlpha=1};
/* ── 하늘 ── 단계마다 [바탕, 달빛 번짐, 구름 그늘, 구름 빛, 구름 띠의 어긋남] */
const SK=[['#060a1c','#24407e','#1c2a58','#a9bce6',.22],['#0d0820','#4a2f7c','#33235e','#c9b0dc',3],['#04121c','#1c5468','#143a50','#a6cfd6',6]];
// 솜뭉치 하나: 크고 작은 공 여남은 개를 붙여 빚는다. 윗면은 달빛을 받고 아래는 그늘지며 풀어진다. 가장자리는 잔결로 뜯어 솜처럼
const puff=function*(r,f,S,L){const w=72,h=46,[c,x]=cvs(w,h,1),I=x.createImageData(w,h),D=I.data,o=r()*50,n=8+r()*6|0,m=r()*.6-.3,B=Array.from({length:n},(_,i)=>{const a=(i+.5)/n*2-1+(r()-.5)*.24,k=1-pow(a-m,2)*.8;return[a*.58,.09-k*(.06+r()*.17),(.16+.13*r())*(.5+.5*k)+.05]});
 for(let Y=0;Y<h;Y++){if(Y%12==11)yield;for(let X=0;X<w;X++){const p=(X+.5)/w*2-1,q=((Y+.5)/h*2-1)*h/w,n2=f(p*7+3,q*7+o)-.5,n3=f(p*15+o,q*15+5)-.5,u=p+(f(p*3+o,q*3+9)-.5)*.16+n2*.1+n3*.05,v=q+(f(p*3+7,q*3+o)-.5)*.14+(f(p*7+o,q*7+11)-.5)*.09+n3*.04;let T=1,U=1e-6,A=0,C=0;
  for(const [a,b,R] of B){const dx=(u-a)/R,dy=(v-b)/R/.86,d=1-(dx*dx+dy*dy)/2.1;if(d<=0)continue;const e=exp(sqrt(d)*R*24);T*=1-d*d*(3-2*d)*.72;U+=e;A+=dx*e;C+=dy*e}
  if(T>.995)continue;const d=1-T,al=sm(.04,1.02,d+n2*.5*(1-d*.6)+n3*.3)*(1-.62*sm(-.04,.36,v))*sm(1,.84,abs(p)),lt=cl(.52-.34*C/U-.1*A/U+n2*.3+n3*.16-.5*sm(-.1,.32,v)),e=(Y*w+X)*4;for(let j=0;j<3;j++)D[e+j]=S[j]+(L[j]-S[j])*lt+(255-L[j])*cl(lt-.72)*.9;D[e+3]=255*al}}
 x.putImageData(I,0,0);return c};
// 비늘구름: 솜뭉치를 기운 줄에 맞춰 늘어놓는다(두 줄마다 1화소를 옮겨 찍어, 미뤄 둔 그리기가 마지막에 몰리지 않게). 하늘을 비스듬히 두 띠 지나고, 띠 가운데는 크고 짙어 서로 녹아 붙고 끝은 작고 옅게 흩어진다. 위아래(640)가 이어진다. R 이면 판을 눕힌 '큰 화면'이라 줄도 뭉치도 화면 기준으로 가로로 눕힌다
function* cloud(v,q,R){const [,,sh,li,of]=SK[v],w=W*q|0,h=H*q|0,[c,x]=cvs(W,H,q),r=rnd([1032,318,335][v]),f1=field(r,16,8),f=field(r,64,64),S=hex(sh),L=hex(li),P=[];for(let i=0;i<9;i++){P.push(yield* puff(r,f,S,L));yield}
 yield;const J=Array.from({length:42*32*5},r),[z,y]=cvs(64,64,1),[k,e]=cvs(w,h*2,1);glow(y,32,32,32,'#'+mix(S,L,.42).map(v=>(v|0).toString(16).padStart(2,0)).join(''),1);
 for(const p of [0,1])for(let j=-3,M=R?21:42,N=R?28:19;j<M;j++){if(j%2==0){e.drawImage(c,0,0,1,1);yield}for(let i=-2;i<N+2;i++){const g=(((j+36)%36)*32+(i+N)%N)*5,a=J[g]-.5,b=J[g+1]-.5,m=i+(j&1)/2+.5+a*.9;let u=m*21-12,o=(j+.5+b*.8)*H/36;if(R){o=m*H/28;u=(j+.5+b*.8)*17.8+7*sin(o/H*TAU*2+of)}
  const s=((o%H+H)%H)/H,wa=f1(u/90+of,s*8)-.5,n=(R?u*.0043+.06*sin(s*TAU+of)+.1:s*2+u*.0021)+wa*.34+of*.13,t=n-floor(n),d=exp(-(((t-.5)/.18)**2))*cl(.1+f1(u/120+2,s*8+1)*1.5);if(d<.06||J[g+2]>.4+d*1.5)continue;if(!R)o+=8*sin(u/70+of)-u*.13;
  x.save();x.translate(u,o);if(R)x.rotate(-PI/2);if(!p){x.scale(1.5,.8);x.globalAlpha=.1*d;x.drawImage(z,-36,-36,72,72)}else{const l=.3+.34*d*(.4+J[g+3])+.16*J[g+3]**4;x.rotate(a*.3);x.scale(J[g+4]<.5?-l:l,l*(.82+.3*J[g+4]));x.globalAlpha=cl(.12+.85*d)*(.75+.25*J[g+3]);x.drawImage(P[J[g+2]*997%9|0],-48,-30.7,96,61.4)}x.restore()}}
 yield;e.clearRect(0,0,2,2);e.drawImage(c,0,0);e.drawImage(c,0,h);return k}
// 달(가운데 A,C) 앞의 구름만 다시 찍는다. 나머지 하늘의 구름은 하늘 그림에 들어 있다. 한 바퀴를 화면 화소에 맞춰 구워 두되, 반 바퀴 밀어 이음매가 그림 안쪽에 오게 한다
const band=(x,o,X,y,A,C)=>{const t=x.getTransform(),s=abs(t.a)+abs(t.b),w=W+60,R=t.b,P=round(H*s),Q=ceil(w*s),k=P+(R?'r':'');x.save();x.beginPath();x.arc(A,C,MR+.5,0,TAU);x.clip();if(s>2.7)x.drawImage(o.c,X,y-H,w,H*2);else{
 if(o.k!==k){const [d,g]=R?cvs(P,Q,1):cvs(Q,P,1);g.imageSmoothingQuality='high';if(R)g.setTransform(0,1,-1,0,P,0);g.drawImage(o.c,0,-P/2,Q,P*2);o.d=d;o.k=k}
 const h=(y+H/2)%H,a=round(t.e+(R?-s*h:X*s)),b=round(t.f+(R?X:h)*s);x.setTransform(1,0,0,1,0,0);for(const i of [0,P])R?x.drawImage(o.d,a-i,b):x.drawImage(o.d,a,b-i)}x.restore()};
/* ── 기러기 ── 옆 위에서 본 모습. 목을 길게 뻗고, 날개는 팔·손 두 마디에 깃 끝이 갈라진다. x 는 cm 자리, p 날갯짓 0~1 */
const ad=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],pj=([a,b,c])=>[b*.95+a*.3,-c*.9+(a*.95-b*.3)*.46],
 pol=(x,P,f)=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fillStyle=f;x.fill()},
 goose=(x,p)=>{const th=p*TAU,wing=k=>{const a=(6+33*cos(th))*D2,b=a+30*sin(th)*D2,f=max(0,-sin(th)),s1=9*D2,s2=(-8-32*f)*D2,S=[k*5,10,4],A=[k*cos(a)*cos(s1),sin(s1),sin(a)],h=[k*cos(b)*cos(s2),sin(s2),sin(b)],w=ad(S,A,33-4*f),F=[];
   for(let i=0;i<8;i++)F.push([ad(S,A,i/8*(33-4*f)),[0,-1,-.05],25+i*.3]);for(let i=0;i<9;i++){const q=(6+76*pow(i/8,1.15))*(1-.3*f)*D2;F.push([ad(w,h,i/8*25),[h[0]*sin(q),h[1]*sin(q)-cos(q),h[2]*sin(q)-.04],[27,28,29.5,31,32,32,30,26,19][i]])}
   const tp=(q,o=1)=>F.map(([R,d,l])=>pj(ad(R,d,l*q*o))),L=F.map(q=>pj(q[0])),out=q=>{const P=[...L],T=tp(q),N=tp(q*.86);for(let i=T.length;i-->0;){P.push(T[i]);if(i)P.push([(N[i][0]+N[i-1][0])/2,(N[i][1]+N[i-1][1])/2])}return P},lt=.75+.35*cos(b)*(k<0?1:.9);
   const c=v=>css(hex(v).map(q=>q*lt));pol(x,out(1),c('#1d2440'));x.strokeStyle='rgba(160,180,225,.2)';x.lineWidth=.7;x.beginPath();const T=tp(.96);F.forEach((q,i)=>{x.moveTo(...L[i]);x.lineTo(...T[i])});x.stroke();
   pol(x,[...L,...tp(.6).reverse()],c('#333d62'));pol(x,[...L,...tp(.34).reverse()],c('#4d5a86'));x.strokeStyle='#b9c9ee';x.globalAlpha=.75;x.lineWidth=1.5;x.beginPath();L.forEach((p,i)=>i?x.lineTo(p[0],p[1]-.4):x.moveTo(p[0],p[1]-.4));x.stroke();x.globalAlpha=1};
  wing(-1);
  const up=[[-38,1.5],[-26,5.5],[-12,8.5],[3,9.6],[15,7.6],[24,5],[33,4.6],[41,6.6],[46.5,6.8],[51,4.4],[58,2.6]],dn=[[57,1.6],[50,1.4],[44,1],[37,.2],[27,-.6],[17,-5.4],[4,-9.4],[-10,-8],[-24,-3],[-38,-.6]],P=[...up,...dn].map(([b,c])=>pj([0,b,c]));
  x.beginPath();x.moveTo((P[0][0]+P[20][0])/2,(P[0][1]+P[20][1])/2);P.forEach((q,i)=>{const n=P[(i+1)%P.length];x.quadraticCurveTo(...q,(q[0]+n[0])/2,(q[1]+n[1])/2)});const g=x.createLinearGradient(0,-9,2,11);g.addColorStop(0,'#5f6c98');g.addColorStop(.45,'#333c60');g.addColorStop(1,'#8f9cc2');x.fillStyle=g;x.fill();
  x.fillStyle='#c98f6a';x.globalAlpha=.8;x.beginPath();x.moveTo(...pj([0,50.6,4.4]));x.lineTo(...pj([0,58.4,2.2]));x.lineTo(...pj([0,50.6,1.6]));x.fill();x.globalAlpha=1;pol(x,[[-38,1.5],[-27,5],[-25,-2.4],[-38,-.6]].map(([b,c])=>pj([0,b,c])),'#c3cde6');pol(x,[[-39,1.4],[-33,3.4],[-33,-1.6],[-39,-.6]].map(([b,c])=>pj([0,b,c])),'#232a48');
  wing(1)};
/* ── 청사초롱 ── 붉은 비단과 푸른 비단을 위아래로 두른 등. 멀리 뜬 별처럼 옅게 쓴다 */
const lin=(x,a,b,c,d,s)=>{const g=x.createLinearGradient(a,b,c,d);s.forEach((q,i)=>g.addColorStop(i/(s.length-1),q));return g},
 lamp=x=>{const Q=(y0,y1,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(-12.4,y0);x.quadraticCurveTo(0,y0+4.4,12.4,y0);x.lineTo(12.4,y1);x.quadraticCurveTo(0,y1+4.4,-12.4,y1);x.fill()};
  Q(-25,-3,lin(x,-12.4,0,12.4,0,['#5e1a2c','#b4485a','#d8707a','#a83e52','#541626']));Q(-3,19,lin(x,-12.4,0,12.4,0,['#14284e','#3a63a6','#5f8cc8','#345a9c','#112244']));
  // 안에서 비치는 불빛과 비단의 세로 주름
  x.save();x.globalCompositeOperation='lighter';x.beginPath();x.rect(-12.4,-25,24.8,46);x.clip();x.scale(.62,1);glow(x,0,-3,25,'#ffe0b4',.85);x.restore();for(const k of [-.72,-.38,0,.38,.72]){x.strokeStyle='#1a0f24';x.globalAlpha=.2;x.lineWidth=.7;x.beginPath();x.moveTo(12.4*k,-24);x.lineTo(12.4*k,20);x.stroke()}
  // 가운데 금줄, 위아래 나무 테와 처마처럼 넓은 뚜껑
  x.globalAlpha=.9;x.strokeStyle='#f0d8a6';x.lineWidth=1.1;x.beginPath();x.moveTo(-12.4,-3);x.quadraticCurveTo(0,1.4,12.4,-3);x.stroke();x.globalAlpha=1;for(const [y,w] of [[-25,14.6],[19,13.6]]){x.fillStyle=lin(x,-w,0,w,0,['#20121e','#6a4450','#261722']);x.beginPath();x.moveTo(-w,y-1.6);x.quadraticCurveTo(0,y+3.4,w,y-1.6);x.lineTo(w,y+1);x.quadraticCurveTo(0,y+6,-w,y+1);x.fill()}
  x.fillStyle=lin(x,-14.6,0,14.6,0,['#20121e','#7a5260','#261722']);x.beginPath();x.moveTo(-14.6,-26.6);x.quadraticCurveTo(-5,-28.6,-3,-33);x.lineTo(3,-33);x.quadraticCurveTo(5,-28.6,14.6,-26.6);x.quadraticCurveTo(0,-21.6,-14.6,-26.6);x.fill();x.strokeStyle='#d9b98a';x.lineWidth=.9;x.beginPath();x.arc(0,-35.4,2.2,0,TAU);x.stroke();
  // 매듭과 술: 양옆에 짧게, 가운데 길게
  for(const [X,Y,l] of [[-14,-24,12],[14,-24,12],[0,22,17]]){x.fillStyle='#c85a6e';x.beginPath();x.ellipse(X,Y+1.6,1.5,1.9,0,0,TAU);x.fill();for(let i=-2;i<3;i++){x.strokeStyle=i%2?'#5f86c8':'#c85a6e';x.lineWidth=.8;x.beginPath();x.moveTo(X+i*.25,Y+3);x.quadraticCurveTo(X+i*.5,Y+l*.6,X+i*.62,Y+l-abs(i)*.5);x.stroke()}}};
/* ── 한데 모으기 ── */
const GF=12,HZ=1.3,B={g:[],c:[],m:[]},V=[[0,0]];for(let i=1;i<6;i++){if(i<5)V.push([-22*i,-11.5*i+(i%2)*1.6]);V.push([-21*i-3,13.5*i-(i%2)*2])}
// 달에 달무리를 입힌 그림
const dress=(c,q)=>{const Z=MR*HZ,[o,x]=cvs(Z*2,Z*2,q),g=x.createRadialGradient(Z,Z,MR*.97,Z,Z,Z);for(const [t,c] of [[0,'#efe3cc88'],[.06,'#dcd3cc5c'],[.2,'#a9b6e03a'],[.45,'#8aa0da1c'],[.7,'#7f98d60b'],[1,'#7f98d600']])g.addColorStop(t,c);x.fillStyle=g;x.fillRect(0,0,Z*2,Z*2);x.imageSmoothingQuality='high';x.save();x.beginPath();x.arc(Z,Z,MR,0,TAU);x.clip();x.drawImage(c,Z-MR,Z-MR,MR*2,MR*2);
  // 둥근 맛: 왼쪽 위는 은빛으로 환하고 오른쪽 아래로 가라앉는다. 가장자리에는 빛 테
  x.translate(Z,Z);x.scale(MR,MR);for(const [a,b,R,S] of [[-.42,-.5,1.55,['#e4edff44','#e4edff14','#0a123000','#0a123050']],[0,0,1,[...Array(8).fill('#cfdcff00'),'#cfdcff0a','#dbe6ff6c']]]){const g=x.createRadialGradient(a,b,0,a,b,R);S.forEach((c,i)=>g.addColorStop(i/(S.length-1),c));x.fillStyle=g;x.fillRect(-1,-1,2,2)}x.restore();return{c:o}},
 // 하늘 한 장: 바탕, 달빛 번짐, 별, 구름(다 구워졌으면)
 paint=(n,v,c)=>{const [bg,gl]=SK[v],r=rnd(9+v);n.globalCompositeOperation='source-over';n.globalAlpha=1;n.fillStyle=bg;n.fillRect(0,0,W,H);for(const [a,b,R,k] of [[250,180,270,.42],[60,500,230,.3]])for(const o of [-H,0,H])glow(n,a,b+o,R,gl,k);
  for(let i=0;i<760;i++){const y=r()*H,m=i<430,X=m?((y*.9+(r()+r()+r()-1.5)*150)%W+W)%W:r()*W,z=r()<.05?1.4:.7;n.globalAlpha=.1+r()*r()*.6;n.fillStyle=['#dbe6ff','#ffffff','#ffeed6'][r()*3|0];n.fillRect(X,y,z,z)}n.globalAlpha=1;if(c)for(const i of [0,1]){n.save();n.imageSmoothingQuality='high';n.beginPath();n.rect(0,i*H/2,W,H/2);n.clip();n.drawImage(c.c,0,(i-1)*H,W,H*2);n.restore()}};
(window.NRS=window.NRS||{})['starlight-h-moon']=A=>{const J=[],N=[],now=()=>(((A.G||{}).stage||1)-1)%3;let last=0,job=0;
 // 굽기. yield 1 은 '이번 장은 여기까지': 무거운 걸음(입히기, 늘려 두기, 하늘 칠하기)이 한 장에 겹치지 않게
 function* bake(){const [w,h]=[112,146];if(!B.l){for(let i=0;i<GF;i++){const [a,y]=cvs(w,h,.9);y.translate(47,84);goose(y,i/GF);const [b,z]=cvs(w,h,.9);z.drawImage(a,0,0,w,h);z.globalCompositeOperation='source-in';z.fillStyle='#c9d8fb';z.fillRect(0,0,w,h);const [c,x]=cvs(w,h,.9);x.globalAlpha=.11;for(let k=0;k<8;k++)x.drawImage(b,cos(k*PI/4)*1.6,sin(k*PI/4)*1.6-.7,w,h);x.globalAlpha=1;x.drawImage(a,0,0,w,h);B.g[i]={c};B.g[i+GF]={c};if(i%3==2)yield}yield 1;{const [c,x]=cvs(38,82,2.4);x.translate(19,40);lamp(x);const [g,y]=cvs(94,94,1);glow(y,47,47,47,'#ffb898',.42);B.h=[{c:g},{c:g}];const [f,z]=cvs(8,68,1);z.fillStyle=lin(z,0,0,0,68,['#04071600','#0407162c','#04071654','#04071662','#0407166e']);z.fillRect(0,0,8,68);B.f={c:f};B.l=c}yield 1}yield;
  const one=function*(v){if(!B.c[v]){const c=yield* cloud(v,1.3,B.r);yield 1;B.c[v]={c};yield 1;yield 1}};const add=function*(c,q){yield 1;B.m.push({...dress(c,q),t:performance.now()});yield 1;yield 1};const g=B.hi?0:moon();while(g){const {value:c}=g.next();if(c){yield* add(c,1.2);break}yield}yield* one(now());if(g){yield* add(yield* g,1.95);B.hi=1}
  for(let i;(i=B.c[now()]?[0,1,2].find(i=>!B.c[i]):now())!==undefined;)yield* one(i)}
 return{neb:['#060a1c',[['#24407e','#060a1c','#1b3060','#060a1c'],['#4a2f7c','#0d0820','#33235e','#0d0820'],['#1c5468','#04121c','#143a50','#04121c']],['#c4d4ff55','#d6e2ff99','#eef3ffc8']],
 sky(n,w,h,v){v%=3;const c=B.c[v];paint(n,v,c);N[v]=n;J[v]=c?0:{n};if(c)c.t=c.t||1},dust:'#b9c6ea',
 over(x,t){const p=performance.now(),v=now(),G=A.G,hot=!B.hi||!B.c[v],lim=!last?0:hot?max(7,min(28,(p-last)/3)):3,R=x.getTransform().b?1:0;last=p;
  const sc=A.SP.scn;
  // 판을 눕히거나 세우면 구름만 그 방향으로 다시 굽는다. 눕힌 판에서는 양옆 좁은 띠에 다른 단계 하늘이 선 채로 비치니, 지금 단계에만 구름을 얹는다(neb 의 일곱째 칸은 띠를 다시 그리게 하는 표시)
  if(B.r!==R){B.r=R;B.c=[];B.ok=job=0;N.forEach((n,i)=>J[i]={n})}else if(R&&B.v!==v){if(N[B.v]&&sc){paint(N[B.v],B.v);sc.neb[6]=sc.neb[6]?0:sc.neb[0]}J[v]={n:N[v]}}B.v=v;
  // 지금 보이는 것부터 굽는다. 다음 단계의 구름은 급하지 않으니, 옆 그림이 없는 폰에서는 6초 뒤에 조금씩
  if(lim&&!B.ok&&(hot||t>6||x.canvas.width>x.canvas.height)){job=job||bake();let r;do r=job.next();while(!r.done&&!r.value&&performance.now()-p<lim);if(r.done)B.ok=1}
  // 구름까지 든 하늘이 다 되면 바꿔 넣는다. 보고 있는 단계는 서서히, PC 양옆에 비치는 단계는 장수를 늘려 다시 그리게 한다
  J.forEach((j,i)=>{const c=B.c[i];if(!j||!c||R&&i!==v)return;if(!j.c){const [e,y]=cvs(W,H,1.7);paint(y,i,c);j.c=e;j.t=p;c.t=c.t||p;return}const a=i===v?cl((p-j.t)/700):1,s=sc;j.n.globalAlpha=a;j.n.drawImage(j.c,0,0,W,H);j.n.globalAlpha=1;if(a<1)return;J[i]=0;if(s&&i!==v)s.neb[3+i]=s.neb[0]});B.c.forEach((c,i)=>{if(i!==v)c.d=c.k=0});
  const X=-(G.px-180)*.15,TM=x.getTransform(),rt=TM.b,Z=MR*HZ,put=(a,b,f)=>{x.save();x.translate(a,b);if(rt)x.rotate(-PI/2);f();x.restore()};ZM=abs(TM.a)+abs(rt);
  // 달: 하늘보다 훨씬 천천히. 아직 끝이 걸려 있을 때 반대쪽에서 다음 달이 떠오른다. 구름은 달 앞을 지나는 것만 다시 찍는다
  const D=H+MR*2-40,q=t*3.2+250,M=B.m,l=M.length,ca=c=>c&&c.t?cl((p-c.t)/700):0,c=B.c[v];for(let k=max(0,floor(q/D)-1);k<=floor(q/D)+1;k++){const y=q-k*D,a=(k%2?108:246)+X*.35;if(y<-Z||y>H+Z)continue;put(a,y,()=>{for(const m of M.slice(-2))if(x.globalAlpha=ca(m),ca(m))stamp(x,m,-Z,-Z,Z*2,Z*2)});
   if(ca(c)&&l){x.globalAlpha=ca(c);band(x,c,-30+X,(t*12)%H,a,y);x.globalAlpha=1}}if(l>1&&ca(M[l-1])==1)M.splice(0,l-1);
  if(!B.l)return;
  // 기러기 떼: 비스듬히 가로지르고, 다음 떼는 반대쪽에서 온다
  const L=rt?H:W,T=(L+300)/30,u=t+1.1,n=floor(u/T),d=n%2?-1:1,e=(u%T)*30-L/2-22,by=[-98,96,-170,20][n%4];x.save();x.translate(W/2,H/2);if(rt){x.rotate(-PI/2);x.scale(1,.6)}x.scale(d,1);x.translate(e,by-e*.24+5*sin(t*.5));x.rotate(-.235);
  V.forEach(([a,b],i)=>{const n=i%2,s=n?.28:.335,f=((t*1.45-i*.115)%1+1)%1*GF|0;x.save();x.translate(a+1.6*sin(t*.8+i*2),b+1.8*sin(t*1.1+i*1.7));x.scale(s,rt?s/.6:s);stamp(x,B.g[f+n*GF],-47,-84,112,146);x.restore()});x.restore();
  // 청사초롱 별 둘: 하나는 가깝고 하나는 멀리 옅게
  for(const [i,[a,o,s,e]] of [[40,172,.88,.7],[326,452,.46,.5]].entries()){const y=(t*(3+s*6)+o)%(H+130)-65;put(a+X*.6,y,()=>{x.scale(s,s);x.globalAlpha=e+.06*sin(t*1.3+o);stamp(x,B.h[i],-47,-50,94,94);x.rotate(.07*sin(t*.9+o));x.drawImage(B.l,-19,-40,38,82)})}x.globalAlpha=1;
  // 달이 아래에 걸려도 왼쪽 아래 글자가 읽히게 화면 아래쪽을 가라앉힌다
  put(rt?292:W/2,rt?H/2:H-68,()=>{const w=rt?H:W;stamp(x,B.f,-w/2,0,w,68)})
 },
 deb:[0,1,2,3].map(i=>(x,r)=>{if(i<2){// 달돌: 왼쪽 위가 밝은 모난 돌에 작은 구덩이
   const P=[];for(let j=0;j<9;j++){const a=j/9*TAU,d=(i?6:8)*(.78+r()*.4);P.push([cos(a)*d,sin(a)*d*.84])}pol(x,P,lin(x,-6,-6,6,7,['#c3cde6','#7683a4','#2a3352']));x.save();x.clip();for(let j=0;j<4;j++){const a=(r()-.5)*9,b=(r()-.5)*8,R=1+r()*1.6;x.globalAlpha=.55;x.fillStyle='#2c3656';x.beginPath();x.arc(a,b,R,0,TAU);x.fill();x.strokeStyle='#dfe8fc';x.lineWidth=.5;x.beginPath();x.arc(a,b,R,.2,2.4);x.stroke()}x.restore();x.globalAlpha=1}
  else if(i==2){// 기러기 깃털
   x.rotate(.6);x.fillStyle=lin(x,-9,0,9,0,['#dbe4f8','#8f9cc0','#4d5a86']);x.beginPath();x.moveTo(-9,1);x.bezierCurveTo(-4,-3.6,5,-4.2,9.6,-1.4);x.bezierCurveTo(6,2.4,-2,3.4,-9,1);x.fill();x.strokeStyle='#eef3ff';x.lineWidth=.5;x.beginPath();x.moveTo(-10.6,1.6);x.quadraticCurveTo(-1,-.2,8.4,-1.4);x.stroke()}
  else for(const [a,b,R] of [[-4,1,5],[2,-1,6],[6,2,4]])glow(x,a,b,R,'#c3d0f0',.7)}),ob:[]}};
})();
