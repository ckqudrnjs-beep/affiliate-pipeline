/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 반응속도 신호등 '연못 개구리'(2027-05-31): 기다림 = 밤 연못에 눈만 내밀고 파리를 노리는 참개구리, 지금! = 물을 박차고 솟아 입을 쩍 벌리고 혀로 파리를 낚음('지금!'은 입속), 너무 일찍 = 쑥 올라와 눈을 가늘게 흘겨봄(파리는 달아남). 테는 물가 조약돌과 붓꽃
(window.NRS=window.NRS||{})['reaction-pad-frog']=A=>{
const {lgS}=A,PI2=6.28319,cos=Math.cos,sin=Math.sin;
const h=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)}; // 늘 같은 난수
const rg=(C,x,y,r,X,Y,R,q)=>{const g=C.createRadialGradient(x,y,r,X,Y,R);q.forEach((v,i)=>g.addColorStop(i/(q.length-1),v));return g};
const P=s=>s.big?new Path2D(s):s,fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.lineCap=C.lineJoin='round';C.stroke(P(s))};
const inside=(C,s,f)=>{C.save();C.clip(P(s));f();C.restore()};
const oval=(C,x,y,a,b,c,t)=>{C.fillStyle=c;C.beginPath();C.ellipse(x,y,a,b,t||0,0,7);C.fill()};
const soft=(C,x,y,r,c,a,k=1)=>{C.save();C.translate(x,y);C.scale(1,k);C.globalAlpha=a;C.fillStyle=rg(C,0,0,0,0,0,r,[`rgba(${c},1)`,`rgba(${c},.45)`,`rgba(${c},0)`]);C.fillRect(-r,-r,r*2,r*2);C.restore()};
const both=(C,f)=>{for(const q of [-1,1]){C.save();C.scale(q,1);f(q);C.restore()}};
const D='#0f3a1c',N='#04161f';
/* 층 그림: 등 크기에 맞춰 한 번 굽고 매 장면에는 찍기만 한다 */
const L={},bake=(C,n,f)=>{const s=C.getTransform().a,c=document.createElement('canvas');c.width=c.height=Math.ceil(208*s);const g=c.getContext('2d');g.scale(s,s);g.translate(104,104);f(g);L[n]=[c,c.width/s]},put=(C,n)=>C.drawImage(L[n][0],-104,-104,L[n][1],L[n][1]);
/* 연잎: 한쪽이 갈라진 둥근 잎을 눕혀서. m 0 밤, 1 낮 */
const pad=(C,x,y,a,k,t,m)=>{const K=m?['#0f5a34','#2f9a45','#7fd45a','#d2f59a']:['#041a20','#0f3f3c','#1f6354','#5fa588'];C.save();C.translate(x,y);C.scale(1,k);const L=new Path2D();L.moveTo(0,0);L.arc(0,0,a,t+.2,t+PI2-.2);L.closePath();
 C.translate(0,a*.13);pen(C,L,K[0],a*.09);fil(C,L,K[0]);C.translate(0,-a*.13);fil(C,L,rg(C,-a*.4,-a*.5,a*.1,0,0,a*1.1,[K[2],K[1],K[1]]));inside(C,L,()=>{C.lineCap='round';for(let i=1;i<14;i++){const u=t+.2+i/14*(PI2-.4);C.strokeStyle=K[0];C.globalAlpha=.55;C.lineWidth=a*.035;C.beginPath();C.moveTo(0,0);C.quadraticCurveTo(cos(u+.1)*a*.5,sin(u+.1)*a*.5,cos(u)*a,sin(u)*a);C.stroke()}C.globalAlpha=1});C.strokeStyle=K[3];C.globalAlpha=.8;C.lineWidth=a*.05;C.beginPath();C.arc(0,0,a*.96,3.3,5.4);C.stroke();C.restore()};
