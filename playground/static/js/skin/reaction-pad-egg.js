/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 반응속도 신호등 '알에서 병아리'(2027-03-08): 기다림 = 별밤 둥지 속 금 간 알(깨진 구멍으로 병아리가 내다봄), 지금! = 아침 햇살에 껍데기를 깨고 튀어나온 병아리, 너무 일찍 = 껍데기 뚜껑을 뒤집어쓰고 눈만 동그랗게. 테는 새끼줄과 개나리
(window.NRS=window.NRS||{})['reaction-pad-egg']=A=>{
const {lgS}=A,PI2=6.28319,cos=Math.cos,sin=Math.sin;
const h=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)}; // 늘 같은 난수
const rg=(C,x,y,r,X,Y,R,q)=>{const g=C.createRadialGradient(x,y,r,X,Y,R);q.forEach((v,i)=>g.addColorStop(i/(q.length-1),v));return g};
const P=s=>s.big?new Path2D(s):s,fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.lineCap=C.lineJoin='round';C.stroke(P(s))};
const inside=(C,s,f)=>{C.save();C.clip(P(s));f();C.restore()};
const oval=(C,x,y,a,b,c,t)=>{C.fillStyle=c;C.beginPath();C.ellipse(x,y,a,b,t||0,0,7);C.fill()};
const soft=(C,x,y,r,c,a)=>{C.globalAlpha=a;C.fillStyle=rg(C,x,y,0,x,y,r,[`rgba(${c},1)`,`rgba(${c},.45)`,`rgba(${c},0)`]);C.fillRect(x-r,y-r,r*2,r*2);C.globalAlpha=1};
/* 층 그림: 등 크기에 맞춰 한 번 굽고(o 가 불릴 때) 매 장면에는 찍기만 한다. h = 반너비 */
const L={},bake=(C,n,h,f)=>{const s=C.getTransform().a,c=document.createElement('canvas');c.width=c.height=Math.ceil(h*2*s);const g=c.getContext('2d');g.scale(s,s);g.translate(h,h);f(g);L[n]=[c,h,c.width/s]},put=(C,n)=>C.drawImage(L[n][0],-L[n][1],-L[n][1],L[n][2],L[n][2]);
/* 달걀: 위가 뾰족하다. 아래 반은 병아리가 나온 뒤의 껍데기 */
const EGG=P('M0-74C28-74 55-28 55 10C55 48 32 74 0 74C-32 74-55 48-55 10C-55-28-28-74 0-74Z');
const speck=(C,c)=>{for(let i=0;i<52;i++){const a=h(i)*PI2,r=Math.sqrt(h(i+50));C.globalAlpha=.3+.5*h(i+9);oval(C,cos(a)*r*52,6+sin(a)*r*64,.6+2.4*h(i+20)*h(i+31),.5+1.6*h(i+40)*h(i+3),c,h(i)*3)}C.globalAlpha=1};
/* 둥지: 지푸라기를 한 올씩. m 0 밤, 1 아침 */
const NS=[['#0d0926','#262047','#443a6c','#7168a0','#b0a8d8'],['#4a2408','#8a4f18','#c98a34','#efbd5e','#fff0bb']];
const straw=(C,x,y,a,l,w,c,b)=>{const dx=cos(a)*l/2,dy=sin(a)*l/2;C.strokeStyle=c;C.lineWidth=w;C.beginPath();C.moveTo(x-dx,y-dy);C.quadraticCurveTo(x-dy*b,y+dx*b,x+dx,y+dy);C.stroke()};
const nestBack=(C,m)=>{const K=NS[m];C.lineCap='round';fil(C,'M-104 45Q0 21 104 45L104 104L-104 104Z',lgS(C,0,30,0,78,[K[1],K[0]]));for(let i=0;i<64;i++){const x=-98+196*h(i+3),u=h(i+77),y=35+9*(x/98)**2+u*17;straw(C,x,y,x/98*.25+(h(i+5)-.5)*.8,22+28*h(i+8),1.4+1.4*h(i+2),K[u<.3?3:u<.65?2:1],(h(i+4)-.5)*.3)}};
const nestFront=(C,m)=>{const K=NS[m],top=x=>63-19*(x/100)**2;C.lineCap='round';fil(C,'M-104 43Q0 83 104 43L104 104L-104 104Z',lgS(C,0,50,0,100,[K[2],K[1],K[0]]));
 for(let i=0;i<200;i++){const x=-102+204*h(i+1.5),u=1-i/200,y=top(x)+1+u*(98-top(x)),v=u+h(i+6)*.4-.17,w=1.4+1.8*h(i+12),a=-x/100*.36+(h(i+15)-.5)*(.45+u*.6),l=20+36*h(i+18),b=(h(i+23)-.5)*.36;straw(C,x,y+.9,a,l,w+1.1,K[0],b);straw(C,x,y,a,l,w,K[v<.2?4:v<.45?3:v<.75?2:1],b)}
 /* 위로 삐져나온 올 몇 */for(const [x,a,l,c] of [[-88,-2.3,20,3],[-80,-1.9,13,4],[-66,-.7,17,3],[-41,-2.6,15,4],[-29,-.5,18,3],[37,-2.5,19,4],[49,-.6,14,3],[71,-2.3,16,3],[78,-1.1,19,4],[92,-.8,17,3]])for(const [w,k] of [[2.6,0],[1.5,c]])straw(C,x+cos(a)*l*.3,top(x)+sin(a)*l*.3+2,a,l,w,K[k],.22)};
