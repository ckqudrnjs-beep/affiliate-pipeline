/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 반응속도 신호등 '트리 전구'(2027-12-13): 기다림 = 눈 내리는 밤의 불 꺼진 전나무와 그 품에서 자는 흰머리오목눈이, 지금! = 전구와 꼭대기 별이 한꺼번에 켜진 하얀 눈밭, 너무 일찍 = 전구 하나만 빨갛게 깜빡, 새가 깨서 이쪽을 본다. 테는 전나무 가지 리스
(window.NRS=window.NRS||{})['reaction-pad-tree']=A=>{
const {lgS}=A,PI2=6.28319,cos=Math.cos,sin=Math.sin;
const h=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)}; // 늘 같은 난수
const rg=(C,x,y,r,X,Y,R,q)=>{const g=C.createRadialGradient(x,y,r,X,Y,R);q.forEach((v,i)=>g.addColorStop(i/(q.length-1),v));return g};
const P=s=>s.big?new Path2D(s):s,fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w,e)=>{C.strokeStyle=c;C.lineWidth=w;C.lineCap=e||'round';C.lineJoin='round';C.stroke(P(s))};
const inside=(C,s,f)=>{C.save();C.clip(P(s));f();C.restore()};
const oval=(C,x,y,a,b,c,t)=>{C.fillStyle=c;C.beginPath();C.ellipse(x,y,a,b,t||0,0,7);C.fill()};
const soft=(C,x,y,r,c,a,k=1)=>{C.save();C.translate(x,y);C.scale(1,k);C.globalAlpha=a;C.fillStyle=rg(C,0,0,0,0,0,r,[`rgba(${c},1)`,`rgba(${c},.45)`,`rgba(${c},0)`]);C.fillRect(-r,-r,r*2,r*2);C.restore()};
const at=(C,x,y,s,t,f)=>{C.save();C.translate(x,y);C.rotate(t);C.scale(s,s);f();C.restore()};
/* 층 그림: 등 크기에 맞춰 한 번 굽고 매 장면에는 찍기만 한다 (가운데 x, y, 반너비 r) */
const L={},bake=(C,n,x,y,r,f)=>{const s=C.getTransform().a,c=document.createElement('canvas');c.width=c.height=Math.ceil(2*r*s);const g=c.getContext('2d');g.scale(s,s);g.translate(r-x,r-y);f(g);L[n]=[c,x-r,y-r,c.width/s]},put=(C,n)=>{const q=L[n];C.drawImage(q[0],q[1],q[2],q[3],q[3])};
/* 가지 하나: 처졌다가 끝이 살짝 들리는 대 양옆의 가는 바늘잎(둘레 리스와 같은 잎), 끝은 뾰족한 부채꼴. a = 모든 잎, b = 빛 받는 쪽 잎, s = 눈이 얹힐 자리, f = 옆으로 뻗은 정도 */
const bough=(x,y,X,Y,l,k,f)=>{const a=new Path2D(),b=new Path2D(),s=[],cx=x+(X-x)*.45,cy=Y-(Y-y)*.12*(1-f)+4*f;a.moveTo(x,y);a.quadraticCurveTo(cx,cy,X,Y);let d=0;const N=Math.min(12,4+Math.hypot(X-x,Y-y)/6|0),dl=(px,py,w,L)=>{const qx=px+cos(w)*L,qy=py+sin(w)*L;a.moveTo(px,py);a.lineTo(qx,qy);if(cos(w)*.6+sin(w)*.8<.42){b.moveTo(px+(qx-px)*.3,py+(qy-py)*.3);b.lineTo(qx,qy)}};
 for(let i=0;i<N;i++){const t=.14+i*.84/(N-1),u=1-t,px=u*u*x+2*u*t*cx+t*t*X,py=u*u*y+2*u*t*cy+t*t*Y;d=Math.atan2(u*(cy-y)+t*(Y-cy),u*(cx-x)+t*(X-cx));s.push([px,py,d]);for(const e of [-1,1])dl(px,py,d+e*(1-.26*t+.2*(h(k+i*3+e)-.5)),l*(1.16-.5*t)*(.86+.28*h(k*3+i+e*7)))}
 for(const e of [-.42,0,.4])dl(X,Y,d+e,l*(.8-.4*Math.abs(e)));return{a,b,s,x,y,X,Y,f}};
