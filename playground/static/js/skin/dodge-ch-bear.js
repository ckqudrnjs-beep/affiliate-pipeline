/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 캐릭터 '목도리 북극곰'(2027-11-15): 크림 줄무늬 빨간 털목도리를 두른 묵직한 아기 북극곰
(window.NRS=window.NRS||{})['dodge-ch-bear']=A=>{
const {TAU,INK,bake,put,spr,ov,ln,lg,rg,blink}=A,D=Math.PI/180,{sin,cos,abs,max,min,sqrt,atan2,ceil,round,sign,PI}=Math;
const hypot=(x,y,z=0)=>sqrt(x*x+y*y+z*z),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},hx=h=>{const n=parseInt(h,16);return[n>>16,n>>8&255,n&255]},pal=a=>a.split(' ').map(hx);
const LX=-.53,LY=-.65,LZ=.545,C={};let lo=0,cnt=0; // lo = 첫 순간에만 쓰는 흐린 그림
const K=(id,w,h,f,i=1.8,o=0,g)=>C[id=(lo?'~':'')+id]=spr('pb'+id,()=>{cnt++;const r=bake(w,h,f,'#dff1ff',i,o);if(g)g(r.cv.getContext('2d'),r.cv.height/r.h);return r});
const q=[0,0,0],to=(p,t)=>{for(let i=3;i-->0;)q[i]+=(p[i]-q[i])*t},ramp=(p,t)=>{t=cl(t,0,.999)*(p.length-1);const i=t|0,a=p[i],b=p[i+1];t-=i;for(let j=3;j-->0;)q[j]=a[j]+(b[j]-a[j])*t};
let sd=1;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
// 거리로 빚은 덩어리(타원·이음·마디)를 칸마다 비춰 칠하고, 그 위에 결 따라 털을 심는다
const EL=(x,y,z,a,b,c)=>{x/=a;y/=b;z/=c;const k=sqrt(x*x+y*y+z*z),m=sqrt(x*x/a/a+y*y/b/b+z*z/c/c);return m<1e-6?-min(a,b,c):k*(k-1)/m},SN=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
const tuft=(c,x,y,a,l,w,b,j,k=.7)=>{const n=v=>cl(v,0,255)|0,u=cos(a),v=sin(a),X=x+u*l*.42,Y=y+v*l*.42;c.fillStyle=`rgb(${n(q[0]+j)},${n(q[1]+j)},${n(q[2]+j*k)})`;c.beginPath();c.moveTo(x+v*w*.35,y-u*w*.35);c.quadraticCurveTo(X+v*w,Y-u*w,x+u*l-v*b,y+v*l+u*b);c.quadraticCurveTo(X-v*w,Y+u*w,x-v*w*.35,y+u*w*.35);c.fill()};
const form=(c,[x0,y0,w,h],yaw,f,mat,fur,sh=0)=>{const k=lo?.5:c.getTransform().a*1.1,P=ceil(w*k),Q=ceil(h*k),C=cos(yaw),S=sin(yaw),o=document.createElement('canvas'),B=[],F=(x,y,z)=>f(x*C-z*S,y-z*sh,x*S+z*C);o.width=P;o.height=Q;const g=o.getContext('2d'),I=g.createImageData(P,Q),d=I.data;
 for(let j=0,i=0;j<Q;j++)for(let n=0;n<P;n++,i+=4){const X=x0+(n+.5)/k,Y=y0+(j+.5)/k;let z=34,mn=9,zm=0;for(let s=0;s<36&&z>-34;s++){const e=F(X,Y,z);if(e<mn){mn=e;zm=z}if(e<.04)break;z-=max(e*.94,.05)}const al=mn<.05?1:1-mn*k;if(al<=0)continue;z=zm;
  const d0=F(X,Y,z),e=.2;let a=F(X+e,Y,z)-d0,b=F(X,Y+e,z)-d0,m=F(X,Y,z+e)-d0;const l=hypot(a,b,m)||1;a/=l;b/=l;m/=l;const mx=X*C-z*S,mz=X*S+z*C,ao=cl(F(X+a*3,Y+b*3,z+m*3)/3,0,1)*.6+cl(F(X+a*7,Y+b*7,z+m*7)/7,0,1)*.4;
  mat(mx,Y-z*sh,mz,(a*LX+b*LY+m*LZ)*.5+.5,ao,a,b,m);d[i]=q[0];d[i+1]=q[1];d[i+2]=q[2];d[i+3]=al*255;if(fur&&al>.9)B.push([X,Y,z,a,b,m,mx,mz,...q])}
 g.putImageData(I,0,0);c.drawImage(o,x0,y0,P/k,Q/k);if(!fur||lo)return;
 const [N,L,W,J,G,dir]=fur,T=[];sd=7;for(let i=0;i<N;i++){const p=B[rnd()*B.length|0],[dx,dy,dz,r,g=1]=dir(p[6],p[1],p[7]);if(!g)continue;let ax=dx*C+dz*S,az=dz*C-dx*S,ay=dy;const v=ax*p[3]+ay*p[4]+az*p[5];ax-=v*p[3];ay-=v*p[4];az-=v*p[5];T.push([p,atan2(ay,ax)+(rnd()-.5)*J,hypot(ax,ay)/(hypot(ax,ay,az)||1)*(.45+.55*p[5])*g,r])}T.sort((a,b)=>b[3]-a[3]);
 for(const [p,a,l] of T){for(let i=3;i-->0;)q[i]=p[8+i];const j=(rnd()-.45)*G,e=L*(.6+.7*rnd())*(.35+.65*l);tuft(c,p[0],p[1],a,e,W*(.7+rnd()*.6),(rnd()-.5)*e*.5,j)}};
