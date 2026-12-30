/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 통통 네온런 배경 '단풍 산길'(2027-10-04): 파란 가을 하늘과 둥근 화강암 능선, 단풍 든 산비탈, 기와 정자, 큰 단풍나무와 돌탑, 은행나무 쉼터, 나무 계단 전망대와 억새, 소나무 선 계곡 폭포. 잎이 살랑살랑 진다
(window.NRS=window.NRS||{})['tongtong-h-maple']=A=>{
const {hash,q2,mix,lgr,rgr,hkc,softS,atop,putS,tileS,fit,beat,band,bandS,wideW,near,rowS,airPass}=A,{PI,cos,sin,floor,round,max,min,abs,sign,hypot,sqrt}=Math,cl=(v,a,b)=>max(a,min(b,v)),pin=(g,c,x,y)=>g.drawImage(c,round(x),round(y),c.width/A.DPR,c.height/A.DPR),rnd=n=>()=>hash(n++),hk=(id,w,h,f)=>hkc('mp'+id,w*A.T,h*A.T,f);
// 짧은 붓: 타원, 네모, 둥근 네모, 이어 그은 선과 면(점이 넷·여섯이면 굽은 마디), 물건 자리로 옮긴 좌표(s 가 1, 위가 +), 글자
const el=(g,c,x,y,a,b=a,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()},rc=(g,c,...r)=>{g.fillStyle=c;g.fillRect(...r)},rb=(g,c,...r)=>{g.fillStyle=c;g.beginPath();g.roundRect(...r);g.fill()},tr=(g,P)=>{g.beginPath();P.forEach((q,i)=>i?q.length>4?g.bezierCurveTo(...q):q.length>2?g.quadraticCurveTo(...q):g.lineTo(...q):g.moveTo(...q))},ln=(g,w,c,...P)=>{tr(g,P);g.strokeStyle=c;g.lineWidth=w;g.stroke()},sh=(g,c,...P)=>{tr(g,P);g.fillStyle=c;g.fill()},un=(g,x,y,s,f)=>{g.save();g.translate(x,y);g.scale(s,-s);f();g.restore()};
const tint=(g,w,h,...c)=>atop(g,()=>rc(g,lgr(g,0,0,0,h,...c),0,0,w,h)),tx=(g,c,t,x,y,z)=>{g.fillStyle=c;g.font='900 '+z+'px sans-serif';g.textAlign='center';g.fillText(t,x,y)};
// 잎 색(그늘 → 햇빛): 0 붉은 단풍, 1 주황 단풍, 2 은행, 3 솔잎
const PK=[['#5c1626','#9c2630','#d2412f','#f26b3f','#ffa66a'],['#6e2a1c','#a84a22','#de7428','#f79a3c','#ffc97c'],['#8a5f1c','#b9861f','#e0ab28','#f8cf46','#ffeb96'],['#1d3a3c','#2d5648','#477654','#739a5c','#a9bd74']];
// 잎 한 장: 단풍잎은 일곱 갈래, 은행잎은 가운데가 갈라진 부채
const LF=(c,k,v)=>hk('L'+c+k+v,.36,.36,(g,w)=>{const r=w*.48,q=PK[c];g.translate(w/2,w/2);g.rotate(v*1.9-.8);g.scale(r,r);g.fillStyle=k<2?q[k]:lgr(g,-1,-1,1,1,q[min(4,k+1)],q[k],q[k-1]);
 if(c<2){const P=[[0,.3]];for(let j=0;j<7;j++){const a=-PI/2+(j-3)*.6,L=[.62,.84,.96,1,.96,.84,.62][j],p=(q,d)=>[cos(a+d)*q,sin(a+d)*q+.12];P.push(p(.3,-.3),[...p(L*.62,-.2),...p(L,0)],[...p(L*.62,.2),...p(.3,.3)])}sh(g,g.fillStyle,...P)}
 else sh(g,g.fillStyle,[-.05,.95],[-.03,.4],[-.6,.2,-.98,-.2],[-.7,-.62,-.12,-.66],[0,-.3],[.12,-.66],[.7,-.62,.98,-.2],[.6,.2,.03,.4],[.05,.95]);
 if(k>1)for(const a of c<2?[-1.2,-.6,0,.6,1.2]:[-.8,-.4,.4,.8])ln(g,.05,'#5a141447',[0,.25],[sin(a)*.7,.12-cos(a)*.7])});
// 잎 한 덩이(k 0 그늘 → 3 햇빛, v 모양 셋): 단풍은 납작한 층, 은행은 둥근 덩이, 솔은 위로 뻗친 솔잎 방석
const LZ=[[1.4,.86],[1.4,.86],[1.1,.96],[1.3,.66]],LB=(c,k,v)=>hk('B'+c+k+v,...LZ[c],(g,w,h)=>{const u=A.T,R=rnd(c*70+v*31+k*7),L=[[],[],[],[],[]],n=c>2?40:32;
 for(let i=0;i<n;i++){const a=i*2.4+v*1.7,q=sqrt((i+.5)/n)*(.82+.2*sin(a*3+v*2)+.1*sin(a*5)),x=cos(a)*q,y=sin(a)*q;L[cl(round([.1,1.1,1.9,2.8][k]+x*.5-y*1.2+(R()-.5)*1.3),0,4)].push([w*(.5+x*.4),h*(c>2?.62+y*.3:.5+y*.36),u*(.1+.05*R()),i%3])}
 L.forEach((P,j)=>{for(const [x,y,z,t] of P)if(c>2)for(let i=-4;i<5;i++){const a=i*.3+(R()-.5)*.2;ln(g,u*.015,PK[3][j],[x,y],[x+sin(a)*z*1.25,y-cos(a)*z*1.2])}else g.drawImage(LF(c,j,t),x-z,y-z,z*2,z*2)})});
// 뼈대: 줄기가 그대로 굵은 가지로 이어지고, 다른 굵은 가지는 높이를 달리해 갈라진다. 갈라질 때마다 굵기를 나누고 반대쪽으로 꺾인다(키 1 단위). 한 번만 셈한다
const SK={},bones=(sd,le,M,w0,tg,dr)=>SK[sd]||(SK[sd]=(()=>{const R=rnd(sd*97),B=[],C=[];
 const go=(p,a,w,l,d)=>{const st=.026;let [x,y]=p[p.length-1],sg=R()>.5?1:-1,nx=l*(d<2?.2:.18)+.02;for(let t=st;t<=l;t+=st){const z=t/l;
   if(d===1)a+=((cos(a)>0?tg:-PI-tg)-a)*st*1.5*z;else a+=(cos(a)>0?1:-1)*st*(z>.5?1.7:-.3)*dr;
   a+=(R()-.5)*(d>1?.5:.24);x+=cos(a)*st;y+=sin(a)*st;
   if(t>nx&&d<4&&z<.94){const q=.3+.25*R();go([[x,y,w]],a+sg*(.5+.45*R()),w*sqrt(q)*1.08,(l-t)*(.52+.3*R())+.07,d+1);a-=sg*.14;w*=sqrt(1-q*.75);sg=-sg;nx=t+l*(d<2?.12:.2)*(.7+.6*R())}
   w=max(.0022,w*(1-st*1.5));p.push([x,y,w]);if((d>1&&z>.3||z>.5)&&p.length%3===0)C.push([x,y])}
  B.push([d,p]);C.push([x,y])};
 let a=-PI/2+le,x=0,y=0;const p=[[0,0,w0]],tl=max(...M.map(q=>q[0]));for(let t=0;t<tl;t+=.02){a+=(R()-.5)*.14-le*.04;x+=cos(a)*.02;y+=sin(a)*.02;p.push([x,y,w0*(1-.3*t/tl)])}
 M.forEach(([h,b,l,q],i)=>{const j=min(p.length-1,round(h/.02));if(i)go([p[j].slice(0,2).concat(w0*q)],b,w0*q,l,1)});go(p.slice(),M[0][1],w0*M[0][3],M[0][2],0);
 return {B,C}})());
// 가지 하나: 굵기가 줄어드는 띠. o 는 옆으로 민 몫(−1 그늘 쪽 … 1 해 쪽), k 는 굵기 몫, f 는 밑동이 벌어진 정도, z 는 띠가 서서히 나타나는 마디 수
const limb=(g,p,o,k,c,f=0,z=0)=>{const L=[],Q=[];p.forEach((v,i)=>{const a=p[max(0,i-1)],b=p[min(p.length-1,i+1)],h=hypot(b[0]-a[0],b[1]-a[1])||1,nx=(a[1]-b[1])/h,ny=(b[0]-a[0])/h,w=v[2]*(1+f*Math.exp(-i*.5)),s=nx>=0?1:-1,m=w*o*.5*s,e=w*k*.5*(z?min(1,i/z):1)*s;L.push([v[0]+nx*(m-e),v[1]+ny*(m-e)]);Q.unshift([v[0]+nx*(m+e),v[1]+ny*(m+e)])});sh(g,c,...L,...Q)};
// 나무 다섯: [씨앗, 기운 정도, [갈라지는 높이, 방향, 길이, 굵기 몫]…(첫째가 줄기에서 그대로 이어진다), 밑동 굵기, 굵은 가지가 눕는 각, 잔가지가 처지는 정도]. 0·1·2 단풍, 3 은행(곧게), 4 소나무(굽은 줄기 위에만 가지)
const TR=[[3,.22,[[.22,-.85,.66,.8],[.15,-2.6,.62,.66],[.2,-1.85,.56,.56]],.085,-.2,1],[7,-.16,[[.24,-2.25,.68,.78],[.17,-.6,.6,.62],[.22,-1.4,.54,.55]],.085,-.2,1],[12,.1,[[.18,-1.25,.7,.75],[.14,-2.7,.6,.62],[.18,-.5,.56,.6]],.08,-.2,1],[41,.03,[[.56,-1.55,.42,.8],[.2,-.95,.5,.4],[.26,-2.25,.5,.42],[.36,-.85,.42,.4],[.42,-2.3,.4,.4],[.52,-1,.3,.4]],.07,-1.1,-.4],[23,.34,[[.52,-1.3,.34,.8],[.34,-.3,.4,.4],[.44,-2.85,.42,.46],[.5,-.2,.34,.42]],.07,-.05,-.5],[31,.05,[[.66,-1.5,.24,.8],[.5,-.3,.26,.34],[.56,-2.85,.28,.36],[.64,-.4,.24,.36],[.7,-2.7,.2,.36]],.045,-.02,-.5]],BK=[['#2f1d26','#5e3d44','#c89a86'],[],['#3a3036','#6e5a56','#cbb298'],['#43211f','#8a4836','#e09a72']];BK[1]=BK[0];
// 나무: (x,y) 밑동, s 키, i 나무 번호, c 잎 색, a·e 왼쪽·오른쪽 끝(위 끝은 0) 안으로 맞춘다, z 잎 덩이 크기
const tree=(g,x,y,s,i,c,a,e,z=1)=>{const {B,C}=bones(...TR[i]),K=BK[c],u=A.T*z,[W,H]=LZ[c].map(v=>v*u),X=C.map(q=>q[0]),kl=min(1.2,(x-a-W*.56)/-min(...X)/s),kr=min(1.2,(e-x-W*.56)/max(...X)/s),kt=min(1.1,(y-H*.64)/-min(...C.map(q=>q[1]))/s),f=q=>[x+q[0]*s*(q[0]<0?kl:kr),y+q[1]*s*kt,(q[2]||0)*s],low=y-s*(c>2?.4:.26),R=rnd(TR[i][0]*31),P=[],
 V=B.map(([d,p])=>{const v=p.map(f),j=d>1?v.findIndex(q=>q[1]>low):-1;return [d,j<0?v:v.slice(0,j)]}).filter(q=>q[1].length>2).sort((p,q)=>q[0]-p[0]);
 for(const q of C){const [a,b]=f(q);if(b<low&&!P.some(p=>hypot((p[0]-a)*.62,p[1]-b)<u*(c>2?.3:.24)))P.push([a,b,R()])}P.sort((p,q)=>p[1]-q[1]);
 const st=(a,b,k)=>{const q=LB(c,k,floor(R()*3));z<1?g.drawImage(q,a-W/2,b-H/2,W,H):pin(g,q,a-W/2,b-H/2)};for(const [a,b] of P)st(a-u*.1,b+u*.14,0);
 for(const [d,v] of V)limb(g,v,0,1,K[d>2?1:0],d>1?.2:d?.45:.75);for(const [d,v] of V)if(d<3){limb(g,v,.42,.55,K[1],d?0:.75,d?4:0);limb(g,v,.84,.15,K[2],d?0:.75,d?5:0)}
 // 껍질: 줄기를 따라 내려오는 골
 const v=V[V.length-1][1],k=min(v.length-3,24);for(let i=0;i<46;i++){const j=floor(R()*k),o=(R()-.5)*.86,p=(j,o)=>[v[j][0]+o*v[j][2]*(1+.75*Math.exp(-j*.5)),v[j][1]];ln(g,s*(c>2?.006:.0035),o>.1?'#ffd6b44c':'#1006166b',p(j,o),p(j+2,o+.06*(R()-.5)))}
 for(const [a,b,q] of P){const t=(a-x)/s*1.1+(low-b)/s*1.5+(R()-.5)*.5;if(q<.86)st(a+(R()-.5)*u*.3,b+(R()-.5)*u*.2,t>.72?3:t>.2?2:1)}};
// 자연석: 모가 닳은 돌. (x,y) 는 밑 가운데. 해 드는 오른쪽 위는 밝고 왼쪽 아래는 그늘진다
const BB=(x,y,w,h,sd,n=7,e=.3)=>{const P=[],f=v=>sign(v)*abs(v)**.7;for(let i=0;i<n;i++){const a=(i+.6*hash(sd+i))*2*PI/n,q=.45+.1*hash(sd*3+i);P.push([x+w*q*f(cos(a)),y-h*.5+h*q*f(sin(a))])}const m=(p,q)=>[mix(p[0],q[0],e),mix(p[1],q[1],e)];return P.flatMap((p,i)=>[m(p,P[(i+n-1)%n]),[...p,...m(p,P[(i+1)%n])]])};
const TN=[['#efe4d8','#b9b0b4','#77738b','#454262'],['#e6d3be','#b09a96','#786680','#463a58'],['#e2e4e2','#a1a8b6','#666d8c','#3c4164']];
const stone=(g,x,y,w,h,sd)=>{sh(g,lgr(g,x+w*.34,y-h,x-w*.3,y,...TN[floor(hash(sd*7)*3)]),...BB(x,y,w,h,sd));sh(g,'#fff6e64c',...BB(x+w*.07,y-h*.46,w*.74,h*.46,sd+5))};
// 큰 화강암 바위: 해 드는 윗면, 그늘진 면, 금, 바위옷
const rock=(g,x,y,w,h,sd)=>{const P=BB(x,y,w,h,sd,9,.24),R=rnd(sd*13+1),u=A.T,m=(X,Y)=>[x+w*X,y-h*Y];sh(g,lgr(g,x+w*.36,y-h,x-w*.34,y,...TN[sd%3]),...P);g.save();tr(g,P);g.clip();
 const a=-.2+.26*R(),b=.64+.16*R(),c=.18+.16*R();sh(g,'#2c245452',m(a-.06,1.2),m(a-.02,b+.1),m(a+.05,b-.08),m(a-.04,c+.18),m(a+.03,-.2),m(-.7,-.2),m(-.7,1.2));sh(g,'#fff6e657',m(a-.02,1.2),m(a+.04,b+.06),m(a+.24,b),m(a+.36,b+.07),m(.7,b-.12),m(.7,1.2));sh(g,'#3c326033',m(a+.03,c+.05),m(a+.3,c+.1),m(.7,c-.04),m(.7,-.3),m(a,-.3));
 for(let i=0;i<w*h/u/u*16;i++)rc(g,i%2?'#fff8ec4c':'#2822483d',x+(R()-.5)*w,y-R()*h,u*.014,u*.01);
 for(let i=0;i<1+w/u*.6;i++){let X=a+(R()-.3)*.6,Y=.35+.6*R(),d=R()>.4?-PI/2:R()*.5;const L=[m(X,Y)];for(let j=0;j<4;j++){d+=(R()-.5)*1.1;X+=cos(d)*.09;Y+=sin(d)*.1;L.push(m(X,Y))}ln(g,u*.022,'#261e4280',...L);ln(g,u*.01,'#fff0e066',...L.map(q=>[q[0]+u*.017,q[1]]))}
 for(let i=0;i<45;i++){const j=i%5;el(g,j%2?'#969e5866':'#60764e66',...m((hash(sd+j)-.5)*.8+(R()-.5)*.16,(j%3?.28:.8)+(R()-.5)*.1),u*(.014+.024*R()),u*.016)}g.restore()};
// 돌탑: 크기 다른 자연석을 아래는 넓게, 위로 갈수록 좁게 쌓고 꼭대기에 납작한 돌 몇 장을 얹었다
const cairn=(g,x,y,w,h,sd)=>{const R=rnd(sd),s=(X,Y,a,b)=>stone(g,X,Y,a,b,floor(R()*900));sh(g,'#2f2b48',[x-w*.44,y],[x-w*.4,y-h*.4,x-w*.08,y-h*.96],[x+w*.08,y-h*.96],[x+w*.4,y-h*.4,x+w*.44,y]);
 for(let Y=0;Y<h;){const t=Y/h,H=h*(.13-.06*t)*(.8+.45*R()),W=w*(1-.2*t-.62*t*t)*(.96+.08*R()),k=max(2,round(W/w/(.27-.1*t)+R()-.5)),S=[];for(let i=0;i<k;i++)S.push(.5+R());let X=x-W/2+w*.03*(R()-.5);for(const q of S){const z=W*q/S.reduce((a,b)=>a+b);s(X+z/2,y-Y+H*(.16+.2*(R()-.5)),z*1.12,H*(1.1+.3*R()));X+=z}Y+=H*.94}
 let Y=y-h*1.02;for(const [a,b] of [[.36,.09],[.2,.11],[.29,.06],[.13,.09]]){s(x+w*(a-.24)*.2,Y,w*a,h*b);Y-=h*b*.9}};
// 육모정: 기와를 얹은 모임지붕의 세 면이 보인다. 기왓골이 처마까지 흐르고 처마 끝은 살짝만 들린다. (x,y) 는 바닥 가운데
const hall=(g,x,y,u)=>{rc(g,'#2a1830',x-u*1.8,y-u*.5,u*3.6,u*.45);for(let i=0;i<9;i++)stone(g,x+u*(i*.49-1.96),y+u*.05,u*(.5+.12*hash(i*7)),u*(.24+.1*hash(i*5)),i*17+3);stone(g,x,y+u*.08,u*1.5,u*.26,8);stone(g,x+u*.05,y-u*.13,u*1.15,u*.2,61);
 un(g,x,y,u,()=>{const D='#2c3252',C=t=>[cos(t*PI/3),sin(t*PI/3)],
 // 면 i(0 왼쪽, 1 앞, 2 오른쪽), r 가운데 0 → 모서리 원 1, s −1 → 1, z 높이 → 화면 자리(눈높이 1, 가까울수록 크게)
 Q=(i,r,s,z)=>{const p=C(3-i),q=C(2-i),k=(s+1)/2,f=1+.05*mix(p[1],q[1],k)*r;return [mix(p[0],q[0],k)*r*2.3*f,1+(z-1)*f]},
 F=(i,r,s)=>Q(i,r,s,2.24+1.26*((1-r)*.58+(1-r)**2*.42)+.16*r**3*abs(s)**2.6),
 N=(n,f)=>Array.from({length:n+1},(_,j)=>f(j/n)),E=(i,r,z)=>N(8,t=>Q(i,r,t*2-1,z)),al=f=>[0,2,1].forEach(f);
 // 주춧돌, 마루, 난간, 기둥
 for(const a of [-1.6,-.86,.86,1.6])rc(g,lgr(g,a-.12,0,a+.12,0,'#5d5876','#c4b8b6'),a-.12,.17,.24,.28);
 sh(g,lgr(g,-2,0,2,0,'#8d5a44','#d9a274','#f0c08c'),Q(0,.84,-1,.5),Q(1,.84,-1,.5),Q(1,.84,1,.5),Q(2,.84,1,.5),[.92,.56],[-.92,.56]);al(i=>{const a=Q(i,.84,-1,.5),b=Q(i,.84,1,.5);sh(g,['#4e2d30','#7a4a3a','#a86c4a'][i],a,b,[b[0],b[1]-.13],[a[0],a[1]-.13])});
 for(const [i,r,w,c,n] of [[1,.68,.03,'#5a3036',12],[0,.78,.045,'#7d3b36',7],[2,.78,.045,'#c06a4c',7]]){for(const z of [.66,.8,1.02])ln(g,z>1?w*1.5:w,c,Q(i,r,-1,z),Q(i,r,1,z));N(n,t=>ln(g,w,c,Q(i,r,t*2-1,(t*n+.1|0)%3?.8:.5),Q(i,r,t*2-1,1.02)))}
 for(const a of [Q(0,.74,-1,0),Q(2,.74,1,0),Q(1,.74,-1,0),Q(1,.74,1,0)].map(q=>q[0])){rc(g,lgr(g,a-.09,0,a+.09,0,'#5c2226','#a3423a','#dd8562'),a-.09,.5,.18,1.72);rc(g,'#280a1e59',a-.09,1.92,.18,.3)}
 // 처마 밑: 서까래와 단청 입힌 도리
 al(i=>{const O=N(12,t=>F(i,1,1-t*2));sh(g,['#2b1a2c','#3c2230','#4a2a34'][i],...E(i,.72,2.16),...O);for(let t=.04;t<1;t+=i==1?.066:.1){const q=F(i,.985,t*2-1);ln(g,.05,['#2f5d58','#47877a','#5fa08c'][i],Q(i,.72,t*2-1,2.16),[q[0],q[1]-.03]);el(g,'#d9ead2',q[0],q[1]-.04,.021)}
  ln(g,.17,['#23524e','#2f6f63','#3f8a78'][i],...E(i,.74,2.1));ln(g,.022,'#bfe0cc',...E(i,.74,2.18));for(const s of [-1,1])['#d2543f','#f3e6cf','#e2a044'].forEach((c,j)=>ln(g,.035,c,Q(i,.74,s*(.9-j*.085),2.03),Q(i,.74,s*(.9-j*.085),2.17)))});
 // 지붕: 면마다 밝기가 다르고 기왓골이 처마로 흐른다
 al(i=>{const O=N(14,t=>F(i,1,t*2-1));ln(g,.06,'#6d3530',...O.map(q=>[q[0],q[1]-.015]));sh(g,lgr(g,0,3.6,0,2.2,...[['#2b3150','#3a4266'],['#3b4468','#525d82'],['#59658a','#8490ae']][i]),...N(8,t=>F(i,t,-1)),...O,...N(8,t=>F(i,1-t,1)));
  for(let r=.2;r<.98;r+=.09)ln(g,.008,'#10102c59',...N(8,t=>F(i,r,t*2-1)));
  for(let c=-.94;c<.93;c+=.0855){const v=N(7,t=>{const r=mix(abs(c)+.03,1,t);return F(i,r,c/r)}),e=v[7];ln(g,.044,['#465078','#6b769c','#a3adc6'][i],...v);ln(g,.014,['#5c6790','#97a2c2','#dfe4ee'][i],...v.map(q=>[q[0]+.013,q[1]]));ln(g,.012,'#0e0e2880',...v.map(q=>[q[0]-.028,q[1]]));el(g,['#6a7398','#aab3cc','#dde2ec'][i],...e,.032);el(g,'#4a5376',...e,.014)}});
 // 추녀마루와 절병통, 현판
 for(const [i,s] of [[0,-1],[2,1],[1,-1],[1,1]]){const v=N(9,t=>F(i,.03+t*.98,s)).map(q=>[q[0],q[1]+.03]),[a,b]=v[9];ln(g,.11,D,...v);ln(g,.045,s<0?'#6d789e':'#c3cadb',...v.map(q=>[q[0]+.014,q[1]+.022]));rb(g,D,a-.06,b-.05,.12,.13,.03);el(g,'#9aa5c4',a+.01,b+.02,.03)}
 for(const [z,a,b] of [[3.51,.22,.07],[3.6,.12,.06],[3.71,.15,.09],[3.83,.08,.06],[3.92,.045,.08]])el(g,lgr(g,-a,0,a,0,D,'#7e8ab0','#dfe4ee'),0,z,a,b);
 rc(g,'#8a4a34',-.42,1.86,.84,.3);rc(g,'#1c2430',-.375,1.9,.75,.22)});tx(g,'#fbeccb','단풍정',x,y-u*1.935,u*.2)};
// 멀리 보이는 나무 머리: 잎 덩이를 작게 줄여 소복하게 모은다. 침엽수는 뾰족하게 층층이
const crown=(c,k,v,s=.62)=>hk('K'+c+k+v+s,s,s*.96,(g,w,h)=>{const R=rnd(c*50+v*17+k*5),P=[];for(let i=0;i<20;i++){const a=i*2.4+v*2,q=sqrt((i+.5)/20)*(.86+.22*sin(a*3+v)),x=cos(a)*q,y=sin(a)*q;P.push([x,y,cl(round(.5+k*.8+x*.9-y*1.5+(R()-.5)*.8),0,3)])}P.sort((a,b)=>a[2]-b[2]);for(const [x,y,j] of P){const z=w*(.3+.08*R());g.drawImage(LB(c,j,floor(R()*3)),w*(.5+x*.34)-z/2,h*(.52+y*.34)-z*.36,z,z*.72)}});
const fir=(v,s=.34)=>hk('F'+v+s,s,s*2.1,(g,w,h)=>{const R=rnd(v*60+9);for(let i=0;i<120;i++){const t=i/120,s=i%2?1:-1,l=w*.46*t**.8*(.6+.5*R()),y=h*(.03+.9*t);ln(g,h*.014,PK[3][cl(round(1.2+s*.9+(R()-.5)*1.6),0,4)],[w/2,y],[w/2+s*l*.6,y+l*.1,w/2+s*l,y+l*(.35+.3*R())])}});
// 화강암 능선: 큰 통바위와 어깨, 병풍처럼 늘어선 바위벽, 계단진 세 봉우리가 한 산줄기로 이어진다. [자리(너비 몫), 옆으로 민 몫, 꼭대기, 왼쪽·오른쪽 품, 둥근 정도] 밖은 높이 몫
const ZP=[[.17,-.66,.52,.36,.3,2],[.17,.02,.1,.4,.62,2.4],[.17,.74,.42,.3,.7,1.8],[.5,-.86,.5,.6,.24,1.9],[.5,-.42,.2,.26,.5,3.4],[.5,.02,.25,.4,.22,3.6],[.5,.33,.37,.3,.34,2.9],[.5,.72,.46,.3,.7,2],[.83,-.66,.44,.6,.34,2],[.83,-.02,.14,.46,.34,2.9],[.83,.32,.3,.3,.3,2.6],[.83,.74,.52,.3,.6,1.8]];
const peaks=h=>hkc('mpP',max(1200,Math.ceil(A.W*1.5)),h*.65,(g,w)=>{const R=rnd(77),Z=ZP.map(z=>[z[0]*w+z[1]*h,...z.slice(2)]),V=[],S='rgba(96,92,154,',
 top=x=>{let v=h*.95;for(const [c,t,a,b,p] of Z){const d=x-c,q=h*(t+.55*(abs(d)/h/(d<0?a:b))**p),k=h*.03,m=max(0,1-abs(v-q)/k);v=min(v,q)-m*m*k*.25}const e=x/h*21+99,j=floor(e);return v+h*.024*(mix(hash(j),hash(j+1),e-j)-.5)},
 // 위에서 아래로 내려오는 꺾인 금(r 에서 dv 만큼 흘러감)과 능선을 따라가는 윗변
 LN=(r,dv,a=0,b=1,j=.03)=>{const y=top(r),o=[];for(let i=0;i<=8;i++){const t=mix(a,b,i/8);o.push([r+dv*t+(i?(R()-.5)*h*j:0),mix(y,h,t)])}return o},rg=(a,b,n=5)=>Array.from({length:n+1},(_,i)=>[mix(a,b,i/n),top(mix(a,b,i/n))-(n<9)*h*.04]);
 sh(g,lgr(g,0,h*.1,0,h*.9,'#fdf0e2','#e6d6d2','#d3b6ba'),[0,h],...rg(0,w,w/h*50|0),[w,h]);for(let i=0;i<=Z.length;i++){const a=i?Z[i-1][0]:0,b=i<Z.length?Z[i][0]:w;let m=a;for(let j=1;j<30;j++){const x=mix(a,b,j/30);if(top(x)>top(m))m=x}V.push(m)}
 atop(g,()=>Z.forEach(([c],i)=>{const a=V[i],b=V[i+1],r=c-(c-a)*.12,W=b-a,B=LN(r,W*(R()-.35)*.5,0,1,.05),P=x=>mix(r,b,x);
  sh(g,S+'.6)',...rg(a,r),...B,[a-W*.3,h]);sh(g,S+'.2)',...rg(a,mix(a,r,.55)),...LN(mix(a,r,.55),-W*.1),[a-W*.3,h]);sh(g,'#fffcf499',...rg(r+W*.02,P(.42)),...LN(P(.42),W*.12,0,.4+.2*R(),.04),...B.slice(1,5).reverse());
  for(let k=0;k<3;k++){const L=LN(P(.35+.2*k+.12*R()),W*.1*R(),.06+.3*R(),1,.035);sh(g,S+(.18+.14*R())+')',...L,[L[8][0]+W*(.08+.1*R()),h])}sh(g,S+'.4)',...LN(b,W*.05),[b-W*.2,h],[b-W*.05,mix(top(b),h,.4)]);
  for(let k=0;k<6;k++){const x=mix(a,b,.1+.8*R()),t=R()*.35;ln(g,h*(.003+.004*R()),x<r?'#e8e2f44c':'#544e825c',...LN(x,W*.2*(R()-.4),t,t+.15+.35*R(),.012))}}));
 // 흐린 뒷산, 골짜기를 타고 바위 밑까지 올라온 숲과 바위 어깨에 선 솔
 g.globalCompositeOperation='destination-over';const P=[[0,h]];for(let x=0;x<=w;x+=6){const t=x/w*2*PI;P.push([x,h*(.6+.06*sin(t*2+1)+.04*sin(t*3+2)+.02*sin(t*7+1)+.012*hash(x))])}sh(g,lgr(g,0,h*.5,0,h*.8,'#8da2d4','#b9a9c8'),...P,[w,h]);g.globalCompositeOperation='source-over';
 for(let i=0,n=w/h*44|0;i<n;i++){const s=i%8<1,x=s?V[(i>>3)%14]+(hash(i)-.5)*h*.24:(i+hash(i*3))/n*w,d=min(...V.map(v=>abs(x-v)))/h,f=!s&&i%4<1,y=s?top(x)+h*.012:max(top(x)+h*.07,h*(.64+.05*sin(x/h*7)-.18*Math.exp(-d*d*80)+.12*(i*.618%1))),z=h*(s?.05:.062+.03*hash(i*5));if(y<h*.68)for(const X of x<z?[x,x+w]:x>w-z?[x,x-w]:[x])g.drawImage(f?fir(i%3):crown(s?3:[3,1,3,0,2][i%5],1+(i%3>0),i%2),X-z/2,y-z*.6,z*(f?.6:1),z)}
 atop(g,()=>rc(g,lgr(g,0,0,0,h*.8,'#96aadc1a','#beb4d64c','#e8bebaa8'),0,0,w,h))});
// 단풍 든 산비탈: 겹친 등성이. 오른쪽으로 내려가는 면은 햇빛, 왼쪽 면은 그늘. 골에는 붉은 단풍, 등에는 솔과 전나무. id 0 먼 비탈(두 겹), 1 가까운 비탈(세 겹)
const hill=(id,h0,z)=>hkc('mpM'+id,max(720,Math.ceil(A.W*1.12)),id?h0+A.T*.8:h0*.6+A.T*.9,(g,w,h)=>{const u=A.T*z;for(let q=0;q<2+id;q++){const Y=(x,k=q)=>{const t=x/w*2*PI,s=k*2.1+id*1.7;return k>1+id?h:u*.8+h0*(.16+k*.22+.1*sin(t*(2+k)+s)+.05*sin(t*(5-k)+s*2.3)+.02*sin(t*11+s))},P=[[0,h]],L=[],n=round(w*h0/u/u*5.4*(1+q*.35));for(let x=0;x<=w;x+=8)P.push([x,Y(x)]);sh(g,'#8a4038',...P,[w,Y(w)],[w,h]);
  for(let i=0;i<n;i++){const p=(i*.618%1)**1.6,x=(i+hash(i*3+q))/n*w;L.push([x,mix(Y(x),Y(x,q+1)+u*.1,p),p,i])}L.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,p,i] of L){const t=x/w*2*PI,d=(Y(x+u*.3)-Y(x-u*.3))/u,m=.5+.3*sin(t*4+p*4+q)+.24*sin(t*9-p*6)+(hash(i*11)-.5)*.55,v=i%5%2,c=i%6<1?fir(i%3,z*[.38,.3,.44][i%3]):crown(m>.78?0:m>.42?1:m>.2?2:3,cl(round(1.2+d*3+(hash(i*13)-.5)*1.1),0,2),v,z*(.58+v*.16)),r=c._w;for(const X of x<r?[x,x+w]:x>w-r?[x,x-w]:[x])pin(g,c,X-r/2,y-c._h*.6)}
  tint(g,w,h,...(id?['#96546e1a','#6e325433','#461e428c']:['#c8bad64c','#e2b8b866','#f0c4aa80']))}});
