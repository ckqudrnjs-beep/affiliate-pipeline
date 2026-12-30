/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 '겨울'(12·1·2월): 오리온, 오로라, 눈 덮인 동네
(window.NRS=window.NRS||{})['dodge-s-winter']=A=>{
const {lg,rg,ov,rr,rnd,fbm,mkc}=A,{sin,cos,PI,min,max,sqrt,exp,abs}=Math,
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
twig=(B,x,y,a,l,w,d,D,s)=>{const X=x+cos(a)*l,Y=y+sin(a)*l,q=(rnd(s)-.5)*l*.45;B.push([d,x,y,(x+X)/2-sin(a)*q,(y+Y)/2+cos(a)*q,X,Y,w]);if(d<D){const n=d?2+(rnd(s*3)>.7):4;for(let i=0;i<n;i++)twig(B,X,Y,a-.2*sin(a+PI/2)+(i-(n-1)/2)*(d?.74:.6)+(rnd(s+i*5+1)-.5)*.5,l*(.64+.2*rnd(s+i*3)),w*.64,d+1,D,s*3+i+1)}return B},
limb=(c,B,C)=>{[[0,1.5],[0,1],[.24,.34]].forEach(([o,W],j)=>{for(const [,x,y,a,b,X,Y,t] of B)st(c,C[j],t*W,[x+t*o,y],[a+t*o,b,X+t*o,Y])})},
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
W=['#a8929a','#e6dad6','#fbf4f0'],
pup=(c,G,n)=>{const C=W;c.translate(21,.6);sh(c,C[1],[-3,.5],[-4.6,-4.2,-2,-7.6],[0,-8.4,2.2,-7.4],[4.8,-4.2,3,.5]);ov(c,0,-.6,4.5,1.4,C[1]);ov(c,0,-2.6,1.5,2.9,C[0],.1);st(c,G,.45,[2.5,-7],[4.5,-4.6,4.4,-1.2]);st(c,n,1.3,[-2.2,-7.7],[0,-6.5,2.4,-7.4]);ov(c,-3.2,-11,2.2,1.4,C[1],.5);ov(c,.2,-10.4,3.1,2.9,C[1]);ov(c,-4.9,-12.1,.72,.6,'#2a1c34',.5);sh(c,'#a87a6c',[.1,-13],[4.4,-12.9,4.2,-8.4],[3.3,-6.1,1.9,-8.3],[1.7,-10.9,.1,-13]);st(c,G,.4,[.9,-13.1],[4.3,-12.7,4.2,-8.4])},
bk=(S,w,h,f)=>{const o=mkc(w*S,h*S),q=o.getContext('2d');q.scale(S,S);q.translate(w/2,h/2);q.lineCap=q.lineJoin='round';f(q);return(c,x,y,a=0,s=1)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.drawImage(o,-w/2,-h/2,w,h);c.restore()}},
wag=c=>{for(const [f,w] of [[W[0],2.6],[W[2],1.8]])st(c,f,w,[0,3],[2.6,1.6,1.4,-1.4],[.4,-2.6,-.8,-1.4])},
fume=(x,o,T,X,Y,k,h,d,a)=>{for(let i=0;i<7;i++){const q=(T*.11+i/7)%1;x.globalAlpha=a*sin(q*PI)*(1-q*.5);o(x,X+k*(q*q*d+sin(T*.6+i*2)*1.4*q),Y-q*h,0,k*(.32+q*.95))}x.globalAlpha=1},
HS={w:['#10143a','#2a3166','#3a2f52'],r:['#0d1434','#2b3a78','#4a60ac'],g:'#a9c2ff',d:'#3a2030',p:'#5a4a78',s:['#2a3264','#3c4783','#4d5a9a']},
OR=[[.2,.1,1.1,'#ffb48c'],[.7,.14,.85],[.42,.5,.8],[.5,.465,.9],[.58,.43,.8],[.3,.92,.8],[.8,.88,1.15]],
// 쌓인 눈
snow=(c,x,y,w,t,s)=>{const n=max(2,w/(t*2.6)|0),P=[[x-t*.1,y+t*.2]];for(let i=0;i<n;i++){const b=x+w*(i+1)/n;P.push([b-w/n*(.35+.3*rnd(s+i)),y-t*(1.3+.6*rnd(s+i*7)),b,y-t*(i<n-1?.72:-.2)])}P.push([x+w/2,y+t*.8,x-t*.1,y+t*.2]);sh(c,lg(c,0,y-t*1.3,0,y+t*.5,['#fff','#dbe8ff','#8fabe6']),...P)},
// 지붕 눈, 고드름
roof=(c,q)=>{const P=[[-19.6,-32],[0,-30.4,19.6,-32],[23,-23,30.6,-19.8]],n=20,e=x=>-19.6+3.4*(1-(x/31)**2);for(let i=n;i>0;i--){const a=-30.6+61.2*i/n,b=a-61.2/n;P.push([(a+b)/2,e((a+b)/2)+1.7+.7*rnd(i*5),b,e(b)])}P.push([-23,-23,-19.6,-32]);
 for(let i=0;i<17;i++){const x=-27+i*3.4+rnd(i)*1.5,y=e(x)+2;sh(c,'#bedcffd9',[x-.5,y],[x+.5,y],[x+.05,y+1.6+3.2*rnd(i*7)])}
 sh(c,lg(c,-6,-33,8,-16,q?['#f4f8ff','#cfdffc','#7f9be0']:['#9fb4ea','#748ccf','#4a60aa']),...P);c.save();c.clip();for(let i=0;i<=26;i++){const t=i/26;st(c,'#5878c857',.55,[-18.6+37.2*t,-31],[-23+46*t-(t-.5)*3,-23,-31+62*t,-16])}c.restore();snow(c,-19.8,-31.2,39.6,1.8,4)},
