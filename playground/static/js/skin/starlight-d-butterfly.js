/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별빛 요격대 기체 '호랑나비'(2027-04-19): 위에서 본 호랑나비. 날개를 몸 축으로 실제로 접었다 펴고(끝은 늦게 휜다), 두 번 치고 잠깐 활공한다
(window.NRS=window.NRS||{})['starlight-d-butterfly']=A=>{
const {TAU,PS,INK,craft,oval,lgr,rgr,mixc,spr,lagX,tailX,lean,rnd}=A,ab=Math.abs;
// 날개맥: [방 쪽 시작 x,y, 가장자리 끝 x,y]. 맥과 맥 사이가 무늬 칸이 된다(오른쪽 날개, 펼친 모습)
const FV=[[6,-21,49,-47.6],[33,-38.8,55,-46.6],[34.4,-36.4,57,-41.2],[35,-33.6,55.8,-34.8],[34.6,-30.4,53.7,-28.2],[32.6,-27.4,51.4,-21.6],[26.4,-24,49,-15.2],[14.4,-19.2,46.4,-9.4]],
 F2=[[9,-17.4,46.4,-9.4],[5.4,-14.2,42.6,-5.6]],FC=[[6,-20.6,33.2,-38],[7,-17,31.6,-27.2]],
 HV=[[5,-12,36,-9],[14,-6.4,41.4,-1],[20,-1.4,42.4,8],[22.6,3.6,40,17.4],[22,8.4,35,25.6],[19.4,12,28.8,31.6],[14.8,12.6,20.6,35.8],[10,9.4,13.6,37.4],[4.4,-3,7.6,33.4]];
const FW=[3,-20,12,-32,30,-45,49,-48.4,55,-49.6,59,-47,57.8,-41.6,56,-32,52.4,-21,47.4,-10,45.6,-6,43,-4.6,39,-4.8,26,-5.6,12,-7.6,3,-10];
const HW=(()=>{const p=[3,-13,10,-18,26,-18,36,-9.6];const E=HV.map(v=>[v[2],v[3]]),q=(a,b,k)=>{const mx=(a[0]+b[0])/2*k,my=(a[1]+b[1])/2*k;p.push(a[0]+(mx-a[0])*.66,a[1]+(my-a[1])*.66,b[0]+(mx-b[0])*.66,b[1]+(my-b[1])*.66,b[0],b[1])};
 for(let i=0;i<4;i++)q(E[i],E[i+1],i?.95:.99);q(E[4],[30.6,30.2],.965);p.push(30.6,32.4,29.8,35,28.6,36.2,27.6,35.4,26.4,34.4,25.2,34);q([25.2,34],E[6],.96);q(E[6],E[7],.955);q(E[7],E[8],.96);p.push(4,28,3,12,3,-2);return p})();
// 접기: 몸 축(x=2.5)을 따라 th 만큼 세우고 끝으로 갈수록 kp 만큼 더 휜다. 위로 올라온 곳은 가까워 커 보인다
const fold=(th,kp,ro,by)=>{const c=Math.cos(ro),s=Math.sin(ro),k=(ab(kp)<.01?.01:kp)/52;return(x,y)=>{const a=x*c-(y-by)*s,b=by+x*s+(y-by)*c,d=Math.max(0,a-2.5),t=th+k*d,q=1+(Math.cos(th)-Math.cos(t))/k*.0048;return[(Math.min(a,2.5)+(Math.sin(t)-Math.sin(th))/k)*q,(b+4)*q-4]}};
const path=(x,M,P)=>{let a=M(P[0],P[1]);x.beginPath();x.moveTo(a[0],a[1]);for(let i=2;i<P.length;i+=6){a=M(P[i],P[i+1]);const b=M(P[i+2],P[i+3]),c=M(P[i+4],P[i+5]);x.bezierCurveTo(a[0],a[1],b[0],b[1],c[0],c[1])}x.closePath()};
const at=(V,i,t,s)=>{const a=V[i],b=V[i+1],X=a[0]+(a[2]-a[0])*t,Y=a[1]+(a[3]-a[1])*t;return[X+(b[0]+(b[2]-b[0])*t-X)*s,Y+(b[1]+(b[3]-b[1])*t-Y)*s]};
// 무늬 칸 하나: 맥 i 와 i+1 사이, 길이 a~b, 옆 여백 m·n, 바깥 끝이 볼록한 정도 w, 안쪽 끝 v
const cell=(x,M,V,i,a,b,m,w=.05,n=m,v=0)=>{const p=(t,s)=>M(...at(V,i,t,s)),e=(b-a)*.24,h=(m+1-n)/2,Q=(u,v)=>x.quadraticCurveTo(u[0],u[1],v[0],v[1]);let z=p(a+e*.5,m);x.moveTo(z[0],z[1]);z=p(b-e,m);x.lineTo(z[0],z[1]);Q(p(b,m),p(b+w,h));Q(p(b,1-n),p(b-e,1-n));z=p(a+e*.5,1-n);x.lineTo(z[0],z[1]);Q(p(a,1-n),p(a+v,h));Q(p(a,m),p(a+e*.5,m));x.closePath()};
const lune=(x,M,V,i,t,h,m)=>{const p=(t,s)=>M(...at(V,i,t,s)),a=p(t,m),b=p(t-h*1.7,.5),c=p(t,1-m),d=p(t-h*.3,.5);x.moveTo(a[0],a[1]);x.quadraticCurveTo(b[0],b[1],c[0],c[1]);x.quadraticCurveTo(d[0],d[1],a[0],a[1]);x.closePath()};
const seg=(x,M,a,b)=>{a=M(...a);b=M(...b);x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1])};
const CR=(x,M,a,b)=>lgr(x,...M(...a),...M(...b),['#ffb92a',[.26,'#ffd95e'],[.6,'#ffeea2'],'#fff9dc']);
const sheen=(x,M,P,s,th)=>{ // 빛은 왼쪽 위: 세운 날개는 안쪽 면이 보이니 오른쪽이 밝고 왼쪽이 그늘. 앞 가장자리에 은은한 윤기
 const k=s*Math.sin(th),a=M(10,-34),b=M(40,20);x.fillStyle=lgr(x,...a,...b,[`rgba(255,248,235,${s<0?.3:.14})`,[.3,'rgba(255,240,235,.05)'],[.7,'rgba(30,8,44,0)'],`rgba(30,8,44,${s<0?.16:.34})`]);x.fillRect(-5,-70,90,140);x.fillStyle=k>0?`rgba(255,226,170,${k*.13})`:`rgba(40,10,40,${-k*.27})`;x.fillRect(-5,-70,90,140)};
