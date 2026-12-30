/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별빛 요격대 배경 '꽃잎 은하'(2027-05-17): 양옆 화면 밖에 핀 커다란 꽃의 꽃잎이 들어오고, 먼 곳에 장미 모양 나선 은하와 민들레 홀씨 같은 별 무리가 있다. 빈 자리에서는 봉오리 하나가 천천히 피었다가 꽃잎을 바람에 날린다
// 단계마다 빛깔이 바뀐다: 장밋빛 보라 → 붉은 장미 → 달빛 청록
// 화소를 하나하나 칠하는 무거운 그림이라, 시작할 때는 별만 뿌려 두고 판이 도는 동안 한 장에 몇 ms 씩 구워(over), 다 되면 스르르 피어난다
(()=>{
const {sin,cos,exp,pow,abs,sqrt,min,max,round,atan2,PI}=Math,TAU=PI*2,W=360,H=640,K=1.7,F32=n=>new Float32Array(n),cl=v=>v<0?0:v>1?1:v;
const rnd=s=>()=>(s=s*16807%2147483647)/2147483647,hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),cvs=(w,h,k)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);const x=c.getContext('2d');x.scale(k,k);x.lineCap=x.lineJoin='round';return[c,x]};
const glow=(x,a,b,r,c,al)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,c);g.addColorStop(1,c+'00');x.globalAlpha=al;x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)};
// 밝기 0~1 → 색(그늘, 어두움, 본색, 밝음, 말린 끝)
const ramp=S=>{const T=F32(768),C=S.map(hex);for(let i=0;i<256;i++){const f=i/255*(C.length-1),k=min(C.length-2,f|0);for(let j=0;j<3;j++)T[i*3+j]=C[k][j]+(C[k+1][j]-C[k][j])*(f-k)}return T};
/* 장미 한 송이: 안쪽 잎이 앞, 황금각으로 돌아가며 겹친다. 각도 창(가운데 c0, 반너비 hw)을 NT 칸으로 나눠 칸 j·잎 i 마다
   셈한다(bake 를 걸음마다 부른다). L 잎 끝까지 거리, M 앞 잎들의 가장 먼 끝(그림자), S 기운 만큼 줄인 두께, N 빛 받는 정도(왼쪽 위 빛), Z 말린 폭, E 잎맥 */
const rose=({x,y,R,n,NT,c0=0,hw=PI,r0,ro=0,tilt=1,sd,w,lip,al,wv,pt,ec=0,br=1})=>{const r=rnd(sd),q=n*NT,L=F32(q),M=F32(q),S=F32(q),N=F32(q),Z=F32(q),E=F32(q),mx=F32(NT),V=F32(2048),st=hw*2/NT,P=[];
 for(const [m,a] of [[72,.52],[190,.38],[430,.1]]){const T=Array.from({length:m+1},r);for(let j=0;j<2048;j++){const f=j/2048*m,i=f|0;V[j]+=(T[i]+(T[(i+1)%m]-T[i])*(f-i))*a}}
 for(let i=0;i<n;i++){const t=(i+.5)/n;P.push([i*2.39996+(r()-.5)*.5,w*(1.5-t*.6)*(.85+r()*.3),R*(r0+(1-r0)*pow(t,.86))*(.96+r()*.08),r()*TAU,r()*TAU,lip*R*(.75+r()*.6),r()*2048|0])}
 const col=(j,e)=>{for(;j<e;j++){const an=c0-hw+j*st;let pm=0;for(let i=0;i<n;i++){const [a,o,rr,b,c,li,ov]=P[i],z=j*n+i;let d=an-a;d-=TAU*round(d/TAU);const u=d/o,u2=u*u;M[z]=pm;if(u2<2.5){const g=rr*(1-.34*u2-.34*u2*u2+wv*(sin(d*4+b)+.5*sin(d*9+c)+.2*sin(d*21+b))+pt*exp(-u2*26)+ec*sin(d*1.5+c));if(g>0){L[z]=g;Z[z]=li*(.3+.9*cl(1-u2*.9))*(.8+.36*sin(d*6+c));if(g>pm)pm=g}}E[z]=V[((an+9)*326+ov|0)&2047]}mx[j]=pm}},
 slope=()=>{for(let z=0;z<q;z++){const l=L[z],a=L[z+2*n]||l,b=L[z-2*n]||l,g=l?(a-b)/(4*st*l):0,an=c0-hw+(z/n|0)*st-Math.atan(g)+ro;S[z]=1/sqrt(1+g*g);N[z]=-(cos(an)*.58+sin(an)*.81)}};
 return{x,y,R,n,NT,c0,hw,br,L,M,S,N,Z,E,mx,tilt,al,c:cos(ro),s:sin(ro),*bake(){for(let j=0;j<NT;j+=100){col(j,min(NT,j+100));yield}slope();yield}}};