// 전나무
fir=(c,h,s)=>{st(c,'#171235',2.6,[0,1],[0,-h*.4]);for(let j=0;j<6;j++){const y=-h*(.13+.135*j),w=h*(.35-.052*j),H=h*(.27-.012*j),f=(k,q)=>{const P=[[.4,y-H],[w*.34,y-H*.4,w*k,y+1.4]];for(let i=1;i<7;i++)P.push([w*k*(1-(i-.5)/3),y-H*q+(1.4+2*rnd(s+i+j*9))*k,w*k*(1-i/3),y-H*q*.7+(i>5?H*q*.7+1:.6*rnd(s+i*3+j))]);P.push([-w*.3,y-H*.4,.4,y-H]);return P};sh(c,lg(c,-w,0,w,0,['#0a1440','#122258','#24428a']),...f(1,0));sh(c,lg(c,-w,0,w,0,['#7f9be0','#c9daff','#fff']),...f(.92,.46))}},
// 둘이 같이 두른 체크 담요. Q 어깨 선
shawl=c=>{const Q=(y,f)=>[[-11.6,y-12.4],[-9.6,y-16.8,-5,y-16.7],[-1.8,y-16.6,.3,y*f-13.7],[2.6,y-15.2,5.2,y-15.1],[9.4,y-15,10.6,y-11.2]];
 for(let i=-12;i<12;i++)st(c,'#e6d8c4',.42,[i*.97,-5.6],[i*.97,-3.4-.6*rnd(i+20)]);
 c.save();sh(c,lg(c,-12,0,11,0,['#9a857a','#ecdcc6',[.53,'#8d796f'],[.76,'#e4d2ba'],'#9a857a']),...Q(0,1),[11,-4.6],[5,-3.5,0,-5],[-6,-6.2,-12,-4.8]);c.clip();
 for(let x=-14;x<14;x+=4.7)for(const [q,w,o] of [['#2f7381b0',1.6,0],['#8a5a44b0',.42,2.3]]){st(c,q,w,...Q(x+o+7.2,.86));st(c,q,w,[(x+o)*.84,-18],[x+o,-9,x+o,-3])}
 for(const x of [-9.4,-2.4,.3,7.8])st(c,x==.3?'#3a2438b0':'#3a243860',.9,[x,-17],[x+.5,-9,x-.3,-3]);c.restore();st(c,'#f4f8ff',.45,...Q(.1,1))},