// 억새: 깃털 같은 은빛 이삭이 한쪽으로 눕는다
const ear=k=>hk('E'+k,.5,.86,(g,w,h)=>{for(let i=0;i<170;i++){const t=hash(i*3+k)**.8,x=w*(.16+.5*t*t),y=h*(.96-.86*t),l=h*(.2-.12*t)*(.5+.6*hash(i*7)),d=(i%2?1:-1)*(.5+.5*hash(i*5))+.75;ln(g,h*.012,['#9670608c','#dec4aabf','#dec4aabf','#fff6e4d9','#fff6e4d9'][i%5],[x,y],[x+l*.25*d,y-l*.55,x+l*.62*d,y-l*(.42-.18*abs(d))])}});
const reed=(g,x,y,h,n,sd)=>{for(let i=0;i<n;i++){const X=x+(hash(sd+i*7)-.5)*h*.8,H=h*(.52+.3*hash(sd+i*3)),b=h*(.06+.16*hash(sd+i*5)),z=h*(.32+.08*hash(sd+i*9)),c=['#6a6a42','#8a7a46','#a58c52'][i%3];ln(g,h*.013,c,[X,y],[X+b*.1,y-H*.6,X+b,y-H]);if(i%2)ln(g,h*.013,c,[X,y],[X-b*.4,y-H*.5,X-b*1.6,y-H*.42]);g.save();g.translate(X+b,y-H);g.rotate(.1+b/h);g.drawImage(ear(i%3),-z*.09,-z*.95,z*.58,z);g.restore()}};
// 폭포의 세 물줄기 [위 x,y, 아래 x,y, 위·아래 너비]: 바위 턱에 부딪혀 두 갈래로 갈라진다. fp 는 물줄기 위의 한 점(o 옆으로 −.5~.5, t 위 0 → 아래 1)
const FL=[[3,2.3,3.05,1.42,.26,.5],[3.17,1.5,3.45,.4,.34,.66],[2.76,1.5,2.5,.4,.12,.3]],fp=([a,b,c,d,e,f],o,t)=>[mix(a,c,t)+o*mix(e,f,t*t)+.02*sin(t*8+o*5),mix(b,d,t*(.55+.45*t))-.3*o*o*(1-t)**4];
const fall=(g,f,n)=>{const R=rnd(n*7),e=o=>[0,.2,.4,.6,.8,1].map(t=>fp(f,o,t));sh(g,lgr(g,f[2]-f[5]/2,0,f[2]+f[5]/2,0,'#5f93b8','#b9d9e8','#eef8fb','#8fbcd6'),...e(-.5),...e(.5).reverse());for(let i=0;i<n;i++){const o=R()-.5,a=R()*.7,b=min(1,a+.2+.5*R());ln(g,.007+.013*R(),['#4276a480','#ffffffe6','#d6ecf6cc'][i%3],fp(f,o,a),fp(f,o,(a+b)/2),fp(f,o,b))}},
 foam=(g,x,y,w,n)=>{const R=rnd(n);g.drawImage(softS('rgba(255,255,255,.6)'),x-w,y-w*.4,w*2,w);for(let i=0;i<n;i++){const o=(R()-.5)*1.5,h=(1-o*o)*R()*R();el(g,`rgba(255,255,255,${.5+.45*R()})`,x+o*w,y+h*w*.7,.012+.03*R()*(1-h))}};
