/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 '가을 열매'(2027-11-01): 목화·도토리·은행·밤송이·사과·머루·감·무화과·석류·배·늙은호박
(window.NRS=window.NRS||{})['starcandy-d-nut']=A=>{
const MC={},{COL,hx,mx3:M,ss,seeded}=A,{PI:P,sin,cos,abs,max,min,sqrt,atan2,acos,asin,ceil,floor,round,exp}=Math,hypot=(x,y)=>sqrt(x*x+y*y);
let c,q,Z,K,E,F,G,H1,$=[0,0,0],_,ID='';// 그림판, 난수, 반지름, 단계 색, 가장자리 거리, 꼭지 각, 둘레 각, 한 화소 크기, 빛깔, 윤, 조각 이름
const st=(g,k)=>(k.forEach((v,i)=>v.map?g.addColorStop(...v):g.addColorStop(i/(k.length-1),v)),g),
lg=(a,b,d,e,...k)=>st(c.createLinearGradient(a,b,d,e),k),rg=(...k)=>st(c.createRadialGradient(0,0,0,0,0,.97),k),
dot=(...v)=>A.dot(c,...v),ov=(...v)=>A.oval(c,...v),
// 빛깔은 세 글자씩('fd1' = #ffdd11)
T=s=>s.map?s:s.match(/.../g).map(k=>[...k].map(v=>parseInt(v,16)*17)),
ga=(x,w)=>exp(-x*x/w/w),cl=(x,a=0,b=1)=>max(a,min(b,x)),
// 번진 얼룩: 난수 표 하나를 이어 붙여 쓴다
NT=Float32Array.from({length:4096},seeded('nut')),
n1=(x,y)=>{const X=floor(x),Y=floor(y),a=X&63,b=X+1&63,i=(Y&63)*64,j=(Y+1&63)*64;x-=X;y-=Y;x*=x*(3-2*x);y*=y*(3-2*y);const s=NT[i+a],t=NT[j+a],u=s+(NT[i+b]-s)*x;return u+(t+(NT[j+b]-t)*x-u)*y},
fb=(x,y,o=3)=>{let s=0,a=1,t=0;for(;o-->0;a/=2,x=x*2+9,y=y*2+5){s+=a*n1(x,y);t+=a}return s/t},
// 높이로 빚는 열매: h(x,y) 가 빛깔을 적고 높이를 돌려준다. 옆 점과 견줘 기울기·그늘·그림자를 얻는다. 빛은 왼쪽 위. 창 크기가 바뀌면 구운 것을 다시 쓴다
LX=-.5,LY=-.62,LZ=.605,
form=(X,Y,s,h,{g:[g1,k1]=[60,.5],b:[g2,k2]=[8,.12],r=.35,a:ka=1,k:ks=7,l=1,w:wh=.5,d:dk=.5}={})=>{const zz=Z*cl(100/s/Z,.5,1),n=ceil(2*s*zz);let v=MC[ID+='.'];if(!v||abs(v.width-n)>n/4){v=MC[ID]=document.createElement('canvas');v.width=v.height=n;const u=H1=1/zz,b=ceil(.26*zz)+2,N=n+2*b,H=new Float32Array(N*N),S=new Float32Array(N*N),g=v.getContext('2d'),I=g.createImageData(n,n),D=I.data;
 for(let j=0,m=0;j<n;j++)for(let i=0;i<n;i++,m+=4){E=-1;_=1;const z=h(((i+.5)/n*2-1)*s+X,((j+.5)/n*2-1)*s+Y),a=E/u+.5;if(a<=0)continue;const k=(j+b)*N+i+b;H[k]=max(0,z);S[k]=_;D[m]=$[0];D[m+1]=$[1];D[m+2]=$[2];D[m+3]=255*min(1,a)}
 const w=[],R=hx(K),df=(a,b,z)=>(a&&b?(a-b)/2:a?a-z:b?z-b:0)/u;for(let i=0;i<7;i++)for(const r of [.035,.1])w.push(round(cos(i*.9)*r*zz)+round(sin(i*.9)*r*zz)*N);
 const O=[.03,.06,.1,.16,.25].map(t=>[round(LX*t*zz)+round(LY*t*zz)*N,LZ*t]);
 for(let j=0,m=0;j<n;j++)for(let i=0;i<n;i++,m+=4){if(!D[m+3])continue;const k=(j+b)*N+i+b,z=H[k];let x=df(H[k-1],H[k+1],z),y=df(H[k-N],H[k+N],z),e=1/sqrt(x*x+y*y+1),a=0,sh=0;x*=e;y*=e;
  for(let i=0;i<14;i++){const d=H[k+w[i]]-z;if(d>0)a+=i&1?d*11:d*31}a=1/(1+a*.11*ka);
  if(l)for(const t of O){const p=(H[k+t[0]]-z-t[1])*ks;if(p>sh)sh=p}if(sh>1)sh=1;
  const li=l?max(0,x*LX+y*LY+e*LZ)*(1-sh*.85):e*e*.72,L=min(1,li*.78+a*(.12+.2*e)),sp=l?e*.895-x*.28-y*.347:0,p=sp>.5?S[k]*(1-sh)*((sp>.8&&sp**g1*k1)+sp**g2*k2)*255:0,f=(1-e)*(1-e)*(1-e)*r*a+(l?max(0,x*.6+y*.62)*a*.2:0);
  for(let i=0;i<3;i++){const B=D[m+i],W=B+(255-B)*wh,O=B*B/255*dk;D[m+i]=(L<.55?O+(B-O)*L/.55:B+(W-B)*(L-.55)/.45)+p+f*R[i]}}
 g.putImageData(I,0,0)}c.save();c.imageSmoothingQuality='high';c.shadowColor='#0008';c.shadowBlur=.1*Z;c.shadowOffsetX=.03*Z;c.shadowOffsetY=.05*Z;c.drawImage(v,X-s,Y-s,2*s,2*s);c.restore()},
// 꼭지가 보는 쪽으로 t 만큼 기운 공(반지름 R, 세로로 ky 배). W 로 둘레를 울퉁불퉁하게
ba=(X,Y,R,ky,t,W,f,o)=>{const S=sin(t),C=cos(t);form(X,Y,R*1.1,(x,y)=>{x=(x-X)/R;y=(y-Y)/R;const Y1=y/ky,d=hypot(x,Y1);if(d>1.1)return 0;const z=d<1?sqrt(1-d*d):0,k=d>1?1/d:1,a=x*k,b=Y1*k;F=acos(cl(z*S-b*C,-1));G=atan2(a,b*S+z*C);const r=1+(W?W(G,F):0);E=(r-d)*R;return E<-.02?0:f(x,y,E>0?sqrt(r*r-d*d):0)*R},o)},
// 줄기: 휜 관. p = 베지어 점 넷(백분율)
tb=(p,r0,r1,k,o)=>{p=p.match(/-?\d+/g).map(v=>v/100);const n=14,X=[],Y=[];for(let i=0;i<=n;i++){const t=i/n,s=1-t,f=j=>s*s*s*p[j]+3*s*s*t*p[j+2]+3*s*t*t*p[j+4]+t*t*t*p[j+6];X.push(f(0));Y.push(f(1))}const a=min(...X),b=min(...Y),A=max(...X),B=max(...Y);k=T(k);
 form((a+A)/2,(b+B)/2,max(A-a,B-b)/2+max(r0,r1)+.02,(x,y)=>{let e=-1,z=0,t0=0;for(let i=0;i<n;i++){const a=X[i],b=Y[i],dx=X[i+1]-a,dy=Y[i+1]-b,t=cl(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)),d=hypot(x-a-dx*t,y-b-dy*t),r=r0+(r1-r0)*(i+t)/n;if(r-d>e){e=r-d;t0=(i+t)/n;z=sqrt(max(0,r*r-d*d))}}E=e;if(e>-.02)$=M(k[0],k[1],ss(.2,.8,fb(x*22,y*9,2)+t0*.3-.1));return z+.03},{g:[30,.25],b:[6,.1],...o})},
