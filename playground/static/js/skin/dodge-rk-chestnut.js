/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 별똥별 '밤송이'(2027-09-20): 벌어진 송이 여섯. 작은 크기에서도 '밝은 가시 테 + 크림 띠 + 붉은 밤' 세 색이 남게 가시를 굵고 성기게 심는다
(window.NRS=window.NRS||{})['dodge-rk-chestnut']=A=>{
const {hx,rnd,R}=A,{sin,cos,abs,max,min,sqrt,floor,ceil,exp,PI}=Math,TAU=2*PI,D=PI/180,INK='#26090c',LX=-.53,LY=-.65,LZ=.545;
const hypot=(x,y,z=0)=>sqrt(x*x+y*y+z*z),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},pal=a=>a.split(' ').map(h=>hx('#'+h)),mkc=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c},seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)),nm=([x,y,z])=>{const l=sqrt(x*x+y*y+z*z)||1;return[x/l,y/l,z/l]};
const NUT=pal('1a0406 4d0c0c 86210f b84322 ec8a56'),HIL=pal('5c3a22 976a42 cda373 ecd0a0 fff0cc'),CRM=pal('4a200e 9a6432 dcb47a f8e2b6 fffaec'),BRK=pal('150706 26100a 40210f 5e3a18 80582a'),SPN=pal('3a1509 8f4f1c d29a48 f6d995 fffbe4');
const q=[0,0,0],ramp=(p,t)=>{t=cl(t,0,.999)*4;const i=t|0,a=p[i],b=p[i+1];t-=i;for(let j=3;j-->0;)q[j]=a[j]+(b[j]-a[j])*t},to=(c,t)=>{for(let j=3;j-->0;)q[j]+=(c[j]-q[j])*t},css=(p,t)=>{ramp(p,t);return`rgb(${q.map(v=>v|0)})`};
// 돌리기: 제 축으로 a, 축을 화면 위로 b만큼 눕히고, 화면에서 c만큼 돌린다
const T=(a,b,c,o=[0,0,0])=>{const [ca,sa,cb,sb,cc,sc]=[a,b,c].flatMap(v=>[cos(v*D),sin(v*D)]);return p=>{const x=p[0]*ca-p[1]*sa,y0=p[0]*sa+p[1]*ca,y=y0*cb-p[2]*sb;return[x*cc-y*sc+o[0],x*sc+y*cc+o[1],y0*sb+p[2]*cb+o[2]]}};
// 알밤: u 0 꼭지 → 1 밑동
const nut=(M,H,W=H*1.04,F=.66,B=.46)=>({k:0,n:[22,30],f:(u,w)=>{const p=w*TAU,r=sin(PI*u**1.3)**.74*W,s=sin(p),z=cos(PI*u);return M([cos(p)*r,(s>0?F*s:-B*abs(s)**.7)*r,(z<-.2?-.2+(z+.2)*.82:z)*H+.13*H*exp(-((u/.1)**2))])}});
// 껍데기: 안팎이 한 장으로 이어진 주머니. e 바닥에서 끝까지 일어선 각들, s0 골 길이, lb 벌어진 갈래 [방위, 더 나온 길이]
const cup=(M,{e,L=40,s0,lb,t=1.5,sp=54,seed=0})=>{const n=36,ro=[.01],zz=[0],E=[],Q=[0],N=e.length-1;for(let i=0;i<=n;i++){const f=min(N-.001,i/n*N),j=f|0,a=(e[j]+(e[j+1]-e[j])*(f-j))*D;E.push(a);ro.push(ro[i]+cos(a)*L/n);zz.push(zz[i]+sin(a)*L/n);Q.push(Q[i]+ro[i+1])}
 const m0=max(...lb.map(v=>v[1])),lim=p=>{const d=((p/D-lb[0][0])%360+360)%360+lb[0][0];let i=lb.length-1;while(lb[i][0]>d)i--;const a=lb[i],b=lb[i+1]||[lb[0][0]+360,lb[0][1]],f=(d-a[0])/(b[0]-a[0]);return s0+(a[1]+(b[1]-a[1])*f)*abs(1-2*f)**.8+.5*sin(p*11+seed)*sin(p*4)+.4*sin(p*37+seed)},at=(p,s,h)=>{const f=cl(s/L*n,0,n-.001),i=f|0,g=f-i,a=E[i]+(E[i+1]-E[i])*g,r=ro[i]+(ro[i+1]-ro[i])*g-sin(a)*h*t;return[[r*cos(p),r*sin(p),zz[i]+(zz[i+1]-zz[i])*g+cos(a)*h*t],a]};
 const S=[],tot=Q[min(n,(s0+m0)/L*n|0)];
 // 앞면 가시: 껍데기 겉에 고르게 심는다 [뿌리, 바깥 방향, 난수]
 for(let i=0,j=0;i<sp;i++){const p=i*2.39996+seed,m=lim(p);while(Q[j]<(i+.5)/sp*tot)j++;const s=(j-rnd(i))/n*L;if(s>m*.97)continue;const [P,a]=at(p,s,-1),O=M(P),I=M([P[0]+sin(a)*cos(p),P[1]+sin(a)*sin(p),P[2]-cos(a)]).map((v,m)=>v-O[m]);S.push([O,I,i+seed])}
 const W=seq(57,i=>lim(i/56*TAU));return{k:1,n:[28,56],S,f:(u,w)=>{const p=w*TAU,m=W[w*56+.5|0],b=(cl(u,.46,.54)-.46)/.08*PI;return M(at(p,u<.46?m*u/.46:u>.54?m*(1-u)/.46:m+t*.7*sin(b),-cos(b))[0])}}};
