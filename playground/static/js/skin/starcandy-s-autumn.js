/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 계절 옷 '가을'(9·10·11월): 병 너머 창밖은 노을 끝의 산마을. 까치밥 남은 감나무 가지와 까치 한 마리, 창턱에는 옹기에 심은 소국과 은행잎(사탕처럼 보이는 둥근 열매는 작고 어둡게만)
(window.NRS=window.NRS||{})['starcandy-s-autumn']=A=>{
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
lf=(g,x,y,a,r,w,b,c,d,l,e=.7,m=5)=>{const n=14,U=[],D=[],C=[],H=[];for(let i=0;i<=n;i++){const t=i/n,k=b*Math.sin(t*1.9)*r,h=w*Math.pow(Math.sin(Math.PI*Math.pow(t,e)),.85);H.push(h);C.push([t*r,k]);U.push([t*r,k-h]);D.unshift([t*r,k+h])}g.save();g.translate(x,y);g.rotate(a);sh(g,lin(g,0,-w,0,w*.4,[[0,c],[1,mix(c,d,.6)]]),...U,...[...C].reverse());sh(g,lin(g,0,-w*.2,0,w,[[0,mix(c,d,.6)],[1,d]]),...C,...D);ln(g,.9,l,...C);for(let i=1;i<m;i++){const j=i/m*n|0,[p,q]=C[j],k=Math.min(n,j+2);for(const s of [-1,1])ln(g,.5,l,[p,q],[p+r*.08,q+s*H[j]*.36,C[k][0],C[k][1]+s*H[k]*.84])}g.restore()},
gin=(g,x,y,a,r,t,k=1)=>{const c=mix('#5a4a2c','#c8a05e',t),d=mix('#36281b','#885f36',t),O=[[0,0]];for(let i=0;i<=34;i++){const b=(i/34-.5)*2.5,q=r*(1-.05*Math.abs(Math.sin(b*8+x))-.42*Math.exp(-(((b+.05)/.1)**2))-.1*b*b);O.push([Math.cos(b)*q,Math.sin(b)*q])}g.save();g.translate(x,y);g.rotate(a);g.scale(1,k);ln(g,1.1,d,[0,0],[-r*.4,r*.05,-r*.72,r*.2]);sh(g,rad(g,0,0,r,[[0,mix(c,d,.45)],[.3,mix(c,d,.15)],[.85,c],[1,mix(c,'#f0e4c0',.4)]]),...O);for(let i=13;i-->0;){const b=(i/12-.5)*2.2,q=r*(.82-.08*b*b);ln(g,.45,i%2?'rgba(84,50,16,.32)':'rgba(255,240,190,.34)',[Math.cos(b)*r*.4,Math.sin(b)*r*.4],[Math.cos(b)*q,Math.sin(b)*q])}g.restore()},
gam=(g,x,y,r,a)=>{g.save();g.translate(x,y);g.rotate(a);const O=[];for(let i=0;i<40;i++){const b=i*.157,q=r*(1+.035*Math.cos(b*4));O.push([Math.cos(b)*q*1.07,Math.sin(b)*q*.95])}sh(g,rad(g,-r*.3,-r*.25,r*1.55,[[0,'#cc8a50'],[.3,'#b0622f'],[.65,'#7a381d'],[1,'#32141a']]),...O);g.save();g.scale(1,1.5);el(g,rad(g,-r*.36,-r*.12,r*.5,[[0,'rgba(255,232,206,.34)'],[1,'rgba(255,232,206,0)']]),-r*.36,-r*.12,r*.5);g.restore();ln(g,1,'rgba(60,20,14,.35)',[r*.12,-r*.7],[r*.34,0,r*.1,r*.8]);
for(const [b,q] of [[2.75,.8],[.4,.8],[1.95,.6],[1.2,.62]])lf(g,0,-r*.84,b,r*q,r*.24,.1,'#8a8850','#3c3c22','rgba(220,220,160,.4)',.7,1);el(g,'#4a3a22',0,-r*.88,r*.2,r*.13);g.restore()},
veil=(c,q='4,4,20',a=.3)=>{A.jarPath(c);c.fillStyle=lin(c,0,-4,0,136,[[0,`rgba(${q},${a*.3})`],[.45,`rgba(${q},${a*.8})`],[1,`rgba(${q},${a})`]]);c.fill()};
const PL=[['#a06a36','#48261c'],['#80723a','#33301e'],['#94502e','#40201c'],['#a87f40','#52341c']];
// 소국 한 송이: 꽃잎 세 겹
const pom=(g,x,y,r,t)=>{for(const [k,n,q] of [[.78,13,0],[.5,9,.3],[.24,6,.62]])for(let i=n;i-->0;){const b=i/n*6.283+k*5+x;el(g,mix('#34182f','#c98aa4',t*.62+q*.5+(Math.sin(b)<0?.1:-.06)),x+Math.cos(b)*r*k,y+Math.sin(b)*r*k*.86,r*.3,r*.17,b)}};
return{thm:['#150b16','#281628','#ffffff'],
bg(c){const [X0,Y0,X1,Y1,LD]=A.B4,a=LD?-13:-5,b=LD?113:105,E=b-a;R=rnd(18);
rc(c,lin(c,0,Y0,0,108,[[0,'#0c0712'],[.4,'#211022'],[.66,'#4a2029'],[.86,'#86432a'],[1,'#a86a34']]),a,Y0,E,Y1-Y0);
A.soft(c,2.4,g=>{for(let i=9;i-->0;)el(g,'rgba(250,170,98,.13)',a+R()*E,64+R()*20,24+R()*14,1.8+R()*2);sh(g,'#38203a',[a,92],[2,80,24,84],[44,70,62,82],[84,74,b,86],[b,130],[a,130]);sh(g,'#1d1126',[a,102],[24,90,48,97],[76,88,b,98],[b,130],[a,130]);},[a,50,b,130]);
const V=[...Array(16)].map((_,i)=>[a+(i+R())/16*E,99+R()*10,.6+R()*.4]);A.soft(c,.8,g=>{for(const q of V)el(g,'rgba(255,206,124,.6)',...q)},[a,90,b,114]);
// 감나무 가지와 까치
A.soft(c,.4,g=>{const T='#140b18',L='#553f4a';br(g,[[X1+6,28],[96,37],[78,42],[56,52],[34,51],[14,59]],4.4,.9,T,L);br(g,[[78,42],[68,33],[54,30]],1.9,.7,T,L);br(g,[[92,39],[90,54],[82,66]],2,.7,T,L);br(g,[[56,52],[48,62],[46,70]],1.7,.6,T,L);br(g,[[30,51.6],[20,45],[8,44]],1.5,.6,T,L);
for(const [x,y,a,r,i] of [[54,30,2.8,10,0],[66,32,1.9,9,2],[14,59,2.3,10,3],[21,56,1.2,8.5,1],[82,66,1.8,10,0],[91,51,.4,9,2],[8,44,2.9,9,3],[45,69,2.3,9,2],[72,45,1.1,8,1]])lf(g,x,y,a,r,r*.42,(R()-.5)*.3,PL[i][0],PL[i][1],'rgba(240,206,156,.22)',.72,5);
for(const [x,y,r,u,v] of [[69.4,53.4,3.4,68.6,46.4],[91.6,60.8,3.1,89.6,53.6],[30.3,58,2.9,30,51.6]]){ln(g,.9,T,[u,v],[x,v+1,x,y-r*.8]);at(g,x,y,r/13,.05,g=>gam(g,0,0,13,0))}
// 까치
at(g,38,43,.56,-.06,g=>{sh(g,lin(g,-20,0,34,10,[[0,'#090914'],[1,'#22355c']]),[6,-2],[22,5,47,19],[43,23,37,21.5],[18,12,2,8]);ln(g,.7,'rgba(110,150,210,.35)',[12,4],[26,10,42,19]);sh(g,'#0b0b16',[-14,-15],[-9,-24,0,-15],[13,-8,11,4],[3,12,-7,6],[-16,-1,-14,-15]);sh(g,'#b9b4c0',[-12.4,-5],[-13.6,3,-6,6],[3,8,5,2],[-4,1,-12.4,-5]);sh(g,'#aeb2c6',[-3,-11],[7,-8,9.6,-.6],[1,-2,-3,-11]);sh(g,'#0b0b16',[-11,-19.4],[-19,-17.6,-21,-15],[-15,-13.4,-11,-14.4]);el(g,'#cfccd6',-9,-17,.8);ln(g,1.1,'#15101c',[-3,6],[-4,13.6]);ln(g,1.1,'#15101c',[2,6],[2,13.6])})},[a,18,b,82]);
win(c,['#0d070e','#0b060c','#231318','#4a2c2e','#8e6248'],0,-8);
// 옹기에 심은 소국, 떨어진 은행잎
A.soft(c,.3,g=>{el(g,'rgba(6,0,8,.6)',24,133.8,14,1.6);
sh(g,lin(g,12,0,34,0,[[0,'#241418'],[.27,'#76503f'],[.42,'#4c3029'],[1,'#150c12']]),[14,119],[11,127,16,133.4],[23,135,30,133.4],[35,127,32,119]);ln(g,.55,'rgba(206,156,118,.32)',[13.3,126.4],[15.6,124.8,18,126.4],[20.4,128,22.8,126.4],[25.2,124.8,27.6,126.4],[30,128,32.7,126.4]);ln(g,1.3,'#6a4638',[13.2,119.4],[23,122.4,32.8,119.4]);
for(let i=46;i-->0;){const x=23+(R()-.5)*30;el(g,mix('#132420','#43623f',R()),x,117.6+R()*2.6-((x-23)/15)**2*2,1.1+R(),.6+R()*.4,R()*3)}
[[3,6.4],[5,11],[7,14],[7,15.2],[6,13.4]].forEach(([n,w],j)=>{for(let i=n;i-->0;)pom(g,23+((i+.5)/n*2-1)*w+(R()-.5)*1.4,103.6+j*3.2+(R()-.5)*1.4,2.3+R()*.6,.25+j*.13+R()*.2)});
for(const [x,y,a,r,t] of [[53,131,-.2,7.6,.9],[82,129.6,.32,8.4,1]]){el(g,'rgba(6,0,8,.5)',x+r*.3,y+1.7,r*.85,1.1);at(g,x,y,1,0,g=>{g.scale(1,.55);gin(g,0,0,a,r,t)})}el(g,'rgba(6,0,8,.5)',70.4,133.4,5,.9);at(g,66,132.2,1,0,g=>{g.scale(1,.6);lf(g,0,0,-.16,9.4,3.2,.2,'#b0673a','#54281e','rgba(250,214,170,.4)',.72,5)})},[2,96,94,137]);veil(c)},
// 열두 초에 한 번 감잎 한 장이 진다
live(c,tm,wx,wy,K){const n=Math.floor(tm/12),t=(tm/12-n)*1.7;if(t>1)return;const s=t*9+n;c.translate(wx(26+n*.618%1*60+Math.sin(s)*5),wy(57+t*69));c.rotate(Math.sin(s+1)*.9+n);c.scale(K,K*(.5+.45*Math.abs(Math.cos(t*7+n))));c.globalAlpha=.7*Math.min(1,t*8,(1-t)*8);sh(c,n&1?'#8a4a2c':'#80703a',[-3.6,0],[-.8,-5.6,3.4,-.2],[-.4,5.2,-3.6,0]);ln(c,.35,'rgba(250,216,166,.5)',[-4.8,.4],[2.4,-.1])}}
};