// 부드러운 얼룩(성운의 짙고 옅음). 위아래가 이어지고, 바둑판 결이 안 보이게 자리를 물결로 흩는다
const cloud=r=>{const T=[180,720].map(m=>Array.from({length:m},r)),one=(T,gx,gy,X,Y)=>{const i=X|0,j=Y|0,u=X-i,t=Y-j,a=u*u*(3-2*u),b=t*t*(3-2*t),p=(j%gy)*gx,q=((j+1)%gy)*gx,m=i%gx,n=(i+1)%gx;return(T[p+m]+(T[p+n]-T[p+m])*a)*(1-b)+(T[q+m]+(T[q+n]-T[q+m])*a)*b};return(x,y)=>{const u=x+13*sin(y*.0589+x*.021+1),v=y+13*sin(x*.05+y*.0393+2);return one(T[0],10,18,u/40+2,v/35.6+18)*.65+one(T[1],20,36,u/19+4,v/17.8+36)*.35}};
// 화소마다 어느 잎의 어디인지 찾아 칠한다. k = 한 칸에 화소 몇 개. 잎 끝은 뒤의 잎과 섞어 매끈하게. g 를 주면 양옆 안개와 은하의 팔도. 몇 줄씩 나눠 부른다(변수를 밖에 두면 느려져 한 함수에 다 넣었다)
const ARM=2.1,painter=(RS,k,x0,y0,wu,hu,TA,TB,ns,g)=>{const w=Math.ceil(wu*k),h=Math.ceil(hu*k),[c,q]=cvs(w,h,1),I=q.createImageData(w,h),D=I.data,sh=.5/k;
 return{c,rows:h,go(Y,Y1){for(;Y<Y1&&Y<h;Y++)for(let X=0;X<w;X++){const px=x0+(X+.5)/k,py=y0+(Y+.5)/k;let f=-1,cr=0,cg=0,cb=0,ca=0;
   if(g){const x=px-g.x,y=py-g.y,u=x*g.c+y*g.s,v=(y*g.c-x*g.s)/g.tilt,q=sqrt(u*u+v*v)/g.R,a=cl((abs(px/180-1)-.25)*1.1)*.8;let e=0;if(q>.8&&q<2.3){const w=.5+.5*cos(2*(atan2(v,u)-ARM*Math.log(q)));e=w*w*cl((q-.8)*4)*pow((2.3-q)/1.5,1.3)}
    if(a+e>.01){f=ns(px,py);const z=(cl(.1+.34*f+.2*e)*255|0)*3,h=min(1,e*2.5);ca=cl(a*f+e*f*.95);cr=(TB[z]+(TA[z]-TB[z])*h)*ca;cg=(TB[z+1]+(TA[z+1]-TB[z+1])*h)*ca;cb=(TB[z+2]+(TA[z+2]-TB[z+2])*h)*ca}}
   for(let si=0;si<RS.length;si++){const S=RS[si],dx=px-S.x,R=S.R;let dy=py-S.y;if(dy>320)dy-=H;else if(dy<-320)dy+=H;if(dx*dx+dy*dy>R*R*1.35)continue;const a=dx*S.c+dy*S.s,b=(dy*S.c-dx*S.s)/S.tilt,L=S.L,n=S.n;let d=atan2(b,a)-S.c0;if(d<-PI)d+=TAU;d=(d/S.hw+1)*.5;if(d<0||d>1)continue;
    const j=min(S.NT-1,d*S.NT|0),o=j*n,r=sqrt(a*a+b*b)-sh,m=S.mx[j];if(r>m*1.25+30)continue;if(f<0)f=ns(px,py);let i=0,cv=1;while(i<n&&r>=L[o+i])i++;let q=i;if(i<n){cv=(L[o+i]-r)*k*S.S[o+i];if(cv<1){q++;while(q<n&&r>=L[o+q])q++}}
    for(;;q=i){let e=.5,al,hu=.4;const z=o+q;if(q<n){const D=(L[z]-r)*S.S[z],t=q/n,u=D/S.Z[z],lt=S.N[z],p=(u-.24)/.5,s=(u-1.35)/.6;
      e=.19+.2*exp(-D/(R*.22))+.46*exp(-p*p)*(.6+.52*lt)-.1*exp(-s*s)-.05*lt;if(lt<0)e-=lt*.3*exp(-D/(R*.15))*(1-exp(-u*2));
      e*=(.78+.44*S.E[z])*(1-.8*exp((S.M[z]-r)/(R*.07)))*(.6+.8*f)*(1-.25*t*t)*S.br;al=S.al*(1-.2*t*t*t)*(q===i?cl(cv):1);hu=cl(.3-lt*.3+(f-.5)*1.2)}else al=exp((m-r)/(R*.06))*(S.gl??.42)*S.al*f;
     const y=(cl(e)*255|0)*3,M=1-al,A=(1-hu)*al,B=hu*al;cr=cr*M+TA[y]*A+TB[y]*B;cg=cg*M+TA[y+1]*A+TB[y+1]*B;cb=cb*M+TA[y+2]*A+TB[y+2]*B;ca=ca*M+al;if(q===i)break}}
   if(ca>.004){const z=(Y*w+X)*4;D[z]=cr/ca;D[z+1]=cg/ca;D[z+2]=cb/ca;D[z+3]=ca*255}}},end(x){q.putImageData(I,0,0);if(x){x.globalAlpha=1;x.drawImage(c,x0,y0,w/k,h/k)}return c}}};
/* 양옆의 큰 꽃: 가운데(fx,fy)가 화면 밖이라 꽃잎 끝만 들어온다. 앞줄 다섯 장과 뒷줄 네 장. 각도 칸마다 L 잎 끝까지 거리, M 앞 잎의 끝(그림자), S 기운 만큼 줄인 두께, N 빛, Z 말린 폭, U 잎 안의 좌우 자리.
   VN 고르지 않은 간격의 가는 결(골 옆은 살짝 밝다), VB 넓은 결 */
const vein=()=>{const r=rnd(77),A=F32(2048),B=F32(2048);for(const [m,a] of [[60,.5],[170,.35],[430,.15]]){const T=Array.from({length:m+1},r);for(let j=0;j<2048;j++){const f=j/2048*m,i=f|0;B[j]+=(T[i]+(T[(i+1)%m]-T[i])*(f-i))*a}}
 for(let p=6;p<2040;p+=9+r()*17){const d=.35+r()*.65,w=1+r()*1.1;for(let e=-7;e<8;e++){const z=p+e&2047,g=z-p;A[z]+=d*(.45*exp(-((g-2.6)**2)/(w*w*1.6))-exp(-g*g/(w*w)))}}return[A,B]};
