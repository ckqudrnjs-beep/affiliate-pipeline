/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 통통 네온런 배경 '장마 골목'(2027-06-14): 비 오는 여름 저녁, 불 켜진 가게들과 우산 쓴 고양이. 불빛이 젖은 길에 비친다
(window.NRS=window.NRS||{})['tongtong-h-rain']=A=>{
const {hash,mix,poly,lgr,hkc,softS,atop,lite,putS,tileS,band,bandS,near,rowS,airPass,airT}=A,{PI,abs,ceil,cos,floor,hypot,max,min,round,sin,sqrt}=Math,RF=.56/* 앞에 보이는 젖은 길의 높이 */;let U;// 조각은 한 칸(T)이 1. U = 지금 그리는 한 칸의 크기
const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},Z=(g,x,y,w,h,...c)=>R(g,lgr(g,x,0,x+w,0,...c),x,y,w,h),O=(g,c,x,y,a,b=a,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()},RR=(g,c,x,y,w,h,r=.04)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()},al=v=>ceil(v*A.DPR)/A.DPR,glo=(g,x,y,r,c)=>A.glo(g,x*U,y*U,r*U,`rgba(${c})`),
 tile=(id,w,h,f)=>hkc(id,al(w*A.T),h*A.T,(g,W1)=>{U=A.T;g.scale(U,U);f(g,W1/U,h)}),unit=(id,q,k,f)=>near(id,[q[0]*k,q[1]*k,g=>{U=A.T*k;g.save();g.scale(U,U);q[2](g,q[0],q[1]);if(f)f(g,q[0],q[1]);g.restore()}]),
 // 100 단위 길(SVG 식): 색, 길, … 색 뒤 |굵기 = 선, 길 앞 = 는 좌우로 하나 더
 S=(g,x,y,z,...q)=>{g.save();g.translate(x,y);g.scale(z/100,z/100);g.lineCap='round';for(let i=0;i<q.length;i+=2){const d=q[i+1],p=new Path2D(d),[c,w]=q[i].split?q[i].split('|'):[q[i]];if(d[0]==='='){const e=new Path2D(d.slice(1));p.addPath(e);p.addPath(e,new DOMMatrix([-1,0,0,1,0,0]))}if(w){g.strokeStyle=c;g.lineWidth=+w;g.stroke(p)}else{g.fillStyle=c;g.fill(p)}}g.restore()},
 inBox=(g,x,y,w,h,f)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();f();g.restore()};
// 젖은 길에 비친 모습: 조각 아래쪽을 뒤집어 번지게 하고 물결로 끊는다
const wet=(g,w,h,s=2.4)=>{const r=RF,b=h-r,D=U*A.DPR,q=document.createElement('canvas'),t=q.getContext('2d'),Q=q.width=ceil(w*U/5);q.height=14;t.imageSmoothingQuality='high';t.scale(1,-1);t.drawImage(g.canvas,0,(b-s)*D,g.canvas.width,s*D,0,-14,Q,14);t.globalCompositeOperation='destination-in';R(t,lgr(t,0,-14,0,0,'#00000059','#000'),0,-14,Q,14);
 g.save();g.imageSmoothingQuality='high';g.globalAlpha=.8;g.drawImage(q,0,b,w,r);g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(q,0,b,w,r);g.restore();atop(g,()=>{for(let i=0;i<w*9;i++){const p=hash(i*7);R(g,p>.5?'#141e424c':'#e2f0ff29',hash(i*3)*w*1.1-.3,b+r*(.1+.88*hash(i*5)),(.15+.6*p),.014)}})};
const stain=(g,x,y,w,h,sd)=>{for(let i=0;i<w*2;i++){const X=x+hash(sd+i*5)*w,H=h*(.2+.45*hash(sd+i*11));R(g,lgr(g,0,y,0,y+H,'#10163042','#10163000'),X,y,min((.05+.12*hash(sd+i*7)),x+w-X),H)}};
// 벽돌 벽: 벽돌마다 다른 색, 줄눈, 빗물 자국
const brick=(g,x,y,w,h,c0,c1,sd)=>{const b=.095,l=.27;R(g,lgr(g,x,0,x+w,0,c1,c0),x,y,w,h);inBox(g,x,y,w,h,()=>{g.strokeStyle='#1e0c224c';g.lineWidth=.012;g.beginPath();for(let j=0;j*b<h;j++)for(let i=-1;i*l<w;i++){const q=hash(sd+j*71+i*13),X=x+(i+(j%2)*.5)*l,Y=y+j*b;if(q>.6)R(g,q>.84?'#ffc49c2e':'#1e081e2b',X,Y,l,b);g.moveTo(X+l,Y);g.lineTo(X,Y);g.lineTo(X,Y+b)}g.stroke();stain(g,x,y,w,h,sd)})};
// 막돌 축대: 크고 작은 돌이 이웃과 반씩 나눈 칸을 채워 맞물린다. 가로로 이어 붙는다
const stones=(g,x,y,w,h,z,c,sd)=>inBox(g,x,y,w,h,()=>{const L=[],C=[];let i=sd*99;const r=()=>hash(i++),
 F=([p,a,b],o,m)=>{const q=p.map(([X,Y])=>{const k=1-m*z/hypot(X-a,Y-b);return [x+a+(X-a)*k+o*z,y+b+(Y-b)*k+o*z*1.6]}),n=q.length;q.forEach(([X,Y],k)=>{const s=q[(k||n)-1],t=q[(k+1)%n];g[k?'lineTo':'moveTo'](mix(X,s[0],.32),mix(Y,s[1],.32));g.quadraticCurveTo(X,Y,mix(X,t[0],.32),mix(Y,t[1],.32))});g.closePath()},J=(c,o,m)=>{g.fillStyle=c;g.beginPath();for(const s of C)F(s,o,m);g.fill()};
 for(let Y=-z*.2;Y<h+z*.3;){const H=z*(.4+.66*r()),l=[];let t=0,X=r()*z,n=max(3,round(w/z/(1+.75*r())));while(n-->0)l.push(.35+1.3*r()**1.6);for(const q of l)t+=q/w;for(const q of l){const a=X+q/t/2+(r()-.5)*z*.2,b=Y+H/2+(r()-.5)*z*.42,e=r();for(const d of [-w,0,w])if(abs(a+d-w/2)<w/2+z*3)L.push([a+d,b,e]);X+=q/t}Y+=H*.9}
 for(const [X,Y,e] of L)if(X>-z&&X<w+z){let p=[[X-z*1.5,Y-z],[X+z*1.5,Y-z],[X+z*1.5,Y+z],[X-z*1.5,Y+z]];for(const [a,b] of L){const u=a-X,f=b-Y,K=v=>(v[0]-X-u/2)*u+(v[1]-Y-f/2)*f*2.2,o=[];if((u||f)&&abs(u)<z*3&&abs(f)<z*1.6){p.forEach((v,i)=>{const n=p[(i+1)%p.length],a=K(v),b=K(n),t=a/(a-b);if(a<=0)o.push(v);if(a*b<0)o.push([mix(v[0],n[0],t),mix(v[1],n[1],t)])});p=o}}C.push([p,X,Y,e])}
 J('#0e142e80',.03,.04);J('#d6e6f480',-.014,.055);
 for(const s of C){const [p,a,b,e]=s,X=x+a,Y=y+b;g.beginPath();F(s,.012,.07);g.fillStyle=c[e*c.length|0];g.fill();g.fillStyle=lgr(g,X-z*.45,Y-z*.38,X+z*.13,Y+z*.45,'#e2eefa52','#e2eefa00','#0c122e6b');g.fill();if(e*13%1>.75)p.forEach((v,k)=>O(g,k%2?'#4a744cb2':'#7ea46299',x+v[0],y+v[1],z*(.04+.05*hash(k+e*99|0)),z*.045))}});
