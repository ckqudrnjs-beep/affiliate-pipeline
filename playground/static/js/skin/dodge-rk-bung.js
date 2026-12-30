/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 별똥별 '붕어빵'(2027-11-15부터): 통붕어·반으로 뚝·종이 주머니·배 베문 팥·크림·두 마리, 꼬리는 하얀 김. 작은 크기에서도 물고기로 읽히게 눈은 까맣게, 아가미는 굵게, 허리는 잘록하게, 꼬리는 크게
(window.NRS=window.NRS||{})['dodge-rk-bung']=A=>{
const {hx,rnd,R,fbm}=A,{sin,cos,abs,max,min,sqrt,floor,ceil,exp,atan2,round,PI}=Math,TAU=2*PI,D=PI/180,INK='#26090a';
const hypot=(x,y)=>sqrt(x*x+y*y),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},pal=a=>a.split(' ').map(h=>hx('#'+h)),mkc=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// 겉(구운 빵), 속살, 팥, 크림, 종이
const CR=pal('4f1a06 91430c cd7d24 eeb256 fddc98'),DO=pal('9a6128 d8a65c f4d694 fef0c8 fffbec'),BE=pal('14060a 350b14 5e1822 96404a e0a8a0'),CM=pal('b98458 e2bf98 f6e4c8 fff8ea ffffff'),PA=pal('6a4c5c b79c9c e6d8cc fdf6ea ffffff');
const q=[0,0,0],ramp=(p,t)=>{t=cl(t,0,.999)*4;const i=t|0,a=p[i],b=p[i+1];t-=i;for(let j=3;j-->0;)q[j]=a[j]+(b[j]-a[j])*t},to=(c,t)=>{for(let j=3;j-->0;)q[j]+=(c[j]-q[j])*t},mul=(r,g,b)=>{q[0]*=r;q[1]*=g;q[2]*=b};
const curve=P=>{const L=new Float32Array(260);for(let n=0;n<260;n++){const x=n/4-30;let i=0;while(i<P.length-2&&P[i+1][0]<x)i++;const [a,b]=P[i],[c,d]=P[i+1],u=cl((x-a)/(c-a),0,1),m=j=>{const p=P[max(0,j-1)],n=P[min(P.length-1,j+1)];return(n[1]-p[1])/(n[0]-p[0])*(c-a)};L[n]=b*(2*u**3-3*u*u+1)+m(i)*(u**3-2*u*u+u)+d*(3*u*u-2*u**3)+m(i+1)*(u**3-u*u)}return x=>{const f=cl((x+30)*4,0,258.9),i=f|0;return L[i]+(L[i+1]-L[i])*(f-i)}};
// 옆모습 윤곽: 주둥이 -22 … 꼬리 자루 13
let top,bot,fan;const outline=()=>{top=curve([[-22,0],[-21.6,3],[-20,6.4],[-16,10.6],[-10,13.4],[-4,14],[2,12],[6.4,7.8],[10,4.6],[14,3.8],[19,3.6]]);bot=curve([[-22,0],[-21.6,2.8],[-20.2,6],[-16.6,10.4],[-11,13.8],[-4,15],[2,12.8],[6.4,8.2],[10,4.8],[14,3.8],[19,3.6]]);fan=curve([[5.6,2.6],[9,3.8],[11.2,6.8],[13.8,10.6],[16.8,13.6],[20.4,15.6],[26,18]])};
const pad=(h,g,w)=>h*(1-(1-min(1,g/w))**2)**.5;
const body=(x,y)=>{
 const T=top(x),B=bot(x),v=y<0?-y/(T||1e-3):y/(B||1e-3),H=1.6+.56*min(T,B);
 let h=x>-22&&x<19&&v<1?H*(1-v**2.8)**.5*sm(21,12,x)+.01:-9;
 const xe=20.8-4.6*exp(-((y/4)**2))+.17*abs(y)-.05*max(0,abs(y)-13)**2,e=min((fan(x)-abs(y))*.9,(xe-x)*.95,(x-8)*.5);
 if(e>0)h=max(h,pad(3.6,e,2.8)+.55*cos(atan2(y,x-3)*23)*sm(11,16,x)*sm(0,1.6,e));
 if(y<0){const f=T+5.2*sm(-10,-4,x)*sm(9,-1,x),g=min(f+y,x+10,9-x);if(g>0&&f>T+.3)h=max(h,pad(3,g,2.4)+.42*sin((x*.95-y*.5)*2.1)*sm(0,1.5,g))}
 else{const f=B+max(3.6*sm(-10,-7,x)*sm(-1,-5,x),3*sm(1,4,x)*sm(10,6,x)),g=f-y;if(g>0&&f>B+.3)h=max(h,pad(2.8,g,2)+.36*sin((x*.9+y*.6)*2.3)*sm(0,1.4,g))}
 return h};
