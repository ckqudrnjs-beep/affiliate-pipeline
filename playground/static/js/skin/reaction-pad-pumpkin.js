/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 반응속도 신호등 '호박등'(2027-10-18): 기다림 = 초승달 아래 불 꺼져 잠든 호박(숨을 쉬고 줄기 잎이 살랑), 지금! = 속에서 불이 확 켜져 눈·입·뚜껑 틈으로 빛이 쏟아지는 웃는 얼굴, 너무 일찍 = 한쪽 눈만 번쩍 뜨고 입을 삐죽(뚜껑 한쪽이 들썩, 불은 안 켜진다). 테는 꼬인 호박 덩굴
// 불빛은 도는 바닥 그림(f)이고 껍질(o)은 구멍을 진짜로 뚫어 두었다 → f 가 도는 동안 구멍 속이 일렁인다
(window.NRS=window.NRS||{})['reaction-pad-pumpkin']=A=>{
const {lgS}=A,PI2=6.28319,cos=Math.cos,sin=Math.sin;
const h=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)}; // 늘 같은 난수
const rg=(C,x,y,r,X,Y,R,q)=>{const g=C.createRadialGradient(x,y,r,X,Y,R);q.forEach((v,i)=>g.addColorStop(i/(q.length-1),v));return g};
const P=s=>s.big?new Path2D(s):s,fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.lineCap=C.lineJoin='round';C.stroke(P(s))};
const inside=(C,s,f)=>{C.save();C.clip(P(s));f();C.restore()};
const oval=(C,x,y,a,b,c,t)=>{C.fillStyle=c;C.beginPath();C.ellipse(x,y,a,b,t||0,0,7);C.fill()};
const soft=(C,x,y,r,c,a,k=1)=>{C.save();C.translate(x,y);C.scale(1,k);C.globalAlpha=a;C.fillStyle=rg(C,0,0,0,0,0,r,[`rgba(${c},1)`,`rgba(${c},.45)`,`rgba(${c},0)`]);C.fillRect(-r,-r,r*2,r*2);C.restore()};
const at=(C,x,y,s,t,f)=>{C.save();C.translate(x,y);C.rotate(t);C.scale(s,s);f();C.restore()};
/* 층 그림: 등 크기에 맞춰 한 번 굽고 매 장면에는 찍기만 한다 */
const L={},bake=(C,n,f)=>{const s=C.getTransform().a,c=document.createElement('canvas');c.width=c.height=Math.ceil(208*s);const g=c.getContext('2d');g.scale(s,s);g.translate(104,104);f(g);L[n]=[c,c.width/s]},put=(C,n,x=-104,y=-104,w=0,e=0)=>{const [c,q]=L[n],k=c.width/q;w?C.drawImage(c,(x+104)*k,(y+104)*k,w*k,e*k,x,y,w,e):C.drawImage(c,x,y,q,q)}; // 네모(x, y, w, e)를 주면 그 자리만
/* 골: [가운데 x, 반너비, 반높이, 가운데 y] 뒤·바깥 → 가운데 차례로 겹친다 */
const LB=[[-19,24,30,-38],[21,24,30,-38],[-76,17,46,8],[76,17,46,8],[-60,24,61,7],[61,24,61,7],[-34,28,69,6],[36,28,69,6],[1,28,73,6]];
const lobe=([x,a,b,y])=>{const p=new Path2D();p.moveTo(x*.72,y-b);p.bezierCurveTo(x+a*.75,y-b*1.02,x+a*1.06,y-b*.4,x+a,y+b*.08);p.bezierCurveTo(x+a*.98,y+b*.78,x*.92+a*.72,y+b,x*.9,y+b);p.bezierCurveTo(x*.92-a*.72,y+b,x-a*.98,y+b*.78,x-a,y+b*.08);p.bezierCurveTo(x-a*1.06,y-b*.4,x-a*.75,y-b*1.02,x*.72,y-b);p.closePath();return p};
/* 구멍: 잘 때는 감은 눈과 다문 입, 켜지면 활짝 웃는 반달눈과 뭉툭한 이가 난 큰 입 */
const EY='M-57-19C-58-36-49-47.5-37.5-47.5C-26-47.5-17-36-18-19C-22-27.5-29-31-37.5-31C-46-31-53-27.5-57-19Z',MO='M-60 23C-42 34-27 38-20 39.2L-19 49L-6 50L-5 40.6C2 41 10 40.6 14 40L15 50L27 48L27 37C40 34 50 29 60 22C59 45 46 60 24 66L22 57L9 59L8 69C-26 71-55 53-60 23Z';
const EZ='M-55-36C-47-25-29-25-21-36C-23-24-30-18-38-18C-46-18-53-24-55-36Z',MZ='M-17 1C-8 9 10 9 19 0C14 15-11 17-17 1Z';
/* 들켰을 때: 번쩍 뜬 오른쪽 눈, 삐죽 내민 입 */
const EO='M18-37C26-44 47-51 57-48C63-35 56-15 39-15C23-15 15-25 18-37Z',MP='M-22 14C-14 1 8-5 25 3C30 6 29 12 23 11C10 7-4 9-13 19C-18 23-25 20-22 14Z';
const holes=m=>{const p=new Path2D(),e=new Path2D(m===1?EY:EZ);p.addPath(e);if(m<2)p.addPath(e,new DOMMatrix([-1,0,0,1,2,0]));p.addPath(new Path2D([MZ,MO,MP][m]));return p};
const LID='M-43-58L-35-53L-27-57L-18-50.6L-9-55L0-49.6L9-55L18-50.4L27-57L36-52.6L44-58';
/* 떨어진 잎: 단풍과 은행 */
const ML='M0 9L.6 3.4L5 4.8L4.4 2.4L9.4-1.2L7.8-2.4L9-6.4L5.4-5.4L4.6-7L2.4-4.4L3-10L1-8.8L0-12L-1-8.8L-3-10L-2.4-4.4L-4.6-7L-5.4-5.4L-9-6.4L-7.8-2.4L-9.4-1.2L-4.4 2.4L-5 4.8L-.6 3.4Z',GK='M0 10C-.8 6-1.4 3-2 1C-5-1-9-3-11-6C-8-10-4-11-1-10.4L0-7L1-10.4C5-11 8-10 11-6C9-3 5-1 2 1C1.4 3 .8 6 0 10Z';
const fall=(C,m)=>{const K=m?[['#ff8a5a','#e2341c'],['#fff08a','#f7b71c'],['#ffb060','#ef6a14']]:[['#6d3c58','#3c2040'],['#7d6a6a','#4a3c50'],['#74485a','#42264a']];[[-84,64,.8,.6,1],[-66,79,1.05,-.5,0],[-44,88,.95,.9,1],[-20,93,.9,-.3,2],[7,91,1,.4,1],[33,92,.95,-1,0],[56,84,1.05,.7,1],[76,72,.95,-.6,2],[88,57,.7,.3,1]].forEach(([x,y,s,t,k])=>at(C,x,y,s,t,()=>{const L=k===1?GK:ML;pen(C,L,m?'#5e1c04':'#0a0618',3.4);fil(C,L,lgS(C,-6,-9,6,8,K[k]));pen(C,k===1?'M0 6L0-5M-1 0L-7-6M1 0L7-6':'M0 6L0-8M0 1L6-3M0 1L-6-3',m?'rgba(120,40,0,.5)':'rgba(10,6,24,.5)',.8)}))};
const DK=m=>m?'#5c1a02':'#0b0618';
function body(C,m){const K=m?['#ffd585','#ffa42c','#f67c13','#cf4c0b','#84260a']:['#c892aa','#8a546c','#55335a','#301e46','#170e2c'],D=DK(m);
 for(const l of LB)pen(C,lobe(l),D,5);
 LB.forEach((l,i)=>{const [x,a,b,y]=l,p=lobe(l);fil(C,p,rg(C,x-a*.32,y-b*.5,2,x+a*.1,y+b*.06,b*1.04,K));inside(C,p,()=>{C.fillStyle=lgS(C,x-a,0,x+a,0,[K[4]+'c0',K[3]+'30',K[1]+'00',K[2]+'10',K[4]+'d8']);C.fillRect(x-a-3,y-b-3,a*2+6,b*2+6);
   /* 껍질 결과 점 */for(let j=0;j<5;j++){const t=-.7+j*.34+.1*h(i*5+j),k=.94-.1*Math.abs(t);pen(C,`M${x*.8+a*t*.5} ${y-b*.9}Q${x+a*t*1.35} ${y+b*.05*h(j+i)} ${x*.88+a*t*.6} ${y+b*k}`,j%2?K[0]+'38':K[4]+'30',.9+h(i+j*3))}
   for(let j=0;j<16;j++)oval(C,x+a*(h(i*17+j)*1.8-.9),y+b*(h(i*13+j+30)*1.8-.9),.5+.8*h(j+i),.5+.6*h(j*3+i),K[0]+(m?'88':'55'))});
  if(i>3)soft(C,x-a*.3,y-b*.62,15,m?'255,250,214':'214,204,255',m?.75:x<0?.6:.34,1.5)});
 /* 아래 그늘 */C.globalCompositeOperation='source-atop';C.fillStyle=lgS(C,0,20,0,82,m?['rgba(140,30,0,0)','rgba(140,30,0,.08)','rgba(120,24,0,.5)']:['rgba(8,4,24,0)','rgba(8,4,24,.25)','rgba(8,4,24,.8)']);C.fillRect(-104,10,208,90);C.globalCompositeOperation='source-over';
 }
