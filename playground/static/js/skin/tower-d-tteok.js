/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 하늘 탑 블록 '시루떡 탑'(2027-09-06)
(window.NRS=window.NRS||{})['tower-d-tteok']=A=>{
const {BW,BH,DX,DH,OV,rs}=A,{PI,cos,sin,abs,max,min,round,sqrt,atan2,hypot}=Math,P=s=>s.split(' ').map(q=>q.match(/../g).map(h=>parseInt(h,16))),
cl=v=>v<0?0:v>1?1:v,mx=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
nz=(c,s)=>{const R=rs(s),T=new Float32Array(10140);for(let i=0;i<10140;i++)T[i]=i<9973?R():T[i-9973];return(x,y=0)=>{const X=(x*.8+y*.6+60)/c,Y=(y*.8-x*.6+900)/c,i=X|0,j=Y|0,k=(i+j*157)%9973,p=T[k],q=T[k+157];let u=X-i,v=Y-j;u*=u*(3-2*u);v*=v*(3-2*v);const a=p+(T[k+1]-p)*u;return a+(q+(T[k+158]-q)*u-a)*v}},
n1=nz(.8,1),n2=nz(2.1,2),n3=nz(9,3),n4=nz(26,4),
// 작은 지형: Z 높이, C 색, Q 덮임, L 윤기(1단위 = 3화소)
U=3,wb=Array.from({length:128},(_,i)=>.2*sin(i*.8)+.12*sin(i*1.9+1));
let W,H,X0,Y0,V,Z,C,Q,L,B,b,op,ok,end,lim;
const ME=[0,1].map(()=>[1,3,1,1,1,1].map(k=>new Float32Array(9e4*k))),go=()=>{if(op++<ok)return 1;if(op%8<1){const t=performance.now();if(t>(end||=t+lim))throw 0}ok=op},
set=(o,z,q,g=0,k=1)=>{const j=o*3;Z[o]=z;C[j]=q[0]*k;C[j+1]=q[1]*k;C[j+2]=q[2]*k;L[o]=g},
// 큰 그림 J=[이름,폭,높이,ox,oy,빚기,s,그림자]. ms 만큼 빚고 다음에 잇는다
RC={},cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.g=c.getContext('2d');c.m=c.g.createImageData(w,h);return c},
mk=(J,ms)=>{const [i,w,h,ox,oy,f,s,z='#20081066']=J;let c=RC[i];if(c)return c;[Z,C,Q,L,B,b]=ME[ms?1:0];lim=ms||1e9;ok=ms?J.k|0:0;op=end=V=0;W=round(w*U);H=round(h*U);X0=ox;Y0=oy;const n=W*H,R=rs(9);
 if(!ok){J.c=cv(W,H);for(const q of[Z,Q,L,B])q.fill(0)}c=J.c;const x=c.g,d=c.m.data,G=q=>x.globalCompositeOperation=q;
 try{f();if(!go()){for(let o=6,a=0;o<n-5;o++)B[o]=a+=(Z[o+5]-Z[o-6])/11;for(let o=0;o<n;o++)b[o]=o<W*6?0:b[o-W]+((o<n-W*5?B[o+W*5]:0)-B[o-W*6])/11}
 for(let r=W;r<n-W;r+=W)if(!go())for(let o=r;o<r+W;o++)if(Q[o]>0){const gx=(Z[o+1]-Z[o-1])*1.5,gy=(Z[o+W]-Z[o-W])*1.5,l=1/sqrt(gx*gx+gy*gy+1),k=max(.12,.46+.82*max(0,(gx*.46+gy*.62+.64)*l)-min(.5,max(0,b[o]-Z[o])*.2)+(R()-.5)*.04),i=o*4,j=o*3,t=1-k;let s=L[o];if(s){let g=max(0,(gx*.27+gy*.36+.9)*l);g*=g;g*=g;g*=g;s*=g*g*g*190}
  d[i]=C[j]*(k+.17*t)+s;d[i+1]=C[j+1]*(k+.03*t)+s;d[i+2]=C[j+2]*(k+.04*t)+s;d[i+3]=min(1,Q[o])*255}}catch(e){if(e)throw e;J.k=ok;return}
 x.putImageData(c.m,0,0);c.m=0;x.scale(U,U);if(s){G('source-atop');x.fillStyle=A.lg(x,0,M,0,M+BH,'#fff2dc22','#fff2dc00','#30102444');x.fillRect(0,0,w,h)}G('destination-over');if(s)x.drawImage(c,0,-1,w,h);x.shadowColor=z;x.shadowBlur=4.8;x.shadowOffsetX=1.5;x.shadowOffsetY=2.7;x.drawImage(c,0,0,w,h);if(i)RC[i]=c;return c},