const R=rnd(77),BL=[[],[],[]];for(let i=0;i<620;i++){const k=1+(R()*7|0),g=()=>R()+R()+R()-1.5;BL[i%3].push([...at(HV,k,(k>6?.65:.7)+g()*.09,.5+g()*.37),.2+R()*.26])}
const hind=(x,M,s,th)=>{x.save();path(x,M,HW);x.fillStyle=lgr(x,...M(4,-6),...M(36,30),['#5a4050',[.35,'#2c1f31'],'#150e1c']);x.fill();x.clip();
 x.fillStyle=CR(x,M,[4,-8],[37,26]);x.beginPath();
 for(const [i,a,b,m] of [[0,.05,.64,.1],[1,.02,.64,.08],[2,.03,.54,.08],[3,.04,.48,.1],[4,.04,.42,.1],[5,.04,.4,.1],[6,.05,.46,.11],[7,.08,.6,.14]])cell(x,M,HV,i,a,b,m,-.06,m,-.02);
 {const p=[[5,-8.4],[13,-6],[19.4,-.8],[21.6,3.8],[21,8],[18.4,11],[14.4,11.6],[10.4,8.4],[5.6,0]].map(q=>M(...q));x.moveTo((p[8][0]+p[0][0])/2,(p[8][1]+p[0][1])/2);p.forEach((q,i)=>{const n=p[(i+1)%9];x.quadraticCurveTo(q[0],q[1],(q[0]+n[0])/2,(q[1]+n[1])/2)})}
 x.fill();x.strokeStyle='rgba(190,104,14,.6)';x.lineWidth=.7;x.stroke();
 x.strokeStyle='rgba(170,96,20,.2)';x.lineWidth=.45;x.beginPath();for(let i=0;i<8;i++)for(const q of [.35,.62])seg(x,M,at(HV,i,.1,q),at(HV,i,.42,q));for(let i=0;i<4;i++)seg(x,M,[7+i,-5+i*2],[13+i*2.2,-3+i*3.8]);x.stroke();
 // 푸른 띠: 칸마다 옅은 바탕 위에 비늘 가루
 for(const [e,c] of [[0,'rgba(26,60,190,.62)'],[.024,'rgba(44,110,246,.8)'],[.05,'rgba(120,200,255,.62)']]){x.fillStyle=c;x.beginPath();for(const i of [1,2,3,4,5,6,7])cell(x,M,HV,i,(i>6?.57:.6)+e,(i>6?.73:.8)-e,.1+e*3,-.05,.1+e*3,-.07);x.fill()}
 ['#5b9cff','#a9dcff','#3f7bf0'].forEach((c,j)=>{x.fillStyle=c;x.beginPath();for(const [X,Y,z] of BL[j]){const p=M(X,Y);x.moveTo(p[0]+z,p[1]);x.arc(p[0],p[1],z,0,TAU)}x.fill()});
 x.fillStyle=lgr(x,...M(12,34),...M(40,0),['#ffe9a0','#fff6d2']);x.beginPath();for(const i of [0,1,2,3,4,5,6])lune(x,M,HV,i,.965,.085,.1);x.fill(); // 가장자리 초승달
 {const p=[[6.8,33.4],[7,25.8],[13.4,26],[15.6,33.6],[11,30.8]].map(q=>M(...q)),d=M(10.8,33.5),e=M(12.6,33.5);x.fillStyle=lgr(x,...M(9,28),...M(12,34),['#ffc83a',[.4,'#ff8a1e'],'#ee4416']);x.beginPath();x.moveTo(...p[0]);x.bezierCurveTo(...p[1],...p[2],...p[3]);x.quadraticCurveTo(...p[4],...p[0]);x.fill();x.fillStyle='#120b14';x.beginPath();x.ellipse(d[0],d[1],Math.max(.5,ab(e[0]-d[0])),1.5,0,0,TAU);x.fill()} // 뒷날개 안쪽 끝의 주황 반달과 검은 점
 sheen(x,M,HW,s,th);x.restore()};