// 잎: 밑동(0,b)에서 갈래 m=[각,길이]마다 가운데 맥, 곁맥 사이가 볼록하다. k = 바탕·맥·가장자리 색
lf=(X,Y,s,a,w,k,{m=[[0,2]],b=1,n=6,z:zg=.03,...o}={})=>{k=T(k);const U=m.map(([t,l])=>[sin(a+t),cos(a+t),l]),S=sin(a)*b,C=cos(a)*b;form(X,Y,s,(x,y)=>{x=(x-X)/s/.96+S;y=(y-Y)/s/.96-C;let H=-1,e=-1,V=0,R=0;
  for(const [S,C,l] of U){const u=(x*S-y*C)/l;if(u<=0||u>=1)continue;const v=abs((x*C+y*S)/l+.12*u*(1-u)),W=w*2.6*sqrt(u)*(1-u)*(1+zg*(zg>.1?sin(u*24):zg<0?sin(u*44):u*13%1*2-1)),d0=(W-v)*l*s*.8;if(d0>e)e=d0;if(d0<-H1)continue;
   const p=(u-v*.8)*n,d=abs(p-round(p)),h=.3+l*(.16*v-.5*v*v/w+.013*sqrt(d))-.016*ga(v,.02)*l;if(h>H){H=h;V=min(1,ga(d,.05)*(1-v/W)*.8+ga(v,.012+.012*(1-u)));R=v/W*ss(0,.4,u)}}
  E=e;if(e<-.02)return 0;$=M(M(k[0],k[2],ss(.35,1.1,R*.6+fb(x*4+a*9,y*4)*.8)),k[1],V*.7);return s*H},{g:[16,.2],b:[5,.12],k:5,...o})},