// 시루(RC.P)를 굽는 동안은 속의 떡도 배율 4로
pic=(i,w,h,f)=>{if(RC.P!==0)return A.pic(i,w,h,f);const c=cv(w*4,h*4);c.m=0;c.g.scale(4,4);f(c.g,w,h);return c},
cp=(J,i=J[0])=>pic(i,J[1],J[2],(g,w,h)=>{g.imageSmoothingQuality='high';g.drawImage(mk(J),0,0,w,h)}),
each=(x0,y0,x1,y1,f)=>{for(let j=max(1,(y0+Y0)*U|0),J=min(H-1,(y1+Y0)*U);j<J;j++)if(!go())for(let i=max(1,(x0+X0)*U|0),I=min(W-1,(x1+X0)*U);i<I;i++)f((i+.5)/U-X0,(j+.5)/U-Y0,j*W+i,i,j)},
// 알갱이: 각 r 밑높이 e 색 q 윤기 g 네모 p 뾰족 t
ball=(x,y,a,b,r,e,q,g=0,p=0,t=0,h=min(a,b))=>{const c=cos(r),s=sin(r),w=g>.3?0:1,m=(p?a+b:hypot(a*c,b*s*(1+abs(t))))+w*.3,n=(p?a+b:hypot(a*s,b*c*(1+abs(t))))+w*.3,G=min(a,b)*2;each(x-m,y-n,x+m,y+n,(X,Y,o,i,j)=>{X+=wb[j&127]*w-x;Y+=wb[i&127]*w-y;let u=(X*c+Y*s)/a,v=(Y*c-X*s)/(b*(1-t*u));u*=u;v*=v;if(p){u*=u;v*=v}const k=1-u-v;if(k>0){const z=e+V+sqrt(k)*h;if(z>Z[o])set(o,z,q,g);if(Q[o]<1)Q[o]=max(Q[o],k*G)}})},
// 찐 떡 살결 a(x)~b(x)
bg=(...q)=>each(0,0,BW+3,BH,(x,y,o)=>{set(o,-4,q);Q[o]=1}),top0=()=>0,bot=()=>BH,slab=(R,a,b,e,f,g=.1,n=1)=>{const s=[],t=[];each(0,0,BW+3,BH,(x,y,o,i)=>{const A=s[i]??=a(x);if(y<A||y>(t[i]??=b(x)))return;const p=max(0,1.4-x),q=max(0,1.1-y+A);set(o,e+.17*n1(x,y)+.24*n2(x,y)-1.6*p*p-1.2*q*q,f(x,y),g,.95+.1*n4(x,y));Q[o]=1});
 for(let i=n*330;i-->0;){const x=R()*BW,y=R()*BH,r=.4+R()*R()*.8;if(y>a(x)+1&&y<b(x)-1)i%3?ball(x,y,r,r*.8,R()*3,e+.1,f(x,y),g):each(x-r,y-r,x+r,y+r,(X,Y,o)=>{const k=1-((X-x)**2+(Y-y)**2)/r/r;if(k>0)Z[o]-=k*r*.6})}},