const set=(g,f,...a)=>(a.g=g,a.f=f,a.d=f>26?4:0,a),out=n=>(n.o=1,n); // g 가시 없는 각도, f 크기, d 위로, o 송이 밖으로 나온 알
const SHP=[
 // 0 활짝 벌어진 송이 + 세 알
 ()=>[cup(T(0,20,0),{e:[0,20,58,84,74,46,22],L:48,s0:27,lb:[[14,12],[72,15],[134,11],[196,14],[258,10],[312,15]],seed:5}),nut(T(176,56,-34,[-7.8,-3.6,13]),12.4),nut(T(184,56,34,[8,-3.2,13]),12.4),nut(T(180,60,3,[0,2.6,18]),13.8)],
 // 1 옆에서 본 V자: 두 쪽으로 갈라진 틈에 밤이 끼어 있다
 ()=>set([[-154,-36]],27,cup(T(-20,58,-6),{e:[0,34,62,78,72,62,54],L:46,s0:13,lb:[[0,28],[96,3],[180,28],[268,8]],seed:9,sp:110}),out(nut(T(180,72,-8,[-3,-12,10]),13,11.8)),out(nut(T(180,74,20,[6.4,-14.6,0]),10.6,9.6))),
 // 2 알밤 하나가 굴러 나온다
 ()=>set([[-25,75]],24,cup(T(0,44,125),{e:[0,20,60,86,80,56,30],L:46,s0:27,lb:[[40,10],[88,13],[140,9],[205,14],[262,9],[326,12]],seed:3,sp:96}),nut(T(180,62,120,[2,-2,12]),12),out(nut(T(180,70,100,[17,14,26]),13))),
 // 3 네 갈래로 활짝 젖혀진 십자
 ()=>set([],25,cup(T(0,26,10),{e:[0,14,40,62,48,26,10],L:46,s0:19,lb:[[32,21],[118,18],[214,22],[302,19]],seed:3,sp:70}),nut(T(176,60,-26,[-6,-3,10]),11.6),nut(T(184,62,24,[6.4,-2,12]),12)),
 // 4 세 알이 나란한 넓적한 송이
 ()=>set([],25,cup(p=>T(0,24,-8)([p[0]*1.34,p[1]*.8,p[2]]),{e:[0,20,58,84,76,48,24],L:44,s0:26,lb:[[18,9],[80,13],[146,9],[205,11],[270,12],[326,9]],seed:7}),nut(T(180,64,-14,[-14,-2,12]),10.5),nut(T(180,64,14,[13.6,-4,12]),10.5),nut(T(180,64,-4,[0,-1.4,15]),11.5)),
 ()=>[cup(T(0,30,-56),{e:[0,20,60,86,76,48,24],L:46,s0:27,sp:80,lb:[[30,10],[84,15],[150,10],[205,13],[262,9],[318,14]],seed:11}),nut(T(180,62,-30,[-.6,-2.4,14]),16)]
];
// 단풍잎: 다섯 갈래로 뾰족하다
const LV=[['#ff7a18','#e82a00'],['#ffa020','#f05c00'],['#ff5a18','#cc1200'],['#ff8a10','#dc3a00']];
const maple=(c,x,y,a,l,i)=>{const [p,m]=LV[i%4],B=[[-116,.66],[-58,.94],[0,1.12],[58,.94],[116,.66]],at=(d,r)=>[sin(d*D)*r,-cos(d*D)*r];c.save();c.translate(x,y);c.rotate(a);c.scale(l,l);c.beginPath();c.moveTo(...at(-166,.3));
 B.forEach(([d,r],j)=>{const n=j<4?[(d+B[j+1][0])/2,.46]:[166,.3];c.quadraticCurveTo(...at(d-20,r*.7),...at(d,r));c.quadraticCurveTo(...at(d+20,r*.7),...at(...n))});c.closePath();
 const g=c.createRadialGradient(0,0,.05,0,0,1);g.addColorStop(0,p);g.addColorStop(1,m);c.fillStyle=g;c.fill();c.strokeStyle=m;c.lineWidth=.13;c.beginPath();c.moveTo(0,.1);c.lineTo(.1,1);c.stroke();c.strokeStyle=p;c.lineWidth=.06;c.beginPath();for(const [d,r] of B){c.moveTo(0,.1);c.lineTo(...at(d,r*.74))}c.stroke();c.restore()};