// 틀 자국: 눈, 아가미, 입, 비늘
const relief=(x,y,h)=>{const gx=hypot(x+16,(y-.4)*.86),ey=hypot(x+14.2,y+4.2);let r=0;
 r+=ey<2.8?-1.9*sqrt(1-(ey/2.8)**2):ey<5?sin((ey-2.8)/2.2*PI):0;
 if(x>-16){r-=1.5*exp(-(((gx-9.8)/.9)**2))*sm(-12.4,-10,x);r+=.6*sm(7.2,8.9,gx)*sm(9.3,8.8,gx)*sm(-13,-10,x)}
 r-=1.1*exp(-(((y-2.8-.5*sin((x+22)*.5))/.45)**2))*sm(-16.4,-17.6,x);
 if(gx>10.6&&x<10){const fade=sm(10.6,11.6,gx)*sm(10,7,x)*sm(1.4,3.6,h),dx=3.5,dy=4.9,rs=3.4;let i=floor((x+12-rs)/dx);for(let k=0;k<4;k++,i++){const cx=-12+i*dx,o=(i&1)*dy/2,cy=o+round((y-o)/dy)*dy,d=hypot(x-cx,y-cy)/rs;if(d<1){r+=(.8*d*d-.4)*fade;break}}}
 return r};