/* 층: [갈라지는 높이, 반너비, 늘어짐, 가지 수, 잎 길이] 아래 → 위 */
const TR=[[27,63,40,10,11.6],[10,56,36,9,11],[-6,47.5,33,8,10.4],[-21,38,30,7,9.6],[-35,28.5,26,6,8.6],[-48,19,22,5,7.2],[-61,9.5,18,4,5.6]].map(([y,w,d,n,l],i)=>{const o=[];for(let j=0;j<n;j++){const t=(j/(n-1)*2-1)*1.4+.14*(h(i*9+j)-.5),f=Math.abs(sin(t)),X=w*sin(t)*(.93+.1*h(i+j*5)),Y=y+d*(.4+.6*cos(t))+3*(h(i*3+j*7)-.5);o.push([f,bough(X*.1,y,X,Y,l,i*31+j*17,f)])}return o.sort((p,q)=>q[0]-p[0]).map(q=>q[1])});
const HILL='M-104 68C-70 60-40 70-6 71C34 72 66 60 104 66L104 104L-104 104Z';
/* 전깃줄 [높이, 반너비, 늘어짐, 기울기] 와 전구 [줄, 자리 -1~1, 크기, 색, 기울기] : 새 자리와 글자에 가릴 자리는 비워 둔다 */
const GL=[[-55,10,3,2],[-41,20.5,5,-3],[-24,31,6,4],[-7,40,7,-4],[12,48,8,4],[31,55,7,-4],[51,57,5,3]],gy=(g,t)=>g[0]+g[2]*(1-t*t)+g[3]*t;
const BC=[['255,60,50','#ffb09c','#ff3b30','#a30d1c'],['255,190,40','#fff0a8','#ffb81c','#b85a04'],['60,150,255','#b4e0ff','#2f92ff','#0f3fa8'],['255,90,180','#ffc4e4','#ff5cb4','#a81a72'],['160,110,255','#e0ccff','#9c6cff','#4c22ac']];
const BL=[[4,.67,1.08,0,-.14],[0,.05,.72,0,-.1],[1,-.86,.84,2,.22],[1,-.04,.84,1,-.08],[1,.8,.84,3,-.18],[2,-.9,.94,1,.2],[2,-.34,.94,3,-.1],[2,.24,.94,0,.12],[2,.84,.94,4,-.18],[3,-.93,1,0,.2],[3,-.48,1,4,-.12],[3,-.05,1,1,.08],[3,.42,1,2,-.1],[3,.92,1,3,.14],[4,-.95,1.06,2,.18],[4,-.56,1.06,3,-.1],[4,.95,1.06,1,-.18],[5,-.95,1.1,1,.14],[5,-.62,1.1,0,-.12],[5,.72,1.08,4,.1],[5,.95,1.1,3,-.16],[6,-.96,1.1,2,.16],[6,.97,1.1,4,-.14]];
const BB='M-2.2 0C-5.2 2.6-5.4 7.2-3 10C-1.6 11.6-.7 12.6 0 14.4C.7 12.6 1.6 11.6 3 10C5.4 7.2 5.2 2.6 2.2 0Z';
const bulb=(C,m,[g,t,s,k,r])=>{const G=GL[g],x=t*G[1],y=gy(G,t),[c,w,a,b]=BC[k];if(m)soft(C,x,y+7*s,15*s,c,.62);at(C,x,y,s,r,()=>{pen(C,BB,m?b:'#070c20',m?2.2:2.6);fil(C,BB,m?rg(C,-.3,6.6,.2,0,6.4,8.8,['#ffffff',w,a,a,b]):lgS(C,-4,2,4,11,[a,b,'#120c2a']));if(!m)fil(C,BB,'rgba(14,20,58,.55)');oval(C,-2.2,4,.8,1.9,m?'rgba(255,255,255,.9)':'rgba(206,222,255,.6)',.25);C.fillStyle=m?'#0f4426':'#101a34';C.beginPath();C.roundRect(-2.9,-3.6,5.8,4.6,1);C.fill();pen(C,'M-2-2L2-2M-2-.4L2-.4',m?'#4f9a58':'#3a4a74',.7)})};
/* 별에서 리스로 늘어진 따뜻한 꼬마전구 줄 [끝 x, 끝 y, 처짐, 알 수] */
const line=(C,m)=>[[-98,-30,15,7],[98,-40,18,7]].forEach(([X,Y,g,n],k)=>{const a=X<0?-5:5,q=t=>[a+(X-a)*t,-62+(Y+62)*t+4*g*t*(1-t)],p=new Path2D();for(let i=0;i<17;i++)p.lineTo(...q(i/16));pen(C,p,m?'#7a3a22':'#060b22',1.5);for(let i=1;i<=n;i++){const [x,y]=q((i-.3+.2*h(k*9+i))/n),z=1.05+.2*h(i+k*5);if(m)soft(C,x,y+5,12*z,'255,214,96',.6);at(C,x,y,z,.3*(h(i+k)-.5),()=>{const B='M-1.5 1C-1.7 2.8-3.7 3.8-3.7 6.6C-3.7 9.2-1.9 10.4 0 10.4C1.9 10.4 3.7 9.2 3.7 6.6C3.7 3.8 1.7 2.8 1.5 1Z';pen(C,B,m?'#b8600c':'#060b22',1.9);fil(C,B,m?rg(C,-.2,6.8,.3,0,6.2,5.4,['#ffffff','#fff8c0','#ffd63c','#ffa61c']):lgS(C,-3,2,3,10,['#a08a74','#5c4a50','#2e2438']));oval(C,-1.6,5.6,.7,1.5,m?'#fff':'rgba(226,232,255,.6)',.3);pen(C,'M0-.8L0 1',m?'#5a2a18':'#060b22',3.2)})}});
/* 면을 깎은 별 */
function star(C,m){const p=[];for(let i=0;i<10;i++){const a=-1.5708+i*.62832,r=i%2?7.6:17.5;p.push([cos(a)*r,sin(a)*r])}const S='M'+p.map(q=>q.join(' ')).join('L')+'Z';
 pen(C,S,m?'#8a3c04':'#070c20',4.4);const K=m?['#fffde8','#ffee92','#ffc62c','#f39a12']:['#aaa4b8','#837e9a','#5a577a','#3d3c62'];for(let i=0;i<10;i++){const q=p[i],w=p[(i+1)%10],n=(q[0]+w[0])*-.6+(q[1]+w[1])*-.8+(i%2?6:-6);C.fillStyle=K[n>9?0:n>0?1:n>-9?2:3];C.strokeStyle=C.fillStyle;C.lineWidth=.5;C.beginPath();C.moveTo(0,0);C.lineTo(q[0],q[1]);C.lineTo(w[0],w[1]);C.closePath();C.fill();C.stroke()}}