TR=twig([],0,0,-PI/2+.05,10.5,4.4,0,5,5);
return{neb:['#3a5bd0','#7fb4ff'],rim:'#bfe0ff',amber:.5,
sky(c,E){sky0(c,E,['#04071a',[.42,'#070b2e'],[.93,'#0a0e3e'],'#16307a'],(x,y,a,b)=>{
  // 오로라
  const n=sm(.45,.82,fbm(a*2.2+9,b*2.4,3,4))*sm(1,.8,y),u=(E.wide?.4:.34)-.11*sin(x*3.4+.5)+.03*sin(x*11)-y,k=(u>0?exp(-u*8):exp(u*13))*(.35+.65*sm(.2,.85,fbm(x*17,y*.4+x*3,2,2)))*(E.wide?sm(.3,.62,fbm(x*1.7+5,2,1,2)):.8);
  return[n*10+k*(34+u*220),n*18+k*(84-u*90),n*42+k*116]});
 back(c,E,E.wide?30:23,'#78b0ff',.62);
 const b=E.wide?[E.cx+(200+E.sd*.24)*E.S,E.H*(E.low?.15:.1),min(E.sd*.56*E.S,E.H*(E.low?.3:.36))]:[E.W*.1,E.H*.17,E.W*.36];glo(c,b[0]+b[2]*.5,b[1]+b[2]*.62,b[2]*.16,'#ff96be',.4);cons(c,E,b,OR,[[0,2,5],[1,4,6],[0,1],[2,3,4],[5,6]],'#c8deff')},
land(c,E){const p=XY(E),k=E.k,S=E.S*k,w=E.wide,g=E.g,fx=p.home-25.4*k;
 at(c,E,p.l,k*1.05,c=>fir(c,38,1));
 // 자작나무
 at(c,E,p.r,k*.95,c=>{for(const [x,h,t] of [[-7,27,1.9],[7.5,31,2.1],[0,39,2.7]]){const X=y=>x*(1+y*.012)+sin(y*.15+x)*.6,B=[];for(let i=0;i<11;i++){const y=h*(.34+i*.057);twig(B,X(y),-y,(i%2?.8:-.8)*(1-.04*i)-1.5+.3*rnd(i*3+h),(h-y)*.13+1.4,.5,2,4,i*7+h)}limb(c,B,['#0c1438','#8fa2d8','#d4e0fc']);for(const [q,g] of [['#0c1438',.45],['#dfe8fc',0]])sh(c,q,[x-t/2-g,1],[X(h*.5)-t*.4-g,-h*.5,X(h),-h-g*3],[X(h*.5)+t*.4+g,-h*.5,x+t/2+g,1]);for(let i=0;i<9;i++){const y=2+rnd(i*5+h)*h*.7,s=i%2?.4:-.4;st(c,'#2c3468',.45,[X(y)+s*t,-y],[X(y)+s*t*(.4-rnd(i*3+h)),-y-.3])}}});
 at(c,E,fx,k,c=>{flue(c,['#2c1c34','#8a5348','#5e3a42']);snow(c,-4,-29.2,8,1.3,9)});at(c,E,p.home,k,c=>{home(c,HS);roof(c,w||E.tall)});
 for(const [x,s,q] of JR)at(c,E,p.home+x*k,k*s,c=>{jar(c,['#1c1a3c','#4a3a5e','#8a7aa8'],q);snow(c,-3.5,-10.4,7,2,x)});
 const e=k*(w?1.12:.97);at(c,E,p.tree,e,c=>{limb(c,TR,['#0b1038','#43365f','#9a86b4']);for(let i=0;i<4;i++)st(c,'#0b1038',.35,[-2.9,-1.2-i*2.6],[.4,-.9-i*2.6,2.9,-2.9-i*2.6]);for(const [d,x,y,a,b,X,Y,t] of TR)if(d)st(c,d>3?'#d6e4ff80':'#eef5ff',max(t*(.16+.6*abs(X-x)/Math.hypot(X-x,Y-y)),.4),[x+(X-x)*.2,y+(Y-y)*.2-t*.4],[a,b-t*.46,X,Y-t*.4])});
 soil(c,E,['#3f62ba','#182a68','#c8dcff','#bccff2'],w=>{
  // 창에서 새는 빛, 눈결, 발자국
  c.save();c.translate(p.home+3*k,g(p.home)+k);c.scale(1,.2);glo(c,0,0,27*k,'#ffb27a',.6);c.restore();
  for(let i=0;i<w/10;i++){const x=-w+2*w*rnd(i*13+2),y=6+rnd(i*3)*40,q=12+22*rnd(i*7),a=g(x-q)+y,b=g(x+q)+y,m=(a+b)/2;sh(c,'#0f205c55',[x-q,a],[x,m+3.6,x+q,b],[x,m-2,x-q,a]);sh(c,'#dbe7ff66',[x-q,a],[x,m-2.6,x+q,b],[x,m-.6,x-q,a])}
  for(let x=p.home+27*k,i=0;x<p.seat-17*k;x+=3.4*k,i++)ov(c,x,g(x)+(2.6+i%2*1.5)*k,1.05*k,.5*k,'#223c9299',.2)});
 // 눈사람
 at(c,E,p.toy,k,c=>{c.translate(0,.6);const b=(x,y,r)=>{ov(c,x,y,r+.5,r+.4,'#4a68b8');ov(c,x,y,r,r*.96,rg(c,x,y,r*1.1,['#fff','#e4eeff','#8aa6e4'],x+r*.35,y-r*.4))};snow(c,-8,.6,16,2,3);b(0,-5.4,5.6);b(.2,-13.4,4.1);for(const [w,...P] of [[.7,[-4.6,-7.6],[-8,-10,-10.4,-12.2]],[.7,[4.8,-7.4],[7.6,-8,10,-10.6]]])st(c,'#4b3d68',w,...P);st(c,'#2f7381',1.9,[-3.6,-10],[0,-8.4,3.8,-10]);st(c,'#235a68',1.6,[2.6,-9.4],[3.8,-7,3.2,-4.6]);for(const [x,y,r] of [[-1.1,-14.2,.52],[1.7,-14.2,.52],[.3,-7,.45],[.3,-4.4,.45]])ov(c,x,y,r,r,'#1a1c40');sh(c,'#ff9a3c',[.3,-13.4],[4,-12.5],[.4,-12.2]);sh(c,'#3d6fc4',[-3.4,-16.2],[-2.9,-21,3.3,-21],[3.7,-16.2]);st(c,'#7fb0ff',1.4,[-4.2,-16.3],[0,-15.2,4.6,-16.3])});
 const z=k*(w?1:1.1);at(c,E,p.seat,z,c=>{snow(c,-17,1.2,34,1.8,6);seat(c,['#171a42','#4a3a5e','#8a6a78'],'#dfeaff',c=>0);shawl(c);snow(c,-15,-10.4,3.2,1,12);snow(c,11.2,-10.4,3.8,1,5);pup(c,'#fff','#2f8494')});
 const B=(w,h,f)=>bk(S*1.14,w,h,f),pf=B(16,16,c=>glo(c,0,0,8,'#cedcff',.6)),// 골지 비니. f 줄무늬, l 긴 머리
 hat=(C,f,l)=>B(13,19,c=>{l?(sh(c,'#3b2336',[-2.9,1],[-3.8,4.4,-2.2,6.6],[-1.2,8,.3,8.9],[2.6,7.4,3.2,5],[3.4,3,2.9,1]),st(c,'#6f4a62',.4,[1.6,3],[2,5.4,.6,7.8])):(rr(c,-1.4,3.2,2.8,2.6,.6,'#c98f78'),ov(c,0,2,3.4,.95,'#e0a88c'));ov(c,0,1.7,2.8,2.7,'#3b2336');
  c.save();sh(c,lg(c,-3.4,0,3.6,0,[C[0],[.6,C[1]],C[0]]),[-3.3,1],[-4.1,-4.4,0,-4.7],[4.1,-4.4,3.3,1],[0,1.8,-3.3,1]);c.clip();if(f)for(const y of [-3.1,-1.2])st(c,f,.85,[-4,y+.5],[0,y+1.2,4,y+.5]);for(let i=-3;i<4;i++)st(c,al(C[0],.8),.3,[i*.5,-5],[i*1.2,-3,i*1.1,2]);c.restore();
  st(c,C[0],2.3,[-2.9,.9],[0,1.7,2.9,.9]);st(c,C[1],1.7,[-2.9,.8],[0,1.6,2.9,.8]);for(let i=-3;i<4;i++)st(c,C[0],.28,[i*.9,.3],[i*.9,2]);st(c,'#e6f2ff99',.4,[1.6,-4],[3.1,-2.8,3.2,-.2])}),h1=hat(['#8f8478','#ddd0bd'],'#2b6b7a'),h2=hat(['#2b5b48','#5f9c78'],0,1),
 L=B(36,36,c=>{c.translate(0,16);glo(c,0,-20,14,'#ffb27a',.34);const b=(x,y,r)=>{glo(c,x,y,r*5,'#ffc79a',.7);ov(c,x,y,r,r,'#fff1e0')};for(let i=0;i<11;i++){const q=i%3*1.7-2.2+rnd(i*7);b(q,-1.2-(i/3|0)*2.6-(q+1.6)**2*.09,.36+.18*rnd(i*3))}for(const [d,,,,,X,Y] of TR)if(d>1&&d<4)b(X,Y+.7,.56)}),
 tl=B(10,11,wag),sx=p.seat,sy=g(sx),ty=g(p.tree);
 return(x,T)=>{fume(x,pf,T,fx,g(fx)-32*k,k,w?80:9,w?15:-24,.5);
  x.globalAlpha=.84+.16*sin(T*1.3);L(x,p.tree,ty-16*e,0,e);x.globalAlpha=1;
  h1(x,sx-5*z,sy-20.3*z,.06+.09*sin(T*.5),z);h2(x,sx+4.8*z,sy-18.6*z,-.17+.1*sin(T*.43+2),z);tl(x,sx+21*z,sy-1.6*z,.28*sin(T*7)*max(0,sin(T*.8)),z)}}}};
