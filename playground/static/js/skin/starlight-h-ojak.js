/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별빛 요격대 배경 '오작교 은하수'(2027-07-26, 칠석): 은하수 강 위에 까치 떼가 날개를 맞대어 놓은 다리. 다리 하나가 아래로 나갈 즈음 위에서는 까치들이 양옆에서 날아와 다음 다리를 놓는다
(()=>{
const {sin,cos,max,min,sqrt,exp,abs,pow,PI,round,floor}=Math,TAU=PI*2,D2=PI/180,W=360,H=640,K=1.7,cl=v=>v<0?0:v>1?1:v,F32=n=>new Float32Array(n);
const rnd=s=>()=>(s=s*16807%2147483647)/2147483647,hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),css=(c,a=1)=>`rgba(${c.map(v=>v|0).join()},${a})`,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const cvs=(w,h,k)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);const x=c.getContext('2d');x.scale(k,k);x.lineCap=x.lineJoin='round';return[c,x]};
// 한 번 찍으면 브라우저가 미뤄 둔 칠하기가 그 자리에서 끝난다(한 장에 몰리지 않게)
const fl=c=>{cvs(1,1,1)[1].drawImage(c,0,0,1,1);return c};
const glow=(x,a,b,r,c,al)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,c);g.addColorStop(.35,c+'70');g.addColorStop(1,c+'00');x.globalAlpha=al;x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2);x.globalAlpha=1};
// 화면 화소에 맞춘 사본을 찍는다(아홉 배쯤 빠르다). 아주 촘촘한 폰은 그냥 그린다
const stamp=(x,o,X,Y,w,h)=>{x.save();x.translate(X,Y);const t=x.getTransform(),s=abs(t.a)+abs(t.b);if(s>2.7)x.drawImage(o.c,0,0,w,h);else{const k=[t.a,t.b,t.c,t.d].map(v=>round(v*500)).join();
 if(o.k!==k){const P=[0,1,2,3].map(i=>[t.a*w*(i&1)+t.c*h*(i>>1),t.b*w*(i&1)+t.d*h*(i>>1)]),q=(f,j)=>f(...P.map(p=>p[j])),a=floor(q(min,0)),b=floor(q(min,1)),[d,g]=cvs(q(max,0)-a+1,q(max,1)-b+1,1);g.imageSmoothingQuality='high';g.setTransform(t.a,t.b,t.c,t.d,-a,-b);g.drawImage(o.c,0,0,w,h);Object.assign(o,{k,d,a,b})}
 const r=s<2?v=>v:round;x.setTransform(1,0,0,1,r(t.e+o.a),r(t.f+o.b));x.drawImage(o.d,0,0)}x.restore()};
/* ── 은하수 강 ── 단계마다 색과 흐르는 쪽이 다르다. 위아래(640)가 이어지고, 옆으로 480 칸마다 같은 강이 또 있다 */
const RV=[{x:-8,m:1,p:[.6,2],c:['#0b1a46','#234c92','#7fa3cf','#e8dccb','#8a5f9c']},{x:372,m:-1,p:[2.2,.4],c:['#0e1444','#39408e','#8a92cc','#e6d4d2','#9c5a90']},{x:-90,m:1,p:[4,1],c:['#06203e','#1b5a7c','#74aebc','#e6dec8','#6a6aa6']}],
 mid=(o,y)=>o.x+o.m*(.75*y+20*sin(y/H*TAU+o.p[0])+11*sin(y/H*TAU*2+o.p[1]));
const field=(r,a,b)=>{const T=Float32Array.from({length:a*b},r);return(u,v)=>{let i=floor(u),j=floor(v);const s=u-i,t=v-j,p=s*s*(3-2*s),q=t*t*(3-2*t);i%=a;if(i<0)i+=a;j%=b;if(j<0)j+=b;const k=i+1<a?i+1:0,l=(j+1<b?j+1:0)*a;j*=a;return(T[j+i]*(1-p)+T[j+k]*p)*(1-q)+(T[l+i]*(1-p)+T[l+k]*p)*q}};
function* river(v,q){const o=RV[v],r=rnd(77+v*31),w=W*q|0,h=H*q|0,[c,x]=cvs(w,h,1),I=x.createImageData(w,h),D=I.data,C=o.c.map(hex),f1=field(r,24,9),f2=field(r,64,16),f3=field(r,97,48),g1=field(r,16,20),g2=field(r,32,40),wa=field(r,12,8);
 for(let Y=0;Y<h;Y++){const py=(Y+.5)/q,ph=py/H*TAU,vy=py/H,cx=mid(o,py),R=60+9*sin(ph*2+1)+7*sin(ph*3+o.p[0]);if(q>.5&&Y%6==5)yield;
  for(let X=0;X<w;X++){let d=((X+.5)/q-cx)*o.m;d-=480*round(d/480);const e=d*.8;if(abs(e)>178)continue;
   const w1=wa(e/70+3,vy*8)-.5,w2=g1(e/36+5,vy*20)-.5,E=e+w1*46+w2*20,n1=f1(E/26+7,vy*9),n2=f2(E/9+w1*3+20,vy*16),n3=f3(E/4+w2*4+40,vy*48),b1=g1(d/34+2,vy*20+3),b2=g2(d/17+9,vy*40+5),fb=b1*.6+b2*.4,
    t=E/R,core=exp(-t*t*1.5),halo=exp(-e*e/(R*R*4)),rid=pow(1-abs(2*n2-1),3)*.7+pow(1-abs(2*n3-1),4)*.5,
    // 먼지 띠: 갈라지며 물살처럼 흐르는 어두운 줄
    la=E+8+26*(n1-.5)+9*sin(ph*3+1),lb=E-24+30*(n1-.5)-9*sin(ph*2),dl=exp(-la*la/(60+260*b1*b1))*cl((b1+n2*.5-.42)*3.2)+exp(-lb*lb/(40+90*b2))*.7*cl((b1-.38)*4)+cl((b2-.6)*3)*core*.4;
   let L=halo*.09+core*(.14+.36*fb*fb+.09*n1)+core*rid*.18*(.35+fb);L*=1-cl(dl*(.55+.6*b2))*.8;
   const warm=cl(core*1.7-.8)*cl(.35+b1),pk=cl((b2-.6)*4)*core*.6*cl(1.4-abs(t)*1.2),k1=cl(L*3.4),k2=cl(L*2.5-.4),z=(Y*w+X)*4;
   for(let j=0;j<3;j++){let a=C[0][j]+(C[1][j]-C[0][j])*k1;a+=(C[2][j]-a)*k2;a+=(C[3][j]-a)*warm*.7*k2;a+=(C[4][j]-a)*pk*.5;D[z+j]=a}D[z+3]=cl(L*2.5)*255}}
 x.putImageData(I,0,0);return c}