/* 솜털 둘레: 길이와 간격이 제각각인 잔털이 아래로 눕는다 */
const fluff=(X,Y,a,b,n,L,s)=>{const p=new Path2D(),at=(t,k)=>[X+cos(t)*(a+k),Y+sin(t)*(b+k)],T=i=>(i+(i%n?(h(i*7+s)-.5)*.9:0))/n*PI2;p.moveTo(...at(0,0));for(let i=0;i<n;i++){const t=T(i),u=T(i+1),k=L*(.2+1.05*h(i*3+s)**1.3),d=cos(t)>0?.68:.32,q=t+(u-t)*d;p.quadraticCurveTo(...at(t+(q-t)*.4,k*.75),...at(q,k));p.quadraticCurveTo(...at(q+(u-q)*.6,k*.25),...at(u,0))}p.closePath();return p};
const HD=fluff(0,-50,35.5,33,31,6,2),BD=fluff(0,21,46,48,37,5,3),D='#5a2a08';
const WG='M24 6C36-18 54-34 73-41Q83-42 79-30Q85-25 75-17Q78-9 65-4Q65 6 52 10Q48 18 34 22Z';
const ZG='M-56 27L-45 41L-34 25L-20 43L-7 29L9 45L22 28L35 42L46 27L56 32',SH=P(ZG+'C57 56 32 74 0 74C-32 74-56 56-56 27Z');
/* 껍데기 조각: 크기·모양이 다 다르다. 겉(살구색, 볼록)이 보이는 것과 속(흰색, 오목)이 보이는 것. 오른쪽 아래로 두께가 비친다 [모양, 속?, 멈추는 자리 x y, 도는 각] */
const CP=[['M-17 4L-14-9L-5-15L2-10.5L12-13L18-2L10 3L8 13L-1 8.5L-10 13Z',0,-45,-68,-.35],['M-12-4L-6-10L1-8.6L7-12L13-3L11 5L4 4L-1 10L-9 6Z',1,74,-55,.4],['M-13 1.4L-9-4L-1-5.6L8-4L13 1L6 1.6L2 5L-6 3Z',0,-85,9,-1.15],['M-9 2L-6-5L0-3L5-7L9-1L4 1.6L3 7L-3 4Z',1,85,30,.5],['M-3.8 1L-1.4-2.4L.6-1.6L3.4-3L3 1.6L-.6 3.2Z',0,56,-84,.4],['M-2.8 2L-3-1.6L.4-3L3.6.6Z',0,-90,-24,1.4]];
const chip=(C,[q,m])=>{pen(C,q,D,3.8);fil(C,q,m?'#d9a878':'#fffaf0');inside(C,q,()=>{C.translate(-1.3,-1.7);fil(C,q,m?rg(C,3,4,1,0,0,16,['#fffdf6','#fbeedd','#d8b9a0']):rg(C,-5,-8,1,0,0,19,['#fff6e6','#f6d3a8','#c98852']));if(!m)for(const [a,b,r] of [[-7,-4,1.1],[3,-6,.8],[8,-1,1],[-2,2,.9],[1,-9,.7],[-9,4,.8]])oval(C,a,b,r,r*.8,'rgba(150,84,40,.7)')})};
/* 병아리: 오른쪽 위로 튀어 오르며 고개를 갸웃. 몸과 머리를 따로 기울인다 */
const lean=(C,x,y,t,f)=>{C.save();C.translate(x,y);C.rotate(t);f();C.restore()};
function chick(C){const wing=q=>{C.save();C.scale(q,1);pen(C,WG,D,5);fil(C,WG,lgS(C,50,-30,58,16,['#ffee8e','#ffcb35','#ee9a17']));inside(C,WG,()=>{pen(C,'M80-30Q68-28 59-22M75-17Q63-15 52-10M65-4Q55-3 45 1','rgba(150,76,6,.6)',1.8);pen(C,'M41-10Q55-27 72-36M48-8Q58-19 69-25','rgba(255,252,214,.85)',2);oval(C,32,12,18,16,'rgba(214,120,10,.35)')});C.restore()};
 lean(C,4,0,.1,()=>{lean(C,-3,0,.06,()=>wing(-1));lean(C,5,1,.14,()=>wing(1));pen(C,BD,D,5);fil(C,BD,rg(C,-14,-6,6,0,20,58,['#fff3a4','#ffd644','#ffb923','#e3860f']));
 inside(C,BD,()=>{C.lineCap='round';for(let i=0;i<64;i++){const a=h(i)*PI2,r=.25+.72*h(i+60),x=cos(a)*r*46,y=20+sin(a)*r*50;straw(C,x,y,Math.atan2(y+8,x*.7),5+4*h(i+3),1.5,i%3?'rgba(255,250,196,.7)':'rgba(206,116,8,.45)',.3)}soft(C,12,-20,44,'186,88,4',.8)})});
 lean(C,17,-49,.11,()=>{C.translate(0,50);pen(C,HD,D,5);fil(C,HD,rg(C,-13,-66,4,0,-50,40,['#fffbd2','#ffe566','#ffcb30','#f09c1a']));
 inside(C,HD,()=>{C.lineCap='round';for(let i=0;i<58;i++){const a=h(i+11)*PI2,r=.55+.42*h(i+80),x=cos(a)*r*35,y=-50+sin(a)*r*33;straw(C,x,y,a+(x>0?.5:-.5),4.5+3.5*h(i+3),1.3,i%3?'rgba(255,253,220,.8)':'rgba(214,126,14,.5)',.2)}});
 for(const [w,c] of [[6.4,D],[2.8,'#ffe068']])pen(C,'M-3-82Q-8-90-3-95M2-83Q3-92 10-94M6-81Q12-86 17-85',c,w);oval(C,1,-80,9,4,'#ffe068');
 C.translate(5,0);for(const q of [-1,1]){const k=q>0?.9:1.04;soft(C,q*24+(q>0?-2:0),-41,8,'255,92,76',.85);oval(C,q*16,-54,6.9*k,8.5,'#2b1206');oval(C,q*16+.4,-49.4,4.6*k,2.8,'#7a3c14');oval(C,q*16-2,-57.4,2.8,3.2,'#fff');oval(C,q*16+2.7,-50.4,1.2,1.3,'#fff')}
 /* 벌린 부리: 윗부리 · 입속 · 혀 */
 const BK='M-11.5-38.5Q-5-48.6 0-49Q5-48.6 11.5-38.5Q10-25 0-21.6Q-10-25-11.5-38.5Z';C.translate(1,0);pen(C,BK,D,4.4);fil(C,BK,lgS(C,0,-49,0,-22,['#ffbb54','#ff8f22','#e2620a']));fil(C,'M-8.4-38Q0-42.4 8.4-38Q7-27.4 0-25.4Q-7-27.4-8.4-38Z','#8c1626');fil(C,'M-5.4-30Q0-34.4 5.4-30Q3.4-26.2 0-25.8Q-3.4-26.2-5.4-30Z','#ff7f86');pen(C,'M-4.2-44.6Q0-46.8 2.8-45.8','rgba(255,246,206,.95)',1.8)})}