// 통팥 알갱이
const beans=(x,y,s)=>{const c=2.5;let m=0;const I=floor(x/c),J=floor(y/c);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const i=I+a,j=J+b,n=i*7.13+j*31.7+s,X=(i+.2+.6*rnd(n))*c-x,Y=(j+.2+.6*rnd(n+3))*c-y,g=rnd(n+5)*PI,u=X*cos(g)+Y*sin(g),v=Y*cos(g)-X*sin(g),d=u*u/2.7+v*v/1.35;if(d<1)m=max(m,sqrt(1-d))}return m};
// 높이판 하나를 비춰 칠한다. H(x,y)→높이(없으면 -9), 재질은 mt. 칠한 뒤 G에 옆 두께·먹선과 함께 얹는다
let mt=0,ex=0,LG=0;
const slab=(G,{r=0,f=1,s=1,x:ox=0,y:oy=0,seed=0,skirt=1,hit,X0=-26,Y0=-24,w0=54,h0=48,th='#6e310c',tk=1},HF,paint)=>{const k=min(A.RES*1.5,3.8)*s,W=ceil(w0*k),Q=ceil(h0*k),n2=W*Q,Z=new Float32Array(n2).fill(-9),K=new Uint8Array(n2),E=new Float32Array(n2),ca=cos(-r*D),sa=sin(-r*D),L0=-.53,L1=-.65,lx=(L0*ca-L1*sa)*f,ly=L0*sa+L1*ca,F=new Float32Array(n2).fill(99);
 let o,g,I,d;const z=i=>Z[i]>-5?Z[i]:0,w=max(1,round(k*.9)),cut=(m,f)=>Array.from({length:m},(_,h)=>()=>f(floor(Q*h/m),floor(Q*(h+1)/m)));
 return[...cut(4,(a,b)=>{for(let j=a,i=a*W;j<b;j++)for(let n=0;n<W;n++,i++){mt=1;ex=0;const h=HF((n+.5)/k+X0,(j+.5)/k+Y0);if(h>-5){Z[i]=h;K[i]=mt;E[i]=ex;F[i]=0}}}),()=>{o=mkc(W,Q);g=o.getContext('2d');I=g.createImageData(W,Q);d=I.data;
  if(skirt){for(let j=1;j<Q-1;j++)for(let n=1,i=j*W+1;n<W-1;n++,i++)F[i]=min(F[i],F[i-1]+1,F[i-W]+1,F[i-W-1]+1.41,F[i-W+1]+1.41);for(let j=Q-2;j>0;j--)for(let n=W-2,i=j*W+n;n>0;n--,i--)F[i]=min(F[i],F[i+1]+1,F[i+W]+1,F[i+W+1]+1.41,F[i+W-1]+1.41)}},
 ...cut(6,(a,b)=>{for(let j=max(2,a);j<min(Q-2,b);j++)for(let n=2,i=j*W+2;n<W-2;n++,i++){const e=F[i]/k;if(e>3.4)continue;const x=(n+.5)/k+X0,y=(j+.5)/k+Y0,u=i*4,nz=fbm(x*.15+seed,y*.15,seed*1.7+3,3),fine=fbm(x*.8+seed,y*.8,3.1,2);let al=1;
   if(!K[i]){ // 틀 사이로 새어 나와 바삭해진 테두리
    const wd=1.5+(nz-.5)*3.2+(fine-.5)*1.4;if(!skirt||e>wd||hit&&hit(x,y))continue;ramp(CR,.6+.5*(fine-.5)-.42*sm(wd*.35,wd,e)-.14*sm(.7,0,e));mul(.98,.86,.7);al=sm(wd,wd-1.4/k,e)}
   else{const h=Z[i];let a=(z(i-1)-z(i+1))*k*.5,b=(z(i-W)-z(i+W))*k*.5;const l=sqrt(a*a+b*b+1.4);a/=l;b/=l;const m=1.18/l,cav=(z(i-w)+z(i+w)+z(i-w*W)+z(i+w*W))/4-h;let sh=0;for(let v=1;v<6;v++){const e=z(i+round(lx*v*1.1*k)+round(ly*v*1.1*k)*W)-h-v*.75;if(e>0)sh=max(sh,sm(0,1.6,e)*(1-v*.12))}
    LG=(x*lx+y*ly)*.0075;paint(K[i],x,y,.5+.5*(a*lx+b*ly+m*.545),sh,cl(cav,-.4,1),(a*lx+b*ly)*.57+m*.82,nz,fine,h,E[i])}
   d[u]=q[0];d[u+1]=q[1];d[u+2]=q[2];d[u+3]=al*255}}),
 ()=>{g.putImageData(I,0,0);
  const sil=f=>{const e=mkc(W,Q),h=e.getContext('2d');h.drawImage(o,0,0);h.globalCompositeOperation='source-in';h.fillStyle=f;h.fillRect(0,0,W,Q);return e},at=(e,x,y)=>{G.save();G.translate(ox+x,oy+y);G.rotate(r*D);G.scale(f*s,s);G.drawImage(e,X0,Y0,W/k,Q/k);G.restore()};
  const ink=sil(INK),t=sil(th);for(let a=0;a<12;a++){const x=cos(a/12*TAU)*1.05,y=sin(a/12*TAU)*1.05;at(ink,x,y);at(ink,x+1.1*tk,y+1.8*tk)}for(const v of [1,.66,.33])at(t,1.1*v*tk,1.8*v*tk);at(o,0,0)}]};
