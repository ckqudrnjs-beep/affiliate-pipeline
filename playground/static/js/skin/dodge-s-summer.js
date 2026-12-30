/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별똥별 피하기 '여름'(6·7·8월): 은하수, 여름 대삼각형, 텐트 친 여름밤 동네
(window.NRS=window.NRS||{})['dodge-s-summer']=A=>{
const {lg,rg,ov,rr,rnd,fbm,mkc}=A,{sin,cos,PI,min,max,sqrt,exp}=Math,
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
fume=(x,o,T,X,Y,k,h,d,a)=>{for(let i=0;i<7;i++){const q=(T*.11+i/7)%1;x.globalAlpha=a*sin(q*PI)*(1-q*.5);o(x,X+k*(q*q*d+sin(T*.6+i*2)*1.4*q),Y-q*h,0,k*(.32+q*.95))}x.globalAlpha=1},
HS={w:['#071c38','#1c4560','#2c3a4c'],r:['#061730','#1b4560','#3f7f92'],g:'#9fe6ec',d:'#2c2a38',p:'#4a5a66',s:['#143450','#20485f','#305e70']},
TRI=[[.9,.15,1.2],[.33,1,1.1],[.1,.02,1],[.2,.2,.6],[.5,.5,.6],[.45,.04,.5],[0,.36,.5]],
lf=(c,x,y,s,a,q)=>ov(c,x,y,s*1.3,s*.8,q,a),
TR=twig([],0,0,-PI/2+.06,10,5,0,3,8),
// 은하수의 한가운데(가로 자리에 따른 높이)
mw=(E,x)=>E.wide?.1+.52*(x-.2):-.02+1.32*x;
return{neb:['#1fa8c8','#5a7cff'],rim:'#a8f4ff',amber:.5,
sky(c,E){sky0(c,E,['#020a24',[.42,'#001c3c'],[.62,'#002a47'],[.76,'#03264c'],[.88,'#071641'],[.94,'#070f38'],'#0b4256'],(x,y,a,b)=>{const f=fbm(a*3+2,b*3,5,4),d=(y-mw(E,x)+(f-.5)*.2)*(E.wide?.89:.6),g=exp(-d*d*80),v=exp(-((d-.012+(f-.5)*.08)**2)*1500)*sm(.35,.6,fbm(a*4,b*4+3,9,3)),n=sm(.3,.8,fbm(a*5+9,b*5,2,4)),k=g*(.45+.55*n)*(1-.62*v)*sm(1,.8,y);
  return[k*(4+50*g*n),k*70,k*104]});
 // 은하수에 박힌 잔별
 for(let i=0;i<(E.wide?420:230);i++){const x=rnd(i*3+.5)*E.W/E.H,y=mw(E,x)+(rnd(i*7)+rnd(i*11)-1)*.17,r=E.S*(.3+.45*rnd(i*5));ov(c,x*E.H,y*E.H,r,r,al(i%5?'#d8f4ff':'#ffd9c8',.25+.6*rnd(i*13)))}
 back(c,E,E.wide?30:24,'#4fd6e6',.62);
 cons(c,E,E.wide?[E.cx+(200+E.sd*.2)*E.S,E.H*(E.low?.17:.09),min(E.sd*.62*E.S,E.H*(E.low?.3:.37))]:[E.W*.17,E.H*.125,min(E.W*.61,E.H*.27)],TRI,[[0,1,2,0],[2,3,4],[5,3,6]],'#cdeeff')},
land(c,E){const p=XY(E),k=E.k,S=E.S*k;
 // 수국: 넓은 잎 위의 둥근 꽃 뭉치
 at(c,E,p.l,k*1.05,c=>{for(let i=0;i<26;i++){const a=-PI*(.04+.92*rnd(i*3+5)),r=8+14*rnd(i*7),X=cos(a)*r*1.1,Y=sin(a)*r*.95;c.save();c.translate(X,Y);c.rotate(a+.4*(rnd(i)-.5));sh(c,['#06283a','#0c4250','#17606a'][i%3],[-6,0],[-1,-4.6,6,0],[-1,4.6,-6,0]);st(c,'#4fa8a866',.3,[-5,0],[5,0]);c.restore()}for(const [X,Y,r,q] of [[-11,-10,5.2,0],[1,-19,6.2,1],[12,-11,5.6,2],[-3,-8,4.6,2],[7,-22,3.6,0]]){ov(c,X,Y+.6,r*1.06,r,'#0c1c4a');crown(c,[[X,Y,r*.86]],1.5,1.15,[['#23347c','#4660bc','#86a4ee','#d6e6ff'],['#3a2a7c','#6a52bc','#a890ea','#ecdcff'],['#12508a','#2f86bc','#7cc4e4','#dcf6ff']][q],(...a)=>bl(...a,'#fffbe0'))}});
 // 접시꽃: 곧은 줄기에 층층이
 at(c,E,p.r,k*.95,c=>{for(let j=0;j<3;j++){const x=j*9-9,h=[24,34,28][j],b=j*2-3;for(let i=0;i<3;i++)ov(c,x+i*3-3,-1.5-i%2*2,3.6,2.1,i%2?'#1a6470':'#0c3c4c',i*.5-.5);st(c,'#68b8b4',.8,[x,1],[x,-h*.5,x+b,-h]);for(let i=0;i<5;i++){const t=.34+i*.16;bl(c,x+b*t*t+(i%2?1.2:-1.2),-h*t,3.5-i*.5,i,['#d8709a','#ffe2ec','#b47cd0'][j],3,'#fff4f6')}}});
 at(c,E,p.home,k,c=>{home(c,HS);
  // 처마에 드리운 발과 풍경
  for(const [x,w,h] of [[-10.4,10,6.6],[1.8,9.8,4.4]]){for(let y=0;y<h;y+=.62)rr(c,x+.2*sin(y),-15.8+y,w,.42,.2,y%1.24>.6?'#b6aa9c':'#83786e');for(const q of [.2,.5,.8])st(c,'#5a4a3c',.25,[x+w*q,-15.8],[x+w*q,-15.8+h]);rr(c,x-.2,-15.8+h,w+.4,1,.5,'#cfc4b8')}});
 for(const [x,s,q] of JR)at(c,E,p.home+x*k,k*s,c=>jar(c,['#0c1c38','#34465c','#7ab0b8'],q));
 at(c,E,p.tree,k*(E.wide?1.3:1),c=>{limb(c,TR,['#04162a','#24404e','#6fb0b0']);crown(c,TR.filter(q=>q[0]).map((q,i)=>[q[5]*1.12,q[6],4+2.8*rnd(i*3)]),.8,.95,['#05202e','#0b3a48','#145664','#2f8088','#98d8d6'],lf)});
 soil(c,E,['#125060','#05203a','#5cb8b4','#8ad2ca'],w=>{turf(c,E,540,6,['#0b3c4c','#125262'])});
 turf(c,E,540,5,['#0a3446','#14586a','#63b8b4']);
 // 속에 불 켠 텐트
 at(c,E,p.toy,k*1.05,c=>{glo(c,0,-6,22,'#ffb49a',.36);sh(c,'#0c2a44',[-16.5,.8],[-9,-8,-1.6,-16.6],[6,-13,10,-10.6],[14,-5,17.4,.4]);
  sh(c,lg(c,-15,0,3,0,['#8c6c86','#dcc4cc','#fff3ec']),[-15.4,.6],[-8.4,-7.6,-1.6,-15.6],[1.2,-7,4.4,.9]);sh(c,lg(c,2,0,17,0,['#a68ea8','#5c5c80','#30405e']),[-1.4,-15.6],[5.6,-12.6,9.8,-10],[13.4,-5,16.4,.3],[4.8,.9],[1.4,-7,-1.4,-15.6]);
  sh(c,'#3a1c24',[-9.2,.8],[-4.8,-5,-1.8,-12.4],[-1,-5,-.2,.9]);sh(c,rg(c,-2.7,-4.8,8,['#ffe2b4','#ffb982','#b5644e']),[-7.6,.8],[-4,-4,-1.9,-10.4],[-1.5,-5,-1.2,.9]);
  // 등불: 테두리 없는 둥근 빛 하나
  glo(c,-2.75,-4.8,3.4,'#fff2cc');ov(c,-2.75,-4.8,1.15,1.15,'#fffdf4');
  st(c,'#fff6f0',.5,[-15.4,.6],[-8.4,-7.6,-1.6,-15.6],[1.2,-7,4.4,.9]);st(c,'#e0ccd8',.4,[-1.6,-15.6],[5.6,-12.6,9.8,-10],[13.4,-5,16.4,.3]);for(const [a,b] of [[-15.4,-20],[16.4,21]])st(c,'#8fb8c4',.3,[a*.72,-4.6],[b,1.4])});
 // 모깃불
 const fx=p.seat+44*k,fy=E.g(fx);if(E.wide)at(c,E,fx,k,c=>{glo(c,0,-1,7,'#ff8a3c',.6);for(let i=0;i<7;i++)st(c,i%2?'#4a3a34':'#6b5444',1.3,[-3.6+i*.5,.8-i*.3],[3.6-i*.7,-.2-i*.42]);ov(c,.2,-1.2,1.5,.7,'#ff9a4a');ov(c,.3,-1.3,.7,.35,'#ffe09a')});
 const z=k*(E.wide?1:1.1);at(c,E,p.seat,z,c=>{seat(c,['#07182e','#2c4658','#6f98a4'],'#c8f4f4',c=>{body(c,-5,-15.4,5,['#b8c8d0','#f4fbff'],'#ffffff');body(c,5.4,-13.6,4.4,['#1f6f96','#58b8d8'],'#d0f8ff')});pup(c,'#e8fcff','#ff8a7a')});
 const B=(w,h,f)=>bk(S*1.14,w,h,f),pf=B(16,16,c=>glo(c,0,0,8,'#b4e4ec',.55)),gl=B(44,38,c=>glo(c,-3,2,15,'#ffc8b0',.5)),
 h1=B(14,14,c=>{ov(c,0,.6,2.9,3.1,'#1c1a2c');ov(c,0,2.9,1.5,1.2,'#d8a488');ov(c,0,-.9,5.4,1.5,'#94806e');sh(c,lg(c,-3,0,3,0,['#a89080','#f0e2d4']),[-3,-1],[-2.8,-4.4,0,-4.5],[2.8,-4.4,3,-1]);st(c,'#d2604a',.9,[-3,-1.4],[0,-.7,3,-1.4]);st(c,'#fffaf4',.45,[1,-1.9],[5,-1.6,5.2,-.8])}),
 h2=B(12,14,c=>{ov(c,0,.2,2.9,3.1,'#5a3a4a');for(const s of [-1,1])ov(c,s*2.8,1.2,1.3,1.7,'#5a3a4a',s*.5);for(const s of [-1,1])ov(c,s*2.5,-.4,.6,.6,'#ff7a86');st(c,'#bff4ff',.5,[1.2,-2.5],[3,-1.8,2.9,.4])}),
 fan=B(12,18,c=>{sh(c,'#c4e8de',[-.6,-2.2],[-3.6,-3.4,-3.3,-5.8],[-2.8,-8.2,0,-8.2],[2.8,-8.2,3.3,-5.8],[3.6,-3.4,.6,-2.2]);for(let i=-3;i<4;i++)st(c,'#6faea6',.22,[0,-2],[i*.95,-7.7+i*i*.2]);st(c,'#f2fffb',.35,[-3.1,-5.4],[-2.7,-7.9,0,-8],[2.7,-7.9,3.1,-5.4]);st(c,'#a8794c',.8,[0,.4],[0,-2.6])}),
 tl=B(10,11,wag),sx=p.seat,sy=E.g(sx),tx=p.toy,ty=E.g(tx);
 return(x,T)=>{if(E.wide)fume(x,pf,T,fx,fy-3*k,k,74,11,.5);x.globalAlpha=.45+.35*sin(T*1.3)*sin(T*.7);gl(x,tx,ty-6*k,0,k);x.globalAlpha=1;
  h1(x,sx-5*z,sy-18.6*z,.05+.09*sin(T*.5),z);h2(x,sx+4.8*z,sy-16.8*z,-.18+.1*sin(T*.43+2),z);fan(x,sx+10.6*z,sy-11.4*z,.35+.4*sin(T*4.2)*sm(-.2,.3,sin(T*.6)),z);tl(x,sx+21*z,sy-1.6*z,.28*sin(T*7)*max(0,sin(T*.8)),z)}}}};