MP={m:[[0,1.25],[.85,1.02],[-.85,1.02],[1.75,.7],[-1.75,.7]],b:.33},
// 떠다니는 가을 잎 여덟 장(한 번만 굽는다)
BP={},leaf=i=>BP[i]||(BP[i]=A.mk(36,x=>{c=x;Z=36;K='#ffcc88';c.scale(Z,Z);lf(0,0,.88,0,.42,['e63fb5b31','fc3fe9d80','c32f96821','b94ed8863'][i*3>>1&3],{...i%2?MP:{},l:0})})),
// 바로 서 있는 층
U={
0(){// 목화: 솜 넷과 굵은 받침
 for(let i=0;i<5;i++){const a=i*P*.4+.62;lf(sin(a)*.47,-cos(a)*.47,.45,a,.52,'631a63310',{n:0,z:0,g:[9,.12],w:.15})}
 const k=T('77beef'),B=[[-.3,-.26,.4,0],[.26,-.3,.42,.05],[.33,.23,.38,.12],[-.14,.27,.46,.2]];
 form(0,0,.88,(x,y)=>{let h=0,j=0,e=-1;const g=fb(x*2+9,y*2)*5,S=sin(g),C=cos(g),n=n1((x*C+y*S)*40+99,(y*C-x*S)*9+99)*.3+fb(x*23+50,y*23+50)*.7-.5,w=fb(x*5+9,y*5)-.5;for(const [X,Y,r,z] of B){const d=hypot(x-X,y-Y)/r+w*.22+n*.1;if(1-d>e)e=1-d;if(d<1){const v=(1-d*d)**.7*r*.8+.05+z+n*.012+w*.16;v>h?(j=h,h=v):j=max(j,v)}}E=(e*9-.5)*H1;_=0;$=M(k[1],k[0],.75*ga(h-j,.07)+.3*ss(.5,0,e)-n*.35);return h},{a:1.4,d:.8,w:.9,r:.12});
 // 솜털
 for(const [X,Y,r] of B)for(let i=0;i<60;i++){const a=q()*6.283,d=r*(.8+.2*q()),b=a+(q()-.5)*2.4,l=.03+.05*q(),x=X+cos(a)*d,y=Y+sin(a)*d;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+cos(b)*l,y+sin(b)*l,x+cos(b+1)*l*1.5,y+sin(b+1)*l*1.5);c.lineWidth=.003;c.strokeStyle='#fff8';c.stroke()}},