const fore=(x,M,s,th)=>{x.save();path(x,M,FW);x.fillStyle=lgr(x,...M(4,-15),...M(54,-34),['#6a4a56',[.36,'#33233a'],'#160f1e']);x.fill();x.clip();
 x.fillStyle=CR(x,M,[6,-15],[52,-32]);x.beginPath();
 for(const [i,a,b,m] of [[1,.05,.54,.13],[2,.05,.62,.1],[3,.07,.57,.09],[4,.05,.62,.08],[5,.03,.68,.07],[6,.02,.71,.07]])cell(x,M,FV,i,a,b,m,.025,m,.02);cell(x,M,F2,0,.05,.76,.12,.03);
 // 가운데방: 밑동의 세로 줄 넷과 끝의 가로 띠 둘
 for(const [a,b,t,u] of [[.03,.2,.1,.59],[.28,.46,.05,.63],[.53,.71,.05,.63],[.79,.96,.08,.59]])cell(x,M,FC,0,t,u,a,.03,1-b);cell(x,M,FC,0,.68,.81,.03,.03,.03,.03);cell(x,M,FC,0,.87,1,.03,.03,.03,.03);
 {const p=[[8,-10.6],[30,-9.6],[38,-7.6],[30,-7],[9,-8.8]].map(q=>M(...q));x.moveTo(p[0][0],p[0][1]);x.quadraticCurveTo(p[1][0],p[1][1],p[2][0],p[2][1]);x.quadraticCurveTo(p[3][0],p[3][1],p[4][0],p[4][1]);x.closePath()}
 x.fill();x.strokeStyle='rgba(190,104,14,.55)';x.lineWidth=.6;x.stroke();
 x.strokeStyle='#241829';x.lineWidth=.9;x.beginPath();seg(x,M,at(F2,0,.02,.5),at(F2,0,.52,.52));x.stroke();
 x.strokeStyle='rgba(170,96,20,.2)';x.lineWidth=.45;x.beginPath();for(let i=1;i<7;i++)for(const q of [.35,.62])seg(x,M,at(FV,i,.14,q),at(FV,i,.5,q));x.stroke();
 x.fillStyle='#fff3c4';x.beginPath();for(const i of [1,2,3,4,5,6])lune(x,M,FV,i,.935,.08,.1);lune(x,M,F2,0,.95,.07,.12);x.fill();
 x.strokeStyle='rgba(214,190,220,.3)';x.lineWidth=.5;x.beginPath();for(const v of FV.slice(1))seg(x,M,[v[0]+(v[2]-v[0])*.62,v[1]+(v[3]-v[1])*.62],[v[0]+(v[2]-v[0])*.98,v[1]+(v[3]-v[1])*.98]);x.stroke();
 {const p=[[9,-26],[22,-39.4],[38,-45.4],[52,-47.6],[38,-44],[23,-37.4]].map(q=>M(...q));x.fillStyle=`rgba(255,226,214,${s<0?.5:.28})`;x.beginPath();x.moveTo(...p[0]);x.bezierCurveTo(...p[1],...p[2],...p[3]);x.bezierCurveTo(...p[4],...p[5],...p[0]);x.fill()}
 sheen(x,M,FW,s,th);x.restore()};