function* wing([fx,fy,R,sd,ro],V,TA,TB,wv,cu,DC){const lf=fx<0,c0=lf?0:PI,hw=1.2,NT=900,n=9,st=hw*2/NT,q=NT*n,r=rnd(sd),L=F32(q),M=F32(q),S=F32(q),N=F32(q),Z=F32(q),U=F32(q),T=F32(NT),mx=F32(NT),lb=F32(n),[VN,VB]=VE=VE||vein(),
 P=[0,1,-1,2,-2,.5,-.5,1.5,-1.5].map((k,i)=>({a:c0+k*.74+ro+(r()-.5)*.22,o:.44*(.92+r()*.18),R:R*(i<5?.78:1)*(.95+r()*.1),s:r()<.5?-1:1,cu:.45+r()*.6,b:r()*TAU,c:r()*TAU,v:r()*2048|0,h:.2+r()*.4,p:.32+r()*.18,q:.32+r()*.22,t:r()*1.4-.7}));
 for(let j=0;j<NT;j++){const an=c0-hw+j*st;T[j]=sin(an)*.58-cos(an)*.81;let pm=0;for(let i=0;i<n;i++){const p=P[i],z=j*n+i;let d=an-p.a;d-=TAU*round(d/TAU);const u=d/p.o,u2=u*u,u4=u2*u2;M[z]=pm;U[z]=u;if(u2>1.8)continue;
   const g=p.R*(1-.1*u2-.24*u4-.34*u4*u4+wv*(.013*sin(u*4.6+p.b)+.011*sin(u*10.5+p.c)+.005*sin(u*23+p.b))+cu*exp(-u2*90)-.016*exp(-((u-p.t)**2)*150));if(g<=0)continue;
   L[z]=g;Z[z]=.075*p.R*(.1+p.cu*exp(-(((u*p.s-p.p)/.36)**2))+p.h*exp(-(((u*p.s+p.q)/.26)**2)))*(1-.7*exp(-u2*60))*(1+.16*sin(u*7+p.c))*pow(cl((1.04-abs(u))*2.4),1.5);if(g>pm)pm=g}mx[j]=pm;if(j%150==149)yield}
 for(let z=0;z<q;z++){const l=L[z],a=L[z+2*n]||l,b=L[z-2*n]||l,g=l?(a-b)/(4*st*l):0,an=c0-hw+(z/n|0)*st-Math.atan(g);S[z]=1/sqrt(1+g*g);N[z]=-(cos(an)*.58+sin(an)*.81)}yield;
 const k=K,far=lf?-fx:fx-W,h1=sqrt((R*1.07)**2-far*far)+16,w=Math.ceil((R*1.07-far+16)*k),h=Math.ceil(h1*2*k),x0=lf?0:W-w/k,y0=round((fy-h1)*k)/k,[c,x]=cvs(w,h,1),I=x.createImageData(w,h),D=I.data;
 for(let Y=0;Y<h;Y++){if(Y%14==13)yield;for(let X=0;X<w;X++){const dx=x0+(X+.5)/k-fx,dy=y0+(Y+.5)/k-fy;let d=atan2(dy,dx)-c0;if(d<-PI)d+=TAU;d=(d/hw+1)*.5;if(d<0||d>=1)continue;
  const jf=max(0,min(NT-1.01,d*NT-.5)),j=jf|0,jr=jf-j,O=j*n,r=sqrt(dx*dx+dy*dy)-.5/k,m=mx[j];if(r>m+16)continue;const l=lb;for(let i=0;i<n;i++)l[i]=L[O+i]+(L[O+n+i]-L[O+i])*jr;let cr=0,cg=0,cb=0,ca=0,i=0,cv=1;while(i<n&&r>=l[i])i++;let q=i;if(i<n){cv=(l[i]-r)*k*S[O+i];if(cv<1){q++;while(q<n&&r>=l[q])q++}}
  for(;;q=i){let e=.5,al,hu=.4;const z=O+q;if(q<n){const p=P[q],D=(l[q]-r)*S[z],u=U[z]+(U[z+n]-U[z])*jr,w=Z[z]+(Z[z+n]-Z[z])*jr,lt=N[z],tx=T[j],t=r/l[q],ed=D/R,cu=u-.4*p.cu*p.s*(1-t)*(1-t),ve=VN[u*(1+.3*(1-t))*135+p.v&2047],nb=VB[u*(1+.2*(1-t))*300+p.v&2047],c2=cu*cu;
    // 면: 안쪽으로 오목한 그릇. 빛을 등진 가장자리 안쪽은 어둡고 마주 보는 쪽은 밝다. 가운데 골과 물결 주름, 결
    e=.33+.1*exp(-ed/.1)-lt*.2*exp(-ed/.22)-tx*cu*1.17*exp(-c2*60)-.13*exp(-c2*1300)*cl(1.2-t*t*1.15)+tx*cos(u*10.5+p.c)*.11*exp(-ed/.12)*wv;e*=(1+.24*ve*cl(D/12))*(.74+.52*nb)*(.5+.5*cl((t-.4)*2));
    // 말린 끝: 앞으로 굴러 나온 둥근 단. 단면의 각도로 빛을 받고, 바로 안쪽에 그늘을 드리운다
    if(w>.5){e*=1-(.42+.36*max(0,lt))*exp(-max(0,D-w)/(R*.035))*cl(w/2.5);const f=(D/w-.5)*2.7,b=(.3+.5*max(0,cos(f)*.7-sin(f)*lt*.75)+.07*lt)*(1+.09*ve+.1*(nb-.5));e+=(b-e)*cl((w-D)*k*.8+.5)*cl(w/1.4)}
    e*=(1-.8*exp((M[z]-r)/(R*.075)))*(1-.2*q/n);al=q===i?cl(cv):1;hu=cl(.12+1.5*(1-t)-lt*.18+.2*(nb-.5))}else al=exp((m-r)/(R*.05))*.3*cl((m+16-r)/9);
   const y=(cl(e)*255|0)*3,m1=1-al,A=(1-hu)*al,B=hu*al;cr=cr*m1+TA[y]*A+TB[y]*B;cg=cg*m1+TA[y+1]*A+TB[y+1]*B;cb=cb*m1+TA[y+2]*A+TB[y+2]*B;ca=ca*m1+al;if(q===i)break}
  if(ca>.004){const z=(Y*w+X)*4;D[z]=cr/ca;D[z+1]=cg/ca;D[z+2]=cb/ca;D[z+3]=ca*255}}}
 x.putImageData(I,0,0);yield;
 // 끝의 가는 빛 줄과 거기 앉은 별 가루
 x.setTransform(k,0,0,k,-x0*k,-y0*k);x.globalCompositeOperation='lighter';x.lineCap='butt';x.strokeStyle=DC[0];const B=[0,1,2,3,4].map(()=>new Path2D()),at=(j,l)=>{const t=c0-hw+(j+.5)*st;return[fx+cos(t)*l,fy+sin(t)*l]};
 for(let i=0;i<n;i++)for(let j=0;j<NT-5;j+=4){const z=j*n+i,z2=z+4*n,l=L[z],l2=L[z2];if(l<=M[z]+1||l2<=M[z2]+1)continue;const b=B[min(4,cl((.5+.5*N[z])*(.5+.9*VB[j*3+i*99&2047])*(1-i/n*.4)*.8)*5|0)];b.moveTo(...at(j,l-.6));b.lineTo(...at(j+4,l2-.6))}
 for(let i=0;i<5;i++){x.globalAlpha=.06+i*.12;x.lineWidth=.5+i*.16;x.stroke(B[i])}
 for(let i=0;i<420;i++){const j=r()*NT|0,z=j*n+r()*n|0,l=L[z]+(r()+r()+r()-1.6)*R*.05;if(l<M[z]||!L[z])continue;const [a,b]=at(j,l),s=r()<.08?1.5:.75;x.globalAlpha=.12+r()*.5;x.fillStyle=DC[r()*3|0];x.fillRect(a,b,s,s)}
 return[c,x0,y0,w/k,h/k]}
