/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 통통 네온런 스킨 '병아리 통통'(2027-03-08): 알 껍데기를 아직 입고 가는 두 다리로 뛰는 병아리. 뛰면 모자 껍데기가 들썩이고 날개를 파닥인다
(window.NRS=window.NRS||{})['tongtong-d-chick']=A=>{
const {uni,rim,lgr,rgr,dot,inR,eyes,hash}=A,D='#5a2e08',UP=-.09;let sx=0;// UP: 다리가 보이게 몸을 올린 만큼
const feather=(g,l,c0,c1)=>{g.fillStyle=c0;g.beginPath();g.moveTo(-l,l*.1);g.quadraticCurveTo(-l*.75,-l*.5,-l*.2,-l*.56);g.lineTo(-l*.16,-l*.42);g.quadraticCurveTo(l*.3,-l*.72,l*.62,-l*.46);g.lineTo(l*.56,-l*.34);g.quadraticCurveTo(l*.95,-l*.4,l*1.05,-l*.05);g.quadraticCurveTo(l*.8,l*.3,l*.3,l*.34);g.lineTo(l*.2,l*.2);g.quadraticCurveTo(-l*.2,l*.56,-l,l*.1);g.fill();g.strokeStyle=c1;g.lineWidth=l*.11;g.lineCap='round';g.beginPath();g.moveTo(-l*1.35,l*.3);g.quadraticCurveTo(-l*.5,l*.02,l*.5,-l*.08);g.stroke()};
// 솜털 공: 위와 뒤는 삐죽한 솜털, 얼굴 쪽은 매끈
const puff=q=>{const n=30,X=.05,Y=-.2,a=.87,b=.8;for(let i=0;i<=n;i++){const t=-.5+i/n*6.2832,m=t+3.1416/n,back=Math.max(0,Math.cos(t-3.9)),k=1+.03+.075*back*(.6+hash(i*7+1)*.8);if(!i)q.moveTo(X+Math.cos(t)*a,Y+Math.sin(t)*b);else{const p=t-6.2832/n*.45;q.quadraticCurveTo(X+Math.cos(p)*a*k*1.015,Y+Math.sin(p)*b*k*1.015,X+Math.cos(t)*a,Y+Math.sin(t)*b)}}q.closePath()};
const ZX=[-.95,-.74,-.53,-.3,-.07,.15,.38,.62,.8,.97],ZY=[-.02,.17,-.04,.21,.02,.24,0,.2,.02,.13];
const zig=q=>{ZX.forEach((x,i)=>i?q.lineTo(x,ZY[i]):q.moveTo(x,ZY[i]))};
const shell=q=>{zig(q);q.bezierCurveTo(.97,.48,.56,.77,.04,.77);q.bezierCurveTo(-.54,.77,-.95,.48,-.95,-.02);q.closePath()};
const speck=(g,L)=>{for(const [x,y,a,b,r] of L)dot(g,x,y,a,b,'rgba(176,118,58,.62)',r)};
const body=()=>uni('chick',3.4,g=>{g.translate(0,UP);
 rim(g,D,[puff,shell]);
 g.save();g.beginPath();puff(g);g.clip();
 g.fillStyle=rgr(g,-.2,-.62,.06,.06,-.14,1.02,'#fffbd0','#ffe468','#ffc62c','#e68f12');g.fillRect(-1.2,-1.3,2.5,2.4);
 // 솜털 결
 g.lineCap='round';for(let i=0;i<34;i++){const t=hash(i*3+2)*6.28,k=.25+hash(i*5+7)*.62,x=.05+Math.cos(t)*k*.8,y=-.2+Math.sin(t)*k*.74;if(x>.02&&y>-.55&&y<.12)continue;const c=Math.atan2(y+.1,x-.1);g.strokeStyle=i%3||y<-.5?'rgba(255,250,205,.75)':'rgba(214,126,14,.42)';g.lineWidth=.035;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(c)*.07-.03,y+Math.sin(c)*.07-.02,x+Math.cos(c)*.13,y+Math.sin(c)*.13);g.stroke()}
 dot(g,.5,-.02,.5,.34,'rgba(255,250,214,.5)');
 g.fillStyle='rgba(150,74,6,.3)';g.beginPath();zig(g);g.lineTo(.97,-.06);for(let i=ZX.length-1;i>=0;i--)g.lineTo(ZX[i],ZY[i]-.1);g.closePath();g.fill();g.restore();
 // 이마 솜털 세 가닥
 for(const [w,c] of [[.17,'#fff'],[.12,D],[.06,'#ffd84a']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(.3,-.95);g.quadraticCurveTo(.36,-1.16,.52,-1.2);g.moveTo(.36,-.93);g.quadraticCurveTo(.5,-1.06,.66,-1.02);g.stroke()}
 dot(g,.33,-.9,.13,.07,'#ffd84a',.3);
 // 껍데기: 톱니 가장자리, 두께, 점박이, 실금
 g.save();g.beginPath();shell(g);g.clip();g.fillStyle=rgr(g,-.36,.16,.05,0,.12,1.1,'#ffffff','#fff4de','#f0d6a8','#bf9155');g.fillRect(-1.1,-.2,2.2,1.2);
 speck(g,[[-.7,.34,.05,.035,.4],[-.5,.52,.035,.03,0],[-.32,.36,.045,.055,.3],[-.1,.6,.055,.04,-.3],[.08,.42,.03,.035,0],[.28,.62,.04,.03,.5],[.45,.4,.055,.045,.2],[.66,.5,.035,.045,0],[.8,.3,.04,.03,.3],[-.8,.16,.03,.03,0],[-.24,.7,.03,.025,0],[.55,.7,.028,.022,0]]);
 g.strokeStyle='#fffef6';g.lineWidth=.13;g.lineJoin='round';g.beginPath();zig(g);g.stroke();g.strokeStyle='rgba(178,126,64,.55)';g.lineWidth=.03;g.beginPath();ZX.forEach((x,i)=>i?g.lineTo(x,ZY[i]+.085):g.moveTo(x,ZY[i]+.085));g.stroke();
 g.strokeStyle='rgba(120,74,28,.7)';g.lineWidth=.032;g.beginPath();g.moveTo(-.3,.24);g.lineTo(-.24,.36);g.lineTo(-.33,.45);g.moveTo(.62,.23);g.lineTo(.56,.36);g.lineTo(.62,.44);g.lineTo(.57,.52);g.stroke();
 dot(g,-.62,.3,.09,.2,'rgba(255,255,255,.65)',.5);g.restore();
 g.strokeStyle=D;g.lineWidth=.06;g.lineJoin='round';g.beginPath();zig(g);g.stroke();
 dot(g,.1,-.1,.12,.075,'rgba(255,116,96,.55)');dot(g,.88,-.12,.075,.065,'rgba(255,116,96,.55)')});
// 모자 껍데기 조각
const cap=(k=1)=>uni('chickcap'+k,1.6*k,g=>{g.scale(k,k);const C=q=>{q.moveTo(-.5,.12);q.bezierCurveTo(-.5,-.26,-.26,-.5,.02,-.5);q.bezierCurveTo(.3,-.5,.5,-.24,.5,.1);q.lineTo(.33,.22);q.lineTo(.2,.07);q.lineTo(.03,.25);q.lineTo(-.14,.08);q.lineTo(-.32,.24);q.closePath()};rim(g,D,[C]);g.save();g.beginPath();C(g);g.clip();g.fillStyle=rgr(g,-.16,-.3,.03,0,-.05,.62,'#fff','#fff4de','#eed3a4','#c4965a');g.fillRect(-.6,-.6,1.2,1);speck(g,[[-.26,-.16,.035,.045,.3],[.12,-.32,.045,.03,.2],[.28,-.06,.035,.035,0],[-.04,-.06,.03,.026,0],[-.36,.04,.025,.025,0]]);dot(g,-.24,-.3,.12,.06,'rgba(255,255,255,.9)',-.7);g.restore()});
const wing=()=>uni('chickwing',1.4,g=>{const W=q=>{q.moveTo(.12,-.16);q.bezierCurveTo(-.06,-.26,-.3,-.16,-.46,.04);q.quadraticCurveTo(-.44,.12,-.34,.1);q.quadraticCurveTo(-.36,.2,-.22,.19);q.quadraticCurveTo(-.2,.29,-.06,.24);q.bezierCurveTo(.12,.2,.2,.02,.12,-.16);q.closePath()};rim(g,D,[W],.6);g.fillStyle=lgr(g,-.2,-.2,-.05,.26,'#ffe98a','#ffc22e','#e8930f');g.beginPath();W(g);g.fill();g.strokeStyle='rgba(150,78,6,.6)';g.lineWidth=.03;g.lineCap='round';g.beginPath();g.moveTo(-.32,.09);g.quadraticCurveTo(-.2,.06,-.12,-.02);g.moveTo(-.2,.18);g.quadraticCurveTo(-.08,.14,-.02,.04);g.stroke()});
const put=(g,c,r,k=1)=>g.drawImage(c,-c._w*k/2/r,-c._h*k/2/r,c._w*k/r,c._h*k/r);
// 부리: 뛰면 '삐약' 하고 벌린다
const beak=air=>uni('chickbk'+air,1.6,g=>{g.scale(2,2);g.translate(-.6,.05);g.lineJoin='round';g.strokeStyle=D;g.lineWidth=.07;g.beginPath();g.moveTo(.47,-.08);if(air){g.quadraticCurveTo(.5,.13,.72,.1);g.quadraticCurveTo(.76,.0,.7,-.08)}else g.quadraticCurveTo(.57,.05,.72,-.05);g.closePath();g.stroke();g.fillStyle=air?'#b93a1c':'#e0701a';g.fill();if(air)dot(g,.63,.035,.065,.04,'#ff8b8b',-.15);
 g.beginPath();g.moveTo(.4,-.1);g.quadraticCurveTo(.46,-.235,.585,-.215);g.quadraticCurveTo(.75,-.17,.83,-.045);g.quadraticCurveTo(.7,-.035,.56,-.035);g.quadraticCurveTo(.43,-.03,.4,-.1);g.closePath();g.stroke();g.fillStyle='#ff9a2a';g.fill();dot(g,.56,-.155,.075,.03,'rgba(255,240,190,.9)',.1)});
// 가는 다리와 벌어진 발가락 셋, 뒷발가락 하나. 땅에선 번갈아 딛고, 뛰면 아래로 늘어뜨려 파닥인다
const TG=[[.27,-.09],[.31,.03],[.19,.125],[-.13,.03]],TA=[[.26,.0],[.2,.19],[.03,.26],[-.12,-.05]];
const legs=(g,x,now,ref)=>{const G=A.P.g,hy=ref?.74:.6,ink=L=>{for(const [w,c] of L){g.strokeStyle=c;g.lineWidth=w;g.stroke()}};g.lineCap=g.lineJoin='round';g.beginPath();for(const [bx,o] of [[-.23,0],[.25,3.1416]]){const q=x*5.2+o,c=Math.max(0,Math.cos(q)),k=Math.sin(q),w=Math.sin(now*22+o),fx=G?bx+k*.27:bx-.13+w*.05,fy=G?.89-c*.17:.93,t=G?c*(k<0?.7:-.4):w*.16,C=Math.cos(t),S=Math.sin(t);
 if(!ref)g.beginPath();g.moveTo(bx,hy);g.quadraticCurveTo((bx+fx)/2-.05,(hy+fy)/2,fx,fy);for(const [a,b] of G?TG:TA){g.moveTo(fx,fy);g.lineTo(fx+a*C-b*S,fy+a*S+b*C)}if(!ref)ink([[.19,'#fff'],[.13,D],[.062,'#ff8f24']])}if(ref)ink([[.13,D],[.062,'#ff8f24']])};
return{gl:'rgba(255,224,120,0.75)',c:['#fff6c9','#ffd23f','#b8650a'],hit:'255,206,90',b:body,
 u(r,x,now){sx=x;inR(r,g=>legs(g,x,now))},
 o(r,b,now,pulse,ref){inR(r,g=>{const air=!A.P.g&&!ref,x=now*(air?34:15);if(ref)legs(g,sx,now,1);g.translate(0,UP);
  eyes(g,[[.32,-.36],[.75,-.36]],b,.098,.145,'#2b1608');
  g.save();g.translate(.6,-.05);put(g,beak(air?1:0),r,.5);g.restore();
  g.save();g.translate(-.34,-.06);g.rotate(air?-.35+Math.sin(x)*.75:Math.sin(x)*.1);put(g,wing(),r);g.restore();
  g.save();g.translate(-.16,-.97-(air?.13:.012*Math.sin(now*9)));g.rotate(-.24+(air?-.16+Math.sin(now*13)*.05:Math.sin(now*9)*.025));put(g,cap(),r);g.restore()})},
 // 지나간 자리: 노란 솜털이 하늘하늘
 tr(X,Y,r,a,id,now){if(id%2)return;const c=A.cx,h=hash(id*3+1);c.save();c.globalAlpha=Math.min(1,a*1.3)*.95;c.translate(X-r*.2,Y+(h-.45)*r*1.3+Math.sin(now*4+id)*r*.1);c.rotate(Math.sin(now*3+id)*.7+h*2);feather(c,r*(.16+.13*a),h>.5?'#ffe27a':'#fffbe0','rgba(232,168,48,.9)');c.restore()},
 fx(k,add,x,y,rnd){if(k==='jump')for(let i=0;i<4;i++)add({sh:'chickf',x:x-.1+(i-1.5)*.16,y:y+.15,vx:-1.6+(i-1.5)*1.1,vy:1.6+rnd()*1.6,s:11,g:.12,l:.9,c:i%2?'#ffe58a':'#fff7cf',r:rnd()*6,vr:(rnd()-.5)*6});else for(let i=0;i<5;i++)add({sh:'chicks',x:x+(i-2)*.17,y:y+.08,vx:(i-2)*1.5,vy:1.8+rnd()*1.6,s:6+rnd()*3,g:.8,bo:1,l:.75,c:'#fff4de',r:rnd()*6,vr:(rnd()-.5)*18})},
 burst:[['chicks',9,15,['#fff4de','#ffffff','#f3dcb2'],.75,1],['chickf',10,15,['#ffe58a','#ffd23f','#fff7cf'],.22,0],['chickcap',1,14,['#fff'],.5,1]],
 sh:{chickf(p,X,Y,r){const c=A.cx;c.save();c.translate(X,Y);c.rotate(p.r=(p.r||0)+(p.vr||0)*.016);feather(c,r*.46,p.c,'rgba(226,156,36,.95)');c.restore()},
  chicks(p,X,Y,r){const c=A.cx,z=r*.5;c.save();c.translate(X,Y);c.rotate(p.r=(p.r||0)+(p.vr||0)*.016);c.beginPath();c.moveTo(-z,z*.1);c.quadraticCurveTo(-z*.4,-z*.9,z*.9,-z*.4);c.lineTo(z*.5,z*.05);c.lineTo(z*.75,z*.42);c.lineTo(z*.1,z*.24);c.lineTo(-z*.2,z*.66);c.closePath();c.lineJoin='round';c.strokeStyle=D;c.lineWidth=z*.3;c.stroke();c.fillStyle=p.c;c.fill();dot(c,-z*.3,-z*.12,z*.12,z*.09,'rgba(176,118,58,.7)',.5);dot(c,z*.28,-z*.24,z*.09,z*.075,'rgba(176,118,58,.7)');dot(c,z*.02,z*.08,z*.06,z*.05,'rgba(176,118,58,.6)');c.restore()},
  chickcap(p,X,Y,r){const c=A.cx,z=r*2;c.save();c.translate(X,Y);c.rotate(Math.sin(p.r+=p.vr*.016)*.9);c.drawImage(cap(2),-z/2,-z/2,z,z);c.restore()}}}};