on=(x,y)=>Z[((y+Y0)*U|0)*W+((x+X0)*U|0)],[WH]=P('fdf6ec'),
// 고물: 팥, 콩가루, 흑임자, 떡가루
GM=[[P('85504c 965e57 704040 a87468 d4ab9a 5c3034'),.5,1.5],[P('f0cf94 e2b878 fae4b6 cf9c5e'),.34,.7],[P('514a50 3a343a 6e666a 2c272c 9a9190'),.32,.7],[P('fffaf2 f8efe2 ffffff'),.35,.9]],
gom=(R,k,n,f,z=1)=>{const [c,a,b]=GM[k];while(n-->0){const [x,y,e=1.6+R()*2]=f(),s=(a+R()**1.6*(b-a))*z;if(!k&&R()<.04)ball(x,y,2.1*z,1.5*z,R()*3,e+.4,[112,44,42],.6);else ball(x,y,s*(1+R()*.35),s*(.7+R()*.3),R()*3,e,c[R()**1.5*c.length|0],k>1?.12:0)}},
dust=s=>each(-9,-20,BW+9,BH,(x,y,o)=>{if(!L[o])return;const k=cl((n3(x*2,y*2+s)-.2)*4+n2(x,y)*.8-.2);set(o,Z[o]+k*(.36*n1(x,y)+.3*n2(x,y+9)),mx([255,240,208],mx([222,178,102],[248,222,162],n1(y,x)),k),.3*(1-k))}),
fall=(R,k,n,g=9)=>gom(R,k,n,()=>{const x=R()*BW;return[x,BH-.6+R()*R()*g*n3(x,90)]}),
JU=P('8e2219 dea468 741814 bd6a3e'),PN=P('fbeecb 6f9147 9dbd68 f6cd62'),
flower=(x,y,r,q=1,e=4)=>each(x-r-1,y-r-1,x+r+1,y+r+1,(X,Y,o)=>{X-=x;Y=(Y-y)/q;const a=atan2(Y,X),d=hypot(X,Y)/(r*(1+.03*sin(a*3+x)+.02*sin(a*7))),k=1-d*d;if(k<0)return;const s=(d**.85*r/1.75-a/6.283+x)%1,w=abs((s+1)%1-.5)*2,z=e+V+k*1.5+(1-w)*1.1;if(z>Z[o])set(o,z,mx(d>.84?JU[0]:mx(JU[1],JU[3],d*.5),JU[2],cl(w*2.6-1.45)),.45);Q[o]=max(Q[o],k*r*2)}),
nut=(x,y,r,s=1,e=4)=>ball(x,y,2.7*s,1.45*s,r,e,PN[0],.7,0,.3),leaf=(x,y,r,s=1,e=3.6)=>{ball(x,y,4*s,1.9*s,r,e,PN[1],.5,0,.3);ball(x-cos(r)*.3,y-sin(r)*.3,2.9*s,.8*s,r,e+1.3,PN[2],.5,0,.3)},
// 대추꽃, 잣꽃, 대추채
mo=(R,k,x,y,s=1,q=1)=>{const r=R()*6.3,p=(a,d,f)=>f(x+cos(a)*d*s,y+sin(a)*d*s*q,atan2(sin(a)*q,cos(a)));
 if(!k){for(const a of[-.42,.42])p(r+a,6.6,(X,Y,t)=>leaf(X,Y,t,s));p(r+PI,6.4,(X,Y,t)=>nut(X,Y,t+1.3,s*.9));flower(x,y,5*s,q)}
 else if(k<2){for(let i=0;i<5;i++)p(r+i*1.257,3.5,(X,Y,t)=>nut(X,Y,t+PI,s));flower(x,y,2*s,q,5)}
 else{for(let i=0;i<5;i++)p(r+i*1.257,3.2,(X,Y,t)=>ball(X,Y,3*s,2.2*s,t,3.4+i*.25,PN[3],.35,0,-.3,1.1));flower(x,y,2*s,q,5)}},
