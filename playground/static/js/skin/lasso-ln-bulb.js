/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 줄 '꼬마전구'(2027-11-29): 꼰 초록 전선에 네 색 유리 전구가 매달려 차례로 켜진다. 처음 자리는 콘센트, 손끝은 플러그 — 꽂히면(닫히면) 모두 켜진다
(window.NRS=window.NRS||{})['lasso-ln-bulb']=A=>{
const T=6.2832,H=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)},cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// 유리 색 넷: [꺼진 유리 어두운 쪽→밝은 쪽, 켜진 유리 가장자리→속, 번지는 빛]
const GL=[
 [['#2a0308','#7a0b14','#cf2421','#ff7f66','#ffd9cc','#ffffff'],['#b80a10','#ff2618','#ff5a34','#ffb27e','#fff1cf','#ffffff'],'#ff3a22'],
 [['#2e1500','#7a4300','#d98a0c','#ffc95a','#fff0c4','#ffffff'],['#c96a00','#ff9c0a','#ffc02e','#ffe08a','#fff8dc','#ffffff'],'#ffae1f'],
 [['#02200c','#0a5522','#1f9e42','#78e08a','#d8ffdf','#ffffff'],['#0a8a2c','#22c640','#5fe45a','#b6f79a','#f6ffdc','#ffffff'],'#3fe04e'],
 [['#050c3a','#12299a','#2f58ee','#86a9ff','#dfe8ff','#ffffff'],['#1230d0','#2f62ff','#5c90ff','#aaccff','#f0f7ff','#ffffff'],'#4274ff']].map(([a,b,c])=>[a.map(rgb),b.map(rgb),c]);