/* 기다림의 알: 금이 가 있고 깨진 구멍으로 병아리가 내다본다 */
const SHELL=C=>rg(C,-20,-42,4,2,4,84,['#fff3ee','#d9c0d2','#a48bb4','#5f4f8c','#2b2358']);
function egg0(C){pen(C,EGG,'#0d0928',5);fil(C,EGG,SHELL(C));inside(C,EGG,()=>{speck(C,'#54345e');soft(C,34,52,40,'172,140,226',.4);
  const cr='M-56-30L-47-37L-38-27L-30-36M2-34L10-26L19-40L30-29L39-42L53-33M-16-54L-20-62L-12-67M-10-24L-14-15L-6-8M19-40L23-49';pen(C,cr,'#1a1240',2.8);C.translate(0,1.5);pen(C,cr,'rgba(246,234,255,.5)',1)});
 /* 구멍 안: 어둑한 솜털, 눈 하나, 부리 끝 */
 const HO='M-31-36L-29-46L-20-49L-15-55L-6-51L2-52L4-42L1-33L-8-31L-12-25L-19-29L-27-27Z';fil(C,HO,'#17103a');inside(C,HO,()=>{soft(C,-14,-36,20,'214,160,58',.95);C.lineCap='round';for(let i=0;i<14;i++)straw(C,-28+30*h(i),-46+22*h(i+5),1.3+h(i),5,1.1,i%2?'rgba(255,226,140,.5)':'rgba(70,34,20,.5)',.3);oval(C,-18,-39.5,5,6,'#0d0720');oval(C,-19.8,-42.2,2.1,2.4,'#fff');oval(C,-16.2,-36.6,.9,1,'#e9defc')});pen(C,HO,'#1a1240',2.4);pen(C,'M-26.4-28.2L-18.8-30.4L-12.2-26.8L-8.4-32.2L.2-34.2L2.8-41.8','rgba(255,240,250,.75)',1.2);
 fil(C,'M-8-41Q0-42 5-35Q-1-32-8-34Z','#0d0720');fil(C,'M-7-39.8Q-1-40.4 2.6-35.4Q-2-33.8-7-35.4Z','#e08a3c')}
