/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 캐릭터 '무당벌레'(2027-02-22): 등을 보이고 뛰면서 우리를 돌아보는 칠성무당벌레. 딱지날개는 3차원 타원체를 화소마다 계산해 그려서 방향을 바꾸면 점과 가운데 금이 진짜로 돈다
(window.NRS=window.NRS||{})['dodge-ch-ladybug']=A=>{
const {TAU,INK,bake,put,spr,ov,ln,lg,blink}=A,RAD=Math.PI/180,OUT='#ffdccf',{sin,cos,abs,max,min,sqrt,sign,round}=Math;
const cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},hx=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]},pal=(...a)=>a.map(hx),nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const [LX,LY,LZ]=nrm([-.55,-.66,.51]),[HX,HY]=nrm([LX,LY,LZ+1]); // 빛은 왼쪽 위
// 지금 칠하는 색(화소마다 배열을 새로 만들지 않으려고 하나를 같이 쓴다)
const Z=[0,0,0],tint=(q,t)=>{Z[0]+=(q[0]-Z[0])*t;Z[1]+=(q[1]-Z[1])*t;Z[2]+=(q[2]-Z[2])*t},ramp=(q,t)=>{t=cl(t,0,.999)*(q.length-1);const i=t|0,a=q[i],b=q[i+1];t-=i;Z[0]=a[0]+(b[0]-a[0])*t;Z[1]=a[1]+(b[1]-a[1])*t;Z[2]=a[2]+(b[2]-a[2])*t};
// 화소마다 f(x,y,k) 가 색을 Z 에 적고 투명도를 돌려준다(k = 한 자에 몇 화소)
const paint=(c,x0,y0,w,h,f,s=1.5)=>{const k=c.getTransform().a*s,P=Math.ceil(w*k),Q=Math.ceil(h*k),o=document.createElement('canvas');o.width=P;o.height=Q;const g=o.getContext('2d'),I=g.createImageData(P,Q),D=I.data;for(let j=0,i=0;j<Q;j++)for(let n=0;n<P;n++,i+=4){const a=f(x0+(n+.5)/k,y0+(j+.5)/k,k);if(a){D[i]=Z[0];D[i+1]=Z[1];D[i+2]=Z[2];D[i+3]=a*255}}g.putImageData(I,0,0);c.drawImage(o,x0,y0,P/k,Q/k)};
const RED=pal('#4a0528','#8a0d2e','#cf1c30','#f23836','#ff6240','#ff9360'),BLK=pal('#0b0616','#170e26','#2a1d40','#403058'),ABD=pal('#1c1026','#3d2843','#6b4d68','#a07f94'),HD=pal('#0d0719','#1d1330','#352650','#5e4a86'),WH=pal('#94748f','#dfc6c6','#fff3e0','#fffdf6'),IN=pal('#5c1620','#b04a30');
const W=[255,255,255],SEAM=hx('#33041a'),LIP=hx('#ffb08e'),EDGE=hx('#6e0a28'),BNC=hx('#ff8fb4'),FOLD=hx('#170c1f'),VIO=hx('#c79bff'),NK=hx('#0d0719');
// 점 일곱: 목덜미 하나 + 양쪽 셋씩 [방향 셋, 크기]
const DOT=[[0,43,11.5],...[-1,1].flatMap(s=>[[s*30,7,14.5],[s*76,18,12.5],[s*50,-36,13.5]])].map(([o,a,r])=>[sin(o*RAD)*cos(a*RAD),-sin(a*RAD),-cos(o*RAD)*cos(a*RAD),cos(r*RAD)]);
const RA=[29,27,27],BE=[26,25,30]; // 등딱지·배 타원체 반지름(옆·위아래·앞뒤)
// 윤기: 왼쪽 위 길쭉한 창(nx,ny = 면이 보는 쪽)
const gleam=(nx,ny,a,b)=>{const u=((nx-HX)*.75-(ny-HY)*.66)/a,v=((nx-HX)*.66+(ny-HY)*.75)/b;return 1-sm(.5,1,u*u+v*v)},low=(nx,ny,nz)=>sm(.45,.95,1-nz)*sm(.25,.95,nx*.62+ny*.78); // low = 오른쪽 아래 반사광
// 딱지날개 두 장(abd=1 이면 배). th = 몸이 보는 쪽(180° = 등이 우리 쪽), op = 벌린 정도(라디안)
const shell=(th,op,abd)=>c=>{const C=cos(th),S=sin(th),R=abd?BE:RA;
 const E=(abd?[0]:[-1,1]).map(e=>{const p=e*op*(e*S<0?1.35:.25),q=op*(e*S<0?.55:.25),a=cos(p),b=sin(p),g=cos(q),h=sin(q),P=[e*8,-22,-12],M=[[a,b*g,b*h],[-b,a*g,a*h],[0,-h,g]], // 뒤로 들고(q) 옆으로 벌린다(p)
   I=(x,y,z)=>[0,1,2].map(j=>(M[0][j]*x+M[1][j]*y+M[2][j]*z)/R[j]),N=[0,1,2].map(j=>[(M[0][j]*C+M[2][j]*S)/R[j],M[1][j]/R[j],(M[2][j]*C-M[0][j]*S)/R[j]]),d=I(-S,0,C);
  return{e,O:I(-P[0],-P[1],-P[2]).map((v,j)=>v+P[j]/R[j]),X:I(C,0,S),Y:I(0,1,0),d,N,a:d[0]*d[0]+d[1]*d[1]+d[2]*d[2]}});
 paint(c,op?-44:-31,op?-34:-31,op?88:62,op?72:62,(x,y,K)=>{let best=-1e9,al=0;for(const {e,O,X,Y,d,N,a} of E){const o0=O[0]+x*X[0]+y*Y[0],o1=O[1]+x*X[1]+y*Y[1],o2=O[2]+x*X[2]+y*Y[2],b=o0*d[0]+o1*d[1]+o2*d[2],q=b*b-a*(o0*o0+o1*o1+o2*o2-1);if(q<0)continue;const Q=sqrt(q);
   for(let g=1;g>-2;g-=2){const z=(g*Q-b)/a;if(z<best)continue;const u=o0+d[0]*z,v=o1+d[1]*z,w=o2+d[2]*z,cut=5-(v>0?7*v*v:0);if(!abd&&(e*u<0||w*R[2]>cut||op&&v>.95-6*max(0,.2-e*u)**2))continue;
    let nx=N[0][0]*u+N[1][0]*v+N[2][0]*w,ny=N[0][1]*u+N[1][1]*v+N[2][1]*w,nz=N[0][2]*u+N[1][2]*v+N[2][2]*w;const l=1/sqrt(nx*nx+ny*ny+nz*nz);nx*=l;ny*=l;nz*=l;best=z;al=max(al,min(1,q*14/a*K));
    if(nz<0){ramp(IN,sm(-1,.2,nx*LX+ny*LY));break}
    const t=(nx*LX+ny*LY+nz*LZ)*.5+.5;
    if(abd){const m=((v*R[1]+30)%8.6+8.6)%8.6;ramp(ABD,t);tint(FOLD,(1-sm(.5,1.4,abs(m-4.3)))*.7);tint(BNC,low(nx,ny,nz)*.6);break}
    let s=0;for(const D of DOT)s=max(s,sm(D[3]-.007,D[3]+.007,u*D[0]+v*D[1]+w*D[2]));
    if(s>.99)ramp(BLK,t);else{ramp(RED,sm(.02,1,t)*.97);if(s){const r=Z[0],g=Z[1],b=Z[2];ramp(BLK,t);tint([r,g,b],1-s)}}
    const li=abs(u*R[0]*C);if(li<4){tint(LIP,(1-sm(.3,1,abs(li-2.5)))*.6*(1-s));tint(SEAM,1-sm(1,1.8,li))} // 가운데 금: 돌아서도 화면에서 같은 굵기
    tint(EDGE,1-sm(.5,1.5,cut-w*R[2]));tint(W,max(gleam(nx,ny,.2,.085)*.92,gleam(nx+.2,ny-.17,.045,.045)*.8)*sm(1.4,2.6,li));tint(BNC,low(nx,ny,nz)*.6);break}}return al},1.2)};
