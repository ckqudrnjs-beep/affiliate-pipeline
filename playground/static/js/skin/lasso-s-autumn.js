/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 계절 옷 '가을'(9·10·11월): 호박빛과 자줏빛 성운, 카시오페이아. 네 귀에는 감 두 알 달린 가지, 은행 가지, 낙엽 더미와 도토리, 억새와 잠자리. 바닥 테에는 구르는 잎
(window.NRS=window.NRS||{})['lasso-s-autumn']=A=>{
let {rad,lin}=A,
R=0,
mix=(a,b,t)=>'#'+[1,3,5].map(i=>{const p=parseInt(a.substr(i,2),16);return Math.max(0,Math.min(255,Math.round(p+(parseInt(b.substr(i,2),16)-p)*t))).toString(16).padStart(2,0)}).join(''),
rnd=s=>()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,
el=(g,c,x,y,a,b=a,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()},
tr=(g,P)=>{g.beginPath();P.forEach((q,i)=>i?q.length>4?g.bezierCurveTo(...q):q.length>2?g.quadraticCurveTo(...q):g.lineTo(...q):g.moveTo(...q))},
ln=(g,w,c,...P)=>{tr(g,P);g.strokeStyle=c;g.lineWidth=w;g.stroke()},
sh=(g,c,...P)=>{tr(g,P);g.closePath();g.fillStyle=c;g.fill()},
cv=(P,n=8)=>{const Q=[];for(let i=0;i<P.length-1;i++){const p=P[i-1]||P[i],q=P[i],r=P[i+1],s=P[i+2]||r;for(let k=0;k<n;k++){const t=k/n,f=j=>.5*(2*q[j]+(r[j]-p[j])*t+(2*p[j]-5*q[j]+4*r[j]-s[j])*t*t+(3*q[j]-p[j]-3*r[j]+s[j])*t*t*t);Q.push([f(0),f(1)])}}Q.push(P[P.length-1]);return Q},
br=(g,P,a,b,c,l)=>{const Q=cv(P);for(const [h,o,k] of [[c,0,1],[l,.2,.4]])for(let i=1;i<Q.length;i++){const w=(a+(b-a)*i/Q.length)*(1+.14*Math.sin(i*1.9)),[x,y]=Q[i-1],[u,v]=Q[i];ln(g,w*k,h,[x-o*w*.6,y-o*w],[u-o*w*.6,v-o*w])}return Q},
bl=(g,x,y,h,k,w,c,d)=>{sh(g,lin(g,x,y,x+k,y-h,[[0,d],[1,c]]),[x-w,y],[x-w*.6+k*.1,y-h*.6,x+k,y-h],[x+w*.9+k*.25,y-h*.5,x+w,y])},
gr=(g,x,y,h,k,c,s,m,z=1,f=.42)=>{const Q=cv([[x,y],[x+k*.1,y-h*.5],[x+k*.42,y-h*.9],[x+k*.95,y-h],[x+k*1.4,y-h*.9]],9),n=Q.length;Q.forEach(([u,v],i)=>{if(i)ln(g,1.6-i/n,c,Q[i-1],[u,v])});for(let i=n*f|0;i<n;i++){const [u,v]=Q[i],[a,b]=Q[i-1],d=Math.atan2(v-b,u-a),t=(i/n-f)/(1-f),l=m*Math.sin(.35+t*2.5);for(let j=4*z;j-->0;){const e=d+(j%2?1:-1)*(.22+R()*.38),q=l*(.55+R()*.6);ln(g,.8,mix(s[0],s[1],R()),[u,v],[u+Math.cos(e)*q*.6,v+Math.sin(e)*q*.6,u+Math.cos(e)*q,v+Math.sin(e)*q+q*.3])}}},
lf=(g,x,y,a,r,w,b,c,d,l,e=.7,m=5)=>{const n=14,U=[],D=[],C=[],H=[];for(let i=0;i<=n;i++){const t=i/n,k=b*Math.sin(t*1.9)*r,h=w*Math.pow(Math.sin(Math.PI*Math.pow(t,e)),.85);H.push(h);C.push([t*r,k]);U.push([t*r,k-h]);D.unshift([t*r,k+h])}g.save();g.translate(x,y);g.rotate(a);sh(g,lin(g,0,-w,0,w*.4,[[0,c],[1,mix(c,d,.6)]]),...U,...[...C].reverse());sh(g,lin(g,0,-w*.2,0,w,[[0,mix(c,d,.6)],[1,d]]),...C,...D);ln(g,.9,l,...C);for(let i=1;i<m;i++){const j=i/m*n|0,[p,q]=C[j],k=Math.min(n,j+2);for(const s of [-1,1])ln(g,.5,l,[p,q],[p+r*.08,q+s*H[j]*.36,C[k][0],C[k][1]+s*H[k]*.84])}g.restore()},
cap=(b,W,H,c,a)=>{b.save();b.globalCompositeOperation='darken';b.globalAlpha=a;b.fillStyle=c;b.fillRect(-8,-8,W+16,H+16);b.restore()},
con=(b,x,y,k,P,L,c)=>{const q=i=>[x+P[i][0]*k,y+P[i][1]*k];for(const l of L)for(let i=1;i<l.length;i++){const [a,d]=q(l[i-1]),[u,v]=q(l[i]),m=Math.hypot(u-a,v-d),e=6/m;ln(b,1,`rgba(${c},.36)`,[a+(u-a)*e,d+(v-d)*e],[u-(u-a)*e,v-(v-d)*e])}
P.forEach((p,i)=>{const [u,v]=q(i),t=p[2],r=11*t;b.fillStyle=rad(b,u,v,r,[[0,`rgba(${c},.8)`],[.2,`rgba(${c},.3)`],[1,`rgba(${c},0)`]]);b.fillRect(u-r,v-r,r*2,r*2);el(b,'#fff',u,v,1.7*t);for(const [a,d] of [[1,0],[0,1]])for(const s of [-1,1])ln(b,.6,`rgba(${c},.55)`,[u,v],[u+a*s*8*t,v+d*s*8*t])})},
fin=(g,l,x,y,d,a=.6)=>{const k=g.canvas,w=k.width,h=k.height,s=A.S,[o,q]=A.mk(w,h,1);q.drawImage(k,0,0);q.globalCompositeOperation='destination-out';q.drawImage(k,x*s,y*s);q.globalCompositeOperation='source-in';q.fillStyle=l;q.fillRect(0,0,w,h);g.save();g.globalCompositeOperation='source-atop';g.fillStyle=d;g.fillRect(-200,-200,400,400);g.setTransform(1,0,0,1,0,0);g.globalAlpha=a;g.drawImage(o,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-over';g.shadowColor='rgba(0,0,8,.75)';g.shadowBlur=7*s;g.drawImage(k,0,0);g.restore()},
gin=(g,x,y,a,r,t,k=1)=>{const c=mix('#5c4a24','#d2a344',t),d=mix('#382817','#936222',t),O=[[0,0]];for(let i=0;i<=34;i++){const b=(i/34-.5)*2.5,q=r*(1-.05*Math.abs(Math.sin(b*8+x))-.42*Math.exp(-(((b+.05)/.1)**2))-.1*b*b);O.push([Math.cos(b)*q,Math.sin(b)*q])}g.save();g.translate(x,y);g.rotate(a);g.scale(1,k);ln(g,1.1,d,[0,0],[-r*.4,r*.05,-r*.72,r*.2]);sh(g,rad(g,0,0,r,[[0,mix(c,d,.45)],[.3,mix(c,d,.15)],[.85,c],[1,mix(c,'#f0e4c0',.4)]]),...O);for(let i=13;i-->0;){const b=(i/12-.5)*2.2,q=r*(.82-.08*b*b);ln(g,.45,i%2?'rgba(84,50,16,.32)':'rgba(255,240,190,.34)',[Math.cos(b)*r*.4,Math.sin(b)*r*.4],[Math.cos(b)*q,Math.sin(b)*q])}g.restore()},
gam=(g,x,y,r,a)=>{g.save();g.translate(x,y);g.rotate(a);const O=[];for(let i=0;i<40;i++){const b=i*.157,q=r*(1+.035*Math.cos(b*4));O.push([Math.cos(b)*q*1.07,Math.sin(b)*q*.95])}sh(g,rad(g,-r*.3,-r*.25,r*1.55,[[0,'#cc8a50'],[.3,'#b0622f'],[.65,'#7a381d'],[1,'#32141a']]),...O);g.save();g.scale(1,1.5);el(g,rad(g,-r*.36,-r*.12,r*.5,[[0,'rgba(255,232,206,.34)'],[1,'rgba(255,232,206,0)']]),-r*.36,-r*.12,r*.5);g.restore();ln(g,1,'rgba(60,20,14,.35)',[r*.12,-r*.7],[r*.34,0,r*.1,r*.8]);
for(const [b,q] of [[2.75,.8],[.4,.8],[1.95,.6],[1.2,.62]])lf(g,0,-r*.84,b,r*q,r*.24,.1,'#8a8850','#3c3c22','rgba(220,220,160,.4)',.7,1);el(g,'#4a3a22',0,-r*.88,r*.2,r*.13);g.restore()};
const T='#22161a',L='#8a6a58';
// 도토리
const ac=(g,x,y,r,a)=>{g.save();g.translate(x,y);g.rotate(a);sh(g,lin(g,-r*.7,0,r*.7,0,[[0,'#c08a4c'],[.35,'#d9a868'],[1,'#5a3018']]),[-r*.72,-r*.1],[-r*.74,r*.8,-r*.3,r*1.15,0,r*1.4],[r*.3,r*1.15,r*.74,r*.8,r*.72,-r*.1]);el(g,'#4a3226',0,-r*.18,r*.92,r*.56);for(let j=0;j<3;j++)for(let i=0;i<5-j;i++)el(g,mix('#6a4a36','#a8826a',.7-i*.14),(i-(4-j)/2)*r*.36,r*.02-j*r*.26,r*.2,r*.13);ln(g,1.3,'#5a4030',[0,-r*.7],[r*.14,-r*1.15]);g.restore()};
const PL=[['#9c7048','#46291f'],['#7c7a48','#33351f'],['#94583a','#40201d'],['#a4835a','#50361f']],lp=(g,x,y,a,r,i)=>lf(g,x,y,a,r,r*.36,(R()-.5)*.3,PL[i][0],PL[i][1],'rgba(250,220,170,.38)',.72,6);
const dim=(g,x,y)=>rad(g,x,y,200,[[0,'rgba(24,8,20,0)'],[.5,'rgba(22,8,20,.14)'],[1,'rgba(12,4,12,.62)']]);
return{bg:['#140a1c','#22112a','#0b0510'],neb:'#5f3919 #673f17 #5c2c36 #4b2254 #3a1f5c #4c2356 #683a18 #7e4d0e #724914 #4e2748 #3b205e #5c3330 #6c4616 #180c14 #1a0c18 #160a1c #140a1e'.split(' '),core:'255,220,176',side:['#ffb84e','#c878b0','#f0a040','#ff9a52'],rim:['#ffc45c','#ec9a54','#ffab4e'],
far:['#ffb866','#e6a0a8','#ffdc96','#b884d8'],bk:['#ffb866','#c98ad0','#ffd8a0'],st:['#ffe6c0','#ecc8e8','#ffdcb8'],dc:'#ffe8c8',band:['255,180,100','190,110,200','255,170,120'],sw:[1,1,0,1],
sky(b,W,H){cap(b,W,H,'#9a6a34',.45);con(b,W*.3,H*.16,W*.38,[[0,0,.8],[.27,.35,.9],[.55,.25,1],[.7,.68,1],[1,.4,.95]],[[0,1,2,3,4]],'255,236,214')},
strip(g,W){R=rnd(29);for(let i=46;i-->0;){const x=R()*W,q=Math.sin(x*.019+2)+Math.sin(x*.047);if(q<0&&R()<.85)continue;const r=4.5+R()*3;R()<.55?gin(g,x,-2-R()*6,R()*6,r,.3+R()*.5,.6+R()*.4):lp(g,x,-2-R()*6,R()*6,r*1.7,R()*4|0)}},
cor:[g=>{R=rnd(5);
br(g,[[-10,12],[20,20],[50,16],[84,28],[114,24]],8.5,2,T,L);br(g,[[24,20],[40,42],[36,70],[46,96]],4.8,1.6,T,L);br(g,[[50,16],[60,32],[70,38]],2.6,1.8,T,L);
for(const [x,y,a,r,i] of [[14,18,1.9,26,1],[52,16,-.5,24,2],[40,44,2.7,24,0],[86,28,1.9,27,2],[36,70,2.4,24,1],[104,26,-.6,20,0],[30,24,.9,22,3]])lp(g,x,y,a,r,i);
ln(g,2,T,[70,38],[73,42,73,46]);gam(g,73,58,13,.08);ln(g,1.8,T,[37,64],[40,70,41,74]);
for(const [x,y,a,r,i] of [[70,38,.3,25,0],[68,38,2.5,20,3],[114,24,.5,26,0],[112,24,1.6,22,1],[46,96,1.9,26,2],[46,94,.7,22,3],[88,30,.8,18,3]])lp(g,x,y,a,r,i);gam(g,22,62,10.5,-.12);lp(g,34,50,2.2,16,3);
fin(g,'#ffe2b8',-1,-1.2,dim(g,140,140),.4)},
g=>{R=rnd(8);const B=[[[10,-6],[-26,10],[-64,12],[-112,26]],[[10,6],[-14,34],[-14,70],[-28,104]],[[-26,10],[-44,34],[-68,52],[-80,56]]];
for(const P of B)br(g,P,6,1.8,T,L);const N=[[-20,10,3],[-44,12,3],[-70,14,4],[-94,20,3],[-112,26,4],[-10,28,3],[-14,52,3],[-18,80,3],[-28,104,4],[-50,40,3],[-80,56,4],[-30,18,2]];
for(let z=0;z<2;z++)for(const [x,y,n] of N)for(let i=n;i-->0;){const a=1.57+(i-(n-1)/2)*.75+(R()-.5)*.5,l=7+R()*6;gin(g,x+Math.cos(a)*l+(R()-.5)*6,y+Math.sin(a)*l+z*2,a,12+R()*4,z?.42+R()*.58:.1+R()*.22,.62+R()*.38)}
fin(g,'#ffecbc',1,-1.2,dim(g,-140,140),.35)},
g=>{R=rnd(3);const top=x=>-46*Math.exp(-(((x-6)/58)**2))-6;for(let z=0;z<3;z++)for(let i=26;i-->0;){const x=-8+R()*(118-z*6),y=6+(top(x)-2)*(z*.32+R()*.34),t=z/2,k=R();if(k<.42)gin(g,x,y,R()*6.3,10+R()*4,.05+t*.6+R()*.2,.5+R()*.5);else{g.save();g.globalAlpha=1;lp(g,x,y,R()*6.3,19+R()*7,R()*4|0);if(z<2){g.globalCompositeOperation='source-atop';el(g,`rgba(16,6,14,${.3-z*.16})`,x,y,20)}g.restore()}}
ac(g,40,-34,7,.5);ac(g,55,-27,6.2,-1.1);ac(g,17,-52,6,.2);
fin(g,'#ffe2b8',-1,1,dim(g,140,-140),.4)},
g=>{R=rnd(6);for(let i=20;i-->0;){const x=8-R()*70;bl(g,x,8,50+R()*60,-(R()*60-10),1.8+R(),mix('#4a4428','#a89458',R()),'#1c1618')}
for(const [x,h,k] of [[-14,116,-26],[-26,96,-34],[-6,92,-10],[-40,78,-38],[-22,74,-18],[-52,58,-34]])gr(g,x,6,h,k,'#8a7448',['#8a705c','#f0dfc6'],13,3,.5);
// 고추잠자리: 위에서 비스듬히 본 날개 넷과 가는 몸통
g.save();g.translate(-60,-104);g.rotate(-.62);for(const [x,a,l] of [[2,-1.32,25],[-3,-1.86,23],[2,1.12,21],[-3,1.66,19]]){g.save();g.translate(x,0);g.rotate(a);sh(g,lin(g,0,0,l,0,[[0,'rgba(255,240,220,.5)'],[1,'rgba(255,232,206,.78)']]),[0,0],[l*.3,-3.6,l*.86,-4.4,l,-.6],[l*.96,3,l*.5,3,0,0]);ln(g,.8,'rgba(92,48,34,.6)',[0,0],[l*.5,-2,l,-.6]);g.restore()}ln(g,3,'#7a3426',[2,0],[-28,1.6]);ln(g,1,'#c07050',[2,-.6],[-27,1]);el(g,'#8a4030',2,0,5.4,3.4);el(g,'#4c2420',8.4,0,3,3.2);g.restore();
for(let i=9;i-->0;){const x=-4-R()*74;R()<.5?gin(g,x,4-R()*10,R()*6,9+R()*4,.4+R()*.4,.7):lp(g,x,4-R()*10,R()*6,18,R()*4|0)}
fin(g,'#ffe8c8',1,-1,dim(g,-140,-140),.4)}]}
};