// 털빛: 볕은 크림, 그늘은 하늘빛
const WH=pal('3f57b4 7e9beb c3d5fb f6f9ff fffbea'),SKY=hx('7fd0ff'),PK=hx('ff9aa6'),RD=pal('4d0820 a3112f e02c3a ff6552 ffc49a'),CR=pal('8d5a62 d9a08c ffe6c4 fffaea'),EAR=pal('6a5a9c b993bf eec6cf ffe6e0');
const wh=(t,ao,b,n)=>{ramp(WH,t*1.12-.1-(1-ao)*.5);to(SKY,.4*sm(.3,.95,b)*sm(.25,1,1-n))},P=(X,Z,h)=>X*cos(h)+Z*sin(h);
const HY=[-34,-16,0,16,34],BY=[-62,-30,0,30,62];
// 머리: 좁고 긴 주둥이, 작고 둥근 귀
const ear=(x,y,z)=>max(EL(abs(x)-13.4,y+11.6,z+2,5.9,5.9,4.2),-EL(abs(x)-13.9,y+11.6,z-2.8,3.3,3.3,3.4));
const hf=(x,y,z)=>{const a=abs(x);let d=SN(EL(x,y,z,17.8,15.6,16.6),EL(a-8,y-5.4,z-4,11,8.6,11),6);d=SN(d,EL(x,y-6.4,z-15,8.4,6.2,9.4),5);return SN(d,ear(x,y,z),2.4)};
const spot=(lo,la,h)=>{const x=sin(lo*D)*cos(la*D),y=-sin(la*D),z=cos(lo*D)*cos(la*D);let r=36;for(let i=0;i<44;i++)r-=hf(x*r,y*r,z*r)*.9;const C=cos(h),S=sin(h),X=x*r,Y=y*r,Z=z*r,d=hf(X,Y,Z),a=hf(X+.3,Y,Z)-d,b=hf(X,Y+.3,Z)-d,m=hf(X,Y,Z+.3)-d;return[X*C+Z*S,Y,(m*C-a*S)/hypot(a,b,m)]};
const fuzz=k=>K('H'+k,52,50,c=>form(c,[-27,-25,54,48],HY[k+2]*D,hf,(x,y,z,t,ao,a,b,n)=>{wh(t,ao,b,n);const g=hypot(abs(x)-13.9,y+11.6);if(g<3.7&&z>-4&&EL(x,y,z,17.8,15.6,16.6)>.5){ramp(EAR,t*.7+.2);if(g>2.7)to(WH[3],g-2.7)}to(PK,.42*(1-sm(1,7.5,hypot(abs(x)-14.2,(y-6.4)*1.3)))*sm(0,7,z))},[460,5.6,1.7,.55,16,(x,y,z)=>{const r=hypot(x,y-6,z-26);return[x*1.1,(y-6)*.9+1.5,z-26,r,hypot(abs(x)-13.4,y+11.6)<7?0:1]}]),0);
const head=(k,m)=>K('h'+k+m,52,50,c=>{const h=HY[k+2]*D,L='#34264f';put(c,fuzz(k));
 for(const s of [-1,1]){const [X,Y,w]=spot(s*25,4,h),e=3.5*(.3+.7*w);if(m>1){ln(c,L,2,X-e*1.1,Y,X,Y+3.6,X+e*1.1,Y);continue}
  ov(c,X,Y+.3,e*1.18,4.6,'#8f86c26a');ov(c,X,Y,e,4.1,'#120c1f');ov(c,X,Y+1.7,e*.7,1.9,'#3c4f96');ov(c,X,Y+.3,e*.62,2.3,'#120c1f');ov(c,X-e*.28,Y-1.5,e*.42,1.5,'#fff');ov(c,X+e*.36,Y+1.7,e*.18,.7,'#e4f0ff')}
 const [nx,ny]=spot(0,-14,h),[ux,uy]=spot(0,-29,h),[ax]=spot(-19,-27,h),[bx]=spot(19,-27,h),ay=uy-1.6;
 if(m==1){c.beginPath();c.moveTo(ax+1,ay+.6);c.quadraticCurveTo(ux,uy+2.2,bx-1,ay+.6);c.quadraticCurveTo(ux+3.4,uy+6.4,ux,uy+6.4);c.quadraticCurveTo(ux-3.4,uy+6.4,ax+1,ay+.6);c.fillStyle='#4a1838';c.fill();ov(c,ux,uy+4.9,2.5,1.4,'#ff8796')}
 ln(c,L,1.3,nx,ny+2.4,ux,uy-1,ux,uy+.6);for(const X of [ax,bx])if(abs(X-ux)>3.4)ln(c,L,1.5,X,ay-.2,(X+ux)/2,uy+3,ux,uy+.4);
 c.beginPath();c.moveTo(nx-4.6,ny-1.4);c.bezierCurveTo(nx-4,ny-4.2,nx+4,ny-4.2,nx+4.6,ny-1.4);c.bezierCurveTo(nx+4.6,ny+1.4,nx+1.6,ny+3.4,nx,ny+3.4);c.bezierCurveTo(nx-1.6,ny+3.4,nx-4.6,ny+1.4,nx-4.6,ny-1.4);c.fillStyle=rg(c,nx,ny,5.4,['#6a5f96','#2a2140','#0f0a1a'],nx-1.6,ny-2.4);c.fill();ov(c,nx-1.3,ny-1.9,1.7,.8,'#e9ecff',-.2)});
