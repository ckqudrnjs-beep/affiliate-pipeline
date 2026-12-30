/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 캐릭터 '달토끼'(2027-09-06): 쪽빛 조끼에 색동 소매, 떡메를 메고 보름달 복주머니를 든 토끼
(window.NRS=window.NRS||{})['dodge-ch-rabbit']=A=>{
const {TAU,INK,bake,put,spr,ov,ln,lg,rg,rr,blink}=A,D=Math.PI/180,{sin,cos,abs,max,min,sqrt,atan2,ceil,round,sign,PI}=Math;
const hypot=(x,y,z=0)=>sqrt(x*x+y*y+z*z),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},hx=h=>{const n=parseInt(h,16);return[n>>16,n>>8&255,n&255]},pal=a=>a.split(' ').map(hx);
const LX=-.53,LY=-.65,LZ=.545,C={};let lo=0,cnt=0; // lo = 첫 순간에만 쓰는 흐린 그림
const K=(id,w,h,f,i=1.8,o=0)=>C[id=(lo?'~':'')+id]=spr('rb'+id,()=>{cnt++;return bake(w,h,f,'#fff3c0',i,o)});
const q=[0,0,0],to=(p,t)=>{for(let i=3;i-->0;)q[i]+=(p[i]-q[i])*t},ramp=(p,t)=>{t=cl(t,0,.999)*(p.length-1);const i=t|0,a=p[i],b=p[i+1];t-=i;for(let j=3;j-->0;)q[j]=a[j]+(b[j]-a[j])*t};
let sd=1;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
// 거리로 빚은 덩어리(타원·이음·마디)를 칸마다 비춰 칠하고, 그 위에 결 따라 털을 심는다
const EL=(x,y,z,a,b,c)=>{x/=a;y/=b;z/=c;const k=sqrt(x*x+y*y+z*z),m=sqrt(x*x/a/a+y*y/b/b+z*z/c/c);return m<1e-6?-min(a,b,c):k*(k-1)/m},SN=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
const CP=(x,y,z,[ax,ay,az],r,[bx,by,bz],s)=>{const X=bx-ax,Y=by-ay,Z=bz-az,t=cl(((x-ax)*X+(y-ay)*Y+(z-az)*Z)/(X*X+Y*Y+Z*Z),0,1);return hypot(x-ax-X*t,y-ay-Y*t,z-az-Z*t)-r-(s-r)*t};
const tuft=(c,x,y,a,l,w,b,j,k=.7)=>{const n=v=>cl(v,0,255)|0,u=cos(a),v=sin(a),X=x+u*l*.42,Y=y+v*l*.42;c.fillStyle=`rgb(${n(q[0]+j)},${n(q[1]+j)},${n(q[2]+j*k)})`;c.beginPath();c.moveTo(x+v*w*.35,y-u*w*.35);c.quadraticCurveTo(X+v*w,Y-u*w,x+u*l-v*b,y+v*l+u*b);c.quadraticCurveTo(X-v*w,Y+u*w,x-v*w*.35,y+u*w*.35);c.fill()};
const form=(c,[x0,y0,w,h],yaw,f,mat,fur,sh=0)=>{const k=lo?.5:c.getTransform().a*1.1,P=ceil(w*k),Q=ceil(h*k),C=cos(yaw),S=sin(yaw),o=document.createElement('canvas'),B=[],F=(x,y,z)=>f(x*C-z*S,y-z*sh,x*S+z*C);o.width=P;o.height=Q;const g=o.getContext('2d'),I=g.createImageData(P,Q),d=I.data;
 for(let j=0,i=0;j<Q;j++)for(let n=0;n<P;n++,i+=4){const X=x0+(n+.5)/k,Y=y0+(j+.5)/k;let z=30,mn=9,zm=0;for(let s=0;s<34&&z>-30;s++){const e=F(X,Y,z);if(e<mn){mn=e;zm=z}if(e<.04)break;z-=max(e*.94,.05)}const al=mn<.05?1:1-mn*k;if(al<=0)continue;z=zm;
  const d0=F(X,Y,z),e=.2;let a=F(X+e,Y,z)-d0,b=F(X,Y+e,z)-d0,m=F(X,Y,z+e)-d0;const l=hypot(a,b,m)||1;a/=l;b/=l;m/=l;const mx=X*C-z*S,mz=X*S+z*C,ao=cl(F(X+a*3,Y+b*3,z+m*3)/3,0,1)*.6+cl(F(X+a*7,Y+b*7,z+m*7)/7,0,1)*.4;
  mat(mx,Y-z*sh,mz,(a*LX+b*LY+m*LZ)*.5+.5,ao,a,b,m);d[i]=q[0];d[i+1]=q[1];d[i+2]=q[2];d[i+3]=al*255;if(fur&&al>.9)B.push([X,Y,z,a,b,m,mx,mz,...q])}
 g.putImageData(I,0,0);c.drawImage(o,x0,y0,P/k,Q/k);if(!fur||lo)return;
 const [N,L,W,J,G,dir]=fur,T=[];sd=7;for(let i=0;i<N;i++){const p=B[rnd()*B.length|0],[dx,dy,dz,r]=dir(p[6],p[1],p[7]);let ax=dx*C+dz*S,az=dz*C-dx*S,ay=dy;const v=ax*p[3]+ay*p[4]+az*p[5];ax-=v*p[3];ay-=v*p[4];az-=v*p[5];T.push([p,atan2(ay,ax)+(rnd()-.5)*J,hypot(ax,ay)/(hypot(ax,ay,az)||1)*(.45+.55*p[5]),r])}T.sort((a,b)=>b[3]-a[3]);
 for(const [p,a,l] of T){for(let i=3;i-->0;)q[i]=p[8+i];const j=(rnd()-.45)*G,e=L*(.6+.7*rnd())*(.35+.65*l);tuft(c,p[0],p[1],a,e,W*(.7+rnd()*.6),(rnd()-.5)*e*.5,j)}};
