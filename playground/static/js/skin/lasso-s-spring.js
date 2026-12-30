/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 계절 옷 '봄'(3·4·5월): 분홍과 연보라 성운과 북두칠성. 네 귀에는 벚꽃 가지, 목련 가지, 풀밭의 흰민들레와 제비꽃, 버들강아지(금색 코어와 헷갈리는 노란 꽃은 쓰지 않는다). 바닥 테에는 떨어진 꽃잎
(window.NRS=window.NRS||{})['lasso-s-spring']=A=>{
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
lf=(g,x,y,a,r,w,b,c,d,l,e=.7,m=5)=>{const n=14,U=[],D=[],C=[],H=[];for(let i=0;i<=n;i++){const t=i/n,k=b*Math.sin(t*1.9)*r,h=w*Math.pow(Math.sin(Math.PI*Math.pow(t,e)),.85);H.push(h);C.push([t*r,k]);U.push([t*r,k-h]);D.unshift([t*r,k+h])}g.save();g.translate(x,y);g.rotate(a);sh(g,lin(g,0,-w,0,w*.4,[[0,c],[1,mix(c,d,.6)]]),...U,...[...C].reverse());sh(g,lin(g,0,-w*.2,0,w,[[0,mix(c,d,.6)],[1,d]]),...C,...D);ln(g,.9,l,...C);for(let i=1;i<m;i++){const j=i/m*n|0,[p,q]=C[j],k=Math.min(n,j+2);for(const s of [-1,1])ln(g,.5,l,[p,q],[p+r*.08,q+s*H[j]*.36,C[k][0],C[k][1]+s*H[k]*.84])}g.restore()},
at=(g,x,y,s,a,f)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);f(g);g.restore()},
cap=(b,W,H,c,a)=>{b.save();b.globalCompositeOperation='darken';b.globalAlpha=a;b.fillStyle=c;b.fillRect(-8,-8,W+16,H+16);b.restore()},
con=(b,x,y,k,P,L,c)=>{const q=i=>[x+P[i][0]*k,y+P[i][1]*k];for(const l of L)for(let i=1;i<l.length;i++){const [a,d]=q(l[i-1]),[u,v]=q(l[i]),m=Math.hypot(u-a,v-d),e=6/m;ln(b,1,`rgba(${c},.36)`,[a+(u-a)*e,d+(v-d)*e],[u-(u-a)*e,v-(v-d)*e])}
P.forEach((p,i)=>{const [u,v]=q(i),t=p[2],r=11*t;b.fillStyle=rad(b,u,v,r,[[0,`rgba(${c},.8)`],[.2,`rgba(${c},.3)`],[1,`rgba(${c},0)`]]);b.fillRect(u-r,v-r,r*2,r*2);el(b,'#fff',u,v,1.7*t);for(const [a,d] of [[1,0],[0,1]])for(const s of [-1,1])ln(b,.6,`rgba(${c},.55)`,[u,v],[u+a*s*8*t,v+d*s*8*t])})},
fin=(g,l,x,y,d,a=.6)=>{const k=g.canvas,w=k.width,h=k.height,s=A.S,[o,q]=A.mk(w,h,1);q.drawImage(k,0,0);q.globalCompositeOperation='destination-out';q.drawImage(k,x*s,y*s);q.globalCompositeOperation='source-in';q.fillStyle=l;q.fillRect(0,0,w,h);g.save();g.globalCompositeOperation='source-atop';g.fillStyle=d;g.fillRect(-200,-200,400,400);g.setTransform(1,0,0,1,0,0);g.globalAlpha=a;g.drawImage(o,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-over';g.shadowColor='rgba(0,0,8,.75)';g.shadowBlur=7*s;g.drawImage(k,0,0);g.restore()},
pet=(g,a,w,h,c,d)=>{g.save();g.rotate(a);sh(g,lin(g,-w,0,w,-h*.4,[[0,c],[.5,mix(c,d,.15)],[1,d]]),[0,0],[-w*1.1,-h*.2,-w*1.05,-h*.78,-w*.1,-h],[w*1.05,-h*.8,w*1.1,-h*.2,0,0]);ln(g,h*.028,'rgba(90,50,80,.35)',[0,-h*.1],[w*.12,-h*.5,0,-h*.9]);g.restore()},
mok=(g,x,y,h,a,o,c='#d9c6cb',d='#8a6b85')=>at(g,x,y,1,a,g=>{const B='#2c2040';for(const [b,z] of [[-.62,.9],[.6,.92],[0,1]])pet(g,b*o,h*.27,h*z,mix(c,B,.42),mix(d,B,.45));for(const [b,z] of [[-.34,.95],[.36,.93],[.02,.86]])pet(g,b*o,h*.28,h*z,c,d);el(g,'#4a3a44',0,.3,h*.12,h*.1)}),
bun=(g,x,y,h,a)=>at(g,x,y,1,a,g=>{sh(g,lin(g,-h*.25,0,h*.25,0,[[0,'#8d8080'],[1,'#443a48']]),[0,0],[-h*.34,-h*.3,-h*.2,-h*.8,0,-h],[h*.2,-h*.8,h*.34,-h*.3,0,0])});
const T='#23151f',L='#8a6a76';
// 꽃잎 한 장(끝이 살짝 갈라진 벚꽃 잎)
const pt=(g,r)=>{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-r*.3,-r*.2,-r*.72,-r*.62,-r*.2,-r);g.lineTo(0,-r*.87);g.lineTo(r*.2,-r);g.bezierCurveTo(r*.72,-r*.62,r*.3,-r*.2,0,0)};
// 벚꽃 한 송이: 옆으로 눕힌 정도 k, 뒤에 있을수록 어둡게 d
const fl=(g,x,y,r,k=1,d=0)=>{const D='#4a2450',c=q=>mix(q,D,d);g.save();g.translate(x,y);g.rotate(R()*6);g.scale(1,k);const a=R()*6;for(let i=0;i<5;i++){g.save();g.rotate(a+i*1.2566+(R()-.5)*.16);pt(g,r*(.94+R()*.12));g.fillStyle=rad(g,0,0,r,[[0,c('#b0426e')],[.28,c('#d987a9')],[.7,c('#eebdd0')],[1,c('#f9e2eb')]]);g.fill();g.strokeStyle=`rgba(130,36,88,${.5-d*.3})`;g.lineWidth=.7;g.stroke();ln(g,r*.1,`rgba(196,92,140,${.4-d*.3})`,[r*.05,-r*.2],[r*.3,-r*.5,r*.3,-r*.84]);g.restore()}
for(let i=9;i-->0;){const b=i*.7+R()*.3,q=r*(.3+R()*.22);ln(g,.6,c('#c25a80'),[0,0],[Math.cos(b)*q,Math.sin(b)*q]);el(g,c('#f3d98a'),Math.cos(b)*q,Math.sin(b)*q,.9)}g.restore()};
const bud=(g,x,y,a,l)=>{const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l+2;ln(g,1,'#6d5a3c',[x,y],[(x+u)/2+1,(y+v)/2-1,u,v]);g.save();g.translate(u,v);g.rotate(a);el(g,'#b4567c',3.4,0,4.2,3);el(g,'#dc8fb0',3.8,-.9,3,1.5);el(g,'#5a3a3c',-.2,0,2,1.8);g.restore()};
const dim=(g,x,y)=>rad(g,x,y,200,[[0,'rgba(24,8,44,0)'],[.5,'rgba(22,8,40,.14)'],[1,'rgba(14,4,28,.6)']]);
return{bg:['#150922','#22103c','#0c0517'],neb:'#7c3450 #763a58 #683c66 #4c3878 #5c386c #6e3a58 #663e5e #543870 #483a7c #583c74 #683e66 #72465a #60384c #26122a #20102e #1e1234 #26122a'.split(' '),core:'212,150,214',side:['#ffb0d4','#b08cff','#e6a0ff','#ff9cc0'],rim:['#ffc4dc','#c2a0ff','#ff9fc4'],
far:['#ff9cc8','#ffd6e6','#ffe2a8','#c79bff'],bk:['#ff9cc8','#c9a4ff','#ffd2e2'],st:['#ffe0ee','#dcc8ff','#ffe9d0'],dc:'#ffe2ee',band:['255,150,200','190,140,255','255,190,215'],sw:[1,1,.5,.8],
sky(b,W,H){cap(b,W,H,'#a87ea8',.45);con(b,W*.36,H*.15,W*.4,[[0,.62,.9],[.2,.4,1],[.36,.36,.95],[.52,.34,.7],[.55,.58,.85],[.88,.6,.9],[.94,.28,1]],[[0,1,2,3,4,5,6,3]],'255,228,240')},
strip(g,W){R=rnd(41);for(let i=150;i-->0;){const x=R()*W,q=Math.sin(x*.021+1)+.6*Math.sin(x*.057);if(q<-.1&&R()<.8)continue;const h=2+Math.max(0,q)*5;g.save();g.translate(x,-1.5-R()*h);g.rotate(R()*6);g.scale(1,.45+R()*.45);g.fillStyle=mix('#6a3a60','#e2abc6',R()*.6+(i<60?.4:0));pt(g,4.6+R()*2.4);g.fill();g.restore()}},
cor:[g=>{R=rnd(5);
const M=br(g,[[-10,10],[20,20],[50,22],[82,36],[112,40]],8.5,2.2,T,L),N=br(g,[[24,20],[38,42],[38,68],[48,94]],4.8,1.6,T,L);br(g,[[50,22],[66,10],[90,8]],3.4,1.4,T,L);br(g,[[82,36],[92,52],[108,60]],2.8,1.2,T,L);
for(const [x,y,a] of [[60,24,1.9],[98,38,1.2],[40,56,.5],[34,76,2.4],[74,12,-.2],[104,58,.9],[48,90,1.3],[70,30,1.5]]){bud(g,x,y,a,9+R()*6);if(R()<.7)bud(g,x,y,a+.5,8+R()*6)}
for(const [x,y,a,r] of [[108,40,-.5,17],[88,8,-.7,14],[46,90,2,16],[22,24,1.9,13]])lf(g,x,y,a,r,r*.26,.12,'#8a6a4c','#3a2430','rgba(230,190,170,.4)');
const C=[[30,24,3],[62,20,3],[44,46,3],[88,12,3],[86,40,4],[38,74,4],[110,42,3],[104,62,2],[48,96,3]];
for(const [x,y,n] of C)for(let i=n-1;i-->0;)fl(g,x+(R()-.5)*22,y+(R()-.5)*18,8.5+R()*2,.5+R()*.4,.32+R()*.2);
for(const [x,y,n] of C)for(let i=n-1;i-->0;)fl(g,x+(i-(n-2)/2)*11+(R()-.5)*6,y+(R()-.5)*15,10+R()*1.8,.72+R()*.28,.03+R()*.1);
fin(g,'#ffd9ea',-1,-1.2,dim(g,140,140),.45)},
g=>{R=rnd(8);br(g,[[14,80],[-18,68],[-54,70],[-98,54]],8,2.2,T,L);br(g,[[-18,68],[-34,48],[-58,38]],3.6,1.5,T,L);br(g,[[14,96],[-8,108],[-26,108],[-38,98]],4.4,1.5,T,L);br(g,[[-54,70],[-74,80],[-92,78]],2.6,1.2,T,L);
for(const [x,y,h,a] of [[-40,62,14,.4],[-76,62,13,-.3],[-16,108,12,.5],[-44,42,11,.3],[-92,78,15,-.7]])bun(g,x,y,h,a);
for(const [x,y,h,a,o] of [[-6,68,33,.3,1.1],[-58,39,31,-.22,.9],[-98,55,33,-.4,1.05],[-38,99,30,-.3,1.25]])mok(g,x,y,h,a,o,'#fbeeee','#b07ca2');
fin(g,'#ffeef4',1,-1.2,dim(g,-140,140),.4)},
g=>{R=rnd(3);for(let i=34;i-->0;){const x=-6+R()*R()*110,h=(26+R()*52)*(1-x/190);bl(g,x,8,h,(R()-.42)*34,1.8+R()*1.2,mix('#1d4a3a','#6fae6a',R()*.8),'#0c2220')}
// 흰민들레: 핀 꽃 하나, 홀씨 하나
const dd=(x,y,h,k,f)=>{ln(g,2,'#5d7a4a',[x,y],[x+k*.2,y-h*.6,x+k,y-h]);ln(g,.8,'#a9c48a',[x-.5,y],[x+k*.2-.5,y-h*.6,x+k-.5,y-h]);x+=k;y-=h;if(f){for(let i=60;i-->0;){const a=R()*6.3,q=9.5*Math.sqrt(.25+R()*.75);ln(g,.45,'rgba(236,228,246,.5)',[x,y],[x+Math.cos(a)*q,y+Math.sin(a)*q]);for(let j=3;j-->0;){const b=a+(j-1)*.5;ln(g,.5,'rgba(250,244,255,.6)',[x+Math.cos(a)*q,y+Math.sin(a)*q],[x+Math.cos(a)*q+Math.cos(b)*2.4,y+Math.sin(a)*q+Math.sin(b)*2.4])}}el(g,'#8a7a5c',x,y,1.8)}
else{el(g,'#4d6a3c',x,y+4,4,4);for(let j=0;j<3;j++)for(let i=18-j*5;i-->0;){const a=-3.3+i/(17-j*5)*3.5+R()*.1,q=(10-j*2.4);ln(g,1.5,mix(['#7c7490','#a9a2b8','#cfc8b4'][j],'#f4f0ff',R()*.25),[x,y+2],[x+Math.cos(a)*q,y+1+Math.sin(a)*q*.72])}}};
dd(30,4,64,12,1);dd(58,4,40,10,0);
// 제비꽃
for(const [x,h,k] of [[14,44,-8],[44,30,-6],[82,26,8],[74,38,4]]){ln(g,1.2,'#5d7a5a',[x,4],[x+k*.2,-h*.8,x+k*.8,-h-4],[x+k*1.2,-h-6,x+k*1.2,-h]);g.save();g.translate(x+k*1.2,-h);g.rotate(k*.03);for(const [a,q] of [[-.5,7],[.5,7],[-1.7,6],[1.7,6],[3.14,7.6]]){g.save();g.rotate(a);sh(g,lin(g,0,0,0,-q,[[0,'#e8dcff'],[.3,'#7d58c4'],[1,'#a98be6']]),[0,0],[-q*.6,-q*.4,-q*.45,-q,0,-q],[q*.45,-q,q*.6,-q*.4,0,0]);g.restore()}el(g,'#d8c8a0',0,.6,1.3);g.restore()}
for(let i=14;i-->0;){const x=-6+R()*104;bl(g,x,8,16+R()*22,(R()-.4)*20,2+R(),mix('#2f6a4a','#8fce7c',R()),'#123026')}
fin(g,'#ffe0f0',-1,-1,dim(g,140,-140),.35)},
g=>{R=rnd(6);for(const P of [[[-20,10],[-26,-34],[-40,-72],[-44,-108]],[[-8,10],[-10,-30],[-14,-66],[-8,-98]],[[-34,10],[-50,-22],[-76,-52],[-88,-82]],[[-26,-34],[-38,-46],[-62,-90],[-66,-104]]]){const Q=br(g,P,3.4,1.1,'#3a1c26','#a06a5e'),n=Q.length;let s=1;for(let i=7;i<n;i+=3){const [x,y]=Q[i],[u,v]=Q[i-1],a=Math.atan2(y-v,x-u);s=-s;const b=a+s*.5,q=4.4+R()*2.2,X=x+Math.cos(b)*(q+1),Y=y+Math.sin(b)*(q+1);g.save();g.translate(X,Y);g.rotate(b);el(g,'#2c1a22',-q*.75,0,q*.5,q*.5);el(g,'#77728c',0,0,q*1.15,q*.62);el(g,'#b9b4c8',q*.1,-q*.12,q*.95,q*.44);el(g,'#e9e4ee',q*.2,-q*.22,q*.55,q*.2);for(let j=12;j-->0;){const c=(R()-.5)*4.4,l=q*.75;ln(g,.45,'rgba(240,236,250,.6)',[Math.cos(c)*l,Math.sin(c)*l*.6],[Math.cos(c)*l*1.65,Math.sin(c)*l*1.05])}g.restore()}}
for(let i=20;i-->0;){const x=6-R()*R()*100;bl(g,x,8,16+R()*30*(1+x/150),(R()-.6)*24,1.8+R(),mix('#24573f','#7fbe74',R()),'#0e2822')}
fin(g,'#ffe0f0',1,-1,dim(g,-140,-140),.35)}]}
};