// 하늘 한 장: 바탕 → 강 → 별
const paint=(n,v,c)=>{const o=RV[v],r=rnd(5+v);n.globalCompositeOperation='source-over';n.globalAlpha=1;n.fillStyle='#050817';n.fillRect(0,0,W,H);n.imageSmoothingQuality='high';n.drawImage(c,0,0,W,H);n.globalCompositeOperation='lighter';
 for(let j=0;j<2600;j++){const y=r()*H,X=mid(o,y)+(r()+r()+r()+r()-2)*104*o.m,z=r()<.04?1.3:.7;n.globalAlpha=.08+r()*r()*.62;n.fillStyle=['#dbe6ff','#ffffff','#ffeed6','#bcd2ff'][r()*4|0];for(let q=X-480;q<W+9;q+=480)if(q>-9)n.fillRect(q,y,z,z)}
 for(let j=0;j<380;j++){n.globalAlpha=.1+r()*.45;n.fillStyle=r()<.4?'#c4d4ff':'#fff';const z=r()<.06?1.4:.7;n.fillRect(r()*W,r()*H,z,z)}n.globalAlpha=1;n.globalCompositeOperation='source-over'};
/* ── 까치 ── 깃털을 한 장씩 입체로 놓고 비춰 그린다. s=1cm 의 크기, p 날갯짓 0~1, el 보는 높이(90 이면 바로 위), am 날갯짓 크기 */
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(a=>a/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],ad=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],
 [BK,BL,VI,GR,WH,WS]=['#0a0f1e','#1b4a86','#2f3a80','#17505e','#d3deef','#7f90b4'].map(hex),TT=[0,.12,.35,.62,.82,.93,.985,1],HW=[.5,.72,.95,1,.93,.72,.4,0];
