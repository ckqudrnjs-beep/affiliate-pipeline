/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 줄 '쥐불놀이'(2027-02-08, 정월대보름 2/21): 손끝에서 철사 줄에 맨 깡통을 크게 돌려 밤하늘에 불 원을 그린다. 줄은 꼰 철사에 숯불이 띄엄띄엄, 닫히면 줄 모양 그대로 불 원이 남고 깡통은 하늘로 던져진다.
// 주황 동그라미를 기뢰 크기(지름 48)로 두지 않는다: 불 원은 지름 104 로 훨씬 크고 얇게, 숯은 지름 10 안쪽
(window.NRS=window.NRS||{})['lasso-ln-jwibul']=A=>{
const T=6.2832,H=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)},{cos,sin,min,PI,random:rnd}=Math;
const RR=52,SP=8.6; // 불 원 반지름, 도는 빠르기(1초에 1.4바퀴)
const oval=(g,c,x,y,a,b=a,q=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,q,0,T);g.fill()},line=(g,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke()};
// 깡통: 위(-y)가 입, 가운데가 0,0. 철사 손잡이가 입 양쪽에서 올라가 (0,-29) 에서 모인다
const can=k=>A.pic(30,g=>{
 const a=9.4,y0=-11,y1=10,e=3.1,O='#170908';
 const body=()=>{g.beginPath();g.moveTo(-a,y0);g.lineTo(-a,y1);g.ellipse(0,y1,a,e,0,PI,0,true);g.lineTo(a,y0);g.ellipse(0,y0,a,e,0,0,PI,true);g.closePath()};
 body();line(g,O,3);
 g.save();body();g.clip();
 g.fillStyle=A.lin(g,-a,0,a,0,[[0,'#4c5058'],[.1,'#9aa1aa'],[.24,'#f1f0ee'],[.36,'#c4c4c6'],[.6,'#7d7f88'],[.84,'#42424c'],[.94,'#8a5038'],[1,'#3b2624']]);g.fillRect(-a,y0-4,a*2,32);
 // 녹과 그을음: 입 둘레와 구멍 위로 번진 검댕
 for(const [x,y,r] of [[5,6,5],[-6,9,4],[1,-1,4]]){g.fillStyle=A.rad(g,x,y,r,[[0,'rgba(140,62,24,.6)'],[1,'rgba(140,62,24,0)']]);g.fillRect(x-r,y-r,r*2,r*2)}
 g.fillStyle=A.lin(g,0,y0,0,y0+12,[[0,'rgba(22,10,10,.95)'],[.5,'rgba(40,20,16,.66)'],[1,'rgba(60,30,22,0)']]);g.beginPath();g.moveTo(-a,y0-4);g.lineTo(-a,y0+9);for(let i=0;i<=8;i++)g.lineTo(-a+i*a/4,y0+7+H(i+4+k)*5);g.lineTo(a,y0-4);g.fill();
 for(const y of [-2.6,8.6])for(const [d,w,c] of [[0,1.2,'rgba(20,14,20,.65)'],[1.2,.9,'rgba(255,250,244,.75)']]){g.beginPath();g.ellipse(0,y+d-.6,a,e,0,PI,0,true);line(g,c,w)}
 // 못으로 뚫은 구멍: 크기도 자리도 제각각, 속불이 새어 나온다
 const L=k?[[-5.6,-.5,1.5],[1.2,1.2,1.9],[6.4,-.2,1.2],[-2.6,4.8,1.8],[4,6,1.6],[-6.9,5.6,1]]:[[-3.4,.3,1.9],[3.6,-.2,1.5],[-6.8,3.6,1.1],[.6,5.2,1.8],[6.2,4.4,1.4],[-3.8,7,1.3]];
 for(const [x,y,s] of L){const c=Math.sqrt(1-x*x/a/a);g.fillStyle=A.rad(g,x,y,3.8,[[0,'rgba(255,128,24,.9)'],[.5,'rgba(255,92,14,.3)'],[1,'rgba(255,80,10,0)']]);g.fillRect(x-4,y-4,8,8);
  oval(g,'#4a1406',x,y,s*c+.4,s+.4);oval(g,A.rad(g,x,y+.2,s,[[0,'#fffdf0'],[.55,'#ffe486'],[1,'#ff9a20']]),x,y,s*c,s)}
 g.restore();
 // 입: 속에서 타는 불
 oval(g,'#1c0703',0,y0,a,e);oval(g,A.rad(g,0,y0+1,a,[[0,'#fff6c8'],[.4,'#ffc044'],[.75,'#ff6410'],[1,'#7a1604']]),0,y0,a-.9,e-.6);
 g.beginPath();g.ellipse(0,y0,a-.2,e-.1,0,.15,PI-.15);line(g,'#e9e2dc',1.3);g.beginPath();g.ellipse(0,y0,a-.2,e-.1,0,PI,T);line(g,'#6f6a6c',1.3);
 // 철사 손잡이 두 가닥, 귀에 감긴 자리와 모이는 매듭
 const v=()=>{g.beginPath();for(const s of [-1,1]){g.moveTo(s*a,y0+1.6);g.quadraticCurveTo(s*a*1.02,y0-4,s*5,y0-10.5);g.quadraticCurveTo(s*1.6,y0-15,0,y0-18.4)}};
 for(const [w,c] of [[3.6,O],[1.7,'#efe8e2']]){v();line(g,c,w)}
 for(const s of [-1,1]){oval(g,O,s*a,y0+1.8,2.2);oval(g,'#cfc8c4',s*a,y0+1.8,1.2)}
 for(const [w,c] of [[4.4,O],[2.4,'#d9cfc8']]){g.beginPath();g.moveTo(0,y0-15.6);g.lineTo(0,y0-19);line(g,c,w)}
});
// 불 원에 쓰는 자리: 깡통(0도)에서 뒤로 q 만큼 돌아간 곳, 반지름 r
const arcAt=(q,r)=>[cos(q)*r,-sin(q)*r];
// 돌아간 불빛 자국: 뒤로 갈수록 가늘고 붉게. 긴 노출 사진처럼 가는 결이 겹치고, 불티가 도는 쪽으로 비껴 날린다
const ring=()=>A.pic(RR+28,g=>{g.lineCap='butt';
 const st=(r,len,w,al,cs,z=0)=>{const q=g.createConicGradient?g.createConicGradient(0,0,0):null,k=1-len/T,m=v=>k+(1-k)*v;if(q){q.addColorStop(0,A.rgba(cs[2],0));q.addColorStop(k,A.rgba(cs[2],0));q.addColorStop(m(.22),A.rgba(cs[2],al*.7));q.addColorStop(m(.62),A.rgba(cs[1],al*.95));q.addColorStop(1,A.rgba(cs[0],al))}
  g.beginPath();for(let i=0;i<=60;i++){const u=i/60,o=r+(z?1.3*sin(u*len*2.3+z)*u+.8*sin(u*len*5.1+z*2)*u:0);g.lineTo(...arcAt(u*len,o))}line(g,q||A.rgba(cs[1],al*.5),w)};
 for(const [w,al] of [[13,.13],[8,.18]])st(RR,6,w,al,['#1a0604','#1a0604','#140403']); // 바탕색에 물들지 않게 받치는 어둠
 for(const [w,al] of [[12,.1],[7.4,.16],[4.4,.3]])st(RR,6,w,al,['#ffb040','#ff7a18','#ff4c0c']);
 for(let j=0;j<8;j++){const h=H(j+3);st(RR-7+14*(j+.7*h)/8,2.2+H(j+57)*3.4,.6+.6*h,.6+.4*H(j+31),['#ffe7a0','#ffa436','#ff5c12'],j+1)}
 st(RR,5.9,3,.95,['#ffe08a','#ffa030','#ff6410'],9);st(RR,4.2,1.5,1,['#fffbe0','#fff0b0','#ffc04e'],9);
 g.globalCompositeOperation='lighter';for(const [w,al] of [[17,.12],[10,.2],[5,.34]])st(RR,5.6,w,al,['#ff9a30','#ff6a14','#e83c08']);g.globalCompositeOperation='source-over';
 for(let j=0;j<26;j++){const q=.1+Math.pow(H(j+5),1.5)*4.6,r=RR+(H(j+13)-.3)*7,l=7+H(j+23)*17,[X,Y]=arcAt(q,r),d=1.5708-q-.12-H(j+43)*.34,x1=X+cos(d)*l,y1=Y+sin(d)*l,f=g.createLinearGradient(X,Y,x1,y1);f.addColorStop(0,'rgba(255,100,16,0)');f.addColorStop(.5,'#ff8c24');f.addColorStop(.82,'#ffd070');f.addColorStop(1,'rgba(255,214,120,0)');g.globalAlpha=1-q*.16;g.lineCap='round';g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+cos(d+.2)*l*.5,Y+sin(d+.2)*l*.5,x1,y1);line(g,f,1+.7*H(j+71))}
});
// 깡통 입에서 나와 도는 반대쪽으로 길게 누운 불: 원을 따라 휜다. 가운데 0,0 이 깡통, +x 가 바깥, +y 가 가는 쪽
const tail=k=>A.pic(56,g=>{const z=k*2.1;g.translate(-RR,0);
 const tg=(o0,o1,q0,q1,w,al,c)=>{const n=20,P=[],G=g.createConicGradient?g.createConicGradient(0,0,0):null,m=v=>1-q1*v/T;for(let i=0;i<=n;i++){const u=i/n,q=q0+(q1-q0)*u,o=o0+(o1-o0)*u+sin(u*7+z+o0)*1.5*u,h=w*Math.pow(1-u,.8)*(.55+.45*min(1,u*6));P.push([arcAt(q,RR+o+h),arcAt(q,RR+o-h)])}
  if(G){for(const [k,i,v] of [[0,0,1],[.06,0,1],[.07,2,0],[m(1),2,0],[m(.66),2,.55],[m(.3),1,.95],[1,0,1]])G.addColorStop(k,A.rgba(c[i],al*v))}g.fillStyle=G||A.rgba(c[1],al*.7);g.beginPath();for(const p of P)g.lineTo(...p[0]);for(const p of P.reverse())g.lineTo(...p[1]);g.fill()};
 const D=['#ff7a1a','#f04a0a','#c02a04'],F=['#ffd060','#ff8a1e','#ff4a0a'],Y=['#fffbe0','#ffe07a','#ff9a2a'];
 tg(-12,-2,-.17,1.05,9,.85,D);tg(4,3,.05,.8,5.4,.7,D);g.globalCompositeOperation='lighter';
 [[-17,-15,.62,2.6],[-14,-6,.95,3.4],[-10,-1,1.15,3.6],[-6,2,.8,2.6],[1,4,.9,2.4],[6,7,.6,2.2],[-19,-20,.42,1.8]].forEach(([a,b,q,w],i)=>tg(a,b+2*sin(z+i),-.1+.02*i,q*(1+.2*sin(z*2+i*1.7)),w,.8,F));
 tg(-12.5,-6,-.13,.56+.1*sin(z),4.6,.9,Y);tg(-15,-13,-.1,.36,2,.8,Y);tg(3,3,.06,.4,1.6,.7,Y)});