row=(R,y,ks,g=37)=>{let i=R()*3|0;for(let x=9+R()*12;x<BW;x+=g*(.62+R()*.76))mo(R,ks[i++%ks.length],x,y+(R()-.5)*8,.8+R()*.4)},
// 앞면: 팥시루, 무지개, 인절미, 쑥절편, 흑임자, 백설기, 약식(p 딱 맞은 층, s 둘째 판)
FL=[
 (R,p,s)=>{const a=x=>5.6+5*n3(x,s*50),b=x=>23.4+4*n3(x,20+s*50);bg(94,44,46);slab(R,a,b,2,(x,y)=>mx([206,158,156],WH,cl(min(y-a(x),b(x)-y)/2.8+n2(x,y)*.6-.15)),.22);
  gom(R,0,1000,()=>{const x=R()*BW;return[x,R()*(a(x)+.8)]});gom(R,0,1000,()=>{const x=R()*(BW+2)-1;return[x,b(x)-.6+R()*(35-b(x))]});fall(R,0,150);gom(R,0,40,()=>[R()*BW,9+R()*15,2.4],.7);if(p)row(R,15.6,[0,1,2])},
 (R,p,s)=>{const c=P(s?'cbb0e0 fdf6ea f9b6c2 fde49a b3d18a':'f9b6c2 fdf6ea b3d18a fde49a cbb0e0');slab(R,top0,bot,2,(x,y)=>{const q=max(0,(y+n3(x,y)*3.4-1.9)/6.7),k=min(4,q|0);return mx(c[k],c[min(4,k+1)],cl((q-k-.8)*4.4+n2(x,y)*.9-.4))},.08,2);fall(R,3,90,6);if(p)row(R,16.6,[1,0,2])},
 (R,p,s)=>{bg(150,96,48);for(let r=0;r<2;r++)for(let x=1.4;x<BW+8;){const w=r?25+R()*14:20+R()*10,h=r?11+R()*2.4:9;ball(x+w/2,r?34.6-h:9.4+R()*2,w/2+1.6,h,(R()-.5)*.28,r?2.6:-2.6,WH,.5,1,0,6.4);x+=w-.8}
  dust(s*60);gom(R,1,1500,()=>{const x=R()*BW,y=R()*BH;return[x,y,on(x,y)-.12]});fall(R,1,200);if(p){V=5;row(R,16.8,[0,2]);V=0}},
 (R,p,s)=>{bg(52,62,34);let i=s*3;for(let x=15.4;x<BW+20;x+=22+R()*2.4)tile(x,17.1+R()*.6,15.2,16.4,i++,p,(R()-.5)*.09,1)},
 (R,p,s)=>{const y=[0,4.6,14.6,18.4,28.6,34].map((q,i)=>x=>q+(i&&i<5?2.8*n3(x,i*20+s*50)-1:0));bg(52,46,52);for(const i of[1,3])slab(R,y[i],y[i+1],2,(X,Y)=>mx([176,168,172],WH,cl(min(Y-y[i](X),y[i+1](X)-Y)/2+n2(X,Y)*.6-.1)),.2);
  for(const i of[0,2,4])gom(R,2,1700,()=>{const x=R()*BW;return[x,y[i](x)-.5+R()*(y[i+1](x)-y[i](x)+1.2)]});fall(R,2,300);gom(R,2,190,()=>[R()*BW,R()*BH,2.3],.8);if(p)row(R,16.8,[1,0])},
 (R,p,s)=>{slab(R,top0,bot,2,(x,y)=>mx(WH,[246,234,222],n4(x,y)*.6),.1,2);fall(R,3,140,6);
  for(let x=5+R()*6;x<BW;x+=9+R()*13){const y=4+R()*26,r=R()*3;ball(x,y,3.4,2.6,r,.7,[226,212,206]);ball(x,y,2.8,2.1,r,1.8,[52,40,50],.65);if(R()<.35)ball(x+.3,y+.2,1.7,1.2,r,3.1,[172,186,112],.2)}for(let x=18+R()*24;x<BW;x+=p?33+R()*9:62+R()*22)mo(R,p?R()*2.4|0:0,x,12+R()*10,1.05)},
 (R,p,s)=>{bg(112,58,24);grain(R,2100,()=>[R()*(BW+1)-.5,R()*(BH+1)]);stud(R,20,()=>[R()*BW,4+R()*26]);if(p)row(R,16.6,[0,1])}],
RI=P('c47c3e a85e2a dc9a58 924a1e e8b478'),grain=(R,n,f)=>{while(n-->0){const [x,y,e=1]=f();ball(x,y,2.3,1.12,R()*3,e+R()*1.7,RI[R()*5|0],.85)}},
 stud=(R,n,f)=>{for(;n-->0;){const [x,y]=f(),k=n%4,r=R()*3;k<1?ball(x,y,4.2+R(),3.4,r,2.4,PN[3],.4,1):k<2?ball(x,y,4.4,2.7,r,2.2,JU[0],.7):nut(x,y,r,1.1,3.2)}},
