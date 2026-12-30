/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 캐릭터 '튜브 탄 펭귄'(2027-07-12): 잿빛 솜털 아기 펭귄이 줄무늬 튜브를 허리에 끼고 뒤뚱뒤뚱 달린다. 튜브는 3차원 도넛을 화소마다 계산해 그려서 몸을 돌리면 줄무늬가 따라 돈다
(window.NRS=window.NRS||{})['dodge-ch-penguin']=A=>{
const {TAU,INK,bake,put,spr,ov,ln,lg,blink}=A,RAD=Math.PI/180,OUT='#e6f1ff',{sin,cos,abs,max,min,sqrt,sign,round,atan2,hypot}=Math;
const cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},hx=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]},pal=(...a)=>a.map(hx),nrm=a=>{const l=hypot(...a);return a.map(v=>v/l)};
const [LX,LY,LZ]=nrm([-.55,-.66,.51]),[HX,HY]=nrm([LX,LY,LZ+1]); // 빛은 왼쪽 위
const Z=[0,0,0],tint=(q,t)=>{Z[0]+=(q[0]-Z[0])*t;Z[1]+=(q[1]-Z[1])*t;Z[2]+=(q[2]-Z[2])*t},ramp=(q,t)=>{t=cl(t,0,.999)*(q.length-1);const i=t|0,a=q[i],b=q[i+1];t-=i;Z[0]=a[0]+(b[0]-a[0])*t;Z[1]=a[1]+(b[1]-a[1])*t;Z[2]=a[2]+(b[2]-a[2])*t};
// 화소마다 f(x,y,k) 가 색을 Z 에 적고 투명도를 돌려준다(k = 한 자에 몇 화소)
const paint=(c,x0,y0,w,h,f)=>{const k=c.getTransform().a*1.3,P=Math.ceil(w*k),Q=Math.ceil(h*k),o=document.createElement('canvas');o.width=P;o.height=Q;const g=o.getContext('2d'),I=g.createImageData(P,Q),D=I.data;for(let j=0,i=0;j<Q;j++)for(let n=0;n<P;n++,i+=4){const a=f(x0+(n+.5)/k,y0+(j+.5)/k,k);if(a){D[i]=Z[0];D[i+1]=Z[1];D[i+2]=Z[2];D[i+3]=a*255}}g.putImageData(I,0,0);c.drawImage(o,x0,y0,P/k,Q/k)};
const trim=(r,m=9)=>{const q=r.cv.width/r.w,p=round(m*q),o=document.createElement('canvas');o.width=r.cv.width-2*p;o.height=r.cv.height-2*p;o.getContext('2d').drawImage(r.cv,-p,-p);return{cv:o,w:o.width/q,h:o.height/q}};
const DN=pal('#3b4173','#6b78aa','#a2b2d9','#d6e2f6','#fbfdff'),CAP=pal('#0e0c1f','#1f1d3d','#3a3a68','#7078ad'),WH=pal('#7f83ba','#c6cdea','#f4f7ff','#ffffff'),CR=pal('#7a0f3c','#c2173f','#ec3a4e','#ff6a66','#ffa595'),VN=pal('#a8552c','#eda33a','#ffdb62','#fff4b8');
const W=[255,255,255],SEA=hx('#7fdcff'),DARK=hx('#221c4a'),SEAM=hx('#5b1546');
const low=(nx,ny,nz)=>sm(.4,.95,1-nz)*sm(.2,.95,nx*.45+ny*.85); // 땅에서 올라오는 푸른 반사광
// 솜털: 그 자리 색으로 짧은 붓질을 아래에서 위로 겹친다(at 이 색을 Z 에 적고, 밖이면 0)
let sd=1;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
const tuft=(c,x,y,d,l,q)=>{const ux=cos(d),uy=sin(d),px=-uy*q/2,py=ux*q/2;c.beginPath();c.moveTo(x-px,y-py);c.bezierCurveTo(x+ux*l*.5-px*1.7,y+uy*l*.5-py*1.7,x+ux*l-px*.5,y+uy*l-py*.5,x+ux*l,y+uy*l);c.bezierCurveTo(x+ux*l+px*.3,y+uy*l+py*.3,x+ux*l*.5+px*1.7,y+uy*l*.5+py*1.7,x+px,y+py);c.fill()};
const down=(c,n,rx,ry,len,w,at,s,tw)=>{sd=s;const L=[];for(let i=0;i<n;i++){const a=rnd()*TAU,r=sqrt(rnd());L.push([cos(a)*r*rx,sin(a)*r*ry])}L.sort((a,b)=>b[1]-a[1]);for(const [x,y] of L){if(!at(x,y))continue;const j=(rnd()-.42)*tw;c.fillStyle=`rgb(${Z.map(v=>cl(v+j,0,255)|0)})`;tuft(c,x,y,atan2(.8+y/ry*.6,x/rx*1.3)+(rnd()-.5)*.8,len*(.6+rnd()*.7)*(1-.42*max(0,y/ry)),w*(.7+rnd()*.5))}};
// 몸통: 아래가 불룩한 달걀꼴, 배 쪽은 희다
const YAW=k=>k*24*RAD,body=k=>spr('pgb'+k,()=>trim(bake(54,58,c=>{const RX=22.5,RY=25.5,h=k*20*RAD,at=(x,y)=>{const v=y/RY,q=RX*(1+.1*v),u=x/q,d=u*u+v*v;if(d>1)return 0;const w=sqrt(1-d),t=(u*LX+v*LY+w*LZ)*.5+.5,b=hypot((atan2(u,w)-h)/.8,(v-.05)/1.05);ramp(DN,t);tint(W,(1-sm(.7,1.08,b))*.72*sm(-.1,.6,t));tint(DARK,(1-sm(-.8,-.42,v))*.3+sm(-.22,.02,v)*(1-sm(.5,.72,v))*.3);tint(SEA,low(u,v,w)*.28);return d};
 paint(c,-26,-26.5,52,53,(x,y,K)=>{const d=at(x,y);return d&&min(1,(1-d)*11*K)});down(c,230,RX*.97,RY*.97,4.8,2,at,7,17)},OUT,1.8,0),10.5));