/* 뚜껑 자른 금 */
const cut=(C,m)=>{pen(C,LID,m?'#8f2a08':'#0b0618',4.4);if(m){pen(C,LID,'#ffb52e',3);pen(C,LID,'#fffbd6',1.5)}else{C.save();C.translate(0,1.5);pen(C,LID,'rgba(206,180,220,.35)',1);C.restore()}};
const stalk=(C,m)=>{const D=DK(m),S='M-13-60C-9-64-8-70-9-78C-10-86-4-93 4-97L14-91C9-86 7-79 9-71C10-65 13-62 18-59C12-57 8-60 5-56C2-59-2-59-4-55C-6-59-9-58-13-60Z';pen(C,S,D,4.4);fil(C,S,lgS(C,-10,-70,12,-66,m?['#d3dc74','#8ea23c','#4a5e1e']:['#6c6f86','#3f4460','#1f2038']));pen(C,'M-4-60Q-1-68-2-78Q-2-86 6-92M6-60Q3-68 4-78Q5-85 10-90',m?'rgba(50,60,14,.7)':'rgba(10,8,26,.7)',1.5);oval(C,8.6,-94,5.6,2.8,m?'#e9dea2':'#77799a',.55)};
/* 얼굴 구멍: 새어 나온 빛 → 자른 단면 → 속을 뚫는다 */
const face=(C,O,m)=>{const D=DK(m);if(m){C.save();C.shadowColor='rgba(255,240,140,1)';C.shadowBlur=9*C.getTransform().a;fil(C,O,'#ffd45a');C.restore()}
 pen(C,O,D,m?4.6:4);fil(C,O,m?lgS(C,0,-46,0,70,['#f98a1a','#ffd45a','#f07a10','#ffc23e']):lgS(C,0,-34,0,58,['#5a3a58','#3c2848']));inside(C,O,()=>{C.globalCompositeOperation='destination-out';C.translate(-1.2,m?-3.4:-2);fil(C,O,'#000')});
 /* 구멍 안의 불빛(뚫린 자리에만): 촛불이 있는 아래 가운데가 가장 희다. 반투명이라 도는 f 가 비쳐 일렁인다 */if(m){C.globalCompositeOperation='destination-over';at(C,1,60,1,0,()=>{C.scale(1.5,1);C.fillStyle=rg(C,0,0,2,0,0,46,['#ffffff','rgba(255,253,214,.96)','rgba(255,240,140,.8)','rgba(255,206,60,.35)']);C.fillRect(-44,-40,88,54)});for(const x of [-37.5,39.5]){C.fillStyle=rg(C,x,-28,1,x,-34,24,['rgba(255,255,238,.95)','rgba(255,247,170,.85)','rgba(255,214,70,.4)']);C.fillRect(x-24,-52,48,36)}C.globalCompositeOperation='source-over'}};