const mag=(x,s,{p=0,el=42,roll=0,yaw=0,am=1,turn=0,fan=1,fo=0,ht=0})=>{const th=p*TAU,e=el*D2,ro=roll*D2,ya=yaw*D2,
 pj=([a,b,c])=>{[a,c]=[a*cos(ro)+c*sin(ro),c*cos(ro)-a*sin(ro)];[a,b]=[a*cos(ya)-b*sin(ya),a*sin(ya)+b*cos(ya)];return[a*s,-(b*sin(e)+c*cos(e))*s]},
 path=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath()},
 feather=(R,d,L,w,n,col,{bend=.05,vane,side,ed,ea}={})=>{const sd=nrm(crs(d,n)),out=(a,b,t0,t1)=>{const l=[],r=[];TT.forEach((t,i)=>{const T=t0+(t1-t0)*t,p=ad(ad(R,d,L*T),n,-bend*L*T*T);l.push(pj(ad(p,sd,w*HW[i]*a)));r.unshift(pj(ad(p,sd,w*HW[i]*b)))});return[...l,...r]};
  path(out(-1,1,0,1));x.fillStyle=col.map?css(col):col;x.fill();if(vane){path(out(side>0?-.7:-1,side>0?1:.7,.03,.84));x.fillStyle=css(vane);x.fill()}if(ed){x.strokeStyle=css(ed,ea);x.lineWidth=s*.16;x.stroke()}},
 wing=k=>{const a=(9+ht+34*am*cos(th))*D2,b=a+22*am*sin(th)*D2,f=am*max(0,-sin(th))+fo,s1=(12-10*f)*D2,s2=(-4-34*f)*D2,S=[k*2.6,4.6,1.4],ar=[k*cos(a)*cos(s1),sin(s1),sin(a)],W=ad(S,ar,10.2-1.6*f),hd=[k*cos(b)*cos(s2),sin(s2),sin(b)],bk=nrm([0,-1,-.12]),
   up=v=>v[2]<0?v.map(q=>-q):v,N1=up(nrm(crs(bk,ar))),N2=up(nrm(crs(bk,hd))),li=n=>.62+.5*max(0,n[0]*-.35+n[1]*.25+n[2]*.8),ws=ad(W,S,-1),F=[];
  for(let i=9;i>=0;i--){const q=(20+76*i/9)*(1-.5*f)*D2;F.push([ad(W,hd,i/9*5.6),nrm(ad(bk.map(v=>v*cos(q)),hd,sin(q))),[11.4,12,12.6,13.2,13.8,14,13.6,12.4,10.4,7.6][i],N2,1,i])}
  for(let i=8;i>=0;i--){const q=(2+17*i/8)*D2;F.push([ad(S,ws,.12+.88*i/8),nrm(ad(bk.map(v=>v*cos(q)),ar,sin(q))),10.2+.5*sin(i),N1,0,i])}
  for(const [R,d,L,n,pr,i] of F){const l=li(n);pr?feather(R,d,L,1.5,n,BK.map(v=>v*l),{vane:WH.map(v=>v*l*.95),side:k,bend:.07}):feather(R,d,L,1.5,n,mix(mix(BL,VI,i/8),BK,.5).map(v=>v*l*1.15),{ed:BK,ea:.8})}
  for(const [q,m] of [[.46,1],[.27,1.25]])for(const [R,d,,n,pr] of F)feather(ad(R,d,-.4),d,(pr?9.2:10.2)*q,1.42,n,mix(BK,BL,q>.4?.42:.16).map(v=>v*li(n)*m),{ed:[120,150,200],ea:.12});
  // 날개 앞쪽 가장자리와 그 위의 빛
  const E=[S,ad(S,ws,.5),W,ad(W,hd,3.4),ad(W,hd,6.4)].map(pj);for(const [c,w,o] of [[css(BK.map(v=>v*1.3)),2.1,0],['rgba(150,182,230,.42)',.5,.8]]){x.strokeStyle=c;x.lineWidth=s*w;x.beginPath();x.moveTo(E[0][0],E[0][1]-s*o);x.quadraticCurveTo(E[1][0],E[1][1]-s*o,E[2][0],E[2][1]-s*o);x.quadraticCurveTo(E[3][0],E[3][1]-s*o,E[4][0],E[4][1]-s*o*.6);x.stroke()}};
 // 꼬리: 가운데가 가장 길다. 초록 → 자줏빛 → 검정으로 바뀌는 윤
 {const a=pj([0,-8,0]),b=pj([0,-33,-1.5]),g=k=>{const g=x.createLinearGradient(...a,...b);[[0,BK],[.3,mix(BK,GR,.5*k)],[.6,mix(BK,GR,.85*k)],[.8,mix(BK,VI,.9*k)],[.93,BK]].forEach(([t,c])=>g.addColorStop(t,css(c)));return g};for(let i=5;i>=0;i--)for(const k of [-1,1]){const q=k*(.8+i*1.9)*fan*D2;feather([k*.35,-7.4,.2],nrm([sin(q),-cos(q),-.06]),[27,25,21.6,18,14.6,11.6][i],1.3,[0,0,1],g(1-i*.09),{ed:BK,ea:.9})}}
 wing(-1);wing(1);
 // 몸: 머리에서 허리까지 한 덩이. 어깨에 흰 깃이 V 자로
 const bl=(P,c0,c1)=>{const L=[],R=[];for(const [y,w,z] of P){L.push(pj([-w,y,z]));R.push(pj([w,y,z]))}x.beginPath();const cr=A=>{for(let i=1;i<A.length-1;i++)x.quadraticCurveTo(...A[i],(A[i][0]+A[i+1][0])/2,(A[i][1]+A[i+1][1])/2);x.lineTo(...A[A.length-1])};x.moveTo(...L[0]);cr(L);x.lineTo(...R[R.length-1]);cr(R.reverse());x.closePath();const a=pj([-2.6,2,3]),b=pj([3,1,1]),g=x.createLinearGradient(...a,...b);g.addColorStop(0,c0);g.addColorStop(.7,c1);x.fillStyle=g;x.fill()};
 bl([[-9.6,1,.6],[-7,2.3,.9],[-3,3,1],[2,2.6,1]],'#5f6d8c','#1a2238');
 for(const k of [-1,1])for(let i=0;i<3;i++){const q=k*(5-i*7)*D2;feather([k*(3.5-i*.5),3.6-i*1.6,2.3],nrm([sin(q),-cos(q),0]),7.4-i*.9,.6,[0,0,1],mix(WH,WS,.55+i*.4),{bend:.1})}
 bl([[-2.6,.6,2],[0,2.1,2.4],[4,2.75,2.6],[7.4,2.3,2.7],[9.6,2.35,2.9],[11.6,2,2.8],[13,.9,2.3],[13.3,.2,2.2]],'#33415f','#0b1120');
 const t=turn,a=pj([t*1.2-.8,12.3,2.3]),b=pj([t*1.2+.8,12.3,2.3]),c=pj([t*2.4,16.6,1.3]);x.fillStyle='#0d101b';x.beginPath();x.moveTo(...a);x.quadraticCurveTo((a[0]*1.2+c[0])/2.2,(a[1]+c[1])/2,...c);x.quadraticCurveTo((b[0]*1.2+c[0])/2.2,(b[1]+c[1])/2,...b);x.fill()};
// 까치 그림 한 장(62cm 칸) + 옅은 빛 테. 자세마다 비어 있는 가장자리(b: 왼쪽, 오른쪽, 위)는 잘라 칠하는 넓이를 줄인다
const pic=(k,o)=>{const Z=62,[a,x]=cvs(Z,Z,k);x.translate(Z/2,Z/2+(o.am<1?3:-6));mag(x,1,o);const w=a.width,sil=col=>{const [t,y]=cvs(w,w,1);y.drawImage(a,0,0);y.globalCompositeOperation='source-in';y.fillStyle=col;y.fillRect(0,0,w,w);return t},[c,z]=cvs(w,w,1),m=max(.6,k*.3),ring=(t,m,al,dy)=>{z.globalAlpha=al;for(let i=0;i<8;i++)z.drawImage(t,cos(i*PI/4)*m,sin(i*PI/4)*m+dy)},dk=sil('#02040c');
 ring(dk,m*4,.07,m*3);ring(dk,m*2.4,.1,m*2);ring(sil('#8fb0e6'),m,.3,-m*.4);z.globalAlpha=1;z.drawImage(a,0,0);const [l,R,T]=o.b,[d,y]=cvs((R-l)*w,(1-T)*w,1);y.drawImage(c,-round(l*w),-round(T*w));return{c:fl(d),x:round(l*w)/w-.5,y:round(T*w)/w-.5,w:d.width/w,h:d.height/w}},ink=(g,o,z,d=0)=>g.drawImage(o.c,o.x*z,(o.y-d)*z,o.w*z,o.h*z);