1(){// 도토리 두 알과 떡갈잎
 lf(-.45,-.47,.5,-1.05,.36,'ca2fe8961',{z:.28});lf(.46,-.45,.48,1.1,.36,'6a3cd6352',{z:.28});
 const k=T('d73fb4731854321ca8'),D=(X,Y,R,a)=>{const S=sin(a),J=cos(a);tb([X+S*R*.5,Y-J*R*.5,X+S*R*.75,Y-J*R*.75,X*.3,-.45,0,-.6].map(v=>round(v*100)).join(' '),.05,.04,'754431');
  form(X,Y,R*1.25,(x,y)=>{x=(x-X)/R;y=(y-Y)/R;const u=x*J+y*S,v=y*J-x*S-.1,p=hypot(u/.74,(v+.08)/.6),t=min(1-p,.1*(1-u*u/.55)-.08-v),w=max(.62*cos(P/2*cl(v/.98))**.6,.08*(1.12-v)/.2),e=v<1.1&&v>-.3?(w-abs(u))*.85:-1;E=max(t*.7,e)*R;if(E<-.02)return 0;
   if(t>0){// 깍지: 위 비늘이 아래 비늘을 덮는다
    const A1=asin(cl(u/.74/sqrt(max(.02,1-((v+.08)/.6)**2)),-1)),r=(v+.75)*7.4;let f,m,j=floor(r)-1;const L=i=>{f=r-i;const g=A1*4.2+(i&1)/2;m=abs(g-floor(g)-.5)*2;f/=1.55-.6*m*m};L(j);if(f>1)L(j+1);
    $=M(M(k[4],k[3],ss(.1,.8,f)*(1-.6*m*m)*1.3),k[5],ss(.72,1,f)*.55);_=.15;return (sqrt(max(0,1-p*p))*.76+.06+.07*f*(1-.4*m*m))*R}
   const g=asin(cl(u/w,-1));$=M(M(k[0],k[1],ss(.35,.75,n1(g*7+X*30+20,v*1.3+5))*.45+ss(.35,.05,v)*.4),k[2],ss(.75,1.02,v)*.8+ss(.5,.9,n1(g*19+40,v+9))*.3);_=1;return sqrt(max(0,w*w-u*u))*R},{g:[70,.85],b:[8,.2],r:.5,k:5,w:.35})};
 D(-.31,.07,.62,.42);D(.27,.13,.66,-.32);tb('0-54 0-64 4-72 11-82',.05,.06,'754431')
},
2(){// 은행
 tb('4 30 0 55 -14 72 -34 86',.022,.034,'b81fc4');
 {const k=T('fc1fe8e91');form(-.03,-.2,.9,(x,y)=>{x-=.03;y-=.32;const g=atan2(x,-y)+.12,r=hypot(x,y),R=1-.42*ga(g,.075)-.12*ga(abs(g)-1.25,.3)+.018*sin(g*19)+.014*sin(g*33+1);E=min(R-r,(1.3-abs(g))*r+.012);if(E<-.02)return 0;$=M(M(k[0],k[1],ss(.45,.75,fb(g*40,r*1.5,2))*.7),k[2],ss(.5,1.1,r/R*.8+fb(x*3,y*3)*.5-.15)*.8);return .2+.05*sin(g*5+1)*r+.005*sin(g*64)*ss(.1,.4,r)+.05*r},{g:[18,.15],b:[5,.12],k:5})}
 const k=T('fa3fea851');
 for(const [X,Y,r,s] of [[-.02,.5,.26,'30-20 14-5 4 6-1 26'],[.42,.36,.3,'36-30 44-20 44-10 43 8']]){tb(s,.016,.024,'a71ec5');ba(X,Y,r,1.04,.6,0,(x,y,z)=>{const n=fb(x*4+X*9,y*4);$=M(M(k[0],k[1],ss(.35,.7,n)*.75),k[2],ga(F,.16)*.8+ga(F-3,.3)*.5);return z+.03*n1(x*9,y*14+n*5)-.05*ga(F,.2)},{g:[14,.16],b:[5,.14],r:.5})}
},
3(){// 밤송이
 const op=(x,y)=>{const g=atan2(y-.03,x),r=hypot(x,(y-.03)*1.1);return .54*(1+.12*cos(4*g)+.05*sin(7*g+1))-r},k=T('351edab84a42631eca'),
 N3=[[-.23,.02,-.36,.27],[.24,.03,.38,.27],[0,-.03,.02,.21]].map(([x,y,a,w])=>[x,y,cos(a),sin(a),w]);
 form(0,0,.8,(x,y)=>{const d=hypot(x,y),z=sqrt(max(0,.6-d*d));E=.77-d;if(E<-.02)return 0;const m=op(x,y);if(m<=0){$=k[0];_=0;return z}
  $=M(k[1],k[2],ss(.05,.3,m));_=.1;let h=z-.34*ss(0,.12,m);
  N3.forEach(([X,Y,C,S,w],i)=>{const u=(x-X)*C+(y-Y)*S,v=(y-Y)*C-(x-X)*S,t=(v+.46)/.9;if(t<=0||t>=1)return;const W=w*sin(P*t**1.25)**.62*(t<.2?ss(-.1,.2,t):1),j=u/W;if(abs(j)>=1)return;const H=.36+(i>1?.12:0)+.3*sqrt(1-j*j)*sin(P*t**1.1)**.5;if(H>h){h=H;$=M(M(k[3],k[4],ss(.35,.65,fb(j*9+i*7,t*2))),k[5],max(ss(.16,.03,t),ss(.84,.92,t)*.8));_=1}});return h},{g:[70,.9],b:[9,.2],r:.4,k:6});
 // 가시 다발
 const S=[],a=T('352783dd9');for(let i=0;i<430;i++){const z=q()*1.25-.25,g=q()*6.283,r=sqrt(1-z*z),x=cos(g)*r,y=sin(g)*r;if(op(x*.77,y*.77)<-.03||z<0)for(let j=0;j<4;j++)S.push([z+q()*.1,x+q()*.08,y+q()*.08,j*1.6+i])}
 S.sort((a,b)=>a[0]-b[0]);for(const [z,x,y,g] of S){const l=.1+.14*q(),X=x*.72,Y=y*.72,dx=(x+cos(g)*.5)*l,dy=(y+sin(g)*.5)*l,L=cl(.52+.5*(x*LX+y*LY+z*LZ)+(q()-.5)*.5),k=L<.5?M(a[0],a[1],L*2):M(a[1],a[2],L*2-1),h=hypot(dx,dy)*95||1;c.fillStyle=`rgb(${k.map(round)})`;c.beginPath();c.moveTo(X-dy/h,Y+dx/h);c.lineTo(X+dx,Y+dy);c.lineTo(X+dy/h,Y-dx/h);c.fill()}
},
4(){// 사과
 lf(.42,-.55,.4,1.2,.27,'5a3ce8483');
 const k=T('fd8d149a4915');ba(-.02,.12,.76,.96,.62,(g,f)=>.018*cos(5*g)*ss(1.9,2.8,f)-.06*ss(1.4,3,f)+.02*sin(2*g+1),(x,y,z)=>{$=M(M(k[2],M(k[0],k[1],min(1,ss(.16,.8,F+fb(G*3+9,F*1.6)*.7-.2)*(.35+.95*(n1(G*17,F*2)*.6+n1(G*41,F*3)*.4)))),ss(.1,.46,F)),k[3],ss(1.6,3,F)*.5);return z-.42*ga(F,.3)},{g:[110,.7],b:[12,.2],r:.5});
 for(let i=0;i<90;i++){const a=q()*7,d=sqrt(q())*.7,y=sin(a)*d+.16;if(y>-.3)ov(cos(a)*d-.02,y,.007,.006,0,'#fdb8')}
 tb('0-46 2-62 8-72 18-82',.026,.038,'642a74');
},
5(){// 머루
 lf(-.22,-.42,.52,-.45,.42,'a73dc6b42',MP);
 tb('0-86 3-70-2-50 0-30',.03,.04,'542a84');tb('2-62 30-80 52-66 44-50',.012,.016,'7936a5');
 const B=[],k=T('22678e115');
 for(const [n,Y,m,z] of [[4,-.16,0,0],[5,.03,.05,0],[4,.22,0,0],[3,.4,.05,0],[2,.57,0,0],[1,.72,.03,0],[3,-.12,.1,.13],[4,.1,.08,.16],[3,.29,.06,.17],[2,.46,.02,.15],[1,.62,0,.12]])for(let i=0;i<n;i++)B.push([(i-(n-1)/2)*.29+(q()-.5)*.11+m,Y+(q()-.5)*.09,.15+q()*.04,z+q()*.07]);
 form(.02,.24,.74,(x,y)=>{let z=0,b=0,e=-1;for(const p of B){const d=hypot(x-p[0],y-p[1]);if(p[2]-d>e)e=p[2]-d;if(d<p[2]){const h=p[3]+sqrt(p[2]*p[2]-d*d);if(h>z){z=h;b=p}}}E=e;$=k[2];if(!b)return 0;
  const m=ss(.38,.62,fb(x*6+b[2]*99,y*6+b[3]*90)+.12*(y-b[1])/b[2]);$=M(k[0],k[1],.2+.65*m);_=1.2-m;return z},{g:[70,.8],b:[8,.2],r:.5});
},
6(){// 감: 꽃받침 넉 장과 꼭지
 const k=T('f81e41ea2784742ba7'),
 D=(X,Y,R,t,g0)=>ba(X,Y,R,.9,t,(g,f)=>.025*cos(4*(g+g0))*ss(.4,1.4,f)-.04*ss(2,3,f),(x,y,z)=>{$=M(k[2],M(k[0],k[1],ss(.7,2.4,F+fb(x*3,y*3+X)*.8-.4)),ss(.4,1,F));z-=.12*ga(F,.5);
  const j=F/(.24+.5*abs(cos(2*(G+g0)))**.55+.03*sin(G*13)+.02*sin(G*29));if(j<1.05){const m=fb(x*9,y*9),a=ss(1.05,.97,j);$=M($,M(M(k[3],k[4],ss(.5,1,j*.8+m*.5-.1)),k[5],ga(sin(2*(G+g0)+P/2),.12)*.5*ss(.1,.3,F)),a);z+=(.035+.07*j*j+.02*m)*a+.1*ss(.13,.08,F);_=.15}return z},{g:[46,.5],b:[8,.22],r:.5,w:.35});
 D(-.32,-.32,.45,.5,.5);D(.12,.2,.66,.72,.25);
},
7(){// 무화과: 통째로 하나, 가른 것 하나
 const k=T('4258499a5cbefecd34701'),
 D=(X,Y,R,a,cut)=>{const S=sin(a),J=cos(a);form(X,Y,R*1.3,(x,y)=>{x=(x-X)/R;y=(y-Y)/R;const u=x*J+y*S,v=y*J-x*S-.12;if(v<-1.3||v>=1)return 0;const w=v>0?sqrt(1-v*v):.15+.85*(.5+.5*cos(-v/1.3*P))**.75,e=v>0?1-hypot(u,v):w-abs(u);E=min(e,v+1.3)*R;if(E<-.02)return 0;const g=asin(cl(u/w,-1)),n=fb(u*4+X*9,v*4),i=cut?ss(-H1,H1,e*R-.02):0;
   $=M(M(M(k[0],k[1],n1(g*11+20,v*1.2+9)*.8+n*.3-.1),k[2],ss(-.45,-1.05,v+n*.5-.2)),k[3],ss(.5,.8,n)*.35);_=.6;
   if(i){const a=atan2(u,v-.1)*10.186+40,s=n1(a,e*3)*.6+n1(a*2,e*7+9)*.4,d=e-.04;$=M($,M(k[4],M(k[5],k[6],ss(.1,.62,d+s*.5-.2)),ss(.02,.08,d+s*.05)),i);_=1.2;return (.3-.07*ss(.05,.4,d)+.04*s*ss(0,.2,d))*R}
   return (cut?.3:sqrt(max(0,w*w-u*u))*.9+.02*abs(sin(g*8)))*R},{g:cut?[40,.35]:[26,.3],b:[6,cut?.04:.16],r:.7,w:cut?.15:.5})};
 D(-.26,-.08,.52,-.2);D(.3,.16,.5,.34,1);
 A.at(c,.3,.16,.5,.34,()=>{for(let i=0;i<64;i++){const a=i*2.4,d=.17+.43*sqrt(q()),x=cos(a)*d,y=sin(a)*d+.16,g=atan2(y-.1,x);ov(x+.012,y+.016,.034,.022,g,'#401c');ov(x,y,.03,.019,g,'#fc8')}});
},
8(){// 석류
 for(const [x,a] of [[-.16,-.75],[.18,.8],[-.06,-.28],[.1,.32]])lf(x+sin(a)*.1,-.7,.22,a,.3,'d35f87fc9',{n:0,z:0});
 const k=T('d25f98914602c13f58fdaeb9');ba(0,.14,.78,.97,.3,(g,f)=>.02*cos(6*g+1)*ss(.3,1.2,f)+.06*ga(f,.36),(x,y,z)=>{x*=.78;y*=.78;const t=cl((y+.5)/1.12),m=.44*sin(P*t)**.7*(.75+.5*fb(y*5,x*2,2))-abs(x-.05-.07*sin(y*4));
  const w=ss(.05-H1,.05+H1,m),l=ga(m,.07);let C,h=0;
   if(w>0){// 석류알
    const Y=y/.14+x,X=x/.16;let a=9,b=9,id=0,ax=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const J=floor(Y)+j,o=(J&1)/2,I=floor(X-o)+i,r=NT[I*7+J*31&4095],dx=I+o+.15+.7*r-X,dy=J+.15+.7*NT[I*13+J*57+9&4095]-Y,d=hypot(dx,dy);if(d<a){b=a;a=d;id=r;ax=dx+dy}else if(d<b)b=d}
    const e=ss(0,.35,b-a);C=M(k[3],M(k[4],k[5],cl(.4-ax*.7)*.9+id*.3-.1),e);h=z-.15+.11*sqrt(max(0,1-a*a*1.6))*e}
   $=M(M(M(k[0],k[1],ss(.5,.85,n1(G*11+20,F*3)*.5+n1(G*37,F*9)*.3+fb(x*3,y*3)*.3)*.7),k[2],ss(1.4,2.6,F)*.5),k[6],max(l*.5,ss(-H1,H1,m)));if(C)$=M($,C,w);_=w>.5?1.6:m>0?.2:1;
   const s=m>0?z+.05-m*3:z+.05*l;return s+(h-s)*w},{g:[60,.7],b:[9,.18],r:.5,k:8});
},
9(){// 배: 통째로 하나, 가른 것 하나
 const k=T('ea5b72ec7ffddc9ba6b73321a63');ba(.16,-.1,.66,.95,.66,0,(x,y,z)=>{$=M(M(k[0],k[1],ss(.4,.75,fb(x*3+9,y*3))*.6+ss(1.6,3,F)*.4),k[2],ss(.7,.1,F)*.5);return z-.32*ga(F,.24)+.006*n1(x*40+50,y*40+50)},{g:[14,.2],b:[5,.16],r:.4});
 for(let i=0;i<190;i++){const a=q()*7,d=sqrt(q())*.97;ov(.16+cos(a)*d*.66,-.1+sin(a)*d*.627,.01*max(.25,sqrt(1-d*d)),.01,a,'#feb9')}
 tb('16-54 14-68 6-76-6-82',.024,.036,'642b85');
 A.at(c,-.3,.39,.49,0,()=>{c.shadowColor='#0008';c.shadowBlur=.12*Z;c.shadowOffsetY=.05*Z;dot(0,0,.97,lg(.6,-.6,.1,.97,'#d69a50','#a8692c','#6e4014'))});
 // 가로로 자른 단면: 별 모양 씨방 다섯 칸과 씨 다섯
 form(-.35,.34,.47,(x,y)=>{x=(x+.35)/.45;y=(y-.34)/.44;const d=hypot(x,y),g=atan2(x,-y)+9.5,a=((g/P*2.5)%1-.5)*P*.4,u=d*cos(a),v=abs(d*sin(a)),n=fb(x*17+40,y*17+40),t=(u-.07)/.33,W=t>0&&t<1?.105*sin(P*t**.72)**.8:-1,e=.985+.012*cos(g*5)-d;E=e*.44;if(E<-.02)return 0;
  const m=ss(-H1*1.6,H1*1.6,W-v),j=ga(d-.5-.03*cos(g*5),.035)*ga((g*10/P%2)-1,.4),s=hypot(v/.05,(u-.22)/.085)+max(0,u-.24)*2;
  $=M(M(M(k[3],k[4],ss(.35,.8,n)*.4+ss(.75,.2,d)*.35),k[5],j*.6+ga(v-W,.012)*.5*(t>0&&t<1)),k[6],ss(.035,.02,e));$=M($,M(k[4],k[5],.75),m*.9);_=e<.03?.3:1-m*.6;
  if(s<1.15){const w=ss(1.15,.95,s);$=M($,M(k[7],k[8],ss(.2,1,s)*.6),w);_=1.6;return .1-.035*m+w*.05*sqrt(max(0,1.1-s))}
  return .1+.09*sqrt(max(0,1-d*d))+.003*n-.035*m},{g:[30,.4],b:[7,.1],r:.3,w:.2,d:.45});
},
10(){// 늙은호박
 const k=T('b52e93fc9985'),rb=g=>(sin(g*6+.3)**2+.012)**.25;ba(0,.17,.84,.8,.62,(g,f)=>(.045*rb(g)-.035)*ss(1,1.8,f)*(1-.4*ss(2,3,f)),(x,y,z)=>{const s=rb(G),n=fb(x*4+9,y*4);$=M(k[3],M(M(k[0],k[1],s*.8+n*.4-.1),k[2],ss(.5,.75,n)*.4*s),ss(.1,.6,F));return z-.3*ga(F,.34)-.085*(1-s)*ss(.1,.8,F)},{g:[24,.18],b:[5,.15],r:.4});
 tb('8-31 14-32 20-34 27-37',.024,.02,'573896');lf(.35,-.42,.4,1.1,.5,'3627a4ab5',{m:[[0,1.08],[.78,1.02],[-.78,1.02],[1.6,.86],[-1.6,.86]],b:.28,z:-.07,w:.3});
 tb('0-34-2-50-10-62-26-70',.12,.085,'673ba6',{g:[20,.1]});
}},
BG='99c 56a 336,9ef 28a 045,b71 740 420,2a7 154 032,fce d69 725,9cf 37d 127,b52 721 410,dcf 85d 428,fbe c39 607,db7 963 531,75f 31a 104'.split(',').map(s=>s.split(' ').map(v=>'#'+v));
return {ball:1,
draw(g,t,r){for(let i=0;i<8;i++)leaf(i);c=g;q=seeded(ID='nut'+t);Z=r;K=COL[t];const [a,b,d]=BG[t];c.save();c.scale(r,r);dot(0,0,.97,rg(a,[.5,b],[.86,d],d));
 // 열매 뒤에 떠다니는 잎과 가루
 if(t>1)for(let i=0;i<7;i++){const a=i*.9+q()*.4,d=.7+q()*.12;A.at(c,cos(a)*d,sin(a)*d,.12+q()*.06,q()*7,x=>x.drawImage(leaf((i+t)%8),-1,-1,2,2));dot(cos(a+.4)*d,sin(a+.4)*d,.01+q()*.012,'#fea')}c.restore()},
gloss(g,t,r){c=g;q=seeded(ID='nug'+t);Z=r;K=COL[t];c.save();c.scale(r,r);c.save();dot(0,0,.965,'#0000');c.clip();U[t]();c.restore();
 // 유리 테: 둘레는 단계 색, 왼쪽 위는 하얀 빛, 오른쪽 아래는 되비친 빛
 dot(0,0,.975,rg([.8,K+'00'],[.89,K+'66'],[.95,K+'dd'],K));
 c.lineWidth=.022;c.beginPath();c.arc(0,0,.955,0,7);c.strokeStyle=lg(-.68,-.68,.68,.68,'#fff',[.3,'#fff3'],[.6,'#fff0'],[.85,'#fff6'],'#fffc');c.stroke();
 ov(.44,.72,.13,.03,-.55,'#fff7');c.rotate(-.78);c.beginPath();c.arc(0,0,.89,-P/2-.6,-P/2+.6);c.quadraticCurveTo(0,-.8,-.503,-.734);c.fillStyle=lg(0,-.89,0,-.72,'#fffd','#fff2');c.fill();c.restore()},
// 흩날리는 가을 잎
bit(g,s,f){if(f.i&2)return;const w=s*(1.8+f.i*7%5*.25);g.drawImage(leaf(f.i%8),-w/2,-w/2,w,w)}}};