let VE;
// 민들레 홀씨 하나: 가는 살 끝에 솜털 일곱 가닥, 그 끝에 작은 별
const seed=(p,dots,r,a,b,an,l,z)=>{const c=cos(an),s=sin(an),ex=a+c*l,ey=b+s*l;p.moveTo(a,b);p.lineTo(ex,ey);for(let i=0;i<7;i++){const t=an+(i-3)*.3+(r()-.5)*.1,m=z*(.8+r()*.35)*(1-abs(i-3)*.07);p.moveTo(ex,ey);p.quadraticCurveTo(ex+c*m*.4,ey+s*m*.4,ex+cos(t)*m,ey+sin(t)*m)}dots.push([ex,ey,.5+r()*.6])};
const fuzz=(x,P,dots,lw=[.35,.45],al=[.12,.24])=>{x.strokeStyle='#cfd0f4';P.forEach((p,i)=>{x.globalAlpha=al[i];x.lineWidth=lw[i];x.stroke(p)});x.fillStyle='#eceeff';for(const [a,b,z] of dots){x.globalAlpha=.24+z*.4;x.fillRect(a-z/2,b-z/2,z,z)}};
// 홀씨 별 무리: 공 모양으로 뻗은 살. 바람 받은 쪽(wa)은 이미 날아가 흩어진다
const puff=(x,a,b,R,sd,wa)=>{const r=rnd(sd),P=[new Path2D(),new Path2D()],D=[];
 for(let i=0;i<66;i++){const u=r()*2-1,t=r()*TAU;let d=t-wa;d-=TAU*round(d/TAU);if(abs(d)<.75&&r()<.86)continue;seed(P[u>0?1:0],D,r,a+cos(t)*R*.08,b+sin(t)*R*.08,t,R*.7*sqrt(1-u*u),R*.2)}
 for(let i=0;i<9;i++){const q=1.1+pow(r(),.8)*2.4,t=wa+(r()-.5)/q*1.6;seed(P[1],D,r,a+cos(t)*R*q,b+sin(t)*R*q-q*q*R*.05,wa+(r()-.5)*1.1,R*.34,R*.22)}
 fuzz(x,P,D);glow(x,a,b,R*.9,'#8f8fd0',.14);glow(x,a,b,R*.16,'#d9d4f4',.45)};
// 하늘 세 장: bg 바탕, g 멀리 번진 빛, A·B 꽃잎 끝과 속의 빛깔(밝기 다섯 단계), C 날리는 작은 꽃잎의 끝 빛깔(붉은 총알과 갈리게 자주로), Q 먼 장미 은하, R 양옆 큰 꽃 [가운데 x, y, 길이, 씨, 돌린 각], wv·cu 잎 끝의 물결과 뾰족함, F 홀씨 별 무리, b 봉오리 자리, d 큰 꽃잎이 떠 있는 빈 틈 둘
const Q={n:20,NT:720,r0:.05,tilt:.74,w:1.25,lip:.075,al:.96,wv:.02,pt:.05,br:1.28};
const SKY=[
 {bg:'#080a20',g:[[70,430,230,'#1c2a6a',.4],[300,60,190,'#3a1c58',.34]],A:['#140722','#32143f','#6a3259','#a5657f','#e0b3c0'],B:['#0a0a2a','#1d1c50','#44407a','#7872aa','#beb8dc'],Q:{x:232,y:176,R:104,ro:.5,sd:5},R:[[-92,96,164,23,-.1],[-98,530,150,40,.3],[466,394,198,35,.1]],wv:1,cu:.032,F:[[100,262,28,71,-.06],[262,566,17,23,-2.3]],b:[160,16],d:[[52,302],[302,26]]},
 {bg:'#0f060f',g:[[280,470,230,'#3c1026',.42],[60,80,190,'#2a1040',.36]],A:['#16040c','#3e0c1e','#7a2436','#b45a5e','#ecb8ae'],C:['#15040f','#3b0c2e','#72244f','#a8587e','#e2b2c4'],B:['#10061e','#2a1038','#54264e','#8a5070','#d0a8b8'],Q:{x:126,y:236,R:104,ro:2,sd:8},R:[[456,104,166,30,.2],[454,566,146,43,-.2],[-104,470,196,46,0]],wv:.6,cu:.05,F:[[226,410,28,37,-2.4],[92,86,16,51,-.6]],b:[214,536],d:[[50,14],[306,334]]},
 {bg:'#031419',g:[[60,520,240,'#0b444c',.5],[300,250,200,'#123a56',.4]],A:['#0a1024','#1a3052','#456a90','#92b0c8','#e8ecf2'],B:['#0a0c2c','#1c2358','#3e4c8a','#7c8cc0','#ced4f0'],Q:{x:206,y:300,R:100,ro:3.4,sd:15},R:[[-94,252,160,36,.1],[458,560,150,42,.25],[466,112,194,60,-.1]],wv:1.3,cu:-.03,F:[[140,494,29,83,-.8],[196,112,17,29,-2.2]],b:[236,560],d:[[58,574],[316,398]]}];
const dot=(x,a,b,al,c,z)=>{x.globalAlpha=al;x.fillStyle=c;x.fillRect(a,(b+H)%H,z,z)},at=(S,j,r)=>{const t=S.c0-S.hw+(j+.5)/S.NT*2*S.hw,a=cos(t)*r,b=sin(t)*r*S.tilt;return[S.x+a*S.c-b*S.s,S.y+a*S.s+b*S.c]},
 // 말린 끝의 가는 빛 줄: 밝기 다섯 단계로 모아 긋는다
 lips=(x,S,col)=>{const n=S.n,B=[0,1,2,3,4].map(()=>new Path2D());for(let i=0;i<n;i++)for(let j=0;j<S.NT;j+=4){const z=j*n+i,z2=(j+4)%S.NT*n+i,l=S.L[z],l2=S.L[z2];if(l<=S.M[z]+1||l2<=S.M[z2]+1)continue;const b=B[min(4,cl((.5+.5*S.N[z])*(.5+.9*S.E[z])*(1-i/n*.4)*.8)*5|0)];b.moveTo(...at(S,j,l-.8));b.lineTo(...at(S,j+4,l2-.8))}
  x.globalCompositeOperation='lighter';x.strokeStyle=col;for(let i=0;i<5;i++){x.globalAlpha=.05+i*.1;x.lineWidth=.5+i*.16;x.stroke(B[i])}};
