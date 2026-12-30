/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 '봄'(3·4·5월): 북두칠성이 뜬 벚꽃빛 자홍 하늘, 살구빛 지평선. 꽃나무, 문 활짝 연 기와집, 빨래, 진달래, 민들레 홀씨
(window.NRS=window.NRS||{})['dodge-s-spring']=A=>{
const {lg,rg,ov,rr,rnd,fbm,mkc}=A,{sin,cos,PI,min,max,sqrt}=Math,
// 수 둘은 직선, 넷·여섯은 휜 선
tr=(c,P)=>{c.beginPath();P.forEach((q,i)=>c[i?q.length>4?'bezierCurveTo':q.length>2?'quadraticCurveTo':'lineTo':'moveTo'](...q))},
sh=(c,f,...P)=>{tr(c,P);c.closePath();c.fillStyle=f;c.fill()},
st=(c,f,w,...P)=>{tr(c,P);c.strokeStyle=f;c.lineWidth=w;c.stroke()},
sm=(a,b,v)=>(v=max(0,min(1,(v-a)/(b-a))))*v*(3-2*v),
al=(p,a)=>p+(a*255|256).toString(16).slice(1),
glo=(c,x,y,r,p,a=1)=>rr(c,x-r,y-r,r*2,r*2,0,rg(c,x,y,r,[al(p,a),[.4,al(p,a*.3)],p+'00'])),
// 하늘: 바탕 + 늘린 성운
TX={},
sky0=(c,E,C,f)=>{const w=E.wide?176:80,h=E.wide?99:168,I=TX[w]||(()=>{const o=mkc(w,h),g=o.getContext('2d'),d=g.createImageData(w,h);for(let j=0,i=0;j<h;j++)for(let a=0;a<w;a++,i+=4){const x=a/h,y=j/h;d.data.set([...f(x,y,x*.8-y*.6,x*.6+y*.8).map(v=>v+rnd(i)),255],i)};g.putImageData(d,0,0);const b=TX[w]=mkc(w*4,h*4),q=b.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(o,0,0,w*4,h*4);return b})();rr(c,0,0,E.W,E.H,0,lg(c,0,0,0,E.H,C));c.globalCompositeOperation='lighter';c.drawImage(I,0,0,E.W,E.H);c.globalCompositeOperation='source-over';for(let i=0;i<(E.wide?200:90);i++){const r=E.S*(.35+.5*rnd(i*9));ov(c,rnd(i*3)*E.W,rnd(i*7)*E.H*.9,r,r,al('#e1ebff',.18+.5*rnd(i*5)))}},
// 별자리(폰에선 돌보다 흐리게)
cons=(c,E,[x,y,s],P,L,p)=>{const w=E.wide;for(const l of L)st(c,al(p,w?.5:.17),max(1,E.S*.55),...l.map(i=>[x+P[i][0]*s,y+P[i][1]*s]));for(const [a,b,z,q] of P){const r=max(1.1,E.S*(w?1.6:1.15)*z);glo(c,x+a*s,y+b*s,E.S*(w?10:7)*z,q||p,w?1:.45);ov(c,x+a*s,y+b*s,r,r,w?'#fff':al(p,.6))}},
// 지평선 뒤의 빛
back=(c,E,h,p,a)=>{const S=E.S,r=E.R*S,q=r+h*S,k=v=>(r+h*S*v)/q;rr(c,0,E.by-h*S,E.W,E.H,0,rg(c,E.cx,E.by+r,q,[al(p,a),[k(0),al(p,a)],[k(.16),al(p,a*.42)],[k(.45),al(p,a*.13)],p+'00']));if(E.wide)for(const s of [-1,1]){c.save();c.translate(E.cx+s*(200+E.sd*.46)*S,E.by-20*S);c.scale(1,.55);glo(c,0,0,E.sd*.62*S,p,a);c.restore()}},
// 자리와 땅 높이(칸)
XY=E=>{const w=E.W/E.S/2,R=E.R,d=min(E.sd,420),k=E.k,D=q=>R-sqrt(max(0,R*R-q*q)),t=200+d*.26;E.w=w+34;if(!E.wide){E.g=D;return{home:-112,seat:-37,tree:117,toy:52,l:13-w,r:w-14}}
 E.g=q=>min(D(q),9-(q<0?24*sm(110,206,-q)-7*sm(210+d*.85,250+d,-q):18*sm(110,t-15*k,q)+15*sm(t+24*k,196+d*.68,q))+sin(q*.05));return{home:-200-d*.6,seat:t,tree:200+d*.68,toy:-200-d*.14,l:-200-d*.955,r:200+d*.935}},
at=(c,E,x,k,f)=>{c.save();c.translate(x,E.g(x));c.scale(k,k);f(c);c.restore()},
// C 위 아래 번지는빛 테두리
soil=(c,E,C,f)=>{const w=E.w,V=E.vb+32,G=[];for(let x=-w;x<w+4;x+=4)G.push([x,E.g(x)]);c.save();sh(c,lg(c,0,E.wide?-40:0,0,E.wide?18:46,[C[0],C[1]]),...G,[w,V],[-w,V]);c.clip();c.shadowColor=C[2];c.shadowBlur=(E.wide?36:22)*E.S;sh(c,C[3],...G,[w,-300],[-w,-300]);c.shadowBlur=0;f(w);st(c,C[3],1.5,...G);c.restore()},
turf=(c,E,n,h,C)=>{n*=E.w/390;for(let i=0;i<n;i++){const x=E.w*(2*rnd(i*3+1)-1),l=h*(E.wide?1:.7)*(.25+1.7*sm(.35,.75,fbm(x*.05,3,1,2)))*(.55+.7*rnd(i*7)),a=(rnd(i*5)-.5)*1.2,y=E.g(x);st(c,C[i%C.length],.45+.35*rnd(i),[x,y+.8],[x+a*l*.25,y-l*.6,x+a*l,y-l])}},
twig=(B,x,y,a,l,w,d,D,s)=>{const X=x+cos(a)*l,Y=y+sin(a)*l,q=(rnd(s)-.5)*l*.45;B.push([d,x,y,(x+X)/2-sin(a)*q,(y+Y)/2+cos(a)*q,X,Y,w]);if(d<D){const n=d?2+(rnd(s*3)>.7):4;for(let i=0;i<n;i++)twig(B,X,Y,a-.2*sin(a+PI/2)+(i-(n-1)/2)*(d?.74:.6)+(rnd(s+i*5+1)-.5)*.5,l*(.64+.2*rnd(s+i*3)),w*.64,d+1,D,s*3+i+1)}return B},
limb=(c,B,C)=>{[[0,1.5],[0,1],[.24,.34]].forEach(([o,W],j)=>{for(const [,x,y,a,b,X,Y,t] of B)st(c,C[j],t*W,[x+t*o,y],[a+t*o,b,X+t*o,Y])})},
// 나뭇갓: 어두운 잎부터 밝은 잎까지
crown=(c,P,n,s,C,f)=>P.forEach(([x,y,r],j)=>C.forEach((q,t)=>{const u=t/(C.length-1);for(let i=n*r*r*(1-.6*u)|0;i-->0;){const a=rnd(i*7+j*31+t*101)*6.3,d=r*(1-.4*u)*sqrt(rnd(i*11+j*17+t*57));f(c,x+cos(a)*d+r*.34*u,y+sin(a)*d*.84-r*.38*u,s*(.7+.6*rnd(i*5+t)),a*3,q,t)}})),
bl=(c,x,y,s,a,q,t,m='#d9617f')=>{if(t<3)return ov(c,x,y,s*1.15,s,q,a);for(let i=0;i<5;i++){const b=a+i*1.257;ov(c,x+cos(b)*s*.52,y+sin(b)*s*.52,s*.5,s*.36,q,b)}ov(c,x,y,s*.2,s*.2,m)},
// 기와집. w 벽 r 지붕 g 골 d 문살 p 기둥 s 돌
home=(c,C)=>{const v=t=>-31+5.4*t*(1-t),e=t=>-18.4+7.6*t*(1-t),b=(x,y,w,h,f)=>rr(c,x,y,w,h,0,f),D=(x,w,y,h,n)=>{b(x,y,w,h,rg(c,x+w*.42,y+h*.5,w*1.1,['#fff3e8','#ffd0b2','#dd8a6a']));for(let i=0;i<=n;i++)b(x+w*i/n-(i===n/2?.4:.18),y,i===n/2?.8:.36,h,C.d);for(const q of [.12,.2,.46,.54,.82])b(x,y+h*q,w,.26,C.d);st(c,C.d,.8,[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y])};
 for(let i=0;i<39;i++)rr(c,-27+i%13*4.2-(i/13&1),-2.4+(i/13|0)*3.4+i%3*.2,4.5,3.5,1.1,C.s[i*7%3]);st(c,C.g,.35,[-27,-2.3],[27,-2.3]);
 b(-23,-18,46,15.6,lg(c,0,-18,0,-2,[C.w[0],C.w[1]]));D(-9.6,8.6,-14.6,10.4,6);D(2.4,8.6,-14.6,10.4,6);D(14.6,5,-12.6,5,4);
 b(-21,-14.4,7.6,11.4,C.w[2]);for(let i=0;i<4;i++)b(-19.3+i*1.9,-14.2,.4,11,C.d);
 for(const x of [-23,-11.8,0,12.2,23])b(x-.9,-18,1.8,15.6,lg(c,x-1,0,x+1,0,[C.w[0],C.p,C.w[0]]));
 b(-12,-4.4,35,2,lg(c,0,-4.4,0,-2.4,['#e39a58','#6b3f38','#241a3a']));for(const x of [-6.2,-4.4,5.4,7.1])ov(c,x,-2.4,.9,.42,'#efe6f2');b(-23,-18,46,2.6,'#0404188c');
 sh(c,C.r[0],[-31.4,-17.7],[0,-13.6,31.4,-17.7],[31,-19.4],[-31,-19.4]);sh(c,lg(c,-10,-31,8,-15,[C.r[2],C.r[1],C.r[0]]),[-31,-18.4],[0,-14.6,31,-18.4],[22.6,-22.2,18.6,-31],[0,-28.3,-18.6,-31],[-22.6,-22.2,-31,-18.4]);
 for(let i=0;i<=26;i++){const t=i/26,x=-18.6+37.2*t,X=-31+62*t,m=(x+X)/2-(t-.5)*3.4,n=(v(t)+e(t))/2+1.2;st(c,C.r[0],.75,[x,v(t)],[m,n,X,e(t)]);st(c,C.g,.24,[x+.5,v(t)],[m+.5,n,X+.5,e(t)]);ov(c,X,e(t)+.5,.85,.8,C.r[0]);ov(c,X+.1,e(t)+.4,.5,.46,C.r[1])}
 for(const [f,w,y] of [[C.r[0],2.7,0],[C.r[1],1.5,-.1],[C.g,.4,-1]])st(c,f,w,[-19.3,-31.8+y],[0,-29.1+y,19.3,-31.8+y])},
// 벽돌 굴뚝(집 뒤)
jar=(c,C,q)=>{c.scale(q,1);sh(c,lg(c,-4,0,4.4,0,C),[-2.3,.6],[-4.6,-3.4,-4,-6.6],[-3.4,-8.6,-2.6,-9],[2.6,-9],[3.4,-8.6,4,-6.6],[4.6,-3.4,2.3,.6]);ov(c,0,-9.3,3.5,.9,C[0]);sh(c,C[1],[-3.3,-9.5],[-2.6,-10.9,0,-11],[2.6,-10.9,3.3,-9.5]);st(c,C[2],.3,[-3.6,-6.2],[0,-5.2,3.7,-6.2]);st(c,C[2],.5,[2.5,-8],[3.6,-5.6,2.6,-3])},
JR=[[33.5,.95,1],[42,.66,1.25],[48.8,.62,.84]],
// 등받이가 우리 쪽
seat=(c,W,G,f)=>{for(const x of [-14,14]){st(c,W[0],1.4,[x,.4],[x*.97,-6],[x,-10.8]);st(c,W[0],1,[x-2,.4],[x+2,.4])}f(c);for(const y of [-5,-7.4,-9.8]){rr(c,-15,y-.8,30,1.7,.6,lg(c,0,y-1,0,y+1,[W[2],W[1],W[0]]));st(c,G,.3,[-14.4,y-.8],[14.4,y-.8])}},
body=(c,x,y,w,C,G)=>{sh(c,lg(c,x-w,0,x+w,0,[C[0],C[1],C[0]]),[x-w,-4],[x-w*1.15,y+2.6,x-w*.8,y+1.1],[x-w*.5,y,x-1.2,y-.4],[x+1.2,y-.4],[x+w*.5,y,x+w*.8,y+1.1],[x+w*1.15,y+2.6,x+w,-4]);st(c,G,.5,[x+1,y-.4],[x+w*.5,y,x+w*.8,y+1.1],[x+w*1.08,y+2,x+w,y+5])},
W=['#a8929a','#e6dad6','#fbf4f0'],
pup=(c,G,n)=>{const C=W;c.translate(21,.6);sh(c,C[1],[-3,.5],[-4.6,-4.2,-2,-7.6],[0,-8.4,2.2,-7.4],[4.8,-4.2,3,.5]);ov(c,0,-.6,4.5,1.4,C[1]);ov(c,0,-2.6,1.5,2.9,C[0],.1);st(c,G,.45,[2.5,-7],[4.5,-4.6,4.4,-1.2]);st(c,n,1.3,[-2.2,-7.7],[0,-6.5,2.4,-7.4]);ov(c,-3.2,-11,2.2,1.4,C[1],.5);ov(c,.2,-10.4,3.1,2.9,C[1]);ov(c,-4.9,-12.1,.72,.6,'#2a1c34',.5);sh(c,'#a87a6c',[.1,-13],[4.4,-12.9,4.2,-8.4],[3.3,-6.1,1.9,-8.3],[1.7,-10.9,.1,-13]);st(c,G,.4,[.9,-13.1],[4.3,-12.7,4.2,-8.4])},
bk=(S,w,h,f)=>{const o=mkc(w*S,h*S),q=o.getContext('2d');q.scale(S,S);q.translate(w/2,h/2);q.lineCap=q.lineJoin='round';f(q);return(c,x,y,a=0,s=1)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.drawImage(o,-w/2,-h/2,w,h);c.restore()}},
wag=c=>{for(const [f,w] of [[W[0],2.6],[W[2],1.8]])st(c,f,w,[0,3],[2.6,1.6,1.4,-1.4],[.4,-2.6,-.8,-1.4])},
HS={w:['#1d1238','#4a2c54','#4a2c42'],r:['#1c1236','#46305e','#7c5478'],g:'#ffc7b0',d:'#40222e',p:'#7a4c5e',s:['#3c2850','#54385e','#6e4a6c']},
DP=[[0,.62,.9],[.2,.4,1],[.36,.36,.95],[.52,.34,.75],[.55,.58,.85],[.88,.6,.95],[.94,.28,1.1]],
PK=['#5c2a5a','#a8527f','#e691ae','#fcc8d4','#fff5f4'],TR=twig([],0,0,-PI/2-.08,10,4.2,0,3,11).filter(q=>!q[0]||q[6]<-13);
return{neb:['#c26bd0','#ffa98a'],rim:'#ffc9a8',
sky(c,E){sky0(c,E,['#0b1034',[.34,'#160e36'],[.58,'#2d0935'],[.8,'#390738'],[.92,'#270838'],'#641f46'],(x,y,a,b)=>{const e=sm(.9,.6,y),n=sm(.46,.82,fbm(a*2+3,b*2.4,8,4))*e,m=sm(.36,.78,fbm(a*2.1+21,b*1.9+4,2,4))*(.35+y*.5)*e;return[n*10+m*35,n*6+m*7,n*20+m*18]});
 back(c,E,E.wide?30:25,'#ff95a0',.85);
 cons(c,E,E.wide?[E.cx+(200+E.sd*.17)*E.S,E.H*.05,min(E.sd*.68*E.S,E.H*.42)]:[E.W*.16,E.H*.1,E.W*.66],DP,[[0,1,2,3,4,5,6,3]],'#ffe6f4')},
land(c,E){const p=XY(E),k=E.k,S=E.S*k;
 // 진달래 덤불
 at(c,E,p.l,k*1.05,c=>{const P=[];for(let i=0;i<9;i++){const X=(i-4)*4+rnd(i+5)*3,Y=-7-17*rnd(i*3+5)*(1-(i-4)**2/24);st(c,'#3a1c40',.9,[X*.2,1],[X*.5,Y*.5,X,Y]);P.push([X,Y,4.2+1.8*rnd(i*7)])}crown(c,P,.7,1.25,['#43184e','#86337c','#c9609f','#f3a9cd'],bl)});
 // 목련: 잎보다 먼저 피는 흰 꽃송이
 at(c,E,p.r,k*.95,c=>{const B=twig([],0,0,-PI/2-.1,9,2.4,0,3,23);limb(c,B,['#1d1030','#5a3850','#c89aa0']);for(const [d,,,,,X,Y] of B)if(d>1)for(const [a,q] of [[-.5,'#c3a0c8'],[.5,'#f6e2ea'],[0,'#fffaf6']])ov(c,X+a*1.6,Y-1.8,1,2.3,q,a)});
 at(c,E,p.home,k,c=>{home(c,HS);
  // 활짝 연 문: 밝은 방, 낮은 상 위의 꽃병, 밖으로 젖힌 문짝
  c.fillStyle=lg(c,0,-15,0,-4,['#fff4ea','#ffd2b8','#d98e76']);c.fillRect(2.4,-14.8,8.6,10.6);rr(c,4.4,-6.4,5,.7,.2,'#6b3030');for(const x of [5,8.7])st(c,'#6b3030',.5,[x,-6],[x,-4.4]);rr(c,6.2,-8.2,1.3,1.9,.5,'#7a94c4');for(const [x,y] of [[-1.3,-2.6],[.2,-3.6],[1.5,-2.4]]){st(c,'#5a4030',.25,[6.8,-8],[6.8+x,-8+y]);ov(c,6.8+x,-8+y,.8,.7,'#f08aa8')}
  for(const [x,d] of [[2,-3],[11.4,3]]){sh(c,'#ffdccb',[x,-15],[x+d,-15.8],[x+d,-3.4],[x,-4.2]);for(const q of [0,.5,1])st(c,HS.d,.5,[x+d*q,-15-.8*q],[x+d*q,-4.2+.8*q]);for(const y of [-15,-12,-9,-6.6,-4.2])st(c,HS.d,.4,[x,y],[x+d,y+(y+9.6)*.075])}});
 for(const [x,s,q] of JR)at(c,E,p.home+x*k,k*s,c=>jar(c,['#22163a','#5c3c54','#b07a80'],q));
 at(c,E,p.tree,k*(E.wide?1.3:1),c=>{limb(c,TR,['#1d1030','#54304c','#c08a88']);crown(c,TR.filter(q=>q[0]).map((q,i)=>[q[5]*1.08,q[6]*1.08-1,3.6+2.6*rnd(i*3)]),.75,1.05,PK,bl)});
 soil(c,E,['#4a386e','#1e163e','#d89a98','#dcae98'],w=>{turf(c,E,480,5,['#30305c','#4a4a72'])});
 turf(c,E,420,3.6,['#3a3a62','#5e5c7c','#c9a0a4']);
 // 민들레 홀씨와 작은 들꽃
 for(let i=0;i<(E.wide?26:11);i++){const w=E.W/E.S/2,x=-w+2*w*rnd(i*17+4),y=E.g(x),h=(2.6+3*rnd(i*5))*k;st(c,'#8a7f8e',.4*k,[x,y+1],[x+h*.1,y-h]);if(i%3)bl(c,x+h*.1,y-h,1.1*k,i,i%2?'#ffe9ee':'#f6b9c8',3);else{glo(c,x+h*.1,y-h,2.6*k,'#fff4ea',.8);for(let j=0;j<13;j++){const a=j*.483,r=(1.3+.5*(j%2))*k;ov(c,x+h*.1+cos(a)*r,y-h+sin(a)*r,.24*k,.24*k,'#fff6ee')}}}
 // 빨랫줄: 장대 둘과 처진 줄
 at(c,E,p.toy,k,c=>{for(const x of [-14,14]){st(c,'#2a1838',1.4,[x,1],[x*.97,-17]);st(c,'#a8788a',.4,[x+.3,.6],[x*.97+.3,-17])}st(c,'#f0d4dc',.4,[-13.6,-16.4],[0,-13.8,13.6,-16.4])});
 const z=k*(E.wide?1:1.1);at(c,E,p.seat,z,c=>{seat(c,['#1c1236','#5a3a52','#a87480'],'#ffd9c4',c=>{body(c,-5,-15.4,4.9,['#3c4a70','#7f98bc'],'#ffe2cc');body(c,5.4,-13.6,4.3,['#96586a','#f0b8a8'],'#fff0e0')});pup(c,'#ffe6dc','#7fb0d8')});
 // 움직이는 것
 const B=(w,h,f)=>bk(S*1.14,w,h,f),ln=(w,h,a,b,f)=>B(12,26,c=>{sh(c,lg(c,-w,0,w,0,[a,b,a]),[-w,0],[w,.3],[w*1.02,h],[w*.4,h+.8,0,h],[-w*.6,h-.7,-w,h+.2]);f&&f(c);st(c,'#fff8',.35,[w,.4],[w*1.02,h]);for(const x of [-w*.7,w*.7])st(c,'#c88',.7,[x,-.7],[x,.8])}),
 CL=[ln(3.6,9.6,'#b892b4','#fff2f0',c=>{for(const y of [2.6,5,7.4])st(c,'#e88aa288',.7,[-3.6,y],[3.6,y+.2])}),ln(2.6,6.4,'#6c84b4','#c4dcf4'),ln(3.2,8.4,'#c08a86','#ffe4c8',c=>{for(const [x,y] of [[-1.4,2.4],[1.3,4],[-1,6.2]])ov(c,x,y,.7,.7,'#e0788a')})],
 h1=B(12,14,c=>{rr(c,-1.2,2,2.4,2.6,.6,'#d99c84');ov(c,0,.7,3.4,.9,'#e8b498');ov(c,0,-.2,2.9,3.2,'#553343');st(c,'#7d5060',.5,[-1.6,-2.4],[-2.2,-.6,-1.6,1.2]);st(c,'#ffcfae',.55,[1,-3.2],[2.9,-2.5,2.8,.4])}),h2=B(12,14,c=>{ov(c,0,.2,2.9,3.1,'#74414a');ov(c,.2,-3.5,1.6,1.4,'#74414a');sh(c,'#74414a',[-2.8,.4],[-3.3,4,-1.4,5.2],[0,6,1.4,5.2],[3.3,4,2.8,.4]);st(c,'#9c6266',.4,[-1.4,.6],[-1.7,3,-.9,4.6]);st(c,'#ff9ab0',.9,[-1.2,-2.7],[.2,-2.2,1.6,-2.7]);st(c,'#ffd8bc',.55,[1.2,-2.4],[3,-1.8,2.8,1.8])}),
 tl=B(10,11,wag),sx=p.seat,sy=E.g(sx),tx=p.toy,ty=E.g(tx);
 return(x,T)=>{CL.forEach((f,i)=>f(x,tx+(-8+i*7.6)*k,ty-(14.9-(i===1?.4:0))*k,.1*sin(T*1.3+i*.9)+.05*sin(T*2.9+i*2),k));
  h1(x,sx-5*z,sy-18.6*z,.05+.09*sin(T*.5),z);h2(x,sx+4.8*z,sy-16.8*z,-.18+.1*sin(T*.43+2),z);tl(x,sx+21*z,sy-1.6*z,.28*sin(T*7)*max(0,sin(T*.8)),z)}}}};