// 매달린 깡통의 불: 밑이 깡통 입(0,8), 위로 탄다
const flame=k=>A.pic(16,g=>{const w=[1,.88,.95][k],b=[0,1.8,-1.4][k];
 const tong=(x,r,X,Y,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x-r,8);g.bezierCurveTo(x-r*1.3,3,x-r*.4,0,X,Y);g.bezierCurveTo(X+r*.9,Y+4.6,x+r*1.35,2.6,x+r,8);g.quadraticCurveTo(x,9.8,x-r,8);g.fill()};
 g.shadowColor='rgba(255,96,16,.9)';g.shadowBlur=3*A.S;
 tong(-3.6,3.2,-6*w-b*.4,-3+b,'#ff6212');tong(3.6,3.2,5.6+b*.5,-4*w,'#ff6212');tong(0,5.4,b,-12*w,'#ff7418');g.shadowBlur=0;
 tong(-.4,4,b*.8,-7*w,'#ffae34');tong(3.2,2,3.8+b*.4,-.6*w,'#ffae34');tong(0,2.4,b*.5,-1.8*w,'#fff0a4')});
const slim=(w,h,f)=>{const [c,g]=A.mk(w,h,A.S*1.5);g.translate(w/2,h/2);g.lineJoin=g.lineCap='round';f(g);return [c,-w/2,-h/2,w,h]}; // 가늘고 긴 그림: 딱 맞는 판에
// 숯 한 덩이: 속까지 벌겋게 달았고, 한쪽 어깨만 까맣게 남아 틈으로 불빛이 새고 흰 재가 앉았다
const coal=k=>A.pic(10,g=>{const n=9;g.beginPath();for(let i=0;i<n;i++){const q=(i+.6*H(i+k*7))/n*T,r=5.2+1.7*H(i+k*11+40);g.lineTo(cos(q)*r*1.14,sin(q)*r*.94)}g.closePath();line(g,'rgba(40,10,6,.92)',2);g.fillStyle=A.rad(g,1.6,1.4,7.6,[[0,'#fff0a8'],[.28,'#ffc048'],[.6,'#ff7416'],[1,'#c83206']]);g.fill();g.clip();
 const e=(i,o)=>{const q=2.2+i*.42+k*.3;return[cos(q)*o*1.2,sin(q)*o]};g.fillStyle=A.lin(g,-6,-5,3,3,[[0,'#7c5c54'],[.35,'#43241e'],[1,'#200d0b']]);g.beginPath();for(let i=0;i<9;i++)g.lineTo(...e(i,9));for(let i=8.4;i>-.5;i-=.55)g.lineTo(...e(i,.8+3.6*H(i*9+k*5)));g.fill();
 for(let i=0;i<4;i++){const q=.2+i*.5+H(i+k),r=2.6+2*H(i+k*3);oval(g,'rgba(70,20,10,.8)',cos(q)*r*1.2,sin(q)*r,.9+.6*H(i+9),.5,q+1)}
 for(const i of [2.2,5+k*.7]){g.beginPath();g.moveTo(...e(i,2));g.lineTo(...e(i+.5,3.6));g.lineTo(...e(i+.1,5.4));line(g,'#ff9428',.9)}for(let i=0;i<4;i++)oval(g,'rgba(236,222,214,.75)',...e(1.4+i*1.6+H(i+k),4.6+H(i)*.8),1.1+.5*H(i+k),.45,3.6+i*.7)});