const WH=pal('6a62b8 a19fe0 d8d8f7 f9f9ff fffdf0'),PK=hx('ff86a8'),SEA=hx('8fd4ff'),BL=pal('1d2f92 2c50c4 3a66dc 4c78ea 7ea2ff'),GD=pal('7a3d08 c97f1a ffc745 ffe99a fffbe0'),YE=pal('a4502a e8962e ffcd4f ffe796 fffbe0'),CO=pal('33207a 6646c2 9a79f2 c6adff efe4ff'),WD=pal('3a1912 74401f b87438 e4ac64 ffe3aa'),END=pal('8a5226 c98f4a f3cd86 fff0c4'),RD=pal('5a0f2a c2273f ff6a5a ffb09a');
const wh=(t,ao,b,n)=>{ramp(WH,t*1.14-.13-(1-ao)*.5);to(SEA,.3*sm(.35,.95,b)*sm(.3,1,1-n))},fur=(x,y,z,t,ao,a,b,n)=>wh(t,ao,b,n);
const hf=(x,y,z)=>{const a=abs(x);let d=SN(EL(x,y,z,18.6,16.4,17.2),EL(a-7.6,y-6,z-7,11,8.4,10),6);d=SN(d,EL(a-3.2,y-6.4,z-16.6,5,4.2,4.4),4);return SN(d,EL(x,y-11,z-13.4,4.6,3.2,4),3)};
const spot=(lo,la,h)=>{const x=sin(lo*D)*cos(la*D),y=-sin(la*D),z=cos(lo*D)*cos(la*D);let r=34;for(let i=0;i<40;i++)r-=hf(x*r,y*r,z*r)*.9;const C=cos(h),S=sin(h),X=x*r,Y=y*r,Z=z*r,d=hf(X,Y,Z),a=hf(X+.3,Y,Z)-d,b=hf(X,Y+.3,Z)-d,m=hf(X,Y,Z+.3)-d;return[X*C+Z*S,Y,(m*C-a*S)/hypot(a,b,m)]};
const HY=15*D,BY=11*D,P=(X,Z,h)=>X*cos(h)+Z*sin(h);
const fuzz=k=>K('H'+k,48,46,c=>form(c,[-25,-22,50,44],k*HY,hf,(x,y,z,t,ao,a,b,n)=>{wh(t,ao,b,n);to(PK,.5*(1-sm(1,8,hypot(abs(x)-14.6,(y-5.4)*1.35)))*sm(0,8,z))},[430,5,1.5,.6,20,(x,y,z)=>[x*1.1,(y-3)*.9+2.5,z-22,hypot(x,y-3,z-20)]]),0);
const head=(k,m)=>K('h'+k+m,48,46,c=>{const h=k*HY,L='#8a4a72';put(c,fuzz(k));
 for(const s of [-1,1]){const [X,Y,w]=spot(s*26,1,h),e=5.1*(.28+.72*w),g=m?.7:-.6;if(m>1){ln(c,'#3a1030',2.4,X-e,Y+.4,X,Y+5.4,X+e,Y+.4);continue}
  ov(c,X,Y,e,6.1,'#1d0a18');ov(c,X,Y+2,e*.84,3.9,lg(c,X,Y-2,X,Y+6,['#3f0f2a','#8f2048','#ea6d88']));ov(c,X,Y-.5,e*.55,3.5,'#14050f');ov(c,X-e*.25,Y-2.1,e*.37,2,'#fff');ov(c,X+e*.38,Y+2.4,e*.2,1.1,'#fff0f3');if(w>.8)ln(c,'#1d0a18',1.4,X+s*e*.76,Y-3.7,X+s*e*1.14,Y-4.1,X+s*e*1.34,Y-5.3);ln(c,'#b3a0d6',1.6,X-s*e*.55,Y-9.6+g*.6,X+s*e*.2,Y-11.2,X+s*e*.85,Y-9.4-g*.7)}
 const [nx,ny]=spot(0,-10,h),[ux,uy]=spot(0,-23,h),[ax,ay]=spot(-12,-22,h),[bx,by]=spot(12,-22,h);
 if(m==1){c.beginPath();c.moveTo(ax+1,ay+.6);c.quadraticCurveTo(ux,uy+1.8,bx-1,by+.6);c.quadraticCurveTo(ux+3.8,uy+8,ux,uy+8);c.quadraticCurveTo(ux-3.8,uy+8,ax+1,ay+.6);c.fillStyle='#8f2140';c.fill();ov(c,ux,uy+6,2.7,1.8,'#ff8b9c');c.fillStyle='#fff';c.fillRect(ux-2,uy+.8,1.9,2.9);c.fillRect(ux+.1,uy+.8,1.9,2.9)}
 ln(c,L,1.2,nx,ny+2,(nx+ux)/2,(ny+uy)/2+1,ux,uy+.4);ln(c,L,1.4,ax,ay-.4,(ax+ux)/2,uy+2.8,ux,uy+.4);ln(c,L,1.4,ux,uy+.4,(bx+ux)/2,uy+2.8,bx,by-.4);
 c.beginPath();c.moveTo(nx-3.2,ny-1.5);c.quadraticCurveTo(nx,ny-3.2,nx+3.2,ny-1.5);c.quadraticCurveTo(nx+2.8,ny+1.2,nx,ny+2.6);c.quadraticCurveTo(nx-2.8,ny+1.2,nx-3.2,ny-1.5);c.fillStyle=lg(c,nx-2,ny-3,nx+2,ny+2,['#ffc2d0','#ff7f9f','#d94b78']);c.fill();ov(c,nx-1,ny-1.4,1.1,.55,'#fff')});