// 줄무늬 튜브: 비스듬히 내려다본 도넛을 빛줄기로 찾아 칠한다. f 0 = 통째, 1 = 앞쪽 절반(몸을 가리는 쪽)
const R=26.5,r=8.6,CP=cos(.4),SP=sin(.4),HZ=sqrt(1-HX*HX-HY*HY);
const donut=(c,p,f)=>paint(c,-36,f?-10:-20,72,f?30:40,(x,y,K)=>{let z=-40,mn=9,X=x,Y=0,D=0;for(let i=0;i<30&&z<40;i++){const b=y*CP+z*SP,e=z*CP-y*SP,n=abs(x)-R,q=f&&e>0?sqrt(n*n+e*e):sqrt(x*x+e*e)-R,d=sqrt(q*q+b*b)-r;if(d<mn){mn=d;Y=b;D=e}if(d<.02)break;z+=max(d,.05)}
 const al=mn<.03?1:1-mn*K;if(al<=0)return 0;const rho=hypot(X,D)||1,g=hypot(rho-R,Y)||1,a=X/rho*(rho-R)/g,b=Y/g,e=D/rho*(rho-R)/g,ny=b*CP-e*SP,nz=-(b*SP+e*CP),t=(a*LX+ny*LY+nz*LZ)*.5+.5,U=atan2(D,X),V=atan2(Y,rho-R);
 let s=(U+p)/(72*RAD)+.09*sin(V);s=(s-Math.floor(s))*2;const e1=min(abs(s-1),s,2-s)*22.6;ramp(s<1?CR:VN,sm(.02,1.02,t));tint(SEAM,(1-sm(.1,.75,e1))*.42);tint(SEAM,(1-sm(.03,.09,abs(V)))*.26);
 tint(SEA,low(a,ny,nz)*.5);const h=a*HX+ny*HY+nz*HZ;tint(W,sm(.8,1,h)*.3);tint(W,(1-sm(.1,.2,abs(V+1.12+.12*cos(U*2))))*sm(-2.86,-2.6,U)*(1-sm(-2.02,-1.8,U))*.95);tint(W,(1-sm(.08,.17,hypot(V+1.02,(U+1.58)*3)))*.9);return al});