/* 들킨 알: 금 따라 떨어진 뚜껑을 머리에 쓰고, 아래 껍데기 속에 움츠려 눈만 내놓는다 */
const ZC='M-50-20.3L-39-11L-27-26L-14-11L-1-21L12-10L26-27L38-12L50-20.3',ZD='M-52.6-10L-41-1L-28-16L-15 0L-1-8L13 1L27-17L40-2L52.6-10',NG=['#fff6bd','#f7cf52','#cf9630','#7c5536'];
const broke=(C,q,z,cr)=>{pen(C,q,'#0d0928',5);fil(C,q,SHELL(C));inside(C,q,()=>{speck(C,'#54345e');soft(C,34,52,40,'172,140,226',.4);pen(C,z,'#f4e6fa',4.6);pen(C,cr,'#1a1240',1.8)});pen(C,z,'#0d0928',2.6)};
function egg2(C){fil(C,'M-51-12L-45-30L-34-22L-21-33L-7-25L8-34L22-24L35-32L45-24L51-12L30 6L-30 6Z',lgS(C,0,-34,0,-8,['#9a8abf','#40346c']));oval(C,0,-12,46,17,'#150c30');
 /* 병아리 머리와 놀란 눈 */C.save();C.translate(0,31);pen(C,HD,'#1a0e24',4.4);fil(C,HD,rg(C,-8,-60,3,0,-50,39,NG));inside(C,HD,()=>{C.lineCap='round';for(let i=0;i<40;i++){const a=h(i+11)*PI2,r=.5+.46*h(i+80);straw(C,cos(a)*r*35,-50+sin(a)*r*33,a,5,1.2,i%3?'rgba(255,250,206,.6)':'rgba(120,70,20,.5)',.2)}});C.restore();
 for(const [x,a,b] of [[-14.2,10.6,12],[13.4,10,11.4]]){oval(C,x,-20,a+2.1,b+2.1,'#1a0e24');oval(C,x,-20,a,b,rg(C,x-3,-25,1,x,-20,b,['#ffffff','#f8f5ff','#bfb4e6']))}
 broke(C,P(ZD+'C54.6-3 55 4 55 10C55 48 32 74 0 74C-32 74-55 48-55 10C-55 4-54.6-3-52.6-10Z'),ZD,'M-28-16L-24-3L-30 6L-27 13M27-17L22-5L29 4');
 fil(C,'M-7.6-11.6Q-3-18.4-.4-18.4Q3-18.4 7-11.6Q3-5-.4-4Q-4-5-7.6-11.6Z','#1a0e24');fil(C,'M-5.4-11.4Q-2-16.4-.4-16.4Q2-16.4 5-11.4Q0-13-5.4-11.4Z','#ffb050');fil(C,'M-5.2-10.2Q0-11.6 4.8-10.2Q2.4-6.6-.4-5.8Q-3-6.6-5.2-10.2Z','#e2741a');
 /* 껍데기 끝을 꼭 쥔 날개 끝 */for(const q of [-1,1]){C.save();C.translate(q*40,-9);C.scale(q,1);C.rotate(.16);const W='M-8-8C-7-14 2-16 7-12C12-8 13 1 10 9C9 12.4 6 12 5.6 8.6C4 14 0 14.4-.4 9.4C-2.4 13-6.6 11.6-6.4 7C-8.6 7.4-9.6 5-9 2Z';pen(C,W,'#1a0e24',3.8);fil(C,W,lgS(C,-6,-12,8,12,NG));pen(C,'M-1-6Q0 1-.4 7M5-6Q7 1 5.6 7','rgba(120,66,16,.6)',1.2);pen(C,'M-5-8Q-1-12 4-10','rgba(255,252,220,.85)',1.5);C.restore()}}