/* 개구리밥(작은 물풀) */
const weed=(C,L,c,d)=>{for(const [x,y,s] of L)for(let i=0;i<3;i++){const a=i*2.1+x;oval(C,x+cos(a)*s*1.1,y+sin(a)*s*.5+.8,s,s*.55,d);oval(C,x+cos(a)*s*1.1,y+sin(a)*s*.5,s,s*.55,c)}};
const fly=(C,x,y,s,t,m,q=1,z=0)=>{C.save();C.translate(x,y);C.scale(q,1);C.rotate(t);C.scale(s,s);for(const a of [-.75-z,-.15+z]){C.save();C.rotate(a);oval(C,-5.5,-3,6.2,2.5,m?'#0f3a1c':N);oval(C,-5.5,-3,5,1.6,m?'#e4fbff':'rgba(170,214,222,.75)');C.restore()}oval(C,0,0,5.4,3.8,m?'#0c1a1a':N);oval(C,.4,-.8,3.6,1.9,m?'#3d5a66':'#2c4a56');oval(C,4.6,-.4,2.9,2.8,m?'#7a1420':N);oval(C,4.9,-1,1.6,1.5,m?'#ff6a5a':'#8a4a4a');C.restore()};
/* 눈: 금빛 테(ball)에 가로로 긴 눈동자(pup) */
const ball=(C,x,y,r,m)=>{oval(C,x,y,r+2.4,r+2.4,m?D:N);oval(C,x,y,r,r,rg(C,x-r*.3,y-r*.4,1,x,y,r,m?['#fff6b0','#ffd93a','#f0a010']:['#e6d57e','#a8963f','#5a5524']))};
const pup=(C,x,y,r,dx,dy,m,lid)=>{C.save();C.beginPath();C.arc(x,y,r+(lid?3.1:0),0,7);C.clip();oval(C,x+dx,y+dy,r*.68,r*.48,m?'#140a06':'#040a0e');oval(C,x+dx*.5-r*.36,y+dy*.4-r*.3,r*.24,r*.22,m?'#fff':'rgba(230,246,246,.9)');oval(C,x+r*.42,y+r*.34,r*.12,r*.1,m?'#fff':'rgba(230,246,246,.6)');if(lid){lid();C.restore();pen(C,`M${x-r*.6} ${y-r-1.6}Q${x} ${y-r-5.4} ${x+r*.5} ${y-r-2.4}`,'rgba(214,244,200,.6)',2)}else C.restore()};
const eye=(C,x,y,r,dx,dy,m)=>{ball(C,x,y,r,m);pup(C,x,y,r,dx,dy,m)};
/* 눈꺼풀: 위 [안쪽 높이, 바깥 높이, 볼록함], 아래도 같다. q = 오른쪽 1, 왼쪽 -1 */
const lids=(C,x,y,r,q,[a,b,c],[d,e,f])=>{const R=r+4,U=(i,o,k)=>`M${x-q*R} ${y+i}Q${x} ${y+(i+o)/2-k} ${x+q*R} ${y+o}`,u=U(a,b,c),l=U(d,e,f);fil(C,u+`L${x+q*R} ${y-R}L${x-q*R} ${y-R}Z`,'#3d7f55');pen(C,u,N,2.6);if(d<r){fil(C,l+`L${x+q*R} ${y+R}L${x-q*R} ${y+R}Z`,'#2f6a4a');pen(C,l,N,2)}};
/* 파리가 맴도는 길: 빙글빙글 돌며 좌우로 천천히 옮겨 간다(초당 반지름의 0.38배) */
const way=T=>[5+20*sin(.5*T)+13*cos(2.1*T),-80+8*sin(2.1*T)+3*sin(.7*T)];
const dots=(C,T,p,n)=>{for(let i=1;i<n;i++){const [x,y]=p(T-i*.115);C.globalAlpha=.62*(1-i/n);oval(C,x,y,.95,.95,'#bee2e2')}C.globalAlpha=1};
const buzz=(C,T)=>{const [x,y]=way(T),[X,Y]=way(T+.05),v=(X-x)*20;dots(C,T-.05,way,15);fly(C,x,y,1.15,.2+(Y-y)*.18,0,v<0?-Math.max(.45,Math.min(1,-v/20)):Math.max(.45,Math.min(1,v/20)),.14*sin(T*19));return[x,y]};
/* 두 눈이 (X,Y) 를 따라본다 */
const watch=(C,X,Y)=>{for(const q of [-1,1]){const a=X-q*29,b=Y+50,k=1/Math.hypot(a,b);pup(C,q*29,-50,13.5,a*k*4.6,b*k*3.4,0,()=>lids(C,q*29,-50,13.5,q,[-2.6,-2.6,12],[20,20,0]))}};
/* 밤 연못: w 0 = 눈만 내밀고 노림, 1 = 들켜서 쑥 올라옴. 눈동자·눈꺼풀·파리는 live 가 그린다 */
function night(C,w){C.fillStyle=lgS(C,0,-100,0,-50,['#081a2c','#12384a','#2c6f74']);C.fillRect(-104,-104,208,60);
 /* 건너편 갈대 그림자 */C.lineCap='round';for(let i=0;i<46;i++){const x=-104+208*h(i),k=Math.abs(x)/104,l=8+36*k*h(i+9),b=(h(i+3)-.5)*14;C.strokeStyle=i%3?'#0a2433':'#0e3140';C.lineWidth=1.2+1.6*h(i+5);C.beginPath();C.moveTo(x,-48);C.quadraticCurveTo(x,-48-l*.6,x+b,-50-l);C.stroke()}
 C.fillStyle=lgS(C,0,-52,0,100,['#3f8c8e','#1d5a67','#0f3b4c','#092736','#061b28']);C.fillRect(-104,-52,208,156);
 for(let i=0;i<30;i++){const y=-49+140*h(i)*h(i+7),w=8+26*h(i+2),x=-90+180*h(i+4);C.globalAlpha=.16+.3*h(i+8);fil(C,`M${x-w} ${y}Q${x} ${y-1.5} ${x+w} ${y}Q${x} ${y+1.5} ${x-w} ${y}Z`,'#8fd8d2')}C.globalAlpha=1;
 const rings=(y,K)=>{for(const [a,b,w,o] of K){C.strokeStyle=`rgba(158,226,218,${o})`;C.lineWidth=w;for(const [s,e] of [[.1,1.2],[1.5,2.6],[2.8,4.1],[5.2,6.1]]){C.beginPath();C.ellipse(0,y,a,b,0,s,e);C.stroke()}}};
 if(w)glare(C,rings);else{/* 물속에 비치는 몸 */soft(C,0,2,62,'58,130,86',.6,.42);rings(-20,[[108,30,1.5,.3],[92,23,1.9,.42],[77,16.5,2.3,.6]]);
 const H='M-59-17C-66-33-46-45-22-45C-12-45-8-43 0-43C8-43 12-45 22-45C46-45 66-33 59-17C34-8-34-8-59-17Z';
 pen(C,H,N,5);both(C,()=>{oval(C,29,-50,22,21.5,N)});fil(C,H,lgS(C,-20,-48,20,-8,['#5a9a62','#2f6a4a','#163e36']));both(C,q=>{oval(C,29,-50,19.5,19,rg(C,29-q*7,-59,2,29,-50,20,['#8cc77e','#3d7f55','#1a4a3c']))});
 inside(C,H,()=>{fil(C,'M-4-46L4-46L5-8L-5-8Z','rgba(170,214,140,.5)');for(const [x,y,a,b] of [[-14,-32,5,3],[16,-34,4.4,3],[-44,-28,5.6,3.6],[46,-26,5,3.4],[-30,-20,4,2.4],[31,-18,4.4,2.4]])oval(C,x,y,a,b,'rgba(6,38,34,.65)')});
 pen(C,'M-57-24Q-58-34-50-38M50-40Q55-37 57-31','rgba(206,244,214,.6)',2.2);both(C,()=>{oval(C,6,-24,1.9,1.3,N);ball(C,29,-50,13.5,0)});
 /* 물낯 */fil(C,'M-72-20C-68-17-63-16-59-16C-34-7 34-7 59-16C63-16 68-17 72-20C66-12 60-11 56-11C32-3-32-3-56-11C-60-11-66-12-72-20Z','rgba(176,236,226,.8)');pad(C,84,24,17,.38,2.6,0)}
 pad(C,-58,w?62:52,42,.4,-.5,0);pad(C,62,w?72:66,36,.38,3.7,0);weed(C,[[-16,66,2.8],[18,78,3],[-88,w?44:26,2.4],[-30,82,3],[2,90,3],...(w?[]:[[-6,46,2.6],[8,54,2.2],[38,38,2.2]])],'#3f8a6c','#062a30');
 C.fillStyle=rg(C,0,-20,60,0,0,102,['rgba(2,10,20,0)','rgba(2,10,20,.18)','rgba(2,10,20,.72)']);C.fillRect(-104,-104,208,208)}