// 전구 한 알(위가 전선 쪽, +y 로 매달림): 유리는 촘촘한 공의 겉면을 점마다 셈해 굽는다. on = 켜진 모습(유리에 바싹 붙은 빛 포함)
const bulb=(j,on)=>{const [x0,y0,w,h]=on?[-10,-5,20,32]:[-7,-5,14,29],k=A.S*1.5,[c,g]=A.mk(w,h,k),W=c.width,R0=GL[j][on?1:0],[c2,g2]=A.mk(w,h,k),im=g2.createImageData(W,c2.height),D=im.data;
 const n=W*c2.height,E=new Float32Array(n).fill(-99),Z=new Float32Array(n),X=new Float32Array(n),Y=new Float32Array(n);
 for(let i=0;i<40;i++){const v=i/39,r=5.1*(v<.4?.5+.5*Math.sin(v/.4*1.5708):Math.cos((v-.4)/.6*1.3)**.85),cx=-x0*k,cy=(7.4+12.4*v-y0)*k,q=r*k;
  for(let y=Math.floor(cy-q-2);y<=cy+q+2;y++)for(let x=Math.floor(cx-q-2);x<=cx+q+2;x++){const p=y*W+x,dx=x-cx,dy=y-cy,d=Math.sqrt(dx*dx+dy*dy),e=q-d,z=e>0?Math.sqrt(q*q-d*d):0;if(e>E[p])E[p]=e;if(z>Z[p]){Z[p]=z;X[p]=dx/q;Y[p]=dy/q}}}
 for(let p=0;p<n;p++){const e=E[p];if(e<-1)continue;const nx=X[p],ny=Y[p],q=Math.min(1,Math.hypot(nx,ny)),z=Math.sqrt(1-q*q),li=-nx*.82-ny*.4,px=(p%W)/k+x0,py=(p/W|0)/k+y0-13.4,cv=cl(e+.5,0,1);
  let v,al;const s=Math.min(1,sm(.93,.975,li*.66+z*.75)+.5*sm(.62,.72,-li)*sm(.66,.74,q)*(1-sm(.8,.88,q)));
  if(on){const f=Math.exp(-(px*px*1.3+py*py*.6)/15);v=.3+.62*f-.24*sm(.6,1,q)+.12*sm(.4,.9,-li);al=1}
  else{v=(.3-.1*li+.42*sm(.2,.9,-li)*(1-sm(.88,1,q)))*(1-.5*sm(.78,1,q));al=.86}
  v+=(1-v)*s*(on?.8:.92);const u=cl(v,0,1)*5,f=Math.min(4,u|0),y=u-f;for(let m=0;m<3;m++)D[p*4+m]=R0[f][m]+(R0[f+1][m]-R0[f][m])*y;D[p*4+3]=cv*Math.max(al,s)*255}
 g2.putImageData(im,0,0);g.translate(-x0,-y0);g.lineCap=g.lineJoin='round';
 if(on){const C=GL[j][2];g.save();g.translate(0,13.6);g.scale(1,1.32);g.fillStyle=A.rad(g,0,0,10,[[0,A.rgba(C,.6)],[.5,A.rgba(C,.46)],[.75,A.rgba(C,.17)],[1,A.rgba(C,0)]]);g.fillRect(-10,-10,20,20);g.restore()}
 // 유리 둘레 어두운 테
 g.save();g.globalAlpha=on?.1:.6;g.strokeStyle='#07050f';g.lineWidth=2.2;g.beginPath();g.moveTo(-2.6,7);g.bezierCurveTo(-6.2,9.5,-6.4,14.5,-1.4,21);g.quadraticCurveTo(0,22.4,1.4,21);g.bezierCurveTo(6.4,14.5,6.2,9.5,2.6,7);g.stroke();g.restore();
 g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c2,0,0);g.restore();
 // 필라멘트
 if(!on){g.strokeStyle='rgba(255,236,204,.6)';g.lineWidth=.45;g.beginPath();g.moveTo(-1.1,8);g.lineTo(-1.7,12.2);g.moveTo(1.1,8);g.lineTo(1.7,12.2);g.stroke()}
 g.strokeStyle=on?'#ffffff':'rgba(255,214,150,.85)';g.lineWidth=on?.9:.6;g.beginPath();g.moveTo(-1.7,12.2);for(let i=0;i<=14;i++){const v=i/14;g.lineTo(-1.7+3.4*v+.35*Math.cos(v*31),12.2+1.5*Math.sin(v*3.14)+.5*Math.sin(v*31))}g.stroke();
 // 놋쇠 고리와 골이 진 초록 소켓
 const box=(x,y,w,hh,r,f)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+hh,r);g.arcTo(x+w,y+hh,x,y+hh,r);g.arcTo(x,y+hh,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.strokeStyle='#04120b';g.lineWidth=1.6;g.stroke();g.fillStyle=f;g.fill()};
 box(-3,6.1,6,2,.6,A.lin(g,-3,0,3,0,[[0,'#7a5312'],[.25,'#fff0b8'],[.5,'#d9a53c'],[1,'#5a3a0a']]));
 box(-3.6,-.6,7.2,7,1.3,A.lin(g,-3.6,0,3.6,0,[[0,'#0d3f27'],[.24,'#63cf90'],[.42,'#2a8a55'],[.8,'#125034'],[1,'#07261a']]));
 g.strokeStyle='rgba(4,26,16,.75)';g.lineWidth=.8;g.beginPath();for(const y of [2,3.7,5.3]){g.moveTo(-3.4,y);g.quadraticCurveTo(0,y+.9,3.4,y)}g.stroke();
 box(-5,-3,10,4.4,2,A.lin(g,0,-3,0,1.4,[[0,'#5fcb8c'],[.35,'#2f9259'],[1,'#0c3a24']]));
 return [c,x0,y0,w,h]};
