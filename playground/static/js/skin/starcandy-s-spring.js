/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 계절 옷 '봄'(3·4·5월): 병 너머 창밖은 봄밤의 동네. 흐린 창 불빛 위로 목련 가지, 돌담에 늘어진 개나리, 창턱에는 튤립 화분
(window.NRS=window.NRS||{})['starcandy-s-spring']=A=>{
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
veil=(c,q='4,4,20',a=.3)=>{A.jarPath(c);c.fillStyle=lin(c,0,-4,0,136,[[0,`rgba(${q},${a*.3})`],[.45,`rgba(${q},${a*.8})`],[1,`rgba(${q},${a})`]]);c.fill()},
wal=(g,a,b,f,n,k,c,d)=>{const T=[];for(let x=a-4;x<b+9;x+=8)T.push([x,f(x)]);sh(g,lin(g,0,88,0,122,[[0,k],[1,mix(k,'#03030c',.55)]]),...T,[b+9,132],[a-4,132]);for(let j=n;j-->0;)for(let x=a-3-R()*4;x<b+2;){const w=3.4+R()*4.2,y=f(x)+2.9+j*4.3+(R()-.5)*.5,e=mix(c,d,R()*.8+(j?0:.2));sh(g,lin(g,0,y-2,0,y+2,[[0,e],[1,mix(e,k,.55)]]),[x+.4,y+1],[x+.1,y-1.4,x+1.4,y-1.7],[x+w*.5,y-2.3,x+w-1,y-1.6],[x+w-.1,y,x+w-.6,y+1.4],[x+w*.5,y+2.1,x+.4,y+1]);x+=w+.4}},
pet=(g,a,w,h,c,d)=>{g.save();g.rotate(a);sh(g,lin(g,-w,0,w,-h*.4,[[0,c],[.5,mix(c,d,.15)],[1,d]]),[0,0],[-w*1.1,-h*.2,-w*1.05,-h*.78,-w*.1,-h],[w*1.05,-h*.8,w*1.1,-h*.2,0,0]);ln(g,h*.028,'rgba(90,50,80,.35)',[0,-h*.1],[w*.12,-h*.5,0,-h*.9]);g.restore()},
mok=(g,x,y,h,a,o,c='#d9c6cb',d='#8a6b85')=>at(g,x,y,1,a,g=>{const B='#2c2040';for(const [b,z] of [[-.62,.9],[.6,.92],[0,1]])pet(g,b*o,h*.27,h*z,mix(c,B,.42),mix(d,B,.45));for(const [b,z] of [[-.34,.95],[.36,.93],[.02,.86]])pet(g,b*o,h*.28,h*z,c,d);el(g,'#4a3a44',0,.3,h*.12,h*.1)}),
bun=(g,x,y,h,a)=>at(g,x,y,1,a,g=>{sh(g,lin(g,-h*.25,0,h*.25,0,[[0,'#8d8080'],[1,'#443a48']]),[0,0],[-h*.34,-h*.3,-h*.2,-h*.8,0,-h],[h*.2,-h*.8,h*.34,-h*.3,0,0])});
const tul=(g,x,y,k,h,c,d)=>{ln(g,1.1,'#2c4c40',[x,y],[x+k*.2,y-h*.6,x+k,y-h]);at(g,x+k,y-h,1,k*.03,g=>{for(const [a,w] of [[-.3,2.5],[.3,2.5],[0,2.9]])pet(g,a,w,9.4,a?mix(c,d,.35):c,d)})};
return{thm:['#120c24','#2a1736','#ffffff'],
bg(c){const [X0,Y0,X1,Y1,LD]=A.B4,a=LD?-13:-5,b=LD?113:105,E=b-a;R=rnd(12);
rc(c,lin(c,0,Y0,0,112,[[0,'#0d0a1e'],[.4,'#1f1338'],[.72,'#42244c'],[1,'#6e3e56']]),a,Y0,E,Y1-Y0);
A.soft(c,2.6,g=>{for(let i=9;i-->0;)el(g,'rgba(226,136,170,.11)',a+R()*E,48+R()*30,24+R()*14,4+R()*3);sh(g,'#2e1c40',[a,92],[8,80,28,83],[44,68,64,80],[84,74,b,86],[b,130],[a,130]);sh(g,'#1c1230',[a,103],[14,95,38,98],[70,90,b,97],[b,130],[a,130]);for(let i=22;i-->0;){const x=a+R()*E,y=84+R()*18;g.fillStyle=['rgba(255,208,128,.7)','rgba(255,184,120,.55)','rgba(255,232,190,.5)','rgba(196,214,255,.35)'][R()*4|0];g.fillRect(x,y,1.5+R()*1.6,2+R()*1.4)}},[a,34,b,130]);
for(let i=8;i-->0;){const x=44+R()*(b-44),y=80+R()*20,r=.9+R()*1.3;c.fillStyle=rad(c,x,y,r,[[0,'rgba(255,220,160,.6)'],[.4,'rgba(255,204,136,.26)'],[1,'rgba(255,196,126,0)']]);c.fillRect(x-r,y-r,r*2,r*2)}
// 돌담과 개나리(꽃은 어두운 것부터 밝은 것 차례로)
A.soft(c,.6,g=>{const f=x=>104.6+Math.sin(x*.06)*.8,F=[[],[],[],[],[],[]];wal(g,a,b,f,4,'#1c1434','#2c2246','#4a3a5c');
for(let i=58;i-->0;){const x=a+(i+R())/58*E,z=.6+.55*Math.exp(-(((x-8)/28)**2))+.16*Math.sin(x*.15+1),y=f(x)+R()*2,k=(R()-.45)*22*z,h=(5+R()*14)*z,P=cv([[x,y],[x+k*.35,y-h],[x+k*.95,y-h*.55],[x+k*1.3,y+(R()*9-1)*z]],6);ln(g,.4,'#33243a',...P);P.forEach(([p,q],j)=>{if(j>1)for(let n=R()<.4?2:1;n-->0;)F[R()**1.5*(q>y?4:6)|0].push([p+(R()-.5)*2.6,q+(R()-.5)*2.4,.75+R()*.45,R()*2])})}
F.forEach((L,i)=>{g.fillStyle=mix('#38281f','#a88b46',i/5);for(const [x,y,r,t] of L){g.beginPath();for(const u of [t,t+1.57]){g.moveTo(x+r*Math.cos(u),y+r*Math.sin(u));g.ellipse(x,y,r,r*.42,u,0,7)}g.fill()}})},[a,80,b,126]);
// 목련
A.soft(c,.42,g=>{const T='#1c1326',L='#5a4660';br(g,[[X1+6,66],[96,58],[80,56],[62,46],[44,44]],4,1,T,L);br(g,[[92,57],[82,42],[72,34]],2.2,.8,T,L);br(g,[[70,51],[58,58],[46,62],[34,60]],2,.7,T,L);br(g,[[X1+6,46],[98,40],[90,30]],2.4,.8,T,L);br(g,[[52,45],[42,36],[34,34]],1.4,.6,T,L);
for(const [x,y,h,a,o] of [[72,34,12,-.2,1],[44,44,11.5,-.7,1.1],[34,60,11,-.5,.8],[90,31,11.5,.12,.9],[58,46,10,.25,1.3],[82,47,10.5,.35,1.2],[48,61,9.5,.3,1],[97,56,11,.2,1.1],[34,34,8,-.5,.6]])mok(g,x,y,h,a,o);
for(const [x,y,h,a] of [[62,56,4.4,.5],[78,40,4,-.8],[40,37,4,.3],[86,56,4.6,.1],[96,40,4.4,.7],[54,60,3.8,-.4]])bun(g,x,y,h,a)},[24,12,b,74]);
win(c,['#0c0818','#0a0716','#1c1430','#3a2c50','#7c5f86'],0,-8);
// 튤립 화분
A.soft(c,.3,g=>{el(g,'rgba(4,0,12,.55)',21,133.6,13,1.7);for(const [x,k,h] of [[17,-10,24],[24,11,26],[20,-3,20],[22,4,30],[18,-14,14],[25,15,15]])sh(g,lin(g,x+k,118-h,x,120,[[0,'#41684f'],[1,'#16282c']]),[x-1.6,120],[x-1.6+k*.2,120-h*.6,x+k,120-h],[x+1.6+k*.5,120-h*.4,x+1.6,120]);
tul(g,20,119,-8,27,'#a85a70','#54243f');tul(g,21,119,1,34,'#b88f50','#62382a');tul(g,22,119,9,26,'#a05c80','#4b2246');
sh(g,lin(g,11,0,31,0,[[0,'#4e3238'],[.3,'#7c4f49'],[1,'#281826']]),[12.4,121],[14.4,132.6],[21,134.4,27.6,132.6],[29.6,121]);sh(g,lin(g,10,0,32,0,[[0,'#5c3c42'],[.3,'#92625a'],[1,'#301e2a']]),[11,117.6],[11.4,121.6],[21,123.4,30.6,121.6],[31,117.6],[21,119,11,117.6])},[2,72,48,137]);veil(c)},
// 열한 초에 한 번 목련 꽃잎 한 장이 진다
live(c,tm,wx,wy,K){const n=Math.floor(tm/11),t=(tm/11-n)*1.6;if(t>1)return;const s=t*8+n;c.translate(wx(38+n*.618%1*54+Math.sin(s)*6),wy(48+t*78));c.rotate(Math.sin(s+1)*.8+n);c.scale(K,K*(.5+.45*Math.abs(Math.cos(t*6+n))));c.globalAlpha=.55*Math.min(1,t*8,(1-t)*8);sh(c,'#b79db0',[-3,0],[-2.4,-2.4,1.6,-2.2,3.2,-.4],[1.8,1.8,-1.6,1.9,-3,0]);ln(c,.3,'rgba(110,70,100,.5)',[-2.4,0],[2,-.5])}}
};