// 잉크만 두른 조각은 굽는 도구가 넣는 빈 여백을 잘라 낸다(빈 화소도 그리는 값이 든다)
const trim=(r,m=9)=>{const q=r.cv.width/r.w,p=round(m*q),o=document.createElement('canvas');o.width=r.cv.width-2*p;o.height=r.cv.height-2*p;o.getContext('2d').drawImage(r.cv,-p,-p);return{cv:o,w:o.width/q,h:o.height/q}};
const YAW=k=>(180-k*18)*RAD,raw=(id,w,h,f)=>spr('lb'+id,()=>bake(w,h,f,OUT,0,0)),lay=(c,r,X=0,Y=0)=>c.drawImage(r.cv,X-r.w/2,Y-r.h/2,r.w,r.h);
const rBody=k=>raw('b'+k,64,54,shell(YAW(k),0,1)),rWing=(k,o)=>raw('e'+k+'_'+o,88,72,shell(YAW(k),o*.17));
// 몸 밑그림: 바깥 빛 테(배·딱지날개를 한 덩어리로) 위에 배. 머리 빛 테는 고개가 따로 움직여서 따로 굽는다
const base=(k,o)=>spr('lbB'+k+'_'+o,()=>{const h=bake(o?84:62,o?66:60,c=>{lay(c,rBody(k));lay(c,rWing(k,o))},OUT,0,3.1),b=bake(64,54,c=>lay(c,rBody(k)),OUT,1.8,0),g=h.cv.getContext('2d'),q=h.cv.width/h.w;g.drawImage(b.cv,(h.w-b.w)/2*q,(h.h-b.h)/2*q,b.w*q,b.h*q);return h});
const halo=()=>spr('lbH',()=>bake(46,44,c=>ov(c,0,0,20.4,19.2,OUT),OUT,0,3.1));
const elytra=(k,o)=>spr('lbE'+k+'_'+o,()=>trim(bake(o?84:62,o?66:60,c=>lay(c,rWing(k,o)),OUT,1.8,0)));
// 머리: 까만 공에 흰 무늬 두 쪽, 큰 눈. k = 고개 방향, m = 표정(0 웃음, 1 '와아', 2 눈 감음)
const head=(k,m)=>spr('lbh'+k+'_'+m,()=>trim(bake(44,42,c=>{if(abs(k)<3&&k%1==0)c.rotate(-k*.026);const h=k*9*RAD,C=cos(h),S=sin(h),R=20.4,Y=19.2;
 paint(c,-22,-20.5,44,41,(x,y,K)=>{const u=x/R,v=y/Y,d=u*u+v*v;if(d>1)return 0;const w=sqrt(1-d),lo=abs(Math.atan2(u*C-w*S,u*S+w*C)/RAD),la=-Math.asin(v)/RAD,t=(u*LX+v*LY+w*LZ)*.5+.5,p=(lo-74+la*.3)/24,r=(la-12)/33,q=sqrt(p*p+r*r);
  if(q<.975)ramp(WH,t+.1);else ramp(HD,t);tint(NK,(1-sm(.02,.1,abs(q-1.03)))*.7);tint(W,gleam(u,v,.17,.07)*.85);tint(VIO,sm(.5,1,1-w)*sm(.2,.9,u*.62+v*.78)*.55);return min(1,(1-d)*10*K)});
 const P=(lo,la)=>[R*sin(lo*RAD+h)*cos(la*RAD),-Y*sin(la*RAD),cos(lo*RAD+h)];
 for(const s of [-1,1]){const [X,y,w]=P(s*36,-22);if(w>.12)ov(c,X,y,4.6*w+.4,2.8,'#ff6f8ecc')}
 for(const s of [-1,1]){const [X,y,w]=P(s*25,1),r=7.1*(.3+.7*w),q=r*.64,i=X+k*.5;if(m>1){ln(c,'#fff2ea',2,X-r*.9,y-.4,X,y+4.4,X+r*.9,y-.4);continue}ov(c,X,y,r+.9,8.9,'#0a0514');ov(c,X,y,r,8,'#fff');ov(c,i,y+.4,q,5.6,'#2a1230');c.save();c.beginPath();c.ellipse(i,y+.4,q,5.6,0,0,TAU);c.clip();ov(c,i,y+4.4,q*.86,3.4,'#b34a30');c.restore();ov(c,i-q*.32,y-2.2,q*.42,1.9,'#fff');ov(c,i+q*.32,y+2.5,q*.2,1,'#ffffffd0')}
 const [X,y,w]=P(0,-24),a=m==1?4.8:3.6,b=m==1?6.4:4;c.beginPath();c.moveTo(X-a*w,y-1.6);c.quadraticCurveTo(X,y+.2,X+a*w,y-1.6);c.quadraticCurveTo(X+a*.9*w,y+b,X,y+b);c.quadraticCurveTo(X-a*.9*w,y+b,X-a*w,y-1.6);c.fillStyle='#8a1a34';c.fill();c.strokeStyle='#ffe9dc';c.lineWidth=.9;c.stroke();ov(c,X,y+b*.7,a*.52*w,b*.26,'#ff8794');
},OUT,1.8,0)));
// 속날개: 얇고 비치는 막이라 잉크 선 없이 가는 갈색 테. 파르르 떠는 세 자세(f)를 미리 굽는다(뒤로 뻗은 두 장 + 잔상 한 장, 뿌리 = 오른쪽 끝)
const film=c=>{const p=()=>{c.beginPath();c.moveTo(-3,0);c.bezierCurveTo(11,-11,35,-14,49,-6);c.bezierCurveTo(56,-1,49,8,33,10.4);c.bezierCurveTo(17,12,5,7,-3,0);c.closePath()};p();c.fillStyle=lg(c,-1,0,53,-4,['#f7b98a','#ffe9cf','#fff6ec','#ffd6e4']);c.fill();c.save();p();c.clip();c.fillStyle=lg(c,0,-12,0,12,['#ffffff90','#ffffff00','#e88f8a50']);c.fillRect(-7,-16,64,32);c.strokeStyle='rgba(190,104,72,.5)';c.lineWidth=.8;for(const [a,b] of [[49,-9],[47,6]]){c.beginPath();c.moveTo(-2,0);c.quadraticCurveTo(23,b*.5,a,b);c.stroke()}c.restore();p();c.strokeStyle='#b8664e';c.lineWidth=1.3;c.stroke()};
const wings=f=>spr('lbw'+f,()=>bake(60,64,c=>{c.translate(28,-14);for(const [r,a,d] of [[.16,.4,-1],[.74,1,1],[.32,1,.8]]){c.save();c.globalAlpha=a;c.scale(-1,1);c.rotate(r+(f-1)*d*.16);film(c);c.restore()}},OUT,0,1.3));
// 처음 몇 장 동안 하나씩 미리 구워 둔다(뛰다가 멈칫하지 않게)
const todo=[];for(const k of [2,-2,1,-1,0])for(const o of abs(k)>1?[2,0]:[0])todo.push(()=>base(k,o),()=>elytra(k,o));for(const k of [3,-3,0,1.5,-1.5])todo.push(()=>head(k,1));todo.push(()=>wings(0),()=>wings(1),()=>wings(2),()=>head(-2,0),()=>head(3,2),()=>head(-3,2),()=>head(2,2),()=>head(-2,2));
let last=0,F=1,ph=0,fl=1,ax=0,av=0,go=0,up=0; // up = 아직 한 번도 안 뛰었다(시작 화면·상점): 날개를 펴고 날아오를 채비
return{boom:['#fff','#ff6a4a','#1d1730','#ff4a3d','#ffd6c8'],draw(c,T,v){const dt=min(.05,max(0,T-last)),sp=abs(v),z0=!v;last=T;if(sp<.004)v=0; // 가만히 있으면 조금도 기울이지 않는다(기운 그림은 그리는 값이 두 배 넘게 든다)

 if(sp>.08)fl=sign(v);F+=cl(fl-F,-dt*11,dt*11);go+=(min(1,sp*1.3)-go)*min(1,dt*12);ph+=dt*(1+sp*33);av+=((v-ax)*190-av*10)*dt;ax+=av*dt;if(go<.005)go=0;if(go>.5)up=0;if(z0){F=fl;go=ax=av=0;up=!todo[0]}
 const M=c.getTransform(),z=Math.hypot(M.a,M.b);c.setTransform(z,0,0,z,M.e,M.f); // 경기장이 기울인 것을 되돌려 발을 땅(y=44)에 붙이고, 몸만 따로 숙인다
 const run=go>.5,k=round(F*2),hk=k*(run?1.5:1),oi=abs(k)>1&&(up||sp>.6||T%5.7<.3&&!run)?2:0,m=!z0&&blink(T)?2:run?1:0,lean=v*.15,bob=-abs(sin(ph))*3*go+sin(T*2.6)*.6*(1-go),q=todo.shift();
 // 달리기: 땅을 딛고 뒤로 미는 동안과 들어서 앞으로 보내는 동안이 다르다
 const foot=o=>{const u=((ph/TAU+o)%1+1)%1,st=u<.42,w=st?u/.42:(u-.42)/.58,x=st?1-2*w:-1+2*sm(0,1,w);return[F*(x*17-1)*go+(1-go)*(o?6.8:-6.8),40.4-(st?0:sin(w*Math.PI)*9*go),(st?max(0,w-.6)*1.7:.68*(1-w)-.6*sin(w*Math.PI)*w)*go*F]},Q=[foot(0),foot(.5)];
 // 앞팔: 우리 쪽 하나만 보인다(반대쪽은 몸에 가린다). 늘 팔꿈치부터 손끝까지 몸 밖에 나와 있고, 달리면 위아래로 젓는다. 아직 안 뛰었으면 번쩍 들고 있다
 const wt=(T+3)%5.7,wv=sm(0,.25,wt)*(1-sm(1.5,1.8,wt)),hi=max(up,wv),a=(.66-1.41*hi+sin(T*2.6)*.06+sin(T*13)*.2*wv)*(1-go)-(.08+.64*cos(ph))*go,b=a*.3+.25,L=21+3*max(go,hi),A=F*20,H1=A+F*cos(a)*L,H2=1+sin(a)*L,R1=[[A,1,A+F*cos(b)*L*.62,1+sin(b)*L*.62,H1,H2,H1,H2,F*a]];
 const ant=[-1,1].map(s=>{const h=(hk*9+s*21)*RAD,X=sin(h)*12;const x=X*1.5+s*7-ax*9+sin(T*4+s)*.8,y=-31+abs(ax)*3;return[X,-14,X*1.1+s*2-ax*2,-25,x,y,x,y,.3]});
 const limbs=(col,w,L,a,b)=>{c.beginPath();for(const q of L){c.moveTo(q[0],q[1]);c.quadraticCurveTo(q[2],q[3],q[4],q[5])}c.strokeStyle=col;c.lineWidth=w;c.stroke();c.beginPath();for(const q of L){const r=q[8];c.moveTo(q[6]+cos(r)*a,q[7]+sin(r)*a);c.ellipse(q[6],q[7],a,b,r,0,TAU)}c.fillStyle=col;c.fill()};
 const leg=Q.map((q,i)=>{const h=i?6:-6;return[h,27+bob,(h+q[0])/2+F*4*go,(27+bob+q[1])/2-1,q[0]-F*.6,q[1]-1,q[0]+F*1.8,q[1]+.8,q[2]]}),legs=(col,w,a,b)=>limbs(col,w,leg,a,b),arms=(col,w,r)=>limbs(col,w,R1,r*1.12,r*.95),ants=(col,w,r)=>limbs(col,w,ant,r*1.15,r*.9);
 const body=f=>{c.save();c.translate(0,bob);c.rotate(lean);f();c.restore()},hd=f=>{c.save();c.translate(F*(3+go*3.4)+sin(T*1.7)*.6*(1-go),-27);c.rotate(v*.04);f();c.restore()};
 legs(OUT,10.6,7.9,5.4);
 body(()=>{arms(OUT,9.4,6);hd(()=>{ants(OUT,8.4,5.8);put(c,halo())});put(c,base(k,oi),0,6)});
 legs(INK,8,6.6,4.1);legs('#54406e',4.4,4.8,2.3);
 body(()=>{arms(INK,6.8,4.7);arms('#6f598e',3.5,3.1);
  if(oi)put(c,wings((T*37|0)%4%3),-F*34,7,0,F,1);
  put(c,elytra(k,oi),0,6);hd(()=>{ants(INK,5.4,4.4);ants('#6b5590',2.4,2.7);put(c,head(hk,m))})});
 q&&q()}}};
