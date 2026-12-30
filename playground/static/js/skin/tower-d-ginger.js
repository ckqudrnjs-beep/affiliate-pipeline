/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 하늘 탑 블록 '과자집 탑'(2027-11-29)
(window.NRS=window.NRS||{})['tower-d-ginger']=A=>{
const {BW,BH,DX,DH,OV,pic,rs}=A,{PI,cos,sin,abs,max,min,round,sqrt,atan2,hypot,exp}=Math,P=s=>s.split(' ').map(q=>q.match(/../g).map(h=>parseInt(h,16))),
cl=v=>v<0?0:v>1?1:v,mx=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
nz=(c,s)=>{const R=rs(s),T=new Float32Array(10140);for(let i=0;i<10140;i++)T[i]=i<9973?R():T[i-9973];return(x,y=0)=>{const X=(x*.8+y*.6+90)/c,Y=(y*.8-x*.6+900)/c,i=X|0,j=Y|0,k=(i+j*157)%9973,p=T[k],q=T[k+157];let u=X-i,v=Y-j;u*=u*(3-2*u);v*=v*(3-2*v);const a=p+(T[k+1]-p)*u;return a+(q+(T[k+158]-q)*u-a)*v}},
n1=nz(.75,1),n2=nz(2,2),n3=nz(8,3),n4=nz(26,4);
// 작은 지형으로 빚는다(1단위 3화소): Z 높이, C 색, Q 덮임, L 윤기(-1 은 스스로 빛남)
let W,H,X0,Y0,GL,Z,C,Q,L,B,b,op,ok,end,lim;
const U=3,ME=[0,1].map(()=>[1,3,1,1,1,1].map(k=>new Float32Array(13e4*k))),go=()=>{if(op++<ok)return 1;if(op%8<1){const t=performance.now();if(t>(end||=t+lim))throw 0}ok=op},
set=(o,z,q,g=0,k=1)=>{const j=o*3;Z[o]=z;C[j]=q[0]*k;C[j+1]=q[1]*k;C[j+2]=q[2]*k;L[o]=g},
// 큰 그림 J=[이름,폭,높이,ox,oy,빚기,s]. ms 만큼만 빚고 다음 장면에 잇는다
RC={},M=3,gl=(g,x,y,r,a,q,w=q)=>{const l=g.createRadialGradient(x+M,y+M,0,x+M,y+M,r);l.addColorStop(0,w);l.addColorStop(.25,q+(w===q?'99':''));l.addColorStop(1,q+'00');g.globalAlpha=a;g.fillStyle=l;g.fillRect(x+M-r,y+M-r,r*2,r*2);g.globalAlpha=1},
mk=(J,ms)=>{const [id,w,h,ox,oy,f,s]=J;let c=RC[id];if(c)return c;[Z,C,Q,L,B,b]=ME[ms?1:0];lim=ms||1e9;ok=ms?J.k|0:0;op=end=0;GL=[];W=round(w*U);H=round(h*U);X0=ox;Y0=oy;const n=W*H,R=rs(9);
 if(!ok){c=J.c=document.createElement('canvas');c.width=W;c.height=H;J.m=c.getContext('2d').createImageData(W,H);for(const a of[Z,Q,L,B])a.fill(0)}c=J.c;const x=c.getContext('2d'),d=J.m.data,G=q=>x.globalCompositeOperation=q;
 try{f();if(!go()){for(let o=6,a=0;o<n-5;o++)B[o]=a+=(Z[o+5]-Z[o-6])/11;for(let o=0;o<n;o++)b[o]=o<W*6?0:b[o-W]+((o<n-W*5?B[o+W*5]:0)-B[o-W*6])/11}
 for(let r=W;r<n-W;r+=W)if(!go())for(let o=r;o<r+W;o++)if(Q[o]>0){const i=o*4,j=o*3,w=C[j+2]/255;let s=L[o],k=1,t=0;if(s<0)s=0;else{const gx=(Z[o+1]-Z[o-1])*1.5,gy=(Z[o+W]-Z[o-W])*1.5,l=1/sqrt(gx*gx+gy*gy+1);k=max(.14,.46+.82*max(0,(gx*.46+gy*.62+.64)*l)-min(.52,max(0,b[o]-Z[o])*.2)+(R()-.5)*.03);k=1-(1-k)*(1-.55*w*w);t=1-k;if(s){let g=max(0,(gx*.27+gy*.36+.9)*l);g*=g;g*=g;g*=g;s*=g*g*g*190}}
  d[i]=C[j]*(k+.2*t*(1-w))+s;d[i+1]=C[j+1]*(k+.03*t)+s;d[i+2]=C[j+2]*(k+.2*t*w)+s;d[i+3]=min(1,Q[o])*255}}catch(e){if(e)throw e;J.k=ok;return}
 x.putImageData(J.m,0,0);c.L=GL;x.scale(U,U);
 if(s){G('source-atop');x.fillStyle=A.lg(x,0,M,0,M+BH,'#fff2dc18','#fff2dc00','#2a0c1c3c');x.fillRect(0,0,w,h);G('lighter');for(const [X,Y,r,q,a] of GL)gl(x,X,Y,r,a,q)}
 G('destination-over');x.shadowColor='#1c0a0c55';x.shadowBlur=4.8;x.shadowOffsetX=1.5;x.shadowOffsetY=2.7;x.drawImage(c,0,0,w,h);if(id)RC[id]=c;return c},
 cp=(id,J)=>pic(id,J[1],J[2],(g,w,h)=>{g.imageSmoothingQuality='high';g.drawImage(mk(J),0,0,w,h)}),
each=(x0,y0,x1,y1,f)=>{for(let j=max(1,(y0+Y0)*U|0),J=min(H-1,(y1+Y0)*U);j<J;j++)if(!go())for(let i=max(1,(x0+X0)*U|0),I=min(W-1,(x1+X0)*U);i<I;i++)f((i+.5)/U-X0,(j+.5)/U-Y0,j*W+i,i)},
// 조각: d 가장자리까지 거리, S 모서리 둥글기, m 높이, e 밑높이, q 색, g 윤기, t 아래로 솟음
pc=(x,y,w,h,d,S,m,e,q,g=0,t=0)=>each(x-w,y-h,x+w,y+h,(X,Y,o)=>{const u=X-x,v=Y-y,a=d(u,v);if(a<=0)return;const k=1-min(1,a/S),z=e+m*sqrt(1-k*k)+v*t;if(z>Z[o])set(o,z,q.call?q(u,v,a,X,Y):q,g);if(Q[o]<1)Q[o]=max(Q[o],min(1,a*3))}),
bx=(a,b,r=1)=>(x,y)=>{const u=abs(x)-a+r,v=abs(y)-b+r;return r-(u>0&&v>0?sqrt(u*u+v*v):max(u,v))},ds=(r,f=1)=>(x,y)=>r-hypot(x,y/f),ar=(a,b)=>(x,y)=>y<a-b?a-hypot(x,y+b-a):min(a-abs(x),b-y),ring=(d,r)=>(u,v)=>r-abs(d(u,v)),
 star=(r,f=1)=>(x,y)=>{y/=f;return(r*(.72+.28*cos(5*atan2(x,-y)))-hypot(x,y))*.8},hrt=(r,f=1)=>(x,y)=>{const k=r*1.75,m=(x=abs(x)/k)+(y=.56-y/k/f);return k*(m>1?.354-hypot(x-.25,y-.75):min(hypot(x,y-1),hypot(x-max(m,0)/2,y-max(m,0)/2))*(x<y?1:-1))},
WH=[255,253,249],RD=[214,34,46],CK=P('7c4119 b4702f d69a56 45220f'),CH=P('5e3019 3c1d0f 7d4627'),CS='e8323e f7a823 4fb34a 9156cf ff7ca4 38a4dc',CD=P(CS),GS=P('ffc64a ff9450 9ade6c 78ccee ff86a0'),
// 구운 과자 색, 결
ck=(x,y,t,h=0)=>{const k=cl(t/4.5)*.62+n3(x,y)*.45+n2(x,y)*.24-.2+h;return k<.5?mx(CK[0],CK[1],cl(k*2)):mx(CK[1],CK[2],cl(k*2-1))},
wall=(h=0)=>each(0,-1,BW+3,BH,(x,y,o)=>{set(o,0,ck(x,y,min(x+1,BH-y),h));Q[o]=1}),
bake=(R,n=400)=>{each(-9,-9,BW+20,BH+9,(x,y,o)=>{if(L[o]||!Q[o])return;Z[o]+=.3*n1(x,y)+.42*n2(x,y);const j=o*3,k=.88+.24*n1(y+9,x);C[j]*=k;C[j+1]*=k;C[j+2]*=k});
 while(n-->0){const x=R()*BW,y=R()*BH,r=.35+R()*R()*.8,h=R()<.3;each(x-r,y-r,x+r,y+r,(X,Y,o)=>{const k=1-((X-x)**2+(Y-y)**2)/r/r;if(k<0||L[o])return;Z[o]-=k*r*.7;if(h)for(let i=3;i-->0;)C[o*3+i]*=.62})}},
// 아이싱 처마(고드름 길이 l)
eave=(R,l)=>{const D=[],y=[],g=[];for(let x=-3;x<BW+5;x+=4+R()*7.4)D.push([x,1.3+R()*1.5,R()**1.7*l+.8]);for(let i=0;i<W;i++){const x=(i+.5)/U-X0;let a=3.1+2.2*n3(x,9+l),s=0;for(const [c,r,h] of D){const u=(x-c)/r,k=h*exp(-u*u);a+=k;s-=2*u/r*k}y[i]=a;g[i]=sqrt(1+s*s)}
 each(0,-2,BW+3,30,(x,Y,o,i)=>{const t=(y[i]-Y)/g[i];if(t<=0)return;const k=1-min(1,t/1.8),q=max(0,1.6-Y);set(o,max(Z[o],3+2.8*sqrt(1-k*k)+.3*n2(x,Y)-q*q*.3),WH,.5);if(Y>=0)Q[o]=max(Q[o],min(1,t*3))})},
// 아이싱 줄 y=f(x)
pipe=(f,s,e,k=0,q=WH,x0=0,x1=BW+3)=>{for(let i=(x0+X0)*U|0;i<(x1+X0)*U;i++){const x=(i+.5)/U-X0,y=f(x),d=(f(x+.3)-f(x-.3))/.6,n=sqrt(1+d*d),r=s*(k?.72+.4*abs(sin(x*k)):1);each(x-.1,y-r*n,x+.1,y+r*n,(X,Y,o)=>{const u=(Y-y)/n/r,t=1-u*u;if(t<=0)return;const z=e+r*sqrt(t);if(z>Z[o])set(o,z,q,.5);Q[o]=1})}},
cane=(x,y0,y1,r=2.7,e=1.5)=>each(x-r,y0,x+r,y1,(X,Y,o)=>{const u=(X-x)/r,t=1-u*u,z=e+sqrt(t)*r*1.2;if(z>Z[o]){const s=((Y+u*2.6)/7.4%1+1)%1,k=cl(4.5-abs(s-.3)*22)+cl(1.6-abs(s-.74)*30)*.8;set(o,z,mx(WH,RD,cl(k)),.75)}Q[o]=max(Q[o],min(1,t*4))}),
gum=(x,y,r,q,e=1.5,f=1)=>pc(x,y,r,r,(u,v)=>v>r*f*.62?0:ds(r,f)(u,v*.94),r,r*.95,e,(u,v,t,X,Y)=>mx(q,WH,cl(n1(X*1.5,Y*1.5)*3.4-1.9)*.7),.22),
mint=(x,y,r,e=1.5,f=1,q=RD)=>pc(x,y,r,r,ds(r,f),r*.5,r*.42,e,(u,v)=>{const a=atan2(v/f,u)*.955+hypot(u,v/f)/r*.7;return mx(WH,q,cl((.25-abs(((a%1)+1)%1-.5))*r*1.6+.5))},.8),
cook=(x,y,r,s,e=1.2,f=1)=>{const d=s?star(r,f):hrt(r*.8,f);pc(x,y,r,r,d,1.3,1.7,e,(u,v,t,X,Y)=>ck(X,Y,t*1.6,.12));pc(x,y,r,r,(u,v)=>.55-abs(d(u,v)-1.3),.5,.7,e+1.6,s?WH:RD,.5)},
// 사탕 창문, 덧문, 사탕 전구 줄
win=(R,x,y,a,b,arc,k=1)=>{const d=arc?ar(a,b):bx(a,b,1.5),c=[0,1,2,3].map(()=>GS[R()*R()*5|0]);pc(x,y,a,b,d,.1,0,1,(u,v)=>mx(mx(c[(u>0)+(v>0)*2],[96,44,30],1-k),[255,246,206],.86*k*exp(-(u*u/a/a+v*v/b/b)*2.1)),-1);
 pc(x,y,1,b,bx(.65,b,.5),.6,.9,1.6,WH,.5);pc(x,y+(arc?b*.2:0),a,1,bx(a,.65,.5),.6,.9,1.6,WH,.5);pc(x,y,a+2,b+2,ring(d,1.4),1.4,2.1,1.5,WH,.5);pc(x,y+b+1.2,a+4,3,bx(a+3,1.7,1.7),1.7,2.6,2.2,WH,.5);GL.push([x,y,a*2.1,'#ffb43c',.3*k])},
shut=(x,y,a,b)=>pc(x,y,a,b,bx(a,b,.8),1,1.5,1.2,(u,v)=>CH[((v+b)%3.4)<.7||abs(u)>a-.9?1:0],.35),
bulbs=(R,y=9)=>{const g=34+R()*28,t=R()*g,h=3+R()*3.4,f=x=>{const u=(x+t)/g%1*2-1;return y+h*(1-u*u)};pipe(f,.5,5,0,[46,92,52]);for(let x=5,i=R()*6|0;x<BW;x+=9+R()*3,i++){const q=CD[i%6],Y=f(x);pc(x,Y+.4,1.2,1.2,bx(1,1,.4),.6,1,5.4,CK[3],.4);pc(x,Y+3.4,2,2.6,ds(1.8,1.35),.1,0,7,(u,v)=>mx(q,WH,.75*exp(-((u+.5)**2+(v+.7)**2)*.9)),-1);GL.push([x,Y+3.4,6.5,'#'+CS.substr(i%6*7,6),.4,1])}},
// 앞면: 창문, 비스킷 벽, 젤리와 꽃줄, 기와, 회랑, 초콜릿 벽, 맨 아래층(p 딱 맞은 층, s 두 번째 판)
TK=P('b4702f 6b3a1f d69a56 8e5226'),
FL=[
 (R,p,s)=>{wall();for(let i=0;i<3;i++){const x=34.5+i*70.5;win(R,x,20.4,10.4,8,(i+s)%2);for(const k of[-1,1])shut(x+k*17,20,4,8.4)}bake(R);cane(69.8,3,BH);cane(140.2,3,BH);if(p)bulbs(R);eave(R,p?5:9)},
 (R,p,s)=>{each(0,-1,BW+3,BH,(x,y,o)=>{set(o,.5*n2(x,y),WH,.3);Q[o]=1});for(let r=0;r<3;r++)for(let x=-4-R()*16;x<BW+3;){const a=10+R()*5,t=R(),y=6.6+r*10.4;x+=a;pc(x,y,a,4.6,(u,v)=>x+u<0?0:bx(a-.5,4.3,1.7)(u,v)+.28*sin((abs(u)>a-1.2?v:u)*3.6),1.1,1.7,1,(u,v,d,X,Y)=>{const h=hypot(((u+a)%5+5)%5-2.5,abs(v)-1.7)<.62,c=mx(ck(X,Y,d*2,t*.3),t>.74?CH[0]:CK[2],t>.74?.7:.12);return h?mx(c,CK[3],.75):c});x+=a+.7}bake(R,300);if(p)bulbs(R,8);eave(R,p?4:7)},
 (R,p,s)=>{wall(.06);bake(R);const g=35,a=5.2-17.5*s,f=k=>x=>{const u=((x-a)/g%1+1)%1*2-1;return 9+k*(1-u*u)};pipe(f(13),1.2,1.4,.9);pipe(f(7),.8,1.2);for(let x=a,i=R()*6|0;x<BW+4;x+=g,i++){gum(x,12,5,CD[i%6]);cook(x+g/2,14+R(),5,i%2);for(let q=-2;q<3;q++)gum(x+g/2+q*6,27.6-abs(q)*1.2,2.1,CD[(i+q+8)%6])}if(p)bulbs(R,7);eave(R,p?3:5)},
 (R,p,s)=>{wall(-.4);for(let r=3;r-->0;)for(let i=-1;i<15;i++){const x=i*15.4+(r+s)%2*7.7+2,y=8.4+r*10.3,t=TK[R()*4|0],h=R()*.2;pc(x,y,8,9,(u,v)=>v<0?7.9-abs(u):7.9-hypot(u,v),1.5,1.4,2.4,(u,v,d,X,Y)=>mx(ck(X,Y,d*1.6,h),t,.55),0,.17);pc(x,y,8,9,(u,v)=>v<-2?0:.8-abs(6.5-hypot(u,v)),.8,.9,4,WH,.5,.17)}bake(R,300);if(p)bulbs(R,8);eave(R,p?4:6)},
 (R,p,s)=>{wall();for(let i=0;i<7;i++){const x=17.8+i*30,k=i%2^s,d=ar(10.4,12.4);pc(x,20.4,10.4,12.4,d,.1,0,1,(u,v)=>mx([226,112,48],[255,240,180],.95*exp(-(u*u/60+(v-1)**2/90))),-1);GL.push([x,20,20,'#ffb43c',.3]);
   if(k){for(const [a,b] of[[-6,3.2],[-1,4.8],[4.4,6.6]])pc(x,18+a,b,5,(u,v)=>min(3.4-v,(v+3.6-abs(u)*6.6/b)*.6),1.2,1.4,1.2,(u,v)=>v>2.2?WH:[52,128,64],.3);pc(x,11.6,2.4,2.4,star(2.4),.8,1,2.4,[255,214,84],.5)}else{pc(x,24.6,6,3.4,bx(5.6,3,.8),1,1.4,1.2,CD[i%6],.5);pc(x,24.6,1,3.4,bx(.9,3,.4),.8,1,2.2,WH,.5);pc(x,18.9,4.6,2.6,(u,v)=>.8-abs(1.5-hypot((abs(u)-2.2)*.8,v+(abs(u)-2)*.4)),.8,1.2,2.2,WH,.5)}
   pc(x,20.4,12.6,14.4,ring(d,1.3),1.3,2,1.5,WH,.5)}bake(R);for(let i=0;i<8;i++)cane(i*30+2.7,3,BH,2.5);if(p)bulbs(R,7);eave(R,p?3:6)},
 (R,p,s)=>{each(0,-1,BW+3,BH,(x,y,o)=>{set(o,-1,CH[1]);Q[o]=1});for(let i=0;i<13;i++)for(let r=0;r<2;r++)pc(8.8+i*17.4,8.6+r*17,8.5,8.3,bx(8.4,8.2,1.4),2.4,2.2,0,(u,v,d,X,Y)=>mx(CH[0],CH[2],n4(X,Y)*.8),.4);for(let x=GL.X=12+R()*6,i=s;x<BW+4;x+=24+R()*5,i++){const y=19.5+R()*3,k=i%4;k===1?cook(x,y,7.6,1,3):k===3?cook(x,y,7.4,0,3):mint(x,y,6.6,3,1,k?CD[2]:RD);for(let a=0;a<9&&k%2<1;a++)gum(x+cos(a*.7)*8.6,y+sin(a*.7)*8.6,1,WH,2)}bake(R,0);if(p)bulbs(R,8);eave(R,p?4:8)},
 (R)=>{wall();const x=105;pc(x,21,10,13,ar(9.6,13),1.2,1.8,1,(u,v)=>CH[0],.4);for(const [a,b] of[[-1,1],[1,1],[-1,0],[1,0]])pc(x+a*4,16.6+b*9.4,3.4,4,bx(3.2,3.9,.8),1.2,1.3,2.6,CH[2],.4);pc(x+6,22,1.4,1.4,ds(1.3),1.3,1.3,3.8,[255,206,72],.9);pc(x,21,12,14.4,ring(ar(9.8,13.2),1.5),1.5,2.4,1.6,WH,.5);
  for(const k of[-1,1]){win(R,x+k*62,20,12,8.4,0);for(const j of[-1,1])shut(x+k*62+j*18,20,4,8.8);gum(x+k*22,29,4.4,CD[k>0?0:1]);cook(x+k*31,17,6,1)}bake(R);cane(89,5,BH);cane(121,5,BH);cane(4,3,BH);cane(206,3,BH);bulbs(R,7);eave(R,4)}],
JF=(v,p)=>['ginger'+v+!!p,BW+M,M+BH+OV,M,M,()=>{FL[v>11?6:v%6](rs(v*3+5),p,v/6&1);each(-M,-M,0,BH+OV,(x,y,o)=>Q[o]=0)},1],F=(v,p)=>cp('ginger'+v+!!p,JF(v,p)),
// 전구 번짐
glow=(v,k)=>pic('gingerG'+v+k,BW+M,30,g=>{F(v,1);for(const [x,y,r,c,,q] of RC['ginger'+v+true].L)if(q&&(x*7|0)%2===k)gl(g,x,y,r*1.2,1,c,'#fff')}),
I=(m,s,n,x,y,w,h)=>{const d=A.dpr;if(abs(n/d-w)+abs(m.height/d-h)<1.2){x=round(x*d)/d;y=round(y*d)/d;w=n/d;h=m.height/d}A.cx.drawImage(m,s,0,n,m.height,x,y,w,h)},
side=(v,p)=>pic('gingerS'+v+!!p,DX+1,BH+DH+4,g=>{const m=F(v,p),k=m.width/(BW+M);g.transform(1,-DH/DX,0,1,1,DH);g.drawImage(m,53*k,2*k,37*k,m.height-2*k,-1,-1,DX+1,BH+OV+1);g.globalCompositeOperation='source-atop';g.fillStyle='#2a0c2459';g.fillRect(-1,-1,DX+1,60)}),
// 윗면(폭 w)
TW=5,TT=DH+12,JT=(v,w=BW)=>[w>200?'T'+v:'',w+DX+TW*2,TT+6,TW,TT,()=>{const R=rs(v*9+w/15),h=min(1,.4+w/30),at=(x,t)=>[x+DX*t,-DH*t];
 each(-1,-DH,w+DX+1,2,(x,y,o)=>{const t=-y/DH,X=x-DX*t;if(t>1||X<0||X>w)return;const e=min(X,w-X,(1-t)*14),q=max(0,2-e);set(o,3+1.5*n3(x,y*1.6)+.3*n2(x,y*1.5)-q*q*.4,WH,.25,.985);if(t>=0)Q[o]=1});
 for(let i=w/3.4|0;i-->0;){const [x,y]=at(R()*w,R()),r=R()*3;pc(x,y,1.5,1.5,(u,v)=>.45-hypot(max(0,abs(u*cos(r)+v*sin(r))-.8),v*cos(r)-u*sin(r)),.45,.5,4,CD[R()*6|0],.5)}
 for(let n=max(1,round(w/40)),i=0;i<n;i++){const [x,y]=at(w*(i+.5+(R()-.5)*.4*(w>30))/n,.35+R()*.3),q=(i+v)%4;q<1?mint(x,y,4.6*h,3.6,.68,(i+v)%8?RD:CD[2]):q<2?gum(x,y,4*h,CD[(i*2+v)%6],3.6,.95):q<3?cook(x,y,5.4*h,1,3.6,.68):gum(x,y,3.6*h,CD[(i+v*2)%6],3.6,.95)}}],topIm=(v,w)=>cp('gingerT'+v+'.'+w,JT(v,w)),
// 앞마당
PW=BW+DX+44,JP=['P',PW,52,18,14,()=>{const R=rs(4),f=x=>32.4-5*n4(x,3)-1.6*n3(x,5);each(-17,16,BW+DX+25,37,(x,y,o)=>{const e=min(x+17,BW+DX+25-x)/14,t=(y-f(x)-9*max(0,1-e)**2)*.8;if(t<=0||y>36.4)return;const k=1-min(1,t/4);set(o,4+4*sqrt(1-k*k)+.6*n2(x,y),WH,.2);Q[o]=min(1,t*3)});
 for(const [x,h] of[[-6,1],[BW+DX+9,.8]]){for(let i=0;i<4;i++)pc(x,28-i*7.6*h,11*h,8,(u,v)=>min(4.4-v-abs(sin(u+i))*1.1,(v+7-abs(u)*(1.05+i*.28)/h)*.6),2.8,3.8,8+i*1.8,(u,v)=>v>2.2-abs(sin(u+i))*1.2?WH:[60,140,72],.3);for(let i=0;i<11;i++)gum(x+(R()-.5)*(15-i)*h,28-i*2.3*h,1.1,CD[i%6],13);pc(x,28-29.6*h,3.8,3.8,star(3.8),1,1.4,16,[255,214,84],.6)}
 for(const [x,r,q] of[[60,3.4,2],[67,2.6,0],[74,3,3],[136,3,1],[143,3.4,4],[151,2.7,2],[14,2.8,5],[196,3,0]])gum(x,31.6-R()*1.6,r,CD[q],7)}],
// 튀는 조각
chip=k=>cp('gingerB'+k,['',14,14,7,7,()=>{const R=rs(k+3);k<1?mint(0,0,5):k<2?gum(0,0,4.4,CD[1]):k<3?cook(0,0,5.6,1):k<4?gum(0,0,4.4,CD[2]):pc(0,0,5,5,(u,v)=>3.6-hypot(u,v)+1.6*n2(u+30,v),1.2,1.8,1,(u,v,t)=>ck(u,v,t*2));bake(R,0)}]),
TD=[JF(12),JT(0),JP];for(let v=0;v<12;v++)TD.push(JF(v),JT(v),JF(v,1));
let qn=0,pb=0,np=0;const up=new WeakMap();
const K={n:12,bitG:.9,
 draw(b,X,Y,w,h,mov){np=0;const {cx:c,S,T}=A,wait=A.phase==='idle',no=(wait||T<2)&&!RC.ginger0false,z=!b.f&&!mov,v=z?12:(b.f+11)%12,p=!!b.p&&!z,u=h/BH,B=b.w,k=B<60?max(1,round(B)):round(B/15)*15,N=k+DX+TW*2,q=w/k/S;
  if(mov&&TD[0]&&(wait||no||T>.6&&++qn&1)&&mk(TD[0],no?14:4))TD.shift();
  if(no){A.faces(X,Y,w,h,'#eef','#742');c.fillStyle='#b73';return c.fillRect(X,Y,w,h)}
  const f=F(v,p),e=side(v,p);I(e,0,e.width,X+w-S,Y-DH*S,(DX+1)*S,h+(DH+4)*S);const G=RC['ginger'+v+p].L,o=B<32&&G.X>B/2?G.X-B/2+M:0,m=o?0:M,F1=(g,y)=>{const e=g.width/(BW+M);I(g,round(o*e),round((B+m)*e),X-m*S,Y-M*u,w+m*S,y*u)};F1(f,M+BH+OV);
  if(p&&!mov){const j=sin(T*3+b.f*2);c.globalAlpha=abs(j)*.6;F1(glow(v,j>0?1:0),30);c.globalAlpha=1}
  if(mov)pb=0;else if(!b.vx){if(pb&&pb.f===b.f-1)up.set(pb,b);pb=b}
  const n=!mov&&up.get(b);let l=0,r=N;if(n){const z=k/B,t=(B-n.w)/2,i=(n.x-b.x+t)*z,j=(b.x-n.x+t)*z;if(j>.5)l=max(0,N-j-31);else r=i>.5?min(N,i+29):0}
  if(r){const m=topIm(z?0:v,k),j=m.width/N;l=round(l*j);r=round(r*j)-l;if(abs(q-1)<.002)I(m,l,r,X+(l/j-TW)*S,Y-TT*u,r/j*S,(TT+6)*u);else{c.save();c.transform(q*S,0,(q-1)*DX/DH*S,u,X,Y);c.drawImage(m,l,0,r,m.height,l/j-TW,-TT,r/j,TT+6);c.restore()}}
  if(z){const m=cp('gingerP',JP);I(m,0,m.width,X-18*S,Y-14*u,PW*S,52*u)}
  if(n)c.drawImage(pic('gingerH',4,8,g=>{g.fillStyle=A.lg(g,0,0,0,8,'#00000029','#0000');g.fillRect(0,0,4,8)}),X,Y+4*u,w,6*u);
  },
 bit(c,s,p){if(++np>30)return;s*=1.6;c.drawImage(chip(p.i%5),-s,-s,s*2,s*2)}};
return K}