// 굽는 차례: 한 장면에 하나씩만 굽는다(멈칫하지 않게). 플러그와 콘센트가 먼저
const bake=()=>{const K={b:[]};K.q=[
 // 둥근 두 핀 플러그(+x 가 앞)
 ()=>K.pl=A.pic(24,g=>{const L=(c,w,f)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();f();g.stroke()};
  for(const y of [-4,4]){L('#0a0a12',4.8,()=>{g.moveTo(8,y);g.lineTo(18,y)});L('#8b93a4',3.2,()=>{g.moveTo(8,y);g.lineTo(18,y)});L('#ffffff',1.1,()=>{g.moveTo(9,y-.7);g.lineTo(17.4,y-.7)})}
  const p=()=>{g.beginPath();g.moveTo(-17,-3);g.bezierCurveTo(-11,-3.4,-9.5,-9.6,-3,-10);g.lineTo(6,-10);g.quadraticCurveTo(10,-10,10,-6);g.lineTo(10,6);g.quadraticCurveTo(10,10,6,10);g.lineTo(-3,10);g.bezierCurveTo(-9.5,9.6,-11,3.4,-17,3);g.closePath()};
  p();g.strokeStyle='#04120b';g.lineWidth=2.6;g.stroke();g.fillStyle=A.lin(g,0,-10,0,10,[[0,'#8be3ae'],[.2,'#4cb97c'],[.55,'#23784a'],[1,'#0b3623']]);g.fill();g.save();p();g.clip();
  g.fillStyle='rgba(4,26,16,.5)';for(let i=0;i<4;i++)g.fillRect(-14.4+i*2.6,-9,1.1,18);g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(2,-6.6,6,1.5,0,0,T);g.fill();g.fillStyle='rgba(3,20,12,.35)';g.fillRect(7.4,-10,2.6,20);g.restore()}),
 // 콘센트
 ()=>K.ou=A.pic(14,g=>{g.fillStyle='rgba(6,4,16,.6)';g.beginPath();g.arc(.4,1,11.6,0,T);g.fill();g.fillStyle=A.lin(g,-7,-9,7,10,[[0,'#ffffff'],[.5,'#ece6da'],[1,'#a59d92']]);g.beginPath();g.arc(0,0,10.6,0,T);g.fill();g.fillStyle=A.lin(g,-5,-7,5,8,[[0,'#8f877c'],[.4,'#cfc7ba'],[1,'#f6f1e6']]);g.beginPath();g.arc(0,0,8,0,T);g.fill();g.fillStyle='#241f28';for(const x of [-4,4]){g.beginPath();g.arc(x,0,1.7,0,T);g.fill()}g.fillStyle='#b9a24e';for(const y of [-7.2,7.2])g.fillRect(-1.5,y-1,3,2)}),
 ...[0,1,2,3,4,5,6,7].map(i=>()=>K.b.push(bulb(i>>1,i&1))),
 // 넓게 번지는 빛
 ()=>K.ha=GL.map(([,,C])=>A.pic(21,g=>{g.fillStyle=A.rad(g,0,0,21,[[0,A.rgba(C,.62)],[.25,A.rgba(C,.42)],[.52,A.rgba(C,.18)],[.79,A.rgba(C,.05)],[1,A.rgba(C,0)]]);g.fillRect(-21,-21,42,42)})),
 // 튀는 불빛
 ()=>K.gl=GL.map(([,,C])=>A.pic(12,g=>{g.fillStyle=A.rad(g,0,0,12,[[0,'#ffffff'],[.14,'#fff6dc'],[.26,A.rgba(C,.85)],[.55,A.rgba(C,.25)],[1,A.rgba(C,0)]]);g.fillRect(-12,-12,24,24)}))];return K};
