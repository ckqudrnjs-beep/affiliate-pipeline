/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 계절 옷 '여름'(6·7·8월): 청록 성운을 비스듬히 가르는 은하수와 여름 대삼각형. 네 귀에는 나팔꽃 덩굴, 청포도 한 송이, 강아지풀과 토끼풀, 연잎과 연꽃 봉오리
(window.NRS=window.NRS||{})['lasso-s-summer']=A=>{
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
at=(g,x,y,s,a,f)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);f(g);g.restore()},
cap=(b,W,H,c,a)=>{b.save();b.globalCompositeOperation='darken';b.globalAlpha=a;b.fillStyle=c;b.fillRect(-8,-8,W+16,H+16);b.restore()},
con=(b,x,y,k,P,L,c)=>{const q=i=>[x+P[i][0]*k,y+P[i][1]*k];for(const l of L)for(let i=1;i<l.length;i++){const [a,d]=q(l[i-1]),[u,v]=q(l[i]),m=Math.hypot(u-a,v-d),e=6/m;ln(b,1,`rgba(${c},.36)`,[a+(u-a)*e,d+(v-d)*e],[u-(u-a)*e,v-(v-d)*e])}
P.forEach((p,i)=>{const [u,v]=q(i),t=p[2],r=11*t;b.fillStyle=rad(b,u,v,r,[[0,`rgba(${c},.8)`],[.2,`rgba(${c},.3)`],[1,`rgba(${c},0)`]]);b.fillRect(u-r,v-r,r*2,r*2);el(b,'#fff',u,v,1.7*t);for(const [a,d] of [[1,0],[0,1]])for(const s of [-1,1])ln(b,.6,`rgba(${c},.55)`,[u,v],[u+a*s*8*t,v+d*s*8*t])})},
fin=(g,l,x,y,d,a=.6)=>{const k=g.canvas,w=k.width,h=k.height,s=A.S,[o,q]=A.mk(w,h,1);q.drawImage(k,0,0);q.globalCompositeOperation='destination-out';q.drawImage(k,x*s,y*s);q.globalCompositeOperation='source-in';q.fillStyle=l;q.fillRect(0,0,w,h);g.save();g.globalCompositeOperation='source-atop';g.fillStyle=d;g.fillRect(-200,-200,400,400);g.setTransform(1,0,0,1,0,0);g.globalAlpha=a;g.drawImage(o,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-over';g.shadowColor='rgba(0,0,8,.75)';g.shadowBlur=7*s;g.drawImage(k,0,0);g.restore()},
lv=(g,x,y,a,r,t,k=1)=>{t=.1+t*.8;const c=mix('#16483c','#6fbe74',t),d=mix('#0b2c28','#2c7a54',t),H=s=>[[0,0],[-r*.2,-s*r*.12,-r*.24,-s*r*.5,r*.08,-s*r*.55],[r*.36,-s*r*.58,r*.6,-s*r*.2,r,s*r*.03]];g.save();g.translate(x,y);g.rotate(a);g.scale(1,k);sh(g,lin(g,0,-r*.6,r*.3,r*.1,[[0,c],[1,mix(c,d,.6)]]),...H(1));sh(g,lin(g,0,0,r*.2,r*.6,[[0,mix(c,d,.7)],[1,d]]),...H(-1));const w='rgba(190,232,180,.34)';ln(g,1,w,[0,0],[r*.5,r*.03,r*.96,0]);for(const s of [-1,1]){ln(g,.7,w,[0,0],[r*.02,s*r*.2,r*.06,s*r*.46]);ln(g,.7,w,[r*.1,0],[r*.3,s*r*.12,r*.4,s*r*.42]);ln(g,.6,w,[r*.4,0],[r*.55,s*r*.06,r*.66,s*r*.2])}g.restore()},
mg=(g,x,y,r,a,k,h)=>{const [c,d]=h?['#8f6be0','#5a3aa8']:['#6f86f2','#3a46b4'];g.save();g.translate(x,y);g.rotate(a);g.scale(1,k);const O=[];for(let i=0;i<40;i++){const b=i*.157,q=r*(1+.03*Math.cos(b*5)+.012*Math.sin(b*13));O.push([Math.cos(b)*q,Math.sin(b)*q])}
sh(g,rad(g,0,0,r*1.04,[[0,'#fff3c8'],[.12,'#fbeefc'],[.26,mix(c,'#ffffff',.55)],[.5,c],[.84,d],[.95,mix(d,c,.6)],[1,mix(c,'#ffffff',.3)]]),...O);for(let i=0;i<5;i++){const b=i*1.2566+.63,p=.16;sh(g,rad(g,0,0,r,[[.1,'rgba(255,246,255,.85)'],[.6,'rgba(232,222,255,.42)'],[1,'rgba(232,222,255,0)']]),[Math.cos(b-.4)*r*.12,Math.sin(b-.4)*r*.12],[Math.cos(b-p)*r*.6,Math.sin(b-p)*r*.6,Math.cos(b)*r*.96,Math.sin(b)*r*.96],[Math.cos(b+p)*r*.6,Math.sin(b+p)*r*.6,Math.cos(b+.4)*r*.12,Math.sin(b+.4)*r*.12]);ln(g,.7,'rgba(24,20,90,.3)',[Math.cos(b+.63)*r*.3,Math.sin(b+.63)*r*.3],[Math.cos(b+.6)*r*.6,Math.sin(b+.6)*r*.6,Math.cos(b+.63)*r*.97,Math.sin(b+.63)*r*.97])}
el(g,'#e8c86a',0,0,r*.09);g.restore()};
const V='#1d3b2a',Vl='#6fa468',N='#123';
// 옆모습 나팔과 봉오리(꼬인 줄)
const sd=(g,x,y,a,l,r)=>{g.save();g.translate(x,y);g.rotate(a);sh(g,lin(g,0,0,l,0,[[0,'#cfd4ee'],[.5,'#8d9cf0'],[1,'#4450bc']]),[0,-2],[l*.5,-2.6,l*.78,-r*.5,l,-r],[l+r*.34,0,l,r],[l*.78,r*.5,l*.5,2.6,0,2]);el(g,'#2e3592',l,0,r*.3,r);el(g,'#5c6adc',l-.6,0,r*.2,r*.8);ln(g,1,'rgba(226,228,255,.7)',[l,-r],[l+r*.36,0,l,r]);el(g,'#3f7a4a',-1,0,3.4,2.8);g.restore()};
const bu=(g,x,y,a,l)=>{g.save();g.translate(x,y);g.rotate(a);sh(g,lin(g,0,-3,0,3,[[0,'#a9b6fa'],[1,'#4a50b8']]),[0,-2.2],[l*.5,-4,l,0],[l*.5,4,0,2.2]);for(let i=0;i<3;i++)ln(g,.7,'rgba(240,240,255,.6)',[l*(.18+i*.2),-2.4],[l*(.34+i*.2),-.4,l*(.36+i*.2),2.2]);for(const s of [-1,0,1])sh(g,'#4f8f56',[-2,s*1.4],[l*.2,s*3.4,l*.42,s*3.2],[l*.16,s*.6,-2,s*1.4+1]);g.restore()};
const cu=(g,x,y,a,r)=>{const P=[[x,y]];for(let i=0;i<26;i++){const t=i/25,b=a+1.8-t*10,q=r*(1-t*.8);P.push([x+Math.cos(a)*r*2.1+Math.cos(b)*q,y+Math.sin(a)*r*2.1+Math.sin(b)*q])}ln(g,1.1,'#7fb878',...P)};
// 포도잎: 다섯 갈래에 잔 톱니
const gl=(g,x,y,a,r,t)=>at(g,x,y,1,a,g=>{const c=mix('#1c4a3a','#74b077',t),d=mix('#0b2826','#2f6e4c',t),O=[],G=(b,m,w)=>Math.exp(-(((b-m)/w)**2)),q=b=>r*(.42+.56*G(b,0,.36)+.42*(G(b,1.02,.36)+G(b,-1.02,.36))+.2*(G(b,2.05,.42)+G(b,-2.05,.42)));for(let i=0;i<76;i++){const b=(i/76-.5)*6.283,l=q(b)*(1+.05*Math.sin(b*21+x));O.push([Math.cos(b)*l,Math.sin(b)*l])}sh(g,lin(g,-r*.4,-r,r*.3,r,[[0,c],[1,d]]),...O);
for(const b of [0,1.02,-1.02,2.05,-2.05]){const l=q(b)*.92,u=Math.cos(b),v=Math.sin(b);ln(g,1,'rgba(196,236,184,.36)',[0,0],[u*l,v*l]);for(const s of [-1,1])for(const t of [.35,.62])ln(g,.6,'rgba(196,236,184,.28)',[u*l*t,v*l*t],[u*l*(t+.26)-v*s*l*.24,v*l*(t+.26)+u*s*l*.24])}});
// 연잎: 비스듬히 본 둥근 잎(테가 물결지고 밑에 두께)
const lo=(g,x,y,w,h,a,t,k)=>{ln(g,2.6,'#1c4238',[x,y],[x+k*.3,y*.4,x+k,10]);ln(g,.9,'#5f9a7a',[x-.7,y],[x+k*.3-.7,y*.4,x+k-.7,10]);at(g,x,y,1,a,g=>{const c=mix('#1f5e54','#7cc6a0',t),d=mix('#0a2a2c','#2b7460',t),O=[];for(let i=0;i<48;i++){const b=i*.131,q=1+.045*Math.sin(b*7+x)+.03*Math.sin(b*3+y);O.push([Math.cos(b)*w*q,Math.sin(b)*h*q+Math.cos(b*2+x)*h*.13])}sh(g,mix(d,'#02141a',.45),...O.map(([u,v])=>[u*.97,v+h*.2]));sh(g,lin(g,-w*.6,-h,w*.5,h,[[0,c],[1,d]]),...O);
for(let i=0;i<15;i++){const [u,v]=O[i*3.2|0];ln(g,.8,'rgba(208,248,222,.26)',[0,-h*.1],[u*.5,v*.42-h*.1,u*.94,v*.94])}ln(g,1.1,'rgba(214,255,232,.34)',...O.slice(24,44));el(g,'rgba(220,250,226,.5)',0,-h*.1,w*.06,h*.12)})};
const vine=(g,P,a=3)=>br(g,P,a,1.3,V,Vl);
const dim=(g,x,y)=>rad(g,x,y,200,[[0,'rgba(2,20,30,0)'],[.5,'rgba(2,18,28,.14)'],[1,'rgba(2,10,20,.62)']]);
return{bg:['#04121e','#072638','#020a12'],neb:'#0c4446 #0e3e42 #0e4438 #123e4e #143658 #1a305e #163a56 #0e4040 #0f4438 #12443a #143c4c #183660 #1c3264 #061c20 #061c20 #061a24 #081a26'.split(' '),flow:1,core:'112,205,205',side:['#5ff0d8','#3f9cff','#4fe0c0','#5fc8ff'],rim:['#8ffce6','#4fc4ff','#7fa8ff'],
far:['#4fe0c8','#a8f0ff','#d8fff0','#6aa4ff'],bk:['#4fe0c8','#6ab4ff','#a8fff0'],st:['#c8fff0','#bfe0ff','#dcfff8'],dc:'#d4fff2',band:['80,230,210','90,170,255','150,240,255'],sw:[1,.8,.8,.5],
// 은하수: 왼쪽 위에서 오른쪽 아래로. 흐린 띠, 어두운 틈, 잔별
sky(b,W,H){cap(b,W,H,'#28545e',.66);R=rnd(17);const L=Math.hypot(W,H),a=Math.atan2(H*1.05,W*.95);b.save();b.translate(W*.5,H*.47);b.rotate(a);b.globalCompositeOperation='lighter';for(let i=90;i-->0;){const x=(R()-.5)*L*1.05,y=(R()+R()+R()-1.5)*58,r=30+R()*52,c=['150,180,255','130,160,235','200,210,255','175,165,255'][R()*4|0];b.fillStyle=rad(b,x,y,r,[[0,`rgba(${c},.052)`],[1,`rgba(${c},0)`]]);b.fillRect(x-r,y-r,r*2,r*2)}
for(let i=1500;i-->0;){const x=(R()-.5)*L*1.05,y=(R()+R()+R()+R()-2)*66,s=R();b.fillStyle=`rgba(${190+R()*65|0},240,255,${.25+s*s*.7})`;const q=s>.98?2:s>.84?1.3:.85;b.fillRect(x,y,q,q)}
b.globalCompositeOperation='source-over';for(let i=22;i-->0;){const x=(R()-.5)*L*.9,y=8+Math.sin(x*.012)*14+(R()-.5)*22,r=22+R()*34;b.fillStyle=rad(b,x,y,r,[[0,'rgba(2,12,20,.2)'],[1,'rgba(2,12,20,0)']]);b.save();b.translate(x,y);b.scale(2.2,.7);b.translate(-x,-y);b.fillRect(x-r,y-r,r*2,r*2);b.restore()}b.restore();
con(b,W*.3,H*.14,W*.42,[[.9,.15,1.1],[.1,.02,.9],[.33,1,1],[.28,.27,.6],[.5,.5,.7],[.45,.04,.6],[0,.36,.6]],[[1,0,2],[1,3,4],[5,3,6]],'214,255,248')},
strip(g,W){R=rnd(23);for(let i=130;i-->0;){const x=R()*W,q=Math.sin(x*.017+.6)+Math.sin(x*.041);if(q<-.3&&R()<.8)continue;bl(g,x,2,4+R()*8,(R()-.5)*9,1+R(),mix('#1d5a4a','#6cc08a',R()),'#0a2a28')}},
cor:[g=>{R=rnd(5);const M=vine(g,[[-10,14],[22,20],[54,12],[86,26],[118,20]],3.6);vine(g,[[22,20],[38,46],[26,74],[42,108]]);
for(const [x,y,a,r,t,k] of [[8,14,.9,24,.1,.9],[30,20,.2,26,.2,.8],[52,14,1.9,24,.25,.9],[84,24,-.3,24,.3,.8],[34,40,2.6,24,.2,.9],[28,72,.2,22,.35,.8],[30,70,2.5,20,.3,.9],[100,22,1.2,24,.45,.9],[40,102,1.9,24,.5,.85],[66,14,.5,22,.5,.9],[118,20,.2,17,.6,.8],[40,48,.6,22,.5,.9]])lv(g,x,y,a+(R()-.5)*.3,r,t,k);
cu(g,112,22,1.1,5.5);cu(g,44,106,-.3,5);cu(g,60,14,1.7,4.5);bu(g,96,24,1.9,15);bu(g,30,84,1.7,13);
sd(g,34,46,2.05,20,9);mg(g,72,36,14,-.4,.86,0);mg(g,36,22,10,.2,.62,1);
fin(g,'#d2fff0',-1,-1.2,dim(g,140,140),.4)},
g=>{R=rnd(9);br(g,[[14,-6],[-22,12],[-66,6],[-112,22]],6,1.8,'#241f1c','#7d7a58');br(g,[[-22,12],[-10,44],[-16,84]],3.4,1.3,'#241f1c','#7d7a58');
for(const [x,y,a,r,t] of [[-16,8,2.2,34,.1],[-92,10,2.4,30,.2],[-50,2,1.3,32,.14],[-8,46,1.1,32,.3],[-110,22,2.5,24,.5]])gl(g,x,y,a,r,t);cu(g,-112,24,1.5,6);cu(g,-17,86,1.8,6);
// 포도 한 송이: 뒤알부터
ln(g,2,'#4a5a3a',[-62,8],[-60,20,-62,30]);for(let z=0;z<2;z++)[4,5,6,5,5,4,3,2,1].forEach((n,j)=>{for(let i=n-z;i-->0;){const x=-62+(i-(n-z-1)/2)*10.6+(R()-.5)*2.4+j*.5,y=27+j*8.3+(R()-.5)*2+(z?3:0),q=.45+z*.35+R()*.2;el(g,rad(g,x-2,y-2.6,8.6,[[0,mix('#234a38','#c2dc98',q)],[.4,mix('#1c4034','#86b06a',q)],[1,mix('#0c2628','#2f5a3c',q)]]),x,y,5.9,6.5);if(z)el(g,'rgba(240,255,228,.55)',x-2.1,y-2.7,1.3,1.7,-.6)}});gl(g,-70,14,1.9,25,.62);
fin(g,'#d2fff0',1,-1.2,dim(g,-140,140),.4)},
g=>{R=rnd(3);for(let i=22;i-->0;){const x=-6+R()*96;bl(g,x,8,(34+R()*52)*(1-x/170),(R()-.36)*44,2+R()*1.4,mix('#1a5a48','#5fb47c',R()*.8),'#08262a')}
for(const [x,h,k] of [[14,98,16],[30,88,30],[46,72,34],[24,70,-12],[66,54,30]])gr(g,x,6,h,k,'#4f8f5c',['#5f9c5a','#d6e6a0'],7,2.4,.62);
for(let i=26;i-->0;){const x=-4+R()*112,y=-1-R()*(20-x*.12),a=R()*2;for(let j=3;j-->0;){const b=a+j*2.09;el(g,mix('#1f6a4c','#74c48a',R()*.7),x+Math.cos(b)*3.4,y+Math.sin(b)*2.4,3.3,2.5,b);ln(g,.6,'rgba(214,246,214,.5)',[x+Math.cos(b)*2.2,y+Math.sin(b)*1.6],[x+Math.cos(b)*4.4,y+Math.sin(b)*3])}}
for(const [x,y] of [[56,-26],[84,-20],[36,-32]]){ln(g,1.1,'#5a9464',[x,2],[x+1,y*.5,x,y]);for(let i=34;i-->0;){const a=R()*6.3,q=R()*5.6;ln(g,1.3,mix('#8fa8a0','#f2f6ee',.3+R()*.5-(Math.sin(a)*q)*.05),[x+Math.cos(a)*q*.6,y+Math.sin(a)*q*.6],[x+Math.cos(a)*q,y+Math.sin(a)*q-1])}}
fin(g,'#d2fff0',-1,-1,dim(g,140,-140),.35)},
g=>{R=rnd(6);lo(g,-100,-44,30,10,.1,.2,12);
// 봉오리: 길게 오므린 꽃잎
ln(g,2.2,'#24503e',[-74,-84],[-78,-40,-64,10]);ln(g,.8,'#7fb38c',[-74.7,-84],[-78.7,-40,-64.7,10]);at(g,-74,-82,1,-.1,g=>{for(const [a,w,h,c,d] of [[-.32,8,27,'#8496a0','#34505a'],[.34,8,28,'#8a9ca4','#34505a'],[0,8.6,33,'#a2b4b6','#42646a'],[-.17,7.4,29,'#eaf0e8','#7c9c92'],[.19,7,28,'#d4e0d8','#688a82']]){g.save();g.rotate(a);sh(g,lin(g,-w,-h,w*.4,0,[[0,c],[1,d]]),[0,1],[-w*1.5,-h*.3,-w*.8,-h*.78,0,-h],[w*.8,-h*.78,w*1.5,-h*.3,0,1]);ln(g,.7,'rgba(255,255,255,.34)',[0,-3],[w*.2,-h*.5,0,-h*.92]);g.restore()}});
lo(g,-8,-84,38,14,-.16,.34,-8);lo(g,-44,-46,45,16,.06,.62,4);el(g,'rgba(240,255,255,.6)',-56,-49,2.4,1.5);el(g,'rgba(240,255,255,.5)',-31,-42,1.6,1);lo(g,-108,-10,27,7,-.04,.5,0);
fin(g,'#d2fff0',1,-1,dim(g,-140,-140),.4)}]}
};
