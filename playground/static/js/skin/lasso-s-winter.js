/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 계절 옷 '겨울'(12·1·2월): 얼음빛 성운과 오리온자리. 네 귀에는 눈 얹힌 솔가지와 솔방울, 고드름, 눈더미에 앉은 눈오리와 마른 풀, 서리꽃 핀 가지. 바닥 테에는 얇은 눈
(window.NRS=window.NRS||{})['lasso-s-winter']=A=>{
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
gr=(g,x,y,h,k,c,s,m,z=1,f=.42)=>{const Q=cv([[x,y],[x+k*.1,y-h*.5],[x+k*.42,y-h*.9],[x+k*.95,y-h],[x+k*1.4,y-h*.9]],9),n=Q.length;Q.forEach(([u,v],i)=>{if(i)ln(g,1.6-i/n,c,Q[i-1],[u,v])});for(let i=n*f|0;i<n;i++){const [u,v]=Q[i],[a,b]=Q[i-1],d=Math.atan2(v-b,u-a),t=(i/n-f)/(1-f),l=m*Math.sin(.35+t*2.5);for(let j=4*z;j-->0;){const e=d+(j%2?1:-1)*(.22+R()*.38),q=l*(.55+R()*.6);ln(g,.8,mix(s[0],s[1],R()),[u,v],[u+Math.cos(e)*q*.6,v+Math.sin(e)*q*.6,u+Math.cos(e)*q,v+Math.sin(e)*q+q*.3])}}},
cap=(b,W,H,c,a)=>{b.save();b.globalCompositeOperation='darken';b.globalAlpha=a;b.fillStyle=c;b.fillRect(-8,-8,W+16,H+16);b.restore()},
con=(b,x,y,k,P,L,c)=>{const q=i=>[x+P[i][0]*k,y+P[i][1]*k];for(const l of L)for(let i=1;i<l.length;i++){const [a,d]=q(l[i-1]),[u,v]=q(l[i]),m=Math.hypot(u-a,v-d),e=6/m;ln(b,1,`rgba(${c},.36)`,[a+(u-a)*e,d+(v-d)*e],[u-(u-a)*e,v-(v-d)*e])}
P.forEach((p,i)=>{const [u,v]=q(i),t=p[2],r=11*t;b.fillStyle=rad(b,u,v,r,[[0,`rgba(${c},.8)`],[.2,`rgba(${c},.3)`],[1,`rgba(${c},0)`]]);b.fillRect(u-r,v-r,r*2,r*2);el(b,'#fff',u,v,1.7*t);for(const [a,d] of [[1,0],[0,1]])for(const s of [-1,1])ln(b,.6,`rgba(${c},.55)`,[u,v],[u+a*s*8*t,v+d*s*8*t])})},
fin=(g,l,x,y,d,a=.6)=>{const k=g.canvas,w=k.width,h=k.height,s=A.S,[o,q]=A.mk(w,h,1);q.drawImage(k,0,0);q.globalCompositeOperation='destination-out';q.drawImage(k,x*s,y*s);q.globalCompositeOperation='source-in';q.fillStyle=l;q.fillRect(0,0,w,h);g.save();g.globalCompositeOperation='source-atop';g.fillStyle=d;g.fillRect(-200,-200,400,400);g.setTransform(1,0,0,1,0,0);g.globalAlpha=a;g.drawImage(o,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-over';g.shadowColor='rgba(0,0,8,.75)';g.shadowBlur=7*s;g.drawImage(k,0,0);g.restore()};
const T='#1a1822',L='#6d6a80';
// 솔잎 한 다발: a 쪽으로 부채처럼. 뒤에서 앞으로 밝아진다
const nd=(g,x,y,a,r,n=64,w=3.3)=>{for(let i=0;i<n;i++){const t=i/n,b=a+(R()+R()-1)*w*.62,l=r*(.68+.4*R()),u=x+Math.cos(b)*l,v=y+Math.sin(b)*l+l*.1;ln(g,1.35-t*.35,mix(['#061820','#0c2f38','#1a4e52','#367472'][t*4|0],'#a5dce0',R()*.14),[x,y],[(x+u)/2+(R()-.5)*4,(y+v)/2+2,u,v])}};
// 눈: 줄 P 위에 도톰하게 앉는다(혹이 두셋, 밑은 살짝 처짐). f 가 있으면 그 높이까지 채운 눈더미
const sn=(g,P,t,d=.25,f)=>{const Q=cv(P,18),n=Q.length-1,k=R()*7,U=[],D=[];Q.forEach(([x,y],i)=>{const u=i/n,e=f?1:Math.min(1,u*4,(1-u)*4),E=Math.sqrt(e*(2-e));U.push([x,y-t*E*(.62+.26*Math.sin(u*8+k)+.16*Math.sin(u*19+k*3))]);D.push([x,f||y+t*d*E*(.7+Math.max(0,Math.sin(u*13+k*2)))])});
g.save();tr(g,[...U,...[...D].reverse()]);g.clip();U.forEach(([x,y],i)=>{const v=D[i][1],z=(U[i+1]||U[i])[0];g.fillStyle=lin(g,0,y,0,f?y+46:v,[[0,'#cddbef'],[.22,'#9cb4d8'],[.6,'#6884b6'],[1,f?'#2b3e6e':'#425c92']]);g.fillRect(Math.min(x,z)-.5,y-1,Math.abs(z-x)+1,v-y+2)});ln(g,1.5,'rgba(255,255,255,.42)',...U);g.restore();return U};
// 고드름
const ic=(g,x,y,w,h)=>{sh(g,lin(g,x-w/2,0,x+w/2,0,[[0,'rgba(150,196,240,.8)'],[.3,'rgba(236,248,255,.95)'],[.55,'rgba(120,168,222,.65)'],[1,'rgba(64,104,176,.85)']]),[x-w/2,y],[x-w*.42,y+h*.3,x-w*.12,y+h*.55,x+w*.06,y+h],[x+w*.2,y+h*.5,x+w*.46,y+h*.28,x+w/2,y]);ln(g,.8,'rgba(255,255,255,.9)',[x-w*.18,y+2],[x-w*.14,y+h*.4,x,y+h*.82])};
// 솔방울
const cone=(g,x,y,r,a)=>{g.save();g.translate(x,y);g.rotate(a);el(g,'#150e14',0,0,r*.74,r*1.05);for(let j=0;j<7;j++){const v=-r*.9+j*r*.31,k=r*.78*Math.sqrt(Math.max(0,1-(v/r/1.12)**2)),m=j&1?4:3;for(let i=0;i<m;i++){const u=(i-(m-1)/2)*k*.56;el(g,mix('#2a1c20','#8a6a56',.62-.17*(i-(m-1)/2)-.05*j+R()*.08),u,v,k*.32+.4,r*.19);ln(g,.8,'rgba(228,206,192,.4)',[u-k*.24,v-r*.02],[u,v-r*.2,u+k*.24,v-r*.02])}}g.restore()};
// 눈오리(눈집게로 찍은 것): 몸통·머리·부리·꼬리
const duck=(g,x,y)=>{const S=(a,b,...P)=>sh(g,lin(g,x-6,y+a,x+5,y+b,[[0,'#eef5fd'],[.45,'#b4c8e6'],[1,'#5f7bb2']]),...P.map(q=>q.map((v,i)=>v+(i&1?y:x))));el(g,'rgba(20,34,80,.5)',x-3.4,y+4.6,11,2.8,.42);S(-10,8,[-13,0],[-14,-7,-2,-8],[8,-8,14,-13],[18,-6,14,1],[10,7,0,6],[-11,6,-13,0]);S(-22,-4,[-14,-11],[-14,-19.5,-6,-19.5],[1.5,-19.5,1.5,-12],[1.5,-5,-6,-5],[-14,-5,-14,-11]);S(-14,-8,[-12,-14],[-18,-13.6,-19,-11.6],[-17,-9.4,-12,-9.6]);el(g,'#1c2748',x-7.6,y-13.6,1.3,1.5);ln(g,.9,'rgba(60,84,140,.55)',[x+1,y-3],[x+7,y+1,x+12,y-4])};
// 서리꽃 가지: 갈라지며 가늘어진다
const fr=(g,x,y,a,l,w)=>{const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l,m=(R()-.5)*l*.3,p=(x+u)/2-Math.sin(a)*m,q=(y+v)/2+Math.cos(a)*m;ln(g,w,T,[x,y],[p,q,u,v]);ln(g,w*.55,'#a9c0e2',[x-w*.3,y-w*.3],[p-w*.3,q-w*.3,u-w*.2,v-w*.2]);
for(let i=l/2|0;i-->0;){const t=R(),X=x+(u-x)*t,Y=y+(v-y)*t,b=a+(R()<.5?-1:1)*(.6+R()*.7),e=1.5+R()*3.4;ln(g,.7,`rgba(226,240,255,${.35+R()*.5})`,[X,Y],[X+Math.cos(b)*e,Y+Math.sin(b)*e])}
if(l>8){const n=l>20?3:2;for(let i=0;i<n;i++)fr(g,u,v,a+(i-(n-1)/2)*(.62+R()*.3)+(R()-.5)*.3,l*(.6+R()*.18),w*.62)}};
const dim=(g,x,y)=>rad(g,x,y,200,[[0,'rgba(8,16,44,0)'],[.5,'rgba(8,14,40,.12)'],[1,'rgba(6,10,30,.62)']]);
return{bg:['#070f20','#101f38','#050a16'],neb:'#22466b #2f5573 #3b5679 #2b3e65 #233964 #2f4d6b #415b75 #476079 #354d69 #2a3e64 #384e6a #496179 #3e536c #0d192c #0d1b2c #0d192d #0d192c'.split(' '),core:'150,184,220',side:['#8fd8ff','#5f8dff','#6fb4ff','#a9c4ff'],rim:['#a8ecff','#6fa8ff','#c4d2ff'],
far:['#7fcfff','#cfe2ff','#dfeaff','#7f9cff'],bk:['#7fcfff','#b9ccff','#dcecff'],st:['#dff1ff','#c4d6ff','#eef6ff'],dc:'#eaf4ff',band:['120,200,255','140,160,255','210,225,255'],sw:[1,0,0,.6],
sky(b,W,H){cap(b,W,H,'#7c9cc4',.45);con(b,W*.52,H*.2,W*.3,[[.2,.1,1],[.7,.14,.8],[.42,.5,.8],[.5,.465,.9],[.58,.43,.8],[.3,.92,.75],[.8,.88,1.05]],[[0,2,5],[1,4,6],[0,1],[2,3,4],[5,6]],'214,232,255')},
strip(g,W){R=rnd(31);const P=[];for(let x=-10;x<W+30;x+=34)P.push([x,-2-R()*4]);sn(g,P,2.5,0,2);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(6,12,40,.3)';g.fillRect(0,-40,W,40)},
cor:[g=>{R=rnd(5);
br(g,[[-10,14],[22,22],[56,26],[90,42],[112,46]],9,2.6,T,L);br(g,[[24,22],[36,44],[34,72],[42,96]],5,2,T,L);br(g,[[56,26],[74,14],[94,12]],3.6,1.6,T,L);
const C=[[42,98,1.7,26],[34,70,2.6,21],[37,48,.3,21],[94,12,.1,23],[72,15,-.6,16],[112,46,.5,25],[92,42,1.7,22],[66,29,1.6,19],[20,24,2,17]];for(const [x,y,a,r] of C)nd(g,x,y,a,r);
cone(g,54,44,9.5,.25);
sn(g,[[-10,9],[12,15],[34,20],[54,23]],11);sn(g,[[64,10],[82,5],[108,9]],10);sn(g,[[80,33],[100,35],[126,46]],11);sn(g,[[22,68],[36,72],[56,90]],10);sn(g,[[30,38],[44,42],[56,52]],8);
for(const [x,y,a,r] of [[114,48,.75,20],[96,14,.4,17],[44,92,1.2,20]])nd(g,x,y,a,r,12,1.8);
fin(g,'#cfe6ff',-1,-1.3,dim(g,140,140))},
g=>{R=rnd(21);for(let i=16;i-->0;)ic(g,-130+i*8.4+R()*5,0,3+R()*3,8+R()*16);
for(const [x,w,h] of [[-124,6,17],[-108,8,30],[-94,6,14],[-80,10,46],[-66,7,22],[-54,9,36],[-41,12,62],[-27,8,30],[-15,10,44],[-5,8,26]])ic(g,x,Math.max(0,(x+34)*.3),w,h);
sn(g,[[-138,-2],[-104,1],[-60,-1],[-26,6],[12,26]],9,.6);
fin(g,'#cfe6ff',1,-1,dim(g,-140,140))},
g=>{R=rnd(9);for(const [x,h,k] of [[20,96,-9],[30,82,20],[44,74,-14],[52,88,26],[66,52,18],[36,56,34]])gr(g,x,-14,h-14,k,'#6a6276',['#6a637c','#dfe4f2'],7,1,.5);
sn(g,[[-14,-70],[8,-66],[34,-46],[62,-30],[96,-12],[138,6]],6,0,14);duck(g,80,-24);
sn(g,[[-14,-34],[20,-28],[52,-14],[86,-3],[120,9]],5,0,14);
fin(g,'#cfe6ff',-1,1,dim(g,140,-140))},
g=>{R=rnd(21);fr(g,-14,-14,-2.05,36,5.2);fr(g,-46,-14,-2.2,17,3);
sn(g,[[14,-46],[-10,-42],[-40,-26],[-84,-9],[-136,7]],7,0,14);sn(g,[[14,-22],[-24,-18],[-62,-6],[-104,8]],4,0,14);
fin(g,'#cfe6ff',1,1,dim(g,-140,-140))}]}
};