// 굽는 차례: 한 장면에 하나씩, 손끝 것 먼저(멈칫하지 않게)
const bake=()=>{const K={can:[],tl:[],fl:[],co:[]};K.q=[()=>K.can.push(can(0)),()=>K.tl.push(tail(0)),()=>K.ring=ring(),()=>K.sp=slim(16,4.4,g=>{g.fillStyle=A.lin(g,-7.5,0,7,0,[[0,'rgba(255,90,14,0)'],[.55,'rgba(255,140,40,.8)'],[.88,'#fff0b4'],[1,'#fffbe6']]);g.beginPath();g.moveTo(-7.5,0);g.quadraticCurveTo(3,-1.7,7,0);g.quadraticCurveTo(3,1.7,-7.5,0);g.fill()}),
 ()=>K.co.push(coal(0)),()=>K.fl.push(flame(0)),
 ()=>K.hs=slim(56,30,g=>{g.scale(1,.5);g.fillStyle=A.rad(g,0,0,28,[[0,'rgba(255,150,40,.62)'],[.35,'rgba(255,96,16,.34)'],[.7,'rgba(255,64,8,.1)'],[1,'rgba(255,50,4,0)']]);g.fillRect(-28,-28,56,56)}), // 숯에서 번지는 빛
 ()=>K.tl.push(tail(1)),()=>K.co.push(coal(1)),()=>K.fl.push(flame(1)),()=>K.tl.push(tail(2)),()=>K.co.push(coal(2)),()=>K.can.push(can(1)),()=>K.fl.push(flame(2))];return K};