// 조끼: 무늬 없는 쪽빛 비단(앞뒤 어디서 봐도 같은 파랑, 그늘만 조금), 호박 단추
const pf=y=>y<8?8+4.6*sm(0,8,y):12.6+(y-8)*.16+sm(18,25,y)*.8;
const vest=k=>K('v'+k,44,42,c=>{c.translate(0,-15);const h=k*BY;
 form(c,[-21,-3,42,38],h,(x,y,z)=>max((hypot(x,z)-pf(y)-.45*sin(atan2(x,z)*5+1)*sm(12,25,y))*.95,y-24.6,1-y),(x,y,z,t,ao,a,b,n)=>{const lo=atan2(x,z),r=pf(y),A=abs(lo*r),e=A-max(7*(1-(y-1)/14),0),sp=sm(.86,1,a*-.3+b*-.37+n*.88);t=t*1.06-.07-(1-sm(3,12,y))*.3;
  if(y<15&&e<0){e>-2.4?ramp(WH,t+.16):ramp(YE,t);return}
  if((y<15&&e<1.2)||(y>=13.9&&A<1.1)||y>23.2)ramp(GD,t+.1+sp*.3);else{ramp(BL,.3+t*.42);to([255,255,255],sp*.2)}
  if(y>14&&A<.35)to([60,20,20],.7);to(SEA,.14*sm(.5,1,b)*sm(.2,1,1-n))},0,.18);
 for(const y of [15.4,18.7,22]){const r=pf(y),X=r*sin(h),Y=y+r*cos(h)*.18;ov(c,X,Y,1.9,1.9,'#5a2408');ov(c,X,Y,1.5,1.5,rg(c,X,Y,1.7,['#fff2b0','#ff9a2e','#b34e0c'],X-.6,Y-.6))}});