const HB='M-75-2C-79-24-66-42-52-47C-36-54-14-58 0-57C14-58 36-54 52-47C66-42 79-24 75-2C74 38 42 64 0 64C-42 64-74 38-75-2Z';
/* 들켰을 때: 물 위로 쑥 올라온 넓적한 얼굴, 꾹 다문 입 */
function glare(C,rings){soft(C,0,52,84,'58,130,86',.6,.3);rings(30,[[112,34,1.5,.3],[101,27,1.9,.42],[91,21,2.3,.6]]);
 C.save();C.clip(P('M-104-104H104V24L80 27C56 45-56 45-80 27L-104 24Z'));C.translate(0,14);pen(C,HB,N,5);both(C,()=>oval(C,38,-62,23.6,23,N));
 fil(C,HB,rg(C,-26,-50,6,0,0,92,['#86c47e','#4c9160','#2b684e','#143f38']));both(C,q=>oval(C,38,-62,21,20.6,rg(C,38-q*8,-73,2,38,-62,22,['#8cc77e','#3d7f55','#1a4a3c'])));
 const M='M-63 12C-48 1-24-6 0-6C24-6 48 1 63 12';
 inside(C,HB,()=>{fil(C,'M-5-60L5-60L7-8L-7-8Z','rgba(186,226,150,.5)');for(const [x,y,a,b,t] of [[-22,-44,6.4,4,.3],[20,-42,5.4,3.6,-.3],[-61,-26,5,7,.4],[-68,-4,3.6,6,0],[58,-30,5.4,4,.5],[-30,-20,4.6,3,.2],[27,-17,5,3,-.2]])oval(C,x,y,a,b,'rgba(6,38,34,.62)',t);both(C,()=>{oval(C,65,-14,5.2,7.4,'rgba(6,38,34,.75)',-.1);oval(C,65.3,-14,3,5,'#8a7c46',-.1)});
  fil(C,M+'L82 16L82 70L-82 70L-82 16Z',lgS(C,0,-4,0,34,['#c3d8a8','#86b08e','#3d7468']));soft(C,0,34,60,'10,44,50',.7,.34);pen(C,'M-63-34Q-56-41-48-43M-70-18Q-70-25-67-29','rgba(224,250,226,.7)',2.4)});
 pen(C,'M-57 5C-40-5-20-11 0-11C20-11 40-5 57 5','rgba(214,244,200,.45)',1.8);pen(C,M,N,3.8);both(C,()=>{pen(C,'M63 12Q68 15 67 22M69 6Q74 11 73 18',N,2.6);oval(C,7.5,-34,2.2,1.6,N);ball(C,38,-63,15.4,0)});C.restore();
 /* 물낯 */fil(C,'M-96 23C-90 28-85 28-80 27C-56 45 56 45 80 27C85 28 90 28 96 23C90 34 84 35 77 34C52 53-52 53-77 34C-84 35-90 34-96 23Z','rgba(176,236,226,.8)')}