let shut=0,at=0,Q=0; // 고리가 닫힌 때, 마지막 불티, 손끝 깡통의 각
const spark=(x,y,vx,vy,s,l)=>A.add({x,y,vx,vy,life:l||.45+rnd()*.4,mv(p,d){p.vy+=210*d;p.vx*=1-1.5*d;p.vy*=1-.6*d;p.x+=p.vx*d;p.y+=p.vy*d},dr(g,p,u){const k=A.own('jwibul',bake),z=s*(.5+.5*min(1,u*2));if(!k.sp)return;g.globalAlpha=min(1,u*1.9);g.rotate(Math.atan2(p.vy,p.vx));g.scale(z,z);g.drawImage(...k.sp)}});
// 닫히는 순간: 줄 모양 그대로 밤하늘에 불 원이 남고, 깡통은 하늘로 던져진다
const blaze=(R,h)=>{const n=R.length;let X=0,Y=0,ar=0;for(let i=0;i<n;i++){const p=R[i],q=R[(i+1)%n];X+=p[0]/n;Y+=p[1]/n;ar+=p[0]*q[1]-q[0]*p[1]}const S=ar<0?-1:1,Z=R.filter((_,i)=>i%2===0).map(p=>[p[0]-X,p[1]-Y,p[3]*S,-p[2]*S,p[4]]);
 A.add({x:X,y:Y,vx:0,vy:0,life:.62,mv(){},dr(g,p,u){const v=1-u,s=1+.1*v*(2-v),f=min(1,u*1.5);g.lineJoin=g.lineCap='round';
  const way=(a,w,z)=>{g.beginPath();for(const [x,y,nx,ny,l] of Z){const o=a*(1+v*.8)+1.1*sin(l/w+z)*(1+v)+v*6;g.lineTo(x*s+nx*o,y*s+ny*o)}g.closePath()};
  const glow=L=>{for(const [c,w,o] of L){g.globalAlpha=f*o;line(g,c,w)}};way(0,60,0);glow([['#1a0604',14,.36],['#d83c06',10,.34],['#ff6a12',6.5,.5]]);
  [[-6,46,1,1,'#ff7a1c'],[-3.4,31,2.6,1.3,'#ff9228'],[5.6,58,4,1.1,'#ff7418'],[3,37,5,1.4,'#ffa63a'],[8.4,44,3,.8,'#f45a10'],[0,70,0,3.2,'#ffb63e'],[0,70,0,1.5,'#fff0b4']].forEach(([a,w,z,b,c])=>{way(a,w,z);g.globalAlpha=f*.95;line(g,c,b*(.4+.6*u))});
  // 불 원에서 비껴 날리는 긴 불티
  g.globalAlpha=f;g.beginPath();Z.forEach(([x,y,nx,ny,l],i)=>{if(i%3)return;const q=H(i),r=(8+20*q)*(.4+v*1.4),o=2+v*(14+26*q),X=x*s+nx*o-ny*S*v*20,Y=y*s+ny*o+nx*S*v*20;g.moveTo(X,Y);g.lineTo(X+nx*r*.5-ny*S*r,Y+ny*r*.5+nx*S*r)});line(g,'#ffb04a',1.3*(.4+.6*u));
  // 마지막에 따뜻하게 번지는 빛
  g.globalCompositeOperation='lighter';way(0,70,0);glow([['#ff5a10',26,.12],['#ff7a1c',15,.2],['#ffa030',7,.34]]);}});
 for(let i=0;i<n;i+=Math.max(4,n/26|0)){const p=R[i],s=130+rnd()*190,o=S*(20+rnd()*90);spark(p[0],p[1],p[2]*s+p[3]*o,p[3]*s-p[2]*o-20,.9+rnd()*.4,.4+rnd()*.35)}
 A.add({x:h[0],y:h[1],vx:-sin(Q)*90,vy:-430,life:.8,a:Q,mv(p,d){p.vy+=620*d;p.x+=p.vx*d;p.y+=p.vy*d;p.a+=9*d;if(p.life>.2&&rnd()<.5)spark(p.x,p.y,(rnd()-.5)*120,p.vy*.3+(rnd()-.5)*60,.9)},dr(g,p,u){const K=A.own('jwibul',bake);if(!K.fl[0])return;g.globalAlpha=min(1,u*2.4);g.rotate(p.a);A.spr(K.fl[(p.life*14|0)%K.fl.length],0,-19,1);A.spr(K.can[0],0,0,1)}})};