/* 멀리 선 작은 전나무 */
const FR='M0-34C2-27 6-22 10-19L5-19C8-13 12-9 16-7L8-7C11-1 16 4 20 6C8 9-8 9-20 6C-16 4-11-1-8-7L-16-7C-12-9-8-13-5-19L-10-19C-6-22-2-27 0-34Z';
const KT=m=>m===1?{o:'#04201a',d:'#0c4a34',m:'#1f8048',t:'#4fae55',l:'#b0ea90',s:'#ffffff',e:'#a9bfe6'}:{o:'#060b20',d:'#0c1f36',m:'#1a4552',t:'#33777a',l:'#80b8b8',s:'#e6eeff',e:'#7189cc'};
/* 가지 한 줄기 그리기, 그 위에 얹힌 눈(옆가지에는 등을 따라 길게, 앞가지에는 한 줌) */
const limb=(C,q,K,e)=>{const g=C.createLinearGradient(q.x,q.y,q.X,q.Y+3);[[0,e?K.d:K.o],[.36,e?K.m:K.d],[.72,K.m],[1,K.t]].forEach(v=>g.addColorStop(...v));pen(C,q.a,K.o,2.8);pen(C,q.a,g,1.3,'butt');C.globalAlpha=q.X<4?.85:.5;pen(C,q.b,K.l,.7,'butt');C.globalAlpha=1};
const snow=(C,q,k,z,K)=>{const v=h(k+1),a=[],W=q.f>.45,N=q.s.length;if(v<.3)return;q.s.forEach(([x,y,d],n)=>{const lo=W?N*.3:N*.55,hi=W?N*.74:N*.6+v;if(n<lo||n>hi)return;const r=(1.4+2*sin((n-lo+.6)/(hi-lo+1.2)*3.14))*z*(.85+.3*h(n+k*5));a.push([x,y-1.2,r*1.35,r*.85,W?d:0])});for(const [dx,dy,c,k] of [[.3,1.2,K.e,1],[-.2,0,K.s,.92]]){C.fillStyle=c;C.beginPath();for(const [x,y,u,w,d] of a){C.moveTo(x+dx,y+dy);C.ellipse(x+dx,y+dy,u*k,w*k,d,0,7)}C.fill()}};
function tree(C,m){const K=KT(m);
 /* 줄기 */fil(C,'M-9 52L-9.8 77Q0 81 9.8 77L9 52Z',K.o);fil(C,'M-7 52L-7.8 76.6Q0 80 7.8 76.6L7 52Z',lgS(C,-7,0,7,0,m?['#c98a4e','#8a5226','#4a2610']:['#4c4a62','#2e2c46','#17162c']));fil(C,'M-19 80Q-14 75.4-8 76.6Q-3 73.8 2 76.2Q8 73.6 12 76.4Q17 76 21 80Q1 85-19 80Z',lgS(C,0,74,0,83,m?['#ffffff','#f3ecf8','#d3c6e4']:['#c2d1f6','#8398d2','#5368ac']));
 fil(C,'M0-60L-40 46L40 46Z',K.o);
 TR.forEach((r,i)=>{for(const q of r)limb(C,q,K,i>4);r.forEach((q,j)=>snow(C,q,i*7+j*3+9,1-.06*i,K))});
 /* 전깃줄·전구·별 */for(const g of GL){const p=new Path2D();for(let i=0;i<=24;i++)p.lineTo((i/12-1)*g[1],gy(g,i/12-1));pen(C,p,m?'#04261a':'#050916',2.2);pen(C,p,m?'#3f8a4a':'#2c3c62',.8)}
 for(const b of BL)bulb(C,m,b);at(C,0,-75,1,.05,()=>star(C,m));
 /* 안쪽 유리 그늘 */C.fillStyle=rg(C,0,0,80,0,0,102,m?['rgba(190,60,84,0)','rgba(190,60,84,.03)','rgba(168,40,70,.28)']:['rgba(6,8,34,0)','rgba(6,8,34,.14)','rgba(6,8,34,.66)']);C.fillRect(-104,-104,208,208)}