const toes=(C,x,y)=>{const T=[[-15,.6],[-10,6.4],[0,8.6],[10,6]];for(const [w,c] of [[9.4,D],[5,'#8fdc4a']])for(const [a,b] of T)pen(C,`M${x} ${y}Q${x+a*.5} ${y+b*.3} ${x+a} ${y+b}`,c,w);for(const [a,b] of T)pen(C,`M${x+a*.4} ${y+b*.2}Q${x+a*.6} ${y+b*.35} ${x+a*.9} ${y+b*.8}`,'rgba(236,255,190,.8)',1.4)};
function day(C){C.fillStyle=rg(C,-10,-30,6,0,-10,108,['#ffffff','#fffde0','#fff6a0','#ffe85e','#f7cf3c']);C.fillRect(-104,-104,208,208);
 for(let i=0;i<16;i++){const x=-100+200*h(i+1),k=Math.abs(x)/100;C.globalAlpha=.55;fil(C,`M${x-3} 60Q${x-4} ${-40*k} ${x+(h(i)-.5)*40} ${-14-74*k}Q${x+4} ${-10*k} ${x+4} 60Z`,i%2?'#e2e65a':'#cfe052')}C.globalAlpha=1;
 C.fillStyle=lgS(C,0,40,0,100,['#a8f4ee','#4fd2df','#1b9fc4']);C.fillRect(-104,42,208,66);
 pad(C,0,84,92,.22,1.2,1);
 /* 몸 */const B='M-60 24C-78 44-80 68-60 81C-42 91 42 91 60 81C80 68 78 44 60 24Z';pen(C,B,D,5);fil(C,B,lgS(C,-60,20,50,96,['#8fe04e','#4fb83a','#23802f']));inside(C,B,()=>{oval(C,0,74,44,34,'#fdffe6');soft(C,2,60,58,'74,118,36',.8,.36);soft(C,46,80,30,'120,160,70',.7);soft(C,-46,84,22,'150,180,90',.5);pen(C,'M-22 80Q-12 84-2 84M14 81Q20 81 25 79','rgba(140,160,84,.5)',1.6)});
 /* 앞다리와 앞발(발가락 넷) */both(C,()=>{const F='M50 46C67 48 70 62 58 70C53 74 50 76 48 80L34 78C36 70 42 64 40 56Z';pen(C,F,D,5);fil(C,F,lgS(C,42,46,64,78,['#b4f068','#66cc40','#2f8f34']));toes(C,40,77)});
 /* 튀어 오르는 물방울: 꼬리가 온 쪽을 가리킨다 */for(const [x,y,a] of [[-89,8,4.6],[-82,-22,2.8],[-94,30,3],[-83,47,4],[-72,60,2.6],[-95,-10,2.2],[94,26,2.6],[82,54,3.4],[72,66,2.2],[-60,-86,2]]){C.save();C.translate(x,y);C.rotate(Math.atan2(y-90,x*.7)+1.5708+3.1416);C.scale(a,a);const q='M0-2.6C.5-1.2 1.05-.5 1.05.3A1.05 1.05 0 0 1-1.05.3C-1.05-.5-.5-1.2 0-2.6Z';pen(C,q,'#0b6a94',3.4/a);fil(C,q,rg(C,-.3,-.2,.1,0,0,1.6,['#ffffff','#d2f8ff','#6fd9ec']));C.restore()}
 /* 머리: 눈두덩 둘 + 넓은 턱 */
 const H=HB;pen(C,H,D,5);both(C,()=>oval(C,38,-62,23.6,23,D));
 fil(C,H,rg(C,-26,-50,6,0,0,92,['#c6f576','#7fdb44','#48b33a','#1f7f30']));
 both(C,q=>oval(C,38,-62,21,20.6,rg(C,38-q*8,-73,2,38,-62,22,['#d4f98a','#7fdb44','#2f9836'])));
 inside(C,H,()=>{fil(C,'M-5-60L5-60L7-30L-7-30Z','rgba(240,255,170,.85)');for(const [x,y,a,b,t] of [[-22,-46,6.4,4,.3],[20,-44,5.4,3.6,-.3],[-58,-30,5,7,.4],[-68,-6,3.6,6,0],[56,-34,5.4,4,.5]])oval(C,x,y,a,b,'rgba(18,92,36,.72)',t);both(C,()=>{oval(C,65.4,-19,5.2,7.6,'rgba(18,92,36,.8)',-.1);oval(C,65.8,-19,3.2,5.2,'#c9a24a',-.1)});
  /* 젖은 살갗의 윤기 */pen(C,'M-63-36Q-56-42-48-44','rgba(255,255,240,.85)',3);pen(C,'M-70-20Q-70-27-67-31M-13-52Q-9-53.4-6-53.6','rgba(255,255,240,.7)',2.2)});
 both(C,()=>oval(C,7.5,-42,2.2,1.7,D));
 eye(C,-38,-63,15.4,4.4,1,1);eye(C,38,-63,15.4,4.4,1,1);both(C,()=>pen(C,'M24-79Q38-88 52-78','rgba(246,255,206,.8)',2.6));
 /* 아랫입술과 입속 */
 fil(C,'M-75-2C-74 38-42 64 0 64C42 64 74 38 75-2L66-6C62 32 40 50 0 50C-40 50-62 32-66-6Z',lgS(C,0,10,0,64,['#d8f58e','#f4ffc8','#c7e67a']));
 const M='M-67-5C-48-38 48-38 67-5C64 34 39 50 0 50C-39 50-64 34-67-5Z';fil(C,M,lgS(C,0,-32,0,50,['#3a0618','#6f0f2a','#a41c3c']));inside(C,M,()=>soft(C,0,-14,54,'30,0,14',.7,.6));pen(C,M,D,3.6);pen(C,'M-60-14C-42-37 42-37 60-14','rgba(226,255,160,.85)',2);
 /* 혀: 아래턱 앞쪽에 붙어 있어 입술을 넘어 밖으로 뒤집혀 나간다 */
 const T='M-38 40C-26 27 4 26 24 33C46 41 64 40 71 23C76 9 74-8 70-22C67-34 77-42 86-35C93-29 90-17 91-4C93 24 86 52 62 61C42 68 22 61 8 53C-6 46-30 50-38 40Z';pen(C,T,'#5a0a22',4.6);fil(C,T,lgS(C,-20,64,92,-24,['#d93a60','#ff7d98','#ff93a8','#ffa9b8','#ff7a96']));
 inside(C,T,()=>{soft(C,-26,46,34,'150,14,50',.55,.6);pen(C,'M4 48C30 62 66 62 80 36C86 22 85 4 82-14','rgba(180,20,64,.42)',3)});pen(C,'M2 32C24 36 44 47 62 42C74 36 79 20 79 2','rgba(255,232,238,.95)',2.8);oval(C,77,-25,2.2,4.4,'rgba(255,240,244,.95)',-.2);
 fly(C,75,-44,1.4,-.55,1);
 C.fillStyle=rg(C,0,0,80,0,0,102,['rgba(120,90,0,0)','rgba(120,90,0,.05)','rgba(80,70,0,.3)']);C.fillRect(-104,-104,208,208)}
