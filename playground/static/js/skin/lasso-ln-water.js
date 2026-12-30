/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 줄 '물줄기'(2027-06-14): 세 가닥이 꼬이며 흐르는 맑은 물. 가장자리에서 물이 혀처럼 솟았다가 끊어져 방울로 날고, 아래로는 뚝뚝 떨어진다
(window.NRS=window.NRS||{})['lasso-ln-water']=A=>{
const H=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)},cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const LX=-.5,LY=-.866; // 빛이 오는 쪽(왼쪽 위)
const RA=['#04123e','#1a55b0','#58aeee','#a4dfff','#e4f8ff','#ffffff'].map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
// 물 굽기: 촘촘한 공들의 겉면(가장 높은 공)을 점마다 셈해 유리처럼 빛을 넣는다. 빛 반대쪽 속이 환하고 테두리는 짙다. B = [x,y,반지름]…, cut = 뿌리 쪽을 줄 속으로 스미게 지운다
const wet=(B,lights,cut,web)=>{const k=A.S*1.3;let x0=99,y0=99,x1=-99,y1=-99;for(const [x,y,r] of B){x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);y0=Math.min(y0,y-r);y1=Math.max(y1,y+r)}x0-=2;y0-=2;x1+=2;y1=cut?-2.6:y1+2;
 const w=x1-x0,h=Math.max(1,y1-y0),W=Math.ceil(w*k),V=Math.ceil(h*k),n=W*V,E=new Float32Array(n).fill(-99),Z=new Float32Array(n);let X=new Float32Array(n),Y=new Float32Array(n);
 for(const [bx,by,r] of B){const cx=(bx-x0)*k,cy=(by-y0)*k,q=r*k,o=q+k*1.7,a1=Math.min(W-1,cx+o|0),b1=Math.min(V-1,cy+o|0);
  for(let j=Math.max(0,Math.ceil(cy-o));j<=b1;j++)for(let i=Math.max(0,Math.ceil(cx-o));i<=a1;i++){const dx=i-cx,dy=j-cy,d=Math.sqrt(dx*dx+dy*dy),e=q-d,p=j*W+i,z=e>0?Math.sqrt(q*q-d*d):0,s=e>=E[p];if(s)E[p]=e;if(z>0?z>=Z[p]:s&&!Z[p]){Z[p]=z;const m=Math.max(q,d)||1;X[p]=dx/m;Y[p]=dy/m}}}
 // 공 사이 마디가 안 보이게 기울기를 살짝 흐린다
 const soft=a=>{for(const s of [1,W,1,W]){const b=a.slice();for(let i=s;i<n-s;i++)if(E[i]>-1.7*k)b[i]=(a[i-s]+a[i]*2+a[i+s])/4;a=b}return a};X=soft(X);Y=soft(Y);
 return lights.map(([lx,ly])=>{const [c,g]=A.mk(w,h,k),cw=c.width,im=g.createImageData(cw,c.height),D=im.data;
  for(let j=0;j<Math.min(V,c.height);j++){const cu=cut?1-sm(-5.8,-3.2,j/k+y0):1;for(let i=0;i<Math.min(W,cw);i++){const p=j*W+i,e=E[p];if(e<-1.7*k)continue;const nx=X[p],ny=Y[p],q=Math.min(1,Math.hypot(nx,ny)),li=nx*lx+ny*ly,z=Math.sqrt(1-q*q),cv=cl(e+.5,0,1);
   let v=(.44-.2*li+.62*sm(.3,.9,-li)*(1-sm(.88,1,q)))*(1-.7*sm(.76,1,q)),al=.5+.46*q*q;const s=li*.62+z*.78,t=Math.min(1,sm(.95,.98,s)+.35*sm(.85,.93,s));v+=(1-v)*t;al=Math.max(al,t);
   const u=cl(v,0,1)*5,f=Math.min(4,u|0),y=u-f,sh=cl(1.5+e/k,0,1)*.5*(1-cv),ta=cv*al+sh,o=(j*cw+i)*4;
   for(let m=0;m<3;m++)D[o+m]=((RA[f][m]+(RA[f+1][m]-RA[f][m])*y)*cv*al+[4,16,52][m]*sh)/(ta||1);D[o+3]=ta*cu*255}}
  g.putImageData(im,0,0);
  // 물 혀 사이에 얇게 걸린 막
  if(web){g.globalCompositeOperation='destination-over';g.translate(-x0,-y0);g.lineJoin='round';const p=()=>{g.beginPath();web.forEach(([X,Y],i)=>{if(!i)return g.moveTo(X,Y);const [u,v]=web[i-1];g.quadraticCurveTo((X+u)/2,Math.min(-6,(Y+v)/2+5.5),X,Y)})},e=web[web.length-1];
   p();g.strokeStyle='rgba(226,248,255,.95)';g.lineWidth=.9;g.stroke();p();g.lineTo(e[0]-3,-4.4);g.lineTo(web[0][0]+2,-4.4);g.closePath();g.fillStyle=A.lin(g,0,-22,0,-5,[[0,'rgba(170,228,255,.6)'],[1,'rgba(43,140,240,.7)']]);g.fill();p();g.strokeStyle='rgba(4,16,52,.45)';g.lineWidth=2.8;g.stroke()}
  return [c,x0,y0,w,h]})};