const LF='M0 7C3 11 9 12 12 8C16 7 17 2 14 0C18-3 17-9 13-10C12-15 7-16 5-13C4-17 1-20 0-20C-1-20-4-17-5-13C-7-16-12-15-13-10C-17-9-18-3-14 0C-17 2-16 7-12 8C-9 12-3 11 0 7Z';
/* 호박잎: 다섯 갈래로 넓고 잎맥이 희다 */
const leaf=(C,x,y,s,t,q)=>at(C,x,y,s,t,()=>{pen(C,LF,q[4]||'#142408',4.6/s);fil(C,LF,rg(C,-5,-9,1,0,-4,19,q));inside(C,LF,()=>{for(let i=0;i<18;i++)oval(C,-15+30*h(i+s),-18+28*h(i*3+s),.6+h(i),.5+.6*h(i+2),'rgba(255,255,220,.2)');fil(C,'M0 7L20 10L20-20L0-20Z','rgba(20,40,0,.2)')});pen(C,'M0 6L0-16M0 3Q-6 2-11 5M0 3Q6 2 11 5M0 0Q-6-3-12-5M0 0Q6-3 12-5M0-4Q-4-8-7-12M0-4Q4-8 7-12','rgba(244,255,206,.72)',1)});
const curl=(C,s,w)=>{pen(C,s,'#142408',w+2.6);pen(C,s,'#8fb84a',w)};
/* 초승달: 오른쪽 아래가 빛난다 */
const moon=(C,x,y,R)=>{soft(C,x,y,R*2.7,'255,238,186',.5);const r=R*.88,d=R*.46,t=-2.5,a=Math.acos((d*d+R*R-r*r)/(2*d*R)),dx=cos(t)*d,dy=sin(t)*d,q=k=>Math.atan2(sin(t+k*a)*R-dy,cos(t+k*a)*R-dx);oval(C,x,y,R,R,'rgba(214,206,255,.1)');C.fillStyle=lgS(C,x-R*.4,y-R*.6,x+R*.7,y+R*.7,['#fff3c4','#fffbe6','#f3d88c']);C.beginPath();C.arc(x,y,R,t+a,t-a+PI2);C.arc(x+dx,y+dy,r,q(-1),q(1),true);C.fill()};
/* 꼭지에 달린 잎: (0,0) 이 꼭지에 붙는 자리 */
const sway=(C,m)=>{const Q=m?['#d6ea7c','#8dbb42','#527f2c','#2c5418']:['#c4d8ac','#87a884','#527a6c','#2a4a4e','#0b0618'];for(const [w,c] of [[4.8,DK(m)],[2.4,m?'#8fb84a':'#7f9f88']]){pen(C,'M0 0Q8-10 21-6',c,w);pen(C,'M2-1Q6 8 14 7Q20 5 17 1Q13-2 12 2',c,w*.72)}leaf(C,31,-3,.86,1.6,Q)};
/* 두 줄기가 번갈아 위로 올라오며 꼬인 덩굴 */
function vine(C){C.strokeStyle='#121a08';C.lineWidth=15;C.beginPath();C.arc(0,0,107.4,0,7);C.stroke();
 const wav=(k,i0,i1,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.beginPath();for(let i=i0;i<=i1;i++){const a=i/240*PI2,r=107.4+4.4*sin(a*10+k*3.1416)+.8*sin(a*3);C.lineTo(cos(a)*r,sin(a)*r)}C.stroke()},one=(k,a,b)=>{const w=k?6.4:8.4;wav(k,a,b,'#141d08',w+3.2);wav(k,a-1,b+1,k?'#7a6632':'#567f2a',w);wav(k,a-1,b+1,k?'#a89350':'#7fae3e',w*.62);wav(k,a-1,b+1,k?'#d2bf80':'#c2e27a',w*.2)};
 C.lineCap='butt';C.lineJoin='round';one(0,0,242);one(1,0,242);for(let n=0;n<10;n++)one(0,n*24-5,n*24+5);
 C.globalCompositeOperation='source-atop';C.fillStyle=lgS(C,-86,-86,86,86,['rgba(250,255,190,.34)','rgba(250,255,190,0)','rgba(20,14,40,.14)','rgba(20,8,40,.5)']);C.fillRect(-150,-150,300,300);C.globalCompositeOperation='source-over'}