TC=P('7d9a58 fbf3e4 8ba764'),
// 절편 한 개(sk 윗면 기울임)
tile=(x,y,a,b,i,p,ro,sq,sk=0)=>{const c=TC[[0,2,1,0,1][i%5]],K=(i*5+(i>>2))%3,ln=(d,q=.7)=>cl(1.6-d/q);each(x-a-DX,y-b,x+a+DX,y+b,(X,Y,o)=>{Y-=y;X+=sk*Y-x;const u=(X+Y*ro)/a,w=(Y-X*ro)/b,A=u*u,B=w*w,t=1-A*A*A-B*B*B;if(t<=0)return;const V=w*13,v=u*13,r=sqrt(v*v+V*V);
  let h=ln(abs(r-11)),n;if(r<10.4)n=atan2(V,v),h=max(h,K<1?max(ln(abs(r-9.2*(.6+.4*abs(cos(n*4))))),ln(abs(r-2.6))):K<2?max(ln(abs(r-3)),r>3?ln(abs(sin(n*5+r*.22))*r*.2):0):max(ln(abs(((v+V)%5+5)%5-2.5)),ln(abs(((v-V)%5+5)%5-2.5))));
  let q=mx(c,c.map(e=>e*.7),h*.5);if(c[2]<150)q=mx(q,[64,88,40],cl(n1(X*.6+x*3,Y*2)*4-2.9)*.7);else if(p&&r<3)q=mx(q,[244,132,156],cl((3-r)*1.6)*.8);
  const z=(3.2*sqrt(t)-u*1.5+.2*n2(X+x,Y+y+20)-h*.8)*sq;if(z>Z[o])set(o,z,q,.8);Q[o]=max(Q[o],t*8)})},
M=3,OD=[0,3,2,4,1,6,5],JF=(v,p)=>['tteok'+v+!!p,BW+M,M+BH+OV,M,M,()=>FL[OD[v%7]](rs(v*3+5),p,v/7|0),1],F=(v,p)=>cp(JF(v,p)),
I=(m,s,n,x,y,w,h)=>{const d=A.dpr;if(abs(n/d-w)+abs(m.height/d-h)<1.2){x=round(x*d)/d;y=round(y*d)/d;w=n/d;h=m.height/d}A.cx.drawImage(m,s,0,n,m.height,x,y,w,h)},
side=(v,p)=>pic('tteokS'+v+!!p,DX+1,BH+DH+4,g=>{const m=F(v,p),k=m.width/(BW+M);g.transform(1,-DH/DX,0,1,1,DH);g.drawImage(m,103.5*k,2*k,26.5*k,m.height-2*k,-1,-1,DX+1,BH+OV+1);g.globalCompositeOperation='source-atop';g.fillStyle='#2a0e2466';g.fillRect(-1,-1,DX+1,60)}),
// 윗면(폭 w)
TW=5,TT=DH+14,JT=(v,w=BW)=>[w>200?'T'+v:'',w+DX+TW*2,TT+6,TW,TT,()=>{const R=rs(v*9+w/15),m=OD[v%7],at=(x,t)=>[x+DX*t,-DH*t],any=()=>at(R()*w,R()),
 top=(q,g,e=2)=>each(-1,-DH,w+DX+1,2,(x,y,o)=>{const t=-y/DH,X=x-DX*t;if(t>1||X<0||X>w)return;set(o,e+.2*n1(x,y*1.5)+.3*n2(x,y*1.5),q,g,m===5?1.03-.46*cl(t*6-5):1.03);if(t>=0)Q[o]=1}),
 edge=(n,k)=>gom(R,k,n,()=>R()<.7?at(R()*w,(R()<.5)+(R()-.5)*.1):at(w,R()));
 if(m===0||m===4){const k=m?2:0;top(GM[k][0][0],0);gom(R,k,w*(k?18:9),()=>[...any(),2+R()*1.6]);edge(w*(k?3:1.4)|0,k)}
 else if(m===2){top([176,118,58],0,-3);for(const t of[.8,.24])for(let x=-2;x<w-3;){const q=min(w+2-x,17+R()*10);ball(...at(x+q/2,t),q/2+.8,4,(R()-.5)*.1,-1.4,WH,.5,1,0,4);x+=q}dust(v*9);gom(R,1,w*8,()=>{const [x,y]=any();return[x,y,on(x,y)-.12]})}
 else if(m===3){top([52,62,34],0,-3);const n=max(1,round(w/24)),q=w/n;for(let i=0;i<n;i++)tile(q*(i+.5)+DX/2,-DH/2,q/2+(n>1?1.6:0),DH/2,i+1,1,0,.62,DX/DH)}
 else if(m===6){top([112,58,24],0,0);grain(R,w*5,()=>[...any(),1.4]);stud(R,w/11|0,()=>{const [x,y]=any();return[x,y-1]})}
 else{const c=m<2?P(v>6?'cbb0e0':'f9b6c2')[0]:WH;top(c,.05);for(let i=w*4;i-->0;){const [x,y]=any(),s=.3+R()*R()*.8;ball(x,y,s,s*.7,0,2,mx(c,[255,252,246],.4))}}
 for(let n=max(1,round(w/44)),i=0;i<n;i++)if(m!==3)mo(R,(i+v)%3,...at(w*(i+.3+R()*.4)/n,.36+R()*.3),(.82+R()*.3)*min(1,.4+w/40),.7)},0,OD[v%7]&1?'#0000':undefined],topIm=(v,w)=>cp(JT(v,w),'tteokT'+v+'.'+w),