// 솟는 물 혀(-y 가 줄 바깥, +x 가 물이 가는 쪽). 앞 6장은 자라고 끝이 맺히며, 뒤 3장은 방울을 놓치고 물러난다
const N=9,UB=6/9,TP=[[[0,7,-14,3.7]],[[3,10,-12,3.3],[-5,-4,-9,2.6]],[[0,-5,-13,3.6]],[[-6,-9,-12,3],[3,8,-20,4.1]]],TN=TP.length*N,LI=[[-.6,-.8],[.6,-.8],[-.6,.8],[.6,.8]];
const tong=(k,i)=>{const B=[],w=[],q=i<6?Math.sin((i+.8)/6*1.5):1,d=i<6?0:[.35,.7,.95][i-6];
 for(const [x0,X,Y,rt] of TP[k]){const h=q*(1-d),n=30,r0=7,rn=2.2+.9*(1-q),re=d?.5:rt*(.45+.55*q),x1=x0+(X-x0)*h,y1=(Y+2)*h-1.5;for(let j=0;j<=n;j++){const v=j/n;B.push([x0+(x1-x0)*v*v,.5+(y1-.5)*v,(rn+(r0-rn)*(1-v)**3)*(1-d*.3)+(re-rn)*sm(.7,1,v)])}w.push([x0+(x1-x0)*.36,.5+(y1-.5)*.6])}
 return wet(B,LI,1,k>2&&i&&d<.5&&w)}; // 왕관 모양에는 두 혀 사이에 얇은 막
// 굽는 차례: 한 장면에 하나씩만 굽는다(멈칫하지 않게). 머리와 둥근 방울이 먼저
const bake=()=>{const K={t:[],d:[]},one=[[LX,LY]];K.q=[()=>K.o=wet([[0,0,3]],one)[0],
 ...[3.4,2.6,1.8].map(r=>()=>K.d.push(wet([...Array(12)].map((_,i)=>{const v=i/11;return [0,r*(.5-2.3*v),r*(1-v)**1.3+.15]}),one)[0])),...[...Array(TN)].map((_,i)=>()=>K.t.push(tong(i/N|0,i%N)))];return K};