// 창(o: 1 커튼, 2 사람, 3 화분). 켜지면 젖은 벽에 불빛이 번진다
const win=(g,x,y,w,h,on,o)=>{const e=.05;R(g,'#2c2238',x-e,y-e,w+e*2,h+e*2);if(on){R(g,lgr(g,0,y,0,y+h,'#ffe6a6','#ffc978','#f0954a'),x,y,w,h);glo(g,x+w/2,y+h/2,w*.95,'255,186,104,.42');inBox(g,x,y,w,h,()=>{
  if(o===1)for(const s of [0,1]){g.fillStyle=lgr(g,x+s*w,0,x+w*(s?.6:.4),0,'#c9684a','#e8946a');g.beginPath();g.moveTo(x+s*w,y);g.quadraticCurveTo(x+w*(s?.6:.4),y+h*.4,x+w*(s?.9:.1),y+h);g.lineTo(x+s*w,y+h);g.fill()}
  if(o===2)S(g,x+w*.36,y+h,h,'#7a3a2ccc','M-30 0C-30-24-14-34-6-35C-15-39-17-62 0-64C17-62 15-39 6-35C14-34 30-24 30 0Z');
  if(o===3)pot(g,x+w*.7,y+h,'#b25a34',h*.6)});lite(g,()=>R(g,lgr(g,0,y+h,0,y+h+.5,'#ffaa5a3d','#ffaa5a00'),x,y+h+.07,w,.5))}
 else{R(g,lgr(g,x,y,x+w,y+h,'#27405f','#4f7796','#25385a'),x,y,w,h);poly(g,[[x+w*.2,y],[x+w*.42,y],[x+w*.16,y+h],[x,y+h],[x,y+h*.7]],'#bee2f629')}
 R(g,'#43344e',x+w/2-.02,y,.04,h);R(g,'#deeaf6b2',x-.07,y+h+.04,w+.14,.035)};
