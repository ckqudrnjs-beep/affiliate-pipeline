/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 별똥별 '물풍선'(2027-07-12): 물을 가득 채워 꼭 묶은 고무 풍선 여섯(빨강·주황·노랑·물방울무늬 분홍·하늘·낙서한 보라). 비치는 고무, 기운 물낯, 물이 모아 준 빛을 화소마다 계산해 한 번만 굽는다
(window.NRS=window.NRS||{})['dodge-rk-balloon']=A=>{
const {hx,rnd,R}=A,TAU=6.2832,INK='#1b0e38',{sin,cos,abs,max,min,sqrt,pow,asin,ceil,floor,exp}=Math,hypot=(a,b,c=0)=>sqrt(a*a+b*b+c*c);
const cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},pal=(...a)=>a.map(hx),mkc=(w,h)=>{const c=document.createElement('canvas');c.width=ceil(w);c.height=ceil(h);return c},nrm=a=>{const l=hypot(...a);return a.map(v=>v/l)};
const [LX,LY,LZ]=nrm([-.52,-.62,.6]),[BX,BY,BZ]=nrm([.52,.6,.5]),T=-15.6,B=22,H=B-T,KN=1.42; // 빛은 왼쪽 위에서 들어와 오른쪽 아래에 모인다 · 매듭과 바닥의 높이
// c 색 다섯(깊은 곳 → 빛이 모인 곳), W 반너비, q 가장 넓은 높이, a 어깨 모양(작을수록 둥글다), l 목이 쏠린 정도, d 물이 쏠린 정도, w 물낯 [높이, 기울기, 물결], r 꽁지가 누운 각, h 반짝임 [옆, 높이, 길이, 폭, 작은 빛의 크기], b 겉에 맺힌 물방울 [옆, 높이, 크기]
const BL=[
 {c:pal('#5a0326','#b80c38','#f22d48','#ff7566','#ffe2b8'),W:18.9,q:.6,a:1.2,l:3.4,d:.8,w:[-5.4,.2,0],r:.2,h:[-.6,.42,.14,.12,1],b:[[-.34,.82,1.5],[.02,.7,.9],[-.5,.72,.7]]},
 {c:pal('#7a2404','#d24a0c','#ff7f1c','#ffb043','#fff2ba'),W:17.9,q:.64,a:1.34,l:-4,d:-.9,w:[-3.2,-.24,2],r:-.32,h:[-.3,.33,.075,.2,1.3],b:[[.1,.86,1.3],[.2,.55,.8]]},
 {c:pal('#84460a','#d98d0c','#ffc71f','#ffe45c','#fffde2'),W:19.7,q:.58,a:1.14,l:1.4,d:-.6,w:[-7.4,-.13,4],r:.36,h:[-.62,.39,.11,.13,1.25],b:[[-.42,.74,1.2],[-.28,.84,.8],[.3,.66,1.4]]},
 {c:pal('#6a0a54','#c9268a','#ff5cb0','#ff9ccf','#fff2f6'),W:18.4,q:.62,a:1.28,l:-2.6,d:1,w:[-5,.26,1],r:-.12,h:[-.7,.56,.2,.09,.9],b:[[-.15,.88,1.3]],dot:1},
 {c:pal('#0b2a88','#1766d8','#35a8ff','#86daff','#f4fdff'),W:19.3,q:.59,a:1.16,l:-1.2,d:-.7,w:[-8,.12,3],r:.3,h:[-.42,.34,.07,.19,1],b:[[-.36,.76,1.4],[-.2,.86,.8],[.08,.62,.9],[-.52,.66,.7]]},
 {c:pal('#34107f','#7236e0','#a56cff','#d2aeff','#fdf3ff'),W:18.6,q:.61,a:1.24,l:3.6,d:.7,w:[-4.4,-.2,5],r:-.2,h:[-.66,.4,.12,.105,1.1],b:[[-.6,.7,1],[-.4,.87,1.2]],face:1},
];
const balloon=(c,v)=>{const {c:C,W,q:qm,a:sa,l,d,w:[yw,tl,ph],r:ra,h:[hu,hh,hl,hw,hd],b:bd,dot,face}=BL[v],k=A.RES*1.3,N=ceil(56*k),o=mkc(N,N),g=o.getContext('2d'),I=g.createImageData(N,N),D=I.data,ym=T+H*qm,Q=[0,0,0],WW=[255,255,255];
 // 높이 y 의 반너비 제곱: 둥근 몸이 매듭 앞에서 오목하게 잘록해진다. cx 는 가운데 줄
 const w2=y=>{if(y>ym){const e=(y-ym)/(B-ym);return W*W*(1-e*e)}const t=max(0,(y-T)/(ym-T)),w=1.8+(W-1.8)*sqrt(1-pow(1-pow(t,sa),2))*(1-exp(-pow(t/.14,1.3)));return w*w},cx=y=>{const s=max(0,(ym-y)/(ym-T));return l*s*s+d*sin(TAU*(y-T)/H)};
 const ramp=t=>{t=cl(t,0,.999)*4;const i=t|0,a=C[i],e=C[i+1];t-=i;Q[0]=a[0]+(e[0]-a[0])*t;Q[1]=a[1]+(e[1]-a[1])*t;Q[2]=a[2]+(e[2]-a[2])*t},to=(q,t)=>{Q[0]+=(q[0]-Q[0])*t;Q[1]+=(q[1]-Q[1])*t;Q[2]+=(q[2]-Q[2])*t},bean=(a,b)=>abs(a)>1.1||abs(b)>1.1?0:1-sm(.84,1.04,pow(pow(abs(a),2.5)+pow(abs(b),2.5),.4)),sd=W*.15;
 for(let j=0,i=0;j<N;j++){const y=(j+.5)/k-28;if(y<T-.4||y>B+.4){i+=N;continue}const W2=w2(y),dw=(w2(y+.15)-w2(y-.15))/.6,x0=cx(y),dx=(cx(y+.15)-cx(y-.15))/.3,w=sqrt(max(.01,W2)),h=(y-T)/H,nk=1-sm(.03,.2,h);for(let n=0;n<N;n++,i++){const x=(n+.5)/k-28-x0;if(abs(x)>w+1)continue;const gy=-x*dx-dw,cv=cl((W2-x*x)/(2*hypot(x,gy)+.01)*k+.5,0,1);if(!cv)continue;
   const z=sqrt(max(0,W2-x*x)),m=1/(hypot(x,gy,z)||1),nx=x*m,ny=gy*m,nz=z*m,u=cl(x/w,-1,1),f=1-nz,len=nx*BX+ny*BY+nz*BZ,lit=nx*LX+ny*LY+nz*LZ,s=y-(yw+tl*x+sin(x*.27+ph)*.6),e=hypot(u,s/sd),rr=hypot(nx,ny);
   // 고무 속 물: 가장자리와 빛이 들어오는 쪽은 깊고, 반대쪽은 물이 빛을 모아 환하다
   let t=.45-.34*f*f+.4*sm(.42,1,len)-.13*sm(.35,.95,lit);const wet=s>0;
   if(e<1)t=.56+.2*(u*-.5-s/sd*.4);else if(wet){const a=sin(x*(.38+v*.05)+sin(y*.42+v)*1.5+v),b=sin(y*.52+x*.24+sin(x*.44+v*2)*1.4);const p=max(0,1-abs(a)*2.4),q=max(0,1-abs(b)*2.4);t+=(p*p+q*q)*(.03+.17*sm(.3,.92,len))-(1-sm(1,2,e))*.1}else t=.62-.4*f*sqrt(f)+.08*u;
   ramp(t-nk*.17);if(e<1)to(WW,.16+.16*sm(-.2,1,-u-s/sd*.5));else if(!wet)to(WW,.1*(1-nk));
   to(WW,(1-sm(.03,.12,abs(e-1)))*(s>0?.72:.3)*(.35+.65*sm(.9,-.7,u)));if(h<.27){const q=1-sm(.05,.27,h),a=asin(u)*5.6+v*1.3;to(C[0],q*.6*pow(max(0,sin(a)),5));to(C[4],q*.3*pow(max(0,sin(a+.75)),6))} // 물낯의 테 · 매듭 밑에 잡힌 주름
   if(dot){const a=asin(u)*2.4+v,b=h*6.2,r0=floor(b),p=a+(r0&1)*.5,q=p-floor(p)-.5;to(WW,(1-sm(.2,.26,hypot(q,(b-r0-.5)*.92)))*.82*sm(.1,.2,h)*(1-f*.55))}
   to(C[4],sm(.6,.95,f)*(.1+.45*sm(.1,.85,len))+(1-sm(.03,.1,abs(rr-.8)))*sm(.8,.99,(nx*.62+ny*.78)/max(.01,rr))*.6+(1-sm(.02,.07,abs(rr-.9)))*sm(.7,.98,(nx*.94-ny*.34)/max(.01,rr))*.4); // 물이 모은 빛의 초승달 · 오른쪽 테
   // 반짝임: 어깨를 따라 휜 긴 빛, 그 밑의 작은 빛, 매듭 밑 가는 빛
   const a=(u-hu)/hw,b=(h-hh)/hl;if(b*b<9)to(WW,.2*exp(-a*a*.1-b*b*.4)*(1-nk));to(WW,max(bean(a,b)*(.98-.24*sm(-.6,1,b)),bean((u-hu+.05)/.08/hd,(h-hh-hl-.075)/.03/hd)*.9,bean((u+.34)/.13,(h-.17)/.05)*.5));
   const E=i*4;D[E]=Q[0];D[E+1]=Q[1];D[E+2]=Q[2];D[E+3]=255*cv}}
 g.putImageData(I,0,0);
 // 겉테(밝은 선 + 어두운 잉크) → 꽁지 → 몸 → 매듭
 const P=new Path2D(),pt=[];for(let i=0;i<=48;i++){const y=T+H*(1-cos(i/48*Math.PI))/2;pt.push([sqrt(max(0,w2(y))),y,cx(y)])}for(const [w,y,x] of pt)P.lineTo(x+w,y);for(const [w,y,x] of pt.reverse())P.lineTo(x-w,y);P.closePath();
 const [fx,fy]=[[.86,.97],[-.95,.92],[.8,.95],[-.8,1],[.96,.88],[-.88,.98]][v],wrap=s=>{const p=new Path2D;p.addPath(new Path2D(s),new DOMMatrix([fx,0,0,fy,0,0]));return p},Z=wrap('M-1.4 .6C-1.6-2-3-3.8-4.5-5.8Q-5.1-7.2-3.7-7.2C-2.3-7.6-1.3-6.2.2-6.5C1.7-6.8 2.5-8 4.1-7.2Q5.2-6.7 4.5-5.6C3.1-3.7 1.6-2 1.4 .6Z'),rim=wrap('M-4.3-6.5C-2.4-7-1.3-5.6.2-5.9C1.7-6.2 2.6-7.4 4.4-6.4'),at=f=>{c.save();c.translate(cx(T),T+.4);c.rotate(ra);c.scale(KN,KN);f();c.restore()},el=(x,y,a,d,r=0)=>{c.beginPath();c.ellipse(x,y,a,d,r,0,TAU)},rgb=(i,a=1)=>`rgba(${C[i]},${a})`,G=(a,d,e,h,s)=>{const q=c.createLinearGradient(a,d,e,h);s.forEach((i,n)=>q.addColorStop(n/(s.length-1),rgb(i)));return q},line=(p,w,s)=>{c.strokeStyle=s;c.lineWidth=w;c.stroke(p)};
 c.lineJoin=c.lineCap='round';for(const [w,s] of [[4.6,'#e4f4ff'],[2.7,INK]]){line(P,w,s);at(()=>{line(Z,w/KN,s);el(0,0,2.55,1.9,-.14);c.stroke()})}
 at(()=>{c.fillStyle=G(-4.6,-3,4.6,-4,[3,2,1,0]);c.fill(Z);for(const [a,b,e] of [[-.6,-2.3,-5],[.1,.3,-5],[.7,2.7,-5.2]]){const q=new Path2D;q.moveTo(a,-1.4);q.quadraticCurveTo(a*1.2,-3.2,b*abs(fx),e*fy);line(q,.55,rgb(0,.6))}c.save();c.translate(.2,.9);line(rim,1.1,rgb(0,.45));c.restore();line(rim,1.7,G(-4,-6,4,-6,[3,2,1]));c.save();c.translate(-.1,-.35);line(rim,.5,rgb(4,.85));c.restore()});
 c.drawImage(o,-28,-28,N/k,N/k);
 at(()=>{el(0,0,2.55,1.9,-.14);c.fillStyle=G(-2.6,-1.6,2.2,1.6,[3,2,1,0]);c.fill();c.strokeStyle=rgb(0,.75);c.lineWidth=.5;c.stroke();line(new Path2D('M-1.9 .7C-.7 .9.8 0 1.85-1'),.6,rgb(0,.8));el(-1.05,-.7,.8,.4,-.5);c.fillStyle='#ffffffe0';c.fill()});
 // 보라 풍선에는 사인펜으로 그린 메롱 얼굴
 if(face){const n='#1d0a50';line(new Path2D('M-8.2-2.2L-3 .9L-7.8 4.2M-5.8 8.6C-2 14.4 6 14.2 10.2 7.4'),2.1,n);line(new Path2D('M4-4.4C5.4-6.2 8.2-6.2 9.7-4.7'),1.4,n);const q=new Path2D('M1.6 12.9C1.2 18.9 8.4 18.5 7.5 11.7C5.7 12.9 3.6 13.2 1.6 12.9Z');c.fillStyle='#ff8fa8';c.fill(q);line(q,1.5,n);line(new Path2D('M4.7 13.8L4.8 15.4'),.8,n);c.fillStyle=n;el(6.8,.9,2.1,2.9,-.1);c.fill();el(6,-.3,.66,.8);c.fillStyle='#fff';c.fill()}
 // 갓 건져 겉에 맺힌 물방울
 for(const [q,h,r] of bd){const y=T+H*h,x=cx(y)+sqrt(w2(y))*q;el(x+.25,y+.35,r*1.05,r*1.15);c.fillStyle=rgb(0,.45);c.fill();const e=c.createLinearGradient(x-r,y-r,x+r,y+r);e.addColorStop(0,rgb(1));e.addColorStop(.55,rgb(3));e.addColorStop(1,'#fff');el(x,y,r,r*1.12);c.fillStyle=e;c.fill();el(x-r*.35,y-r*.4,r*.3,r*.24);c.fillStyle='#fff';c.fill()}
};
// 물방울 하나: 위가 뾰족하고 아래가 볼록, 아래 테두리에 빛이 모인다
const drop=(c,x,y,r,a=0,s=1.5,h=1)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(1,h);const p=()=>{c.beginPath();c.moveTo(0,-r*s);c.bezierCurveTo(r*.3,-r*.8,r,-r*.35,r,r*.1);c.arc(0,r*.1,r,0,Math.PI);c.bezierCurveTo(-r,-r*.35,-r*.3,-r*.8,0,-r*s);c.closePath()},g=c.createRadialGradient(-r*.2,-r*.3,r*.1,0,0,r*1.25);g.addColorStop(0,'#8fdcff');g.addColorStop(.55,'#1f92ff');g.addColorStop(1,'#c4efff');p();c.fillStyle=g;c.fill();c.strokeStyle='#e8f8ff';c.lineWidth=r*.16;c.stroke();c.beginPath();c.ellipse(-r*.36,-r*.12,r*.2,r*.34,.35,0,TAU);c.fillStyle='#fff';c.fill();c.beginPath();c.arc(0,r*.12,r*.66,.35,1.5);c.strokeStyle='#ffffffc0';c.lineWidth=r*.2;c.lineCap='round';c.stroke();c.restore()};
// 여섯을 한꺼번에 구우면 판이 열릴 때 멈칫한다. 먼저 둥근 밑그림을 놓고(안 보이는 별똥별이 없게) 하나씩 나눠 굽는다
const todo=[],next=()=>{const f=todo.shift();f&&f();todo.length&&setTimeout(next,12)},rough=(c,C)=>{for(const [r,f] of [[2.2,INK],[0,`rgb(${C[2]})`]]){c.fillStyle=f;c.beginPath();c.arc(0,3,18.6+r,0,TAU);c.fill();c.fillRect(-3-r,-21-r,6+2*r,8)}};
return{up:1,sz:30,tail:['#f4fcff','#a8dcff','#3f8cff','rgba(60,80,240,0)'],glow:'#5fa8ff',ember:['#ffffff','#cfeeff','#8fd0ff'],
 rock(c,v){rough(c,BL[v].c);todo.push(()=>{c.clearRect(-30,-30,60,60);balloon(c,v)});todo.length<2&&setTimeout(next,12)},
 trail(c,v,{X0,yb,cone}){const l=s=>{const g=c.createLinearGradient(0,yb+R,0,0);s.forEach(([a,b])=>g.addColorStop(a,b));return g};
  cone(.94,l([[0,'rgba(210,244,255,.66)'],[.18,'rgba(70,178,255,.5)'],[.55,'rgba(36,118,255,.24)'],[1,'rgba(40,80,240,0)']]));
  // 뒤로 밀려 올라가는 가는 물살
  for(let i=0;i<13;i++){const q0=rnd(i*5+v)*.2-.04,q1=q0+.24+rnd(i*3+v*7)*.5,x=(i/12-.5)*1.5*R+(rnd(i+v*4)-.5)*4,X=q=>X0+x*(1-q*.62),Y=q=>yb-q*(yb-6),g=c.createLinearGradient(0,Y(q0),0,Y(q1));g.addColorStop(0,'rgba(226,247,255,0)');g.addColorStop(.2,'rgba(226,247,255,.8)');g.addColorStop(1,'rgba(120,200,255,0)');c.strokeStyle=g;c.lineWidth=.7+rnd(i*11+v)*1.4;c.beginPath();c.moveTo(X(q0),Y(q0));c.lineTo(X(q1),Y(q1));c.stroke()}
  // 풍선에서 떨어져 나온 물방울: 가까운 것은 크고 위로 갈수록 잘게 흩어진다(서로 겹치지 않게 자리를 찾는다)
  const at=[];for(let i=0;i<19;i++){const q=.12+pow(i/19,1.15)*.82,r=(i%3==0?5:i%3==1?3.1:1.8)*(1-q*.58)*(.8+rnd(i*3+v)*.4);let x,y,j=0;do{x=X0+(sin(i*2.3+v*1.7+j*1.9)*.64+(rnd(i*7+v+j*31)-.5)*.34)*R*(1-q*.4);y=yb-q*(yb-6)+j*1.2}while(++j<9&&at.some(([a,b,e])=>hypot(a-x,(b-y)*.75)<(e+r)*1.2));at.push([x,y,r]);c.globalAlpha=1-q*.5;drop(c,x,y,r,(x-X0)*-.012,[1.5,1.9,1.2][(i+v)%3],1.22)}c.globalAlpha=1},
 bit(c,i){c.globalAlpha=.6;drop(c,0,.6,[2.9,2.3,1.8][i],i*.5-.4);c.globalAlpha=1}}};