// 하늘 한 장 굽기(걸음마다 쉰다): 먼저 n 에 별(홀씨 별 무리, 은하의 별 팔 둘, 먼 별)을 뿌려 바로 보이게 하고, 그 위에 얹을 장미 성운과 양옆 꽃을 따로 그려 돌려준다
function* bakeSky(o,n){const V=SKY[o.v],TA=ramp(V.A),TB=ramp(V.B),DC=[V.A[4],V.B[4],'#efeaff'],r=rnd(90+o.v),ns=cloud(r),[c,x]=cvs(W,H,K),g=rose({...Q,...V.Q}),
 arm=(i,t,k)=>{const q=.82+t*1.35,a=(i%2)*PI+ARM*Math.log(q)+(r()+r()+r()-1.5)*(.34+t*.2)*k,X=cos(a)*g.R*q,Y=sin(a)*g.R*q*g.tilt;return[g.x+X*g.c-Y*g.s,g.y+X*g.s+Y*g.c]};
 n.globalAlpha=1;n.fillStyle=V.bg;n.fillRect(0,0,W,H);for(const [a,b,R,c,l] of V.g)for(const y of [-H,0,H])glow(n,a,b+y,R,c,l);
 n.lineCap='round';n.globalCompositeOperation='lighter';for(const f of V.F){puff(n,...f);yield}n.globalCompositeOperation='source-over';
 for(let i=0;i<1300;i++){const t=pow(r(),.9);dot(n,...arm(i,t,1),(1-t)*(.12+r()*.6),DC[r()*3|0],r()<.06?1.4:.7);if(i%450==9)yield}
 for(let i=0;i<340;i++)dot(n,r()*W,r()*H,.12+r()*.5,r()<.4?'#c9c4f0':'#f2f4ff',r()<.07?1.4:.7);yield;
 {const [b,x]=cvs(W,H,K);x.drawImage(n.canvas,0,0,W,H);o.b=b}yield*g.bake();
 for(const p of [painter([g],1,g.x-116,g.y-104,232,208,TA,TB,ns),painter([],.46875,0,0,W,H,TA,TB,ns,g)]){for(let y=0;y<p.rows;y+=14){p.go(y,y+14);yield}p.end(x);yield}
 lips(x,g,V.A[4]);yield;
 for(let i=0;i<700;i++){const z=(r()*g.NT|0)*g.n+(pow(r(),.7)*g.n|0),l=g.L[z];if(l>g.M[z])dot(x,...at(g,z/g.n|0,l+(r()+r()+r()-1.3)*g.R*.045),.12+r()*.5,DC[r()*3|0],r()<.07?1.5:.75)}
 for(let i=0;i<150;i++)dot(x,r()*W,r()*H,.12+r()*.5,'#e4e2fb',.7);glow(x,g.x,g.y,g.R*.5,V.B[3],.24);yield;x.globalCompositeOperation='source-over';
 // 은하의 팔을 따라 흩날리는 작은 꽃잎
 for(let i=0;i<72;i++){const t=pow(r(),.7),s=(3.2+pow(r(),2)*7)*(1-t*.25),[a,b]=arm(i,.1+t*.95,.8);x.save();x.globalAlpha=(1-t*.7)*(.45+r()*.4);x.translate(a,b);x.rotate(r()*TAU);ink(x,PD(o.v)[i%8*4],s/23);x.restore();if(i%12==0)yield}
 for(const q of V.R){const [p,a,b,w,h]=yield*wing(q,V,TA,TB,V.wv,V.cu,DC);x.globalAlpha=1;for(const y of [-H,0,H])if(b+y<H&&b+h+y>0)x.drawImage(p,a,b+y,w,h);yield}
 x.getImageData(0,0,1,1);return c}
/* 떠가는 꽃잎: 밑동이 좁고 끝이 뒤로 말린 장미 잎을 입체 그물로 휘어 놓고, 바람에 앞뒤로 까딱이는 N장. 화소마다 빛을 따로 셈해 벨벳처럼(비스듬한 면이 밝다).
   끝은 그물이 아니라 화소에서 둥글게 다듬어 모로 서도 모나지 않는다. 한 장은 그 차례가 처음 올 때 굽고, 빈 테두리는 잘라 칠하는 넓이를 줄인다.
   모양(밝기, 두 빛깔이 섞이는 정도, 덮임)은 한 번만 굽고 단계마다 빛깔만 입힌다 */