/* 눈뭉치 같은 흰머리오목눈이: 0 고개를 돌리고 잠, 1 날개를 펴고 노래, 2 털이 곤두선 채 정면(눈·부리는 live 가 그린다) */
const tit=(C,m)=>{const D=m===1?'#401626':'#050a20',V=m===1?['#d09a96','#6e3c4a']:['#94a6d8','#2c376c'],flip=f=>{f();C.save();C.scale(-1,1);f();C.restore()},wing=(W,l)=>{pen(C,W,D,3);fil(C,W,lgS(C,8,-8,20,10,V));pen(C,l,m===1?'rgba(255,236,226,.7)':'rgba(206,220,255,.5)',.9)};
 let O='';for(let i=0;i<40;i++){const a=(i+.5*h(i))/40*PI2,r=14.2+(i%2)*(m>1?1.4+2.8*h(i+3):.2+1.2*h(i+5));O+=(i?'L':'M')+(cos(a)*r*1.07).toFixed(1)+' '+(sin(a)*r).toFixed(1)}O+='Z';soft(C,0,2,25,m===1?'4,40,24':'4,8,26',.85);
 if(m)flip(()=>m>1?wing('M9-7C16-11 24-7 27 1C28 4 28 6 27 8.4L24 6L22.6 9L19.6 6.4L18 9L11 4Z','M16-6Q22-4 24.6 3M16-1.6Q19-.6 20.6 4'):wing('M10 0C15-8 26-12 38-8.6C39.6-6.6 38-4.2 35.6-4C36.6-1.4 34.6.6 32 .2C32 3 29.4 4.6 26.8 3.8C26 6.2 23 7 20.6 6C18 8.4 14 9 10 8Z','M15-1.4Q23-7.6 34-6.6M15 2.4Q22-1.6 30-2.2'));
 pen(C,O,D,3.2);pen(C,'M-2-14Q-1-17.4 1.6-18.4M1.4-14Q2.8-16.4 5.2-16.8',D,1.5);fil(C,O,rg(C,-5,-7,1,0,1,18,m===1?['#ffffff','#ffffff','#f8eef2','#dcb8c4']:['#f6f9ff','#d3defa','#93a5da','#5768ac']));
 if(!m){wing('M7-5C14-6 18.6 1 19.6 10C13 11 6 7 4.6 0C4.4-3 5.4-4.6 7-5Z','M9-1Q14 1 16.6 7M8 2Q11 5 13.4 7.6');pen(C,'M-13-1.6Q-10.8.6-8.6-1.6M-2.6-1.8Q0 .6 2.6-1.8',D,1.5);pen(C,'M-7.4.4L-4.2.4L-5.9 3.6Z',D,2);fil(C,'M-7.4.4L-4.2.4L-5.9 3.6Z','#c98a4a')}
 if(m===1){pen(C,'M-9.4-2.4Q-7-5.8-4.6-2.4M4.6-2.4Q7-5.8 9.4-2.4',D,1.7);soft(C,-10,2,4,'255,120,130',.6);soft(C,10,2,4,'255,120,130',.6);const B='M-3.4 1Q0-3.4 3.4 1Q2.4 6.6 0 7Q-2.4 6.6-3.4 1Z';pen(C,B,D,2);fil(C,B,'#ffae34');fil(C,'M-2.2 1.4Q0 .2 2.2 1.4Q1.6 5 0 5.2Q-1.6 5-2.2 1.4Z','#a01c34')}};