const NP=[
 [6.4,4.7,(g,w,h)=>{// 은행나무 쉼터: 긴 의자, 배낭, 보온병과 김밥
  const u=A.T,G=(a,b,...c)=>lgr(g,a,0,b,0,...c);tree(g,u*2.4,h,u*4.5,3,2,0,u*5.2);un(g,u*3.7,h-u*.1,u,()=>{for(const a of [.16,1.9])sh(g,G(a-.1,a+.1,'#4a2c2a','#9a6244'),[a-.1,0],[a-.07,.44],[a+.07,.44],[a+.1,0]);rc(g,G(0,2.1,'#5e3829','#a8724c'),-.08,.38,2.24,.16);rc(g,G(0,2.1,'#8a5638','#e0ac78'),-.08,.46,2.24,.08);
   g.translate(.2,.54);g.scale(.84,.84);for(const [c,...r] of [['#134048',-.03,.02,.16,.36,.06],['#2b8a8a',.63,.02,.16,.36,.06],[G(0,.74,'#17565f','#2f9490','#74d4bc'),.04,0,.68,.86,[.1,.1,.26,.26]],[G(0,.74,'#1b626a','#3aa69c','#8ae0c6'),.01,.5,.74,.4,[.12,.12,.26,.26]],['#1d6a70',.15,.06,.46,.3,.07],['#2a827f',.18,.08,.4,.24,.05],['#c98a4a',.2,.3,.06,.32,0],['#c98a4a',.5,.3,.06,.32,0],['#ffd98a',.18,.4,.1,.07,.015],['#ffd98a',.48,.4,.1,.07,.015],[lgr(g,0,.88,0,1.1,'#a3443a','#d9684a','#ffb27a'),-.05,.88,.86,.2,.1],[G(.96,1.16,'#a3342f','#d9553f','#ff9a78'),.96,0,.2,.44,.04],[G(.94,1.18,'#b9b2a8','#fffaf0'),.94,.42,.24,.13,.03],['#fff4e2',1.28,0,.68,.05,.02]])rb(g,c,...r);
   for(const r of [.065,.045,.025])el(g,r==.045?'#d9684a':'#8a3434',.71,.98,r);for(let i=0;i<4;i++)for(const [q,r,o,v] of [['#1d2a24',.085,0,0],['#fff8ea',.064,0,0],['#ffb03a',.022,-.025,.01],['#5aa04a',.022,.02,.02],['#e0563f',.02,0,-.025]])el(g,q,1.38+i*.15+o,.13+v,r)})}],
 [6.8,4.8,(g,w,h)=>{const u=A.T;tree(g,u*2.9,h,u*4.65,0,0,0,w);cairn(g,u*5.35,h-u*.06,u*1.45,u*1.6,7);[.42,.3,.34,.2,.12].forEach((a,i)=>stone(g,u*(6.35+.03*(i%2)),h-u*(.08+i*.1),u*a,u*.13,i*9+4))}],
 [7.2,4.6,(g,w,h)=>{const u=A.T;tree(g,u*5.7,h,u*4.4,1,1,u*3,w);hall(g,u*2.6,h-u*.12,u)}],
 [7.4,3.5,(g,w,h)=>{// 나무 계단과 전망대: 밧줄 난간, 망원경, 갈림길 이정표, 억새
  const u=A.T,pk=(a,b,c,d,w,e='#7a4a34',f='#d29a68')=>{ln(g,w,e,[a,b],[c,d]);ln(g,w*.3,f,[a+w*.2,b],[c+w*.2,d])};un(g,0,h,u,()=>{rc(g,'#22122899',3.75,0,2.85,1.68);for(let i=0;i<4;i++){const X=3.87+i*.87;if(i<3)for(const a of [.12,1.44])pk(X+.1,a,X+.77,1.56-a,.07,'#5a3430','#9a6244');pk(X,0,X,1.68,.14)}
   for(let i=6;i>=0;i--){const X=1.55+i*.33,Y=.24*(i+1);rc(g,lgr(g,0,Y,0,Y-.24,'#6e452f','#3f2832'),X,Y-.26,3.75-X,.2);rc(g,lgr(g,X,0,3.75,0,'#a9724a','#e2b07a'),X-.05,Y-.08,3.8-X,.08)}rc(g,'#5a3430',3.7,1.51,3,.1);rc(g,lgr(g,3.7,0,6.7,0,'#a9724a','#f0c08a'),3.7,1.58,3,.1);
   const P=[0,1.75,3.5,5.25].map(i=>[1.69+i*.33,.24*(i+1)]);for(let i=0;i<5;i++)P.push([3.85+i*.66,1.68]);P.forEach(([a,b],i)=>{pk(a,b,a,b+.84,.1);if(i)for(const o of [.76,.4]){const [c,d]=P[i-1];ln(g,.045,'#e7d3a8',[c,d+o],[(a+c)/2,(b+d)/2+o-.12,a,b+o])}});
   el(g,'#2a3450',5.45,1.7,.2,.05);pk(5.45,1.68,5.45,2.5,.12,'#3a4460','#8fa0c0');rb(g,lgr(g,5.3,0,5.6,0,'#4a5878','#9fb0cc'),5.32,2.2,.26,.26,.04);rc(g,'#1c2438',5.4,2.38,.1,.025);rc(g,'#e8c860',5.38,2.25,.14,.07);ln(g,.05,'#3a4460',[5.36,2.46],[5.3,2.56,5.33,2.72]);ln(g,.05,'#6a7a9c',[5.54,2.46],[5.6,2.56,5.57,2.72]);
   g.save();g.translate(5.45,2.76);g.rotate(.12);const m=(a,b)=>lgr(g,0,b,0,a,'#dfe8f4','#8497ba','#3c4966');for(const [a,b] of [[.05,.1],[0,-.04]]){rb(g,'#1c2438',a-.46,b-.05,.14,.1,.03);rb(g,m(b-.1,b+.1),a-.36,b-.09,.5,.19,.07);rb(g,m(b-.13,b+.13),a+.1,b-.12,.24,.24,.05);el(g,'#1c2438',a+.34,b,.045,.115);el(g,'#8fd0e4',a+.35,b,.03,.085);el(g,'#f4fcff',a+.355,b+.035,.012,.025)}rc(g,'#c8553c',-.2,-.07,.2,.05);g.restore();
   pk(.95,0,.95,2.3,.15);for(const [y,f,c,e] of [[2.04,1,'#8a5638','#e2b07a'],[1.62,-1,'#6e452f','#c98f5e']]){const a=.95-f*.24,b=.95+f*.58;sh(g,lgr(g,0,0,2,0,c,e),[a,y+.17],[b,y+.17],[b+f*.22,y],[b,y-.17],[a,y-.17]);for(const o of [-.1,.11])ln(g,.014,'#46241859',[a+f*.06,y+o],[b,y+o+.01])}});tx(g,'#fff4dc','정상',u*1.14,h-u*1.965,u*.2);tx(g,'#fff4dc','계곡',u*.76,h-u*1.545,u*.2);reed(g,u*5.1,h,u*1.75,24,7)}],
 [6.6,4.5,(g,w,h)=>{// 계곡: 바위 틈 폭포, 바위 위에 굽은 소나무와 단풍나무
  const u=A.T,r=(...L)=>L.forEach(([x,y,a,b,s])=>rock(g,u*x,h-u*y,u*a,u*b,s)),F=f=>un(g,0,h,u,f);tree(g,u*1.3,h-u*1.75,u*2.4,2,0,0,u*3.2,.78);tree(g,u*4.9,h-u*2.1,u*2.4,4,3,u*2.9,w,.7);sh(g,'#262040',[u*.9,h],[u*1.4,h-u*1.4],[u*2.7,h-u*2.12],[u*3.4,h-u*2.12],[u*4.6,h-u*1.7],[u*5.6,h]);
  r([1.75,.5,1.5,1.6,3],[4.5,.6,1.7,1.95,6],[5.55,.1,1.5,1.95,12],[.95,0,1.5,1.8,15],[3.05,.3,1.1,1.15,8],[2.3,.1,.8,1.2,39],[3.02,1.2,1.05,1.16,14]);F(()=>{fall(g,FL[0],66);fall(g,FL[1],90);fall(g,FL[2],34);foam(g,3.05,1.42,.42,26)});
  r([2.38,1.2,.86,1.25,20],[3.66,1.2,.8,1.35,24],[1.7,-.25,1.7,1.25,9],[4.55,-.25,1.7,1.35,27],[5.75,-.3,1.35,1.1,30],[.75,-.3,1.25,.95,33],[6.3,-.1,.42,.36,41]);
  F(()=>{sh(g,lgr(g,0,.46,0,0,'#a9d2e2','#5a8fb0','#33547c'),[1.9,.3],[2.1,.46,3.1,.45],[4.1,.46,4.3,.28],[4.2,0],[2,0]);foam(g,3.45,.4,.6,46);foam(g,2.5,.4,.34,24);for(let i=0;i<9;i++){const a=2.2+1.5*hash(i*3),b=.12+.026*i;ln(g,.014,'#f0faff8c',[a,b],[a+.2,b-.02,a+.4,b])}});r([2.35,-.1,.62,.42,31],[3.95,-.1,.7,.48,35]);
  for(let i=0;i<16;i++){const X=u*(.5+5.4*hash(i*7)),z=u*.24;if(X<u*2.2||X>u*4)g.drawImage(LF(i%2,2+i%3,i%3),X,h-u*(.2+1.2*hash(i*5)),z,z)}reed(g,u*5.2,h,u*1.3,8,60)}]];
