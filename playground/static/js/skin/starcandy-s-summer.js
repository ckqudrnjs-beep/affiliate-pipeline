/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 계절 옷 '여름'(6·7·8월): 병 너머 창밖은 도시 불빛 위의 은하수와 여름 대삼각형. 창가를 타고 오르는 나팔꽃 덩굴, 물고기 달린 풍경 하나
(window.NRS=window.NRS||{})['starcandy-s-summer']=A=>{
let stp=(q,s)=>{s.forEach(([k,c])=>q.addColorStop(k,c));return q},rad=(g,x,y,r,s)=>stp(g.createRadialGradient(x,y,0,x,y,r),s),lin=(g,a,b,c,d,s)=>stp(g.createLinearGradient(a,b,c,d),s),
R=0,
mix=(a,b,t)=>'#'+[1,3,5].map(i=>{const p=parseInt(a.substr(i,2),16);return Math.max(0,Math.min(255,Math.round(p+(parseInt(b.substr(i,2),16)-p)*t))).toString(16).padStart(2,0)}).join(''),
rnd=s=>()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,
el=(g,c,x,y,a,b=a,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()},
rc=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},
tr=(g,P)=>{g.beginPath();P.forEach((q,i)=>i?q.length>4?g.bezierCurveTo(...q):q.length>2?g.quadraticCurveTo(...q):g.lineTo(...q):g.moveTo(...q))},
ln=(g,w,c,...P)=>{tr(g,P);g.strokeStyle=c;g.lineWidth=w;g.stroke()},
sh=(g,c,...P)=>{tr(g,P);g.closePath();g.fillStyle=c;g.fill()},
cv=(P,n=8)=>{const Q=[];for(let i=0;i<P.length-1;i++){const p=P[i-1]||P[i],q=P[i],r=P[i+1],s=P[i+2]||r;for(let k=0;k<n;k++){const t=k/n,f=j=>.5*(2*q[j]+(r[j]-p[j])*t+(2*p[j]-5*q[j]+4*r[j]-s[j])*t*t+(3*q[j]-p[j]-3*r[j]+s[j])*t*t*t);Q.push([f(0),f(1)])}}Q.push(P[P.length-1]);return Q},
br=(g,P,a,b,c,l)=>{const Q=cv(P);for(const [h,o,k] of [[c,0,1],[l,.2,.4]])for(let i=1;i<Q.length;i++){const w=(a+(b-a)*i/Q.length)*(1+.14*Math.sin(i*1.9)),[x,y]=Q[i-1],[u,v]=Q[i];ln(g,w*k,h,[x-o*w*.6,y-o*w],[u-o*w*.6,v-o*w])}return Q},
win=(c,F,m,h)=>{const [X0,Y0,X1,Y1,LD]=A.B4,a=LD?-12:-3.5,b=LD?112:103.5,t=LD?-22:-29,s=119,w=X1-X0+4,q=h||t;c.save();c.beginPath();c.rect(X0-2,Y0-2,w,Y1-Y0+4);c.rect(a,t,b-a,s-t);c.fillStyle=lin(c,0,Y0,0,Y1,[[0,F[0]],[1,F[1]]]);c.fill('evenodd');
const bar=(x,y,w,h,v)=>rc(c,v?lin(c,x,0,x+w,0,[[0,F[2]],[.25,F[3]],[.4,F[2]],[1,F[1]]]):lin(c,0,y,0,y+h,[[0,F[3]],[.3,F[2]],[1,F[1]]]),x,y,w,h),dk=(x,y,w,h,v)=>rc(c,lin(c,x,y,v?x+w:x,v?y:y+h,[[0,'rgba(0,0,8,.55)'],[1,'rgba(0,0,8,0)']]),x,y,w,h);
bar(a-3.4,t-3.4,b-a+6.8,3.4);bar(a-3.4,t-3.4,3.4,s-t+3.4,1);bar(b,t-3.4,3.4,s-t+3.4,1);if(m)bar(m-1.5,q,3,s-q,1);if(h)bar(a,h,b-a,2.6);
dk(a,t,2.4,s-t,1);dk(a,t,b-a,4);if(m)dk(m+1.5,q,2.4,s-q,1);if(h)dk(a,h+2.6,b-a,3);
c.fillStyle=lin(c,0,s-1.5,0,Y1,[[0,F[2]],[.03,F[4]],[.1,F[3]],[.45,F[2]],[1,F[1]]]);c.fillRect(LD?a-9:X0-2,s-1.5,LD?b-a+18:w,20);c.restore();return [a,t,b,s]},
at=(g,x,y,s,a,f)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);f(g);g.restore()},
lv=(g,x,y,a,r,t,k=1)=>{t=.1+t*.8;const c=mix('#16483c','#6fbe74',t),d=mix('#0b2c28','#2c7a54',t),H=s=>[[0,0],[-r*.2,-s*r*.12,-r*.24,-s*r*.5,r*.08,-s*r*.55],[r*.36,-s*r*.58,r*.6,-s*r*.2,r,s*r*.03]];g.save();g.translate(x,y);g.rotate(a);g.scale(1,k);sh(g,lin(g,0,-r*.6,r*.3,r*.1,[[0,c],[1,mix(c,d,.6)]]),...H(1));sh(g,lin(g,0,0,r*.2,r*.6,[[0,mix(c,d,.7)],[1,d]]),...H(-1));const w='rgba(190,232,180,.34)';ln(g,1,w,[0,0],[r*.5,r*.03,r*.96,0]);for(const s of [-1,1]){ln(g,.7,w,[0,0],[r*.02,s*r*.2,r*.06,s*r*.46]);ln(g,.7,w,[r*.1,0],[r*.3,s*r*.12,r*.4,s*r*.42]);ln(g,.6,w,[r*.4,0],[r*.55,s*r*.06,r*.66,s*r*.2])}g.restore()},
mg=(g,x,y,r,a,k,h)=>{const [c,d]=h?['#8f6be0','#5a3aa8']:['#6f86f2','#3a46b4'];g.save();g.translate(x,y);g.rotate(a);g.scale(1,k);const O=[];for(let i=0;i<40;i++){const b=i*.157,q=r*(1+.03*Math.cos(b*5)+.012*Math.sin(b*13));O.push([Math.cos(b)*q,Math.sin(b)*q])}
sh(g,rad(g,0,0,r*1.04,[[0,'#fff3c8'],[.12,'#fbeefc'],[.26,mix(c,'#ffffff',.55)],[.5,c],[.84,d],[.95,mix(d,c,.6)],[1,mix(c,'#ffffff',.3)]]),...O);for(let i=0;i<5;i++){const b=i*1.2566+.63,p=.16;sh(g,rad(g,0,0,r,[[.1,'rgba(255,246,255,.85)'],[.6,'rgba(232,222,255,.42)'],[1,'rgba(232,222,255,0)']]),[Math.cos(b-.4)*r*.12,Math.sin(b-.4)*r*.12],[Math.cos(b-p)*r*.6,Math.sin(b-p)*r*.6,Math.cos(b)*r*.96,Math.sin(b)*r*.96],[Math.cos(b+p)*r*.6,Math.sin(b+p)*r*.6,Math.cos(b+.4)*r*.12,Math.sin(b+.4)*r*.12]);ln(g,.7,'rgba(24,20,90,.3)',[Math.cos(b+.63)*r*.3,Math.sin(b+.63)*r*.3],[Math.cos(b+.6)*r*.6,Math.sin(b+.6)*r*.6,Math.cos(b+.63)*r*.97,Math.sin(b+.63)*r*.97])}
el(g,'#e8c86a',0,0,r*.09);g.restore()},
veil=(c,q='4,4,20',a=.3)=>{A.jarPath(c);c.fillStyle=lin(c,0,-4,0,136,[[0,`rgba(${q},${a*.3})`],[.45,`rgba(${q},${a*.8})`],[1,`rgba(${q},${a})`]]);c.fill()};
let P0,PK=0;
const star=(c,x,y,r)=>{c.fillStyle=rad(c,x,y,r*6,[[0,'rgba(214,244,255,.6)'],[.2,'rgba(190,232,255,.2)'],[1,'rgba(180,226,255,0)']]);c.fillRect(x-r*6,y-r*6,r*12,r*12);el(c,'#e8f6ff',x,y,r)};
// 옆에서 본 나팔꽃과 꼬인 봉오리
const sd=(g,x,y,a,l,r,h)=>at(g,x,y,1,a,g=>{const [c,d]=h?['#7a5cc4','#3c2878']:['#5a6ecc','#262f86'];sh(g,lin(g,0,0,l,0,[[0,'#8a9ab4'],[.5,c],[1,d]]),[0,-2],[l*.5,-2.6,l*.78,-r*.5,l,-r],[l+r*.34,0,l,r],[l*.78,r*.5,l*.5,2.6,0,2]);for(const s of [-.5,0,.5])ln(g,.8,'rgba(214,214,255,.22)',[l*.3,s*3],[l*.7,s*r*.6,l,s*r*1.3]);el(g,mix(d,'#04041c',.3),l,0,r*.3,r);el(g,mix(c,d,.4),l-.6,0,r*.2,r*.8);ln(g,1.2,'rgba(206,208,255,.5)',[l,-r],[l+r*.36,0,l,r]);el(g,'#2c5a3c',-1,0,3.6,2.8)});
const bu=(g,x,y,a,l)=>at(g,x,y,1,a,g=>{sh(g,lin(g,0,-3,0,3,[[0,'#7f8fd8'],[1,'#363c90']]),[0,-2.2],[l*.5,-4,l,0],[l*.5,4,0,2.2]);for(let i=0;i<3;i++)ln(g,.8,'rgba(226,226,255,.45)',[l*(.18+i*.2),-2.4],[l*(.34+i*.2),-.4,l*(.36+i*.2),2.2]);for(const s of [-1,0,1])sh(g,'#3a6e48',[-2,s*1.4],[l*.2,s*3.4,l*.42,s*3.2],[l*.16,s*.6,-2,s*1.4+1])});
// 풍경: 종과 물고기(위 끝이 0,0)
const bell=g=>{ln(g,.5,'#a0ab92',[0,-1],[-1.4,.4,0,1.6],[1.4,.4,0,-1]);sh(g,lin(g,-5,0,5,0,[[0,'#1f3836'],[.28,'#7a9786'],[.5,'#4c6d63'],[1,'#17262a']]),[-1.4,1.4],[-3.8,2,-4,5],[-4.2,8.4,-5.4,10.6],[0,12.4,5.4,10.6],[4.2,8.4,4,5],[3.8,2,1.4,1.4]);ln(g,.35,'rgba(214,232,206,.5)',[-3.9,4.8],[0,6,3.9,4.8]);ln(g,.35,'rgba(214,232,206,.36)',[-4.7,9],[0,10.6,4.7,9]);el(g,'#122022',0,10.9,4.6,.7);ln(g,.28,'#8b9a8e',[0,10.6],[0,20.6]);el(g,'#3f5b52',0,13.4,1.1);
sh(g,lin(g,0,20,0,28,[[0,'#87a08c'],[1,'#304c49']]),[-7.4,24.4],[-3,20,2.4,21.4],[4.6,22.4,8.6,20.6],[7,24,8.4,27.6],[4.6,25.8,2.4,26.8],[-3,28.4,-7.4,24.4]);el(g,'#14262a',-4.8,23.8,.5);for(let i=0;i<4;i++)ln(g,.25,'rgba(20,40,44,.7)',[-2.6+i*1.5,22.2],[-1.7+i*1.5,24.2,-2.6+i*1.5,26.2])};
return{thm:['#04131d','#08242f','#ffffff'],
bg(c){const [X0,Y0,X1,Y1,LD]=A.B4,a=LD?-13:-5,b=LD?113:105,E=b-a;R=rnd(15);
rc(c,lin(c,0,Y0,0,112,[[0,'#030b14'],[.45,'#051b2a'],[.8,'#0b343e'],[1,'#184e4e']]),a,Y0,E,Y1-Y0);
// 은하수
c.save();c.globalCompositeOperation='lighter';A.soft(c,2.6,c=>{c.globalCompositeOperation='lighter';c.translate(50,58);c.rotate(.62);for(let i=60;i-->0;){const x=(R()-.5)*170,y=(R()+R()+R()-1.5)*13,r=8+R()*15,q=['120,190,220','90,170,190','170,205,235','150,150,215'][R()*4|0];c.fillStyle=rad(c,x,y,r,[[0,`rgba(${q},.062)`],[1,`rgba(${q},0)`]]);c.fillRect(x-r,y-r,r*2,r*2)}});c.translate(50,58);c.rotate(.62);for(let i=620;i-->0;){const x=(R()-.5)*170,y=(R()+R()+R()+R()-2)*15,s=R(),q=`rgba(222,244,255,${.12+s*s*.45})`;s>.8?el(c,q,x,y,s>.97?.32:.22):rc(c,q,x,y,.25,.25)}c.globalCompositeOperation='source-over';for(let i=12;i-->0;){const x=(R()-.5)*150,y=2+(R()-.5)*7;c.save();c.translate(x,y);c.scale(2.4,.6);rc(c,rad(c,0,0,9,[[0,'rgba(3,14,26,.34)'],[1,'rgba(3,14,26,0)']]),-9,-9,18,18);c.restore()}c.restore();
for(let i=60;i-->0;){const y=Y0+R()*120;el(c,`rgba(220,240,255,${.12+R()*(y>6&&y<28?.1:.36)})`,a+R()*E,y,.16+R()*.2)}
const V=[68,34],D=[29,31],Q=[60,74];for(const [p,q] of [[V,D],[D,Q],[Q,V]])ln(c,.22,'rgba(200,240,255,.24)',p,q);star(c,...V,.7);star(c,...D,.55);star(c,...Q,.6);
// 먼 도시
A.soft(c,1.6,g=>{sh(g,'#082030',[a,97],[8,90,28,95],[52,86,74,94],[92,88,b,95],[b,130],[a,130]);for(let i=84;i-->0;){const x=a+R()*E,y=97+R()*19;g.fillStyle=['rgba(255,206,130,.7)','rgba(255,236,200,.5)','rgba(120,220,220,.5)','rgba(255,150,120,.42)'][R()*4|0];g.fillRect(x,y,.9+R(),1+R())}},[a,80,b,130]);
for(let i=14;i-->0;){const x=a+R()*E,y=96+R()*18,r=1.6+R()*2.8,q=['255,206,130','130,220,220','255,232,196'][i%3];c.fillStyle=rad(c,x,y,r,[[0,`rgba(${q},.16)`],[.82,`rgba(${q},.14)`],[1,`rgba(${q},0)`]]);c.fillRect(x-r,y-r,r*2,r*2)}
win(c,['#040c16','#040a14','#0a1c2a','#1c3c4a','#447c86'],0,-8);
// 나팔꽃 덩굴(창틀 왼쪽을 타고 오름)
A.soft(c,.3,g=>at(g,0,0,.36,0,g=>{const V='#12302a',L='#4c8060';ln(g,1,'#3c5a5a',[22,360],[15.6,-15]);br(g,[[30,350],[10,300],[26,250],[6,200],[24,150],[8,100],[22,50],[12,4]],4,1.6,V,L);br(g,[[24,150],[54,132],[84,140]],2.6,1.2,V,L);br(g,[[10,300],[50,290],[90,302],[118,296]],2.8,1.2,V,L);
for(const [x,y,a,r,t] of [[20,340,.3,34,.05],[10,316,2.7,34,.05],[14,292,-.4,32,.08],[24,258,.3,34,.14],[16,236,2.9,30,.1],[8,206,.5,32,.18],[14,178,2.8,28,.15],[24,152,-.6,30,.24],[12,120,2.6,28,.24],[10,98,.3,30,.28],[20,66,2.9,26,.2],[22,48,.2,28,.16],[14,20,2.4,22,.16],[12,6,-.8,20,.2],[56,132,1.2,26,.24],[84,140,.4,22,.36],[50,290,1.3,30,.08],[88,302,.6,28,.14],[118,296,-.2,20,.28],[70,296,-1.2,24,.14]])lv(g,x,y,a+(R()-.5)*.3,r,t,.9);
sd(g,30,238,-.35,30,16,0);sd(g,26,128,-.75,28,14.5,1);sd(g,62,284,-1.05,28,15,1);sd(g,24,312,.55,25,13,0);bu(g,88,136,-.5,18);bu(g,112,292,-.6,18);bu(g,22,190,.4,18);mg(g,34,90,14,-.5,.46,0)}),[-12,-8,54,137]);veil(c)},
// 풍경은 창살에 매달려 아주 느리게 흔들린다(위의 '다음' 사탕에 매달린 것처럼 보이지 않게 창틀 꼭대기까지 잇지 않는다)
live(c,tm,wx,wy,K){if(PK!==K){PK=K;P0=document.createElement('canvas');P0.width=Math.ceil(19*K);P0.height=Math.ceil(32*K);const g=P0.getContext('2d');g.scale(K,K);g.translate(9,2);g.lineCap=g.lineJoin='round';bell(g)}
const y=-5.4,h=37.4*K;c.translate(wx(80),wy(y));c.rotate(Math.sin(tm*.7)*.022+Math.sin(tm*.31+1)*.014);c.strokeStyle='#7f8f86';c.lineWidth=.3*K;c.beginPath();c.moveTo(0,0);c.lineTo(0,h);c.stroke();c.drawImage(P0,-9*K,h-2*K)}}
};