/* 새가 앉은 앞가지 */
const PQ=[[3,40,-30,49,9,5,1],[-3,40,31,48,9,9,1]].map(a=>bough(...a)),perch=(C,m)=>{const K=KT(m);for(const q of PQ)limb(C,q,K,1);for(const q of PQ)snow(C,q,q.X<0?2:5,1.1,K)};
/* 눈송이: 바닥 가까이에서 스러져 툭 사라지지 않는다 */
const flk=(C,T,n,z)=>{for(let i=0;i<n;i++){const y=(h(i+7*z)*178+T*(8+6*h(i+2))*z)%178-104,r=(1.2+1.7*h(i+9*z))*z,x=-100+200*h(i*3+z)+5*sin(T*(.5+.4*h(i+5))+i*2);C.globalAlpha=(.6+.4*h(i+4))*Math.min(1,(74-y)/16);C.drawImage(L.k[0],x-r,y-r,r*2,r*2)}C.globalAlpha=1};
/* 리스 */
const LG=(a)=>.5-.5*(cos(a)*.6+sin(a)*.8); // 왼쪽 위가 1
function sprig(C,x,y,L,t,k,c){const p=new Path2D();p.moveTo(x,y);p.lineTo(x+cos(t)*L,y+sin(t)*L);for(let i=0;i<7;i++){const u=.08+i*.143,X=x+cos(t)*L*u,Y=y+sin(t)*L*u;for(const e of [-1,1]){const w=t+e*(.95-.35*u+.24*(h(k+i*5+e)-.5)),l=L*.42*(1-.45*u);p.moveTo(X,Y);p.lineTo(X+cos(w)*l,Y+sin(w)*l)}}pen(C,p,'#04150f',3.6);pen(C,p,c,1.5,'butt')}
const berry=(C,x,y,r)=>{oval(C,x,y,r+1.3,r+1.3,'#2a0309');oval(C,x,y,r,r,rg(C,x-r*.35,y-r*.4,.2,x,y,r*1.05,['#ffb0a0','#f23a34','#c01224','#6a0616']));oval(C,x-r*.36,y-r*.42,r*.26,r*.2,'rgba(255,255,255,.9)',-.6);oval(C,x+r*.3,y+r*.5,.7,.7,'#2a0309')};
/* 솔방울: 끝이 도톰한 비늘이 아래에서 위로 겹친다 */
const cone=(C,x,y,s,t)=>at(C,x,y,s,t,()=>{const B='M0-14C6-13 10-6 10 1C10 8 5 13 0 13C-5 13-10 8-10 1C-10-6-6-13 0-14Z',V='M-4.4-3C-4.6 1-2.4 3.6 0 4.4C2.4 3.6 4.6 1 4.4-3Z';pen(C,B,'#1c0a04',3);fil(C,B,'#2e140a');inside(C,B,()=>{for(let j=6;j>=0;j--)for(let i=-2;i<3;i++){const X=(i+(j%2?.5:0))*6.4,Y=-13+j*4.1;at(C,X*(1-.05*Math.abs(j-3)),Y,1,-X*.045,()=>{pen(C,V,'#22100a',1.6);fil(C,V,lgS(C,-2,-3,2,4.4,['#6a3a1c','#a86c3a','#e2ac70']));pen(C,'M-2.6 2Q0 4.4 2.6 2','#f6d09a',.8)})}C.fillStyle=lgS(C,-8,-8,10,8,['rgba(255,230,180,.25)','rgba(40,10,0,0)','rgba(30,6,0,.55)']);C.fillRect(-12,-16,24,32)})});
/* 뱁새(붉은머리오목눈이): 동그란 몸, 짧고 도톰한 부리, 긴 꼬리 */
const bird=(C,x,y,s)=>at(C,x,y,s,.06,()=>{const D='#1d0c06',T='M-6 3C-13 6-21 12-27 19L-23.6 21.4C-17 16-9 11.6-3 9Z',B='M11.4-5.4C12.6-1 11.8 3 10.4 6C8 11 4 13.2-.4 13C-6.6 12.6-10.6 8.6-10.4 2.6C-10.2-2-7-4.6-5-8C-2.6-12 1.4-13.6 5-12.6C8.6-11.6 10.6-9 11.4-5.4Z',W='M-1.6 0C-6-1.4-10.4 1-13.6 6.6C-15 9-16 11-17.4 12.6C-12 13-6.6 12-3 9C0 6.4 1.4 2-1.6 0Z';
 pen(C,'M1 12L1.6 17M5.4 11.4L6.4 16M1.6 17L4.4 17.4M1.6 17L-.8 17.6M6.4 16L9 16.2',D,1.5);pen(C,T,D,3);fil(C,T,lgS(C,-8,4,-24,20,['#9a5a34','#5a3422']));pen(C,'M-7 7C-13 10-19 14.6-24 19','rgba(255,220,180,.35)',.7);
 pen(C,B,D,3.2);fil(C,B,rg(C,1,-8,1,2,1,17,['#e29a5c','#c97a42','#d9a26c','#f3dcb8','#d8b48c']));inside(C,B,()=>{soft(C,6,7,11,'255,240,214',.95);soft(C,2,-13,8,'255,206,150',.7);soft(C,-7,12,8,'90,40,30',.5);soft(C,8.6,-2.4,3.4,'255,150,120',.6)});
 pen(C,W,D,2.2);fil(C,W,lgS(C,-4,0,-10,13,['#c8683a','#9a4424','#5e2a18']));pen(C,'M-3 4Q-8 5-12.6 9.4M-3 7Q-8 8.4-13 11.4','rgba(40,12,4,.6)',.9);pen(C,'M-3.6 1.4Q-8 2-11.4 6','rgba(255,196,140,.7)',.8);
 fil(C,'M10.6-6.4C13-6.6 14.8-5.4 15.4-3.8C14-2.6 12-2.2 10.6-2.8Z',D);fil(C,'M11-5.6C12.6-5.6 13.8-4.9 14.3-3.9C13.2-3.4 12-3.2 11-3.4Z','#d9c4a4');oval(C,6.6,-6.2,1.9,2.1,'#120804');oval(C,6-.1,-7,.7,.7,'#fff')});
