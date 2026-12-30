/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 '보름달 억새 병'(2027-09-20): 한가위 밤, 능선에 걸린 보름달과 바람에 눕는 은빛 억새밭. 솟대, 기러기 떼, 잎에 앉은 귀뚜라미
// 움직이는 것(live): 바람이 훑고 지나가며 들판이 차례로 빛나고, 앞 억새 다섯 포기가 저마다 휘고, 기러기 떼와 억새 씨가 달 앞을 지난다
(window.NRS=window.NRS||{})['starcandy-h-moon']=A=>{
const {seeded,fbm,ss}=A,{PI,sin,cos,abs,min,max,sqrt,hypot,round,exp}=Math;
let c,q,Z=8;// 그림판, 난수, 한 칸의 픽셀
const cv=(w,h,f)=>{const o=document.createElement('canvas');o.width=max(1,round(w));o.height=max(1,round(h));const k=c;c=o.getContext('2d');f(o);c=k;return o},
st=(g,k)=>(k.forEach((v,i)=>v.map?g.addColorStop(...v):g.addColorStop(i/(k.length-1),v)),g),
lg=(a,b,d,e,...k)=>st(c.createLinearGradient(a,b,d,e),k),rg=(x,y,r,...k)=>st(c.createRadialGradient(x,y,0,x,y,r),k),
dot=(...v)=>A.dot(c,...v),at=(x,y,s,a,f)=>A.at(c,x,y,s,a,f),
nu=s=>s.map?s:s.match(/-?\d*\.?\d+/g).map(Number),
// 휜 줄(이차 곡선 넷씩), 점을 부드럽게 잇는 닫힌 꼴(같은 점을 두 번 적으면 뾰족하다)
pa=s=>{const a=nu(s),p=new Path2D();p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=4)p.quadraticCurveTo(...a.slice(i,i+4));return p},
cr=s=>{const a=nu(s),n=a.length/2,p=new Path2D();p.moveTo(a[0],a[1]);for(let i=0;i<n;i++){const [o,b,d,e]=[-1,0,1,2].map(j=>{j=(i+j+n)%n*2;return [a[j],a[j+1]]});p.bezierCurveTo(b[0]+(d[0]-o[0])/6,b[1]+(d[1]-o[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}return p},
F=(p,k)=>{c.fillStyle=k;c.fill(p)},L=(p,w,k)=>{c.lineWidth=w;c.strokeStyle=k;c.stroke(p)},
mix=(a,b,t,al=1)=>{const m=A.mx3(a,b,max(0,min(1,t))).map(round);return `rgba(${m},${al})`},
// 들판의 빛깔 사다리: 짙은 쪽빛 그늘 → 잿빛 → 은색 → 은금빛
LAD=[[20,26,50],[56,64,88],[112,114,120],[186,176,150],[246,220,160],[255,242,204]],
tone=(l,al)=>{l=max(0,min(.999,l))*(LAD.length-1);const i=l|0;return mix(LAD[i],LAD[i+1],l-i,al)},
MX=63,MY=47,MR=21,// 달
crest=x=>61+2.4*sin(x*.055+.6)+.9*sin(x*.14+2)-x*.02+9*ss(46,0,x),// 뒤 언덕 마루
brow=x=>97-5*exp(-(((x-30)/26)**2))-9*exp(-(((x-104)/20)**2))+1.2*sin(x*.11+1),// 앞 언덕 마루
hill=(f,k)=>{const p=new Path2D();p.moveTo(-2,141);for(let x=-2;x<=103;x++)p.lineTo(x,f(x));p.lineTo(103,141);F(p,k)},
// 안개·구름: 작은 그림판에 화소로 칠해 늘려 찍는다
haze=(x0,y0,w,h,z,f)=>{const W=w*z|0,H=h*z|0;c.drawImage(cv(W,H,()=>{const I=c.createImageData(W,H),D=I.data;for(let j=0,m=0;j<H;j++)for(let i=0;i<W;i++,m+=4){const v=f(x0+(i+.5)/z,y0+(j+.5)/z);for(let k=0;k<4;k++)D[m+k]=k<3?v[k]:255*max(0,min(1,v[3]))}c.putImageData(I,0,0)}),x0,y0,w,h)},
sky=()=>{c.fillStyle=lg(0,-5,0,66,'#050a22',[.28,'#0a1a44'],[.6,'#143768'],[.84,'#2f5f8a'],'#7fa0b0');c.fillRect(-2,-5,104,145);
 for(let i=0;i<70;i++){const x=q()*104-2,y=q()*q()*52-4;if(hypot(x-MX,y-MY)>31)dot(x,y,.07+q()*q()*.2,`rgba(224,236,255,${.25+q()*.6})`)}
 // 달무리: 달 가까이는 따뜻하고 바깥 고리는 서늘하다
 const R=MR*2.9;c.fillStyle=rg(MX,MY,R,[0,'rgba(255,226,180,.8)'],[.34,'rgba(255,214,166,.62)'],[.42,'rgba(255,206,160,.36)'],[.54,'rgba(246,204,172,.18)'],[.63,'rgba(214,214,226,.1)'],[.69,'rgba(222,228,238,.12)'],[.77,'rgba(206,222,240,.05)'],[1,'rgba(180,206,236,0)']);c.fillRect(MX-R,MY-R,R*2,R*2);
 haze(-2,4,104,58,1.3,(x,y)=>{const d=hypot(x-MX,(y-MY)*1.2),l=exp(-d*d/1500);return [...A.mx3([112,146,190],[255,234,190],l),ss(.5,.74,fbm(x*.034+y*.03,y*.23+x*.012,5,3))*(.3+.3*l)*ss(4,24,y)]})},
// 보름달: 바다 무늬는 진짜 달 자리대로
moon=()=>{const n=round(MR*2*Z*.54),S=[[-.3,-.46,.36,.3],[.2,-.4,.24,.2],[.4,-.12,.3,.22],[.74,-.26,.12,.14],[.62,.14,.16,.24],[.44,.26,.13,.12],[-.66,-.08,.28,.5],[-.54,.4,.16,.15],[-.2,.34,.3,.19],[.04,-.16,.16,.12],[-.36,.06,.26,.24]],R=[[-.1,.68,.5],[-.32,-.12,.2],[-.6,-.1,.12],[.62,-.06,.1],[.3,.6,.12]],o=cv(n,n,()=>{const I=c.createImageData(n,n),D=I.data;
  for(let j=0,m=0;j<n;j++)for(let i=0;i<n;i++,m+=4){const x=(i+.5)/n*2-1,y=(j+.5)/n*2-1,d=hypot(x,y);if(d>1.02)continue;const f=fbm(x*3.2+9,y*3.2,2,3)-.5,g=fbm(x*12,y*12,7,2)-.5,X=x+f*.34,Y=y+g*.1-f*.2;let s=0;for(const [a,b,w,h] of S){const u=(X-a)/w,v=(Y-b)/h,e=u*u+v*v;if(e<1.6)s+=(1-s)*ss(1.6,.2,e)*.85}
   let r=0;for(const [a,b,w] of R){const e=(x-a)**2+(y-b)**2;if(e<w*w)r=max(r,exp(-e/w/w*26)+(1-sqrt(e)/w)*.55*fbm(Math.atan2(y-b,x-a)*5+a*9,1,3,2))}
   const v=(1.1-.27*s+.14*r+g*.14)*(1-.15*d**6);D[m]=255*v;D[m+1]=238*v-s*5;D[m+2]=196*v+8;D[m+3]=255*ss(1.01,.98,d)}
  c.putImageData(I,0,0)});c.save();c.shadowColor='#ffe0a8';c.shadowBlur=6*Z;c.drawImage(o,MX-MR,MY-MR,MR*2,MR*2);c.restore();
 haze(40,53,50,14,1.4,(x,y)=>[120,138,166,ss(.48,.76,fbm(x*.05,y*.34+x*.01,9,3))*.6*ss(40,50,x)*ss(90,80,x)*ss(53,58,y)])},
// 겹겹이 먼 산과 골짜기 안개
hills=()=>{for(let i=0;i<4;i++){const t=i/3,y=56+i*4;hill(x=>y+(3.8-i*.5)*sin(x*(.066+i*.012)+i*2.2+(i?.4:3.3))+1.4*sin(x*.2+i*4)+fbm(x*.35,y,1,2)*1.4,lg(0,y-4,0,y+9,mix([84,120,150],[22,42,80],t),mix([150,180,196],[70,100,132],t)));
  haze(-2,y+1,104,11,1.4,(x,Y)=>[206,222,226,ss(.36,.7,fbm(x*.05+i*3,Y*.2,7+i,2))*.5*sin(PI*min(1,(Y-y-1)/11))])}},
// 들판 이삭: 목 (x,y) 에서 바람에 눕는 가는 술 n 가닥
head=(x,y,s,l,n,b0)=>{const G=[0,1,2,3].map(()=>new Path2D());for(let i=0;i<n;i++){const u=(i+q()*.6)/n,x0=x+(1.4*u+.6*u*u)*s,y0=y+(-1.6*u+.4*u*u)*s,a=-1.36+u*.55+(q()-.5)*.5,b=b0+(q()-.5)*.62+(1-u)*.2,e=(3.5+q()*1.9)*(1-.28*u)*s,X=x0+cos(a)*e*.42,Y=y0+sin(a)*e*.42,X2=X+cos(b)*e*.68,Y2=Y+sin(b)*e*.68,f=q()<.42?0:1;
  // 가닥 하나 = 굵은 속(끝까지 안 감) + 가는 끝
  for(const [o,m] of [[G[2],.8],[G[f],1],...(f?[[G[3],.66]]:[])]){o.moveTo(x0,y0);for(let j=1;j<=6;j++){const t=j/6*m,v=1-t;o.lineTo(v*v*x0+2*v*t*X+t*t*X2,v*v*y0+2*v*t*Y+t*t*Y2)}}}
 const k=(z,al)=>lg(x,y,x+4.8*s,y-2.6*s,tone(l*.42*z,al),[.36,tone(l*.86*z,al)],tone(l*1.14*z,al));L(G[2],1.1*s,'rgba(14,18,44,.14)');L(G[2],.8*s,k(.7,.3));L(G[2],.46*s,k(.82,.42));L(G[0],.17*s,k(.74,.7));L(G[3],.28*s,k(.94,.6));L(G[1],.11*s,k(1.12,.95))},
// 구워 둔 이삭 열둘(앞 여덟은 하나씩, 뒤 넷은 멀리서 뭉쳐 보이는 무더기) × 빛 여섯. [그림, 반쪽 그림, 왼쪽, 위, 너비, 높이]
NS=12,NL=6;let SP;
const bk=(x,y,W,H,z,f)=>{const a=cv(W*z,H*z,()=>{c.lineCap='round';c.scale(z,z);c.translate(-x,-y);f()});return [a,cv(a.width/2,a.height/2,o=>{c.imageSmoothingQuality='medium';c.drawImage(a,0,0,o.width,o.height)}),x,y,W,H]},
bake=()=>{SP=[];for(let i=0;i<NS;i++)for(let j=0;j<NL;j++)SP[j*NS+i]=i<8?bk(-.8,-4.1,6.5,4.6,Z*1.1,()=>{q=seeded('tas'+i);head(0,0,1,.08+j/(NL-1)*.92,8+i%4*2,-.42+i%3*.16)}):bk(-1.1,-4.1,12.8,4.7,Z*.62,()=>{q=seeded('tas'+i);for(let m=0;m<11;m++)stamp(q()*8|0,(j+.1+q()*.8-.3*(q()>.7))/NL,m*.86+q()*.4-.6,-q()*1.7+.5,.6+q()*.25,.06)})},
stamp=(i,l,x,y,s,a)=>{const v=SP[(max(0,min(.999,l))*NL|0)*NS+i],C=cos(a)*s,S=sin(a)*s;c.save();c.transform(C,S,-S,C,x,y);c.drawImage(v[s<.55?1:0],v[2],v[3],v[4],v[5]);c.restore()},
// 먼 줄부터 앞줄까지 겹쳐 심는다. 줄마다 앞줄이 뒷줄 밑동에 그늘을 드리운다. lit = 바람이 지나가는 순간(더 눕고 더 빛난다)
rows=(r,N,Tm,Y0,sf,lf,al,lit,Tf=9)=>{for(let i=0;i<N;i++){const T=(i/(N-1))**1.5,s=sf(T),far=s<.46||T>Tf,Y=x=>Y0(x,T);if(T>Tm)return;
  if(i&&!lit){const p=new Path2D();for(let x=-2;x<=104;x+=2)p.lineTo(x,Y(x)-s*2.4);for(let x=104;x>=-2;x-=2)p.lineTo(x,Y(x)+s*2);F(p,`rgba(12,16,40,${al})`)}
  for(let x=-4-r()*s;x<105;x+=s*(far?4.2+r()*2:1+r())*(lit?2.9:1)){const w=.5+.5*sin(6.283*(T**.62*4.2+x*.014+fbm(x*.026,T*2.4,4,2)*1.9)),l=lf(x,T,w,fbm(x*.09,T*9,8,2)-.5)+(lit?.1+.24*w:0),y=Y(x)+(r()-.5)*s*(far?1:1.2);
   if(far)stamp(8+(r()*4|0),l,x,y,s*(1.1+r()*.5),(r()-.5)*.2-.09+w*.16+(lit?.1:0));else stamp(r()*8|0,l,x,y,s*(.5+r()*.95),(r()-.5)*.44-.16+w*.4+(lit?.16:0))}}},
field=lit=>{const r=seeded('field'+lit),sm=v=>c.imageSmoothingQuality=v;sm('low');
 if(!lit)hill(x=>crest(x)-.4,lg(0,60,0,104,'#4a5266',[.3,'#2c3450'],'#171d38'));
 // 뒤 언덕: 달이 뒤에 있어 마루가 가장 밝고, 빛은 앞면으로 넘어오며 스러진다
 rows(r,26,1,(x,T)=>crest(x)*(1-T)+108*T+(sin(x*.07+T*5)*2.4+sin(x*.031-T*3)*3)*min(1,T*3)*(1-T*.4),T=>.38+1*T**.8,(x,T,w,n)=>{const m=exp(-(((x-MX+7*T-5*sin(T*4.5))/(15+9*T))**2)),r=exp(-(((x-MX)/40)**2));return .24+.06*(1-T)+exp(-T*T*18)*(.24+.56*r)*(.35+.75*w)+.2*r*exp(-T*T*200)+m*(1-ss(.1,.7,T))*(.12+.3*w)+(w-.5)*.32+n*.3},.2,lit);
 if(!lit){sm('medium');haze(-2,82,104,22,1.4,(x,Y)=>[150,180,206,ss(.3,.75,fbm(x*.04,Y*.12,17,2))*.26*sin(PI*(Y-82)/22)])}
 // 앞 언덕: 마루만 달빛을 받고 아래는 고요하다(사탕이 놓이는 자리)
 if(!lit)hill(brow,lg(0,88,0,140,'#222a48',[.3,'#141b38'],'#0b1028'));sm('low');
 rows(r,12,lit?.2:1,(x,T)=>brow(x)*(1-T)+140*T+sin(x*.05+T*7)*2*min(1,T*4),T=>.95+.6*T,(x,T,w,n)=>.1+.46*(1-ss(0,.45,T)**.6)*(.5+.5*exp(-(((x-MX)/34)**2)))+(w-.5)*.14*(1-T*.7)+n*.24*(1-ss(0,.3,T)),.4,lit,.16);sm('high')},
// 능선에 선 억새: 달 앞에서는 그늘지고 밤하늘 앞에서는 은빛이다
ridge=x0=>{q=seeded('ridge'+x0);c.imageSmoothingQuality='high';for(let i=0;i<13;i++){const x=x0+(i+q()*1.6)*1.3,n=fbm(x*.16,3,3,2),h=.9+q()**1.6*3.4+2*max(0,n-.42),s=.32+q()*.36+.2*max(0,n-.45),y=crest(x)+.8,d=ss(MR+1,MR-3,hypot(x+2-MX,y-h-MY)),X=x+h*(.2+q()*.3),Y=y-h;L(pa([x,y,x+h*.06,y-h*.6,X,Y]),.17,d>.5?'#4a382c':'#8d8674');stamp(q()*8|0,d>.5?.3+q()*.2:.46+q()*.2,X,Y,s,-.5+q()*.42)}},
// 큰 이삭: 밑동 (0,0) 에서 위로 열 칸 남짓. 갈래마다 솜털. 바람은 오른쪽으로 분다. K0 뿌리 빛, K1 끝 빛
plume=(K0,K1,n=17,w=1,hair=26)=>{c.lineCap='round';const k=(z,a)=>rg(0,0,9.5,mix(K0,K1,.12*z,a),[.42,mix(K0,K1,.62*z,a)],mix(K0,K1,z,a));for(let i=0;i<n;i++){const u=i/(n-1),x0=.9*u*u*w,y0=-u*4.2,s=i%2?1:-1,a=-PI/2+s*(.62-.4*u)*(.5+q()*.7)+.12,l=(6.6-1.9*u)*(.72+q()*.4),P=t=>[x0+cos(a)*l*t+l*w*.46*t*t,y0+sin(a)*l*t*(1-.18*t)+l*.2*w*t*t*t],line=t=>{const p=new Path2D();for(let j=0;j<=8;j++)p.lineTo(...P(t+(1-t)*j/8));return p},h=[new Path2D(),new Path2D()];
  L(line(.2),.72,k(.7,.2));L(line(.2),.36,k(.85,.24));for(let j=1;j<hair;j++){const t=j/hair,[x,y]=P(t),[X,Y]=P(t+.03),b=Math.atan2(Y-y,X-x),e=(.35+1.05*sin(PI*min(1,t*.86+.12)))*(.6+q()*.7);for(const g of [-1,1]){const d=b+g*(.22+q()*.38),o=h[q()*2|0];o.moveTo(x,y);o.quadraticCurveTo(x+cos(b)*e*.5,y+sin(b)*e*.5,x+cos(d)*e,y+sin(d)*e)}}
  L(h[0],.07,k(.8,.55));L(h[1],.07,k(1.05,.8));L(line(0),.11,k(.6,.8))}},
// 휜 잎
blade=(x,y,X,Y,b,w,k)=>{const mx=(x+X)/2+b,my=min(y,Y)-abs(b)*.5-hypot(X-x,Y-y)*.12;F(pa([x-w*.5,y,mx-w*.4,my,X,Y,mx+w*.5,my+w*.7,x+w*.5,y]),k);L(pa([x,y,mx,my+w*.1,X,Y]),.1,'#ffeec055')},
// 솟대: 마루에 선 장대 끝의 나무 오리
sotdae=()=>{for(const [x,h,s,d] of [[88.5,19.5,1,1],[94.4,15,.84,1],[80.2,14,.74,1]]){const y=crest(x)+2,t=y-h;L(pa([x,y,x+.5,y-h*.5,x-.2,t]),.75*s,'#22233a');L(pa([x-.18,y,x+.3,y-h*.5,x-.38,t]),.2*s,'#e0c290');at(x-.2,t,s*2.5,0,()=>{const p=cr('-1.6 -.86 -1.6 -.86 -1.25 -1 -1.02 -1.17 -.78 -1.02 -.72 -.7 -.5 -.5 .1 -.5 .7 -.6 1.3 -.78 1.3 -.78 1 -.3 .5 -.04 -.2 .03 -.8 -.02 -1.05 -.35 -1 -.66 -1.15 -.78');F(p,'#2b2a42');c.save();c.clip(p);F(cr('-1.7 -.95 -1.2 -1.3 -.6 -1.3 -.95 -.95 -.82 -.6 -.5 -.36 .2 -.36 .8 -.48 1.3 -.7 .7 -1 0 -.9'),'#ecc88e');c.restore()})}},
// 억새 한 포기: [밑동 x, 목 x, 목 y, 크기]. 줄기는 이차 곡선(밑동, 휨 점, 목), P(u) = 줄기 위의 자리. 잎은 [자리 u, 휜 잎의 값…]
curve=([x,X,Y])=>{const mx=x+(X-x)*.16,my=141-(141-Y)*.72;return {mx,my,a:Math.atan2(X-mx,my-Y)*.8,P:u=>{const v=1-u;return [v*v*x+2*u*v*mx+u*u*X,v*v*141+2*u*v*my+u*u*Y]}}},
leaves=(b,k)=>[0,1,2].map(i=>{const u=.3+i*.17+q()*.08,[x,y]=curve(b).P(u),g=(i+(x>50))%2?1:-1,l=8+q()*9;return [u,x,y,x+g*l*(.75+q()*.2),y+l*(q()*.6-.35),g*l*.12,.7,k?mix([86,86,92],[206,186,142],q()):mix([26,40,76],[66,88,124],q())]}),
// 줄기: 밑동에서 u 까지
stem=(b,k,u=1)=>{const {mx,my,P}=curve(b),[X,Y]=P(u),p=pa([b[0],141,b[0]+(mx-b[0])*u,141+(my-141)*u,X,Y]),w=b[3]**.5;L(p,.52*w,'#0f1a3a');L(p,.27*w,k?lg(0,Y,0,141,'#e4ca98',[.3,'#bba67f'],[.66,'#5d6886'],'#24325a'):lg(0,Y,0,141,'#7f98b8','#1f2f58'))},
tuftK=k=>k?[[122,106,84],[255,247,216]]:[[38,58,100],[134,158,186]],
top=(b,k)=>{c.save();c.translate(b[1],b[2]+.4);c.rotate(curve(b).a);c.scale(b[3],b[3]);plume(...tuftK(k),11,1,15);c.restore()},
// 밑동의 긴 잎 다발: 한쪽은 빛, 한쪽은 그늘
tuft=(x,y,n,h,w,k)=>{for(let i=0;i<n;i++){const t=(i+.5+(q()-.5)*.9)/n*2-1,g=t+(q()-.3)*.5,l=h*(.5+q()*.6)*(1-.2*abs(t)),X=x+g*w*1.5,Y=y-l*(1-.55*min(1,abs(g))**2*q()),mx=x+g*w*.45,my=y-l*1.05,b=.5+q()*.45,x0=x+t*w*.3,m=q(),e=x<MX?-1:1,K=k?[[22,36,72],[158,150,126]]:[[14,24,56],[50,72,110]];
  for(const f of [-1,1])F(pa([x0+f*b,y,mx+f*b,my,X,Y,mx,my+.5,x0,y]),lg(0,Y,0,y,mix(...K,f==-e?m*.6+.4:m*.5),[.55,mix(...K,f==-e?m*.4+.25:m*.3)],mix(...K,.05)));L(pa([x0,y,mx,my+.4,X,Y]),.13,k?'#ffe9bc77':'#8fb0d055')}},
// 구절초: 꽃대 위에
aster=(x,y,s,a,e)=>{const b=x-a*7,w=141-y;L(pa([b,141,x+a*2.4,y+w*.5,x,y]),.26,lg(0,y,0,141,'#7f9488','#22304e'));for(let i=0;i<3;i++){const g=i%2?1:-1,t=.36+i*.2,v=1-t;at(v*v*x+2*t*v*(x+a*2.4)+t*t*b,v*v*y+2*t*v*(y+w*.5)+t*t*141,g*(1+i*.35),g*(-.5+q()*.5),()=>{c.scale(1,g);F(cr('0 0 .4 -.12 .5 -.6 .8 -.4 1.15 -.62 1.1 -.2 1.7 -.05 1.1 .18 1 .5 .65 .26 .3 .16'),mix([76,98,96],[34,50,80],t+q()*.3))})}at(x,y,s,a,()=>{c.scale(1,e);for(let i=0;i<16;i++)at(0,0,1,i*.393+q()*.16,()=>F(cr('0 -.2 .17 -.5 .18 -.9 0 -1 -.18 -.9 -.17 -.5'),['#eef2f8','#cfdae8','#aabdd4'][q()*3|0]));dot(0,.05,.3,'#8a5a1c');dot(-.04,-.03,.25,'#e2ac3e');dot(-.1,-.1,.1,'#ffe08a')})},
// 귀뚜라미
cricket=(x,y,s,a)=>at(x,y,s,a,()=>{c.lineCap=c.lineJoin='round';const D='#160e14',l=(p,w,k)=>{L(pa(p),w+.09,D);L(pa(p),w,k)},B=(p,...k)=>{const o=cr(p);F(o,lg(-.6,-.7,.5,.6,...k));L(o,.06,D)};
 l('.5 0 .9 -.8 1.2 -1 1.5 -.3 1.75 .62',.1,'#5a3a26');for(const p of ['-.8 .2 -1.1 .4 -1.2 .74 -1.4 .8 -1.55 .78','-.3 .25 -.1 .5 -.3 .76 -.5 .8 -.62 .78'])l(p,.07,'#4a2e20');
 for(const p of ['-1.4 -.36 -2.2 -1.7 -3.9 -1.5','-1.34 -.4 -1.8 -2 -3.2 -2.5'])L(pa(p),.055,'#f0cf98');for(const p of ['1.5 .06 1.9 .05 2.4 .3','1.5 0 2 -.1 2.45 -.08'])l(p,.05,'#a87a4a');
 B('-.55 -.36 .4 -.46 1.3 -.26 1.66 .02 1.3 .28 .3 .4 -.55 .36','#b98652','#7a4c2c','#3a2218');for(let i=0;i<6;i++)L(pa([i*.27-.1,.06,i*.27-.02,.2,i*.27-.08,.38-i*.02]),.035,'#2a171488');
 B('-.62 -.5 .2 -.64 1 -.46 1.36 -.16 .7 -.04 -.5 -.08','#e8bc7c','#a06a3e','#5a3822');for(const p of ['-.5 -.3 .2 -.46 1.1 -.24','-.5 -.18 .3 -.3 1.1 -.18','-.1 -.52 .1 -.34 0 -.12','.4 -.52 .55 -.32 .5 -.1'])L(pa(p),.03,'#3a2218aa');
 B('-1.02 -.46 -.74 -.56 -.46 -.5 -.42 0 -.5 .34 -.8 .36 -1.04 .2','#b8804c','#5e3a24','#2e1a16');
 B('-1.62 -.1 -1.5 -.4 -1.2 -.5 -.94 -.36 -.9 .04 -1.02 .32 -1.32 .36 -1.54 .2','#b07a4c','#4a2c1e','#22120f');dot(-1.36,-.16,.12,'#0c0608');dot(-1.4,-.2,.04,'#fff');
 // 뒷다리
 B('.24 .1 .5 -.36 1.02 -1.02 1.2 -1.16 1.3 -1.04 1 -.5 .62 .1 .4 .26','#e0a866','#95613a','#4a2c1e');l('1.24 -1.08 1.6 -.4 1.94 .74 2.1 .9 2.42 .94',.09,'#a87446');for(let i=1;i<6;i++)L(pa([1.3+i*.1,-.95+i*.24,1.4+i*.1,-.95+i*.24,1.5+i*.1,-1+i*.24]),.035,'#a87446');
 // 등에 닿은 달빛
 for(const p of ['-1.52 -.36 -1.24 -.58 -.96 -.42','-1 -.5 -.74 -.62 -.48 -.54','-.6 -.55 .2 -.7 .62 -.6','.32 -.16 .72 -.72 1.16 -1.16'])L(pa(p),.06,'#ffe6b4cc')})
,near=()=>{const B=[[1,8,60,1.5],[-2,1,79,1.25],[9,24,82,1.2],[99,103,84,1.3],[90,94,100,1.05]];for(const b of B){for(const v of leaves(b,0))blade(...v.slice(1));stem(b,0);top(b,0)}tuft(3,141,16,52,10,0);tuft(98,141,14,44,9,0);tuft(10,142,13,34,10,1);tuft(90,142,12,32,10,1);
 for(const [x,y,s,a,e] of [[18.4,121,1.7,.35,.78],[23.6,125.6,1.35,.5,.5],[12.6,126.4,1.6,-.3,.9],[17.6,130.6,1.5,.1,.86],[78.6,124.6,1.6,-.36,.82],[83.4,129.4,1.45,.08,.9],[88.6,123.4,1.3,.3,.66]])aster(x,y,s,a,e);
 // 귀뚜라미가 앉은 잎
 {const o=[104,126,99,85.6,84,84,71,82.8,60,94],m=[103.4,126.8,97.8,86.6,84,84.8,71.4,83.6,60,94],b=[102.8,127.6,96.7,87.8,84,85.7,72,84.6,60,94],w=(a,b,...k)=>F(pa([...a,b[6],b[7],b[4],b[5],b[2],b[3],b[0],b[1]]),lg(60,0,104,0,...k));w(o,m,'#fff2c8','#c9c392',[.8,'#7f9a90'],'#3c5a74');w(m,b,'#c4aa70','#6f7c58',[.8,'#3f5a60'],'#1e3254');L(pa(o),.1,'#fff6dc99');at(80.4,84.6,1,0,()=>{c.scale(5.8,.42);dot(0,0,1,'#140e2077')});cricket(80.5,82,2.9,.03)}
 c.fillStyle=lg(0,112,0,141,'#0b102800','#0a0e24d8');c.fillRect(-2,112,105,29)},
// 기러기: 오른쪽으로 난다. 회갈색 몸, 짧고 굵은 목. f = 날갯짓(1 위, -1 아래)
goose=(x,y,s,a,f)=>at(x,y,s,a,()=>{const w=(p,k)=>{c.save();c.translate(0,-.14);c.scale(1,f);F(cr(p),k);c.restore()};
 w('.62 0 .74 -.5 .64 -1 .3 -1.6 .3 -1.6 .16 -1.1 .06 -.6 -.02 0','#45403f');
 F(cr('1.98 -.17 1.98 -.17 1.74 -.33 1.55 -.38 1.36 -.31 1.06 -.2 .72 -.3 .1 -.35 -.55 -.22 -.9 -.17 -1.4 -.26 -1.4 -.26 -1.34 -.04 -1.34 -.04 -.85 .07 -.2 .29 .5 .27 .94 .05 1.34 -.09 1.6 -.15'),lg(0,-.36,0,.28,'#6a5f54','#8d806e','#cdbd9a'));
 F(cr('1.98 -.17 1.98 -.17 1.74 -.33 1.55 -.38 1.36 -.31 1.1 -.21 1.12 -.03 1.34 -.09 1.6 -.15'),'#54483f');F(cr('-.86 -.17 -1.4 -.26 -1.4 -.26 -1.34 -.04 -1.34 -.04 -.84 .06'),'#4a413c');F(cr('1.74 -.31 2 -.17 2 -.17 1.72 -.16'),'#c08a50');
 w('.5 .04 .46 -.55 .2 -1.08 -.46 -1.74 -.46 -1.74 -.5 -1.42 -.5 -1.42 -.62 -1.4 -.62 -1.4 -.6 -1.06 -.6 -1.06 -.66 -1 -.66 -1 -.56 -.5 -.44 .02',lg(.3,-1.6,-.3,0,'#7d7264','#5c5148'));w('.5 .04 .46 -.55 .2 -1.08 -.46 -1.74 -.46 -1.74 0 -1.12 .22 -.6 .26 0','#a3947c')});
// ── 움직이는 것: jar 를 그릴 때 구워 두고 live 에서 찍기만 한다
const UJ=.45,PL=[[4,15,49.5,1.8],[0,6,70,1.5],[11,29,67,1.4],[84,88,88,1.25]],GO=[[0,0],[-7.4,-2.4],[-14.6,-4.4],[-22,-6.4],[-29.6,-7.6],[-8.6,3.4],[-15.8,5.2],[-23.4,6.8]].map((v,i)=>[i,...v]);let PB,GB,WB,SB,RB;
// 바람: 아홉 초마다 왼쪽에서 오른쪽으로 한 번 훑는다(0~1). 때 0 에는 달 아래를 지난다
const wind=(t,x)=>{const p=((t/9-x/260+.63)%1+1)%1;return exp(-(((p-.4)/.125)**2))},
moving=(N,E)=>{
 // 앞 억새: 줄기 아래쪽은 배경에 그려 두고 위쪽만 바람에 휜다
 {const b=[94,98,72,1.5];q=seeded('plant3');for(const v of leaves(b,1))blade(...v.slice(1));stem(b,1);c.save();c.translate(98,72.4);c.rotate(curve(b).a);c.scale(1.5,1.5);plume(...tuftK(1));c.restore()}
 c.lineCap='butt';PB=PL.map((b,i)=>{q=seeded('plant'+i);const s=b[3],{mx,my,P}=curve(b),V=[];for(const v of leaves(b,1)){const [u,x,y,X,Y,g]=v;if(u<UJ)blade(...v.slice(1));else{const x0=min(x,X)-.5,y0=min(y,Y)-abs(g)*.25-hypot(X-x,Y-y)*.06-.5;V.push([cv((abs(X-x)+1)*Z,(max(y,Y)+.8-y0)*Z,()=>{c.scale(Z,Z);c.translate(-x0,-y0);blade(...v.slice(1))}),x0,y0,((u-UJ)/(1-UJ))**2])}}stem(b,1,UJ+.01);
  const [jx,jy]=P(UJ);// 이음매의 빛깔: 게임이 배경에 까는 어둠(옆 벽 .6, 아래로 .24)만큼 미리 어둡게
  return {b,p:i*1.9,V,jc:mix([229,204,156],[17,22,48],1-(1-.6*max(0,1-min(jx+1.5,101.5-jx)/11))*(1-.24*(.4+.6*max(0,jy-61)/75))),J:[jx,jy,mx+(b[1]-mx)*UJ,my+(b[2]-my)*UJ],h:cv(10.2*s*Z,8.7*s*Z,()=>{c.scale(Z,Z);c.translate(1.8*s,7.45*s);c.rotate(curve(b).a);c.scale(s,s);plume(...tuftK(1))})}});
 ridge(30);ridge(81);RB=[1,2].map(i=>{const x=30+i*17,y=min(crest(x),crest(x+17));return [cv(21*Z,(9+abs(crest(x)-crest(x+17)))*Z,()=>{c.scale(Z,Z);c.translate(1-x,7.8-y);ridge(x);c.globalCompositeOperation='source-atop';c.fillStyle=rg(MX,MY,MR+1,[0,'rgba(104,74,44,.5)'],[.92,'rgba(104,74,44,.5)'],'rgba(104,74,44,0)');c.fillRect(x-1,y-9,22,20)}),x-1,y-7.8]});
 // 기러기의 날갯짓 여섯 장
 GB=[1,.62,-.32,-.66,-.36,.46].map(v=>cv(7.4*Z,7*Z,()=>{c.scale(Z,Z);goose(3.1,3.7,1.8,-.1,v)}));
 // 바람이 지나가는 들판: 더 빛나는 들판을 그려 비스듬한 다섯 폭으로 나눈다. 앞의 풀잎과 귀뚜라미 자리는 비운다
 const G=cv(104*Z,40*Z,()=>{c.scale(Z,Z);c.translate(2,-58);c.drawImage(E,-2,50,104,91);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(255,236,190,.14)';c.fillRect(-2,58,104,44);c.globalCompositeOperation='source-over';field(1);c.globalCompositeOperation='destination-out';c.drawImage(N,-2,44,104,96)});
 WB=[0,1,2,3,4].map(i=>cv(56*Z,40*Z,()=>{c.drawImage(G,-(i*26-28)*Z,0);c.globalCompositeOperation='destination-in';c.scale(Z,Z);c.transform(1,0,-.5,1,11,0);const g=c.createLinearGradient(2,0,54,0);for(let j=0;j<=12;j++)g.addColorStop(j/12,`rgba(0,0,0,${sin(PI*j/12)**2})`);c.fillStyle=g;c.fillRect(-30,0,120,44);c.setTransform(Z,0,0,Z,0,0);c.fillStyle=lg(0,0,0,40,'#0000',[.12,'#000'],[.66,'#000'],'#0000');c.fillRect(0,0,56,40)}));
 // 억새 씨: 밤하늘에서는 은빛, 달 앞에서는 그늘
 SB=[0,1].map(d=>cv(6*Z,6*Z,()=>{c.scale(3*Z,3*Z);c.translate(1,1);seed(d)}))},
// 억새 씨: 낟알 하나에 달린 솜털
seed=d=>{q=seeded('fluff');c.lineCap='round';c.rotate(.75);A.blob(c,0,-.12,.8,d?'120,98,66':'255,244,214',d?.34:.42);for(let j=0;j<3;j++){const p=new Path2D();for(let i=0;i<11;i++){const a=-PI/2+((i+j/3)/11-.45)*3.9,l=.44+q()*.4,b=a+(q()-.5)*.5;p.moveTo(0,.3);p.quadraticCurveTo(cos(b)*l*.55,.2+sin(b)*l*.6,cos(a)*l,.14+sin(a)*l)}L(p,.036,d?['#6b563c99','#8a7046aa','#54432fbb'][j]:['#fffaeacc','#f3e8ca99','#ffffffdd'][j])}A.oval(c,.01,.42,.055,.17,.1,d?'#4a3826':'#dcb67c')};
return {
jar(k){c=k;Z=max(4,min(9,c.getTransform().a));c.save();c.imageSmoothingQuality='high';bake();q=seeded('moon');sky();moon();hills();sotdae();const E=cv(104*Z,91*Z,()=>{c.scale(Z,Z);c.translate(2,-50);field(0)});c.drawImage(E,-2,50,104,91);const N=cv(104*Z,96*Z,()=>{c.scale(Z,Z);c.translate(2,-44);q=seeded('near');near()});c.drawImage(N,-2,44,104,96);moving(N,E);c.restore()},
live(k,t,wx,wy,K){c=k;const f=K/Z,put=(o,x,y,a)=>{c.globalAlpha=a;c.drawImage(o,round(wx(x)),round(wy(y)),round(o.width*f),round(o.height*f))};
 // 들판을 훑는 바람
 WB.forEach((o,i)=>{const a=wind(t,i*26-2);if(a>.05)put(o,i*26-30,58,a*.45)});
 // 능선의 이삭: 밑은 붙어 있고 끝이 눕는다. 무더기마다 때가 다르다
 c.globalAlpha=1;for(const [o,x,y] of RB){const Y=round(wy(y)),h=o.height*f,v=.05*sin(t*1.1+x)+.2*wind(t,x+8);c.save();c.transform(1,0,-v,1,round(wx(x))+v*(Y+h*.86),0);c.drawImage(o,0,Y,o.width*f,h);c.restore()}
 // 기러기 떼
 const gx=(t*2.2+57)%150-6;for(const [i,x,y] of GO){const X=gx+x+.5*sin(t*.4+i*2);if(X>-9&&X<103)put(GB[(t*(5+i%3*.4)+i*2.3|0)%6],X,37.4-.16*X+y+.5*sin(t*.6+i),1)}
 // 바람에 실려 가는 씨
 for(let i=0;i<4;i++){const u=i*.618%1,v=5+3*(i*.37%1),x=(u*130+t*v)%130-12,y=30+34*(i*.271%1)+3*sin(t*.6+i*2.1)+wind(t,x)*-3,m=ss(MR+1,MR-2,hypot(x-MX,y-MY)),w=(3.4+2.2*(i*.53%1))*K;c.save();c.translate(wx(x),wy(y));c.rotate(.7+.6*sin(t*.9+i));for(const d of [0,1]){const a=d?m:1-m;if(a>.05){c.globalAlpha=a*.95;c.drawImage(SB[d],-w/2,-w/2,w,w)}}c.restore()}
 c.globalAlpha=1;
 // 앞 억새: 줄기는 밑동을 축으로 이차로 휘고, 잎은 줄기를 따라가고, 이삭은 한 박자 늦게 고개를 숙인다
 for(const {b,V,J,jc,h,p} of PB){const [,X,Y,s]=b,H=141-Y,w=s**.5*K,B=d=>(sin((t-d)*.7+p)+.4*sin((t-d)*1.3+p*2)+3.9*wind(t-d,X)-1)*H/90,a=B(0);for(const [o,x,y,u] of V)put(o,x+a*u,y,1);
  c.beginPath();c.moveTo(wx(J[0]),wy(J[1]));c.quadraticCurveTo(wx(J[2]),wy(J[3]),wx(X+a),wy(Y));c.lineCap='butt';c.lineWidth=.52*w;c.strokeStyle='#0f1a3a';c.stroke();c.lineCap='round';c.lineWidth=.27*w;c.strokeStyle=st(c.createLinearGradient(0,wy(J[1]),0,wy(Y)),[jc,[.5,'#e6cc98'],'#f0d8a4']);c.stroke();
  c.save();c.translate(wx(X)+a*K,wy(Y)+.4*K);c.rotate(3*a/H+B(.35)*.045+.02*sin(t*2.3+p));c.drawImage(h,-1.8*s*K,-7.45*s*K,h.width*f,h.height*f);c.restore()}},
lip(k){c=k;q=seeded('lip');c.save();for(const [x,X,Y,s,w] of [[-3.4,2.5,-9.4,.86,1.3],[-2,-3.2,-10,.6,.8],[98.6,99.6,-9.6,.72,.7]]){const p=pa([x,-4.6,x+(X-x)*.2,Y+1.6,X,Y]);L(p,.5,'#2c2c44');L(p,.26,'#d9bc84');c.save();c.translate(X,Y+.3);c.rotate((X-x)*.12);c.scale(s,s);plume([150,124,100],[255,248,224],14,w,22);c.restore()}for(const [x,X,Y,b] of [[-3,5,-6.6,1],[-3.6,-7,-7.4,-1],[99,104.6,-7,1],[98,92.6,-6.4,-1]])blade(x,-4.5,X,Y,b,.7,'#b39c72');c.restore()},
mov:[22,5.5,k=>{c=k;seed(0)}],way:'sunset',thm:['#070d26','#14203e','#ffe9b8'],glo:'255,214,150',dim:['8,14,40',.24]}};