const pant=()=>K('p',20,20,c=>form(c,[-10,-9,20,19],0,(x,y,z)=>SN(EL(x,y+1,z,7.4+.4*sin(atan2(x,z)*4),7.2,7),EL(x,y-6.4,z,4.2,2.4,4.2),2.4),(x,y,z,t,ao)=>{const f=x*1.9+sin(y*.7);y>4.4&&y<6.6?ramp(RD,t):ramp(CO,t-(1-ao)*.3+(.08*sm(.5,1,sin(f+1.6))-.2*sm(.1,.9,sin(f)))*sm(-3,5,y))}));
const foot=s=>K('f'+s,26,14,c=>{form(c,[-13,-7,26,14],0,(x,y,z)=>max(SN(EL(x*s+3.4,y,z,6.6,4.6,5),EL(x*s-5,y+.2,z,6.2,4.4,5.4),4),y-3.4),fur,[90,4,1.3,.5,18,x=>[-s,.1,0,s*x]]);for(const [x,l] of [[5.4,3.4],[8,3]])ln(c,'#8d86c9',1.1,s*x,.2,s*(x+1.3),1.4,s*(x+.9),l)});
const tail=()=>K('t',17,17,c=>form(c,[-8,-8,16,16],0,(x,y,z)=>EL(x,y,z,6.3,6,6),fur,[90,4.4,1.5,1.2,22,(x,y,z)=>[x,y,z-3,hypot(x,y)]]));
const arm=(id,s,E,w,H,r)=>K('a'+id+s,44,40,c=>{form(c,[-22,-20,44,40],0,(x,y,z)=>min(SN(CP(x*s,y,z,[0,0,0],r,E,r+.7),CP(x*s,y,z,E,r+.7,w,r+.5),2),EL(x*s-H[0],y-H[1],z-H[2],4.4,4.2,4.4)),(x,y,z,t,ao,a,b,n)=>{x*=s;const d=i=>w[i]-E[i],u=((x-w[0])*d(0)+(y-w[1])*d(1)+(z-w[2])*d(2))/hypot(d(0),d(1),d(2));if(hypot(x-H[0],y-H[1],z-H[2])<4.55)return wh(t,ao,b,n);ramp(u>-1.5?WH:u>-3.8?RD:u>-6?WH:u>-8.2?BL:YE,t*1.05-.04-(1-ao)*.35);to([122,48,64],.2*sm(.6,1,sin(u*1.3+y*.4)))});for(const o of [-1.1,1.1])ln(c,'#8d86c9',.9,s*(H[0]+o),H[1]+1,s*(H[0]+o*1.1),H[1]+3.4)});
const mallet=s=>K('m'+s,64,50,c=>{let u,v,w,r,o;const X=cos(32*D)*s,Y=sin(32*D),at=(x,y,z)=>{u=-x*X-y*Y;o=x*Y*s-y*X*s;v=o*.913+z*.408;w=z*.913-o*.408;r=hypot(u-17,w)};
 form(c,[-32,-25,64,50],0,(x,y,z)=>{at(x,y,z);return min(max(r-8.6-.5*cos(v*.13),abs(v)-13.4),max(hypot(o,z)-1.7,abs(u)-28))},(x,y,z,t,ao)=>{at(x,y,z);abs(v)>13.2?ramp(END,t+.1+.16*sin(r*2.6)):ramp(WD,t-(1-ao)*.4+.09*sin(atan2(u-17,w)*9+sin(v*.5))-(abs(abs(v)-10)<1?.25:0))})});