// 김: 아래는 넓고 위로 갈수록 흩어진다
wisp=k=>{let c=RC['w'+k];if(!c){c=RC['w'+k]=cv(60,96);const d=c.m.data.fill(255);for(let o=0;o<5760;o++){const X=(o%60-29.5)/30,t=1-(o/60|0)/96,u=X-(.34*sin(t*4.2+k*2.1)+1.1*(n3(X*14+k*70,t*30+k*20)-.5))*t,n=n3(u*28+k*110,t*22+k*50)*.75+n2(u*14+k*33,t*9)*.25,m=cl(t*1.8);
 d[o*4+3]=255*cl(1-(u/(.86-.3*t))**2)**1.5*((1-m)*(.35+.4*n)+m*max(0,1-abs(2*n-1))**(1.2+2.6*t))*cl(t*5)*cl(2-t*2)**.9}c.g.putImageData(c.m,0,0)}return c},
steam=(X,Y,w,n,d)=>{const {cx:c,S,T}=A;lean+=(d-lean)*.04;for(let i=0;i<n;i++){const z=T*(.16+i*.618%1*.09)+i*.37,t=z%1,m=z|0,f=a=>(i*.382+m*a)%1,k=(.62+.6*f(.31))*(.8+t*.4)*S;c.save();c.globalAlpha=sin(t*PI)*(.6+.35*f(.7));c.translate(X+w*(.1+.82*f(.27))-lean*t*7*S,Y-(t*20-4)*S);c.transform(i+m&1?-k:k,0,lean*.24+sin(T*1.3+i*2)*.1,k,0,0);c.drawImage(wisp([1,13,11,4][(i+m)%4]),-20,-62,40,64);c.restore()}},
// 시루
PW=BW+DX+28,pot=()=>{if(!RC.P){RC.P=0;RC.P=pic(0,PW+8,66,g=>{g.translate(4,12);const lg=(...a)=>A.lg(g,...a),D=(f,d,s,w)=>{const p=new Path2D(d);if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}return p},c=PW/2,E=y=>`M5 ${y}Q5 ${y+6} ${c} ${y+6.6}T${PW-5} ${y}`;g.lineCap='round';
 D(lg(0,8,0,24,'#1c0c06','#4a2814'),`M4 18C4 12 60 8 ${c} 8S${PW-4} 12 ${PW-4} 18 200 26 ${c} 26 4 24 4 18Z`,'#8a5230',1.6);const f=F(0,0);g.drawImage(side(0,0),13+BW,17-DH,DX+1,BH+DH+4);g.drawImage(f,0,0,f.width,f.height/2,11,14,BW+M,(M+BH+OV)/2);g.drawImage(topIm(0,BW),9,17-TT,BW+DX+10,TT+6);
 for(const x of[1,-1])for(const [w,f] of[[7,'#241008'],[4.4,x>0?'#a96c40':'#4a2814']])D(0,`M${c-x*(c-10)} 27q${-x*10} 1 ${-x*9} 5t${x*10} 4`,f,w);
 g.save();g.clip(D(lg(0,0,PW,0,'#54301a','#a96c40','#cf9262','#8a5230','#5a3018','#2e170c'),`M8 18C8 36 11 46 18 52H${PW-18}C${PW-11} 46 ${PW-8} 36 ${PW-8} 18Q${c} 32 8 18Z`));
 for(const y of[26,40])D(0,`M0 ${y}Q${c} ${y+9} ${PW} ${y}`,'#2e170c77',.9);let d='M2 33';for(let i=0;i<18;i++)d+=`Q${i*14+9} ${33+4*sin((i+.5)/18*PI)+(i&1?7:-7)} ${i*14+16} ${33+4*sin((i+1)/18*PI)}`;D(0,d,'#e8b48a55',1.5);
 const q=g.createRadialGradient(62,34,2,62,34,34);q.addColorStop(0,'#ffe6c05c');q.addColorStop(1,'#ffe6c000');g.fillStyle=q;g.fillRect(0,0,PW,60);g.fillStyle=lg(0,40,0,53,'#1c0c0600','#1c0c0699');g.fillRect(0,38,PW,16);g.restore();
 D(0,E(18),'#2a140a',7);D(0,E(17.4),'#7a4626',5.4);D(0,E(16.6),lg(0,0,PW,0,'#8a5230','#eebb8c','#b97a48','#5a3018'),2)})}return cp(['P',PW+8,66],'tteokP')},