// 붕어빵 한 마리. tone 굽기, cut 베어 문 자리 [가운데 x,y, 보이는 반너비, 반길이, 없어진 쪽 각도, 1이면 그 폭만], cr 크림, ooze 흘러나온 속 [x,y,반지름]
const fish=(G,p)=>{const {tone=.5,seed=0,bend=.006,cut,cr,ooze,s=1}=p,[cx,cy,ca,cb,cg,cn]=cut||[0,0,1,1,0],cc=cos(cg*D),cs=sin(cg*D);let U=0,V=0;const ro=(x,y)=>{const a=x-cx,b=y-cy;U=(a*cc+b*cs)/ca;V=(b*cc-a*cs)/cb;return hypot(U,V)*(1+.1*abs(sin(V*4.4+seed))*(U<0?1:.35)-.03)};
 return slab(G,{...p,hit:(x,y)=>cut&&(ro(x,y)<1.1||U>-.15&&(!cn||abs(V)<1.12+.3*max(0,U)))},(x,y0)=>{const y=y0+bend*max(0,x+2)**2;let h=-9;
  if(cut){const e=ro(x,y);if(e<1){mt=2;ex=e;h=cr?3.4+1.6*sqrt(1-min(1,e/.8)**2)+(e>.76?1.4*sin((e-.76)/.24*PI):0):3.2+1.1*(1-e*e)+(e<.76?1.3*beans(x,y,seed):1.4*sin((e-.76)/.24*PI))}}
  if(mt==1&&!(cut&&U>0&&(!cn||abs(V)<1+.3*U))){h=body(x,y);if(h>0)h+=relief(x,y,h)}
  // 크림: 등 위로 부풀고 옆구리로 흘러내린다(둥근 덩이들을 매끈하게 이어 붙인 높이)
  if(ooze&&x>-10&&x<14&&y<6){let m=0;for(const [a,b,c] of ooze)m+=exp(c*(1-((x-a)**2+(y-b)**2)/c/c)*.9);const o=Math.log(m)/.9;if(o>0){mt=3;h=3.6+5.6*exp(-((y/12)**2))+2.8*sqrt(1-(1-min(1,o/2))**2)+.8*o+.45*sin(y*1.25-x*.75)*sm(1,2.6,o)}}
  return h>0||mt>1?h:-9},(K,x,y,t,sh,cav,hi,nz,fine,h,e)=>{
  if(K==1){ramp(CR,t*.88+LG-sh*.2-cav*.22+(fine-.5)*.16);const bk=cl(sm(3,8.6,h)*.6+(nz-.5)*3.8+(tone-.5)*1.7,0,1);mul(1-.2*bk,1-.41*bk,1-.6*bk);to([255,226,168],sm(.955,.995,hi)*.22);const ey=hypot(x+14.2,y+4.2),gx=hypot(x+16,(y-.4)*.86);mul(...[1,1,1].map((v,j)=>1-(.5+.1*j)*exp(-(((gx-9.8)/.85)**2))*sm(-12.6,-10,x)));to([255,222,150],.5*sm(1.2,.4,abs(ey-3.7)));const ek=sm(3.1,2.3,ey);mul(1-.6*ek,1-.74*ek,1-.78*ek)}
  else if(K==2&&e>.93)ramp(CR,.3+t*.25);
  else if(K==2&&e>.76){ramp(DO,t*.6+.36-sh*.2+(fine-.5)*.7-.25*sm(.82,.76,e));to(DO[1],.5*sm(.58,.72,fbm(x*2.1,y*2.1,seed,2)))}
  else{ramp(cr?CM:BE,t*(cr?.86:.98)-.04-sh*.25-cav*(cr?.7:.22));to([255,242,230],sm(.93,.985,hi)*(cr?.8:.55))}})};