// 몸: 털 난 가슴, 마디 진 배(가운데 검은 줄, 옆은 연노랑), 겹눈
const body=x=>{const r=rnd(5);x.lineCap='round';
 x.beginPath();x.moveTo(-3.4,-10);x.bezierCurveTo(-5.6,0,-4.6,18,-1.5,27);x.quadraticCurveTo(0,29.4,1.5,27);x.bezierCurveTo(4.6,18,5.6,0,3.4,-10);x.closePath();x.fillStyle=lgr(x,-5,0,5,2,['#fffae0','#ffe08a',[.6,'#dc9c3a'],'#7a4a1e']);x.fill();x.save();x.clip();x.fillStyle=lgr(x,-3,0,3,0,['#4c3849','#1b1320']);x.beginPath();x.moveTo(-2.2,-10);x.quadraticCurveTo(-3,8,-.6,28);x.lineTo(.6,28);x.quadraticCurveTo(3,8,2.2,-10);x.fill();
 x.strokeStyle='rgba(30,14,30,.5)';x.lineWidth=.7;x.beginPath();for(let i=0;i<8;i++){const y=-4+i*3.9;x.moveTo(-6,y);x.quadraticCurveTo(0,y+2.2,6,y)}x.stroke();x.strokeStyle='rgba(255,255,255,.35)';x.beginPath();for(let i=0;i<8;i++){const y=-3+i*3.9;x.moveTo(-3.8,y);x.lineTo(-3,y+.6)}x.stroke();x.restore();
 oval(x,0,-16,5.2,8.4,'#33232f');
 for(let k=0;k<11;k++){const y=-9-k*1.45,w=5.4*Math.sqrt(Math.max(.1,1-Math.pow((y+16)/9.4,2)));for(let i=0;i<17;i++){const u=i/16*2-1+(r()-.5)*.1,X=u*w,l=2.4+r()*1.3,q=1.57-u*.95+(r()-.5)*.35,e=ab(u);x.strokeStyle=e>.62?(u<0?'#fff1c8':'#d8a862'):e>.36?(u<0?'#c9a37c':'#94694e'):r()<.4?'#6d5057':'#4a3441';x.lineWidth=.62;x.globalAlpha=.86;x.beginPath();x.moveTo(X,y);x.quadraticCurveTo(X+Math.cos(q)*l*.5+u*.4,y+Math.sin(q)*l*.4,X+Math.cos(q)*l,y+Math.sin(q)*l);x.stroke()}}x.globalAlpha=1;
 oval(x,0,-27,3.3,3.3,lgr(x,-3,-30,3,-24,['#7a5c62','#2a1c2a']));x.strokeStyle='#ffeebc';x.lineWidth=.8;x.beginPath();x.moveTo(-1.1,-29.8);x.lineTo(-1.2,-25);x.moveTo(1.1,-29.8);x.lineTo(1.2,-25);x.stroke();
 for(const s of [-1,1]){oval(x,s*2.9,-27.9,1.7,2.3,rgr(x,s*2.9,-27.9,2.5,['#b98052','#43201a','#140a10'],s*2.9-.5,-29),s*.35);oval(x,s*2.9-.45,-28.9,.45,.6,'#fff')}};