// 복주머니: 밤하늘 비단에 보름달 하나
const pouch=()=>K('k',28,32,c=>{const top=()=>{c.moveTo(-3.2,-2.6);c.quadraticCurveTo(-5.2,-6,-8.6,-8);c.quadraticCurveTo(-6.4,-7.4,-5,-9.4);c.quadraticCurveTo(-2.4,-7.4,0,-9.4);c.quadraticCurveTo(2.4,-7.4,5,-9.4);c.quadraticCurveTo(6.4,-7.4,8.6,-8);c.quadraticCurveTo(5.2,-6,3.2,-2.6)};
 c.fillStyle=rg(c,1,4,14,['#e877bd','#b02c86','#7d1c66','#430c42'],-4,0);c.beginPath();top();c.bezierCurveTo(11,.4,12,13,0,13.2);c.bezierCurveTo(-12,13,-11,.4,-3.2,-2.6);c.fill();
 for(const [a,b,d,e] of [[-3,-1.4,-7.2,2.6],[-1.2,-1.2,-3,1.4],[1.4,-1.2,3,1.4],[3.1,-1.4,7.4,3],[-1.8,-3.4,-4.4,-7.6],[0,-3.2,0,-7.6],[1.8,-3.4,4.4,-7.6]])ln(c,'#54104a',.9,a,b,(a+d)/2+d*.12,(b+e)/2-.4,d,e);for(const w of [1.5])ln(c,'#ffd95e',w,-7.6,-7.7,-5.6,-7.7,-5,-8.8),ln(c,'#ffd95e',w,-5,-8.8,-2.4,-6.6,0,-8.8),ln(c,'#ffd95e',w,0,-8.8,2.4,-6.6,5,-8.8),ln(c,'#ffd95e',w,5,-8.8,5.6,-7.7,7.6,-7.7);
 ov(c,.2,6.4,5.9,5.9,'#7d1c66');ov(c,.2,6.4,4.6,4.6,rg(c,0,6,5,['#fffde8','#ffe89a','#f9bd48'],-1.4,4.6));ov(c,1.9,5.2,1.3,1.1,'#e9a93c70');ov(c,-.4,8.2,1.6,1,'#e9a93c70');ln(c,'#8a5210',3.8,-3.4,-2.6,0,-1.6,3.4,-2.6);ln(c,'#ffd95e',2.5,-3.4,-2.7,0,-1.7,3.4,-2.7)});
// 귀: 휜 정도마다 한 장씩, 귓등을 따라 털을 겹쳐 심는다
const EW=[4.2,5.3,6.1,6.6,6.8,6.8,6.4,5.7,4.6,3,.8],oval=k=>sqrt(max(0,1-(2*k-1)**4)),ear=(c,x,y,a,b,o)=>{const L=[];sd=x>0?9:31;for(let i=0;i<11;i++){const t=a+b*(i/10)**1.4;L.push([x,y,t,EW[i]]);x+=sin(t)*3.2;y-=cos(t)*3.2}
 const at=(u,w)=>{u=cl(u,0,.999)*10;const i=u|0,p=L[i],g=j=>p[j]+(L[i+1][j]-p[j])*(u-i),t=g(2),W=g(3)*w;return[g(0)+cos(t)*W,g(1)+sin(t)*W,t]};
 const area=(l,r,u0,u1,f)=>{c.beginPath();for(let i=0;i<=30;i++){const n=i<=15,k=(n?i:30-i)/15,p=at(u0+(u1-u0)*k,(l+r)/2+(r-l)/2*oval(k)*(n?-1:1));c.lineTo(p[0],p[1])}c.fillStyle=f;c.fill()};
 const hair=(u,w,l,d,W,k)=>{const p=at(u,w),t=p[2];ramp(WH,k||(cos(t)*W*LX+sin(t)*W*LY+sqrt(1-W*W)*LZ)*.57+.51);tuft(c,p[0],p[1],t-PI/2+d,l*(.7+rnd()*.6),1.5,(rnd()-.5)*l*.4,(rnd()-.5)*18)};
 area(-.95,.95,-.02,1,'#d9d8f6');for(let i=0;i<150;i++){const w=rnd()*1.9-.95;hair(.97-i/155,w,5.4,w*.28,w)}
 const [X,Y]=at(.04,0),[Z,V]=at(.9,0);area(-.6+o,.62+o,.06,.9,lg(c,X,Y,Z,V,['#c84a78','#f583a2','#ffb2c0','#ffd3d2']));area(-.6+o,-.12+o,.06,.86,'#b83c7038');area(.2+o,.62+o,.12,.84,'#ffe2e04a');
 for(let i=0;i<64;i++){const u=1-i/64,z=rnd()<.5?-1:1;hair(.05+u*.84,z*.64*oval(u)+o,4.4,-z*.42,z*.8)}for(let i=0;i<9;i++)hair(.02+rnd()*.07,o+(rnd()-.5)*1.1,6,(rnd()-.5)*.5,0,.8)};