// 흰 종이봉투: 톱니로 잘린 입, 구김, 기름 밴 자국, 붕어 도장
const bag=(G,p)=>slab(G,{th:'#7d6068',tk:.6,skirt:0,X0:-20,Y0:-13,w0:40,h0:39,...p},(x,y)=>{const w=14.4+1.3*sin(y*.13+.4)+.5*sin(y*.7+(x>0?2:0))-.09*max(0,y-14)**1.6,yt=-3.6+2.8*exp(-(((x-1)/8)**2))+abs((x/2.3%1+1)%1-.5)*2+.05*x+.6*sin(x*.4),g=min(w-abs(x),22.6-.6*sin(x*.33+1)-y);if(g<0||y<yt)return-9;mt=4;let h=pad(5.4,g,8);
  for(let i=0;i<13;i++){const a=rnd(i+3)*PI,X=(rnd(i+20)-.5)*26,Y=9+(rnd(i+31)-.5)*26,t=(x-X)*cos(a)+(y-Y)*sin(a),u=(y-Y)*cos(a)-(x-X)*sin(a);h+=(i&1?1:-1)*(1+rnd(i+9))*max(0,1-abs(t)/(1.6+3.4*rnd(i+40)))*sm(13,3,abs(u))}return h+2.2*abs(fbm(x*.11,y*.11,5,2)-.5)},(K,x,y,t,sh,cav,hi,nz,fine)=>{ramp(PA,t*1.02-.05-sh*.24-cav*.16);const o=sm(.47,.6,nz)*sm(15,0,y);mul(1-.06*o,1-.15*o,1-.36*o);const a=(x+.4)*2,b=(y-11)*2;if(body(a,b)>0&&hypot(a+14,b+4)>2.3&&abs(hypot(a+16,b*.86)-9.6)>1)to([188,50,30],.8*(.45+.55*t)-.14*sm(.5,.62,fine))});