const cap=C=>broke(C,P(ZC+'C40.9-48.8 20.7-74 0-74C-20.7-74-40.9-48.8-50-20.3Z'),ZC,'M-27-26L-22-36L-28-45L-22-53M26-27L31-37L25-46M-1-21L3-29');
/* 새끼줄 테: 비스듬히 꼬인 가닥 + 삐져나온 지푸라기 */
const pt=(a,q)=>[cos(a)*q,sin(a)*q];
function rope(C){C.lineCap='round';for(let i=0;i<30;i++){const a=h(i*3+1)*PI2,q=111+h(i)*4,e=4+9*h(i*5),d=h(i*11)<.68?1:-1;C.strokeStyle=['#d9b062','#a87a30','#f3dc9c'][i%3];C.lineWidth=.9+.8*h(i*9);C.beginPath();C.moveTo(...pt(a,q));C.quadraticCurveTo(...pt(a+.05*d,q+e*.7),...pt(a+d*(.06+.12*h(i*7)),q+e));C.stroke()}
 C.strokeStyle='#4a2a0a';C.lineWidth=17.5;C.beginPath();C.arc(0,0,107.6,0,7);C.stroke();
 for(let n=42,i=0;i<n;i++){const a=i/n*PI2,k=.012*(h(i)-.5),c=['#d9a94e','#cf9a3f','#e3b862'][i%3];C.beginPath();C.moveTo(...pt(a-.03+k,99.8));C.quadraticCurveTo(...pt(a+.005,109),...pt(a+.15,115.6));C.quadraticCurveTo(...pt(a+.27,115.6),...pt(a+.26+k,113.4));C.quadraticCurveTo(...pt(a+.16,107),...pt(a+.1,99.8));C.closePath();C.fillStyle=lgS(C,...pt(a+.02,100),...pt(a+.18,116),['#8a5a1e',c,'#f6dc98',c,'#8a5a1e']);C.fill();
  C.lineWidth=.8;for(const [o,s] of [[.03,'rgba(92,52,10,.6)'],[.07,'rgba(255,244,200,.55)'],[.105,'rgba(92,52,10,.45)']]){C.strokeStyle=s;C.beginPath();C.moveTo(...pt(a+o-.035,101));C.quadraticCurveTo(...pt(a+o+.02,108.5),...pt(a+o+.12,114.6));C.stroke()}}
 C.globalCompositeOperation='source-atop';C.fillStyle=lgS(C,-86,-86,86,86,['rgba(255,240,190,.4)','rgba(255,240,190,0)','rgba(60,20,40,.12)','rgba(50,14,40,.5)']);C.fillRect(-150,-150,300,300);C.globalCompositeOperation='source-over'}