/* 물가 조약돌: 크기·빛깔·모양이 다 다른 젖은 돌 */
function stones(C){C.strokeStyle='#17241c';C.lineWidth=15;C.beginPath();C.arc(0,0,107,0,7);C.stroke();const K=['#8f9ca8','#bdb5a4','#6d7d8c','#a89b84','#d0cdc2','#7f8c7c','#9a8f9c'];let a=.1,i=0;const J=[];
 while(a<PI2+.02){J.push(a);const w=Math.min(.13+.13*h(i+3),PI2+.1-a),q=106.6+2.6*(h(i+5)-.5),ro=8.6+2.6*h(i+8),x=cos(a+w/2)*q,y=sin(a+w/2)*q,rl=w*q/2-.5;C.save();C.translate(x,y);C.rotate(a+w/2+1.5708+(h(i)-.5)*.16);const p=new Path2D(),n=7;for(let j=0;j<=n;j++){const t=j/n*PI2,u=(j-.5)/n*PI2,k=j%n,e=.92+.16*h(i*9+k);j?p.quadraticCurveTo(cos(u)*rl*1.12,sin(u)*ro*1.12,cos(t)*rl*e,sin(t)*ro*e):p.moveTo(rl*e,0)}
  pen(C,p,'#141c1a',3);const c=K[(i*5+(i>>2))%7],b=-(a+w/2+1.5708),lx=cos(b-2.36)*rl*.5,ly=sin(b-2.36)*ro*.5;fil(C,p,c);inside(C,p,()=>{if(i%6===2){pen(C,`M${-rl} ${ro*.3}Q0 ${-ro*.2} ${rl} ${ro*.2}`,'rgba(255,255,250,.5)',2.2)}for(let j=0;j<9;j++)oval(C,(h(i*7+j)-.5)*rl*2,(h(i*5+j+40)-.5)*ro*2,.5+.6*h(j+i),.5+.5*h(j),j%2?'rgba(20,26,34,.4)':'rgba(255,255,255,.45)');
   C.fillStyle=rg(C,lx,ly,0,0,0,Math.max(rl,ro)*1.25,['rgba(255,255,255,.6)','rgba(255,255,255,.08)','rgba(10,18,36,.18)','rgba(10,18,36,.72)']);C.fillRect(-30,-30,60,60);oval(C,lx*1.05,ly*1.05,2.4,1.3,'rgba(255,255,255,.85)',b-.8)});C.restore();a+=w;i++}
 /* 돌 틈에 난 풀: 끝이 뾰족한 잎 몇 가닥 */J.forEach((t,j)=>{if(j%4!==1)return;const n=5+(j%3),x=cos(t)*102,y=sin(t)*102;for(const z of [0,1])for(let k=0;k<n;k++){const u=t+(k-(n-1)/2)*.3+(h(j*9+k)-.5)*.3,l=11+10*h(j*5+k),a=x+cos(u)*l,b=y+sin(u)*l+2,X=x+cos(t)*l*.55,Y=y+sin(t)*l*.55,nx=-sin(u)*1.5,ny=cos(u)*1.5,q=`M${x-nx} ${y-ny}Q${X-nx} ${Y-ny} ${a} ${b}Q${X+nx} ${Y+ny} ${x+nx} ${y+ny}Z`;z?fil(C,q,['#6fae35','#b2dd55','#4f8f2e'][(k+j)%3]):pen(C,q,'#13260f',2.6)}})}