const feel=x=>{for(const [w,c] of [[2.3,INK],[1.05,'#ffdf8a']]){x.strokeStyle=x.fillStyle=c;x.lineWidth=w;for(const s of [-1,1]){x.beginPath();x.moveTo(s*1.2,-29.8);x.bezierCurveTo(s*3.2,-38,s*7.6,-45,s*13,-49.6);x.stroke();x.beginPath();x.ellipse(s*14,-50.4,2.2+(w-1)*.4,1.1+(w-1)*.42,-s*.7,0,TAU);x.fill()}}};
// 꼬리 돌기: 뒷날개 테에서 가늘게 흘러나와 끝이 숟가락처럼 벌어진다. 빛 선은 날개 밖에서만
const TL=[31.6,32,30.2,37,29.8,40,30.8,43.6,31.8,46.6,35,48.4,34.4,51.4,33.8,53.6,31.6,53,31,50.6,30.4,47.6,29.6,45.4,28.8,42.6,28,39.4,28.4,37,26.4,32];
const tails=(x,H,c)=>{for(const s of [-1,1]){x.save();x.scale(s,1);x.save();x.beginPath();x.rect(0,H(29,37.4)[1],70,40);x.clip();path(x,H,TL);x.strokeStyle=c;x.lineWidth=3;x.stroke();x.restore();path(x,H,TL);x.strokeStyle=INK;x.lineWidth=1.1;x.stroke();x.fillStyle=lgr(x,...H(28,33),...H(33,53),['#1d1322',[.6,'#2c1f33'],'#5b4460']);x.fill();x.strokeStyle='#ffe9b0';x.lineWidth=.6;x.beginPath();seg(x,H,[32.2,48.4],[32.9,51.2]);x.stroke();x.restore()}};
// 날갯짓 한 바퀴(36장, 26fps): 활공 → 치기 두 번. [세운 각, 휨, 앞뒤 돌림]
const GL=[0,1,2,3,4,5].map(i=>{const v=Math.sin(i/6*TAU);return[.17+v*.09,.08-v*.05,v*.025]}),FP=[[.42,-.3,.03],[.76,-.34,.08],[1.02,-.18,.11],[1.04,.16,.08],[.7,.46,0],[.16,.5,-.08],[-.26,.34,-.11],[-.34,.02,-.07],[-.08,-.12,-.02]];
const POSE=f=>f<18?['g'+(f/3|0),GL[f/3|0]]:['f'+(f-18)%9,FP[(f-18)%9]];
let K={};
const pic=(c,[th,kp,ro],w=1.5,o=1.1)=>{const H=fold(th*.86-kp*.12,kp*.7,-ro*.5,-6);c=mixc(c,'#ffe9a8',.45);return craft(140,136,.38,x=>{
 for(const s of [-1,1]){x.save();x.scale(s,1);const F=fold(th,kp,ro,-15);hind(x,H,s,th);
  x.save();path(x,H,HW);x.clip();path(x,F,FW);x.strokeStyle='rgba(16,6,26,.26)';for(const w of [7,4.4,2.2]){x.lineWidth=w;x.stroke()}x.restore();fore(x,F,s,th);x.restore()}
 body(x)},c,w,o,null,x=>{tails(x,H,mixc(c,'#ffffff',.35));feel(x)})};