return {glow:'#ffb060',over:1,
draw(R,t,ms){
 const K=A.own('jwibul',bake);if(K.q.length)K.q.shift()();
 const x=A.x,n=R.length,L0=R[0][4],L1=R[n-1][4],h=R[n-1],C=n>20&&Math.hypot(h[0]-R[0][0],h[1]-R[0][1])<1;
 if(C&&ms-shut>400){shut=ms;blaze(R,h)}
 // 도장: 자리·방향(cos, sin)·크기를 한 번에 (save/rotate/restore 보다 훨씬 가볍다)
 const {a:ma,b:mb,c:mc,d:md,e:me,f:mf}=x.getTransform(),put=([s,u,v,w,h],X,Y,p,q,zx,zy)=>{x.setTransform((ma*p+mc*q)*zx,(mb*p+md*q)*zx,(mc*p-ma*q)*zy,(md*p-mb*q)*zy,ma*X+mc*Y+me,mb*X+md*Y+mf);x.drawImage(s,u,v,w,h)},home=()=>x.setTransform(ma,mb,mc,md,me,mf);
 const wire=w=>{line(x,'#170908',w+3.6);line(x,'#efe4da',w)};
 // 띄엄띄엄 박힌 숯불 자리: 크기도 사이도 제각각, 숨쉬듯 밝아진다
 const E=[];A.along(R,24,(X,Y,dx,dy,m,b)=>{const k=H(m+77),q=(k-.5)*21;if(H(m*1.7)<.5||m*24<L0+16)return;E.push([X+dx*q,Y+dy*q,dx,dy,m,A.popIn(ms-b,150)*(.66+.56*H(m+31)),(m*24+q-L0)/5])});
 // 꼰 철사: 밝은 쇠줄에 가는 골, 숯 옆은 벌겋게 달았다
 x.lineCap=x.lineJoin='round';A.trace(R,0);x.globalCompositeOperation='lighter';for(const [w,o] of [[27,.03],[19,.04],[12.5,.06]]){x.globalAlpha=o;line(x,'#ff7a2a',w)}
 x.globalCompositeOperation='source-over';x.globalAlpha=.75;line(x,'#0e070b',8.6);x.globalAlpha=1;line(x,'#c4b6b0',5.4);A.trace(R,0,.6,1.5);line(x,'#7c696a',2);
 // 숯 옆은 벌겋게 달았다: 가까울수록 노랗게, 줄이 휜 대로
 x.lineCap='butt';for(const [r,c] of [[4.8,'#a8664e'],[3.7,'#d8501c'],[2.6,'#ff7a1c'],[1.5,'#ffb23c']]){x.beginPath();for(const e of E){const k=r*e[5],z=min(n-1,e[6]+k);for(let j=Math.max(0,Math.ceil(e[6]-k)),f=0;j<=z;j++)f++?x.lineTo(R[j][0],R[j][1]):x.moveTo(R[j][0],R[j][1])}line(x,c,5.4)}
 for(const [o,s,e,w,c] of [[0,2.8,2.7,1.15,'#42262a'],[3.5,1.5,1.4,1.1,'#fff6e6']]){x.beginPath();A.along(R,7,(X,Y,dx,dy)=>{X+=dx*o;Y+=dy*o;x.moveTo(X+dy*s-dx*e,Y-dx*s-dy*e);x.lineTo(X-dy*s+dx*e,Y+dx*s+dy*e)});line(x,c,w)}x.lineCap='round';
 if(K.hs){x.globalCompositeOperation='lighter';for(const [X,Y,dx,dy,m,z] of E){x.globalAlpha=.7+.3*sin(t*(2.2+2*H(m))+m*2.1);put(K.hs,X,Y,dx,dy,z,z)}home();x.globalCompositeOperation='source-over';x.globalAlpha=1}
 if(K.co[0])for(const [X,Y,,,m,z] of E){const s=K.co[m%K.co.length],q=H(m+9)*T;put([s.c,-10,-10,20,20],X,Y,cos(q),sin(q),z,z)}
 home();
 // 불티: 손끝 깡통에서 가던 쪽으로 뜯겨 나가고, 숯에서는 천천히 떠오른다
 if(!C&&ms-at>30){at=ms;const c=cos(Q),s=sin(Q),v=90+rnd()*190,o=20+rnd()*60;if(ms-R[0][5]>120)spark(h[0]+c*(RR-8+rnd()*14),h[1]+s*(RR-8+rnd()*14),-s*v+c*o,c*v+s*o,.7+rnd()*.5);
  if(E.length&&rnd()<.3){const e=E[rnd()*E.length|0];spark(e[0],e[1],(rnd()-.5)*50,-50-rnd()*60,.6)}}
 // 줄에 걸려 대롱거리는 깡통: 걸릴 때 크게 휘돌다가 저마다 다르게 흔들린다
 A.along(R,30,(X,Y,dx,dy,m,b)=>{const k=m/11|0,l=m*30;if(m%11!==4+(H(k+5)*5|0)||l<L0+20||(!C&&L1-l<RR+40))return;const u=ms-b,z=A.popIn(u,220)*.86,s=H(k)<.5?1:-1;if(z<.05||!K.fl[0])return;
  x.save();x.translate(X,Y);x.rotate(s*7*Math.exp(-u/300)+s*.6*Math.abs(dy)+(.14+.12*H(k+3))*sin(t*(2+1.6*H(k+7))+k*2.4));A.spr(K.fl[(t*11+m|0)%K.fl.length],0,12.4*z,.7*z);A.spr(K.can[k%K.can.length],0,29*z,z);x.restore()});
 // 손끝: 철사 줄에 맨 깡통이 크게 돌며 불 원을 그린다
 if(!C&&K.ring){Q=t*SP%T;const z=A.popIn(ms-R[0][5]-60,260);if(z>.05){x.save();x.translate(h[0],h[1]);x.rotate(Q);x.scale(z,z);A.spr(K.ring,0,0,1);
  A.spr(K.tl[(t*13|0)%K.tl.length],RR,0,1);
  x.beginPath();x.moveTo(0,0);x.lineTo(RR-29,0);wire(1.9);x.beginPath();x.arc(0,0,3,0,T);wire(1.6);
  x.translate(RR,0);x.rotate(-1.5708);x.scale(-.6*sin(Q)+.8*cos(Q)<0?1:-1,1);A.spr(K.can[0],0,0,1);x.restore()}}
}};
};