/* 붓꽃: 곧게 선 꽃잎 셋, 노란 무늬가 있는 처진 꽃잎 셋 */
function iris(C,x,y,s,t){C.save();C.translate(x,y);C.rotate(t);C.scale(s,s);const K=['#1c0f4a','#4a2bb8','#7d55ea','#c4a9ff'],U='M0 2C-5-4-5.4-13 0-19C5.4-13 5-4 0 2Z',F='M0-1C-8-3-15 0-17 8C-18 15-12 18-7 14C-3 10-1 5 0-1Z',G='M-2.4 0C-8 6-8.4 15-4 19Q0 22 4 19C8.4 15 8 6 2.4 0Z';
 for(const d of [0,1]){for(const a of [-.42,.42,0]){C.save();C.rotate(a);if(d){fil(C,U,lgS(C,-4,-14,5,0,[K[3],K[2],K[1]]));pen(C,'M0 0L0-14','rgba(38,16,110,.5)',.8)}else pen(C,U,K[0],3);C.restore()}}
 for(const d of [0,1]){both(C,()=>{if(d){fil(C,F,lgS(C,-2,0,-15,14,[K[1],K[2],K[3]]));fil(C,'M-1 0C-6-1-10 1-12 5C-8 5-4 4-1 0Z','#ffe25a');pen(C,'M-3 1Q-10 4-13 11M-5 0Q-11 2-15 7','rgba(38,16,110,.55)',.8)}else pen(C,F,K[0],3)});if(d){fil(C,G,lgS(C,-5,2,5,20,[K[2],K[2],K[1]]));fil(C,'M0 1C-3 4-3.4 9 0 12C3.4 9 3 4 0 1Z','#ffe25a');pen(C,'M0 4L0 17M-2.4 6Q-5 11-4 16M2.4 6Q5 11 4 16','rgba(38,16,110,.6)',.8)}else pen(C,G,K[0],3)}C.restore()}