// 가운데 줄: 등성이에 선 나무(단풍, 은행, 굽은 소나무, 주황 단풍, 곧은 금강송 둘, 작은 단풍 둘). 멀어서 바랜다
const MD=k=>hk('T'+k,[4.2,3.4,3.6,3.6,3.4,4.4][k],[3,3.2,3,2.6,3.3,2.3][k],(g,w,h)=>{for(const [x,z,i,c,a,e] of [[[.42,.97,0,0,0,1]],[[.5,.97,3,2,0,1]],[[.42,.97,4,3,0,1]],[[.55,.97,1,1,0,1]],[[.66,.8,5,3,.34,1],[.36,.97,5,3,0,.74]],[[.3,.95,2,1,0,.62],[.72,.72,1,0,.46,1]]][k])tree(g,w*x,h,h*z,i,c,w*a,w*e,.6);tint(g,w,h,'#d8a49e42','#a464705c','#602e4c99')});
// 마른 풀 한 포기와 바닥에 누운 잎
const blade=(g,X,b,l,e,w,c)=>ln(g,w,c,[X,b],[X+e*.2,b-l*.6,X+e,b-l]);
// 바닥: 누런 풀과 켜켜이 쌓인 낙엽. k 0 가운데 등성이, 1 길가
const turf=k=>hkc('mpV'+k,wideW(),A.T*.62,(g,w,h)=>{const u=A.T,Y=x=>h*(.5+.1*sin(x/w*2*PI*4+1+k)+.07*sin(x/w*2*PI*9+k)),N=round(w/u),P=[[0,h]];for(let x=0;x<=w;x+=4)P.push([x,Y(x)]);sh(g,lgr(g,0,h*.3,0,h,...(k?['#6a4a3a','#3a2636','#1c1636']:['#8c5a44','#704640','#603a3e'])),...P,[w,Y(w)],[w,h]);
 for(let i=0;i<N*13;i++){const X=hash(i*3+k)*w,m=hash(floor(X/u*2.1)*7+k);blade(g,X,Y(X)+u*.05,u*(.05+.17*m*hash(i*7+k)),(hash(i*5+k)-.45)*u*.17,u*.018,i%4?'#a88a55':'#7d6a44')}
 for(let i=0;i<N*18;i++){const z=u*(.13+.07*hash(i*5)),X=z+hash(i*11+k)*(w-z*2),q=hash(i*17);if(hash(i*23+k)<(.5+.5*sin(X/w*44+2)*sin(X/w*6*PI))*1.2)g.drawImage(LF(i%5?i%2:2,1+floor(q*3),i%3),X-z/2,Y(X)+u*(q*.17-.02)-z*.28,z,z*.55)}});