// 몸통: 앞이 +z. 둥근 어깨와 큼직한 엉덩이
const bf=(x,y,z)=>SN(SN(EL(x,y,z,18.6,16.6,26),EL(x,y+3.4,z-11,16.4,14.6,14),8),EL(x,y+.2,z+13,19,17,15.6),8);
const torso=k=>K('b'+k,76,54,c=>form(c,[-38,-27,76,54],BY[k+2]*D,bf,(x,y,z,t,ao,a,b,n)=>wh(t,ao,b,n),[560,6.6,1.9,.6,16,(x,y,z)=>[x*.03,.5+max(0,y)*.05,-1,-z]],.1));
const shin=(id,s,w)=>K('L'+id+s,38,42,c=>{c.translate(0,-5);form(c,[-18,-13,37,36],0,(x,y,z)=>max(SN(EL(x,y-2,z,9.2,14,9.2),EL(x*s-3,y-16.4,z-1.4,10,6.4,9.4),5),y-21),(x,y,z,t,ao,a,b,n)=>wh(t-w,ao,b,n),[210,5.2,1.8,.5,16,(x,y)=>[s*.12,1,.1,y>14?0:-y,y>14?.5:1]]);for(const [x,l] of [[4.8,3.8],[8.6,3.4],[12,2.4]])ln(c,'#5b66a8',1.2,s*x,20-l*1.3,s*(x+.7),19.8-l*.5,s*(x+.4),20.2)},w?1.8:0);
const paw=(id,s,w)=>w?shin(id,s,w):K('l'+id+s,38,42,c=>put(c,shin(id,s,w)),1.8,0,(g,R)=>{const f=(o,a,b,k)=>{g.globalCompositeOperation=o;g.fillStyle=lg(g,0,R*a,0,R*b,k);g.fillRect(0,0,999,999)};g.setTransform(1,0,0,1,0,0);f('source-atop',37,47,['#a3b9f1','#a3b9f100']);g.globalCompositeOperation='source-over';g.drawImage(shin(id,s,w).cv,0,0);f('destination-in',19,32,['#0000','#0005','#000'])});
const stub=()=>K('t',18,18,c=>form(c,[-9,-9,18,18],0,(x,y,z)=>EL(x,y,z,7.2,6.8,6.8),(x,y,z,t,ao,a,b,n)=>wh(t,ao,b,n),[80,5,1.7,1,16,(x,y,z)=>[x,y,z-3,hypot(x,y)]]));
// 목도리: 굵은 고무뜨기
const wrap=k=>K('w'+k,46,40,c=>form(c,[-23,-20,46,40],BY[k+2]*D*.8,(x,y,z)=>{const u=y*.82+z*.57,v=z*.82-y*.57;return hypot(hypot(x,v)-10.6,u*.82)-6.1},(x,y,z,t,ao)=>{const u=y*.82+z*.57,v=z*.82-y*.57,th=atan2(x,v),ps=atan2(u,hypot(x,v)-10.6),w=sin(th*17+.7*sin(ps*2));t=t*1.06-.08-(1-ao)*.4-.17*sm(.1,1,-w)+.06*sm(.4,1,w)+.05*sin(ps*9+(w>0?1:-1)*1.2);ramp(RD,t);const r=[...q],m=sm(.5,.62,cos(th*4.25+.3));ramp(CR,t+.12);to(r,1-m)}));
// 목도리 자락: 바람(g 0~5)과 물결(w 0~7)마다 한 장. 긴 자락이 늘 짧은 자락 뒤쪽이라 서로 겹치지 않고, 등과 나란한 각은 건너뛴다(먹선 사이로 테두리 빛이 새지 않게)
const flag=(s,g,w,o)=>K('S'+s+'_'+g+'_'+w+o,62,76,c=>{if(o)return put(c,flag(s,g,w,0));c.translate(s*10,2);const G=g/5,q8=w/8*TAU;for(const [N,ph,b0,b1,sh] of [[7,-.7,-10,64,.1],[11,0,30,121,0]]){let x=0,y=0;const L=[],l=2.7+.7*G;for(let i=0;i<=N+1;i++){const u=i/N,al=(b0+(b1-b0)*sm(.17,.7,G))*D+(1-G)*(.5-u)*.4+(.06+(.2+.4*u)*G)*sin(q8-u*4.4+ph)-.25*u*G;L.push([x,y,al]);x-=s*sin(al)*l;y+=cos(al)*l}
 const W=i=>4.4+.6*min(1,i/3),pt=(i,v,m=0)=>{const k=min(N,i|0),f=i-k,a=L[k],b=L[k+1],X=a[0]+(b[0]-a[0])*f,Y=a[1]+(b[1]-a[1])*f,A=a[2]+(b[2]-a[2])*f,r=(W(i)+m)*v;return[X+cos(A)*r,Y+s*sin(A)*r,A]};
 // 앞 자락이 뒤 자락과 겹치는 곳에만 먹선
 c.globalCompositeOperation='source-atop';c.beginPath();for(const v of [-1,1])for(let i=0;i<=N;i++)c.lineTo(...pt(v<0?i:N-i,v));c.lineWidth=3.6;c.strokeStyle=INK;c.stroke();c.globalCompositeOperation='source-over';
 // 술
 for(let j=0;j<4;j++){const v=-.76+j*.5,[X,Y,A]=pt(N-.1,v),e=5+1.2*sin(j*2.7+N),B=A+(j-1.5)*.1+.4*G*sin(q8-5+ph),t=(o,r,f)=>ln(c,f,r,X+cos(A)*o,Y+s*sin(A)*o,X-s*sin(A)*e*.5+cos(A)*o,Y+cos(A)*e*.5+s*sin(A)*o,X-s*sin(B)*e+cos(B)*o*1.5,Y+cos(B)*e+s*sin(B)*o*1.5);t(0,2.5,'#cf9a86');t(-.4,1.3,'#fff3dc')}
 for(let i=N-1;i>=0;i--){const p=i%4==4-1?CR:RD,A=L[i][2],[a,b]=pt(i,-1),[d,e]=pt(i,1),[f,h]=pt(i+1,1),[m,n]=pt(i+1,-1),[ml,mk]=pt(i+.5,-1,.9),[mr,mq]=pt(i+.5,1,.9),[X,Y]=pt(i+.15,0),[Z,V]=pt(i+1.05,0),t=.5+.1*cos(A-1.9)*(G+.3)-sh;const col=v=>{ramp(p,v);return`rgb(${q.map(v=>v|0)})`};
  c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.quadraticCurveTo(mr,mq,f,h);c.lineTo(m,n);c.quadraticCurveTo(ml,mk,a,b);c.fillStyle=lg(c,X,Y,Z,V,[col(t+.04),col(t+.12),col(t-.06),col(t-.24)]);c.fill();
  // 뜨개코: V 자 한 쌍씩
  for(let j=0;j<4;j++){const v=-.74+j*.49,[x0,y0]=pt(i+.08,v-.17),[x1,y1]=pt(i+.86,v),[x2,y2]=pt(i+.08,v+.17);ln(c,col(t-.22),.7,x0,y0,x1,y1,x2,y2)}}}
},o?0:1.8,o*1.3);
const pose=(c,k,p)=>{const s=k<0?-1:1,h=BY[k+2]*D,N=-1,side=abs(sin(h));
 const leg=(near,fr)=>{const [a,up]=p[(fr?'f':'h')+(near>0?'n':'r')],X=P(near*N*s*10,fr?14:-12.6,h)-6*s*side,Y=22+p.y+(fr?1:-1)*p.r*14*side,r=a*s*side;c.save();c.translate(X,Y);c.rotate(r);c.scale(1,cl((44.4-(near<0?1.4:0)-up-Y)/21/cos(r),.62,1.12));put(c,paw(near>0?'n':'r',s,near>0?0:.13),0,5);c.restore()};
 leg(-1,0);leg(-1,1);
 c.save();c.translate(-6*s*side,17+p.y);c.rotate(p.r*s*side);put(c,stub(),P(0,-34.5,h),-4.5);c.restore();
 c.save();c.translate(-6*s*side,17+p.y);c.rotate(p.r*s*side);c.scale(p.q,1/p.q);put(c,torso(k),0,0);c.restore();
 leg(1,0);leg(1,1);
 c.save();c.translate(-6*s*side,17+p.y);c.rotate(p.r*s*side);put(c,wrap(k),P(0,21,h),-10);c.restore()};