const blade=(C,s,w)=>{const [x,y,a,b,X,Y]=s,q=(k,o)=>`M${x-w} ${y}Q${a-w*k} ${b} ${X} ${Y}Q${a+w*k} ${b} ${x+w} ${y}Z`;pen(C,q(.8),'#0c2a12',3);fil(C,q(.8),lgS(C,x-w,y,x+w,y,['#a4dc5a','#4fa53a','#1f6a2c']));pen(C,`M${x} ${y}Q${a} ${b} ${X} ${Y}`,'rgba(14,64,24,.5)',.8)};
let S,M,t0=0;
return{c:['#2fa3ac','#c8ff3d','연두색','개구리가 입을 벌리면 누르기'],ink:['#03202b','#3c0414'],
 f(C,m){if(m===1)day(C);else if(m){S=C.canvas;night(C,1)}else{bake(C,'n',g=>night(g,0));put(C,'n');const [x,y]=way(3.1);watch(C,x,y);buzz(C,3.1)}},
 foul:1,ly:[0,0,.6],
 live(C,T,m){if(m!==M){M=m;t0=T}if(m===1)return;const t=T-t0,a=C.globalAlpha,k=m?1.01:1.012+.012*sin(T*2.1);C.globalAlpha=1;C.scale(k,k);
  if(!m){put(C,'n');watch(C,...way(T));buzz(C,T);return}
  /* 파리는 달아나고, 눈을 가늘게 뜨며 눈동자가 옆으로 온다 */C.drawImage(S,-150,-150,300,300);const e=Math.min(1,t/.24),u=e*e*(3-2*e),v=Math.min(1,Math.max(0,(t-.12)/.3)),w=v*v*(3-2*v),go=t=>[22+66*t+12*sin(t*9),-84-22*t*t+7*cos(t*9)];
  for(const q of [-1,1])pup(C,q*38,-49,15.4,3+3.6*w,-3+4.6*w,0,()=>lids(C,q*38,-49,15.4,q,[-4+5*u,-4-3.4*u,11-8*u],[16-8.4*u,16-9.6*u,-3*u]));
  if(t<1.4){dots(C,Math.min(t,1.1),t=>go(t<0?0:t),12);const [x,y]=go(t);fly(C,x,y,1.15,-.3,0,1,.3*sin(T*40))}
  /* 게임이 주황으로 깜빡이는 박자에 맞춰 살짝 물든다 */if(a<1){C.globalAlpha=.26;C.fillStyle='#5a2410';C.fillRect(-104,-104,208,208)}},r:stones,
 p(C){for(const [s,w] of [[[-84,98,-128,50,-131,-36],3.4],[[-78,102,-134,74,-142,8],3.2],[[-90,94,-118,30,-112,-28],2.6],[[-70,104,-116,98,-140,52],2.8],[[88,96,122,60,126,2],3],[[80,102,124,86,138,38],2.8]])blade(C,s,w);
  for(const [w,c] of [[4.4,'#0c2a12'],[2,'#5fae3c']])pen(C,'M-82 98Q-112 66-119 16M-74 102Q-100 88-108 64M84 98Q104 84 112 58',c,w);iris(C,-119,2,1.12,-.12);iris(C,-106,54,.92,.16);iris(C,113,46,1,.1);
  for(const [x,y,a,b,t,c] of [[-77,96,14,9.6,.6,'#93a0ac'],[-92,86,8,6,.9,'#c4bcab'],[83,95,13,9,-.7,'#a89b84']]){oval(C,x,y,a+1.8,b+1.8,'#141c1a',t);oval(C,x,y,a,b,c,t);C.save();C.beginPath();C.ellipse(x,y,a,b,t,0,7);C.clip();C.fillStyle=rg(C,x-a*.4,y-b*.5,0,x,y,a*1.2,['rgba(255,255,255,.65)','rgba(255,255,255,.08)','rgba(10,18,36,.18)','rgba(10,18,36,.75)']);C.fillRect(x-20,y-20,40,40);C.restore();oval(C,x-a*.42,y-b*.5,2.6,1.4,'rgba(255,255,255,.85)',-.5)}}}};