// 튀는 조각
BC=[0,3,1,,2,3],chip=(k,j)=>cp(['',20,20,10,10,()=>{const R=rs(k*5+j);if(j>2)j>3?flower(0,0,6.6):nut(0,0,.4,2.7);else for(let i=0;i<60;i++){const a=R()*6.3,q=R()*4.6,s=.9+R()*1.3,c=k===3?TC:k===6?RI:GM[BC[k]][0];ball(cos(a)*q,sin(a)*q*.8,s,s*.8,R()*3,1+(4.6-q)*.8,c[R()*3|0],.1)}}],'tteokB'+k+'.'+j),
TD=[];for(let v=0;v<14;v++)TD.push(JF(v,0),JT(v),JF(v,1));
let qn=0,pb=0,lb=0,np=0,lean=0;const up=new WeakMap(),
K={n:14,bitG:.9,
 draw(b,X,Y,w,h,mov){np=0;const {cx:c,S,T}=A,wait=A.phase=='idle',no=(wait||T<2)&&!RC.T0,v=(b.f+13)%14,u=h/BH,B=b.w,k=B<60?max(1,round(B)):round(B/15)*15,N=k+DX+TW*2,q=w/k/S;
  if(mov&&TD[0]&&(wait||no||T>.6&&++qn&1)&&mk(TD[0],no?14:4))TD.shift();
  if(no){A.faces(X,Y,w,h,'#b98','#634');c.fillStyle='#a77';return c.fillRect(X,Y,w,h)}
  if(!b.f&&!mov){const m=pot();return I(m,0,m.width,X-18*S,Y-29*u,(PW+8)*S,66*u)}
  const f=F(v,b.p),e=side(v,b.p);I(e,0,e.width,X+w-S,Y-DH*S,(DX+1)*S,h+(DH+4)*S);I(f,0,round((B+M)*f.width/(BW+M)),X-M*S,Y-M*u,w+M*S,(M+BH+OV)*u);
  if(mov)pb=0;else if(!b.vx){if(pb&&pb.f===b.f-1)up.set(pb,b);lb=pb=b}
  const n=!mov&&up.get(b);let l=0,r=N;if(n){const z=k/B,t=(B-n.w)/2,i=(n.x-b.x+t)*z,j=(b.x-n.x+t)*z;if(j>.5)l=max(0,N-j-31);else r=i>.5?min(N,i+29):0}
  if(r){const m=topIm(v,k),j=m.width/N;l=round(l*j);r=round(r*j)-l;if(abs(q-1)<.002)I(m,l,r,X+(l/j-TW)*S,Y-TT*u,r/j*S,(TT+6)*u);else{c.save();c.transform(q*S,0,(q-1)*DX/DH*S,u,X,Y);c.drawImage(m,l,0,r,m.height,l/j-TW,-TT,r/j,TT+6);c.restore()}}
  if(n)c.drawImage(pic('tteokG',4,8,g=>{g.fillStyle=A.lg(g,0,0,0,8,'#00000029','#0000');g.fillRect(0,0,4,8)}),X,Y+4*u,w,6*u);
  if(mov)steam(X,Y,w+DX*S,min(5,1+w/S/40|0),b.dir)},
 bit(c,s,p){if(++np>30||!lb)return;p.q??=OD[(lb.f+13)%7];s*=1.8;c.drawImage(chip(p.q,p.i%5),-s,-s,s*2,s*2)}};
return K}
