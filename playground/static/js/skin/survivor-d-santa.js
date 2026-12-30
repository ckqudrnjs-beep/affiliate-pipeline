/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 생존자 '꼬마 산타'(2027-12-13): 빨간 외투와 흰 털 단, 검은 부츠. 제 몸보다 큰 자루를 메고 뒤뚱뒤뚱 걷고, 모자 끝 방울과 자루 속 곰 인형이 걸음마다 튕긴다. 걸은 자리에 눈 발자국
(window.NRS=window.NRS||{})['survivor-d-santa']=A=>{
const {mkc,hrand,hexA,mixH,clamp}=A,{sin,cos,abs,max,min,PI}=Math,TU=PI*2,D='#2a0c18',LT='#fff8f4',K=a=>`rgba(70,4,26,${a})`,W=a=>`rgba(255,255,255,${a})`,B=a=>`rgba(96,116,188,${a})`;
// 부위마다 한 번만 굽는다. c 붓, m 0 = 흰 테(모든 부위 먼저), 1 = 외곽선과 그림
let c,m=2;const pic=(k,b,f)=>{k='santa'+k+m;const S=A.SP;if(S[k])return S[k];const R=A.RES*15,v=mkc(b[2]*R,b[3]*R);c=v.getContext('2d');c.scale(R,R);c.translate(-b[0],-b[1]);c.lineJoin=c.lineCap='round';f();v.b=[b[0],b[1],v.width/R,v.height/R];return S[k]=v};
// 길을 짧은 글로: M 옮김 L 곧은 줄 Q·C 휜 줄 Z 닫기
const F=s=>{if(!s.big)return s;const L=[];s.replace(/([A-Z])([^A-Z]*)/g,(_,k,v)=>{const [f,n]={M:['moveTo',2],L:['lineTo',2],Q:['quadraticCurveTo',4],C:['bezierCurveTo',6],Z:['closePath',1]}[k];v=v.match(/-?\d*\.?\d+/g)||[0];for(let i=0;i<v.length;i+=n)L.push([f,v.slice(i,i+n)])});return g=>L.forEach(([f,v])=>g[f](...v))};
// line = 외곽선, wed = 양 끝이 뾰족한 주름
const lg=(...a)=>A.lgr(c,...a),rg=(...a)=>A.rgr(c,...a),fil=(q,f)=>A.hfill(c,q,F(f)),pen=(q,w,f)=>{c.strokeStyle=q;c.lineWidth=w;c.beginPath();F(f)(c);c.stroke()},el=(q,X,Y,a,b=a,t=0)=>fil(q,g=>g.ellipse(X,Y,a,b,t,0,7)),cut=(f,g)=>{c.save();c.beginPath();F(f)(c);c.clip();g();c.restore()},at=(X,Y,a,f)=>{c.save();c.translate(X,Y);c.rotate(a);f();c.restore()},line=f=>{pen(c.fillStyle=m?D:LT,m?.12:.25,f);c.fill()},wed=(q,...L)=>fil(q,g=>L.forEach(([a,b,d,e,h,i,w])=>{const l=w*1.7/Math.hypot(h-a,i-b),u=(b-i)*l,v=(h-a)*l;g.moveTo(a,b);g.quadraticCurveTo(d+u,e+v,h,i);g.quadraticCurveTo(d-u,e-v,a,b)}));
const RD=['#ff9c84','#ee3f3d','#c01f30','#7a0f26'],FU=['#ffffff','#f3f6ff','#c3cfee','#8c9cd0'],LE=['#93a3cc','#353d5a','#161a2b'],SK=['#fbe3b4','#d9ab6c','#a87643','#694423'],GD=['#fff0ae','#f8c341','#b9770f'],BE=['#f0bd86','#c08049','#86502a'],VI=['#c3b1ff','#7d5fe6','#4a2fa6'];
/* 털 단: 둘레 O(w 자리, k 바깥으로 얼마나)를 크기가 다른 털 뭉치로 두르고 안쪽에 결을 긋는다 */
const fur=(O,N,sd,g4)=>{const r=hrand(sd,7),V=[],C=[];for(let i=0;i<N;i++){V.push(O((i+r()*.4)/N,.86+r()*.12));C.push(O((i+.7+r()*.3)/N,1.28+r()*.4))}const f=g=>{g.moveTo(...V[0]);V.forEach((_,i)=>g.quadraticCurveTo(...C[i],...V[(i+1)%N]));g.closePath()};
 line(f);if(!m)return;fil(lg(...g4,...FU),f);cut(f,()=>{for(const [q,w,n] of [[B(.55),.022,N*1.5],[W(.95),.026,N]])pen(q,w,g=>{for(let i=0;i<n;i++){const a=r(),b=.2+r()*.55;g.moveTo(...O(a,b));g.quadraticCurveTo(...O(a+.008,b+.2),...O(a+.024,b+.32))}})})};
const band=(x0,y0,x1,y1,x2,y2,h)=>(w,k)=>{w=(w+1)%1;const s=w<.5?1:-1,z=w%.5,t=z<.46?z/.46:1,p=s>0?t:1-t,e=z<.46?0:(z-.46)/.04*PI,u=1-p,X=u*u*x0+2*u*p*x1+p*p*x2,Y=u*u*y0+2*u*p*y1+p*p*y2,a=Math.atan2(u*(y1-y0)+p*(y2-y1),u*(x1-x0)+p*(x2-x1))+(s>0?0:PI)-PI/2+e;return[X+cos(a)*h*k,Y+sin(a)*h*k]};
/* 자루 뒤쪽 테와 어두운 속 */
const back=()=>pic('Q',[-2.3,-1.72,2.2,.9],()=>{const f='M-1.98-1.2Q-1.86-1.48-1.55-1.46-1.4-1.58-1.15-1.5-.9-1.56-.72-1.42-.45-1.42-.4-1.16-1.1-.8-1.98-1.2Z';line(f);if(m){fil(lg(0,-1.6,0,-1.1,SK[2],'#3a2010','#1c0d08'),f)}});
/* 자루: 상자 모서리가 비어져 나온 삼베. 주름은 목에서 부채로 퍼진다 */
const SB=F('M-1.62-.92C-1.8-.72-2.1-.5-2.2-.16-2.26.06-2.36.2-2.3.5-2.26 1-1.96 1.26-1.5 1.3-1.1 1.36-.7 1.35-.3 1.28.16 1.2.36.8.3.3.26-.2-.3-.7-.62-.92Q-1.1-1-1.62-.92Z'),RM=F('M-1.98-1.2Q-1.92-1.02-1.6-.9-1.1-.98-.64-.9-.42-1-.4-1.16-.52-1.26-.66-1.16-.82-1.06-.98-1.17-1.14-1.28-1.3-1.16-1.46-1.06-1.62-1.2-1.8-1.32-1.98-1.2Z');
const sack=()=>pic('S',[-2.5,-1.46,3,2.96],()=>{line(SB);line(RM);if(!m)return;fil(rg(-1.6,-.2,.1,-1.0,.2,1.45,...SK),SB);cut(SB,()=>{
  c.lineCap='butt';c.setLineDash([.066,.054]);pen('rgba(92,52,20,.43)',.027,g=>{for(let i=-8;i<9;i++){const u=i/8,v=sin(u*1.5);g.moveTo(-1.08+u*.45,-.96);g.bezierCurveTo(-1.05+v*1.2,-.5,-1.02+v*1.62,.7,-1.03+v*.8,1.42)}for(let i=0;i<16;i++){const t=i/15,y=-.9+t*1.75,h=.1+t*.72;g.moveTo(-2.42,y-h*.1);g.quadraticCurveTo(-1.04,y+h*1.5,.36,y-h*.1)}});c.setLineDash([]);c.lineCap='round';
  wed('rgba(88,46,18,.62)',[-1.52,-.92,-1.72,-.5,-2.06,-.16,.075],[-1.34,-.92,-1.4,-.36,-1.74,.28,.07],[-1.1,-.92,-1.06,-.4,-1.2,.2,.055],[-.88,-.92,-.7,-.3,-.66,.44,.08],[-1.62,-.02,-2,-.02,-2.32,.42,.05],[-1.62,-.02,-1.84,.26,-1.92,.86,.055],[-.5,1.3,-.7,.9,-1.1,.72,.07]);wed('rgba(255,242,206,.75)',[-1.43,-.9,-1.56,-.4,-1.92,.06,.05],[-1.22,-.9,-1.24,-.3,-1.42,.3,.05],[-1,-.9,-.86,-.3,-.9,.24,.05],[-1.7,.06,-2,.1,-2.2,.6,.04]);fil(lg(-.75,0,.1,0,'rgba(60,24,10,0)','rgba(60,24,10,.6)'),g=>g.rect(-.8,-1,1.2,2.4))});
 fil(lg(0,-1.3,0,-.9,...SK.slice(0,3)),RM);wed('rgba(88,46,18,.7)',[-1.52,-.9,-1.66,-1,-1.8,-1.2,.05],[-1.28,-.94,-1.3,-1.02,-1.3,-1.14,.04],[-1,-.94,-.98,-1.04,-.96,-1.14,.04],[-.74,-.9,-.64,-1,-.6,-1.16,.05]);
 const N='M-1.66-.9Q-1.1-1.02-.58-.9';pen(D,.2,N);pen(GD[2],.12,N);pen(GD[1],.08,N);
 const e='M-1.3-.94Q-1.62-.72-1.52-.44M-1.26-.94Q-1.2-.66-1.32-.36';pen(D,.15,e);pen(GD[2],.08,e);pen(GD[1],.05,e);el(D,-1.28,-.94,.13,.11);el(GD[1],-1.28,-.94,.08,.065)});
/* 곰 인형: 봉제선과 단추 눈 */
const bear=()=>pic('T',[-.7,-.72,1.4,1.6],()=>{const E=g=>{g.ellipse(-.3,-.31,.17,.17,0,0,7);g.closePath();g.moveTo(.47,-.31);g.ellipse(.3,-.31,.17,.17,0,0,7)},H=g=>g.ellipse(0,0,.45,.4,0,0,7),Z='M-.3.3Q-.4.6-.36.7L.36.7Q.4.6.3.3Z';line(Z);line(E);line(H);if(!m)return;
 fil(lg(0,.3,0,.7,...BE),Z);fil(rg(-.1,-.4,.02,0,-.3,.5,...BE),E);for(const s of [-1,1])el('#f6d3b0',s*.3,-.3,.085);fil(rg(-.16,-.18,.03,0,0,.56,...BE),H);pen(K(.35),.02,'M0-.39Q.02-.2 0-.04');el('#fff0d8',0,.14,.2,.16);el(D,0,.07,.075,.055);pen(D,.028,'M0 .1L0 .18M-.09.19Q-.05.25 0 .19.05.25.09.19');for(const s of [-1,1]){el(D,s*.2,-.05,.06);el('#fff',s*.2-.02,-.07,.018)}
 pen(D,.2,'M-.28.42Q0 .52.28.42');pen('#e33a3c',.11,'M-.28.42Q0 .52.28.42')});
/* 선물 상자와 리본 */
const gift=()=>pic('X',[-.62,-.86,1.24,1.32],()=>{const b='M-.36-.1L.36-.1.32.3-.32.3Z',l='M-.42-.32L.42-.32.42-.08-.42-.08Z',w='M0-.36C-.1-.7-.42-.76-.44-.56-.46-.4-.2-.34 0-.34.2-.34.46-.4.44-.56.42-.76.1-.7 0-.36Z';for(const f of [b,l,w])line(f);if(!m)return;fil(lg(-.36,0,.36,.2,...VI),b);pen(D,.07,l);fil(lg(-.4,-.3,.4,-.1,...VI),l);fil(lg(-.1,0,.1,0,...GD),'M-.09-.32L.09-.32.09.3-.09.3Z');fil(lg(-.3,-.7,.3,-.3,...GD),w);pen('rgba(120,70,4,.8)',.03,'M0-.36Q-.14-.54-.3-.56M0-.36Q.14-.54.3-.56');el(GD[0],0,-.37,.07,.06)});
/* 부츠 */
const boot=()=>pic('L',[-.42,-.54,1.02,.92],()=>{const f=F('M-.16-.36L-.17.02Q-.24.14-.18.2L.34.2Q.42.16.38.05.32-.07.14-.1L.13-.36Z');line(f);if(!m)return;fil(lg(-.16,-.2,.2,.2,...LE),f);pen('#05070f',.07,'M-.17.19L.36.19');pen(W(.75),.04,'M.18-.02Q.28.01.31.07M-.09-.26L-.1-.04')});
/* 몸: 털 단 외투, 가죽 띠. 왼손은 어깨에 멘 자루 끈을 쥔다 */
const CO=F('M-.36.24C-.58.32-.66.6-.74.94Q-.4 1.08 0 1.07.4 1.08.76.94C.68.6.6.32.38.24Z');
const body=()=>pic('B',[-1.06,.06,2.12,1.3],()=>{line(CO);if(m){fil(rg(-.3,.46,.04,0,.6,.86,...RD),CO);cut(CO,()=>{wed(K(.55),[-.4,.78,-.42,.9,-.52,1.06,.05],[-.14,.8,-.14,.9,-.2,1.06,.04],[.46,.78,.48,.9,.58,1.06,.05],[-.56,.4,-.4,.5,-.3,.72,.05]);fil(lg(0,.26,0,.56,K(.75),K(0)),g=>g.rect(-1,.1,2,.5))})}
 fur(band(.17,.4,.2,.7,.2,1,.085),13,5,[.09,.4,.31,.5]);if(m){const b='M-.7.72Q0 .84.72.72';pen('#0a0c16',.18,b);pen('#3a4260',.1,b);pen(W(.35),.02,'M-.62.7Q-.4.74-.2.755');at(.2,.785,.02,()=>{const q=g=>A.rrp(g,-.14,-.12,.28,.24,.06);pen(D,.12,q);pen(lg(-.14,-.12,.14,.12,...GD),.065,q);pen(GD[0],.035,'M0 .02L.12.02')})}
 fur(band(-.74,.95,0,1.1,.77,.95,.1),26,8,[0,.86,.06,1.18]);
 const s='M-.5.42Q-.8.76-.36.72';pen(m?D:LT,m?.42:.55,s);if(m){pen(lg(-.7,.4,-.4,.9,...RD),.3,s)}fur(band(-.24,.56,-.22,.7,-.24,.84,.075),9,3,[-.3,.6,-.16,.8]);const g=F('M-.17.58Q-.02.46.12.54.2.66.1.78-.04.86-.17.8Z');line(g);if(m)fil(rg(-.08,.6,.02,0,.68,.24,'#8ee0a0','#2f9a5c','#125a38'),g)});
/* 오른팔: 어깨가 (0,0) */
const arm=()=>pic('A',[-.48,-.4,1.08,1.34],()=>{const s='M0 0Q.12.12.1.3';pen(m?D:LT,m?.44:.57,s);if(m)pen(lg(-.16,-.1,.26,.2,...RD),.32,s);const g=F('M-.08.42Q-.14.6 0 .68.18.74.26.6.32.56.3.46.26.4.22.44L.2.4Z');line(g);if(m)fil(rg(.04,.48,.02,.08,.54,.24,'#8ee0a0','#2f9a5c','#125a38'),g);fur(band(-.1,.36,.1,.42,.29,.34,.08),11,4,[0,.28,.06,.48])});
/* 머리: 빛나는 루미 얼굴 */
const HD=F('M0-1.24C.58-1.24.9-.86.9-.38.9.18.54.48 0 .48-.54.48-.9.18-.9-.38-.9-.86-.58-1.24 0-1.24Z'),CR=F('M-.86-.76C-.9-1.2-.66-1.72-.3-1.98-.06-2.14.24-2.14.42-1.9.66-1.56.9-1.2.93-.72.3-1.2-.4-1.1-.86-.76Z');
const head=()=>pic('H'+A.SKC[1],[-1.36,-2.3,2.72,3],()=>{line(HD);line(CR);if(m){const [a,b,d]=A.SKC,q=mixH(d,'#04102a',.5);fil(rg(-.2,-.36,.03,.02,-.16,.98,'#ffffff',mixH(a,b,.14),mixH(a,b,.45),mixH(a,b,.9),mixH(b,d,.45)),HD);
  cut(HD,()=>{fil(rg(0,-1.34,.5,0,-1.34,1.2,hexA(q,.85),hexA(q,.5),hexA(q,.16),hexA(q,0)),g=>g.rect(-1,-1.2,2,1.4));fil(hexA(q,.3),g=>{g.arc(-.08,-.46,.98,0,7);g.rect(1.4,-1.5,-2.8,2.4)});pen(hexA(mixH(a,'#ffffff',.4),.5),.05,g=>g.arc(0,-.36,.79,.55,1.3))});
  pen(D,.08,CR);fil(rg(-.34,-1.5,.05,.05,-1.2,1.1,...RD),CR);cut(CR,()=>{wed(K(.5),[.3,-1.74,.42,-1.4,.34,-1.02,.07],[.04,-1.72,.16,-1.4,.06,-1.12,.05],[.5,-1.86,.74,-1.4,.8,-.8,.07]);wed('rgba(255,206,190,.7)',[-.46,-1.68,-.7,-1.4,-.78,-.96,.07],[.14,-1.7,.28,-1.4,.22,-1.1,.04])})}
 fur(band(-.92,-.66,0,-1.2,.94,-.62,.19),30,2,[-.1,-1.1,.1,-.62])});
/* 모자 꼬리: 꺾인 자리가 (0,0), 끝에 털 방울 */
const TL=F('M.4.2C.4-.12.12-.3-.16-.24-.46-.18-.72.06-.82.4L-.62.48C-.54.26-.4.16-.2.18 0 .22.12.36.26.38.36.38.4.3.4.2Z'),PX=-.7,PY=.6;
const tip=()=>pic('U',[-1.24,-.44,1.8,1.5],()=>{line(TL);if(m){fil(rg(-.2,-.1,.03,-.2,.1,.8,...RD),TL);cut(TL,()=>{wed(K(.5),[.4,.2,.16,-.04,-.24,.06,.06],[.28,.36,.02,.1,-.44,.24,.06],[-.7,.42,-.56,.2,-.3,.06,.05]);wed('rgba(255,210,196,.8)',[.16,-.16,-.12,-.22,-.5,.04,.045])})}fur((w,k)=>[PX+cos(w*TU)*.23*k,PY+sin(w*TU)*.23*k],12,6,[PX-.14,PY-.2,PX+.12,PY+.24])});
/* 표정: 0 웃음, 1 놀란 입 */
const face=k=>pic('V'+k,[-.8,-.08,1.6,.62],()=>{for(const s of [-1,1])el(rg(s*.55,.14,.01,s*.55,.14,.17,'rgba(255,92,104,.9)','rgba(255,110,120,.65)','rgba(255,130,130,0)'),s*.55,.14,.17,.12);
 if(k){el('#3a0a1c',.02,.26,.085,.1);el('#ff7a8e',.02,.31,.05,.04);return}const f=F('M-.2.17Q0 .23.2.17.18.4 0 .4-.18.4-.2.17Z');pen(D,.07,f);fil('#5a1026',f);cut(f,()=>{el('#ff7a92',.02,.41,.13,.1);fil('#fff','M-.22.14L.22.14.17.225Q0 .26-.17.225Z')})});
const puff=()=>pic('p',[-.5,-.5,1,1],()=>{const f=F('M-.4.06Q-.44-.2-.2-.26-.06-.44.18-.34.44-.3.42-.04.46.2.24.3.02.44-.2.32-.38.28-.4.06Z');fil(lg(-.2,-.4,.2,.4,'#ffffff','#e6eeff','#9fb4e6'),f)});
const candy=()=>pic('c',[-.48,-.32,.96,.64],()=>{const f=F('M-.12 0L-.3-.14-.34.12ZM.12 0L.3-.14.34.12Z');line(f);line(g=>g.arc(0,0,.14,0,7));fil('#ffd0d8',f);el('#fff',0,0,.14);pen('#e8324a',.05,'M-.1-.08Q.02-.04 0 .13M0-.13Q.04 0 .13.06')});
let lt=0,ph=0,k0=0,hz=0;const Z={},ch=[],sp=(k,to,a,b,dt)=>{const q=Z[k]=Z[k]||[0,0];for(let i=0,d=dt/2;i<2;i++){q[1]+=((to-q[0])*a-q[1]*b)*d;q[0]+=q[1]*d}return q[0]},kick=(k,v)=>{if(Z[k])Z[k][1]+=v};
const draw=(r,T)=>{const x=A.x,G=A.G,mv=A.V.mv,f=A.hside(),hx=abs(G.hx),dt=clamp(T-lt,0,.05),GY=1.31,X0=.24;lt=T;
 if(mv>.1)ph+=dt*1.9;else if(ph*2%1>.001)ph=min(ph+dt*1.9,Math.ceil(ph*2)/2);
 const n=Math.floor(ph*2+1e-6),u=n&1,s=clamp(ph*2-n,0,1),up=sin(PI*s),go=max(mv,up),wa=sin(ph*TU),st=.3*go*hx,hurt=G.inv>0&&G.inv<.56,fr=hurt||G.mode==='dying',idle=mv<.1&&s<.01,tq=idle?T%6.4-4.4:-1,pop=tq>0&&tq<1.5;
 const pt=(X,Y,a,p,s=1,z=1)=>{const b=p.b;x.save();x.translate(X*r,Y*r);x.rotate(a);x.scale(s*r,z*r);x.drawImage(p,...b);x.restore()};
 const b=-.05-.09*up*go+(idle?sin(T*2.2)*.012:0),fx=j=>(j?.26:-.22)+(j===u?st*(s*2-1):st*(1-s*2));
 if(n!==k0){k0=n;kick('b',1.1);kick('p',-5.4);kick('t',.9);for(let i=0;i<4;i++){const q=abs(sin(n*7.3+i*12.9))*999,h=q%1,e=q*7%1;ch.push([G.px+(X0+fx(u^1)-.25+h*.4)*12*f,G.py+GY*12+e*2-1,(e*62-40)*f,14+h*42,T,.1+q*3%1*.2])}}
 if(hurt&&!hz){hz=1;for(let i=0;i<5;i++)ch.push([G.px-15*f,G.py-14,(i-2)*17,50+i%2*22,T,1]);kick('p',-6);kick('t',-5);kick('b',-2)}else if(!hurt)hz=0;
 const by=sp('b',(b+.05)*1.6,230,11,dt),sw=sp('w',-.05*hx*mv-.05*wa*go,90,8,dt),pa=min(sp('p',.02*sin(T*1.8)-.06*mv,130,6,dt),.07),ty=sp('t',fr?-.34:pop?-.3:0,170,8,dt),rl=.05*wa*go+.07*hx*mv,HY=b*1.2,hr=rl*.7;
 x.fillStyle='rgba(0,0,0,.36)';x.beginPath();x.ellipse(-f*r*.4,GY*r,r*1.7,r*.2,0,0,7);x.fill();
 for(let i=ch.length;i-->0;){const p=ch[i],t=T-p[4],k=p[5],z=p[3]*t-130*t*t;if(t<0||z<(k<1?-2:-28))ch.splice(i,1);else pt((p[0]-G.px+p[2]*t)/12,(p[1]-G.py-z)/12,t*p[2]*.4,k<1?puff():candy(),k,k)}
 x.save();x.scale(f,1);
 const ex=clamp(G.hx*f,-.2,1)*.13+.02+sp('e',pop?-.24:0,170,20,dt),ey=G.hy*.08-.12;
 for(m=0;m<2;m++){
  x.save();x.translate(.1*r,(.55+by)*r);x.rotate(sw);x.scale(1+by*.25,1-by*.35);x.translate(0,-.6*r);
  pt(0,0,0,back());pt(-1.72,-1.4+ty*.5,-.2-sw,gift());pt(-1.27,-1.51+ty,.08+sw*1.5+(pop?sin(T*9)*.12:0),bear());pt(0,0,0,sack());x.restore();
  const p0=[.1-1.38*cos(sw)+1.54*sin(sw),.55+by-1.54*cos(sw)-1.38*sin(sw)];for(const [q,w] of m?[[D,.2],[GD[2],.12],[GD[1],.075]]:[[LT,.33]]){x.strokeStyle=q;x.lineWidth=w*r;x.lineCap='round';x.beginPath();x.moveTo(p0[0]*r,p0[1]*r);x.quadraticCurveTo(-.72*r,(-.5+by)*r,(X0-.2)*r,(.6+b)*r);x.stroke()}
  for(const j of [1,0])pt(X0+fx(j),1.11-(j===u?up*.26*go:0),(j===u?sin(TU*s)*.4:0)*go*hx,boot());
  pt(X0,b,rl,body());pt(X0+.56,.42+b,-.25-.5*wa*go*(.4+.6*hx)+rl,arm());pt(X0,HY,hr,head());pt(X0+sin(hr)*1.8+.06,HY-1.86,hr+pa,tip())}
 pt(X0+ex,ey+HY,hr,face(+fr));x.rotate(hr);A.lumiEyes(r,(X0+ex)*r,(ey+HY)*r,'#0b1526',.17,.25,.36);x.restore()};
queueMicrotask(()=>{if(!A.G)return;const x=A.x;x.save();x.translate(-999,0);draw(12*A.RES,0);x.restore()}); // 시작 직후 미리 굽는다
// 지나온 자리: 눈 위에 찍힌 부츠 자국. 걸은 쪽을 보고 좌우 번갈아
const step=()=>pic('O',[-.84,-.44,1.78,.88],()=>{const S=F('M.02-.22Q.26-.4.56-.33.88-.22.86.05.8.3.5.3.24.27.02.2-.05.02.02-.22ZM-.66-.2Q-.46-.29-.2-.22-.13-.02-.2.18-.46.27-.66.17-.79-.02-.66-.2Z');fil(lg(-.7,0,.8,0,'#9db4da','#aec3e4','#c2d4f0'),S);c.globalCompositeOperation='destination-out';pen('rgba(0,0,0,.5)',.045,'M.2-.4Q.29 0 .18.36M.38-.4Q.47 0 .36.36M.56-.4Q.65 0 .54.36M-.52-.3Q-.45 0-.53.3M-.34-.3Q-.27 0-.35.3')});
return{draw,tail(X,Y,a,n,r,T){const G=A.G,[u,v]=A.W2S(G.px,G.py),L=G.trail,k=Math.round(a*L.length)-1,p=L[k],q=L[k+1];if(n%3||!q||abs(X-u)+abs(Y-v)<r||p[0]===q[0]&&p[1]===q[1])return;const x=A.x,h=Math.atan2(q[1]-p[1],q[0]-p[0]),d=n%6?1:-1,z=r*(.88+.17*min(1,a*2)),o=step();x.globalAlpha=min(1,a*2.4)*.62;x.translate(X-sin(h)*d*.32*r,Y+r*1.2+cos(h)*d*.32*r);x.scale(z,z*.8);x.rotate(h+d*.14);x.scale(1,d);x.drawImage(o,...o.b)}}};