const ears=(k,g,f,o)=>K('e'+k+'_'+g+'_'+f+o,92,58,c=>{if(o)return put(c,ears(k,g,f,0));c.translate(0,14);const s=k<0?-1:1,h=k*HY,e=g*.15;for(const o of [s,-s])ear(c,P(o*5.8,-2,h),4,o*.16+e*.62,e*.8+(o*s<0?.5*o+f*.3*s:.2*o),o*-.1+h*.35)},o?0:1.8,o*1.3);
const pose=(c,k,p)=>{const s=k<0?-1:1,h=k*BY*1.5,N=-s,m=(p.m+(2-abs(k))*.16)*s,a=p.a*s;
 const body=f=>{c.save();c.translate(0,30+p.y);c.rotate(p.r*s);c.scale(1/sqrt(p.q),p.q);c.translate(0,-30);f();c.restore()};
 const leg=i=>{const X=P((i?1:-1)*N*6.8,0,h),[fx,fy,fr]=p.f[i],y=30+p.y,ax=X+fx*s-s*2.4*cos(fr),ay=fy-3-2.4*sin(fr);put(c,foot(s),X+fx*s+s*2.6,fy,fr*s);put(c,pant(),(X+ax)/2,(y+ay)/2,atan2(ay-y,ax-X)-PI/2,1,cl(hypot(ax-X,ay-y)/11.5,.6,1.3))};
 body(()=>put(c,tail(),P(0,-19,h),25));leg(0);
 body(()=>{c.translate(P(N*11,6,h),9);c.rotate(m);put(c,mallet(s),-s*17.6,-11)});
 body(()=>{c.translate(P(-N*11.2,1,h),9);c.rotate(a);c.save();c.translate(s*13,5);c.rotate(-a-p.r*s+p.k*s);ln(c,INK,2.8,0,0,0,8);ln(c,'#ffd257',1.2,0,0,0,8);put(c,pouch(),0,15.4);c.restore();put(c,af(s))});
 leg(1);
 body(()=>{put(c,vest(k),0,15);c.save();c.translate(P(N*11,6,h),9);c.rotate(m);for(const [w,f] of [[7.2,INK],[3.6,lg(c,0,-3,3,3,['#f0be78','#9c5c2a'])]])ln(c,f,w,s*15.2,9.5,-s*10.2,-6.4);c.restore();put(c,an(s),P(N*11.6,1,h),8.6,m*.8)})};
const hp=(k,p)=>{const r=p.r*(k<0?-1:1),H=43.4*p.q;return[P(0,2,k*HY)+H*sin(r),30+p.y-H*cos(r)+p.h]};
const frame=(id,k,p)=>K('F'+id+'_'+k,108,104,c=>{c.translate(k<0?1:-1,4);pose(c,k,p);put(c,head(k,0),...hp(k,p))},0,1.3);
// 선 자세(6~9 떡메 추스르기)와 깡충 뛰기
const IDLE=i=>{const w=i/5,[y,m,q,h]=i>5?[[2.2,.1,.94,-.7],[-1.4,-.26,1.04,.6],[-.6,-.1,1.03,.4],[1.2,.07,.97,-.3]][i-6]:[0,-.05*w,1-.022*w,-.5*w];return{y,q,m,h,r:0,a:.07*min(1,w)-.42-m*.4,k:.05-.1*w,f:[[1.5,41,0],[-1,41,0]]}},CT=.36;
const RUN=u=>{const con=u<CT,t=con?u/CT:(u-CT)/(1-CT),j=sin(t*PI),leg=o=>{let w=(u+o)%1;if(w<CT){w/=CT;return[13-28*w,41-max(0,w-.7)*8,sm(.6,1,w)*.6]}w=(w-CT)/(1-CT);return[-15+28*sm(.12,.95,w)-3*sin(min(1,w*2)*PI),38.6-12*sin(w*PI)**.8+2.4*sm(.6,1,w),.7+.5*sin(w*PI)-sm(.35,.9,w)]};
 return{y:con?-1+4.6*j:-1-9*j,r:.17+.07*sin(u*TAU+2.2),q:con?1-.1*j:1+.05*cos(t*PI),m:.1*sin(u*TAU-.4)-.12,a:-.62+.32*sin(u*TAU+.6),k:-.35+.4*sin(u*TAU-.6),h:.9*sin(u*TAU+.3),f:[leg(.07),leg(0)]}};