const hd=(k,p)=>p.t?k<0?k+1:k-1:k;
const hp=(k,p)=>{const s=k<0?-1:1,h=BY[k+2]*D,side=abs(sin(h)),X=P(0,26,h),Y=-26+p.h,r=p.r*s*side;return[-6*s*side+X*cos(r)-Y*sin(r),17+p.y+X*sin(r)+Y*cos(r)]};
const kp=(k,p)=>{const s=k<0?-1:1,h=BY[k+2]*D,side=abs(sin(h)),X=P(-6*s,18,h),Y=-13,r=p.r*s*side;return[-6*s*side+X*cos(r)-Y*sin(r),17+p.y+X*sin(r)+Y*cos(r)]};
const frame=(id,k,p)=>K('F'+id+'_'+k,108,96,c=>{pose(c,k,p);put(c,head(hd(k,p),0),...hp(k,p),(p.a||0)*sign(k))},0,1.3);
// 선 자세(0~5 숨쉬기, 6~9 머리 부르르, 10~12 고개 갸웃)와 앞발·뒷발로 번갈아 딛는 묵직한 달리기
const IDLE=i=>{const w=i>5?1:i/5,t=i>5&&i<10?i%2:1;return{t,a:i>9?(i-9)*-.09:0,y:i>5&&i<10?1.4-t:0,r:0,q:1+.014*w,h:-.9*w,fn:[.03,0],fr:[-.05,0],hn:[-.04,0],hr:[.05,0]}},R5=[0,3,6,9,12];
const RUN=u=>{const st=(o,a,b)=>{let w=(u-o+2)%1;if(w<.32)return[a+(b-a)*w/.32,0];w=(w-.32)/.68;return[b+(a-b)*sm(.05,.8,w)-.25*sin(w*PI),11*sin(PI*min(1,w*1.08))**.8]},fl=max(0,sin((u-.68)/.34*PI))*(u>.66?1:0);return{y:1.4-9*fl+1.6*sin(u*TAU*2-.6)*(1-fl),r:-.13*cos((u-.62)*TAU),q:1+.05*cos((u-.84)*TAU),h:1.6*cos((u-.05)*TAU),fn:st(0,-.5,.5),fr:st(.95,-.5,.5),hn:st(.35,-.45,.62),hr:st(.41,-.45,.62)}};
// 미리 굽기: 한 번에 한 장씩. ok = 다 된 묶음(1 오른쪽, 2 왼쪽, 3 도는 모습)
let ok=0;const run=(i,k)=>frame('r'+i,k,RUN(i/14)),todo=[];for(const s of [1,-1]){const k=2*s;todo.push(()=>fuzz(s),()=>head(s,0),()=>torso(k),()=>shin('n',s,0),()=>paw('n',s,0),()=>paw('r',s,.13),stub,()=>wrap(k),()=>frame('i0',k,IDLE(0)),()=>head(s,2),()=>fuzz(k),()=>head(k,1),()=>head(k,2),()=>ok++)}
for(const k of [1,0,-1])todo.push(()=>fuzz(k),()=>head(k,1),()=>torso(k),()=>wrap(k));todo.push(()=>ok++);
for(const s of [1,-1])for(let i=0;i<14;i++)todo.push(()=>run(i,2*s),()=>flag(s,5,i%8,0),()=>flag(s,5,i%8,1));for(const k of [1,0,-1])for(const i of R5)todo.push(()=>run(i,k));for(const k of [2,-2])for(const i of [10,11,12])todo.push(()=>frame('i'+i,k,IDLE(i)));
let last=0,t0=0,F=1,fl=1,on=0,ph=0,e=0,ev=0;
return{boom:['#fff','#c3d5fb','#e02c3a','#ffe6c4','#7e9beb'],draw(c,T,v){const dt=min(.05,max(0,T-last)),sp=abs(v);last=T;if(sp>.08)fl=sign(v);F+=cl(fl-F,-dt*9,dt*9);if(!v)F=fl=1,e=ev=on=ph=0; // 아직 안 움직였을 때
 // 멈춰도 뜬 몸은 땅에 내려앉은 다음에 선다
 if(sp>.1)on=1;else if(ph<.6)on=ph=0;if(on)ph=(ph+dt*max(sp>.1?0:2,.6+sp*2.3))%1;ev+=((v-e)*110-ev*13)*dt;e+=ev*dt;for(const n=cnt;t0&&todo.length&&cnt==n;)todo.shift()();t0=t0||T;
 const M=c.getTransform(),z=hypot(M.a,M.b);c.setTransform(z*1.13,0,0,z*1.13,M.e,M.f-5.8*z);lo=!ok;let k=round(F*2),d=1;if(ok<3&&abs(k)<2)k=F<0?-2:2;if(ok<2&&k<0)k=2,c.scale(d=-1,1); // 덜 구워졌으면 구운 쪽을 뒤집어 쓴다
 const s=k<0?-1:1,j=T%5.6,n=min(j-2.8,4.3-j),i=on?abs(k)>1?round(ph*14)%14:R5[round(ph*5)%5]:v&&j<.5?6+(j*12|0):n>0?10+min(2,n*20|0):round(2.5-2.5*cos(T*2)),p=on?RUN(i/14):IDLE(i),fr=on?run(i,k):frame('i'+i,k,p),[X,Y]=hp(k,p),[a,b]=kp(k,p),g=min(5,round(abs(e)*5)),w=round(T*(g?26:i>5?30:3))%8,f=g?sign(e*d):s;
 put(c,flag(f,g,w,1),a-f*10,b-2);put(c,fr);put(c,flag(f,g,w,0),a-f*10,b-2);put(c,head(hd(k,p),v&&blink(T)?2:on),X,Y,(p.a||0)*s);lo=0
}}};
