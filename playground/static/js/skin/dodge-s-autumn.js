/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 '가을'(9·10·11월): 카시오페이아가 뜬 남색 하늘, 아래는 붉은 포도주빛, 지평선에만 남은 노을. 단풍나무, 감나무, 굴뚝 연기, 억새, 코스모스
(window.NRS=window.NRS||{})['dodge-s-autumn']=A=>{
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
flue=(c,b)=>{rr(c,-2.8,-28,5.6,29,0,lg(c,-2.8,0,2.8,0,b));for(let i=0;i<20;i++){const y=-27.6+i*1.45;rr(c,-2.8,y,5.6,.28,0,b[0]);for(let x=-1.9+i%2*.95;x<2.7;x+=1.9)rr(c,x,y,.28,1.45,0,b[0])}rr(c,-1.6,-32,3.2,3.6,.5,lg(c,-1.6,0,1.6,0,b));rr(c,-2,-32.4,4,1,.4,b[1]);rr(c,-3.7,-29.4,7.4,1.7,.4,b[1]);rr(c,-3.7,-28.2,7.4,.6,0,b[0])},
jar=(c,C,q)=>{c.scale(q,1);sh(c,lg(c,-4,0,4.4,0,C),[-2.3,.6],[-4.6,-3.4,-4,-6.6],[-3.4,-8.6,-2.6,-9],[2.6,-9],[3.4,-8.6,4,-6.6],[4.6,-3.4,2.3,.6]);ov(c,0,-9.3,3.5,.9,C[0]);sh(c,C[1],[-3.3,-9.5],[-2.6,-10.9,0,-11],[2.6,-10.9,3.3,-9.5]);st(c,C[2],.3,[-3.6,-6.2],[0,-5.2,3.7,-6.2]);st(c,C[2],.5,[2.5,-8],[3.6,-5.6,2.6,-3])},
JR=[[33.5,.95,1],[42,.66,1.25],[48.8,.62,.84]],
// 등받이가 우리 쪽
seat=(c,W,G,f)=>{for(const x of [-14,14]){st(c,W[0],1.4,[x,.4],[x*.97,-6],[x,-10.8]);st(c,W[0],1,[x-2,.4],[x+2,.4])}f(c);for(const y of [-5,-7.4,-9.8]){rr(c,-15,y-.8,30,1.7,.6,lg(c,0,y-1,0,y+1,[W[2],W[1],W[0]]));st(c,G,.3,[-14.4,y-.8],[14.4,y-.8])}},
body=(c,x,y,w,C,G)=>{sh(c,lg(c,x-w,0,x+w,0,[C[0],C[1],C[0]]),[x-w,-4],[x-w*1.15,y+2.6,x-w*.8,y+1.1],[x-w*.5,y,x-1.2,y-.4],[x+1.2,y-.4],[x+w*.5,y,x+w*.8,y+1.1],[x+w*1.15,y+2.6,x+w,-4]);st(c,G,.5,[x+1,y-.4],[x+w*.5,y,x+w*.8,y+1.1],[x+w*1.08,y+2,x+w,y+5])},
W=['#a8929a','#e6dad6','#fbf4f0'],
pup=(c,G,n)=>{const C=W;c.translate(21,.6);sh(c,C[1],[-3,.5],[-4.6,-4.2,-2,-7.6],[0,-8.4,2.2,-7.4],[4.8,-4.2,3,.5]);ov(c,0,-.6,4.5,1.4,C[1]);ov(c,0,-2.6,1.5,2.9,C[0],.1);st(c,G,.45,[2.5,-7],[4.5,-4.6,4.4,-1.2]);st(c,n,1.3,[-2.2,-7.7],[0,-6.5,2.4,-7.4]);ov(c,-3.2,-11,2.2,1.4,C[1],.5);ov(c,.2,-10.4,3.1,2.9,C[1]);ov(c,-4.9,-12.1,.72,.6,'#2a1c34',.5);sh(c,'#a87a6c',[.1,-13],[4.4,-12.9,4.2,-8.4],[3.3,-6.1,1.9,-8.3],[1.7,-10.9,.1,-13]);st(c,G,.4,[.9,-13.1],[4.3,-12.7,4.2,-8.4])},
bk=(S,w,h,f)=>{const o=mkc(w*S,h*S),q=o.getContext('2d');q.scale(S,S);q.translate(w/2,h/2);q.lineCap=q.lineJoin='round';f(q);return(c,x,y,a=0,s=1)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.drawImage(o,-w/2,-h/2,w,h);c.restore()}},
wag=c=>{for(const [f,w] of [[W[0],2.6],[W[2],1.8]])st(c,f,w,[0,3],[2.6,1.6,1.4,-1.4],[.4,-2.6,-.8,-1.4])},
fume=(x,o,T,X,Y,k,h,d,a)=>{for(let i=0;i<7;i++){const q=(T*.11+i/7)%1;x.globalAlpha=a*sin(q*PI)*(1-q*.5);o(x,X+k*(q*q*d+sin(T*.6+i*2)*1.4*q),Y-q*h,0,k*(.32+q*.95))}x.globalAlpha=1},
HS={w:['#1a0d28','#4a2836','#4c2e34'],r:['#180d28','#47283c','#87505a'],g:'#ffbda0',d:'#3a1c20',p:'#7c4a48',s:['#3a2238','#523448','#6e4a54']},
CS=[[0,0,.9],[.27,.35,1],[.55,.25,1.15],[.7,.68,1.05],[1,.4,1]],
// 단풍잎: 다섯 갈래와 꼭지
mp=(c,x,y,s,a,q)=>{c.save();c.translate(x,y);c.rotate(a);const P=[];for(let i=0;i<10;i++){const r=s*(i%2?.46:[1.3,1.1,.75,.75,1.1][i/2]),b=i*.628;P.push([sin(b)*r,-cos(b)*r])}sh(c,q,...P);st(c,q,s*.16,[0,0],[0,s*1.3]);c.restore()},
TR=twig([],0,0,-PI/2-.04,11,4.4,0,3,31),PT=twig([],0,0,-PI/2+.1,8.4,3.2,0,4,17);
return{neb:['#a8466a','#5650c0'],rim:'#ffc0a0',amber:.5,red:'rgba(90,20,20,0)',
sky(c,E){sky0(c,E,['#01122c',[.3,'#04142e'],[.4,'#220a28'],[.48,'#350422'],[.74,'#380221'],[.86,'#2b0526'],[.935,'#1e072a'],'#8a3c34'],(x,y,a,b)=>{const e=sm(.9,.6,y),n=sm(.44,.8,fbm(a*2.2+17,b*2.3+2,3,4))*e,m=sm(.42,.8,fbm(a*2.4+31,b*2.1,7,4))*e*sm(.2,.75,y);return[n*2+m*16,n*10+m*2,n*17+m*3]});
 back(c,E,E.tall?30:24,'#ff8a52',.95);
 cons(c,E,E.wide?[E.cx+(200+E.sd*.22)*E.S,E.H*.12,min(E.sd*.58*E.S,E.H*.36)]:[E.W*.4,E.H*.14,E.W*.46],CS,[[0,1,2,3,4]],'#ffeee4')},
land(c,E){const p=XY(E),k=E.k,S=E.S*k,fx=p.home-25.4*k,B=(w,h,f)=>bk(S*1.14,w,h,f);
 at(c,E,fx,k,c=>flue(c,['#2a1420','#a0604a','#6c3c3a']));at(c,E,p.home,k,c=>{home(c,HS);
  // 처마 밑 곶감(넓은 화면에서만)
  if(E.wide)[[-10.6,3],[-8.1,2],[-1.5,4],[1.1,2],[11.9,3],[20.6,4]].forEach(([x,n])=>{st(c,'#c8a090',.25,[x,-16],[x,-15.4+n*2.3]);for(;n-->0;){const y=-14.2+n*2.3;ov(c,x,y,.85,1.2,'#6a2420');ov(c,x+.12,y,.62,.95,'#c86a4c');ov(c,x,y-1.1,.45,.25,'#3a2018')}})});
 for(const [x,s,q] of JR)at(c,E,p.home+x*k,k*s,c=>jar(c,['#22122a','#5a3438','#b8785c'],q));
 // 감나무: 잎은 거의 지고 감 몇 알
 at(c,E,p.toy,k*1.05,c=>{limb(c,PT,['#160a22','#4a2a36','#b87c60']);PT.forEach(([d,,,,,X,Y],i)=>{if(d>1&&rnd(i*7+2)>.84){ov(c,X,Y+1.5,1.7,1.6,'#44161f');ov(c,X+.1,Y+1.4,1.4,1.3,rg(c,X,Y+1.5,1.8,['#ffb09c','#d65848','#8e2c2e'],X+.5,Y+.8));ov(c,X,Y+.2,.8,.32,'#5a4638')}})});
 at(c,E,p.tree,k*(E.wide?1.3:.94),c=>{limb(c,TR,['#1c0f26','#583440','#c89078']);crown(c,TR.filter(q=>q[0]).map((q,i)=>[q[5]*.94,q[6]*1.1,4+2.4*rnd(i*3)]),.78,1.1,['#3a1428','#7a2434','#b8423a','#e4734f','#ffc09a'],(c,x,y,s,a,q,t)=>t<2?ov(c,x,y,s*1.2,s,q,a):mp(c,x,y,s*1.15,a,q))});
 // 코스모스
 at(c,E,p.r,k*.95,c=>{for(let i=0;i<17;i++){const x=(rnd(i*7)-.5)*34,h=8+16*rnd(i*3+2),X=x+(rnd(i*5)-.5)*6;st(c,i%2?'#5e3a4a':'#8a605c',.45,[x*.7,1],[x*.8,-h*.6,X,-h]);bl(c,X,-h,2+.8*rnd(i),i,['#ee9cbc','#ffe6ee','#c8628e'][i%3],3,'#7a2c48')}});
 // 억새 한 줄기(밑동은 그림 한가운데에서 20칸 아래). 뒷줄은 땅에 굽고 앞줄만 흔들린다
 const rd=[0,1,2].map(j=>B(34,45,c=>{c.translate(0,20);const h=[43,36,30][j],b=[13,-6,9][j];for(const [x,l,q] of [[-9,16,'#4a2834'],[8,19,'#6a3c3c'],[13,12,'#8a5446']])sh(c,q,[-.7,1],[x*.2,-l*.8,x,-l],[x*.1,-l*.6,.8,1]);st(c,'#b08070',.5,[0,1],[b*.1,-h*.6,b*.5,-h*.86]);
  for(let i=0;i<46;i++){const t=i/46,x=b*(.36+.64*t*t)+(j-1)*.4,y=-h*(.7+.3*t)+t*t*h*.1,l=(6.5-3*t)*(b<0?-1:1),v=rnd(i*3+j);st(c,['#94686a','#d4b4ac','#fff2ea'][i%3],.42,[x,y],[x+l*.4,y-2.4+v,x+l*(.7+.3*v),y+1.6+2.4*v])}})),RD=[],
 reed=(c,[x,j,s],a)=>rd[j](c,x+sin(a)*20*s,E.g(x)+2-20*s,a,s);
 for(let i=0;i<(E.wide?9:5);i++){const q=[p.l+(rnd(i*3)-.5)*(E.wide?64:26),i*2%3,k*(.68+.42*rnd(i*7)),rnd(i*5)*6];i%3?reed(c,q,.1*rnd(i)-.05):RD.push(q)}
 soil(c,E,['#66323a','#24102c','#dc9070','#dcae98'],w=>{turf(c,E,480,5,['#5c2c38','#7a4038']);
  // 내려앉은 잎: 나무 밑에 수북하고 멀수록 드물다
  for(let i=0;i<(E.wide?230:90);i++){const x=i%3?p.tree+(rnd(i*3)+rnd(i*13)-1)*70*k:-w+2*w*rnd(i*7),q=['#e08a6c','#b04a40','#7c3038','#5e2632'][(rnd(i*11)*4)|0];mp(c,x,E.g(x)+.6+rnd(i*5)**2*(E.wide?30:16),(.8+.5*rnd(i))*k*.8,i*2.1,q)}});
 turf(c,E,380,3.6,['#5a2e3a','#8a5044','#cc9680']);
 const z=k*(E.wide?1:1.1);at(c,E,p.seat,z,c=>{seat(c,['#1a0c22','#5a3234','#a86c5c'],'#ffd0b8',c=>{body(c,-5,-15.4,5,['#2c4460','#6488a6'],'#ffd8c4');body(c,5.4,-13.6,4.4,['#9c7474','#f0d4c8'],'#fff0e4');st(c,'#9fbcd0',.9,[-7.4,-15.1],[-5,-14,-2.6,-15.1]);st(c,'#2c4460',.35,[-5,-14.4],[-5,-10])});pup(c,'#ffe4d8','#7a9ac4')});
 const pf=B(16,16,c=>glo(c,0,0,8,'#e8c8c0',.5)),// 챙모자와 단발
 h1=B(16,14,c=>{rr(c,-1.2,2,2.4,2.6,.6,'#d99c84');ov(c,0,.8,3.4,.9,'#e8b498');ov(c,0,.2,2.9,3.1,'#4c2f3c');sh(c,'#1f4a5a',[1.8,-1.8],[5,-2.6,6.6,-1],[4.4,-1.2,2.4,-.4]);sh(c,lg(c,-3,0,3,0,['#255868','#4f95a4']),[-3.1,-.4],[-3.5,-4.3,0,-4.4],[3.5,-4.3,3.2,-.6],[0,.4,-3.1,-.4]);st(c,'#1f4a5a',.3,[0,-4.3],[-.4,-2,-.2,0]);sh(c,'#4c2f3c',[-1.5,-.1],[0,-2.2,1.3,-.1]);ov(c,0,-4.4,.55,.35,'#1f4a5a');st(c,'#e6f6f4',.4,[1.4,-4],[3.2,-3.2,3.1,-1.2])}),
 h2=B(12,14,c=>{ov(c,0,3,1.3,1.6,'#e0a890');sh(c,'#7c4438',[0,-3.4],[-3.4,-3.4,-3.3,.4],[-3.8,3,-2.8,3.4],[0,4.2,2.8,3.4],[3.8,3,3.3,.4],[3.4,-3.4,0,-3.4]);for(const x of [-1.6,0])st(c,'#a86a56',.35,[x*.5,-2.9],[x*1.5,-.6,x*1.3,3]);st(c,'#ffd8bc',.5,[1.3,-3],[3.2,-2.2,3.1,1])}),
 tl=B(10,11,wag),sx=p.seat,sy=E.g(sx);
 return(x,T)=>{fume(x,pf,T,fx,E.g(fx)-32*k,k,E.wide?80:9,E.wide?15:-24,.5);
  for(const q of RD)reed(x,q,.05*sin(T*.9+q[0]*.012+q[3]*.2)+.03*sin(T*2.3+q[3]));
  h1(x,sx-5*z,sy-18.6*z,.05+.09*sin(T*.5),z);h2(x,sx+4.8*z,sy-16.8*z,-.18+.1*sin(T*.43+2),z);tl(x,sx+21*z,sy-1.6*z,.28*sin(T*7)*max(0,sin(T*.8)),z)}}}};