const ring=(p,f)=>spr('pgr'+p+f,()=>trim(bake(74,f?30:42,c=>{if(f)c.translate(0,-5);donut(c,YAW(p),f)},OUT,f?0:1.9,0),11));
// 앞쪽 튜브가 몸과 닿는 위·아래 가장자리(잉크 선 하나로)
const rim=new Path2D;for(const [a,b,o] of [[24,156,-r],[48,132,r]])for(let t=a;t<=b;t+=6){const C=cos(t*RAD),S=sin(t*RAD),q=hypot(C,S/SP),x=R*C+o*C/q,y=R*SP*S+o*S/SP/q;t==a?rim.moveTo(x,y):rim.lineTo(x,y)}
// 머리: 까만 모자 무늬에 하얀 얼굴, 머리에 꽂은 여름 꽃. m 0 웃음 / 1 '와아' / 2 눈 감음
const head=(k,m)=>spr('pgh'+k+'_'+m,()=>trim(bake(57,59,c=>{const h=k*14*RAD,C=cos(h),S=sin(h),RX=23.4,RY=21.4;c.translate(0,3.4);
 const at=(x,y)=>{const v=y/RY,q=RX*(1+.06*v),u=x/q,d=u*u+v*v;if(d>1)return 0;const w=sqrt(1-d),lo=abs(atan2(u*C-w*S,u*S+w*C)/RAD),la=-Math.asin(v)/RAD,t=(u*LX+v*LY+w*LZ)*.5+.5,f=min(hypot((lo-26)/32,(la-8)/38),hypot((lo-10)/36,(la+34)/30));ramp(f<1?WH:CAP,f<1?t*.98+.04:t);tint(DARK,(1-sm(0,.09,abs(f-1.04)))*.5);tint(SEA,low(u,v,w)*.4);return d};
 paint(c,-26,-22.4,52,44.8,(x,y,K)=>{const d=at(x,y);return d&&min(1,(1-d)*10*K)});down(c,160,RX*.96,RY*.96,4.6,2,at,11,20);
 const P=(lo,la,o=0)=>[(RX+o)*sin(lo*RAD+h)*cos(la*RAD),-(RY+o)*sin(la*RAD),cos(lo*RAD+h)*cos(la*RAD)];
 // 정수리 솜털
 for(const [lo,la,l,b] of [[-30,74,7,-.5],[10,84,9,.1],[50,72,6.4,.75]]){const [x,y]=P(lo,la);c.beginPath();c.moveTo(x-2.4,y+1);c.quadraticCurveTo(x-1.6+b*l*.4,y-l*.6,x+b*l,y-l);c.quadraticCurveTo(x+1.8+b*l*.5,y-l*.5,x+2.4,y+1);c.closePath();c.fillStyle=lg(c,x,y-l,x,y,['#6d75ad','#2b2a52']);c.fill()}
 for(const s of [-1,1]){const [X,y,w]=P(s*38,-20);if(w>.1)ov(c,X,y,4.5*w+.5,2.8,'#ff7f9ac0')}
 // 눈: 까만 구슬 눈(아래쪽에 하늘이 비친다)
 for(const s of [-1,1]){const [X,y,w]=P(s*24.5,-3),q=5.7*(.35+.65*w);if(m>1){ln(c,'#1b1836',2.5,X-q,y+.2,X,y+5,X+q,y+.2);continue}ov(c,X,y,q,7.3,lg(c,X,y-7.3,X,y+7.3,['#0d0a20','#120f2a',[.72,'#1a1944'],'#3a50b0']));ov(c,X-q*.24,y-2.1,q*.36,2,'#fff');ov(c,X+q*.38,y+2.7,q*.2,1.2,'#ffffffe0')}
 // 부리: 앞으로 튀어나온 짧은 부리
 const [ax,ay]=P(-14,-8),[bx,by]=P(14,-8),[tx,ty]=P(0,-15,8),[ux,uy]=P(0,2,2.5),[dx,dy]=P(0,m==1?-34:-24,m==1?4.5:3);
 c.beginPath();c.moveTo(ax,ay+1);c.quadraticCurveTo((ax+dx)/2-1.4,dy,dx,dy);c.quadraticCurveTo((bx+dx)/2+1.4,dy,bx,by+1);c.closePath();c.fillStyle='#8a2413';c.fill();c.lineWidth=1.7;c.strokeStyle=INK;c.stroke();if(m==1)ov(c,(dx*2+tx)/3,dy-3.2,3.2,2,'#ff8f9c');
 c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo(ux-5,uy-1,ux,uy-.6);c.quadraticCurveTo(ux+5,uy-1,bx,by);c.quadraticCurveTo((bx+tx)/2+1.4,ty-.6,tx,ty+1);c.quadraticCurveTo((ax+tx)/2-1.4,ty-.6,ax,ay);c.closePath();c.fillStyle=lg(c,ux-5,uy-1,tx+3,ty+2,['#ffd98a','#ffa62e','#ef6a17','#b8420c']);c.fill();c.stroke();ln(c,'#fff3cf',1.3,ux-1.9,uy+1.5,(ux+tx)/2-1.5,(uy+ty)/2-1.2,tx-1.2,ty-3);
 // 머리에 꽂은 무궁화 닮은 여름 꽃(물안경 쓴 펭귄은 유명한 캐릭터가 떠올라 쓰지 않는다)
 const [fx,fy,fw]=P(-26*k,49,2.2),pt=()=>{c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-7.4,-2,-7.6,-10.6,-2,-11.6);c.quadraticCurveTo(-.6,-11.4,0,-10.2);c.quadraticCurveTo(.6,-11.4,2,-11.6);c.bezierCurveTo(7.6,-10.6,7.4,-2,0,1);c.closePath()},each=f=>{for(let i=0;i<5;i++){c.save();c.rotate(i*TAU/5);f(i);c.restore()}};
 c.save();c.translate(fx,fy);c.scale(.88*(.5+.5*max(0,fw)),.88);c.rotate(-.25);c.lineWidth=3.2;c.strokeStyle=INK;each(()=>{pt();c.stroke()});
 each(i=>{pt();c.fillStyle=lg(c,0,0,0,-11.6,['#a3123e','#ee3d6a',[.62,'#ff7d92'],'#ffd3cc']);c.fill();c.lineWidth=.8;c.strokeStyle='#8f1238b0';c.stroke();ln(c,'#ffe3dcb0',.9,0,-3,-.6,-6,0,-8.6)});
 ov(c,0,0,2.6,2.6,'#8d0f34');ln(c,INK,3.4,0,0,3.2,-3.4,7.4,-5.4);ln(c,'#ffd23f',1.9,0,0,3.2,-3.4,7.4,-5.4);for(const [x,y] of [[5.6,-6.4],[7.6,-6.6],[8.4,-4.6]])ov(c,x,y,1.15,1.15,'#fff0a0');c.restore();
},OUT,1.8,0),9.5));
const halo=k=>spr('pgH'+k,()=>{const h=head(k,0);return trim(bake(57,59,c=>c.drawImage(h.cv,-h.w/2,-h.h/2,h.w,h.h),OUT,0,1.3),4)});
// 지느러미팔·물갈퀴발(오른쪽을 보는 그림, 뿌리 = 원점). 팔 뿌리 솜털은 팔 색: 옅으면 팔을 들 때 어깨에 조각처럼 보인다
const FL=c=>{c.beginPath();c.moveTo(-3,-3.6);c.bezierCurveTo(5,-6.4,15,-5.4,20.6,.6);c.bezierCurveTo(22.4,3.4,19,5.2,15,4.8);c.bezierCurveTo(8,4.8,1,4.8,-3,3.6);c.closePath()},FT=c=>{c.beginPath();c.moveTo(-6,-1.6);c.quadraticCurveTo(-7.4,2.4,-3,3.2);c.quadraticCurveTo(0,5.2,3,4.2);c.quadraticCurveTo(6.4,6,9,3.6);c.quadraticCurveTo(14.4,3.4,13.2,.2);c.quadraticCurveTo(8,-4,2,-5);c.quadraticCurveTo(-4.4,-5.6,-6,-1.6);c.closePath()};
const flip=()=>spr('pgf',()=>{const a=trim(bake(33,14,c=>{c.translate(-7,0);FL(c);c.fillStyle=lg(c,2,-6,6,6,['#8f9ccb','#545f98','#2c2f5e']);c.fill();c.save();FL(c);c.clip();ln(c,'#c4d2f2a8',1.5,-1,-3.4,9,-4.8,18,-1);ln(c,'#1f2148a0',1.6,0,4,9,4.6,17,4.4);c.restore()},OUT,1.8,0)),g=a.cv.getContext('2d'),q=a.cv.width/a.w;g.scale(q,q);g.translate(a.w/2-7,a.h/2);sd=5;for(let i=0;i<22;i++){const y=(rnd()-.5)*8.4;g.fillStyle=['#3a427a','#30366a','#444d86','#2b2f5e'][i&3];tuft(g,-5.6+rnd()*3,y,y*.06+(rnd()-.5)*.4,3+rnd()*2.4,2.6)}return a});
const foot=()=>spr('pgt',()=>trim(bake(24,13,c=>{c.translate(-3.4,0);FT(c);c.fillStyle=lg(c,-4,-6,5,6,['#ffd27a','#ff9d2b','#ec6a17','#b4400d']);c.fill();c.save();FT(c);c.clip();ln(c,'#b4400db0',1.3,1,-1,2.6,1.6,3.4,4.6);ln(c,'#b4400db0',1.3,4,-2,7,.4,9,3.8);ln(c,'#fff0c4c0',1.4,-3.6,-3,1,-4.4,8,-1.6);c.restore()},OUT,1.8,0)));
const todo=[];for(const k of [2,-2,1,-1,0])todo.push(()=>body(k));for(const p of [0,1,2])todo.push(()=>ring(p,0),()=>ring(p,1));for(const k of [2,-2,1,-1,0])todo.push(()=>head(k,1),()=>halo(k));for(const k of [2,-2])todo.push(()=>head(k,2));
let last=0,F=1,G=1,ph=0,fl=1,go=0,ax=0,av=0;
return{boom:['#fff','#ffe08a','#3a4674','#ff6a5a','#ff9a3d'],draw(c,T,v){const dt=min(.05,max(0,T-last)),sp=abs(v),z0=!v;last=T;if(sp<.004)v=0;
 if(sp>.08)fl=sign(v);F+=cl(fl-F,-dt*10,dt*10);G+=(F-G)*min(1,dt*9);go+=(min(1,sp*1.3)-go)*min(1,dt*12);ph+=dt*(1+sp*31);av+=((v-ax)*150-av*8)*dt;ax+=av*dt;if(go<.005)go=0;if(!v&&abs(ax)<.004&&abs(av)<.04)ax=av=0;if(z0){F=G=fl;go=ax=av=0}
 const M=c.getTransform(),z=hypot(M.a,M.b);c.setTransform(z,0,0,z,M.e,M.f);c.translate(0,44);c.scale(1.05,1.05);c.translate(0,-44);
 const k=round(F*2),run=go>.5,m=!z0&&blink(T)?2:run?1:0,q=todo.shift(),wt=T%6.4,hop=(1-go)*(wt<.5?sin(wt/.5*Math.PI):0); // hop = 흘러내린 튜브를 추켜올리는 짓
 const step=o=>{const u=((ph/TAU+o)%1+1)%1,st=u<.45,w=st?u/.45:(u-.45)/.55,x=st?1-2*w:-1+2*sm(0,1,w),e=(st?max(0,w-.6)*1.3:.52*(1-w)-.5*sin(w*Math.PI)*w)*go;return[F*(x*11+2)*go+(1-go)*(o?9:-9),40-(st?0:sin(w*Math.PI)*7*go)-max(0,e)*10,e,o?7:-7]},Q=[step(0),step(.5)];
 const roll=sin(ph)*.1*go+v*.15,bob=-abs(cos(ph))*3*go+sin(T*2.4)*.5*(1-go)-hop*2.4,slip=min(4.4,wt*.8),ry=-abs(cos(ph-.8))*3.4*go-bob*.8+(1-go)*(sin(T*2.4-.9)*.6+(wt<.5?4.4-7.6*sm(0,.2,wt)+3.6*sm(.22,.5,wt):slip)),rr=sin(ph-1)*.14*go-(v-ax)*.2-roll*.4+(1-go)*(wt<1.1?sin(wt*17)*.09*(1-wt/1.1):0),rx=-(v-ax)*4;
 const pose=f=>{c.save();c.translate(0,44);c.rotate(roll);c.translate(0,bob-44);f();c.restore()},tube=f=>{c.save();c.translate(rx,11.5+ry);c.rotate(rr);f();c.restore()},hd=f=>{c.save();c.translate(F*(1.5+go*3)+sin(T*1.3)*.7*(1-go),-23.5+sin(T*2.4-.7)*.5*(1-go));c.rotate(-roll*.55);f();c.restore()};
 const wing=(s,f)=>{const a=(s*F<0?.36:.28)-go*(.7+.42*sin(ph+(s>0?0:2.2)))-hop*.8+sin(T*2.4-.5)*.03;c.save();c.translate(s*((s*F<0?15.6:15)-1.8*go),-4.8-1.8*go);c.scale(s,1);c.rotate(a);f();c.restore()},ft=f=>Q.forEach(p=>{c.save();c.translate(p[0],p[1]);c.scale(F<0?-1:1,1);c.rotate(p[2]);f();c.restore()});
 const far=F<0?-1:1,near=-far,shin=(col,w)=>{for(const p of Q){const X=p[3]-sin(roll)*10;ln(c,col,w,X,33+bob,(X+p[0])/2+F*go*2,37+bob*.5,p[0]-F*1.4,p[1]-3)}};
 // 바깥 빛 테를 한 덩어리로 먼저
 c.strokeStyle=c.fillStyle=OUT;c.lineJoin='round';ft(()=>{FT(c);c.lineWidth=6.4;c.stroke()});shin(OUT,11);
 pose(()=>{c.strokeStyle=OUT;for(const s of [-1,1])wing(s,()=>{FL(c);c.lineWidth=6.4;c.stroke()});tube(()=>{c.beginPath();c.ellipse(0,0,R,R*SP,0,0,TAU);c.lineWidth=2*(r+3.2);c.stroke()});ov(c,0,13,25.2,28.4,OUT);hd(()=>put(c,halo(k)))});
 shin(INK,8);ft(()=>put(c,foot(),3.4));shin('#e8761f',4.4);
 pose(()=>{const p=((round(G*2)%3)+3)%3;tube(()=>put(c,ring(p,0)));wing(far,()=>put(c,flip(),7));put(c,body(k),0,13);tube(()=>{c.strokeStyle=INK;c.lineWidth=3.7;c.stroke(rim);put(c,ring(p,1),0,5)});wing(near,()=>put(c,flip(),7));hd(()=>put(c,head(k,m)))});
 q&&q()}}};