const SHP=[
 G=>fish(G,{r:-26,s:.95,x:-1.6,y:1.6}),
 // 반으로 뚝: 팥이 보이는 두 동강
 G=>[...fish(G,{r:-4,s:.87,x:2.5,y:-1.2,tone:.42,seed:4,cut:[3.4,0,3,10,180],X0:-4,w0:32}),...fish(G,{r:-20,s:.9,x:-3.2,y:.6,tone:.42,seed:3,cut:[0,-.4,4.4,13,0],w0:36})],
 // 종이 주머니에 배를 담근 것
 G=>[...fish(G,{r:8,s:.94,x:-1.6,y:-3.2,tone:.5,seed:7}),...bag(G,{r:4,f:1.35,s:.78,x:1.6,y:4.4})],
 // 배를 한 입
 G=>fish(G,{r:12,f:-1,s:.97,x:1,y:1,tone:.62,seed:4,cut:[-2,9.4,5,9,90,1]}),
 G=>fish(G,{r:-16,f:-1,s:.96,x:.6,y:1.4,tone:.68,seed:5,cr:1,cut:[1.4,-10.4,5.6,8.4,-90,1],ooze:[[-3.6,-12.2,4.4],[2.4,-14.6,5],[7.4,-11.4,4.2],[1.4,-9,4],[3.4,-19.4,2.6],[-1.6,-5,2.5],[-2,-2.4,2],[-2.2,.4,2.4],[6.4,-6,2.4],[6.6,-3.8,2.2]]}),
 // 머리를 엇갈린 두 마리: 뒤엣것은 더 굽고 그늘지게
 G=>[...fish(G,{r:-8,f:-1,s:.78,x:3,y:-9.4,tone:1.1,seed:9}),()=>{G.globalCompositeOperation='source-atop';G.fillStyle='rgba(48,8,14,.3)';G.fillRect(-31,-31,62,62);G.globalCompositeOperation='source-over'},...fish(G,{r:12,s:.82,x:-2.6,y:8.2,tone:.25,seed:2})]
];
// 김 한 점(부드러운 뭉치)과 뜯긴 빵 부스러기(더해 그려지므로 푸른빛을 뺀다)
const PF=mkc(48),pf=PF.getContext('2d'),pg=pf.createRadialGradient(24,24,0,24,24,24);for(const [t,b] of [[0,1],[.35,.72],[.7,.2],[1,0]])pg.addColorStop(t,`rgba(248,242,200,${b})`);pf.fillStyle=pg;pf.fillRect(0,0,48,48);
const puff=(c,x,y,r,a)=>{c.globalAlpha=a;c.drawImage(PF,x-r,y-r,r*2,r*2)};
const crumb=(c,x,y,l,i)=>{c.save();c.translate(x,y);c.rotate(i*2.1);c.beginPath();for(let a=0;a<9;a++){const g=a/9*TAU+rnd(i*7+a)*.5,q=l*(.4+.2*rnd(i*3+a));c.lineTo(cos(g)*q,sin(g)*q*.8)}c.closePath();c.fillStyle=i%3?'#fff2b4':'#ffdf92';c.fill();c.restore()};
// 다 구워지기 전 첫 순간에 놓이는 밑그림
const rough=c=>{const g=c.createLinearGradient(-14,-16,12,18);g.addColorStop(0,'#eeb256');g.addColorStop(.5,'#c97a28');g.addColorStop(1,'#8c400e');for(const [w,f] of [[7,INK],[4,'#a8540e'],[0,g]]){c.beginPath();c.ellipse(-4,3,17,13.5,-.5,0,TAU);c.moveTo(3,-6);c.lineTo(10,-20);c.lineTo(14,-9);c.lineTo(22,-3);c.lineTo(11,3);c.fillStyle=c.strokeStyle=f;c.lineWidth=w;c.fill();w&&c.stroke()}c.strokeStyle='#8c400e';c.lineWidth=1.2;c.beginPath();c.arc(-13,3,2.4,0,TAU);c.moveTo(-6,-7);c.quadraticCurveTo(0,4,-8,13);c.stroke()};
const todo=[outline];let go=0;const next=()=>{const t=performance.now();while(todo.length&&performance.now()-t<14)todo.shift()();if(todo.length)setTimeout(next,9);else go=0};
return{up:1,sz:31,tail:['#fff6e2','#f4dcb4','#b89468','rgba(120,90,60,0)'],glow:'#c89a68',ember:['#fff2c4','#ffdf9c','#fff8e2','#f2c67e'],
 rock(c,v){rough(c);go||setTimeout(next,12);go=1;const RS=A.RES,M=ceil(62*RS),t=mkc(M),G=t.getContext('2d');G.translate(M/2,M/2);G.scale(RS,RS);todo.push(...SHP[v](G),()=>{const e=mkc(M),h=e.getContext('2d');h.drawImage(t,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#ffdca4';h.fillRect(0,0,M,M);c.clearRect(-31,-31,62,62);for(let a=0;a<12;a++)c.drawImage(e,-31+cos(a/12*TAU)*.7,-31+sin(a/12*TAU)*.7,62,62);c.drawImage(t,-31,-31,62,62)})},
 trail(c,v,{X0,yb,cone,strand}){const g=c.createLinearGradient(0,yb+R,0,0);[[.1,'rgba(240,234,176,0)'],[.18,'rgba(240,234,176,.24)'],[.5,'rgba(206,200,160,.11)'],[1,'rgba(170,166,150,0)']].forEach(v=>g.addColorStop(...v));cone(.92,g);
  // 김: 넓게 번지는 옅은 뭉치 위로 굽이치는 가닥 셋
  for(let n=0;n<16;n++){const q=n/16;puff(c,X0+(rnd(n+v*31)-.5)*R*1.3*(1-q*.4),yb-8-q*(yb-20),10+5*q,.26*(1-q))}
  for(const [o,a,f,p,t,w] of [[-.4,.26,6.2,0,.12,1],[.36,.32,7.6,2.2,.04,1.15],[.04,.2,8.8,4.6,.36,.8]])for(const [l,b] of [[10.4,.17],[6,.27],[2.4,.42]]){c.globalAlpha=b;strand(o,a,f,p+v*1.9,l*w,'#f8f1b8',t)}
  for(let i=0;i<7;i++){const q=.1+i*.1;c.globalAlpha=1-q*.8;crumb(c,X0+(rnd(i+v*9)-.5)*1.5*R*(1-q*.4),yb-q*(yb-6),3.6-q*1.4+rnd(i)*.8,i+v*3)}c.globalAlpha=1;
  // 빵에 가려야 할 아래쪽 김은 지운다(몸이 좁은 자리로 삐져나오지 않게)
  c.globalCompositeOperation='destination-out';const e=c.createLinearGradient(0,yb-16,0,yb+2);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(1,'#000');c.fillStyle=e;c.fillRect(0,yb-16,2*X0,R+16);c.globalCompositeOperation='source-over'},
 bit(c,i){crumb(c,0,0,3.4,i+2)}}};