const ink=(x,o,s)=>x.drawImage(o.c,o.x*s,o.y*s,o.w*s,o.h*s),petal=(sd,N,Z,k,pw,a1,a2,gz,vs)=>{const r=rnd(sd),nu=14,nv=18,st=nu+1,m=st*(nv+1),p0=r()*6,p1=r()*6,P=F32(m*3),Q=F32(m*3),w=Z*k|0,zb=F32(w*w),X=F32(m),Y=F32(m),G=F32(m),B=F32(m*3),OF=[-w-1,-w,1-w,-1,1,w-1,w,w+1];let II;
 for(let i=0;i<st;i++){const u=i/nu*2-1,q=u*u,ln=1.32*(1-.07*q+.05*u+.02*sin(u*4+p0)),e=max(0,abs(u)-.55);let y=.62,z=.05;for(let j=0;j<=nv;j++){const v=j/nv,h=pw*1.04*pow(sin(PI*(.05+v*.62)),.95),c=(j*st+i)*3,ro=pow(max(0,v-.58)/.42,1.7),ph=-.62+1.2*v-(1.05+1.15*u)*ro;P[c]=u*h*(1-e*e*.25);P[c+1]=y;P[c+2]=z+.72*q*h*(1.1-.5*v)*min(1,v*6)-e*e*2.2*v+.05*v*sin(u*4.4+p1);y-=cos(ph)*ln/nv;z+=sin(ph)*ln/nv}}
 for(let j=0;j<=nv;j++)for(let i=0;i<st;i++){const g=(a,b,o)=>P[a*3+o]-P[b*3+o],c=j*st+i,l=c-(i>0),R=c+(i<nu),d=c-(j>0)*st,U=c+(j<nv)*st,n=[0,1,2].map(o=>g(U,d,(o+1)%3)*g(R,l,(o+2)%3)-g(U,d,(o+2)%3)*g(R,l,(o+1)%3)),s=1/(sqrt(n[0]**2+n[1]**2+n[2]**2)||1);for(let o=0;o<3;o++)Q[c*3+o]=n[o]*s}
 const one=f=>{VE=VE||vein();const q=f/(N-1||1),a=a1+(a2-a1)*q,b=.5*sin(q*3+p0),g=gz+.35*sin(q*4+p1),A=[cos(a),sin(a),cos(b),sin(b),cos(g),sin(g)],S=(M,c)=>{const y=M[c+1]*A[0]-M[c+2]*A[1],z=M[c+1]*A[1]+M[c+2]*A[0],x=M[c]*A[2]+z*A[3];return[x*A[4]-y*A[5],x*A[5]+y*A[4],z*A[2]-M[c]*A[3]]};
  for(let c=0;c<m;c++){const p=S(P,c*3),s=k*Z*.66/(1-p[2]*.25);X[c]=w/2+p[0]*s;Y[c]=w/2+p[1]*s;G[c]=p[2];B.set(S(Q,c*3),c*3)}
  const I=II||(II=new ImageData(w,w)),H=I.data;zb.fill(-9);H.fill(0);
  const tri=(a,b,c)=>{const xo=X[a],yo=Y[a],x1=X[b]-xo,y1=Y[b]-yo,x2=X[c]-xo,y2=Y[c]-yo,T=1/(x1*y2-x2*y1);if(abs(T)>5)return;const xa=max(0,Math.ceil(min(xo,X[b],X[c]))),xb=min(w-1,max(xo,X[b],X[c])|0),yb=min(w-1,max(yo,Y[b],Y[c])|0),ua=a%st*3,ub=b%st*3,uc=c%st*3,va=(a/st|0)/nv,vb=(b/st|0)/nv,vc=(c/st|0)/nv;
   for(let py=max(0,Math.ceil(min(yo,Y[b],Y[c])));py<=yb;py++)for(let px=xa;px<=xb;px++){const p=px-xo,q=py-yo,s=(p*y2-x2*q)*T,t=(x1*q-p*y1)*T,o=1-s-t;if(s<-1e-3||t<-1e-3||o<-1e-3)continue;const z=G[a]*o+G[b]*s+G[c]*t,i=py*w+px;if(z<=zb[i])continue;
    const u=ua*o+ub*s+uc*t,v=va*o+vb*s+vc*t,U=u/21-1,b1=max(0,v-.52)/.48,ed=pow(pow(abs(U),2.7)+pow(b1,2.7),.37)+.022*sin(U*7+p0)*b1+.016*sin(U*15+p1)*b1;if(ed>.99)continue;zb[i]=z;const lw=(.15+.075*sin(U*3.6+p1)+.03*sin(U*10+p0))*cl(v*2.6-.75),D=1-ed;
    let nx=B[a*3]*o+B[b*3]*s+B[c*3]*t,ny=B[a*3+1]*o+B[b*3+1]*s+B[c*3+1]*t,nz=B[a*3+2]*o+B[b*3+2]*s+B[c*3+2]*t;const bk=nz<0,l=(bk?-1:1)/(sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=l;ny*=l;nz*=l;
    const vn=VE[0][U*(1.3-.3*v)*110+sd*9&2047],li=nz*.62-nx*.5-ny*.6,g=1-nz,d=1-v,e=((bk?.24:.17)+(li>0?bk?.36:.27:.1)*li+.22*g*g-.12*d*d-(bk?-.03:.13)*exp(-U*U*300)*(1-v*v))*(1+vs*vn)*(1-.5*exp(-max(0,D-lw)/.09)*cl(lw*9))*(D<lw?0:1)+(D<lw?(.26+(bk?.1:0)+.34*cos((D/lw-.5)*2.6)*(.62+.6*li))*(1+vs*vn):.2*pow(cl((ed-.9)/.09),2)*(.5+.5*li)),j=i*4;H[j]=cl(e)*255;H[j+1]=cl(1.05-1.5*v+(bk?.1:0))*255;H[j+3]=255}};
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const c=j*st+i;tri(c,c+1,c+st+1);tri(c,c+st+1,c+st)}
  // 가장자리와 접힌 줄을 둘레와 섞어 매끈하게
  const lim=(M,f)=>max(2,min(w-3,f(...M)|0)),ya=lim(Y,min)-1,yb=lim(Y,max)+1,xa=lim(X,min)-1,xb=lim(X,max)+1;for(let y=ya;y<=yb;y++)for(let x=xa,i=y*w+x;x<=xb;x++,i++){let s=0;for(let k=0;k<8;k++)if(zb[i+OF[k]]>-9)s++;const c=i*4;if(s>7&&abs(zb[i-1]-zb[i+1])+abs(zb[i-w]-zb[i+w])>.22)for(let o=0;o<2;o++)H[c+o]=(H[c+o]*2+H[c-4+o]+H[c+4+o]+H[c-w*4+o]+H[c+w*4+o])/6;if(!s||s>7){if(!s)H[c+3]=0;continue}const on=zb[i]>-9;if(!on){let R=0,g=0;for(let k=0;k<8;k++){const q=i+OF[k];if(zb[q]>-9){R+=H[q*4];g+=H[q*4+1]}}H[c]=R/s;H[c+1]=g/s}H[c+3]=(s+on)*28.3}
  const W=xb-xa+1,h=yb-ya+1,d=new Uint8Array(W*h*4);for(let y=0;y<h;y++)d.set(H.subarray(((ya+y)*w+xa)*4,((ya+y)*w+xa+W)*4),y*W*4);const e=[X,Y].map(M=>[min(...M)/k-Z/2,(max(...M)-min(...M))/k]);return{d,W,e,q:[xa/k-Z/2,ya/k-Z/2,W/k,h/k]}},raw=[];
  return V=>{const TA=ramp(V.A),TB=ramp(V.B),out=[];for(let f=0;f<N;f++){let o;Object.defineProperty(out,f,{get:()=>{if(o)return o;const{d,W,q,e}=raw[f]||(raw[f]=one(f)),[c,x]=cvs(W,d.length/W/4,1),I=x.createImageData(W,c.height),D=I.data;for(let i=0;i<d.length;i+=4)if(d[i+3]){const z=d[i]*3,u=d[i+1]/255;for(let j=0;j<3;j++)D[i+j]=TA[z+j]*(1-u)+TB[z+j]*u;D[i+3]=d[i+3]}x.putImageData(I,0,0);return o={c,e,x:q[0],y:q[1],w:q[2],h:q[3]}}})}return out}};