const sky=(C,m)=>{if(!m)C.fillStyle=rg(C,0,0,10,0,0,104,['#2f4a88','#253c78','#182a62','#0e1a44']);else C.fillStyle=rg(C,0,0,6,0,0,104,['#ffffff','#ffffff','#ffffff','#fffcfc','#ffeef0','#f9b6be']);C.fillRect(-104,-104,208,208);
  if(m){/* 멀리 번진 불빛 */for(let i=0;i<14;i++){const a=i*2.39996+.5,r=62+34*Math.sqrt(h(i+13));soft(C,cos(a)*r,sin(a)*r,12+12*h(i+2),['255,206,214','255,226,150','176,212,255'][i%3],.42)}}
  /* 멀리 숲과 눈밭 */if(!m){C.fillStyle=lgS(C,0,20,0,72,['rgba(120,150,226,0)','rgba(120,150,226,.4)']);C.fillRect(-104,20,208,54)}
  for(const [x,y,s] of [[-80,64,.7],[-95,68,1],[80,64,.75],[96,66,1.05],[-64,68,.5],[66,68,.55]])at(C,x,y,s,0,()=>{fil(C,FR,m?'#b4c2e2':'#1b2f66');inside(C,FR,()=>{fil(C,'M0-36L-24 8L-4 8C-6-6-3-20 0-36Z',m?'#eef3ff':'#5470b4')})});
  fil(C,HILL,lgS(C,0,62,0,102,m?['#ffffff','#fbe9f0','#e8a9bb']:['#a9bcea','#6078ba','#26356e']));soft(C,5,79,58,m?'120,70,120':'8,14,46',m?.45:.8,.17);
  if(m){for(const [x,y,k] of [[-54,82,0],[-24,90,1],[12,91,3],[44,84,2],[70,77,1]])soft(C,x,y,20,BC[k][0],.4,.42);
   /* 별에서 뻗는 빛살 */soft(C,0,-75,40,'255,220,120',.8);for(let i=0;i<14;i++){const a=i*.4488+.22,L=[78,44,60][i%3];C.save();C.translate(0,-75);C.rotate(a);C.fillStyle=rg(C,0,0,12,0,0,L,['rgba(255,206,84,.85)','rgba(255,220,130,.5)','rgba(255,230,160,0)']);C.beginPath();C.moveTo(10,-3);C.lineTo(L,0);C.lineTo(10,3);C.fill();C.restore()}}
  line(C,m)};
