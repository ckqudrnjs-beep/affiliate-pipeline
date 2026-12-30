/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 계절 옷 '겨울'(12·1·2월): 병 너머 창밖은 눈 오는 골목. 가로등 하나, 눈 얹힌 돌담과 빈 나무. 창틀에 눈이 쌓이고 유리 귀퉁이에 성에, 창턱에 김 나는 찻잔
(window.NRS=window.NRS||{})['starcandy-s-winter']=A=>{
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
win=(c,F,m,h)=>{const [X0,Y0,X1,Y1,LD]=A.B4,a=LD?-12:-3.5,b=LD?112:103.5,t=LD?-22:-29,s=119,w=X1-X0+4,q=h||t;c.save();c.beginPath();c.rect(X0-2,Y0-2,w,Y1-Y0+4);c.rect(a,t,b-a,s-t);c.fillStyle=lin(c,0,Y0,0,Y1,[[0,F[0]],[1,F[1]]]);c.fill('evenodd');
const bar=(x,y,w,h,v)=>rc(c,v?lin(c,x,0,x+w,0,[[0,F[2]],[.25,F[3]],[.4,F[2]],[1,F[1]]]):lin(c,0,y,0,y+h,[[0,F[3]],[.3,F[2]],[1,F[1]]]),x,y,w,h),dk=(x,y,w,h,v)=>rc(c,lin(c,x,y,v?x+w:x,v?y:y+h,[[0,'rgba(0,0,8,.55)'],[1,'rgba(0,0,8,0)']]),x,y,w,h);
bar(a-3.4,t-3.4,b-a+6.8,3.4);bar(a-3.4,t-3.4,3.4,s-t+3.4,1);bar(b,t-3.4,3.4,s-t+3.4,1);if(m)bar(m-1.5,q,3,s-q,1);if(h)bar(a,h,b-a,2.6);
dk(a,t,2.4,s-t,1);dk(a,t,b-a,4);if(m)dk(m+1.5,q,2.4,s-q,1);if(h)dk(a,h+2.6,b-a,3);
c.fillStyle=lin(c,0,s-1.5,0,Y1,[[0,F[2]],[.03,F[4]],[.1,F[3]],[.45,F[2]],[1,F[1]]]);c.fillRect(LD?a-9:X0-2,s-1.5,LD?b-a+18:w,20);c.restore();return [a,t,b,s]},
veil=(c,q='4,4,20',a=.3)=>{A.jarPath(c);c.fillStyle=lin(c,0,-4,0,136,[[0,`rgba(${q},${a*.3})`],[.45,`rgba(${q},${a*.8})`],[1,`rgba(${q},${a})`]]);c.fill()},
wal=(g,a,b,f,n,k,c,d)=>{const T=[];for(let x=a-4;x<b+9;x+=8)T.push([x,f(x)]);sh(g,lin(g,0,88,0,122,[[0,k],[1,mix(k,'#03030c',.55)]]),...T,[b+9,132],[a-4,132]);for(let j=n;j-->0;)for(let x=a-3-R()*4;x<b+2;){const w=3.4+R()*4.2,y=f(x)+2.9+j*4.3+(R()-.5)*.5,e=mix(c,d,R()*.8+(j?0:.2));sh(g,lin(g,0,y-2,0,y+2,[[0,e],[1,mix(e,k,.55)]]),[x+.4,y+1],[x+.1,y-1.4,x+1.4,y-1.7],[x+w*.5,y-2.3,x+w-1,y-1.6],[x+w-.1,y,x+w-.6,y+1.4],[x+w*.5,y+2.1,x+.4,y+1]);x+=w+.4}};
const fl=[];let Z;R=rnd(77);for(let i=0;i<24;i++)fl.push([R(),R(),i<6?1.4+R()*.8:.4+R()*.6,R()*7]);
// 눈: 윗선 P 위에 도톰하게. f = 그 높이까지 채움, k = 밝기
const snow=(g,P,t,f,k=1)=>{const Q=cv(P,8),n=Q.length-1,z=R()*7,U=Q.map(([x,y],i)=>{const u=i/n,e=f?1:Math.min(1,u*5,(1-u)*5);return [x,y-t*Math.sqrt(e*(2-e))*(.7+.2*Math.sin(u*9+z)+.1*Math.sin(u*23+z*3))]}),y=Math.min(...U.map(p=>p[1])),c=q=>mix('#0e1534',q,k);sh(g,lin(g,0,y,0,y+(f?18:t*1.7),[[0,c('#9db4da')],[.3,c('#627cb0')],[1,c('#2a3b6e')]]),...U,...f?[[Q[n][0],f],[Q[0][0],f]]:[...Q].reverse().map(([x,y])=>[x,y+t*.22]))};
const twig=(g,x,y,a,l,w)=>{const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l,m=(R()-.5)*l*.26,p=(x+u)/2-Math.sin(a)*m,q=(y+v)/2+Math.cos(a)*m;ln(g,w,l>5?'#0d1128':'#34457a',[x,y],[p,q,u,v]);if(l<21&&l>5)ln(g,w*.42,'#7088ba',[x,y-w*.4],[p,q-w*.45,u,v-w*.3]);if(l>3)for(let n=l>9?3:2,i=n;i-->0;)twig(g,u,v,a+(i-(n-1)/2)*(.62+R()*.32)+(R()-.5)*.34,l*(.6+R()*.18),w*.62)};
// 성에: 귀퉁이에서 뻗는 고사리 무늬
const ice=(P,x,y,a,l,k)=>{const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l;P[k].push([x,y,u,v]);if(l>1.6)for(let t=.22;t<1;t+=.16)for(const s of [-1,1])ice(P,x+(u-x)*t,y+(v-y)*t,a+s*(.8+R()*.25),l*(1.05-t)*.42,k+1)};
return{thm:['#0a1028','#141d44','#ffffff'],
bg(c){const [X0,Y0,X1,Y1,LD]=A.B4,a=LD?-13:-5,b=LD?113:105,E=b-a;R=rnd(11);
rc(c,lin(c,0,Y0,0,112,[[0,'#050918'],[.35,'#0a1230'],[.75,'#182347'],[1,'#25345a']]),a,Y0,E,Y1-Y0);
A.soft(c,3,g=>{for(let i=11;i-->0;)el(g,'rgba(84,106,164,.1)',a+R()*E,24+R()*42,20+R()*16,4+R()*4);sh(g,'#121b3c',[a,90],[10,78,30,82],[56,70,80,80],[96,74,b,82],[b,130],[a,130]);for(let i=11;i-->0;)el(g,['rgba(255,206,130,.55)','rgba(255,226,180,.36)','rgba(150,190,255,.3)'][i%3],a+R()*E,84+R()*8,1.1+R())},[a,10,b,130]);
// 돌담·나무·가로등
A.soft(c,.55,g=>{const f=x=>96.4-Math.max(0,x-20)*.09+Math.sin(x*.07);wal(g,a,b,f,5,'#10173a','#1a2348','#344170');
snow(g,[[a,f(a)-.4],[14,f(14)-.4],[40,f(40)-.4],[70,f(70)-.4],[b,f(b)-.4]],4.6,0,.88);twig(g,85,116,-1.6,22,3.6);snow(g,[[a,114],[30,112],[70,114],[b,110]],3.4,134,.62);
ln(g,1.5,'#0a0e20',[21,114],[21,46]);ln(g,1.2,'#0a0e20',[21,48],[21,37,30,37.4]);ln(g,.45,'#50669a',[20.5,113],[20.5,47.6],[20.6,36.7,29.4,36.9]);sh(g,'#0a0e20',[27.2,38.8],[28.6,35.4,32.4,35.4],[36.2,35.4,37,39]);snow(g,[[27.4,37.2],[32,35.4],[36.6,37.6]],2)},[a,30,b,134]);
// 불빛: 흐린 빛 기둥과 눈밭에 떨어진 빛
A.soft(c,2.2,g=>{for(const k of [1.12,.9,.68,.46,.24])sh(g,lin(g,0,38,0,112,[[0,'rgba(255,212,140,.1)'],[.5,'rgba(255,200,124,.042)'],[1,'rgba(255,196,120,.014)']]),[32-3*k,40],[32+3*k,40],[32+23*k,113],[32-25*k,113]);el(g,'rgba(255,206,136,.3)',31,113,21,3)},[0,32,62,124]);
c.save();c.globalCompositeOperation='lighter';rc(c,rad(c,32,41,26,[[0,'rgba(255,216,146,.6)'],[.12,'rgba(255,196,116,.24)'],[.5,'rgba(255,180,100,.06)'],[1,'rgba(255,170,90,0)']]),6,15,52,52);c.restore();el(c,'#ffeec8',32,39.4,3.2,1.2);
Z=win(c,['#080816','#080816','#121530','#262c50','#50639a'],0,-8);const [l,t,r,s]=Z;R=rnd(5);
c.save();c.beginPath();c.rect(l,t,r-l,s-t);c.clip();c.strokeStyle='rgba(200,220,250,.32)';const P=[[],[],[],[]];for(const [x,y,z,n] of [[l,s-3,-.8,5],[r,s-3,-2.4,5],[r,-5.4,2.3,4],[l,-5.4,.7,3]])for(let i=n;i-->0;)ice(P,x,y,z+(i-(n-1)/2)*.34,8+R()*7,0);P.forEach((L,i)=>{c.lineWidth=.32*.72**i;c.beginPath();for(const [x,y,u,v] of L){c.moveTo(x,y);c.lineTo(u,v)}c.stroke()});c.restore();
snow(c,[[l,s-3.6],[l+16,s-1.8],[44,s-2.8],[70,s-1.4],[r-14,s-2],[r,s-4.4]],3.6,s+.4,.7);snow(c,[[l,-7.6],[30,-7.4],[66,-7.6],[r,-7.4]],1.5,0,.34);
// 찻잔
A.soft(c,.3,g=>{el(g,'rgba(0,0,8,.5)',82,133.4,11,1.6);ln(g,2.3,'#1b2142',[76,120.6],[67,119.4,68,125.4],[69,130.6,77,129.4]);ln(g,1.3,'#6475a6',[75.6,120.3],[67.2,119.2,68,125.2],[69,130,76.6,129]);sh(g,lin(g,74,0,91,0,[[0,'#222a50'],[.25,'#4b5a8a'],[.6,'#313c68'],[1,'#181d3c']]),[74,117.5],[74.4,131,76.6,132.6],[82,134,87.6,132.6],[90,131,90.4,117.5]);el(g,'#1a2044',82.2,117.5,8.3,1.8);el(g,'#3e2926',82.2,117.8,7.2,1.3);ln(g,.5,'#8e9ec4',[74,117.6],[78,119.6,82.2,119.6],[87,119.6,90.4,117.6]);for(let i=0;i<4;i++)ln(g,.8,'rgba(214,226,250,.24)',[76+i*3.6,124],[77.8+i*3.6,127.4],[79.6+i*3.6,124])},[66,112,102,137]);
A.soft(c,1.1,g=>{for(const [x,k,h] of [[79.6,3,17],[84.6,-2.6,13]])ln(g,1.5,lin(g,0,117,0,117-h,[[0,'rgba(220,230,255,.05)'],[.35,'rgba(220,230,255,.3)'],[1,'rgba(220,230,255,0)']]),[x,117],[x+k,117-h*.3,x,117-h*.55],[x-k,117-h*.8,x+k*.6,117-h])},[72,94,96,120]);veil(c)},
live(c,tm,wx,wy,K){if(!Z)return;const [a,t,b]=Z;c.beginPath();c.rect(wx(a),wy(-5.4),(b-a)*K,121*K);c.clip();c.fillStyle='#dfe9ff';for(const [u,v,s,p] of fl){const y=((v+tm*.022*s)%1)*130-6,x=a+((u+Math.sin(tm*.24+p)*.02+tm*.004*s)%1)*(b-a);c.globalAlpha=(y>8&&y<27?.5:1)*(s>1.2?.15:.54*s);for(let r=s*.62*K,n=s>1.2?3:1;n-->0;r*=.66){c.beginPath();c.arc(wx(x),wy(y),r,0,7);c.fill()}}c.globalAlpha=1}}
};