const SZ=33;
const todo=[],next=()=>{const t=performance.now();while(todo.length&&performance.now()-t<14)todo.shift()();todo.length&&setTimeout(next,9)};
const bake=(c,mk,fit=22)=>{let P,k,N,n2,Zb,Id,At,s,PX,PY,o;todo.push(()=>{P=mk();fit=P.f||fit;k=A.RES*1.5;N=ceil(56*k);n2=N*N;Zb=new Float32Array(n2).fill(-1e4);Id=new Uint8Array(n2);At=new Float32Array(n2*5);const B=[99,-99,99,-99],all=[];
 for(const p of P){const [nu,nw]=p.n;p.V=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nw;j++){const v=p.f(i/nu,j/nw);p.V.push(v);all.push(v)}}
 for(const [x,y] of all){B[0]=min(B[0],x);B[1]=max(B[1],x);B[2]=min(B[2],y);B[3]=max(B[3],y)}const mx=(B[0]+B[1])/2,my=(B[2]+B[3])/2;let rr=0;for(const v of all)rr=max(rr,hypot(v[0]-mx,v[1]-my));s=fit/rr;PX=x=>(x-mx)*s;PY=y=>(y-my)*s-(P.d|0);
 const J=P.map((p,id)=>()=>{const [nu,nw]=p.n,w=nw+1,V=p.V,G=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nw;j++){const a=V[min(nu,i+1)*w+j],b=V[max(0,i-1)*w+j],c=V[i*w+(j<nw?j+1:1)],d=V[i*w+(j?j-1:nw-1)],x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2],X=c[0]-d[0],Y=c[1]-d[1],Z=c[2]-d[2],v=V[i*w+j];G.push([PX(v[0])*k+N/2,PY(v[1])*k+N/2,v[2]*s,...nm([y*Z-z*Y,z*X-x*Z,x*Y-y*X]),i/nu,j/nw])}
  const tri=(a,b,d)=>{const x0=a[0],y0=a[1],ax=b[0]-x0,ay=b[1]-y0,bx=d[0]-x0,by=d[1]-y0,Q=ax*by-bx*ay;if(abs(Q)<1e-5)return;const xa=max(0,floor(x0+min(0,ax,bx))),xb=min(N-1,x0+max(0,ax,bx)),yb=min(N-1,y0+max(0,ay,by));
   for(let y=max(0,floor(y0+min(0,ay,by)));y<=yb;y++){const h=y+.5-y0;for(let x=xa,i=y*N+xa;x<=xb;x++,i++){const g=x+.5-x0,w1=(g*by-bx*h)/Q;if(w1<-.003)continue;const w2=(ax*h-g*ay)/Q;if(w2<-.003||w1+w2>1.003)continue;const w0=1-w1-w2,z=w0*a[2]+w1*b[2]+w2*d[2];if(z<=Zb[i]||id&&!p.o&&(!Id[i]||Id[i]<2&&At[i*5+3]<.47))continue;Zb[i]=z;Id[i]=id+1;for(let m=0,o=i*5;m<5;m++)At[o+m]=w0*a[m+3]+w1*b[m+3]+w2*d[m+3]}}};
  for(let i=0;i<nu;i++)for(let j=0;j<nw;j++){const o=i*w+j;tri(G[o],G[o+1],G[o+w]);tri(G[o+1],G[o+w+1],G[o+w])}});
 o=mkc(N);const g=o.getContext('2d'),I=g.createImageData(N,N),d=I.data,SV=[.7,1.4,2.2,3.1,4.1,5.2,6.4],SF=SV.map(v=>-floor(.63*v*k+.5)-floor(.77*v*k+.5)*N);
 for(let h=0;h<3;h++)J.push(()=>{for(let i=N*floor(N*h/3);i<N*floor(N*(h+1)/3);i++){const id=Id[i];if(!id)continue;const p=P[id-1],z=Zb[i],a=i*5,u=At[a+3],w=At[a+4];let nx=At[a],ny=At[a+1],nz=At[a+2];const l=(nz<0?-1:1)/(hypot(nx,ny,nz)||1);nx*=l;ny*=l;nz*=l;
  let sh=0;for(let m=0;m<7;m++){const v=SV[m],e=Zb[i+SF[m]]-z;if(e>.5&&(Id[i+SF[m]]!=id||p.k==1&&e>2.5))sh=max(sh,sm(.4+v*.25,2+v*.6,e)*(1-v*.13))}
  const ed=f=>Id[f]&&Zb[f]-z>(Id[f]!=id?.4:3),e=ed(i+1)||ed(i-1)||ed(i+N)||ed(i-N),F=w*TAU;let t=(.5+.5*(nx*LX+ny*LY+nz*LZ))*1.05-.03-sh*.32;
  if(p.k==0){const st=sin(F*17+sin(F*5)*2+u*2)*.5+sin(F*39+1+u*5)*.5,hb=.74+.015*sin(F*3+1)+.008*sin(F*13);
   if(u>hb){ramp(HIL,t*.92+.03*sin(F*31+u*40)-.2*sm(hb+.025,hb,u))}else{ramp(NUT,t*.96+.035*st);const f=(1-sh)*sm(.05,.2,u),y=ny+.22;to([236,120,66],sm(.55,.1,hypot(nx+.42,y*.8))*.46*f*(1-.3*st));to([255,244,230],sm(.17,.07,abs(nx+.42-y*y*.3))*sm(.42,.26,abs(y))*.95*f);to([236,120,66],sm(.1,.02,abs(nx-.56+y*y*.2))*sm(.5,.2,abs(y-.1))*.3*f);to([255,128,74],(1-nz)**3*max(0,nx*.7+ny*.6)*.75);to([226,190,142],sm(.2,.1,u+.03*st)*.85*(.25+t*.75))}}
  else{if(u>.47){const v=(1-u)/.46;ramp(CRM,t*.96+.1-.34*sm(.7,.15,v)+.04*sin(F*46+sin(v*9)*1.5)*sm(1.02,.8,v));to([255,244,214],.35*sm(.8,1.02,v)*t);to([176,122,58],.7*sm(.512,.482,u+.007*sin(F*43+sin(F*9)*4)+.009*sin(F*17)))}else ramp(BRK,t*.8)}
  const f=e?.36:1-sh*.15,j=i*4;d[j]=q[0]*f+24*(1-f);d[j+1]=q[1]*f+5*(1-f);d[j+2]=q[2]*f+14*(1-f);d[j+3]=255}});
 todo.unshift(...J,()=>g.putImageData(I,0,0));
 },()=>{
 const RS=A.RES,M=ceil(2*SZ*RS),t=mkc(M),G=t.getContext('2d');G.translate(M/2,M/2);G.scale(RS,RS);
 // 가시 한 가닥: 뿌리는 밤색, 끝은 밝은 짚색
 const spine=(x,y,X,Y,w,b,l,ink=.5)=>{const h=hypot(X-x,Y-y)||1,ux=(Y-y)/h,uy=(x-X)/h,cx=(x+X)/2+ux*b,cy=(y+Y)/2+uy*b,go=(W,e)=>{G.beginPath();G.moveTo(x+ux*W,y+uy*W);G.quadraticCurveTo(cx+ux*W*.72,cy+uy*W*.72,X+(X-x)/h*e,Y+(Y-y)/h*e);G.quadraticCurveTo(cx-ux*W*.72,cy-uy*W*.72,x-ux*W,y-uy*W);G.fill()};
  G.fillStyle=INK;go(w+ink,ink*1.4);const g=G.createLinearGradient(x,y,X,Y);g.addColorStop(0,css(SPN,.08+l*.2));g.addColorStop(.4,css(SPN,.3+l*.36));g.addColorStop(.75,css(SPN,.56+l*.34));g.addColorStop(1,css(SPN,.74+l*.26));G.fillStyle=g;go(w,0)};
 const at=(x,y)=>floor((y+28)*k)*N+floor((x+28)*k),inner=(x,y)=>{const i=at(x,y),id=Id[i];return id>1||id&&At[i*5+3]>.47};
 const edge=a=>{let r=27.5;while(r>3&&!Id[at(cos(a)*r,sin(a)*r)])r-=.25;return r},sd=P[0].S[0][2];
 const rim=(n,off,r0,l0,l1,w,jit,dim)=>{for(let i=0;i<n;i++){const a=(i+off+(rnd(i*3+sd)-.5)*jit)/n*TAU+sd,dg=((a/D+180)%360+360)%360-180;if(P.g&&P.g.some(([x,y])=>dg>x&&dg<y))continue;const r=edge(a)-r0,L=min(l0+(l1-l0)*rnd(i*7+sd+1),31.6-r-r0)+r0,b=a+(rnd(i*5+sd+2)-.5)*.34,x=cos(a)*r,y=sin(a)*r;spine(x,y,x+cos(b)*L,y+sin(b)*L,w*(.88+.24*rnd(i+sd)),(rnd(i*11+sd)-.5)*2.4,cl(.5-(x*.53+y*.65)/34,0,1)*dim)}};
 // 굵은 가시 열다섯, 그 사이에 짧은 것(줄여도 삐죽함이 남게)
 rim(27,.25,2.5,2.8,5,1.4,.9,.7);rim(15,0,3.6,6.6,10,2.5,.6,1);
 G.drawImage(o,-28,-28,N/k,N/k);
 // 앞면 가시
 const S=P[0].S.map(([O,I,i])=>[PX(O[0]),PY(O[1]),O[2]*s,I,i]).filter(v=>v[3][2]>-.1&&Zb[floor((v[1]+28)*k)*N+floor((v[0]+28)*k)]-v[2]<1.2).sort((a,b)=>a[2]-b[2]);
 for(const [x,y,z,I,i] of S){const v=nm(I.map((m,q)=>(m+(rnd(i*31+q*3)-.5)*.6)*(q>1?.5:1))),L=8.6*(.75+.5*rnd(i)),X=x+v[0]*L,Y=y+v[1]*L;if(inner(X,Y)||inner((x+X)/2,(y+Y)/2)||inner(x,y))continue;spine(x,y,X,Y,1.1+hypot(v[0],v[1])*.8,(rnd(i+5)-.5)*1.6,cl(.5+.5*(v[0]*LX+v[1]*LY+v[2]*LZ),0,1),.36)}
 const sil=f=>{const e=mkc(M),h=e.getContext('2d');h.drawImage(t,0,0);h.globalCompositeOperation='source-in';h.fillStyle=f;h.fillRect(0,0,M,M);return e},ring=(e,r)=>{for(let a=0;a<12;a++)c.drawImage(e,-M/RS/2+cos(a/12*TAU)*r,-M/RS/2+sin(a/12*TAU)*r,M/RS,M/RS)};
 c.clearRect(-SZ,-SZ,2*SZ,2*SZ);ring(sil(INK),.5);c.drawImage(t,-M/RS/2,-M/RS/2,M/RS,M/RS);})
};
return{up:1,sz:SZ,tail:['#ffd2b0','#ff7a4a','#b8281e','rgba(120,20,20,0)'],glow:'#b8341c',ember:['#ff7a3a','#e8361c','#ffa050','#d0242a'],
 rock(c,v){ // 다 굽기 전 첫 순간의 밑그림: 가시 테, 크림 띠, 밤
  for(const [r,q,f] of [[28,15,INK],[25.6,14.6,'#dcaa56'],[17,16,'#f6e4ba'],[12.4,12,'#9a2f12']]){c.beginPath();for(let i=0;i<30;i++){const a=i/30*TAU+v,l=i&1?q:r;c.lineTo(cos(a)*l,sin(a)*l)}c.fillStyle=f;c.fill()}
  todo.length||setTimeout(next,12);bake(c,SHP[v])},
 trail(c,v,{X0,yb,cone}){const g=c.createLinearGradient(0,yb+R,0,0);[[.1,'rgba(216,60,24,0)'],[.19,'rgba(216,60,24,.36)'],[.4,'rgba(190,40,24,.2)'],[1,'rgba(120,20,20,0)']].forEach(v=>g.addColorStop(...v));cone(.9,g);
  for(let i=4;i>=0;i--){const q=.17+i/5*.8+rnd(i+v*13)*.04,l=(13-q*5)*(.86+.24*rnd(i*3+v)),x=X0+sin(i*2.3+v*1.9)*.5*R*(1-q*.4);c.globalAlpha=1-q*.55;maple(c,x,yb-q*(yb-6),i*2.4+v+sin(i*1.7)*.8,l,i+v+(i>>2))}c.globalAlpha=1},
 bit(c,i){maple(c,0,0,i*1.3+.5,4.6,i)}}};