// 화면이 위로 따라갈 때 드러나는 비탈: 낙엽 덮인 흙, 마른 풀, 드문드문 돌
const slope=()=>hkc('mpD',wideW(),A.T*3,(g,w,h)=>{const u=A.T,F=(p,X,Y,z,i)=>g.drawImage(LF(i%5?i%2:2,1+floor(hash(i*17)*2.5),i%3),X,Y,z,z*.6);rc(g,lgr(g,0,0,0,h,'#603a3e','#5a343c','#4a2a3a','#34203a'),0,0,w,h);for(let i=0;i<w/u*210;i++){const p=(i*.618)%1,Y=p*h,z=u*(.12+.15*p),X=hash(i*11)*(w-z),d=.5+.5*sin(X/w*44+Y/u*3)*sin(X/w*19-Y/u*2);if(i%170<1)stone(g,u*.4+X*.92,u*.3+p*(h-u*.4),z*2.6,z*1.7,i);else if(i%15<1)for(const f of [-.9,-.3,.2,.8])blade(g,X+f*z*.2,Y,z*(.8+.8*hash(i*7+f)),z*(hash(i*5)-.4+f),u*(.01+.012*p),i%2?'#a88458':'#86704e');else if(hash(i*23)<.4+d)F(p,X,Y,z,i)}tint(g,w,h,'#603a3e8c','#5a343c40','#4a2a3a33','#34203a80')});
const cloud=k=>hk('C'+k,[6.8,5.2][k],[1.35,.95][k],(g,w,h)=>{for(let i=0;i<90;i++){const p=hash(i*7+k*50),X=w*(.08+.6*p),l=w*(.12+.2*hash(i*5+k)),Y=h*(.84-.34*p+.26*(hash(i*3+k)-.5)),c='rgba(255,250,240,';ln(g,h*(i%5?.05+.12*hash(i*11):.02),lgr(g,X,0,X+l,0,c+'0)',c+'.1)',c+'.16)',c+'0)'),[X,Y],[X+l*.5,Y-h*.02,X+l,Y-h*(.08+.12*hash(i*13))])}tint(g,w,h,'#fffdf4','#fdeee0','#dcb9b4','#b99cb4')});
const sun=r=>hkc('mpS'+r,r*2+2,r*2+2,(g,w)=>{const c=w/2;el(g,rgr(g,c,c,r*.2,c,c,r,'#fffef4','#fff6d2','#ffe6a4'),c,c,r)});
return {
 scn:{r:.095,y:gy=>gy*.3,halo:['rgba(255,232,178,.6)',4.6,.9],gl:'255,214,150',rf:'255,224,170',st:.1,stars:[24,.2,6,.14]},
 air:{206:{sky:['#143c88','#3a82cc','#a4d2ea','#ffe9c2'],fog:'250,222,186'},222:{sky:['#1b3580','#5f86c8','#eccbb0','#ffdc98'],fog:'250,198,150'},238:{sky:['#1a1f58','#524a94','#cf868e','#ffc48a'],fog:'232,160,140'}},
 near:'30,16,44',hues:[[206,46],[222,190],[238,38]],
 bg(x,gy,bq,pulse,now,sunX,sunY,sunR,tm){const {cx,T,W,H}=A;for(let c=0;c<4;c++)hk('Z'+c,.01,.01,()=>{for(let i=0;i<12;i++)LB(c,i%4,i%3)});const cy=A.camY*T,g0=gy+cy,my=gy-T*.34+cy*.3,md=(v,L)=>(v%L+L)%L;
  const R0=round(min(W,H)*.095);beat(R0*2.2,sunX,sunY,.12*bq+.1*pulse);{const m=sun(round(sunR*A.DPR)/A.DPR);putS(m,sunX-m._w/2,sunY-m._w/2)}
  for(let k=0;k<4;k++){const c=cloud(k%2),s=[1.1,1,.75,.75][k],L=W+c._w*2;putS(fit('mpc'+k,c,c._w*s,c._h*s,[1,.9,.8,.75][k]),md((k*.37+.1)*L+now*(3+k)-x*T*(.02+k*.006),L)-c._w,gy*[.1,.25,.04,.4][k]+cy*.05)}
  const hh=gy*(A.PORT?.46:.62);tileS(peaks(hh),x*T*.02,gy-hh*1.08+cy*.03);tileS(hill(0,hh*.62,.66),x*T*.04,gy-hh*.7-T*.53+cy*.04);
  airPass(tm,gy-hh*.335+T*.2,cy*.12,.6,.22,.32);{const c=hill(1,hh*.5+T*.6,1);tileS(c,x*T*.09,gy-c._h+T*.6+cy*.1)}
  // 기러기 한 줄이 높이 지나간다
  {const bx=W+T*5-md(now*T*.5+x*T*.03,W+T*9),c='#2c2850d9',z=T*.21;for(let i=0;i<7;i++){const s=i-3,X=bx+abs(s)*T*.46,Y=gy*(A.PORT?.3:.2)+s*T*.18,f=sin(now*5+i*.7);el(cx,c,X,Y,z*.44,z*.11,-.05);ln(cx,max(1,z*.075),c,[X-z*.3,Y],[X-z*.6,Y+z*.02,X-z*.88,Y-z*.09]);
   for(const q of [.1,-.06])sh(cx,c,[X-z*(.22-q),Y],[X+z*(q-.05),Y-z*(.1+.42*f),X+z*(.42+q*2),Y-z*(.1+.8*f)],[X+z*(.24+q),Y-z*(.06+.3*f),X+z*(.16+q),Y+z*.05])}}
  rowS(x,.3,4.6,407,.2,6,MD,c=>my-c._h+T*.08);tileS(turf(0),x*T*.3+T,my-T*.3);if(x>8||cy>1){const c=slope();if(cy>1)tileS(c,x*T*.44,my+T*.31)}
  bandS(band('mpf',T,(g,q)=>lgr(g,0,0,0,q,'#3c1a3600','#3c1a368c')),g0-T);
  rowS(x,.58,7.9,91,.08,5,k=>near('mp'+k,NP[k]),c=>g0-c._h+T*.04,(c,X,k)=>{if(k<4)return;cx.lineCap='round';// 흘러내리는 물과 튀는 물방울
   for(let i=0;i<13;i++){const f=FL[i%3],q=(now*(i%3?1.1:1.5)+hash(i*3))%1,o=hash(i*7)-.5,p=t=>{const [a,b]=fp(f,o,min(1,t));return [X+a*T,g0-b*T+T*.04]};ln(cx,T*.022,'#ffffffbf',p(q),p(q+.09),p(q+.18));const [a,b]=p(1);el(cx,'#ffffffb2',a+(hash(i*5)-.5)*T*.5*q,b-T*.5*q*(1-q),T*.022*(1-q))}cx.lineCap='butt'});
  tileS(turf(1),x*T*.58,g0-T*.56);
  for(let i=0;i<34;i++){const q=hash(i*3),n=i<24,z=T*(n?.13+q*.1:.24+q*.12),sw=sin(now*(1.1+q)+i*2);cx.save();cx.translate(md(i*173.9-now*(6+q*8)-x*T*(n?.08+q*.14:.42)+sw*T*.32,W+80)-40,(i*61.7+now*(n?12+q*16:30+q*18))%(g0+40)-20-abs(sw)*T*.08);cx.rotate(sw*.9+i);cx.scale(1,.45+.55*abs(cos(now*(.9+q)+i)));cx.globalAlpha=n?.75:.95;cx.drawImage(LF(i%3,2+i%2,0),-z/2,-z/2,z,z);cx.restore()}cx.globalAlpha=1}
}};