const pot=(g,X,b,c,s)=>{S(g,X,b,s,c,'M-28-38L28-38L20 0L-20 0Z','#ffffff2e','M-28-38L28-38L26-30L-26-30Z');for(let i=0;i<9;i++)O(g,['#2f6a48','#4d9160','#79b878'][i%3],X+s*(.09*(i-4)),b-s*(.55+.16*((i*2)%3)),s*.09,s*.26,(i-4)*.24)};
// 잎 뭉치: 어두운 속, 가운데, 왼쪽 위 밝은 잎
const leafy=(g,x,y,a,b,n,c)=>{for(let k=0;k<3;k++)for(let i=0;i<n;i++){const t=i*2.4,q=sqrt((i+.5)/n)*(1-.16*k),z=(1.3-.25*k)/sqrt(n);O(g,c[k],x+a*(cos(t)*q-.1*k),y+b*(sin(t)*q-.15*k),a*z*1.15,b*z*.85,(hash(i*7+k)-.5)*1.4)}};
// 진열대: 과자 봉지, 병, 깡통
const good=(g,x,y,q,k)=>{const c=['#d9583f','#f2b33a','#4f8fc4','#f4e6d0','#66a06a'][floor(q*5)];S(g,x,y,(k===1?.27:k?.15:.22+.05*q),c,k===1?'M20-100L36-100L37-72C52-62 52-56 52-48L52 0L4 0L4-48C4-56 4-62 19-72Z':k?'M4-100L96-100L96 0L4 0Z':'M0-100Q34-94 68-100Q76-50 68 0L0 0Q-8-50 0-100');R(g,'#ffffffc7',x+.024,y-(k===1?.11:k?.1:.15),.096,.055);if(k!==1)R(g,'#46181859',x,y-(k?.15:.21),.14,.018)};
const tank=(g,x,y,w,h)=>{for(const X of [.1,.46,.82])R(g,'#2a2438',x+w*X,y-.14,.06,.14);y-=.13;S(g,x,y,w,lgr(g,0,0,100,0,'#7cc0ea','#3f86cf','#1f4b86'),`M0 0L3-${h*84}Q50-${h*110} 97-${h*84}L100 0Z`,'#0a183c52|2.5',`M1-${h*28}L99-${h*28}M2-${h*56}L98-${h*56}M3-${h*84}L97-${h*84}`,'#ecf8ff99|5',`M18-${h*12}L18-${h*76}`)};
// 수국: 잔꽃이 공처럼 모인다(색마다 두 송이를 돌려 쓴다)
const HY=[['#3d57b8','#7fa2ee','#d6e6ff'],['#6a45b0','#a98aec','#eadfff'],['#a8488e','#e68ac0','#ffdff0']];
const flo=(c,k)=>hkc('rnF'+c+k,A.T*.17,A.T*.17,(g,w)=>{g.translate(w/2,w/2);g.rotate(k*.5);for(let j=0;j<4;j++){O(g,HY[c][k],w*.22,0,w*.25,w*.21);g.rotate(PI/2)}O(g,'#1e145066',0,0,w*.06)});
const ball=(c,s)=>hkc('rnB'+c+s,A.T*.9,A.T*.9,(g,w)=>{const r=w*.4,P=[];for(let i=0;i<46;i++){const a=i*2.4,q=sqrt((i+.5)/46),X=cos(a)*q,Y=sin(a)*q;P.push([w/2+X*r,w/2+Y*r*.9,(hash(s*50+i)-.5)*.6-X*.45-Y*.9])}P.sort((p,q)=>p[2]-q[2]);for(const [X,Y,v] of P)g.drawImage(flo(c,v<-.25?0:v<.35?1:2),X-r*.25,Y-r*.25,r*.5,r*.5)});
const hyd=(g,x,y,r,c,s)=>{for(let i=0;i<6;i++){const a=PI*(.06+.176*i+.05*hash(s*7+i));g.save();g.translate(x+cos(a)*r*1.05,y+sin(a)*r*.72);g.rotate(a);S(g,0,0,r,lgr(g,0,-40,0,40,'#63a56c','#235443'),'M-50 0C-30-46 30-48 74 0C30 48-30 46-50 0','#cdf0c873|4','M-40 0L62 0M-10 0L6-20M-10 0L6 20M18 0L32-14M18 0L32 14');g.restore()}const m=ball(c,s%2),z=r*1.125;g.save();g.translate(x,y);g.rotate((hash(s*3)-.5)*.7);g.drawImage(m,-z,-z,z*2,z*2);g.restore()};
const word=(g,t,x,y,z,c,d='#0a1e2866')=>{g.save();g.translate(x,y);g.scale(z/50,z/50);g.font='900 50px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=d;g.fillText(t,3,4);g.fillStyle=c;g.fillText(t,0,0);g.restore()};
// 우산(원점 = 살 끝 테의 가운데)
const brolly=(g,x,y,z,a,c)=>{g.save();g.translate(x,y);g.rotate(a);S(g,0,0,z,'#5b4636|5','M0-60L0 92','#fff6d8|4','M0-62L0-74');const P=[[-100,4],[-72,11],[-18,16],[44,14],[84,9],[100,3]],C=([X,Y])=>`${X*.58} -62 ${X*.97} -36 ${X} ${Y}`;for(let i=0;i<5;i++){const [a,b]=[P[i],P[i+1]];S(g,0,0,z,c[i],`M0-62C${C(a)}Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2-14} ${b[0]} ${b[1]}C${b[0]*.97}-36 ${b[0]*.58}-62 0-62Z`)}S(g,0,0,z,'#ffffff8c','M-88-8C-80-34-56-52-34-55C-54-44-68-28-72-6Z');g.restore()};
const NP=[
 [6.4,3.5,(g,w,h)=>{// 기와 얹은 담장과 수국, 우산(고양이는 아래에서 따로)
  const b=h-RF,y=b-1.22,x=.2,W1=5.9;brolly(g,3.2,y-.92,.92,-.16,['#ffe48a','#ffd35c','#f6bb3c','#e8a22e','#cf8626']);Z(g,x,y,W1,1.22,'#efe6d4','#b4b0b6');stain(g,x,y,W1,.8,21);R(g,'#5f6a84',x,b-.46,W1,.46);stones(g,x,b-.46,W1,.46,.3,['#9aa2b4','#858da2','#aeb2be','#a49c9e'],9);
  poly(g,[[x-.1,y+.04],[x+.02,y-.18],[x+W1-.02,y-.18],[x+W1+.1,y+.04]],lgr(g,0,y-.2,0,y+.04,'#7388a8','#33415f'));R(g,'#a9bdd4',x,y-.21,W1,.05);for(let X=x;X<x+W1;X+=.19){R(g,'#0e142e66',X,y-.15,.035,.17);O(g,'#8ea3c0',X+.11,y+.035,.06,.05)}
  S(g,2.48,b-.62,.5,'#2f62b8','M-60-22L-46-40L46-40L60-22L60 22L-60 22Z','#fff|3','M-54-20L-43-34L43-34L54-20L54 16L-54 16Z');word(g,'수국길 7',2.48,b-.625,.13,'#fff','#0000');
  [[.62,1.3,.32,0],[2.02,1.2,.31,1],[1.3,1.62,.38,2],[1.02,.92,.29,1],[1.68,.88,.27,0],[4.4,1.22,.31,1],[5.7,1.28,.32,2],[5.06,1.6,.39,0],[4.82,.9,.28,2],[5.42,.84,.27,1]].forEach(([a,e,r,c],i)=>hyd(g,a,b-e,r,c,i));wet(g,w,h,1.9)}],
 [6,4.62,(g,w,h)=>{// 붉은 벽돌 빌라
  const x=.5,W1=5,b=h-RF,y=b-3.2;tank(g,x+.5,y-.12,1,.52);S(g,x+3.7,y-.1,.7,'#2a2438|4','M0 0L0-100M-34-92L34-92M-26-72L26-72M-34-52L34-52');
  brick(g,x,y,W1,3.2,'#6e323c','#b4604c',3);R(g,'#cfc3c6',x-.1,y-.14,W1+.2,.17);R(g,'#14142c66',x,y+.03,W1,.06);for(const k of [1,2])R(g,lgr(g,x,0,x+W1,0,'#d6cace','#8d808c'),x-.04,y+(.06+1.03*k),W1+.08,.08);
  R(g,'#2c2238',x+2.02,y+.18,.96,2.06);for(let i=0;i<7;i++)for(let j=0;j<3;j++)R(g,hash(i*7+j)>.3?'#f7d396':'#cf9f74',x+(2.08+j*.29),y+(.24+i*.28),.26,.25);glo(g,x+2.5,y+1.2,1.1,'255,190,110,.26');
  [[1,1],[0],[1,2],[1],[0],[1,3]].forEach((o,k)=>win(g,x+(k%2?3.26:.34),y+(.32+1.03*(k>>1)),1.16,.6,...o));
  for(const [X,Y] of [[1.79,1.42],[4.66,2.46]]){RR(g,'#d3d8df',x+(X-.2),y+Y,.4,.3);O(g,'#6a7488',x+(X-.03),y+(Y+.15),.115);O(g,'#aab4c2',x+(X-.03),y+(Y+.15),.04)}
  S(g,x+4.9,b,1,'#e0a92e|5','M0-310L0-30M0-218L-26-218M0-115L-26-115');
  R(g,'#2c2238',x+2.06,b-.92,.88,.92);for(const d of [2.12,2.52])R(g,lgr(g,0,b-.9,0,b,'#ffe2a4','#d79a62'),x+d,b-.86,.36,.86);RR(g,'#4a5a78',x+1.86,b-1.32,1.28,.27);word(g,'수국빌라',x+2.5,b-1.18,.19,'#fff2cc');poly(g,[[x+1.86,b-1.03],[x+3.14,b-1.03],[x+3.26,b-.9],[x+1.74,b-.9]],'#d8ccd0');glo(g,x+2.5,b-.72,.95,'255,204,132,.62');
  pot(g,x+1.62,b,'#a4552e',.44);pot(g,x+3.42,b,'#7a5a6a',.4);wet(g,w,h)}],
 [5.9,4.62,(g,w,h)=>{// 계단 골목
  const b=h-RF,n=9,x0=1.72,s=.245;leafy(g,x0+1.55,b-2.75,.95,.62,26,['#23505a','#3a7a62','#5c9a72']);g.drawImage(home(4),x0-.12,b-3.55,1.5,1.5);R(g,'#51688c',x0-.1,b-2.3,2.5,2.3);stones(g,x0-.1,b-2.3,2.5,2.3,.3,['#6f87a8','#7f96b4','#5f7698','#7f8a9c'],5);R(g,'#a9bacb',x0-.1,b-2.36,2.5,.09);
  for(let i=n-1;i>=0;i--){const X=x0+i*.27,Y=b-(i+1)*s;R(g,lgr(g,0,Y,0,Y+s,'#d3dbe2','#7c869c'),X,Y,4.1-X,s+1);R(g,'#f6fbffcc',X,Y,4.1-X,.03);R(g,'#141a3833',X,Y+.12,4.1-X,s-.12)}
  brick(g,.35,b-3.05,1.4,3.05,'#6a3440','#a8604e',41);R(g,'#b9aeb8',.25,b-3.16,1.6,.14);win(g,.66,b-2.7,.78,.6,1,1);win(g,.66,b-1.45,.78,.6);
  Z(g,4.05,b-2.95,1.5,2.95,'#9ac8cc','#568a9c');stain(g,4.05,b-2.95,1.5,2.95,61);R(g,'#5c7a90',4.05,b-.5,1.5,.5);R(g,'#c4d2da',3.95,b-3.06,1.7,.14);win(g,4.38,b-2.6,.86,.62,1,3);win(g,4.38,b-1.42,.86,.62,1,2);
  S(g,x0,b,1,'#dfe8ee|5','M16-98L224-290M16-98L16-20M68-146L68-69M120-194L120-118M172-242L172-166M224-290L224-215');
  // 가로등
  const X=3.7;S(g,X,b,1,'#1f2a44','M-9 0L-6-16L6-16L9 0Z','#1f2a44|8','M0-10L0-296C0-330-14-340-44-340','#4a5e80|2','M-2-20L-2-294','#1f2a44','M-76-336C-74-352-40-352-36-338L-34-330L-78-330Z','#fff4cc','M-72-330L-40-330C-42-322-70-322-72-330Z');glo(g,X-.56,b-3.24,.36,'255,226,160,.7');glo(g,X-.56,b-3.1,.92,'255,206,130,.42');lite(g,()=>poly(g,[[X-.7,b-3.28],[X-.42,b-3.28],[X+.24,b],[X-1.6,b]],lgr(g,0,b-3.2,0,b,'#ffd6963d','#ffd6960a')));pot(g,x0+.12,b,'#b0603a',.42);wet(g,w,h)}],
 [5.5,3.6,(g,w,h)=>{// 이발관(도는 줄무늬는 아래에서)
  const x=.55,W1=4.2,b=h-RF,y=b-2.72;Z(g,x,y,W1,2.72,'#d2e6e4','#86aab4');g.strokeStyle='#3c607447';g.lineWidth=.012;g.beginPath();for(let i=1;i<24;i++){g.moveTo(x+W1*i/24,y+.6);g.lineTo(x+W1*i/24,b)}for(let j=0;j<12;j++){g.moveTo(x,y+(.6+j*.175));g.lineTo(x+W1,y+(.6+j*.175))}g.stroke();stain(g,x,y+.6,W1,2,9);R(g,'#3f7f92',x,b-.42,W1,.42);R(g,'#4a5e78',x-.14,y-.12,W1+.28,.17);R(g,'#dceef899',x-.14,y-.12,W1+.28,.03);
  RR(g,'#fff0d8',x+.16,y+.1,W1-.32,.48);RR(g,lgr(g,x,0,x+W1,0,'#d65a4c','#b03c44'),x+.21,y+.15,W1-.42,.38);word(g,'이 발 관',x+W1*.57,y+.35,.29,'#fff0d8');S(g,x+W1*.27,y+.34,.46,'#fff0d8|7','M-38-17L34 14M-38 17L34-14M-39-19a11 11 0 1 0-20 0a11 11 0 1 0 20 0M-39 19a11 11 0 1 0-20 0a11 11 0 1 0 20 0');for(const d of [.25,.6,.9])glo(g,x+W1*d,y+.34,.46,'255,150,110,.24');
  // 큰 창
  win(g,x+.32,y+.9,1.86,1.2,1);RR(g,'#fff8e0',x+.5,y+1,.6,.72);RR(g,'#d9f0ee',x+.55,y+1.05,.5,.62);S(g,x+1.58,y+2.08,.98,'#8a3f3c','M-26-30C-28-40 26-40 26-30L22-20L-22-20ZM18-78C30-80 34-70 32-30L22-30Z','#5d4450','M-5-22L5-22L5-4L18 0L-18 0L-5-4Z','#fbf3e6','M-20-34C-20-58-10-62 0-62C12-62 20-54 20-34Z','#f0c09a','M-9-72a10 11 0 1 0 20 0a10 11 0 1 0-20 0','#3c2a34','M-10-76C-10-92 12-92 12-74C6-82-2-82-10-76Z','#6a4038|1.6','M-5-71L-1-71M4-71L8-71M-1-65C0-64 3-64 4-65');
  RR(g,'#2c2238',x+2.52,y+.82,1.02,1.9);R(g,lgr(g,0,y+.9,0,b,'#ffedba','#f0b272'),x+2.6,y+.9,.86,1.82);R(g,'#f6fcff57',x+2.6,y+1.36,.86,1.36);word(g,'영업중',x+3,y+1.2,.17,'#c8483e','#0000');R(g,'#c9a25a',x+3.32,y+1.7,.05,.36);glo(g,x+3.03,y+1.7,.95,'255,206,130,.26');
  const X=x+3.76;RR(g,'#eef2f4',X-.03,y+.78,.34,.14);RR(g,'#eef2f4',X-.03,y+1.86,.34,.14);R(g,'#f4f7f8',X+.02,y+.9,.24,.98);glo(g,X+.14,y+1.4,.68,'220,238,255,.5');pot(g,x+.2,b,'#a4552e',.5);pot(g,x+2.3,b,'#5a6a8a',.36);wet(g,w,h)}],
 [6.5,3.72,(g,w,h)=>{// 동네 슈퍼
  const x=.95,W1=4.6,b=h-RF,y=b-2.66;Z(g,x,y,W1,2.66,'#8fa6b4','#566a82');R(g,'#46566e',x-.12,y-.1,W1+.24,.15);R(g,'#dceef899',x-.12,y-.1,W1+.24,.03);
  RR(g,'#f1f6f4',x+.26,y+.07,W1-.52,.46);RR(g,lgr(g,x,0,x+W1,0,'#25a08e','#1d8a86'),x+.31,y+.12,W1-.62,.36);for(const d of [.25,.5,.75])glo(g,x+W1*d,y+.3,.5,'130,246,214,.3');word(g,'행 복 슈 퍼',x+W1*.42,y+.31,.29,'#fff');word(g,'음료 · 과자 · 얼음',x+W1*.78,y+.32,.13,'#d8fff0');
  R(g,lgr(g,0,y+.9,0,b,'#fff0c0','#ffcf7e','#d9924e'),x+.2,y+.8,3.14,1.86);glo(g,x+1.2,y+1.5,1.5,'255,196,110,.34');for(let r=0;r<3;r++){R(g,'#8a4f38',x+.28,y+(1.32+r*.4),1.76,.035);for(let i=0;i<9;i++)good(g,x+(.33+i*.19),y+(1.32+r*.4),hash(i*7+r*31),(i+r)%3)}
  R(g,'#5b4048',x+2.1,y+.8,1.2,1.86);R(g,lgr(g,0,y+.9,0,b,'#fff3cc','#ffd488','#e0a060'),x+2.16,y+.86,1.08,1.8);glo(g,x+2.7,y+1.3,.7,'255,224,150,.36');for(const d of [2.24,2.96])poly(g,[[x+(d+.1),y+.86],[x+(d+.2),y+.86],[x+(d+.06),b],[x+(d-.04),b]],'#ffffff38');
  S(g,x+2.7,b-.02,1.16,'#54478a','M-15-42L15-42L14-3L2-3L0-30L-2-3L-14-3Z','#f8f2ec','=M-15-5L-2-5L-2 0L-17 0Z','#dc6684','M-18-70C-23-54-22-42-20-36L20-36C22-42 23-54 18-70C10-75-10-75-18-70Z','#b84a6a|2','=M0-72L0-37M-18-65C-14-58-13-52-14-46','#dc6684|9','=M-19-64C-28-54-20-45-8-47','#c4536f|3','=M-10-51L-9-43','#e2ac86','M10-50C5-53-3-51-5-48C-6-44-2-42 2-42L9-43Z','#f7d2ae','M-10-51C-4-54 3-52 6-48.500C8-45 5-42 1-42.500L-10-43Z','#96543ca6|1','M-1-49.500L5.500-47.500M-2.500-46.800L5-45M-6-51C-4-54-1-53 0-50.500','#f3c9a4|25','M0-86L0-85','#e6e2ec','M-13-83C-20-87-17-98-9-98C-6-104 6-104 9-98C17-98 20-87 13-83C12-91 6-93 0-93C-6-93-12-91-13-83Z','#6a4038|1.7','=M-7.5-85C-6.5-88-3.5-88-2.5-85M0-76.6C-1.5-76.6-2.8-77-3.5-78.5','#ec786e99|4','=M-8.5-80.5L-8-80.5');
  // 냉장고
  RR(g,'#eef5f8',x+3.42,y+.82,1.02,1.84);R(g,lgr(g,0,y+.9,0,b,'#f2feff','#a6e4f4'),x+3.5,y+1.02,.86,1.42);glo(g,x+3.93,y+1.7,.95,'160,236,255,.36');for(let r=0;r<4;r++){R(g,'#86aebc',x+3.5,y+(1.36+r*.35),.86,.025);for(let i=0;i<6;i++){const t=hash(i*5+r*17)>.55;S(g,x+(3.565+i*.14),y+(1.36+r*.35),(t?.16:.23),['#e2514a','#3f9e58','#f0a52e','#3f78c8','#8a4fb0','#e9f2f4'][(i*2+r*3)%6],t?'M-28-88C-28-100 28-100 28-88L28-6C28 0-28 0-28-6Z':'M-8-100L8-100L8-82C20-74 20-68 20-60L20 0L-20 0L-20-60C-20-68-20-74-8-82Z','#ffffff8c',t?'M-18-84L-10-84L-10-8L-18-8Z':'M-13-58L-7-58L-7-6L-13-6Z')}}R(g,'#9fb4c0',x+4.3,y+1.5,.03,.5);
  // 차양
  const n=13;R(g,'#14102842',x,y+.95,W1,.14);for(let i=0;i<n;i++){const a=x-.05+i*(W1+.1)/n,e=a+(W1+.1)/n,d=q=>mix(x+W1/2,q,1.06);g.fillStyle=lgr(g,0,y+.52,0,y+1.02,...(i%2?['#d3dfe6','#ffffff','#dfe9ee']:['#1f4f96','#4a94e0','#2f6cba']));g.beginPath();g.moveTo(a,y+.52);g.lineTo(e,y+.52);g.lineTo(d(e),y+.9);g.quadraticCurveTo((d(a)+d(e))/2,y+1.08,d(a),y+.9);g.fill()}R(g,'#0c122c33',x-.17,y+.86,W1+.34,.035);R(g,'#fff6',x-.05,y+.52,W1+.1,.03);
  // 아이스크림 통
  RR(g,'#eef4f8',x+.34,b-.66,1.36,.66);R(g,lgr(g,x,0,x+1.7,0,'#4fa8e0','#2f7fc4'),x+.34,b-.5,1.36,.3);word(g,'아이스크림',x+1.02,b-.345,.19,'#fff');RR(g,'#5a7a90',x+.3,b-.75,1.44,.12);poly(g,[[x+.4,b-.73],[x+.86,b-.73],[x+.8,b-.66],[x+.36,b-.66]],'#d6f0fab2');
  // 우산통과 의자
  const X=.62;for(const [d,a,c,e] of [[-.07,-.2,'#d8483f','#ff8a78'],[.07,.17,'#2f63b0','#6fa4ea'],[0,-.02,'#e9b23a','#ffe08a']]){g.save();g.translate(X+d,b-.1);g.rotate(a);S(g,0,0,.95,'#4a3a34|4','M0-62L0-84C0-96 14-96 14-86',c,'M-3-16L-9-66L-3-61L0-66L4-61L9-66L3-16Z',e,'M-3-16L-9-66L-4-62L-1-16Z');g.restore()}S(g,X,b,.4,lgr(g,-40,0,40,0,'#a9bccb','#6d8298'),'M-42-74L42-74L32 0L-32 0Z','#fff6','M-42-74L42-74L41-64L-41-64Z');
  S(g,x+W1+.46,b,.94,'#235a9c','=M-16-40L-19-6L-14-6L-10-40Z','#3f8ade','M-25-93C-24-99 24-99 25-93L21-46L-21-46ZM-24-52L24-52L31-39C31-34-31-34-31-39Z','#3f8ade','=M-30-38L-35 0L-28 0L-20-38Z','#235a9c|5','=M-12-87L-10-57M0-88L0-57','#fff6|2.5','M-22-94C-10-97 10-97 22-94M-28-41L28-41');wet(g,w,h)}]];
// 앞을 보고 앉은 고양이. k 1 = 눈 감음
const cat=k=>tile('rnK'+k,.8,1.1,(g,w,h)=>{const o=lgr(g,-30,0,30,0,'#ffc685','#eda052','#c97a34'),m='#fff6e6',s='#b8662c',l='#7a4022|3',B='M-13-52C-22-44-27-28-27-14C-28-4-22 0-14 0L14 0C23 0 28-5 27-15C26-29 21-44 13-52Z',E='=M-22-78C-23-88-22-98-20-101C-14-98-8-92-5-87Z',F='M-24-70C-25-60-14-50 0-50C14-50 25-60 24-70C24-82 14-89 0-89C-14-89-24-82-24-70Z';S(g,w/2,h-.03,1.02,l,B,l,E,l,F,
 o,B,s,'=M-25-30C-20-30-16-28-13-25C-18-25-22-26-26-25ZM-27-19C-22-20-18-18-15-15C-20-16-24-16-27-14Z',m,'M-10-54C-13-42-7-28 0-24C7-28 13-42 10-54Z','#783c1880|1.6','=M0-26L0-3M-13-30C-15-20-14-12-15-6',o,'=M-12-34C-14-22-13-12-14-5L-1-5L-1-26Z',m,'=M-13-11C-17-4-14 1-8 1C-3 1-.6-1-1-6L-1.4-12C-5-15-11-15-13-11Z',
 o,E,'#f29a94','=M-19-83C-19.5-89-19-93-18.5-95C-15-93-11-90-9-87Z',o,F,s,'M-1.8-89L1.8-89L.7-78L-.7-78Z',s,'=M-9-87.5L-5.4-88.5L-5-79L-6.4-79ZM-24.4-69L-17-67L-24-64.6Z',m,'M0-73C-3-66-13-64-12-57.5C-11-52-5-51 0-51C5-51 11-52 12-57.5C13-64 3-66 0-73Z','#e27a80','M-2.8-65L2.8-65L0-61.6Z','#6a3a2a|1.3','=M0-61.6C0-58-5-57-6-60','#ffffffbf|.8','=M-13-60L-27-62M-13-57.6L-26-55',...(k?['#4a2418|2','=M-15-69C-13-66-9-66-7-69']:['#3a1c18','=M-16-70a4.8 5.4 0 1 0 9.6 0a4.8 5.4 0 1 0-9.6 0','#a8d56a','=M-15-69.4a3.8 4.2 0 1 0 7.6 0a3.8 4.2 0 1 0-7.6 0','#241018','=M-13.2-69.6a2 3.4 0 1 0 4 0a2 3.4 0 1 0-4 0','#fff','M-13-72.4a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0M9.4-72.4a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0']))});
// 뒷줄: 반쯤 작은 집들에 비안개를 입힌다
const FP=[
 [5.2,7.5,(g,w,h)=>{// 목욕탕과 높은 굴뚝
  S(g,1.15,h,1,lgr(g,-34,0,34,0,'#d8927a','#94504e'),'M-40 0L-25-735L25-735L40 0Z','#f4ece2','M-27-742L27-742L28-700L-28-700Z','#3c182866|3','M-28-640L28-640M-34-300L34-300');for(let i=0;i<3;i++)word(g,'목욕탕'[i],1.15,h-(6.62-i*.46),.42,'#fff6e8');Z(g,1.55,h-2.5,3.4,2.5,'#a9bcc4','#6b8294');R(g,'#dfe8ea',1.45,h-2.62,3.6,.16);for(let k=0;k<6;k++)win(g,(1.85+(k%3)*1.05),h-(k<3?2.25:1.1),.7,.62,k%4!==1)}],
 [5.6,3.9,(g,w,h)=>{// 기와집
  leafy(g,4.6,h-2.8,.8,.85,24,['#2a5a5a','#4a8a6a','#7ab488']);R(g,'#4a3a40',4.55,h-2.1,.14,2.1);R(g,lgr(g,0,h-2.3,0,h,'#e2d2b8','#a8947e'),.75,h-2.2,3.2,1.4);for(const X of [1.2,2.6])win(g,X,h-2,.9,.7,1);S(g,2.35,h-2.12,1,lgr(g,0,-110,0,8,'#7a92b6','#3a4c72'),'M-205 4C-172-22-152-56-138-98L138-98C152-56 172-22 205 4C120-3-120-3-205 4Z','#c4d4e6|6','M-138-99C-60-95 60-95 138-99','#10183866|3',Array.from({length:17},(_,i)=>`M${-128+i*16}-96L${-182+i*22.8}-2`).join(''));
  R(g,lgr(g,0,h-.95,0,h,'#d6cfc6','#8f929e'),.1,h-.9,5.3,.9);R(g,'#50638a',.05,h-1.02,5.4,.16);Z(g,3.45,h-1.25,.96,1.25,'#4f94d8','#2f64a4');R(g,'#234a80',3.91,h-1.25,.04,1.25);R(g,'#50638a',3.3,h-1.38,1.26,.17)}],
 [4.6,4.9,(g,w,h)=>{// 옥탑방 얹은 집
  Z(g,1.9,h-4.5,1.7,1,'#c9b49e','#8f7a78');R(g,'#5f7a68',1.75,h-4.62,2,.16);win(g,2.2,h-4.28,.7,.5,1);Z(g,.4,h-3.6,3.8,3.6,'#e0cfb4','#9c8a80');R(g,'#efe6d6',.3,h-3.7,4,.16);tank(g,.6,h-3.7,.8,.6);for(let k=0;k<9;k++)win(g,(.7+(k%3)*1.2),h-(3.3-1.12*(k/3|0)),.8,.6,hash(k*5+3)<.6,k%2)}],
 [4.6,4.2,(g,w,h)=>{// 느티나무와 평상
  Z(g,1.9,h-2,.32,2,'#7a6058','#43363f');leafy(g,2.1,h-2.7,1.5,1.15,44,['#25565a','#458a6e','#7cb88c']);RR(g,'#b08a68',.9,h-.52,2.3,.14);for(const d of [1,2,3])R(g,'#6a4c3c',d,h-.4,.1,.4);S(g,3.95,h,1,'#26324e|8','M0 0L0-270C0-300-12-306-36-306');glo(g,3.55,h-3,1,'255,214,140,.8')}]];
const FAR=k=>unit('rnf'+k,FP[k],.56,(g,w,h)=>atop(g,()=>R(g,lgr(g,0,0,0,h,'#4668963d','#5074a066','#688cb29e'),0,0,w,h)));
// 언덕 동네: 집 여덟 가지를 그려 두고 층층이 찍는다
const home=k=>tile('rnH'+k,1.5,1.5,(g,w,h)=>{const x=.2,W1=[.95,.74,1.04,.82,.9,.7,1,.8][k],H1=[.62,.86,.56,.74,.94,.6,.7,.9][k],t=h-H1-.12,c=[['#7f92ae','#4f628a'],['#9c8494','#64546e'],['#74969e','#456480'],['#a4988c','#685c78'],['#867a9e','#534e74'],['#90a8a4','#54707e'],['#b08672','#6e5064'],['#8298b4','#4e6488']][k];Z(g,x,t,W1,h-t,...c);
 for(let i=0;i<6;i++){const X=x+W1*(.12+.45*(i%2)),Y=t+(.16+.32*(i>>1)),l=hash(k*31+i*3);if(Y+.2>h)continue;R(g,'#181e3c80',X-.015,Y-.015,W1*.32+.03,.21);R(g,l<.55?(l<.3?'#ffe08e':'#ffb75c'):'#2c4064',X,Y,W1*.32,.18);R(g,'#28244099',X+W1*.15,Y,.016,.18)}
 if(k%4<2){const r=(.24+.06*(k%3)),o=.1,C=[['#5f8fc0','#2f5488'],['#c0705c','#7c3f48'],['#7f90a8','#475574'],['#4f9a94','#2b5c6c']][k>>1];poly(g,[[x-o,t+.05],[x+W1*.14,t-r],[x+W1*.86,t-r],[x+W1+o,t+.05]],lgr(g,0,t-r,0,t,...C));g.strokeStyle='#10163459';g.lineWidth=.016;g.beginPath();for(let i=1;i<9;i++){g.moveTo(x+W1*(.14+.08*i),t-r);g.lineTo(mix(x-o,x+W1+o,i/9),t+.05)}g.stroke();R(g,'#e2f0fab2',x+W1*.14,t-r-.01,W1*.72,.028)}
 else{R(g,'#c2ccd8',x-.04,t-.05,W1+.08,.08);if(k===2)S(g,x+W1*.3,t-.04,.34,'#4a8ccc','M-34 0L-30-62C-10-80 10-80 30-62L34 0Z');else if(k===6){R(g,c[0],x+W1*.4,t-.34,W1*.46,.32);R(g,'#ffd894',x+W1*.54,t-.25,.13,.13);R(g,'#c2ccd8',x+W1*.36,t-.38,W1*.54,.05)}else S(g,x+W1*.66,t,.36,'#33405e|5','M0 0L0-100M-28-92L28-92M-20-68L20-68')}});
const bush=k=>tile('rnG'+k,1.1,.8,(g,w,h)=>leafy(g,w/2,h*.6,w*.38,h*.4,18,k?['#274c5a','#3f7a72','#6aa48a']:['#24425e','#3a6a7a','#5f9496']));
const town=()=>tile('rnT',max(1000,A.W*1.02)/A.T,4.5,(g,w,h)=>{const H=X=>.7+.3*sin(X/w*12.566+1)+.18*sin(X/w*31.4);
 for(let r=0;r<6;r++){const z=.72+.08*r,n=round(w/(1.05*z)),by=X=>h-(.02+.6*(5-r)*H(X));if(!r){g.fillStyle='#3d5b72';g.beginPath();g.moveTo(0,h);for(let X=0;X<=w+.1;X+=.1)g.lineTo(X,by(X)-.32-.06*sin(X*9)-.03*sin(X*23));g.lineTo(w,h);g.fill()}for(let i=0;i<n;i++){const q=hash(i*13+r*71),X=(i+.5*(r%2)+hash(i*7+r*5)*.3)*w/n,k=(i*3+r*5+(q*2|0))%8,Y=by(X+.5);for(const d of X+1.6*z>w?[0,-w]:[0]){if(q>.45)g.drawImage(bush(i%2),X+d-.4,Y-.62*z,1.1*z,.8*z);const s=z*(.9+.2*q);g.drawImage(home(k),X+d,Y-1.38*s,1.5*s,1.5*s)}}
  if(r%2)for(let i=0;i<2;i++){const X=(i+.25+.5*hash(i+r*3))*w/2,Y=by(X)-.2;R(g,'#2c3a58',X-.015,Y-.5,.03,.6);g.drawImage(softS('rgba(255,224,164,.95)'),X-.4,Y-.9,.8,.8)}
  if(r<5)atop(g,()=>R(g,`rgba(88,124,176,${.22-.03*r})`,0,0,w,h))}});
// 비구름: 켜마다 큰 덩이에 잔 덩이가 붙은 한 윤곽, 머리 위는 짙은 구름장. 색은 구간 하늘에서 뽑는다
const cloud=H=>{const w1=al(max(900,A.W*.8)),h1=A.H*(A.PORT?.4:.56),P=airT(H).sky.map(c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16))),p=(t,a=1)=>`rgba(${P[t|0].map((v,j)=>round(mix(mix(v,P[(t|0)+1][j],t%1),92+j*j*9,.18)))},${a})`,
 c=hkc('rnc'+H,w1/3,h1/3,(g,w,h)=>{R(g,lgr(g,0,0,0,h,p(.05),p(.25),p(1.1,.9),p(1.6,0)),0,0,w,h);for(let k=0;k<5;k++){let s=k*999+7;const r=()=>hash(s++),z=h*(.21-.032*k),y=h*[.34,.49,.61,.71,.8][k],a=.45+.29*k,b=.06+.22*k,L=[],q=(X,Y,l,e,a,b)=>{for(const d of [0,w,-w])if(abs(X+d-w/2)<w/2+l*2){const x=X+d;g.moveTo(x+l*e,Y);g.ellipse(x,Y,l*e,l,0,0,7);if(b){g.rect(x-l*1.1,Y,l*2.2,y-Y+1);g.moveTo(a+d,y);g.lineTo(a+d,b);g.lineTo(x,Y-l*.6);g.lineTo(x,y);if(l>z*.17)L.push([x,Y,l])}}};
  g.save();g.beginPath();g.rect(-9,y,w+18,h);for(let i=0,n=w/z*1.8|0;i<n;i++)q((i+r())*w/n,y,z*(.16+.18*r()),2.1);
  for(let i=0,n=max(2,round(w/z/3.6));i<n;i++){const X=(i+.5+(r()-.5)*.8)*w/n,v=z*(.45+.75*r()),u=(r()-.5)*.6;for(let j=0,a,b;j<7;j++){const t=j/3-1+(r()-.5)*.4,l=v*(.62-.34*abs(t))*(.6+.6*r()),x=X+(t+u*(1-t*t))*v*1.9,Y=y-v*(1-t*t)*(.3+.42*r());q(x,Y,l,1.35,a||x,b||Y);a=x;b=Y-l*.6;for(let i=0;i<4;i++){const e=-PI*(.04+.92*r());q(x+cos(e)*l*1.15,Y+sin(e)*l*.8,l*(.12+.42*r()**2),1.25)}}}
  g.fillStyle=lgr(g,0,y-z*1.15,0,k>3?h:y+z*1.6,p(a),p(a*.45+b*.55),p(b),p(b,.55),p(b,0));g.fill();g.clip();for(const [X,Y,l] of L)g.drawImage(softS(p(a+.22,.42)),X-l*2.5,Y-l*1.9,l*4,l*2.9);g.restore()}
  R(g,lgr(g,0,0,0,h*.24,p(.02),p(.02,.9),p(.02,0)),0,0,w,h);for(let i=0;i<42;i++){const k=i%14,u=w*(.05+.07*hash(k*7)),v=h*(.1+.12*hash(k*3));g.drawImage(softS(p(.02,.95)),(i-14+hash(k*5))*w/14-u,h*.12-v,u*2,v*2)}});
 return hkc('rnC'+H,w1,h1,(g,w,h)=>{g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h)},c)};