// 미리 굽기: 한 번에 한 장. ok = 다 된 묶음(왼쪽, 오른쪽, 도는 모습)
let ok=0;const R5=[0,3,6,9,12],run=(i,k)=>frame('r'+i,k,RUN(i/14)),af=s=>arm('f',s,[4.6,5.4,0],[10,6,4],[12.8,3.4,5],4.4),an=s=>arm('n',s,[-2.4,7.6,5],[6,6.4,12],[9,4.4,12.6],4.8),todo=[];
for(const s of [-1,1])todo.push(()=>fuzz(2*s),()=>head(2*s,0),()=>vest(2*s),pant,()=>foot(s),tail,()=>mallet(s),()=>af(s),()=>an(s),pouch,()=>frame('i0',2*s,IDLE(0)),()=>head(2*s,1),()=>head(2*s,2),()=>ok++);
for(const k of [1,0,-1])todo.push(()=>fuzz(k),()=>head(k,1),()=>vest(k));todo.push(()=>ok++);
for(const s of [-1,1])for(let i=0;i<14;i++)todo.push(()=>run(i,2*s),()=>ears(2*s,(2-i)*s,0,0),()=>ears(2*s,(2-i)*s,0,1));for(const k of [1,0,-1])for(const i of R5)todo.push(()=>run(i,k));
let last=0,t0=0,F=-1,fl=-1,on=0,ph=0,e=0,ev=0;
return{boom:['#fff','#fff3c0','#2c52cc','#ffc745','#b02c86'],draw(c,T,v){const dt=min(.05,max(0,T-last)),sp=abs(v);last=T;if(sp>.08)fl=sign(v);F+=cl(fl-F,-dt*11,dt*11);
 if(!v)F=fl=-1,e=ev=on=ph=0;
 // 멈춰도 뛰던 걸음은 땅에 내려앉은 다음에 선다
 if(sp>.1)on=1;else if(ph<CT)on=ph=0;if(on)ph=(ph+dt*max(sp>.1?0:2.4,.7+sp*2.9))%1;ev+=((-v*.76-e)*190-ev*13)*dt;e+=ev*dt;for(const n=cnt;t0&&todo.length&&cnt==n;)todo.shift()();t0=t0||T;
 const M=c.getTransform(),z=hypot(M.a,M.b);c.setTransform(z,0,0,z,M.e,M.f);c.translate(0,.4);lo=!ok;let k=round(F*2),d=1;if(ok<3&&abs(k)<2)k=F<0?-2:2;if(ok<2&&k>0)k=-2,c.scale(d=-1,1); // 아직이면 구운 쪽을 뒤집어 쓴다
 const s=k<0?-1:1,w=T%6.3,i=on?abs(k)>1?round(ph*14)%14:R5[round(ph*5)%5]:v&&w<.4?6+(w*10|0):round(2.5-2.5*cos(T*2.3)),p=on?RUN(i/14):IDLE(i),fr=on?run(i,k):frame('i'+i,k,p),[X,Y]=hp(k,p);
 const g=cl(round((e*d+(on?.42*sin(ph*TAU+2.4):w<.5?-.3*sin(w*12.6):.05*sin(T*1.7))*s)/.15),-10,10),f=!on&&T%4.7<.22?1:0;
 put(c,ears(k,g,f,1),X,Y-29);put(c,fr,k<0?-1:1,-4);put(c,ears(k,g,f,0),X,Y-29);put(c,head(k,v&&blink(T)?2:on),X,Y);lo=0
}}};