// 민들레 홀씨 하나를 가까이서: 갈색 씨, 가는 대, 우산살 같은 솜털(뒤쪽은 옅게)
const fluff=(x,s,sd,m=34)=>{const r=rnd(sd);x.save();x.scale(s,s);x.lineCap='round';x.strokeStyle='#a79ec4';x.lineWidth=.9;x.globalAlpha=.75;x.beginPath();x.moveTo(0,30);x.quadraticCurveTo(2.5,8,0,-12);x.stroke();
 for(let i=0;i<m;i++){const a=i*2.39996,k=sqrt(r()*.8+.2),X=cos(a)*30*k,Y=-12-24*(1.15-k*.55)+sin(a)*6*k,f=sin(a);x.globalAlpha=.34+.24*f;x.lineWidth=.55+.15*f;x.strokeStyle='#cbc6ea';x.beginPath();x.moveTo(0,-12);x.quadraticCurveTo(X*.45,-12+(Y+12)*.25,X,Y);for(let j=1;j<6;j+=m>20?1:2){const t=.45+j*.1,p=X*t*(.9*(1-t)+t),q=-12+(Y+12)*t*(.5*(1-t)+t),z=5.5*(1.2-t*.6);x.moveTo(p,q);x.lineTo(p+(X>0?1:-1)*z*.5+(r()-.5)*2,q-z*.75);x.moveTo(p,q);x.lineTo(p+(X>0?1:-1)*z*.9,q+z*.12+(r()-.5)*2)}x.stroke()}
 x.globalAlpha=.9;const g=x.createLinearGradient(-2,0,2.4,0);g.addColorStop(0,'#a58a90');g.addColorStop(1,'#4a3350');x.fillStyle=g;x.beginPath();x.moveTo(0,28);x.bezierCurveTo(3,32,2.4,39,.3,43);x.bezierCurveTo(-2.4,39,-2.8,32,0,28);x.fill();x.restore()};
const pic=(w,h,fn,k=1.4)=>{const [c,x]=cvs(w,h,k);x.translate(w/2,h/2);fn(x);return{c,x:-w/2,y:-h/2,w,h}};
const keep=f=>{const c=[];return(v=0)=>c[v]||(c[v]=f(v,SKY[v]))},ease=v=>(v=cl(v))*v*(3-2*v),
 [PA,PC,PB,PD]=[[7,30,78,1.7,.6,1.55,3,1.05,.12],[23,30,78,1.7,.62,-1.05,.36,-.7,.12],[19,30,44,1.7,.54,-.9,.55,-1,.08],[19,32,23,2,.52,0,6,.6,0]].map((a,i)=>{let p;return keep((v,V)=>(p=p||petal(...a))(i>1&&V.C?{...V,A:V.C}:V))}),
 FL=keep(()=>pic(76,96,x=>fluff(x,1,9))),SD=keep(()=>pic(22,22,x=>{const p=new Path2D,D=[];seed(p,D,rnd(5),0,9,-PI/2,14,6.5);fuzz(x,[p],D,[.5],[.5])}));
// 봉오리: 작은 장미를 네 겹으로 나눠 굽는다(안 → 밖). 겹마다 따로 키우고 돌리면 안쪽이 오므린 봉오리에서 활짝 핀 꽃이 된다
function* bud(v){const V=SKY[v],g=rose({...Q,x:0,y:0,R:44,ro:0,tilt:1,sd:31+v,br:1.1}),n=g.n,ns=cloud(rnd(7)),o=[];yield*g.bake();
 for(const [a,b] of [[0,3],[3,7],[7,12],[12,20]]){const m=b-a,S={...g,n:m,gl:b>19?.42:0,mx:g.mx.map((_,j)=>max(...g.L.subarray(j*n+a,j*n+b)))};for(const k of 'LMSNZE')S[k]=F32(g.NT*m).map((_,z)=>g[k][(z/m|0)*n+a+z%m]);yield;
  const u=b>19?54:round(max(...S.mx)*1.06+3),p=painter([S],K,-u,-u,u*2,u*2,ramp(V.A),ramp(V.B),ns);for(let y=0;y<p.rows;y+=14){p.go(y,y+14);yield}const c=p.end(),x=c.getContext('2d');x.setTransform(K,0,0,K,u*K,u*K);lips(x,S,V.A[4]);o.push({c,x:-u,y:-u,w:u*2,h:u*2});yield}
 // 다 핀 겹은 움직이지 않으니 바깥에서부터 합친 것도 둔다: o[4+k] 는 겹 k~3
 for(let k=0;k<3;k++){o[4+k]=pic(108,108,x=>{for(let i=4;i-->k;)ink(x,o[i],1)},2.4);yield}return o}