const GAP=31,OR=[0,3,1,2,0,1,3,2]; // 전구 사이, 색 차례(이웃끼리 겹치지 않게)
let shut=0;
return {glow:'#ffcf7a',
draw(R,t,ms){
 const K=A.own('bulb',bake);for(let i=K.ou?1:2;i--&&K.q.length;)K.q.shift()();
 const x=A.x,n=R.length,L0=R[0][4],L1=R[n-1][4],h=R[n-1],C=n>20&&Math.hypot(h[0]-R[0][0],h[1]-R[0][1])<1;
 // 도장: 자리·방향(cos, sin)·크기를 한 번에 (save/rotate/restore 보다 훨씬 가볍다)
 const {a:ma,b:mb,c:mc,d:md,e:me,f:mf}=x.getTransform(),put=([s,u,v,w,h],X,Y,p,q,zx,zy)=>{x.setTransform((ma*p+mc*q)*zx,(mb*p+md*q)*zx,(mc*p-ma*q)*zy,(md*p-mb*q)*zy,ma*X+mc*Y+me,mb*X+md*Y+mf);x.drawImage(s,u,v,w,h)};
 x.lineCap=x.lineJoin='round';x.globalCompositeOperation='source-over';
 // 꼰 전선
 A.trace(R,0);for(const [w,c,a] of [[7.8,'#04100b',.65],[5,'#0c3a24',1],[3.5,'#2f9e63',1]]){x.globalAlpha=a;x.strokeStyle=c;x.lineWidth=w;x.stroke()}
 x.lineCap='butt';for(const [o,c,w,Q] of [[0,'#b4f5cf',1.1,R],[2.4,'#08261a',1,L1-L0>1300?R.filter(p=>p[4]>L1-1300):R]]){x.beginPath();A.along(Q,4.8,(X,Y,dx,dy)=>{X+=dx*o;Y+=dy*o;x.moveTo(X+dy*1.5-dx*2.1,Y-dx*1.5-dy*2.1);x.lineTo(X-dy*1.5+dx*2.1,Y+dx*1.5+dy*2.1)});x.strokeStyle=c;x.lineWidth=w;x.stroke()}x.lineCap='round';
 if(!C)A.spr(K.ou,R[0][0],R[0][1],1);
 // 전구: 양쪽으로 번갈아, 차례로 켜졌다 천천히 식는다. 갓 돋은 것은 켜진 채로 나와 손끝이 늘 환하다
 const on=[];A.along(R,GAP,(X,Y,dx,dy,m,b)=>{const l=m*GAP;if(!C&&L1-l<20)return;const u=ms-b,z=A.popIn(u,110)*(1+.16*H(m+3))*(C?1:Math.min(1,(l-L0)/34));if(z<.05)return;// 아래로 늘어진다. 선이 서 있는 곳에서는 양옆으로 번갈아 벌어진다
  const s=dx>.5?1:dx<-.5?-1:m&1?1:-1,q=Math.atan2(dx*s+.6,-dy*s)-1.5708+(H(m)-.5)*.62+.7*Math.exp(-u/330)*Math.cos(u/62)+.06*Math.sin(t*2.1+m*1.7);
  const w=((t*.45-m*.27)%1+1)%1,B=C?1:Math.max(sm(620,260,u),w<.1?sm(0,.1,w):1-sm(.38,.86,w));on.push([X,Y,Math.cos(q),Math.sin(q),z,OR[m&7],B,sm(1600,1300,L1-l)])});
 // 꽂힌 순간: 전구마다 제 빛깔 불빛이 톡 튀었다 스러진다
 if(C&&K.gl&&ms-shut>400){shut=ms;const st=Math.max(1,on.length/26|0);on.forEach(([X,Y,p,q,,j],i)=>{if(i%st)return;const v=60+Math.random()*70;A.add({x:X-q*15,y:Y+p*15,vx:-q*v,vy:p*v,life:.4+Math.random()*.3,mv(p,d){p.vx*=1-3*d;p.vy*=1-3*d;p.x+=p.vx*d;p.y+=p.vy*d},dr(g,p,u){g.globalAlpha=Math.min(1,u*1.7);const s=K.gl[j],r=s.half*(.55+.6*u);g.drawImage(s.c,-r,-r,r*2,r*2)}})})}
 // 꺼진 유리 → 번지는 빛(아주 긴 줄에서는 손끝에서 1300 까지만) → 켜진 유리
 for(const k of [0,1,2])for(const [X,Y,p,q,z,j,B,F] of on){if(k?B<.03:B>.97&&K.b[j*2+1])continue;
  if(k===1){if(F>.03&&K.ha){const s=K.ha[j];x.globalAlpha=B*F;put([s.c,-21,-21,42,42],X-q*13.4*z,Y+p*13.4*z,1,0,z,z)}continue}
  const S=K.b[j*2+(k>>1)];if(S){x.globalAlpha=k?B:1;put(S,X,Y,p,q,z*(-.5*p-.866*q>0?-1:1),z)}}
 x.setTransform(ma,mb,mc,md,me,mf);x.globalAlpha=1;
 if(!C){x.save();x.translate(h[0],h[1]);x.rotate(Math.atan2(h[3],h[2]));if(h[2]<0)x.scale(1,-1);A.spr(K.pl,0,0,.76);x.restore()}
}};
};