// 앉은 까치 다섯: 펼친 날개, 고개 돌리고 기운 둘, 접은 날개, 막 내려앉아 치켜든 날개
const FN=8,VN=5,PO=[{b:[0,.99,.3],turn:0,ht:4},{b:[.01,.97,.3],turn:-1.4,roll:10,yaw:14},{b:[.03,.95,.23],turn:1.3,roll:-12,yaw:-17,ht:18},{b:[.22,.8,.32],turn:-1,fo:1.5,yaw:9,am:.14,fan:.5,ht:-5},{b:[.09,.8,.3],turn:1.2,fo:.75,yaw:-21,roll:-7,am:.32,fan:1.6,ht:24}],B={v:[],f:[],fly:[],m:[],w:[]};
/* ── 다리 ── 왼쪽 아래(가깝고 큼)에서 오른쪽 위(멀고 작음)로 넘어가는 무지개다리. 까치마다 날갯짓이 어긋난 FN 장을 돌려 본다 */
const BH=400,CV=[[-140,96],[-104,-40],[10,-130],[146,-40]],bz=(u,f)=>{const v=1-u,k=f?[-3*v*v,3*v*v-6*v*u,6*v*u-3*u*u,3*u*u]:[v*v*v,3*v*v*u,3*v*u*u,u*u*u];return[0,1].map(i=>k.reduce((a,q,j)=>a+q*CV[j][i],0))},sz=u=>1.72-1*pow(cl(u),.75);
// 자세마다 한 장, 만난 두 사람까지만 먼저 구워 멈춘 다리부터 세우고(B.t), 날갯짓과 걷는 장면은 그 뒤에 채운다
const vf=(q,f)=>B.v[q.v*FN+(q.o+f)%FN]||B.v[q.v*FN];
function* build(){const fly=i=>B.fly[i]=pic(2,{b:[.01,.99,.13],p:i/FN,el:72,am:1}),duo=i=>{const a=i/6*TAU,q=i>5?.62:sin(a);B.m[i]=fig(x=>him(x,q,i>5?0:cos(a)),9);B.w[i]=fig(x=>her(x,i>5?-.3:q),17)};for(let v=0;v<VN;v++){B.v[v*FN]=pic(2.6,{p:0,el:46,am:.42,...PO[v]});yield}fly(0);yield;
 const r=rnd(11),L=[],RW=3;let n=0;for(let j=0;j<RW;j++){let u=(j%2)*.06;while(u<1){const s=sz(u),a=bz(u),d=bz(u,1),l=Math.hypot(...d),nx=d[1]/l*.55,ny=-d[0]/l*.55-.45,o=(1-j)*19*s;L.push({j,u,x:a[0]+nx*o+(r()-.5)*4*s,y:a[1]+ny*o+(r()-.5)*4*s,s:s*(.9+r()*.2),a:Math.atan2(d[1],d[0])*.62+(r()-.5)*.42,v:(n=(n+1+r()*(VN-1)|0)%VN),o:r()*FN|0,l:150-240*abs(2*u-1.08)+r()*34,r:r()});u+=30*s*(.9+r()*.2)/l}}
 L.sort((a,b)=>a.j-b.j||b.u-a.u);
 // 먼 쪽에서 가까운 쪽으로 다섯 묶음으로 굽는다(빈 자리를 안 그리고, 다 앉은 묶음부터 한 장으로 찍으려고). 뒷줄은 어둡게
 const comp=([,a,b,w,h,l],f)=>{const [c,g]=cvs(w,h,2);g.imageSmoothingQuality='high';g.translate(-a,-b);let j=0;for(const q of l){for(;j<q.j;j++){g.globalCompositeOperation='source-atop';g.globalAlpha=.16;g.fillStyle='#050a1c';g.fillRect(a,b,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
   g.save();g.translate(q.x,q.y);g.rotate(q.a);ink(g,vf(q,f),62*q.s,.05);g.restore()}return{c:fl(c)}};
 for(const k of [0,1,2,3,4]){const l=L.filter(q=>(4.99-q.u*5|0)===k);let a=999,b=999,e=-999,h=-999;for(const q of l){const z=30*q.s;a=min(a,q.x-z);e=max(e,q.x+z);b=min(b,q.y-z*1.05);h=max(h,q.y+z)}const G=[0,a,b,e-a,h-b,l,max(...l.map(q=>q.l))];G[0]=[comp(G,0)];B.f.push(G);yield}
 B.ox=star(OX,'#ffeed6',126,90);B.lo=star(LO,'#a9c8ff',120,112);B.al=sun('#fff6ea','#c3cbe0',11);B.ve=sun('#d8e8ff','#5f93ff',7);const [gc,gx]=cvs(80,80,1);glow(gx,40,40,40,'#ffe6c0',1);B.gl={c:gc};yield;duo(6);yield;B.t=performance.now();yield;
 for(let v=0;v<VN;v++)for(let i=1;i<FN;i++){B.v[v*FN+i]=v>2&&i%2?B.v[v*FN+i-1]:pic(2.6,{p:i/FN,el:46,am:.42,...PO[v]});yield}
 for(let i=1;i<FN;i++){fly(i);yield}for(let i=0;i<6;i++){duo(i);yield}for(const G of B.f){const F=[];for(let f=0;f<FN;f++){F.push(comp(G,f));yield}G[0]=F}}
// 별자리: 견우의 소, 직녀의 베틀. [점들], [이은 줄]
const OX=[[[50,2],[40,-16],[52,-34],[29,-37],[12,-23],[-20,-17],[-45,-14],[-56,4],[-53,22],[-37,9],[8,11],[25,6],[13,36],[24,37],[-41,36],[-30,37]],[[0,1,4,5,6,9,10,11,0],[2,1,3],[6,7,8],[11,13],[10,12],[9,14],[9,15]]],
 // 베틀의 북: 양 끝이 뾰족한 배 모양, 속의 실꾸리, 뒤로 풀려 나가는 실
 LO=[[[-50,-14],[-22,-25],[12,-27],[46,-17],[14,-9],[-20,-8],[-13,-17],[9,-18],[57,-2],[51,14],[34,20],[18,13]],[[0,1,2,3,4,5,0],[6,7],[3,8,9,10,11]],[[[-9,-22],[-10,-12]],[[-3,-22],[-4,-13]],[[3,-23],[2,-13]]]],
 sun=(a,b,sd)=>{const Z=110,[c,x]=cvs(Z,Z,2);x.translate(Z/2,Z/2);x.globalCompositeOperation='lighter';glow(x,0,0,54,b,.26);glow(x,0,0,21,a,.6);const r=rnd(sd);for(let i=0;i<8;i++){const l=i%2?15:44-(i%4?14:0),q=i*PI/4+.12,g=x.createLinearGradient(0,0,cos(q)*l,sin(q)*l);g.addColorStop(0,a);g.addColorStop(1,b+'00');x.fillStyle=g;x.globalAlpha=i%2?.4:.6;x.beginPath();x.moveTo(-sin(q)*1.1,cos(q)*1.1);x.lineTo(cos(q)*l,sin(q)*l);x.lineTo(sin(q)*1.1,-cos(q)*1.1);x.fill()}glow(x,0,0,7,'#ffffff',.95);x.globalAlpha=1;x.globalCompositeOperation='source-over';return{c,w:Z,h:Z}},
 star=([P,S,Q=[]],col,w,h)=>{const [c,x]=cvs(w,h,2),r=rnd(3);x.translate(w/2,h/2+2);x.strokeStyle=col;x.lineWidth=.7;x.globalAlpha=.3;for(const l of S){x.beginPath();for(let i=1;i<l.length;i++){const a=P[l[i-1]],b=P[l[i]],d=Math.hypot(b[0]-a[0],b[1]-a[1]),q=3/d;x.moveTo(a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q);x.lineTo(b[0]-(b[0]-a[0])*q,b[1]-(b[1]-a[1])*q)}x.stroke()}
  x.lineWidth=.45;x.globalAlpha=.18;for(const l of Q)x.beginPath(),x.moveTo(...l[0]),x.lineTo(...l[1]),x.stroke();
  for(const [a,b] of P){const z=.7+r()*.9;glow(x,a,b,z*4,col,.38);x.globalAlpha=.68;x.fillStyle='#fff';x.beginPath();x.arc(a,b,z*.7,0,TAU);x.fill()}return{c,w,h}};
/* ── 견우와 직녀 ── 한복 입은 두 사람. 선 자리는 (0,36), 키 90. q 걸음(치마 흔들림) -1~1, u 드는 발 */
const lin=(x,a,b,c,d,s)=>{const g=x.createLinearGradient(a,b,c,d);s.forEach((q,i)=>g.addColorStop(i/(s.length-1),q));return g},go=(x,P)=>{x.beginPath();x.moveTo(...P[0]);for(const q of P.slice(1))q[2]===undefined?x.lineTo(...q):q[4]===undefined?x.quadraticCurveTo(...q):x.bezierCurveTo(...q)},
 sh=(x,f,...P)=>{go(x,P);x.closePath();x.fillStyle=f;x.fill()},ln=(x,c,w,a,...P)=>{go(x,P);x.strokeStyle=c;x.lineWidth=w;x.globalAlpha=a;x.stroke();x.globalAlpha=1},HA='#121a3c',RD='#a34a63',NV='#46609e',tilt=(x,a)=>{x.translate(0,-11);x.rotate(a);x.translate(0,11)},
 // 달빛 입체: 조금 옮긴 그림을 빼면 가장자리 띠가 남는다. 왼쪽 위는 밝게, 오른쪽 아래는 어둡게
 fig=(f,r)=>{const [c,x]=cvs(70,110,3),w=c.width,h=c.height,eg=(col,d,e)=>{const [t,y]=cvs(w,h,1);y.drawImage(c,0,0);y.globalCompositeOperation='destination-out';y.drawImage(c,d,e);y.globalCompositeOperation='source-in';y.fillStyle=col;y.fillRect(0,0,w,h);return t};
  x.translate(35,64);x.save();f(x);x.restore();const S=[3,7,12,18,26].map(k=>eg('#0b1338',-k,-k*.45)),R=eg('#e6efff',2.4,3),[o,z]=cvs(70,110,3);
  x.globalCompositeOperation='source-atop';x.fillStyle=lin(x,0,-30,0,38,['#0b133800','#0b133818','#0b133888']);x.fillRect(-35,-64,70,110);x.setTransform(1,0,0,1,0,0);x.globalAlpha=.17;for(const s of S)x.drawImage(s,0,80,w,h-80,0,80,w,h-80);x.globalAlpha=.62;x.drawImage(R,0,0);
  z.translate(35,64);glow(z,0,-8,34,'#b9cdf8',.3);z.fillStyle='#02040e';z.globalAlpha=.17;for(let i=1;i<6;i++){z.beginPath();z.ellipse(1,36,r*(.4+i*.16),.8+i,0,0,TAU);z.fill()}z.setTransform(1,0,0,1,0,0);z.globalAlpha=1;z.drawImage(c,0,0);return fl(o)},
 her=(x,w)=>{tilt(x,-.045);ln(x,HA,4.4,1,[5,-41],[13,-36,11,-26,15+w*1.5,-17]);ln(x,RD,2.2,.95,[15+w*1.5,-17],[17+w*2,-12,15+w*3,-6]);ln(x,RD,1.6,.8,[15+w*1.5,-17],[20+w*2,-13,20+w*3,-8]);
  // 뒤쪽 소매
  sh(x,lin(x,-20,-34,2,-24,['#b9bddc','#8f94c0','#6c70a4']),[1,-36],[-7,-37.6,-13,-36.6,-18.6,-33.4],[-19,-31,-18,-29.6],[-10,-26,-4,-27,3,-29]);
  sh(x,lin(x,-8,-26,8,40,['#d9d3ef','#b3a3d6','#8268ae','#4d3f86']),[-6.4,-25],[-10,-8,-17,14,-22+w,35],[-17,37.6,-13+w,36.4],[-8,39.6,-4+w*1.3,37.8],[2,40.6,7+w*1.6,38],[13,40.6,17+w*2,37],[23,38,27+w*2.4,33.6],[19,12,12,-10,6.8,-25]);
  for(const [a,b,c,d] of [[-4.4,-8.6,-13,36],[-1.4,-3,-4,37],[1.4,4,7,37.4],[4.2,11,17,36.4]]){ln(x,'#3c2f74',1.9,.34,[a,-24],[b+.8,4,c+w*1.5+1,d]);ln(x,'#efe6ff',.7,.42,[a-1,-24],[b-1.2,4,c+w*1.5-1.4,d-1])}
  sh(x,lin(x,-12,-38,8,-20,['#f1f4ff','#cfd6f0','#8f97c8']),[-2.2,-37.6],[-7,-36,-7.6,-30,-7,-24.4],[0,-22.6,7.2,-24.6],[8.2,-32,5.6,-37],[1.6,-39,-2.2,-37.6]);
  sh(x,lin(x,-16,-36,-6,-21,['#f4f6ff','#ccd3f0','#8089c0']),[2,-36.4],[-6,-36,-12,-34,-18.6,-31.4],[-19.8,-29,-18.4,-26.4],[-13,-19.6,-4,-22,3.6,-28.2]);ln(x,'#5c659f',1,.5,[2.4,-29.4],[-4,-27.4,-8,-27,-12,-28]);ln(x,'#c78ea6',1,.8,[-18.9,-31],[-19.6,-29,-18.4,-26.8]);sh(x,'#dcc3bd',[-18.8,-31],[-22.4,-31.2,-23,-29.2],[-21,-27.2,-18.8,-27.8]);
  for(const a of [-3,1.8])ln(x,'#ffffff',1.1,1,[a,-37.7],[-1.4,-33.5]);ln(x,RD,1.3,.95,[-1.6,-32.6],[-4,-24,-2+w,-14]);ln(x,RD,1.1,.85,[-1.6,-32.6],[1,-26,.4+w,-18]);
  sh(x,'#dcc3bd',[-5,-46.6],[-6,-43.6,-5,-41],[-3.6,-38.2,-.6,-38.2],[3,-39,3.6,-43],[1,-49,-5,-46.6]);sh(x,HA,[-4.8,-45.8],[-3,-45.2,-.2,-46.4],[1.2,-43,2.2,-40],[6.8,-40,6.4,-45.4],[5,-52,-1,-51.4],[-5.2,-50,-4.8,-45.8]);ln(x,'#6a84c4',.8,.7,[-3.2,-49.6],[0,-51.2,4,-48.6])},
 him=(x,q,u)=>{for(const [k,c,t] of [[-1,['#767a90','#5b607c','#3b4162'],'#2c3150'],[1,['#cfcdc8','#a5a7b4','#676e90'],'#6d6a76']]){const f=q*k*9,g=f*1.2,l=max(0,u*k)*4;sh(x,t,[-2.6+g,28.6-l],[-2.4+g,34.6-l,1+g,34.8-l],[6+g,35.6-l,8+g,33.4-l],[6+g,30.6-l,2.6+g,28-l]);sh(x,lin(x,-6,-8,4+f,32,c),[-5.6,-13],[-8+f*.2,0,-7.4+f*.8,15,-2.5+g,28.4-l],[g,30-l,2.5+g,28.2-l],[7.6+f*.9,16,7+f*.3,1,5.6,-13]);ln(x,'#454e80',1.2,.9,[-2.3+g,28-l],[2.4+g,27.8-l]);ln(x,'#4a4f70',1.3,.3,[1,-8],[1.5+f*.6,8,.6+g,25-l])}
  tilt(x,.1);// 뒤쪽 팔
  sh(x,lin(x,0,-36,18,-26,['#9a9cab','#7c8098','#5a6084']),[-1,-36],[7,-37.4,13,-35.6,18.8,-32.6],[19.6,-30.6,18.6,-29],[11,-25,4,-26,-2,-28]);
  sh(x,lin(x,-7,-38,8,-8,['#e9e6de','#c0bfc4','#777d9c']),[-1.8,-37.4],[-8.4,-36,-8,-24,-11,-9.4],[-4,-5.6,2,-7],[6,-7.4,8.4,-10.6],[8.6,-26,6.6,-36],[3,-38.4,-1.8,-37.4]);ln(x,'#5a6084',1.4,.35,[-3,-30],[-4.6,-20,-6,-9]);ln(x,NV,1.9,.95,[-8.6,-17.4],[0,-14.6,8.2,-17.4]);ln(x,NV,1.2,.9,[4,-16],[5,-11,3+q,-5]);ln(x,NV,1.1,.8,[4,-16],[7.6,-12,6.6+q,-7]);
  sh(x,lin(x,2,-36,10,-22,['#eeebe2','#c4c3c8','#7b80a0']),[-3,-35.4],[5,-35.8,12,-33.6,18.6,-30.4],[19.9,-28.4,18.7,-26],[12,-19.8,3,-22,-4.6,-27.4]);ln(x,'#5a6084',1,.45,[-3,-28.6],[4,-26,8,-26,12,-27.4]);sh(x,'#c3a294',[18.8,-29.8],[22.6,-30,23,-28],[21,-26,18.8,-26.8]);for(const a of [3.6,-1.4])ln(x,'#ffffff',1.1,.9,[a,-37.2],[2,-32]);
  sh(x,'#c3a294',[5,-46.4],[6.4,-43.4,5.2,-40.6],[3.4,-37.6,.4,-37.8],[-3.4,-39,-3.6,-43],[-1,-49,5,-46.4]);sh(x,HA,[5,-45.8],[2,-45.4,-.2,-45],[-1.2,-42,-2.4,-39.4],[-6.6,-41,-5.8,-46],[-3,-51.2,1.4,-50.8],[5.2,-49.4,5,-45.8]);sh(x,HA,[-2.4,-50],[-3.2,-55,.2,-55.2],[3.2,-55,1.6,-50]);ln(x,'#cfccc6',1,.95,[5.2,-47],[0,-47.6,-5.4,-45]);ln(x,'#cfccc6',.9,.8,[-5.4,-45],[-9,-44.4,-11-q,-40.6]);ln(x,'#6a84c4',.8,.6,[-3.4,-49.4],[0,-51,3.6,-49.8])};
// 다리에 앉는 까치 하나: 가까운 물가 쪽 밖에서 휘어 날아와(f 0~1) 제자리에 내려앉는다
const spr=(x,c,a,b,z,r,al,d)=>{x.save();x.globalAlpha=al;x.translate(a,b);x.rotate(r);ink(x,c,z,d);x.restore()},
 bird=(x,q,f,t,al)=>{if(f<=0)return;const z=62*q.s,c=vf(q,t*9|0);if(f>=1)return spr(x,c,q.x,q.y,z,q.a,al,.05);
  const a=q.x+(q.u<.54?-1:1)*(200+q.r*130),b=q.y+90-q.r*260,at=f=>{const e=1-(1-f)**1.7;return[a+(q.x-a)*e,b+(q.y-b)*e-sin(f*PI)*(26+q.r*40)]},p=at(f),n=at(f+.01),h=Math.atan2(n[0]-p[0],p[1]-n[1]),k=cl(f*3.6-2.6),w=k*k*(3-2*k),r=h+(q.a-h)*w;
  if(w<1)spr(x,B.fly[(t*15+q.o|0)%FN]||B.fly[0],p[0],p[1],z,r,al*(1-w));if(w)spr(x,c,p[0],p[1],z,r,al*w,.05)};
// 나는 까치의 길: 처음 x,y → 끝 x,y, 휘는 폭, 걸리는 초, 어긋남, 크기
const FL=[[-40,600,400,90,-50,17,3,.74],[400,470,40,-50,46,19,11,.6],[-40,330,390,-30,-40,23,2,.52]];
(window.NRS=window.NRS||{})['starlight-h-ojak']=A=>{const jobs=[],now=()=>(((A.G||{}).stage||1)-1)%3;let last=0,bg=0,rest=0,q0;
 return{neb:['#050817',[['#0b1a46','#050817','#0b1a46','#050817'],['#0e1444','#050817','#0e1444','#050817'],['#06203e','#050817','#06203e','#050817']],['#c4d4ff55','#d6e2ff99','#f2f6ffee']],
 sky(n,w,h,v){v%=3;let g=river(v,.16),c;while(!(c=g.next()).done);paint(n,v,c.value);jobs.push({n,v,g:river(v,1)})},dust:'#a9bde6',
 over(x,t){// 지금 하늘부터 또렷하게 하고(짧다) 멈춘 다리, 날갯짓 차례로 굽는다(무거운 걸음은 한 장에 하나). 폰이면 다른 단계는 12초 뒤에
  const p=performance.now(),v=now(),hot=jobs.find(j=>!j.c&&j.v===v)||(!B.t&&(bg=bg||{g:build()})),q=hot||(!B.ok&&bg)||((t>12||x.canvas.width>x.canvas.height)&&jobs.find(j=>!j.c)),lim=!last?0:hot?max(7,min(26,(p-last)/4)):3;last=p;
  if(rest)rest--;else if(q&&lim){let r;if(q.r){const [c,y]=cvs(W,H,K);paint(y,q.v,q.r);q.c=c;q.t=p;rest=1}else{do r=q.g.next();while(!r.done&&performance.now()-p<lim);if(r.done){rest=1;if(q===bg)B.ok=1;else q.r=r.value}}}
  for(let i=jobs.length;i-->0;){const j=jobs[i],on=j.v===v,a=on?cl((p-j.t)/700):1;if(!j.c)continue;j.n.globalAlpha=a;j.n.drawImage(j.c,0,0,W,H);j.n.globalAlpha=1;if(a<1)continue;jobs.splice(i,1);const c=A.SP.scn;if(c&&!on)c.neb[3+j.v]=c.neb[0]}
  // 다리는 게임 시간으로 .45초 동안 스며든다(그리다 멈칫해도 한꺼번에 나타나지 않게). 다 스민 뒤로는 새 판에서도 처음부터 있다
  const fa=B.t?cl((t-(q0=q0??t))/.45):0;if(fa==1)q0=-9;if(!fa)return;
  // 하늘과 같이 흐르는 다리(하늘 한 바퀴에 한 번). 두 끝에 견우성과 직녀성
  const G=A.G,Y=(t*12)%H,X=-(G.px-180)*.15,o=RV[v],by=[248,285,328][v],m=o.m,rt=x.getTransform().b;// rt: 판을 눕힌 '큰 화면'. 다리와 사람은 바로 세운다
  for(const y of [Y+by,Y+by-H])if(y>-BH&&y<H+BH/2+40){x.save();x.translate(mid(o,by)*7/6-30+X,y);if(rt)x.rotate(-PI/2);x.scale(rt?-m:m,1);
   x.globalAlpha=fa;stamp(x,B.ox,-170,141,126,90);stamp(x,B.lo,47,-232,120,112);x.globalAlpha=(.86+.12*sin(t*2.1))*fa;stamp(x,B.al,-205,61,110,110);x.globalAlpha=(.86+.12*sin(t*2.7+2))*fa;stamp(x,B.ve,106,-80,92,92);x.globalAlpha=fa;
   for(const [F,a,b,w,h,l,m] of B.f){if(y<m+9)for(const q of l)bird(x,q,(y-q.l)/34+1,t,fa);if(y>m){x.globalAlpha=fa*min(1,(y-m)/9);stamp(x,F[(t*9|0)%F.length],a,b,w,h);x.globalAlpha=fa}}
   // 앞 다리의 두 사람이 화면을 나가면 두 별이 번쩍이며 두 사람이 나타나, 걸어와서 다리가 화면 가운데일 때 만난다
   const w=cl((y-122)/123),on=cl((y-112)/20)*fa,e=w<1,fr=e?(t*7|0)%6:6,put=(c,u)=>{const [a,b]=bz(u),k=sz(u)*.66;if(on)x.drawImage(c,a-35*k,b-100*k+(e?abs(sin(t*3.7))*1.2:sin(t*2)*.5),70*k,110*k)};if(on>0&&y<170)for(const [a,b] of [[-190,76],[112,-74]]){x.globalAlpha=sin(cl((y-112)/50)*PI)*fa;stamp(x,B.gl,a,b,80,80)}x.globalAlpha=on;put(B.w[fr]||B.w[6],.97-w*.217);put(B.m[fr]||B.m[6],.04+w*.651);if(!e){x.globalAlpha=(.36+.08*sin(t*1.7))*cl((y-245)/8)*fa;stamp(x,B.gl,-2,-129,80,80)}x.restore()}
  // 강물 따라 흐르는 반짝임
  const ny=(t*12)%H;x.fillStyle='#eaf2ff';for(let i=0;i<16;i++){const y=(i*173.3+t*(7+i%5))%H,e=((i*97)%120-60)*o.m+6*sin(t*.5+i),X2=mid(o,y)+e,tw=sin(t*(1.3+i%4*.4)+i*2);if(tw<0)continue;for(let q=X2-480;q<W+40;q+=480){const a=q*7/6-30+X;if(a<-4||a>W+4)continue;x.globalAlpha=tw*.5;x.fillRect(a,(y+ny)%H,1.3,1.3)}}
  // 둘레를 나는 까치 셋: 몇 번 치고 미끄러진다
  FL.forEach(([x0,y0,x1,y1,b,T,of,k],i)=>{const q=(t+of)/T,c=floor(q),u=(q-c)*1.35,mr=c%2?-1:1;if(u>1)return;const pt=u=>[180+mr*(x0+(x1-x0)*u-180+b*sin(u*PI)),y0+(y1-y0)*u-b*.5*sin(u*PI)],p=pt(u),n=pt(u+.01),f=(t*1.1+i*.9)%2.7,ph=.25+min(f,1.5625)*3.2;x.save();x.globalAlpha=.92*fa;x.translate(...p);x.rotate(Math.atan2(n[0]-p[0],p[1]-n[1]));const z=62*k;ink(x,B.fly[(ph*FN|0)%FN]||B.fly[0],z);x.restore()});x.globalAlpha=1
 },
 deb:[['#0c1222','#d3deee',.5],['#0c1222','#2c5a94',0],['#8d9cba','#dfe7f4',1],['#0c1222','#d3deee',.2]].map(([a,b,k],i)=>x=>{
  // 까치 깃털: 휜 깃대, 갈라진 깃, 솜털
  x.rotate(.7+i);x.scale(1,k==1?1.25:1);const g=x.createLinearGradient(-9,0,9,0);g.addColorStop(0,b);g.addColorStop(.62,b);g.addColorStop(.74,a);x.fillStyle=k==1?b:a;x.beginPath();x.moveTo(-9,1);x.bezierCurveTo(-4,-3.6,5,-4.2,9.4,-1.4);x.bezierCurveTo(6,2.4,-2,3.4,-9,1);x.fill();x.fillStyle=g;x.beginPath();x.moveTo(-7,.9);x.bezierCurveTo(-3,k?-.4:-2.6,4,-1.4,7,-1.4);x.bezierCurveTo(4,1.6,-2,2.6,-7,.9);x.fill();
  x.strokeStyle='#c2cfe6';x.lineWidth=.5;x.globalAlpha=.8;x.beginPath();x.moveTo(-10.4,1.6);x.quadraticCurveTo(-1,-.2,8.4,-1.4);x.stroke();x.lineWidth=.35;x.globalAlpha=.5;x.beginPath();for(let j=0;j<7;j++){x.moveTo(-9+j*.7,1.1);x.lineTo(-10.6+j*.6,(j%2?3.4:-1.6)+j*.1)}x.stroke()}),ob:[]}};
})();