let M,t0=0;
return{c:['#5f8ee0','#ffe0e4','흰색','트리에 불이 켜지면 누르기'],ink:['#0a1236','#7a0016'],foul:1,ly:[.66,.66,.62],
 /* 층: b 하늘과 눈밭 · n 나무 · z 자는 새 · w 깬 새 · q 앞가지 · e 저 혼자 켜진 빨간 전구 */
 f(C,m){if(m===1){sky(C,1);tree(C,1);at(C,0,27,1,0,()=>tit(C,1));perch(C,1);return}
  if(!m){bake(C,'b',0,0,104,g=>sky(g,0));bake(C,'n',0,0,104,g=>tree(g,0));bake(C,'z',0,32,46,g=>{at(g,0,29,1,0,()=>tit(g,0));perch(g,0)});at(C,0,43,1.3,0,()=>bake(C,'w',0,-12,32,g=>at(g,0,-15,1,0,()=>tit(g,2))));bake(C,'q',0,32,46,g=>perch(g,0));bake(C,'e',-37,5,34,g=>{soft(g,-37,5,32,'255,60,50',.6);bulb(g,1,BL[9])});bake(C,'k',0,0,4,g=>{g.fillStyle=rg(g,0,0,0,0,0,4,['#ffffff','#f4f8ff','rgba(228,238,255,.9)','rgba(220,232,255,0)']);g.fillRect(-4,-4,8,8)})}
  put(C,'b');flk(C,3.1,22,.8);put(C,'n');flk(C,3.1,13,1.6);put(C,'z')},
 live(C,T,m){if(m!==M){M=m;t0=T}if(m===1)return;const t=T-t0,a=C.globalAlpha,k=Math.exp(-5*t);C.globalAlpha=1;put(C,'b');flk(C,T,22,.8);
  if(!m){put(C,'n');flk(C,T,13,1.6);put(C,'z')}
  else{/* 나무가 부르르, 눈이 후두둑, 새가 몸을 부풀리며 고개를 돌려 이쪽을 본다 */C.save();C.translate(0,78);C.rotate(.02*k*sin(t*34));C.translate(0,-78);put(C,'n');C.globalAlpha=.5+.5*cos(t*9);put(C,'e');
   for(let i=0;i<9;i++){const r=2.6+2*h(i+3);C.globalAlpha=Math.max(0,1-t*1.1);C.drawImage(L.k[0],(i%2?1:-1)*(12+5*i+6*h(i))-r,-52+12*i+8*t+90*t*t,r*2,r*1.7)}
   flk(C,T,13,1.6);const X=-6*Math.max(0,1-t*5);C.translate(0,t<.3?-6*sin(t/.3*3.1416):0);at(C,0,43,1.3-.3*Math.exp(-16*t),0,()=>{put(C,'w');for(const x of [-7.2,7.2]){oval(C,x+X,-17,4,4.4,'#070a1c');oval(C,x+X-1.4,-18.6,1.4,1.5,'#fff')}oval(C,X,-11,3.2,3.3,'#070a1c');oval(C,X,-11,2.3,2.4,'#d99848');oval(C,X,-10.8,1.2,1.3,'#5c1020')});put(C,'q');C.restore()}
  if(a<1){C.globalAlpha=.24;C.fillStyle='#5a2410';C.fillRect(-104,-104,208,208)}},
 r(C){C.strokeStyle='#04150f';C.lineWidth=17;C.beginPath();C.arc(0,0,107.5,0,7);C.stroke();const G=['#0f4030','#1b6242','#2f8a50','#63b45c'];
  for(let k=0;k<3;k++)for(let i=0;i<34;i++){const a=(i+k*.37+.5*h(i+k*50))/34*PI2,q=[104,111,107][k]+3*h(i*3+k),t=a+1.5708+[-.42,.5,.05][k]+.4*(h(i+k*9)-.5),v=LG(a)*1.5+k*.7+.8*h(i*7+k);sprig(C,cos(a)*q,sin(a)*q,19.5+6*h(i+k*3),t,i+k*60,G[Math.min(3,v|0)])}
  for(const [a,q] of [[-2.05,104],[-1.18,110],[-.42,106],[2.5,104],[3.3,109],[1.35,106]])for(let i=0;i<3;i++)berry(C,cos(a)*q+[-3.4,3.2,.4][i],sin(a)*q+[1.6,2.2,-3.6][i],3.5+.6*h(i+a));
  /* 위쪽 가지에만 앉은 눈: 덩이마다 크기가 다르고 부스러기가 섞인다 */for(const [a,n,z] of [[-2.36,5,1],[-2.12,2,.7],[-1.83,7,1.15],[-1.5,3,.75],[-1.33,4,.95],[-.98,6,1.1],[-.76,2,.8]])for(const [e,c] of [[1.4,'#86a2cc'],[0,'#f6faff']]){C.fillStyle=c;C.beginPath();for(let j=0;j<n;j++){const b=a+(j-n/2)*.034*z+.01*h(j+a),q=112+7*(h(j*3+a*9)-.5),r=(1.3+2.4*h(j*7+a*5)*sin((j+.8)/(n+.6)*3.14))*z,X=cos(b)*q,Y=sin(b)*q+e;C.moveTo(X+r*1.4,Y);C.ellipse(X,Y,r*1.4,r*.9,b+1.57,0,7)}C.fill()}},
 p(C){bird(C,-99,-84,1);cone(C,-96,60,1.15,.7);cone(C,-82,78,1,1.25);for(const [x,y,r] of [[-103,76,4.4],[-94,84,4],[-108,66,3.6]])berry(C,x,y,r);
  /* 리본과 방울 */at(C,90,74,1,.16,()=>{const D='#3a0410',R1=['#ff7a68','#e6222c','#a80c20'],T1='M-1 2C-8 12-17 17-28 20L-23 25L-26 33C-13 29-1 18 3 5Z',T2='M0 3C5 12 13 17 26 18L22 24L26 31C12 29 1 20-3 6Z',L1='M0 0C-7-13-24-20-31-11C-36-3-28 9-19 9C-10 9-4 5 0 0Z',L2='M0 0C8-14 25-19 31-9C35-1 27 9 18 9C10 9 4 5 0 0Z',N='M-5-5C-7 0-6 5-4 7C0 9 4 9 6 6C7 2 7-3 5-6C1-8-3-7-5-5Z';
   for(const q of [T1,T2]){pen(C,q,D,3.6);fil(C,q,lgS(C,-16,0,16,32,R1))}pen(C,'M-3 8Q-12 19-24 24M3 9Q11 18 22 22','rgba(90,0,16,.45)',1.2);
   pen(C,'M-1 4Q-5 12-6 18M1 4Q6 12 8 20','#5c2c04',2.6);pen(C,'M-1 4Q-5 12-6 18M1 4Q6 12 8 20','#ffd75a',1.1);
   for(const [x,y,r] of [[-7,24,7.6],[9,27,8.4]]){oval(C,x,y,r+1.5,r+1.5,'#3a1a02');oval(C,x,y,r,r,rg(C,x-r*.35,y-r*.45,.4,x,y,r*1.08,['#fffbe0','#ffdc62','#dc9a1e','#8a4c08']));pen(C,`M${x-r} ${y-.4}Q${x} ${y+2.8} ${x+r} ${y-.4}`,'#7a4206',1.5);pen(C,`M${x-r} ${y-1.6}Q${x} ${y+1.6} ${x+r} ${y-1.6}`,'rgba(255,246,190,.8)',.8);pen(C,`M${x-3} ${y+4.4}L${x+3} ${y+4.4}`,'#3a1a02',1.4);oval(C,x-r*.4,y-r*.5,r*.24,r*.15,'#fff',-.6)}
   for(const q of [L1,L2]){pen(C,q,D,3.6);fil(C,q,lgS(C,-20,-18,16,12,R1))}
   fil(C,'M-5-2C-12-10-22-13-26-7C-27-1-21 3-16 2C-11 2-8 0-5-2Z','#7a0818');fil(C,'M5-2C12-10 21-12 26-6C27 0 21 3 16 2C11 2 8 0 5-2Z','#6a0614');pen(C,'M-8-9Q-18-17-27-12M9-10Q18-17 27-10','rgba(255,214,200,.75)',1.4);pen(C,'M-6 3Q-14 7-22 5M6 3Q14 7 22 5','rgba(90,0,16,.4)',1);
   pen(C,N,D,3.2);fil(C,N,lgS(C,-5,-6,5,8,R1));pen(C,'M-2-4Q-3 1-1.6 5','rgba(255,214,200,.6)',1.1)})}}};
