/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 잡는 효과 '나비 떼'(2027-03-08): 매듭에서 봄 나비들이 소용돌이로 풀려 바깥으로 흩어진다. 날개는 접혔다 펴지고 뒷면 무늬가 따로 있다
(window.NRS=window.NRS||{})['lasso-fx-butterfly']=A=>{
const M=Math,TAU=M.PI*2,cos=M.cos,sin=M.sin,rnd=(a,b)=>a+M.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v;
// 날개 윤곽(앞날개 길이 100, 오른쪽 날개, y- 가 머리 쪽). 점을 매끈하게 잇는다
const F0=[3,2,16,-20,38,-46,62,-66,84,-77,97,-76,101,-66,98,-46,92,-24,87,-6,80,2,60,4,30,6],H0=[3,-4,20,-10,45,-8,66,2,78,18,81,36,76,54,63,68,46,76,30,75,17,62,8,38];
const path=(g,P,a,b)=>{const n=P.length/2,o=a==null,i0=o?0:a,i1=o?n:b,p=i=>{i=o?(i+n)%n:cl(i,i0,i1);return[P[i*2],P[i*2+1]]};g.beginPath();g.moveTo(...p(i0));for(let i=i0;i<i1;i++){const a=p(i-1),b=p(i),c=p(i+1),d=p(i+2);g.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1])}if(o)g.closePath()};
const qc=(g,...p)=>g.quadraticCurveTo(...p);
const band=(g,P,a,b,w,c)=>{path(g,P,a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
const dots=(g,c,L)=>{g.fillStyle=c;for(const [x,y,r,q=1,a=0] of L){g.beginPath();g.ellipse(x,y,r,r*q,a,0,TAU);g.fill()}};
const all=(g,c)=>{g.fillStyle=c;g.fillRect(-9,-110,140,230)};
// 날개맥(안쪽 → 가장자리). 맥 사이가 무늬 칸
const FV=[[12,-15,92,-85],[47,-54,103,-79],[49,-48,103,-64],[48,-40,98,-49],[44,-32,94,-33],[38,-25,89,-17],[20,-11,85,-4],[10,1,80,3]],HV=[[8,-7,72,2],[34,-5,77,18],[36,2,76,32],[34,9,70,46],[30,15,62,60],[26,18,50,74],[18,14,34,75],[6,6,20,66]];
const cells=(g,V,c,L)=>{g.fillStyle=c;g.beginPath();for(const [i,a,b,m=.1] of L){const p=(t,s)=>{const u=V[i],v=V[i+1],x=u[0]+(u[2]-u[0])*t,y=u[1]+(u[3]-u[1])*t;return[x+(v[0]+(v[2]-v[0])*t-x)*s,y+(v[1]+(v[3]-v[1])*t-y)*s]},e=(b-a)*.26;g.moveTo(...p(a+e,m));g.lineTo(...p(b-e,m));qc(g,...p(b,m),...p(b+.02,.5));qc(g,...p(b,1-m),...p(b-e,1-m));g.lineTo(...p(a+e,1-m));qc(g,...p(a,1-m),...p(a-.02,.5));qc(g,...p(a,m),...p(a+e,m))}g.fill()};
const vein=(g,V,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const [a,b,x,y] of V){g.moveTo(a,b);qc(g,(a+x)/2,(b+y)/2-2,x,y)}g.moveTo(3,0);qc(g,20,-30,47,-54);qc(g,52,-42,38,-25);qc(g,20,-12,3,0);g.stroke()};
const lg=(g,a,b,c,d,L)=>A.lin(g,a,b,c,d,L.map((q,i)=>[i/(L.length-1),q]));
// 나비 여섯: L 앞날개 길이, hz 날갯짓, b 몸 털색, d 비늘 가루색, f 앞날개·h 뒷날개 그리기(u=1 뒷면)
const SP={
// 호랑나비
T:{L:36,hz:6,k:'#8e6fa0',b:['#fff0b8','#8a6a4a','#241624'],d:'#ffe39a',F:[3,2,14,-20,32,-44,55,-65,78,-80,94,-86,103,-83,104,-74,99,-56,93,-36,88,-17,84,-5,72,0,50,3,25,6],H:[3,-4,18,-13,42,-12,62,-4,74,8,78,18,74,23,77,33,70,39,71,49,63,54,62,64,60,72,65,84,67,95,62,101,55,96,52,84,47,75,40,72,35,76,27,71,21,70,13,52,6,28],
 f(g,u){all(g,'#1d1220');const c=lg(g,10,-10,100,-60,u?['#fff6d2','#fffbe8']:['#ffe07a','#fff3bc','#fffbe2']);
  cells(g,FV,c,[[1,.06,.6],[2,.06,.68],[3,.06,.66],[4,.06,.66],[5,.05,.72],[6,.05,.8]]);cells(g,FV,c,[[0,.93,.98,.2],[1,.86,.93],[2,.86,.93],[3,.86,.93],[4,.86,.93],[5,.86,.93],[6,.88,.94]]);
  g.save();g.beginPath();g.moveTo(5,-2);qc(g,20,-31,44,-51);qc(g,48,-42,36,-27);qc(g,20,-14,5,-2);g.clip();all(g,c);g.strokeStyle='#1d1220';g.lineWidth=2.1;g.beginPath();for(const k of [0,1,2,3]){g.moveTo(4+k*2,-1-k*4);g.lineTo(27+k*3,-24-k*6)}g.stroke();g.lineWidth=4.4;g.beginPath();g.moveTo(24,-39);g.lineTo(36,-22);g.moveTo(34,-49);g.lineTo(43,-31);g.stroke();g.restore()},
 h(g,u){all(g,'#1d1220');const c=lg(g,5,-10,60,50,u?['#fff6d2','#fffbe8']:['#ffe07a','#fff3bc']);cells(g,HV,c,[[0,.1,.72,.12],[1,.06,.5],[2,.06,.46],[3,.06,.46],[4,.06,.46],[5,.06,.5],[6,.06,.7]]);
  dots(g,c,[[21,3,15,.47,.5]]);cells(g,HV,'#2c6cf0',[[1,.6,.78],[2,.58,.78],[3,.58,.78],[4,.58,.78],[5,.6,.78]]);cells(g,HV,'#9fdcff',[[1,.65,.73,.26],[2,.64,.73,.26],[3,.64,.73,.26],[4,.64,.73,.26],[5,.66,.73,.26]]);
  cells(g,HV,'#ffeeb0',[[0,.84,.92],[1,.87,.94],[2,.87,.94],[3,.87,.94],[4,.87,.94],[5,.88,.95]]);dots(g,'#ff7a1e',[[27,64,8,.8,-.2]]);dots(g,'#1d1220',[[28,65,3.2]])}},
// 노랑나비
Y:{L:27,hz:8,k:'#dcbf78',b:['#fff7b0','#c9a83c','#4a3a1a'],d:'#fff27a',F:F0,H:H0,
 f(g,u){all(g,lg(g,5,0,90,-60,u?['#e9e37a','#f7f3a0','#eef0a0']:['#ffd92e','#ffee4e','#fff58a']));if(!u){band(g,F0,4,8,30,'#2a1c1c');band(g,F0,8,10,15,'#2a1c1c');dots(g,'#ffe94a',[[87,-62,4.4,.8,.6],[88,-48,3.8],[84,-34,3.4],[79,-21,2.8]])}else dots(g,'#7a6a2a',[[84,-60,2],[86,-46,2],[83,-32,2.2],[79,-20,2.4]]);dots(g,'#2a1c1c',[[49,-43,5.4,.8,-.8]]);u&&dots(g,'#fff',[[49,-43,1.7]])},
 h(g,u){all(g,lg(g,5,0,70,60,u?['#dfe07e','#f2ee92','#e6e88e']:['#ffe04a','#fff06a','#fff58a']));if(!u){band(g,H0,3,8,13,'#3a2a20');dots(g,'#ffe94a',[[69,28,2.6],[67,43,2.6],[59,57,2.4]]);dots(g,'#ff9a1e',[[40,18,7],[48,22,3.4]])}else{dots(g,'#c2653a',[[40,18,7],[49,22,4]]);dots(g,'#fffef4',[[40,18,4.6],[49,22,2.2]]);dots(g,'#b08a3a',[[68,26,1.8],[67,42,1.8],[58,57,1.8],[46,65,1.8]])}}},
// 청띠제비나비
G:{L:31,hz:8.5,k:'#6a6ab4',b:['#8fb8c8','#4a5a70','#141420'],d:'#7ff4ff',F:[3,2,15,-21,36,-47,60,-68,84,-84,100,-90,107,-86,103,-74,94,-52,86,-30,81,-10,77,1,55,4,28,6],H:[3,-4,16,-9,36,-4,54,8,64,22,66,34,61,38,62,48,56,53,55,64,48,69,47,80,41,86,35,79,30,78,23,64,14,42,6,20],
 f(g,u){all(g,lg(g,0,0,100,-80,u?['#4a3a40','#5a4a52']:['#1a2434','#101420','#2a2030']));const c=lg(g,90,-80,50,0,['#8fffe4','#3fe6ea','#22b8f0']);cells(g,FV,c,[[0,.84,.9,.2],[1,.52,.68,.14],[2,.42,.66,.1],[3,.36,.66,.07],[4,.34,.68,.06],[5,.36,.72,.05],[6,.44,.8,.05]])},
 h(g,u){all(g,lg(g,0,0,60,70,u?['#4a3a40','#5a4a52']:['#1a2434','#12141e']));g.fillStyle=lg(g,50,0,10,40,['#3fdcf0','#6ff4f0','#c8fff4']);g.beginPath();g.moveTo(30,-9);g.lineTo(52,2);qc(g,36,24,18,50);g.lineTo(6,28);qc(g,18,14,30,-9);g.fill();g.strokeStyle='rgba(16,24,40,.8)';g.lineWidth=2;g.beginPath();for(const [a,b,c,d] of [[20,6,46,20],[15,14,38,30],[11,22,28,40]]){g.moveTo(a,b);g.lineTo(c,d)}g.stroke();
  dots(g,'#38c8f4',[[57,30,4,.5,1.2],[53,46,4,.5,1],[47,60,4,.5,.8],[39,72,3.6,.5,.5]]);u&&dots(g,'#ff4a3a',[[50,34,3,.5,.6],[45,45,3,.5,.6],[38,55,3,.5,.6],[30,62,3,.5,.4],[24,-2,3,.5]])}},
// 작은주홍부전나비
C:{L:20,hz:11,k:'#a8506a',b:['#e8c89a','#8a5a3a','#2a1614'],d:'#ff9a4a',F:[3,2,17,-21,40,-48,64,-68,86,-79,97,-76,98,-62,93,-42,86,-18,80,0,58,4,30,6],H:[3,-4,22,-10,46,-6,66,6,76,22,73,40,67,52,64,66,51,65,36,74,22,66,10,40],
 f(g,u){all(g,lg(g,0,0,90,-60,u?['#ffb878','#ffc892']:['#ff6a1c','#ff8a2e','#ff7420']));band(g,this.F,3,10,u?9:20,u?'#a89080':'#3a1c18');band(g,this.F,0,4,6,'#5a2a1c');dots(g,'#2a1210',[[30,-24,4.4,1.1],[43,-37,5,1.2,.7],[62,-55,4.6,1.1],[70,-49,4.4],[70,-38,4.6],[62,-27,5],[66,-14,4.8]])},
 h(g,u){all(g,u?lg(g,0,0,70,60,['#b8a48e','#d8c8b0']):lg(g,0,0,70,60,['#6a3a2a','#3a1c1a']));if(!u){path(g,this.H,3,9);g.save();g.translate(-7,-5);band(g,this.H,3,9,13,'#ff7a22');g.restore();dots(g,'#2a1210',[[66,24,3.4],[62,38,3.4],[55,50,3.4],[44,57,3.4],[32,60,3]])}else{dots(g,'#3a2620',[[24,6,2],[36,4,2],[44,16,2],[30,20,2],[48,30,2],[36,34,2],[24,34,2],[40,46,2]]);band(g,this.H,3,9,5,'#ff6a3a')}}},
// 푸른부전나비
B:{L:21,hz:11,k:'#7470e0',b:['#e8f4ff','#8aa0c8','#2a3050'],d:'#a8d4ff',F:F0,H:H0,
 f(g,u){all(g,u?lg(g,0,0,90,-60,['#dfeaf6','#f4f9ff']):lg(g,0,0,96,-64,['#c4ecff','#6fb4ff','#5a86f4','#4a62d8']));if(!u)band(g,F0,3,10,11,'#1c1c40');else dots(g,'#4a4a62',[[47,-42,3.4,.5,.9],[72,-60,2.4],[76,-49,2.6],[74,-37,2.8],[70,-25,2.8],[66,-13,2.6]])},
 h(g,u){all(g,u?lg(g,0,0,70,60,['#d4e2f2','#f4f9ff']):lg(g,0,0,72,58,['#c4ecff','#74b8ff','#5a86f4']));if(!u){band(g,H0,2,9,7,'#1c1c40');dots(g,'#1c1c40',[[71,32,2.4],[67,46,2.4],[58,58,2.4],[46,65,2.2]])}else{dots(g,'#4a4a62',[[24,4,2.4],[40,0,2.4],[50,14,2.6],[34,20,2.2],[56,30,2.6],[48,42,2.6],[36,48,2.6],[24,42,2.4]]);dots(g,'#8a98b4',[[72,30,2],[69,45,2],[60,58,2],[47,66,2]])}}},
// 배추흰나비
W:{L:25,hz:8,k:'#9a98dc',b:['#ffffff','#a8a8b4','#33303c'],d:'#ffffff',F:F0,H:H0,
 f(g,u){all(g,lg(g,0,0,90,-60,u?['#fffbe2','#fff8c4','#fff4a8']:['#c8ccdc','#fffef8','#ffffff']));if(!u){g.fillStyle='#4a4656';g.beginPath();g.moveTo(74,-86);qc(g,84,-62,97,-34);g.lineTo(112,-60);g.lineTo(100,-90);g.fill()}dots(g,'#33303c',[[67,-41,5,.9],[63,-17,4.6,.9]])},
 h(g,u){all(g,u?lg(g,0,0,70,60,['#e8dc7a','#fff6b0','#fffbd0']):lg(g,0,0,70,60,['#d4d8e6','#fffef8','#ffffff']));u||dots(g,'#4a4656',[[54,2,5,.8]])}}
};
// 날개 한 장 굽기
const wing=(s,u,k)=>{const q=s.L/100,w=1.12*s.L+4,h=2*s.L+4,[c,g]=A.mk(w,h,k);g.translate(2,.96*s.L+1);g.scale(q,q);g.lineJoin=g.lineCap='round';const lw=1/q;
 for(const [P,f,V] of [[s.H,'h',HV],[s.F,'f',FV]]){path(g,P);g.strokeStyle='#160a26';g.lineWidth=2.2*lw;g.stroke();g.save();path(g,P);g.clip();s[f](g,u);vein(g,V,u?'rgba(60,40,50,.3)':'rgba(30,14,34,.42)',.55*lw);
  if(f==='h'){path(g,s.F);g.strokeStyle='rgba(20,8,34,.35)';g.lineWidth=4*lw;g.stroke()}
  // 비단 같은 결: 앞 가장자리 윤기, 밑동 그늘
  g.fillStyle=A.rad(g,2,-2,46,[[0,'rgba(30,10,40,.5)'],[1,'rgba(30,10,40,0)']]);g.fillRect(0,-60,60,120);g.fillStyle=A.lin(g,30,-70,60,-20,[[0,'rgba(255,255,255,.34)'],[.5,'rgba(255,255,255,.08)'],[1,'rgba(255,255,255,0)']]);g.fillRect(0,-110,130,120);g.restore()}
 return c};
// 빛에 따른 세 가지 밝기(그늘·본색·볕). 옆으로 납작해질 때 쓸 좁은 그림도 같이(가는 무늬가 점선으로 깨지지 않게)
const tone=(o,m,c)=>{const w=o.width,h=o.height,[n,g]=A.mk(w,h,1),[t,j]=A.mk(w/5,h,1);g.drawImage(o,0,0);if(m){g.globalCompositeOperation=m;g.fillStyle=c;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';g.drawImage(o,0,0)}j.imageSmoothingQuality='high';j.drawImage(n,0,0,t.width,h);return[n,t]};
// 몸: 털 난 가슴, 마디 진 배, 겹눈, 끝이 뭉툭한 더듬이
const body=(s,k)=>{const L=s.L,[c,g]=A.mk(L*.8,L*1.5,k);g.translate(L*.4,L*.72);g.scale(L/36,L/36);g.lineCap='round';const [a,b,d]=s.b;
 for(const [w,q] of [[2.2,'#160a26'],[.85,a]])for(const m of [-1,1]){g.strokeStyle=g.fillStyle=q;g.lineWidth=w;g.beginPath();g.moveTo(m*1,-9);qc(g,m*3,-17,m*9,-24);g.stroke();g.beginPath();g.ellipse(m*9.6,-24.6,1.1+w*.45,.5+w*.4,-m*.8,0,TAU);g.fill()}
 const oval=(x,y,r,t,f)=>{g.beginPath();g.ellipse(x,y,r,t,0,0,TAU);g.fillStyle=f;g.fill()};
 oval(0,10,3.7,12.6,'#160a26');oval(0,-2,4.6,7.4,'#160a26');oval(0,-9.6,3.6,3.2,'#160a26');
 oval(0,10,2.7,11.6,A.lin(g,-3,0,3,0,[[0,a],[.35,b],[1,d]]));g.strokeStyle=d;g.globalAlpha=.6;g.lineWidth=.7;g.beginPath();for(let y=4;y<20;y+=2.6){g.moveTo(-2.6,y);qc(g,0,y+1.2,2.6,y)}g.stroke();g.globalAlpha=1;
 oval(0,-2,3.6,6.4,A.rad(g,-1.4,-4,8,[[0,a],[.5,b],[1,d]]));g.lineWidth=.6;for(let i=0;i<26;i++){const q=i*2.4,x=cos(q)*2.6*M.sqrt(i/26),y=-2+sin(q)*5*M.sqrt(i/26);g.strokeStyle=i%3?a:b;g.globalAlpha=.75;g.beginPath();g.moveTo(x,y);g.lineTo(x*1.4,y+2);g.stroke()}g.globalAlpha=1;
 oval(0,-9.6,2.6,2.3,d);for(const m of [-1,1]){oval(m*2.1,-10.2,1.5,1.7,'#2a1420');oval(m*2.1-.5,-10.8,.5,.5,'#fff')}return c};
const KEY='TYGCBW';
// 굽기는 잘게 나눠 한 장에 조금씩(첫 고리에서 멈칫하지 않게)
const bake=()=>{const k=cl(A.S*1.3,1.5,3.4),K={q:[],t:0};for(const n of KEY){const s=SP[n],o=K[n]={w:[]};for(const u of [0,1])K.q.push(()=>{const c=wing(s,u,k);o.w[u]=[tone(c,'multiply',s.k),tone(c),tone(c,'overlay','rgba(255,246,216,.42)')];if(u)o.b=body(s,k)})}return K};
const get=()=>{const K=A.own('butterfly',bake),t=performance.now();if(t-K.t>8)while(K.q.length&&performance.now()-t<6){K.q.shift()();K.t=performance.now()}return K};
// 한 마리: 머리 방향 h, 앞뒤 기울기 p, 옆 기울기 r, 날개 각 th(위로 +). 축 셋을 돌려 화면에 눕힌다
const LX=-.48,LY=-.64,LZ=.6;
const fly=(g,o,s,X,Y,z,h,p,r,th)=>{const ch=cos(h),sh=sin(h),cp=cos(p),sp=sin(p),cr=cos(r),sr=sin(r),Fx=ch*cp,Fy=sh*cp,Ux=-ch*sp,Uy=-sh*sp,Rx=-sh*cr+Ux*sr,Ry=ch*cr+Uy*sr,Rz=cp*sr,Vx=Ux*cr+sh*sr,Vy=Uy*cr-ch*sr,Vz=cp*cr,c=cos(th),q=sin(th),L=s.L,W=[1,-1].map(m=>[Rx*m*c+Vx*q,Ry*m*c+Vy*q,Rz*m*c+Vz*q,Vx*c-Rx*m*q,Vy*c-Ry*m*q,Vz*c-Rz*m*q]).sort((a,b)=>a[2]-b[2]);
 const bd=()=>{g.save();g.transform(-sh*z,ch*z,-Fx*z,-Fy*z,X,Y);g.drawImage(o.b,-L*.4,-L*.72,L*.8,L*1.5);g.restore()};let done=0;
 for(const w of W){if(w[2]>=0&&!done){bd();done=1}const f=w[5]<0?-1:1,l=(w[3]*LX+w[4]*LY+w[5]*LZ)*f;g.save();g.transform(w[0]*z,w[1]*z,-Fx*z,-Fy*z,X,Y);g.drawImage(o.w[f<0?1:0][l>.66?2:l<.22?0:1][M.abs(w[0]*Fy-w[1]*Fx)<.3?1:0],-2,-.96*L-1,1.12*L+4,2*L+4);g.restore()}
 if(!done)bd()};
const MAP={'#22d3ee':'GBB','#ff3d7f':'WCB','#ffd23f':'YYW','#3ddc84':'GYB','#ffffff':'WBW','#b06bff':'GTB'};
// 나는 길: 바깥으로 흩어져 가운데를 비우고, 위로는 덜 가서 점수를 안 가린다
const at=(b,t)=>{const e=1-M.exp(-4.4*t),a=b.a+1.35*(1-M.exp(-2.8*t)),r=b.R*e+b.v*t,s=sin(a)*r;return[cos(a)*r,s*(s<0?.5:.86)-b.up*(1-M.exp(-3*t))]};
// 비늘 가루 한 톨
const mote=(g,x,y,r,q)=>{const c=cos(q)*r,s=sin(q)*r;g.moveTo(x+c*1.5,y+s*1.5);g.lineTo(x-s*.8,y+c*.8);g.lineTo(x-c*1.5,y-s*1.5);g.lineTo(x+s*.8,y-c*.8)};
let last,turn=0;
const swarm=(x,y,cols,n,k)=>{const B=[],me={B,T:0},hero='TG'[turn++&1];if(last)for(const b of last.B)b.end=M.min(b.end,last.T-b.t0+.4);last=me;// 이어 잡으면 앞 떼는 서둘러 떠난다
 for(let i=0;i<n;i++){const C=MAP[cols[i%cols.length]]||'WYB',id=i?C[(i/cols.length|0)%3]:hero,s=SP[id];let best,far=-1;
  for(let j=0;j<9;j++){const b={id,s,z:i?rnd(.82,1.12):hero>'S'?1.22:1.4,a:i?rnd(0,TAU):turn&1?2:-1.1,R:(i?rnd(44,124):58)*k,up:rnd(4,52),v:i?rnd(40,230):120,t0:i*.008,end:i?rnd(.78,1.06):.9,ph:rnd(0,1.4),p:rnd(-.8,.55),r:rnd(-.75,.75),w:rnd(0,TAU)},P=[.2,.4,.7].map(t=>at(b,t));let d=9;for(const o of B)for(let v=0;v<3;v++)d=M.min(d,M.hypot(P[v][0]-o.P[v][0],P[v][1]-o.P[v][1])/(s.L*b.z+o.s.L*o.z));if(d>far){far=d;best=b;b.P=P}}best.m=[...Array(6)].map((_,j)=>[.07+j*.12+rnd(0,.1),rnd(-1,1)*s.L*.6,rnd(-.6,.6)*s.L,rnd(1.4,2.8),rnd(0,TAU)]);B.push(best)}
 const F=[...Array(18+n)].map((_,i)=>[i*2.4+rnd(-.3,.3),rnd(46,150)*k,rnd(1.6,3.4),rnd(0,TAU)]);
 B.sort((a,b)=>a.s.L*a.z-b.s.L*b.z);
 A.add({x,y,vx:0,vy:0,life:1.14,mv(){},dr(g,p){const K=get(),T=me.T=p.maxLife-p.life;
  // 비늘 가루: 매듭에서 확 퍼지는 것과 날갯짓마다 떨어지는 것
  if(T<.75){g.fillStyle='#fff3c8';g.beginPath();const e=1-M.exp(-6*T),f=1-T/.75;for(const [a,R,r,q] of F)mote(g,cos(a+e*.7)*R*e,sin(a+e*.7)*R*e*.85+60*T*T-18*e,r*f*(.6+.5*M.abs(sin(T*16+q))),q+T*5);g.fill()}
  for(const id of KEY){g.fillStyle=SP[id].d;g.beginPath();for(const b of B)if(b.id===id)for(const [t0,u,v,r,q] of b.m){const a=(T-b.t0-t0)/.5;if(a>0&&a<1){const P=at(b,t0);mote(g,P[0]+u+sin(a*5+q)*3,P[1]+v+8*a+24*a*a,r*(1-a)*(.55+.5*M.abs(sin(a*9+q))),q+a*4)}}g.fill()}
  for(const b of B){const t=T-b.t0,o=K[b.id];if(t<=0||t>b.end)continue;const L=b.s.L,f=cl((t-b.end+.26)/.26,0,1),q=t*b.s.hz*TAU+b.ph,P=at(b,t),N=at(b,t+.03),v=N[0]-P[0],w=N[1]-P[1]-1.5,z=b.z*(.35+.65*M.min(1,t/.16))*(1-.4*f),th=t<.06?1.3:.42+.92*cos(q);
   if(!o.b)continue;g.globalAlpha=1-f*f;fly(g,o,b.s,P[0]+cos(q*.5+b.w)*2,P[1]+cos(q-.5)*L*.09-26*f*f,z,M.atan2(w,v)+.22*sin(t*5+b.w),b.p,b.r+.2*sin(t*4+b.w),th)}g.globalAlpha=1}})};
return{warm:get,
 // 묶이는 순간 코어마다 제 색 가루로 부서진다(그사이 날개 그림을 조금씩 굽는다)
 pop(x,y,col,n){if(n>8)return swarm(x,y,[col],9,.8);const m=[...Array(9)].map((_,i)=>[i*2.4+rnd(-.4,.4),rnd(9,34),rnd(1.6,3.2),rnd(0,TAU)]);
  A.add({x,y,vx:0,vy:0,life:.55,mv(){},dr(g,p,u){get();const e=1-u*u*u;g.fillStyle=A.mix(col,'#ffffff',.35);g.beginPath();for(const [a,R,r,q] of m)mote(g,cos(a)*R*e,sin(a)*R*e+14*e*e,r*u,q+e*5);g.fill()}})},
 show(c){const n=c.ghosts.length;swarm(c.cx,c.cy,n?[...new Set(c.ghosts.map(g=>g.col))]:[c.col],M.min(15,7+n),1+M.min(.5,n*.05))}
}};