const cr=q=>Math.pow(.5+.5*Math.sin(q+.7*Math.cos(q)),2.2); // 앞으로 쏠린 물마루
let shut=0,px=[0,0,0,0];
return {glow:'#8fdcff',rate:1,
// 손끝: 급히 꺾으면 가던 쪽으로 물이 튀어 나간다
drip(x,y){const [a,b,c,d]=px,e=x-a,f=y-b,l=Math.hypot(e,f)||1,m=Math.hypot(c,d);px=[x,y,e,f];if(l>90)return;
 if(m>6&&l>4&&(e*c+f*d)/(l*m)<.72)for(let i=0;i<5;i++){const s=(70+Math.random()*130)/m;this.drop(a,b,c*s+(Math.random()-.5)*90,d*s+(Math.random()-.5)*90-20,.8+Math.random()*.5)}
 else if(Math.random()<.4)this.drop(x,y,(Math.random()-.5)*150,-30-Math.random()*80,.7)},
drop(x,y,vx,vy,z){A.add({x,y,vx,vy,life:.45+Math.random()*.35,mv(p,d){p.vy+=420*d;p.x+=p.vx*d;p.y+=p.vy*d},dr(g,p,u){const o=A.own('water',bake).o;if(!o)return;const [c,a,b,w,h]=o,s=z*Math.min(1,u*2.5),q=Math.atan2(p.vy,p.vx),e=Math.min(.35,Math.hypot(p.vx,p.vy)/700);g.rotate(q);g.scale(1+e,1-e*.6);g.rotate(-q);g.drawImage(c,a*s,b*s,w*s,h*s)}})},
draw(R,t,ms){
 const K=A.own('water',bake),x=A.x,n=R.length,L0=R[0][4],L1=R[n-1][4],h=R[n-1],C=n>20&&Math.hypot(h[0]-R[0][0],h[1]-R[0][1])<1,P=[],st=L1-L0>1300?2:1;
 if(K.q.length)K.at=ms,K.q.shift()();
 // 도장: 자리·방향(cos, sin)·크기를 한 번에 (save/rotate/restore 보다 훨씬 가볍다)
 const {a:ma,b:mb,c:mc,d:md,e:me,f:mf}=x.getTransform(),put=([s,u,v,w,h],X,Y,p,q,zx,zy)=>{x.setTransform((ma*p+mc*q)*zx,(mb*p+md*q)*zx,(mc*p-ma*q)*zy,(md*p-mb*q)*zy,ma*X+mc*Y+me,mb*X+md*Y+mf);x.drawImage(s,u,v,w,h)},home=()=>x.setTransform(ma,mb,mc,md,me,mf);
 // 닫히는 순간: 줄 모양 그대로 물결 고리가 퍼지고 방울이 튄다
 if(C&&ms-shut>400){shut=ms;let X=0,Y=0;for(const p of R){X+=p[0]/n;Y+=p[1]/n}const Q=R.filter((_,i)=>i%3===0).map(p=>[p[0]-X,p[1]-Y]);
  for(let j=0;j<2;j++)A.add({x:X,y:Y,vx:0,vy:0,life:.5+j*.16,mv(){},dr(g,p,u){const v=1-u,s=1+(.32-j*.17)*v*(2-v);g.lineJoin='round';for(const [w,c,a,o] of [[13,'#1a6fd8',.16,1],[7,'#04184e',.4,2.4],[4,'#6fc8ff',.8,0],[1.5,'#ffffff',.95,-1]]){g.globalAlpha=a*Math.min(1,u*1.6)*(1-j*.35);g.strokeStyle=c;g.lineWidth=w*(.25+.75*u);g.beginPath();for(const q of Q)g.lineTo(q[0]*s+o*.5,q[1]*s+o);g.closePath();g.stroke()}}});
  for(let i=0;i<n;i+=Math.max(6,n/18|0)){const p=R[i],a=Math.atan2(p[1]-Y,p[0]-X),s=70+Math.random()*110;this.drop(p[0],p[1],Math.cos(a)*s,Math.sin(a)*s-50,.7+Math.random()*.6)}}
 // 꼬이며 흐르는 물결 세 가닥: [가운데에서 벗어난 자리, 반쪽 굵기]
 // 손끝 앞으로 일곱 점을 더 이어 물머리를 만든다(부풀었다가 둥글게 모인다)
 for(let i=0;i<(C?n:n+7);i=i<n-1?Math.min(n-1,i+st):i+1){let X=0,Y=0,dx=0,dy=0,W=0,l;
  // 급히 꺾인 곳은 물답게 둥글린다(이웃 다섯 점 평균. 굵기 안쪽이라 정확한 자리는 늘 물 속에 있다)
  if(i<n){l=R[i][4];for(let j=-2;j<3;j++){const q=R[cl(i+j,0,n-1)],w=i&&i<n-1?3-Math.abs(j):j?0:1;X+=q[0]*w;Y+=q[1]*w;dx+=q[2]*(3-Math.abs(j));dy+=q[3]*(3-Math.abs(j));W+=w}X/=W;Y/=W;const D=Math.hypot(dx,dy)||1;dx/=D;dy/=D}
  else{const p=P[P.length-1],o=.1*Math.sin(t*9);l=L1+(i-n+1)*2.2;dx=p[3]-p[2]*o;dy=-p[2]+p[3]*o;X=p[0]+dx*2.2;Y=p[1]+dy*2.2}
  const v=L1-l,u=Math.exp(-(((v-3)/11)**2)),e=C?1.1:Math.min(1,.3+(l-L0)/26)*Math.sqrt(1-cl(-v/15.5,0,1)**1.7)*(1+.5*u),f=C?e:e*cl((v+3)/26,0,1),q=l/25-t*5+.9*Math.sin(l/63-t*1.9),sp=(a,b,c,d)=>Math.max(0,Math.sin(l/a-t*b)+.6*Math.sin(l/a*2.44-t*b*1.5+c)+d);
  P.push([X,Y,-dy,dx,cl((-dy*LX+dx*LY)*1.6,-1,1),l,
   f*(2.8*Math.sin(q)+.8*Math.sin(l/9.7-t*8.6)),e*(2.8+3.3*cr(l/17-t*7)),
   f*(-2.8*Math.sin(q+.4)+.7*Math.sin(l/11-t*8+1)),e*(2.7+3.1*cr(l/21-t*5.6+2)),
   f*7.4*Math.sin(l/33-t*4.2+1),f*(.9+.5*Math.sin(l/14-t*6)),
   Math.max(.3*sp(15,7,0,.3),C?0:.5*u),.3*sp(18,6,3,.3),.2*sp(12,7.6,1,.2),.2*sp(16,6.6,4,.2)])}
 const m=P.length,b0=R[Math.max(0,n-9)],fast=cl((L1-b0[4])/Math.max(16,ms-b0[5])/.6,0,1);
 // 띠 하나: 가닥 k 의 반쪽 굵기에 (c*빛 쪽 ± a) 를 곱한 자리를 양쪽 가장자리로. s = 굵기가 들쭉날쭉한 흰 빛, o = 밖으로 더 넓힘
 const rib=(k,a,c,o,s)=>{for(let i=0;i<m;i++){const p=P[i],q=p[k]+(c*p[4]+(s?p[s]:a))*p[k+1]+o,X=p[0]+p[2]*q,Y=p[1]+p[3]*q;i?x.lineTo(X,Y):x.moveTo(X,Y)}for(let i=m-1;i>=0;i--){const p=P[i],q=p[k]+(c*p[4]-(s?p[s]:a))*p[k+1]-o;x.lineTo(p[0]+p[2]*q,p[1]+p[3]*q)}x.closePath()};
 const fil=(c,a)=>{x.fillStyle=c;x.globalAlpha=a;x.fill();x.beginPath()},img=(s,X,Y,z)=>put(s,X,Y,1,0,z,z);
 // 배경 성운에 묻히지 않게 받치는 어둠 → 짙은 남색 테 → 비치는 속 → 빛이 모이는 먼 쪽 → 흰 윤기
 x.lineJoin=x.lineCap='round';x.strokeStyle='#030a26';x.beginPath();for(const p of P)if(p[5]<L1+4)x.lineTo(p[0],p[1]);for(const [w,a] of L1-L0>1800?[[17,.2]]:[[27,.05],[21,.07],[16,.1]]){x.globalAlpha=a;x.lineWidth=w;x.stroke()}
 x.beginPath();rib(6,1,-.22,1.3);rib(8,1,-.22,1.3);rib(10,1,0,1);fil('#020a2a',.76);
 rib(10,1,0,0);fil('#c8efff',.85);
 rib(6,1,0,0);rib(8,1,0,0);fil('#2b86e4',.48);
 rib(6,.68,-.18,0);rib(8,.68,-.18,0);fil('#c4f0ff',.54);
 rib(6,0,-.6,0,14);rib(8,0,-.6,0,15);fil('#dcf7ff',.9);
 x.globalAlpha=1;
 // 물머리에서 방울이 끊어져 나가고, 빨리 움직이면 물보라가 튄다
 if(!C){const q=Math.atan2(h[3],h[2]);
  for(let i=0;i<2;i++){const c=t*1.3+i*.5+.1,u=c%1,j=(c|0)*2+i,a=q+(H(j)-.5)*.7,r=13+22*u;img(K.o,h[0]+Math.cos(a)*r,h[1]+Math.sin(a)*r+16*u*u,(.6+.6*H(j+5))*sm(0,.15,u)*(1-u*u))}
  for(let i=0;i<8;i++){const c=t*(2+1.1*H(i))+H(i+9),u=c%1,j=i*7+(c|0),a=q+(H(j)-.5)*2.4,r=17+(13+15*H(j+2))*Math.pow(u,.7),z=(1.15-u)*(.4+.8*H(j+4)**2)*fast*1.2;if(z>.12)img(K.o,h[0]+Math.cos(a)*r,h[1]+Math.sin(a)*r+9*u*u,z)}}
 // 솟는 물 혀와 거기서 끊어져 나는 방울(방울은 화면 아래로 떨어진다)
 const tg=(X,Y,dx,dy,s,z,k,u)=>{const f=5-5*z,T=K.t[k*N+Math.min(N-1,u*N|0)][(dx*LX+dy*LY>0?1:0)+((-dy*LX+dx*LY)*s>0?0:2)];put(T,X-dy*s*f,Y+dx*s*f,dx,dy,z,-s*z);
  if(k>2&&u>.2&&u<UB)TP[k].forEach(([,tx,ty],i)=>{const v=(u-.2)/(UB-.2),o=(-ty*(.75+.5*v)+3)*z+f,e=tx*(.9+.35*v)*z;img(K.o,X+dx*e-dy*s*o,Y+dy*e+dx*s*o,(.55-.09*i)*z*(1.1-v*.6))});
  if(u>UB){const v=(u-UB)/(1-UB),a=v*.42;x.globalAlpha=cl((1-v)*4,0,1);TP[k].forEach(([,tx,ty,r],i)=>{for(const [m,q] of [[1,1],[.62,.5]]){const o=(-ty*m+3)*z+a*(150-45*i)*m+f,e=tx*m*z+a*60*m;img(K.o,X+dx*e-dy*s*o,Y+dy*e+dx*s*o+210*a*a,r*q/3*z*(1.1-.4*v))}});x.globalAlpha=1}};
 // 띄엄띄엄 크게 솟는다(잔 갈래가 촘촘하면 가시로 보인다). 아주 긴 줄에서는 손끝에서 1300 까지만
 if(!K.q.length){const g=A.popIn(ms-K.at,300);
  A.along(R,94,(X,Y,dx,dy,i,b)=>{const y=L1-i*94-t*46;if(y>1600)return;const q=H(i),c=t*(.6+.4*q)+q*9,j=i*3+(c|0),r=H(j+3),z=A.popIn(ms-b-40,220)*g*(.62+.7*r)*sm(1600,1300,y);if(z>.05&&r>.12&&y>22&&i*94+t*46>L0+18)tg(X,Y,dx,dy,H(j+7)<.5?1:-1,z,H(j+13)*3|0,c%1)},t*46);
  // 드문드문 크게 솟는 왕관 모양 물보라
  A.along(R,250,(X,Y,dx,dy,i,b)=>{const y=L1-i*250-t*46-90;if(y>1600)return;const q=H(i+31),c=t*(.55+.2*q)+q*7,j=i*5+(c|0),z=A.popIn(ms-b-40,260)*g*(.78+.3*H(j))*sm(1600,1300,y);if(z>.05&&y>40&&i*250+t*46+90>L0+30)tg(X,Y,dx,dy,H(j+5)<.5?1:-1,z,3,c%1)},t*46+90)}
 home();
 // 흰 빛
 rib(6,0,.44,0,12);rib(8,0,.44,0,13);
 A.along(R,19,(X,Y,dx,dy,i)=>{const o=(H(i)-.5)*7.5,r=.45+.75*H(i+7)**2;X-=dy*o;Y+=dx*o;x.moveTo(X+r,Y);x.arc(X,Y,r,6.3,0,true)},t*105);fil('#ffffff',1);
 // 아래로 맺혀 떨어지는 방울
 if(K.d.length>2)A.along(R,64,(X,Y,dx,dy,i,b)=>{const q=H(i+50),u=(t*(.7+.3*q)+q*5)%1;if(ms-b<150)return;const s=dx>0?1:-1,f=Math.max(0,u-.4)/.6,a=sm(0,.35,u);x.globalAlpha=cl((1-u)*5,0,1);img(K.d[(i%3+3)%3],X-dy*s*5.4+dx*4*u,Y+dx*s*5.4+2*a+f*f*36+f*6,a*(1.1+.6*q))});
 home();x.globalAlpha=1;
}};
};