// 전봇대
const pole=()=>tile('rnP',1.4,4.1,(g,w,h)=>{const p=.6;R(g,lgr(g,p-.09,0,p+.09,0,'#2c3654','#8390a6','#39445f'),p-.085,.04,.17,h);for(const a of [.2,.62]){RR(g,'#303b58',p-.5,a,1,.08);for(const d of [-.43,-.17,.17,.43])RR(g,'#c3cfd8',p+(d-.03),(a-.1),.06,.12,.02)}RR(g,lgr(g,p+.12,0,p+.56,0,'#5d6b84','#b4c0ca','#647188'),p+.13,1.02,.42,.56,.08);R(g,'#303b58',p,1.2,.16,.07);g.strokeStyle='#18203a';g.lineWidth=.022;for(const k of [.12,.155,.19]){g.beginPath();g.ellipse(p-.2,1.7,k,(k+.05),.2,0,7);g.stroke()}});
// 축대: 화면이 올라갈 때만 보인다
const dam=()=>tile('rnD',7,2.6,(g,w,h)=>{R(g,'#3a5272',0,0,w,h);stones(g,0,0,w,h,.46,['#5d7898','#6c86a4','#4f6988','#6d7a90'],3);R(g,lgr(g,0,0,0,h,'#14204000','#14204099'),0,0,w,h);R(g,'#a9bacb',0,0,w,.08)});
// 젖은 길과 길턱
const road=()=>tile('rnR',9,.58,(g,w,h)=>{R(g,lgr(g,0,0,0,h,'#4a6590','#30466e','#1d2b4c'),0,0,w,h);for(let i=0;i<70;i++){const X=hash(i*9)*w,q=hash(i*3),r=(.1+.5*hash(i*5));for(const d of [0,w,-w])O(g,q>.84?'#ffd69629':q>.4?'#bed8ec21':'#0a122c29',X+d,h*(.08+.9*hash(i*7)),r,(.008+.016*q))}});
const kerb=()=>tile('rnE',9,.44,(g,w,h)=>{const y=h-.16;let X=0;for(let i=0;X<w;i++){const L=min(w-X,(.7+.7*hash(i*5+2))),q=hash(i*3);R(g,q>.5?'#c3cdd8':'#b2bdcb',X,y,L,.05);R(g,lgr(g,0,y,0,h,q>.5?'#7f8da6':'#74829c','#4d5c7a'),X,y+.05,L,.11);R(g,'#18203eb2',X,y,.02,.16);if(q>.62)for(let k=0;k<5;k++)S(g,X+(.02+.03*k),y+.02,.26,k%2?'#6fae74':'#3f7f5c',`M-5 0Q${(k-2)*6}-50 ${(k-2)*20} ${-60-20*(k%3)}Q${(k-2)*14}-40 6 0Z`);X+=L}});
return {
 scn:{r:.02,y:gy=>gy*.93,halo:['rgba(255,200,140,.5)',14,.8],gl:'255,214,170',rf:'255,206,140',st:0,stars:[0,0,0,0],cw:6,glint:0},
 air:{206:{sky:['#14264e','#3d69a8','#8fa4d8','#ffc7a0'],fog:'120,156,196'},232:{sky:['#211b52','#5b4da4','#ad8fd0','#ffbcb0'],fog:'150,132,196'},188:{sky:['#0d2c44','#2c748c','#84bcbc','#ffdf9e'],fog:'120,170,172'}},
 near:'16,20,52',hues:[[206,46],[232,328],[188,44]],
 bg(x,gy,bq,pulse,now,sunX,sunY,sunR,tm){const {cx,T,W,H}=A,cy=A.camY*T,g0=gy+cy,gb=g0-T*RF;
  tm.forEach(([h,a],i)=>{cx.globalAlpha=i?a:1;tileS(cloud(h),x*T*.03+now*5,cy*.04-T*.4,0)});cx.globalAlpha=1;
  // 먼 번개: 11초에 한 번
  {const q=(now%11)/.9;if(q<1){cx.globalAlpha=.16*sin(q*PI);cx.fillStyle='#dfe8ff';cx.fillRect(0,0,W,gy);cx.globalAlpha=1}}
  tileS(town(),x*T*.06,gy-T*4.9+cy*.06,0);airPass(tm,gy,cy*.94,.48,.16,.34,'#33496a');
  const fb=gy-T*RF*.9+cy*.3;for(let i=floor(x*.3/4.4)-1,X;(X=(i*4.4-x*.3+hash(i*17)*1.1)*T)<W;i++){const c=FAR((i%4+4)%4);if(X+c._w>0)putS(c,X,fb-c._h);if(!(i&3))for(let j=0;j<5;j++){const q=(now*.11+j/5)%1,z=T*(.22+.5*q);cx.globalAlpha=.5*(1-q)*min(1,q*6);cx.drawImage(softS('rgba(216,224,238,.95)'),X+T*(.64-.9*q)-z,fb-T*(4.15+.8*q)-z,z*2,z*2)}cx.globalAlpha=1}
  bandS(band('rnf',T*1.1,(g,q)=>lgr(g,0,0,0,q,'#48689600','#48689680')),fb-T*1.1);if(x>9||cy>1){const c=dam();if(cy>1)tileS(c,x*T*.3,fb,0)}
  const rain=(n,sd,l,sp,al,lw,c)=>{cx.strokeStyle=c;cx.globalAlpha=al;cx.lineWidth=lw;cx.beginPath();for(let i=0;i<n;i++){const q=hash(i*7+sd),L=l*(.7+q*.6),yy=((i*97.3+now*sp*(.8+q*.4))%(g0+L*2))-L,xx=((i*61.7+q*300-yy*.2-x*T*.3)%(W+60)+W+60)%(W+60)-30;cx.moveTo(xx,yy);cx.lineTo(xx-L*.2,min(g0,yy+L))}cx.stroke();cx.globalAlpha=1};
  rain(min(110,W/11|0),1,T*.42,T*13,.3,1,'#cfe0ee');
  // 전선은 바람에 조금 흔들린다
  {const L=T*12,o=x*T*.44%L;cx.strokeStyle='#171e3a';for(const [a,s,l] of [[4.22,.34,.03],[4.18,.5,.024],[3.79,.42,.03],[3.74,.66,.022],[3.36,.5,.034]]){const Y=g0-T*a;cx.lineWidth=T*l;cx.beginPath();for(let X=-o;X<W;X+=L){cx.moveTo(X,Y);cx.quadraticCurveTo(X+L/2,Y+T*(s*2+.07*sin(now*1.4+a*9)),X+L,Y)}cx.stroke()}for(let X=-o;X<W+T;X+=L)putS(pole(),X-T*.6,gb-T*3.94)}
  tileS(road(),x*T*.58,gb,0);
  rowS(x,.58,7.2,44,.08,5,k=>unit('rn'+k,NP[k],1),c=>g0-c._h,(c,X,k)=>{
   if(!k){const q=5*sin(now*2.1);for(const c of ['#7a4022|13','#e59a50|9'])S(cx,X+T*3.44,gb-T*1.38,T,c,`M0-6C24 0 34-10 ${34+q} ${q-26}`);putS(cat(now%5.3<.16?1:0),X+T*2.9,gb-T*2.47)}
   if(k===3){// 도는 표시등
    const px=X+T*4.33,w=T*.24,h=T*.98,py=gb-T*1.82;cx.save();cx.beginPath();cx.rect(px,py,w,h);cx.clip();for(let i=-2;i<7;i++){const yy=py+i*T*.24+(now*T*.2)%(T*.48);poly(cx,[[px,yy+T*.16],[px+w,yy],[px+w,yy+T*.1],[px,yy+T*.26]],i&1?'#e2483f':'#2f6fd0')}cx.restore()}
   if(k===4){cx.fillStyle='#e6f4fc';for(let i=0;i<9;i++){const q=(now*1.5+hash(i*3))%1;cx.globalAlpha=.85*(1-q*.4);cx.fillRect(X+T*(.95+i*.56),gb-T*(1.62-1.6*q*q),1.6,T*.07+q*4)}cx.globalAlpha=1}});
  tileS(kerb(),x*T*.58,gb-T*.36,0);
  // 튀는 물방울: 두 겹 물결과 갈라지는 물줄기 넷
  cx.strokeStyle='#e2f0fa';cx.lineCap='round';cx.lineWidth=max(1.1,T*.014);for(let i=0;i<16;i++){const p=now*1.7+hash(i*5),q=p%1,c=floor(p),X=((hash(c*13+i*7)*W*1.3-x*T*.58)%W+W)%W,Y=g0-T*(.06+.4*hash(c*5+i*11)),k=T*(.7+.6*hash(i*3)),F=(s,t)=>[X+s*k*.15*t,Y-k*(.62-.3*s*s)*t*(1-t)];cx.globalAlpha=.8*(1-q);cx.beginPath();for(const r of [.04+.18*q,.13*q-.02])if(r>.03){cx.moveTo(X+k*r,Y);cx.ellipse(X,Y,k*r,k*r*.3,0,0,7)}if(q<.6)for(const s of [-1,-.45,.3,.95]){const t=q/.6,a=max(0,t-.4);cx.moveTo(...F(s,a));cx.quadraticCurveTo(...F(s,(a+t)/2),...F(s,t))}cx.stroke()}cx.lineCap='butt';cx.globalAlpha=1;
  rain(min(30,W/20|0),50,T*.9,T*19,.5,max(1.2,T*.015),'#e2eefa')}
}};