/* 아기 호박 */
const mini=(C,x,y,s)=>at(C,x,y,s,0,()=>{const L=[[-11,7,10],[11,7,10],[-6,8,11.6],[6,8,11.6],[0,7,12.4]];for(const [a,b,c] of L)oval(C,a,0,b+2,c+2,'#4a1802');for(const [a,b,c] of L)oval(C,a,0,b,c,rg(C,a-2,-6,.5,a,1,12.5,['#ffd27a','#fb9a2c','#dc6410','#97380a']));pen(C,'M0-11Q-1-15 3-18','#22300a',5);pen(C,'M0-11Q-1-15 3-18','#8a9a40',2.6)});
/* 둘레 덩굴의 큰 잎 둘 [자리, 크기, 누운 각]: 기다리는 동안 꼭지를 축으로 3도쯤 천천히 흔들린다. 둘레 그림(p)은 한 장으로 구워 두고 쓰므로 그 장에서 잎 둘레(반폭 32)만 밑그림 → 잎 → 앞그림 차례로 다시 찍고, 0.2도 넘게 움직였을 때만 찍는다(끝이 0.15px 움직이는 만큼이라 끊겨 보이지 않는다) */
const JL=[[-98,70,1.5,-.85],[104,52,1.2,1.05]],GR=['#c3e06a','#7fb03c','#4a7f2a','#2a5418'];let J=[],PC;
const cv=(w,f)=>{const c=document.createElement('canvas');c.width=c.height=w;f(c.getContext('2d'));return c};
const rock=t=>J.forEach((q,i)=>{const a=Math.min(1,t*.8)*(.05*sin(t*1.3+i*2.4)+.014*sin(t*3.1+i));if(Math.abs(a-q.a)<.004)return;q.a=a;PC.save();PC.setTransform(1,0,0,1,q.X,q.Y);PC.clearRect(0,0,q.N,q.N);PC.drawImage(q.u,0,0);PC.translate(q.x,q.y);PC.rotate(a);PC.drawImage(q.l,-q.r,-q.r,q.r*2,q.r*2);PC.setTransform(1,0,0,1,q.X,q.Y);PC.drawImage(q.o,0,0);PC.restore()});
let S,M,t0=0;
return{c:['#7468dc','#ffa02a','주황색','호박에 불이 켜지면 누르기'],ink:['#140a2a','#5a1a00'],spin:1,
 f(C,m){if(m===2)return;if(!m){S=C.canvas;C.fillStyle=rg(C,0,0,40,0,0,104,['#0a0618','#0c0820','#1d1a4c','#2f2d74']);C.fillRect(-104,-104,208,208);for(let i=0;i<46;i++){const a=i/46*PI2+.1*h(i),r=74+28*h(i+70),s=.45+.9*h(i+7)**2;C.globalAlpha=.4+.6*h(i+4);oval(C,cos(a)*r,sin(a)*r,s,s,i%4?'#dfe2ff':'#ffe9b8')}C.globalAlpha=1;return}
  C.fillStyle=rg(C,0,0,4,0,0,104,['#ffe976','#ffd23e','#ffbe34','#ffd860','#ffd052','#ff9f2c']);C.fillRect(-104,-104,208,208);
  /* 어룽거리는 불빛과, 호박 뒤로 새는 빛줄기 */for(let i=0;i<8;i++){const a=i*.785+.3*h(i),r=36+22*h(i+5);soft(C,cos(a)*r,sin(a)*r,22+12*h(i+2),i%2?'255,255,232':'255,130,20',i%2?1:.7)}
  for(let i=0;i<15;i++){const a=i*.41888+.16*h(i),w=.09+.1*h(i+4);C.fillStyle=rg(C,0,0,66,0,0,106,['rgba(255,255,240,0)','rgba(255,255,240,.85)','rgba(255,246,190,.25)']);C.beginPath();C.moveTo(cos(a)*60,sin(a)*60);C.arc(0,0,108,a-w*.7,a+w*.7);C.fill()}},
 /* 층: b 달과 땅 · q 몸 · g 자는 호박 · l 줄기 잎 · n 낙엽과 유리 그늘 · h/k 들킨 호박의 몸과 뚜껑 · y 번쩍 뜬 눈. 기다리는 동안에는 live 가 같은 층을 다시 쌓는다 */
 o(C,m){const back=C=>{if(!m)moon(C,-34,-77.5,11);fil(C,'M-104 66Q-50 76 0 75Q50 76 104 64L104 104L-104 104Z',lgS(C,0,66,0,102,m?['#f0913a','#a8441a','#6a240c']:['#2b2452','#171232','#0a0718']));oval(C,0,79,76,7,m?'rgba(90,24,0,.55)':'rgba(4,2,14,.7)')},
   front=C=>{fall(C,m);C.fillStyle=rg(C,0,0,82,0,0,102,m?['rgba(170,60,0,0)','rgba(170,60,0,.04)','rgba(150,40,0,.4)']:['rgba(6,3,24,0)','rgba(6,3,24,.12)','rgba(6,3,24,.62)']);C.fillRect(-104,-104,208,208)};
  if(m){back(C);body(C,1);cut(C,1);stalk(C,1);face(C,holes(1),1);at(C,9,-68,1,-.06,()=>sway(C,1));front(C);return}
  bake(C,'b',back);bake(C,'q',g=>body(g,0));bake(C,'g',g=>{put(g,'q');cut(g,0);stalk(g,0);face(g,holes(0),0)});bake(C,'l',g=>sway(g,0));bake(C,'n',front);
  const E=LID.slice(1);bake(C,'h',g=>{oval(g,0,-57,46,9,DK(0));oval(g,0,-57,43,6.6,'#241636');inside(g,'M-104-59L'+E+'L104-59V104H-104Z',()=>put(g,'q'));pen(g,LID,DK(0),4);g.translate(0,1.6);pen(g,LID,'rgba(226,196,226,.6)',1.3);g.translate(0,-1.6);face(g,holes(2),0)});
  bake(C,'k',g=>{const V='M-46-61L'+E+'L46-61L40-104H-40Z';inside(g,V,()=>put(g,'q'));pen(g,'M-46-61L'+E+'L46-61',DK(0),4.2);stalk(g,0)});
  bake(C,'y',g=>{pen(g,EO,DK(0),4.6);fil(g,EO,'#6b4260');inside(g,EO,()=>{g.translate(-1.4,-2.2);fil(g,EO,'#160c22');oval(g,39,-32,17.5,16.5,rg(g,33,-39,2,38,-32,18,['#fffdf0','#fbeebc','#d3b26c','#7c5a4c']))})});
  put(C,'b');put(C,'g');at(C,9,-68,1,0,()=>put(C,'l'));put(C,'n')},
 foul:1,ly:[.5,0,.55],
 live(C,T,m){if(m!==M){M=m;t0=T}if(m===1)return;const t=T-t0,a=C.globalAlpha;C.globalAlpha=1;C.save();C.rotate(T*.12);C.drawImage(S,-150,-150,300,300);C.restore();put(C,'b',-66,-104,64,58);put(C,'b',-104,62,208,42);
  if(!m){/* 새근새근 숨쉬기 + 줄기 잎 살랑 + 둘레 잎 둘 */rock(t);const z=sin(T*1.7);C.save();C.translate(0,78);C.scale(1+.006*z,1-.013*z);C.translate(0,-78);put(C,'g');at(C,9,-68,1,.13*sin(T*1.5)+.05*sin(T*2.7),()=>put(C,'l',-6,-24,60,42));C.restore()}
  else{/* 화들짝: 살짝 뛰며 뚜껑이 들썩, 오른쪽 눈이 번쩍 */const j=t<.26?-6*sin(t/.26*3.1416):0,k=Math.exp(-6*t),e=Math.min(1,.4+t*5);C.save();C.translate(0,j);put(C,'h');
   C.save();C.translate(38,-32);C.scale(1,e);C.translate(-38,32);put(C,'y');const X=36+3.4*sin(T*2.3);oval(C,X,-31,6,7.2,'#1a0c1c');oval(C,X-2.2,-34,2.1,2.4,'#fff');C.restore();
   /* 왼쪽 끝을 축으로 뚜껑이 빼꼼 */at(C,-43,-58,1,-.1-.08*k*cos(t*15),()=>{C.translate(43,58);put(C,'k');at(C,9,-68,1,-.06-.3*k*cos(t*11),()=>put(C,'l'))});C.restore()}
  put(C,'n');/* 게임이 주황으로 깜빡이는 박자에 맞춰 살짝 물든다 */if(a<1){C.globalAlpha=.26;C.fillStyle='#5a2410';C.fillRect(-104,-104,208,208)}},
 r:vine,
 p(C){curl(C,'M-84-68C-104-84-122-82-120-70C-118-60-104-64-108-72',2.2);curl(C,'M92-58C108-74 126-72 126-58C126-48 112-48 114-57',2);curl(C,'M112 6C128 4 136 14 130 22C124 28 116 20 123 16',2);
  const Y=['#ffe28a','#e2b23c','#a8842a','#64561c'],last=C=>{leaf(C,-73,98,.92,-2.5,GR);leaf(C,69,97,.86,2.3,Y);leaf(C,-88,-78,.8,-.5,GR);leaf(C,96,-64,.92,.7,Y);mini(C,100,84,1.15)},{a:s,e,f}=C.getTransform();leaf(C,-112,34,1.02,-1.2,Y);PC=C;
  /* u 밑그림 · l 꼭지를 가운데 둔 잎(반지름 r) · o 앞그림 */
  J=JL.map(([x,y,z,t])=>{const N=Math.ceil(64*s),X=Math.round(e+(x-32)*s),Y=Math.round(f+(y-32)*s),bx=x-sin(t)*7*z,by=y+cos(t)*7*z,r=29*z;return{a:0,N,X,Y,x:e+bx*s-X,y:f+by*s-Y,r:r*s,u:cv(N,g=>g.drawImage(C.canvas,-X,-Y)),o:cv(N,g=>{g.setTransform(s,0,0,s,e-X,f-Y);last(g)}),l:cv(Math.ceil(r*4*s),g=>{g.scale(g.canvas.width/r/2,g.canvas.width/r/2);g.translate(r-bx,r-by);leaf(g,x,y,z,t,GR)})}});
  for(const q of JL)leaf(C,...q,GR);last(C)}}};