(window.NRS=window.NRS||{})['starlight-h-petal']=A=>{const jobs=[],bits=[],BD=[],RD=[],now=()=>(((A.G||{}).stage||1)-1)%3;let rest=30,last=0;
 // 자세 사이는 테두리를 이어 가며 가까운 한 장만 늘여 그리고, 다음 자세로 넘어가는 참에만 두 장을 섞는다(확 달라질 때는 길게). 늘 겹쳐 그리는 것보다 칠하는 넓이가 거의 절반이다
 const put=(x,o,X,Y,s,al,r=0,q=1)=>{x.save();x.globalAlpha=al;x.translate(X,Y);x.scale(q,1);x.rotate(r);ink(x,o,s);x.restore()},
 flip=(x,F,q,X,Y,s,al,r)=>{const z=q*(F.length-1),i=min(z|0,F.length-2),f=z-i,A=F[i],B=F[i+1],w=cl(.3+4*abs(Math.log(B.e[0][1]/A.e[0][1]))),m=cl((f-.5)/w+.5),
  g=(p,a)=>{const [x0,w0,y0,h0]=[0,1].flatMap(j=>[0,1].map(k=>A.e[j][k]+(B.e[j][k]-A.e[j][k])*f)),u=w0/p.e[0][1],v=h0/p.e[1][1];put(x,{c:p.c,x:x0+(p.x-p.e[0][0])*u,y:y0+(p.y-p.e[1][0])*v,w:p.w*u,h:p.h*v},X,Y,s,a,r)};if(m<1)g(A,al);if(m>0)g(B,al*m)},
 pre=function*(v){for(const F of [PA(v),PC(v),PB(v)])for(let i=0;i<30;i++){F[i];yield}FL();SD();yield;BD[v]=yield*bud(v)},
 live=(x,T,v,al,G)=>{const V=SKY[v],px=(G.px??180)-180,rt=abs(x.getTransform().b)>.1,sx=a=>-30-px*.15+a*7/6,sy=b=>(b+T*12)%H;
  // 봉오리: 하늘과 함께 내려오며 피고, 활짝 핀 뒤 바깥 잎이 바람에 날린다
  {const B=BD[v],[a,b]=V.b,X=sx(a),q0=sy(b),q=q0>590?q0-H:q0,o=q<450?ease((q-30)/250):1-ease((q-480)/90),wa=V.F[0][4];
   const e=i=>ease(o*1.7-(3-i)*.22);let k=4;if(q<372)while(k&&e(k-1)==1)k--;if(k>2)k=4;
   if(B)for(const y of q0>590?[q0-H,q0]:[q0]){if(k<3)put(x,B[4+k],X,y,1,al,0,7/6);for(let i=k;i-->0;){const p=e(i),s=(.42+.11*(3-i))*(1-p)+p,f=i>1?1-ease((q-372-(3-i)*26)/34):1;if(f>0&&q<560||i<2)put(x,B[i],X,y,s,al*(q<560?f:1),(p-1)*(.35+i*.28),7/6)}}
   for(let i=0;i<14;i++){const h=i*2.39996,g=(q-372)/12-i*.27;if(g<0||g>10)continue;flip(x,PB(v),.5-.5*cos(g*(.7+i%4*.12)+i),X+cos(h)*(30+g*2.5)+cos(wa)*g*(5+g*.8)+sin(g*.8+i)*5,q+sin(h)*(26+g*2.5)+sin(wa)*g*(5+g*.8),.3+i%3*.07,al*min(1,g*2)*cl((10-g)/3)*.9,sin(i*5)*.9+g*.12)}}
  // 홀씨가 한꺼번에 날아간다
  {const [a,b,R,,wa]=V.F[0],q=sy(b);for(let i=0;i<20;i++){const g=(q-190)/12-i*.13-(i>9)*1.2,e=(i*.618%1-.5)*1.7,h=wa+e;if(g<0||g>13)continue;put(x,SD(),sx(a)+cos(h)*(R+g*(7+i%5*1.6))+cos(wa)*g*g*.7,q+sin(h)*(R+g*(7+i%5*1.6))+sin(wa)*g*g*.7+sin(g*1.1+i)*3,.68,al*min(1,g*2)*cl((13-g)/4)*.85,h+PI/2+sin(g*1.3+i*2)*.3)}}
  // 큰 꽃잎 둘은 옆 꽃 사이 빈 틈에서 까딱이며 하늘과 함께 내려오고, 작은 꽃잎과 홀씨는 저마다의 빠르기로 옆길을 지난다(지날 때마다 좌우를 바꾼다)
  V.d.forEach(([a,b],i)=>{for(const o of[0,H]){const y=sy(b)+16*sin(T*.21+i*2)-o;if(y>-50&&y<H+50)flip(x,(i?PC:PA)(v),.5-.5*cos(T*TAU/(9.4+i)+i*2.4-1.3+v),sx(a)+7*sin(T*.33+i*4)-px*.04,y,1,al,.2*sin(T*.4+i*3))}});
  for(const [f,sp,of,s0,ins,s,ph] of MV){const L=H+80,z=T*sp+of,y=z%L-40,X=((z/L|0)+s0)%2?W-ins:ins,Y=X+sin(T*.33+ph)*11-px*.2;f?put(x,FL(),Y,y,s,al*.6,sin(T*.5+ph)*.3+(rt?-PI/2:0)):flip(x,PB(v),.5-.5*cos(T*.72+ph),Y,y,s,al,sin(T*.41+ph)*.24)}};
 return{neb:['#080a1c',[['#080a20','#080a20','#080a20','#080a20'],['#0f060f','#0f060f','#0f060f','#0f060f'],['#031419','#031419','#031419','#031419']],['#c9c4f055','#d6dcff99','#f2f4ffee']],
 sky(n,w,h,v){const o={n,v:v%3};o.g=bakeSky(o,n);jobs.push(o,{v:o.v,p:1,g:pre(o.v)})},dust:'#b9a6d8',
 /* 틈틈이 굽기: 시작할 때는 게임도 제 그림을 만드느라 바쁘니 잔해를 달라고 한 뒤 세 장(길어야 30장) 쉬고, 작은 조각부터, 그다음 지금 단계의 하늘과 꽃잎, 나머지 단계의 하늘, 나머지 꽃잎을 한 장에 7ms(느린 기기는 한 장 걸린 때의 1/4)씩. 다음 단계 것은 옆 그림이 없는 폰에서는 6초 뒤에, 옆 그림이 있는 PC 에서는 하늘 셋을 먼저.
    지금 단계의 하늘은 별 위로 0.7초에 걸쳐 피어나고 나머지는 바로 덧그린다. neb 의 넷째 칸부터 채우는 것은 PC 양옆 그림(장 수가 바뀔 때만 다시 그림)을 새로 그리게 하려는 것 */
 over(x,T){const t=performance.now(),lim=max(7,min(24,(t-last)/4)),v=now();last=t;if(RD[v])live(x,T,v,cl((t-RD[v])/900),A.G);if(rest-->0)return;while(bits.length&&performance.now()-t<5)bits.pop()();
  const me=j=>j.v===v,sk=j=>!j.p,q=!bits.length&&(x.canvas.width>x.canvas.height?[j=>me(j)&&sk(j),sk,me,j=>1]:T>6?[me,sk,j=>1]:[me]).reduce((a,f)=>a||jobs.find(j=>!j.c&&f(j)),0);
  if(q){let r;do r=q.g.next();while(!r.done&&performance.now()-t<(q.v===v?lim:lim/2));if(r.done){q.c=r.value||1;q.t=t;if(q.p){RD[q.v]=t;jobs.splice(jobs.indexOf(q),1)}}}
  for(let i=jobs.length;i-->0;){const j=jobs[i],n=j.n,on=j.v===v,a=on?cl((t-j.t)/700):1;if(!j.c)continue;n.globalAlpha=1;n.drawImage(j.b,0,0,W,H);n.globalAlpha=a;n.drawImage(j.c,0,0,W,H);n.globalAlpha=1;if(a<1)continue;jobs.splice(i,1);const c=A.SP.scn;if(c&&!on)c.neb[3+j.v]=c.neb[0]}},
 deb:[1,14,30,0].map(i=>x=>{rest=min(rest,3);bits.push(()=>{if(!i)return fluff(x,.24,5,16);ink(x,PD()[i],.913)})}),ob:[]}};
// [홀씨인지, 빠르기, 처음 자리, 처음 쪽, 가장자리에서 거리, 크기, 박자]
const MV=[[0,25,560,0,66,.9,2.6],[0,15,430,1,74,.62,4.4],[1,16,520,0,92,.5,.5]];
})();