const mk=(c,f)=>{if(!f)K={};const [id,q]=POSE(f);return K[id]||(K[id]=pic(c,q))};
const hv=i=>{const v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v)};
// 비늘 가루 한 톨: 끝이 팬 비늘 조각. 뒤집히며 반짝인다
const flake=(x,X,Y,z,r,t)=>{const c=Math.cos(r)*z,s=Math.sin(r)*z,k=.25+.75*ab(Math.cos(t)),p=(a,b)=>[X+a*k*c-b*s,Y+a*k*s+b*c];x.beginPath();x.moveTo(...p(-.55,-1));x.lineTo(...p(0,-.7));x.lineTo(...p(.55,-1));x.quadraticCurveTo(...p(.8,.3),...p(0,1));x.quadraticCurveTo(...p(-.8,.3),...p(-.55,-1));x.fill()};
return{mk,n:36,fps:26,sr:48,my:46,
 back(x){const lag=lagX(),g=A.G;lean(lag,.2);x.save();
  for(let i=0;i<54;i++){const u=g.t*.8+i*.618,n=Math.floor(u),q=u-n,h=hv(i+n*37),o=(i%2?1:-1)*(5+h*30),X=tailX(lag,q*.5,110*q)+o*(1+q*.3)+Math.sin(g.t*2.6+i*2.1)*7*q,Y=g.py+6+hv(i*3+n)*20+q*74,t=g.t*(4+h*5)+i,k=ab(Math.cos(t));
   x.globalAlpha=Math.min(1,q*7)*(1-q*q*q)*(.85+.15*k);x.fillStyle=k>.93?'#ffee9e':i%3?'#ffd84a':'#ffbe36';flake(x,X,Y,(1.9+h*h*3.2)*(1-q*.4),Math.sin(t*.5)*1.2+h*3,t)}x.restore()},
 // 필살기: 나비 떼가 세 갈래 소용돌이로 풀려 나간다. NV = 작은 나비 [색 셋][날개 모습 넷]
 nv:c=>{const L=[GL[0],FP[1],FP[3],FP[5]].map(q=>pic(c,q,1.8,.8)),tint=(o,b,al,w)=>{const c=document.createElement('canvas');c.width=o.c.width;c.height=o.c.height;const x=c.getContext('2d');x.drawImage(o.c,0,0);x.fillStyle=b;for(const [m,q] of [['color',al],['soft-light',al*.6]]){x.globalCompositeOperation=m;x.globalAlpha=q;x.fillRect(0,0,c.width,c.height)}x.globalAlpha=1;if(w){const W=c.width;for(const [m,f] of [['screen',w],['multiply',rgr(x,W/2,W*.58,W*.54,['#fff',[.66,'#fff'],[.8,'#a4a8b8'],[.94,'#4a4e64'],'#4a4e64'])]]){x.globalCompositeOperation=m;x.fillStyle=f;x.fillRect(0,0,W,c.height)}oval(x,W/2,W*.49,W*.032,W*.19,rgr(x,W*.49,W*.4,W*.3,['#d8d4dc',[.35,'#9a96a8'],'#4a4860']))}x.globalCompositeOperation='destination-in';x.drawImage(o.c,0,0);return{c,w:o.w,h:o.h}};return[L,L.map(o=>tint(o,'#3f9fe8',.85)),L.map(o=>tint(o,'#fff2d8',1,'#bab6b0'))]},
 nova(x,{cx,cy,f,a,NV}){if(!NV)return;const e=1-Math.pow(1-f,1.8),u=Math.min(1,f*9)*Math.min(1,a*2.6),de=1.8*Math.pow(1-f,.8),P=(k,q,o)=>{const r=14+e*(50+q*540),n=k*TAU/3+f*3.4-q*2.4+o;return[cx+Math.cos(n)*r,cy+Math.sin(n)*r,n,r]},fr=A.SP.fr;
  x.globalCompositeOperation='lighter';x.lineCap=x.lineJoin='round';
  if(fr&&fr.ok)spr(x,fr[f<.12?21:f<.2?23:f<.3?24:0],cx,cy-e*50,0,PS*(1+e*4.4),Math.pow(1-f,1.6)*.5); // 가운데서 크게 펼쳐지는 빛 날개
  for(let i=0;i<24;i++){const q0=hv(i)*.62,l=.16+hv(i+4)*.3,o=(hv(i+8)-.5)*.75;x.strokeStyle=i%3?'#ffcf7a':'#fff3cc';for(const [s0,s1,w] of [[0,1,.7],[.2,.85,1.8]]){x.globalAlpha=u*(.16+hv(i+2)*.3);x.lineWidth=w*(.6+a);x.beginPath();for(let j=0;j<=10;j++){const p=P(i,q0+l*(s0+(s1-s0)*j/10),o);x.lineTo(p[0],p[1])}x.stroke()}}
  x.globalCompositeOperation='source-over';
  for(let i=0;i<84;i++){const t=f*18+i,p=P(i,hv(i+3),(hv(i+9)+hv(i+7)-1)*.7);x.globalAlpha=u*(.35+.65*ab(Math.cos(t)));x.fillStyle=i%4?'#f7bf58':'#fff4cf';flake(x,p[0],p[1],1.8+hv(i)*3,t*.4,t)}
  for(let i=0;i<63;i++){const m=i*13%63,q=((m/3|0)+hv(i))/21,p=P(m,q,(hv(i+20)-.5)*.8),h=Math.atan2(3.4*p[3],de*(50+q*540)),v=hv(i+60),L=NV[v<.6?0:v<.84?1:2];spr(x,L[(f*26+i*1.7|0)%4],p[0],p[1],p[2]+h+Math.PI/2+Math.sin(f*16+i)*.25,(.32+i/63*.85)*(.45+e*.95),u)}}}};