/* 개나리: 밑이 좁고 길쭉한 꽃잎 넷이 살짝 비틀려 벌어진다 */
function flower(C,x,y,s,t,k){C.save();C.translate(x,y);C.rotate(t);C.scale(s,s*k);const L='M-1.3 0C-3.2-4-4.6-8.6-2.4-12.6Q-.6-14.6 1.8-13C4.8-10.4 3.4-4 1.3 0Z';for(const d of [0,1])for(let i=0;i<4;i++){C.save();C.rotate(i*1.5708+.22*(h(i+x)-.5));if(d){fil(C,L,lgS(C,-3,-2,3,-13,['#e79c00','#ffd01a','#ffea4a','#fff39a']));fil(C,'M1.2-1C3-4.4 3.6-9.6 1.7-12.8Q1-7 .2-1Z','rgba(214,136,0,.42)');pen(C,'M0-2Q.7-7 .2-11.2','rgba(186,112,0,.62)',.7)}else pen(C,L,'#5e3c04',2.8);C.restore()}
 oval(C,0,0,2,2,'#d97f00');oval(C,-.5,-.6,.9,.9,'#fff3a0');C.restore()}
const leaf=(C,x,y,t,s)=>{C.save();C.translate(x,y);C.rotate(t);C.scale(s,s);const L='M0 2C-4-1-3.6-8 .4-13C4-8 4-1 0 2Z';pen(C,L,'#1f3a10',2.6);fil(C,L,lgS(C,-3,0,3.4,0,['#b6e25a','#5fa828']));pen(C,'M0 0L.3-9.6','rgba(30,80,10,.6)',.8);C.restore()};
let S,M,t0=0;
return{c:['#8791ff','#ffd23f','노란색','병아리가 나오면 누르기'],ink:['#120d33','#7a3300'],spin:1,
 f(C,m){if(m===2)return;if(!m){S=C.canvas;C.fillStyle=rg(C,0,0,10,0,0,104,['#5b62c4','#3a3b94','#1f1d5c','#110d38']);C.fillRect(-104,-104,208,208);for(let i=0;i<58;i++){const a=h(i+.5)*PI2,r=26+76*Math.sqrt(h(i+70));C.globalAlpha=.35+.65*h(i+4);const s=.7+1.5*h(i+7)*h(i+8);oval(C,cos(a)*r,sin(a)*r,s,s,i%5?'#eef0ff':'#ffe9b8')}C.globalAlpha=1;return}
  C.fillStyle=rg(C,0,0,8,0,0,104,['#ffffff','#e4f8ff','#a5e4ff','#5cc4f5']);C.fillRect(-104,-104,208,208);let a=0;for(let i=0;i<13;i++){const w=.17+.13*h(i+2);C.fillStyle=rg(C,0,0,10,0,0,108,['rgba(255,255,246,.98)','rgba(255,252,226,.92)','rgba(255,249,206,.8)']);C.beginPath();C.moveTo(0,0);C.arc(0,0,112,a,a+w);C.fill();a+=PI2/13}},
 /* 층: b 하늘 그늘과 둥지 뒤 · e 알 · n 둥지 앞 · w/k 들킨 알과 뚜껑. 시작·결과 화면에는 이 가만한 그림이, 기다리는 동안에는 live 가 같은 층을 다시 쌓는다 */
 o(C,m){const back=C=>{C.fillStyle=rg(C,0,0,76,0,0,102,m?['rgba(20,110,190,0)','rgba(20,110,190,.06)','rgba(16,90,170,.32)']:['rgba(6,3,30,0)','rgba(6,3,30,.2)','rgba(6,3,30,.7)']);C.fillRect(-104,-104,208,208);nestBack(C,m)},
   front=C=>{nestFront(C,m);C.globalCompositeOperation='source-atop';C.fillStyle=lgS(C,0,66,0,102,m?['rgba(80,34,0,0)','rgba(80,34,0,.55)']:['rgba(6,3,30,0)','rgba(6,3,30,.75)']);C.fillRect(-104,60,208,44);C.globalCompositeOperation='source-over'};
  if(m){back(C);fil(C,'M-57 30L-49 14L-42 22L-30 12L30 14L40 21L48 13L57 32L40 50L-40 50Z','#c88d58');chick(C);lean(C,0,0,-.06,()=>{pen(C,SH,D,5);fil(C,SH,rg(C,-24,30,4,0,34,72,['#fffdf6','#ffeccf','#f2c796','#c08350']));inside(C,SH,()=>{speck(C,'#a9632e');pen(C,ZG,'#fffdf5',5);pen(C,'M-20 45L-16 53L-22 60M35 44L31 52L37 60','rgba(120,66,24,.75)',1.7)});pen(C,ZG,D,2.6)});front(C);CP.forEach((c,i)=>bake(C,'c'+i,22,g=>chip(g,c)));return}
  bake(C,'b',104,back);bake(C,'e',80,egg0);bake(C,'n',104,front);bake(C,'w',80,egg2);bake(C,'k',80,cap);for(const n of 'ben')put(C,n)},
 foul:1,ly:[0,0,.44],
 live(C,T,m){if(m!==M){M=m;t0=T}const t=T-t0,a=C.globalAlpha;C.globalAlpha=1;
  /* 지금!: 껍데기 조각이 알에서 튀어 나가 천천히 돈다 */if(m===1){CP.forEach(([,,x,y,r],i)=>{const u=1-Math.exp(-10*t),k=.86+.14*u;C.save();C.translate(x*k,y+(1-u)*(26-y*.3)+5*Math.min(t,1.5));C.rotate(r-(1-u)*1.6+t*(i%2?.25:-.2));put(C,'c'+i);C.restore()});return}
  C.save();C.rotate(T*.12);C.drawImage(S,-150,-150,300,300);C.restore();put(C,'b');
  if(!m){/* 까딱: 2.6초에 한 번, 3도 안. 눈은 느리게 끔벅 */const p=T%2.6/1.9,z=p<1?.067*sin(p*PI2)*sin(p*3.1416):0;C.translate(0,62);C.rotate(z);C.translate(0,-62);put(C,'e');const q=(T+1.3)%3.1,b=q<.3?q/.3:q<.38?1:q<.72?1-(q-.38)/.34:0;
   if(b){const y=-46.6+10*b,E='L-11 '+y+'Q-18 '+(y+4.4*b)+'-25 '+y;C.save();C.beginPath();C.ellipse(-18,-39.5,5.8,6.8,0,0,7);C.clip();fil(C,'M-25-48L-11-48'+E+'Z','#94703c');pen(C,'M-11 '+y+E,'#1a0c18',1.7);C.restore()}
   C.translate(0,62);C.rotate(-z);C.translate(0,-62)}
  else{/* 움찔: 폴짝 뛰었다가 바들바들, 뚜껑이 들썩 내려앉는다 */const j=t<.3?-10*sin(t/.3*3.1416):0,k=Math.exp(-7*t),x=sin(T*46)*(.5+1.1*Math.exp(-1.6*t));C.save();C.translate(x,j);put(C,'w');for(const q of [-14.2,13.4]){const X=q+2.6*sin(T*4.6),Y=-19.6+.8*sin(T*3);oval(C,X,Y,4.2,4.6,'#140a22');oval(C,X-1.5,Y-1.9,1.5,1.6,'#fff')}lean(C,-1,-21-9*k*Math.abs(cos(t*11)),-.09-.1*k,()=>put(C,'k'));C.restore();
   /* 떠는 금과 식은땀 */C.globalAlpha=.85;pen(C,'M-66-36Q-73-22-68-6M-77-27Q-81-17-78-7M67-34Q74-20 69-4M78-25Q82-15 79-6','#c9d0ff',2.3);C.globalAlpha=1;const w=Math.min(1,t*3)*5;for(const [X,Y,s] of [[52,-58,1.15],[64,-46,.72]]){C.save();C.translate(X,Y+w);C.rotate(.45);C.scale(s,s);const q='M0-8.4C1.6-4 5-1.6 5 2.4A5 5 0 0 1-5 2.4C-5-1.6-1.6-4 0-8.4Z';pen(C,q,'#0d0928',3.4);fil(C,q,'#a9dcff');oval(C,-1.8,2.2,1.2,2.2,'#fff',.2);C.restore()}}
  put(C,'n');/* 게임이 주황으로 깜빡이는 박자에 맞춰 살짝 물든다 */if(a<1){C.globalAlpha=.26;C.fillStyle='#5a2410';C.fillRect(-104,-104,208,208)}},
 r:rope,
 p(C){for(const [w,c] of [[5,'#33200a'],[2.7,'#9a6c34']])pen(C,'M-34 112Q-92 98-112 44Q-122 14-118-18M-104 66Q-120 66-130 54M52 104Q96 82 112 40Q116 28 116 16M88 78Q104 78 114 72',c,w);
  leaf(C,-118,-17,-.1,.9);leaf(C,-129,55,-.9,.8);leaf(C,116,17,.1,.85);leaf(C,113,72,1.3,.7);leaf(C,-50,108,.4,.6);
  for(const f of [[-113,8,.9,.3,.95],[-124,27,.8,-.6,.8],[-106,31,.85,1,.9],[-121,46,1,.2,1],[-101,54,.95,-.3,.85],[-109,72,1.05,.7,1],[-88,80,.95,.1,.9],[-92,97,.75,1.2,.75],[-70,98,.95,-.4,.95],[110,38,.95,.2,.95],[118,54,.75,.8,.8],[101,62,1.05,-.3,1],[84,84,.95,.6,.9]])flower(C,...f)}}};
