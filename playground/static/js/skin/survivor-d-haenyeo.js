/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 생존자 캐릭터 '해녀 루미'(2027-06-28): 검은 고무옷에 주황 띠, 이마 위로 올린 둥근 물안경, 등에는 주황 테왁과 망사리. 오리발로 찰박찰박 걸으면 물방울이 튀고 지나온 자리에 물자국이 마른다
(window.NRS=window.NRS||{})['survivor-d-haenyeo']=A=>{
const {mkc,hfill,lgr,rgr,lumiEyes,hside,hexA,mixH,clamp}=A,D='#0a1020',LT='#f0fbff',PI=Math.PI,sm=t=>(t=clamp(t,0,1),t*t*(3-2*t));
// 몸 반지름 1 단위로 [왼, 위, 폭, 높이] 칸에 딱 맞게 한 번만 굽는다
const pic=(k,b,f)=>{k='haenyeo'+k;const S=A.SP;if(S[k])return S[k];const R=A.RES*15,v=mkc(b[2]*R,b[3]*R),c=v.getContext('2d');c.scale(R,R);c.translate(-b[0],-b[1]);c.lineJoin=c.lineCap='round';f(c);v.b=[b[0],b[1],v.width/R,v.height/R];return S[k]=v};
// 길 모양을 짧은 글로: M 옮김, L 곧은 줄, Q·C 휜 줄(뒤에 여러 토막), Z 닫기
const P=s=>{const L=[];s.replace(/([A-Z])([^A-Z]*)/g,(_,k,v)=>{const [f,n]={M:['moveTo',2],L:['lineTo',2],Q:['quadraticCurveTo',4],C:['bezierCurveTo',6],Z:['closePath',1]}[k];v=v.match(/-?\d*\.?\d+/g)||[0];for(let i=0;i<v.length;i+=n)L.push([f,v.slice(i,i+n)])});return g=>L.forEach(([f,v])=>g[f](...v))};
const pen=(c,q,w,f)=>{c.strokeStyle=q;c.lineWidth=w;c.beginPath();(f.big?P(f):f)(c);c.stroke()},fil=(c,q,f)=>hfill(c,q,f.big?P(f):f);
// 한 부위를 두 장으로: m 0 = 흰 테(모든 부위를 먼저), m 1 = 어두운 외곽선과 그림 → 겹친 곳에 흰 줄이 안 생긴다
const line=(c,m,f)=>{pen(c,c.fillStyle=m?D:LT,m?.12:.25,f);c.fill()};
const inside=(c,f,g)=>{c.save();c.beginPath();f(c);c.clip();g();c.restore()};
const RUB=['#8299cc','#3d4a6c','#1f273d','#10172a']; // 젖은 고무: 밝은 쪽 → 그늘
/* 오리발: 발등에서 부채처럼 벌어지는 물갈퀴와 짧은 다리. m 2 = 먼 쪽 발(어둡게) */
const LG=P('M-.16-.55L-.17-.05.13-.05.16-.55Z'),FN=P('M-.2-.17Q-.31 0-.21.12-.02.2.2.15.52.18.86.31.98.35 1.01.26.94.16 1.06.06 1.13-.01 1.05-.09.92-.17.97-.3.95-.4.84-.36.48-.21.22-.14.14-.24.02-.26-.12-.27-.2-.17Z');
const fin=m=>pic('F'+m,[-.46,-.72,1.74,1.26],c=>{line(c,m,LG);if(m)hfill(c,lgr(c,-.17,0,.16,0,...RUB),LG);line(c,m,FN);if(!m)return;
 hfill(c,lgr(c,.3,-.3,.5,.38,'#d6f4ff','#74c6ff','#4aa3ff','#2670d4'),FN);inside(c,FN,()=>{pen(c,'rgba(12,56,142,.7)',.05,'M.26-.06L.98-.3M.26.02L1.08.01M.24.09L1 .28');pen(c,'rgba(226,248,255,.95)',.026,'M.3-.1L.96-.34M.3-.02L1.06-.03M.28.05L.98.24');
  fil(c,lgr(c,0,-.26,0,.18,'#6ea8f6','#2f6fd2','#17479e'),'M-.4-.4L.12-.4Q.31-.02.15.3L-.4.3');pen(c,'rgba(190,230,255,.9)',.03,'M-.18-.12Q-.03-.21.11-.15')});
 if(m>1)for(const f of [LG,FN])hfill(c,'rgba(8,24,84,.36)',f)});
/* 테왁: 주황 천을 씌운 둥근 부표에 밧줄을 엮음 */
const BL=g=>{g.ellipse(0,0,.58,.56,0,0,7);g.closePath()},KN=g=>g.ellipse(.02,-.6,.09,.07,0,0,7),rope=(c,f,w)=>{pen(c,'#fbeecb',w,f);c.setLineDash([.03,.05]);pen(c,'#c09355',w*.9,f);c.setLineDash([])};
const ball=m=>pic('T'+m,[-.88,-1.02,1.76,1.9],c=>{c.scale(1.15,1.15);pen(c,m?D:LT,m?.16:.3,KN);line(c,m,BL);if(!m)return;
 hfill(c,rgr(c,-.22,-.26,.03,-.04,-.04,.64,'#fff0c4','#ffb347','#f97c1a','#c2470a','#8a2c06'),BL);inside(c,BL,()=>{
  for(let i=0;i<9;i++){const k=Math.cos(-2.5+i*.23);pen(c,i%2?'rgba(255,226,160,.5)':'rgba(130,44,4,.4)',.03,()=>{c.moveTo(k*.06,-.52);c.quadraticCurveTo(k*.2,-.44,k*.3,-.3+Math.abs(k)*.1)})}
  hfill(c,rgr(c,.5,.1,.05,.5,.1,.5,'rgba(90,24,0,.55)','rgba(90,24,0,0)'),g=>g.rect(-.6,-.6,1.2,1.2));pen(c,'rgba(255,214,140,.7)',.05,()=>c.arc(-.02,-.02,.51,.9,2.3))});
 const R=g=>{g.ellipse(0,0,.24,.565,0,1.571,4.712);g.moveTo(0,-.56);g.ellipse(0,0,.3,.565,0,-1.571,1.571);g.moveTo(-.575,-.02);g.ellipse(0,-.02,.575,.17,0,3.14,0,true)};
 pen(c,'rgba(70,20,4,.85)',.1,R);rope(c,R,.055);pen(c,'#fbeecb',.07,KN);hfill(c,'rgba(255,255,255,.9)',g=>{g.ellipse(-.27,-.29,.12,.07,-.7,0,7);g.closePath();g.ellipse(-.4,-.14,.035,.05,-.2,0,7)})});
/* 망사리: 전복과 미역이 비치는 그물 자루. 그물눈은 둥근 자루를 감아 도는 줄 */
const BG=P('M-.4.02C-.6.24-.74.62-.48.86Q-.26 1.06.02 1 .34 1.03.5.78C.68.5.56.24.4.02Z'),wx=(a,t)=>a[0]+a[3]*t+Math.sin(t*5+a[5])*.07;
const weed=a=>g=>{const Q=[];for(let i=0;i<24;i++){const s=i<12?-1:1,t=(s<0?i:23-i)/11;Q.push([wx(a,t)+s*a[4]*Math.sin(PI*(.12+.88*t))*(1+.42*Math.sin(t*19+a[5]+s)),a[1]+a[2]*t])}g.moveTo(...Q[0]);Q.forEach((q,i)=>{const b=Q[(i+1)%24];g.quadraticCurveTo(...q,(q[0]+b[0])/2,(q[1]+b[1])/2)});g.closePath()};
const miyeok=(c,a,k)=>{const F=weed(a),V=o=>g=>{for(let i=0;i<9;i++)g[i?'lineTo':'moveTo'](wx(a,.04+i*.1)+o,a[1]+a[2]*(.04+i*.1))};pen(c,'rgba(6,26,14,.95)',k?.1:.05,F);hfill(c,lgr(c,a[0]-.2,a[1],a[0]+.2,a[1]+.5,...(k?['#cfe36a','#7da63a','#35682c']:['#7fb23e','#3a7434','#173f28'])),F);pen(c,k?'rgba(38,66,18,.7)':'rgba(222,246,150,.6)',.05,V(0));if(k)pen(c,'rgba(244,255,190,.9)',.018,V(-.012))};
const SH=P('M-.27.04C-.3-.16-.06-.25.13-.18.31-.1.32.09.16.17-.02.25-.24.2-.27.04Z');
const shell=(c,X,Y,s,a)=>{c.save();c.translate(X,Y);c.rotate(a);c.scale(s,s);pen(c,'#1a0d12',.07,SH);hfill(c,lgr(c,-.2,-.2,.2,.2,'#d98f60','#8a4a34','#4e241e'),SH);
 const I=g=>{g.save();g.translate(.016,-.012);g.scale(.8,.72);SH(g);g.restore()};hfill(c,lgr(c,-.2,-.16,.22,.14,'#e0c8ff','#4fc4c0','#6a5ae0','#d05aae','#ffc070'),I);inside(c,I,()=>{pen(c,'rgba(255,255,255,.9)',.03,'M-.18.02C-.14-.12.02-.16.14-.11');pen(c,'rgba(120,90,190,.45)',.028,()=>c.ellipse(.05,.02,.12,.07,-.2,0,7))});
 hfill(c,'#2a1016',g=>{for(let i=0;i<5;i++){const q=2.75-i*.36,X=Math.cos(q)*.215,Y=Math.sin(q)*.15+.025;g.moveTo(X,Y);g.arc(X,Y,.023,0,7)}});c.restore()};
const FR=[-.4,-.02,.72,-.26,.13,1.2],bag=m=>pic('N'+m,[-1.06,-.26,1.96,1.56],c=>{c.scale(1.07,1.07);line(c,m,weed(FR));line(c,m,BG);if(!m)return;hfill(c,lgr(c,-.5,0,.5,1,'#1f5a58','#0f3440','#071a26'),BG);inside(c,BG,()=>{miyeok(c,[.2,-.02,1.0,-.1,.16,2]);shell(c,-.16,.6,1.5,-.5)});
 const M=g=>{for(const s of [-1,1])for(let i=-1;i<=2;i++){let on=0;for(let j=0;j<=12;j++){const v=j/12,a=(i-.5)*.95+s*(v-.5)*2.3,W=(.41+.25*Math.sin(PI*Math.min(1,v*1.02+.04)*.92))*(v>.86?1-(v-.86)*2.2:1);if(Math.abs(a)>1.62){on=0;continue}g[on?'lineTo':'moveTo'](Math.sin(a)*W,.03+v*.96+Math.cos(a)*.03);on=1}}};
 inside(c,BG,()=>{pen(c,'rgba(2,16,24,.85)',.115,M);pen(c,'#c8ffe8',.062,M)});pen(c,'rgba(222,255,240,.8)',.035,'M-.55.3Q-.64.56-.49.78');
 const H=g=>g.ellipse(0,.03,.43,.12,0,0,7);pen(c,D,.17,H);pen(c,lgr(c,-.4,0,.4,0,'#ffe1a8','#d9984f','#8a5226'),.09,H);miyeok(c,FR,1)});
/* 몸: 짧고 단단한 몸통, 목둘레 주황 띠, 납덩이 허리띠, 어깨에 걸친 밧줄을 왼손으로 쥔다 */
const BD=P('M-.4.2C-.64.32-.68.62-.62.9Q-.56 1.05-.34 1.05 0 1.01.34 1.05.56 1.05.62.9C.68.62.64.32.4.2Z'),GV=g=>{g.ellipse(-.34,.69,.17,.155,-.3,0,7);g.closePath()},GR=P('M-.12.31Q-.25.29-.23.41-.2.47-.14.45-.14.6.02.6.2.59.18.41.18.31.12.3Z');
const sleeve=(c,m,f,X)=>{pen(c,m?D:LT,m?.4:.53,f);if(m)pen(c,lgr(c,X-.16,0,X+.16,.1,...RUB),.28,f)},cuff=(c,f)=>{c.lineCap='butt';pen(c,'#6e2a06',.13,f);pen(c,'#ff9a30',.08,f);c.lineCap='round'},glove=(c,m,f,X,Y)=>{line(c,m,f);if(m)hfill(c,rgr(c,X-.07,Y-.08,.02,X,Y,.21,'#ffffff','#eef6ff','#a4b8d6'),f)},FG='rgba(40,60,104,.8)',WH='rgba(196,216,255,.8)';
const body=m=>pic('B'+m,[-1.02,0,1.84,1.22],c=>{line(c,m,BD);if(m){hfill(c,rgr(c,-.3,.56,.03,-.1,.62,.84,...RUB),BD);inside(c,BD,()=>{pen(c,'rgba(132,170,235,.6)',.06,'M.56.5Q.64.8.5.96');
  hfill(c,lgr(c,0,.4,0,.72,'rgba(3,6,16,.8)','rgba(3,6,16,0)'),g=>g.rect(-.8,.2,1.6,.52));pen(c,'#6e2a06',.18,'M-.72.53Q0 .6.72.53');pen(c,lgr(c,-.5,0,.6,0,'#ffd08a','#ff9a30','#dd5c0e'),.13,'M-.72.53Q0 .6.72.53');
  pen(c,'#070b16',.17,'M-.72.89Q0 .96.72.89');pen(c,'#4a5674',.11,'M-.72.89Q0 .96.72.89');for(const X of [-.44,-.15,.15,.44]){const Y=.925-X*X*.12,F=g=>A.rrp(g,X-.1,Y-.085,.2,.17,.04);pen(c,'#070b16',.045,F);hfill(c,lgr(c,X-.08,Y-.08,X+.08,Y+.08,'#f2f6fc','#aebbd0','#63718c'),F)}});
  const S='M-.46.4Q0 .72.62.8';pen(c,'#241406',.115,S);rope(c,S,.07)}
 sleeve(c,m,'M-.5.42Q-.94.7-.44.74',-.68);glove(c,m,GV,-.34,.69);if(!m)return;pen(c,WH,.04,'M-.65.48Q-.8.6-.7.68');cuff(c,'M-.55.59Q-.59.74-.55.87');pen(c,FG,.028,'M-.36.59Q-.32.65-.34.73M-.28.59Q-.24.65-.26.73M-.21.59Q-.17.65-.19.73')});
/* 오른팔: 어깨가 (0,0) */
const arm=m=>pic('A'+m,[-.4,-.3,.76,1.08],c=>{sleeve(c,m,'M0 0Q.06.14.02.29',0);glove(c,m,GR,.02,.45);if(!m)return;pen(c,WH,.04,'M-.08-.02Q-.05.08-.07.15');cuff(c,'M-.12.2Q.02.24.16.2');pen(c,FG,.028,'M.02.52L.03.59M.1.49L.12.56')});
/* 머리: 몸에 붙는 고무 모자, 빛나는 루미 얼굴, 이마 위로 올린 왕눈 물안경 */
const HD=P('M0-1.3C.58-1.31.99-.96 1-.4 1 .06.84.4.5.56Q.24.66.04.66-.26.66-.5.54C-.84.36-.98 0-.97-.44-.95-.98-.56-1.3 0-1.3Z'),FC=P('M.1-.84C.5-.86.84-.62.87-.2.9.24.58.48.12.48-.36.48-.7.24-.68-.18-.66-.6-.32-.84.1-.84Z');
const MK=P('M-.12.4C-.46.42-.7.26-.71-.02-.71-.32-.42-.48 0-.49.42-.48.71-.32.71-.02.7.26.46.42.12.4Q.1.5 0 .5-.1.5-.12.4Z'),GL=g=>{g.ellipse(0,-.035,.55,.325,0,0,7);g.closePath()},mk=(c,f)=>{c.save();c.translate(.1,-1.08);c.rotate(-.05);f();c.restore()};
const head=m=>pic('H'+m+(m?A.SKC[1]:''),[-1.14,-1.76,2.3,2.58],c=>{line(c,m,HD);if(!m)return mk(c,()=>line(c,0,MK));const [a,b,d]=A.SKC;
 hfill(c,rgr(c,-.46,-.96,.04,-.12,-.32,1.24,...RUB),HD);inside(c,HD,()=>{
  fil(c,lgr(c,-.9,-.3,-.3,-1.2,'rgba(190,214,255,.1)','rgba(226,240,255,.85)','rgba(190,214,255,.2)'),'M-.86-.22C-.92-.7-.7-1.04-.3-1.17-.56-.98-.77-.72-.77-.3Z');pen(c,'rgba(124,162,232,.6)',.07,()=>c.arc(.02,-.36,.94,.4,1.4));
  const S='M-.5-1.04Q-.84-.96-1.06-.56M.7-1.08Q.9-1 1.06-.7';pen(c,D,.24,S);pen(c,'#3c4a70',.16,S);pen(c,'rgba(170,194,240,.8)',.03,'M-.5-1.09Q-.84-1.01-1.06-.61M.7-1.13Q.9-1.05 1.06-.75');
  pen(c,D,.26,FC);pen(c,lgr(c,-.7,-.7,.8,.5,'#8fa6d8','#2c3654','#1a2136','#46568a'),.17,FC);pen(c,D,.08,FC)});
 hfill(c,rgr(c,-.12,-.4,.03,.1,-.14,.92,'#ffffff',mixH(a,b,.12),mixH(a,b,.42),mixH(a,b,.86),mixH(b,d,.4)),FC);
 inside(c,FC,()=>hfill(c,hexA(mixH(d,'#04102a',.5),.4),g=>{g.ellipse(.13,-.04,.86,.7,0,0,7);g.rect(1.2,-1.1,-2.4,2)}));
 mk(c,()=>{c.save();c.translate(.02,.09);hfill(c,'rgba(2,8,24,.4)',MK);c.restore();line(c,1,MK);hfill(c,lgr(c,-.4,-.4,.3,.4,'#6a7fae','#2b3550','#141b2e'),MK);
  hfill(c,lgr(c,-.34,-.32,.3,.28,'#f6feff','#b4eafc','#5cb8e6','#2273b8'),GL);inside(c,GL,()=>{fil(c,'rgba(10,72,140,.5)','M-.7.09Q-.4.02-.16.08.1.14.32.06.5.02.7.06L.7.4-.7.4');fil(c,'rgba(255,255,255,.88)','M-.3-.4L-.1-.4-.34.34-.52.34M-.02-.4L.04-.4-.2.34-.26.34');pen(c,'rgba(255,255,255,.55)',.045,'M.47-.02Q.44.13.28.2');
   for(const [X,Y,z] of [[.2,-.17,.045],[.34,-.06,.028],[.13,.02,.024]]){hfill(c,'rgba(20,90,160,.55)',g=>g.arc(X+.01,Y+.012,z,0,7));hfill(c,'rgba(240,253,255,.95)',g=>g.arc(X,Y,z*.72,0,7))}});
  pen(c,'#0c1322',.15,GL);pen(c,lgr(c,-.5,-.3,.5,.26,'#ffffff','#c2d0e2','#5f7292','#e8f1fa','#7c8eac'),.085,GL);pen(c,'rgba(220,234,255,.75)',.035,'M-.63-.14C-.56-.34-.3-.43-.04-.44')})});
/* 표정: 0 씩씩한 웃음, 1 동그란 입(숨비소리·맞았을 때) */
const face=k=>pic('V'+k,[-.72,-.02,1.44,.44],c=>{for(const s of [-1,1])hfill(c,rgr(c,s*.52,.12,.01,s*.52,.12,.16,'rgba(255,96,130,.85)','rgba(255,110,140,.6)','rgba(255,120,150,0)'),g=>g.ellipse(s*.52,.12,.17,.11,0,0,7));
 if(k){hfill(c,'#2a0a1c',g=>g.ellipse(.02,.22,.075,.085,0,0,7));hfill(c,'#e0567a',g=>g.ellipse(.02,.25,.045,.04,0,0,7));return}
 const F=P('M-.19.13Q0 .19.2.11.18.36.01.36-.15.35-.19.13Z');pen(c,'#1a0716',.07,F);hfill(c,'#4a1024',F);inside(c,F,()=>{hfill(c,'#ff7a92',g=>g.ellipse(.02,.36,.12,.09,0,0,7));fil(c,'#ffffff','M-.2.1L.22.1.17.185Q0 .22-.16.19')})});
const drop=()=>pic('D',[-.2,-.12,.4,.24],c=>{const F=P('M-.16 0Q0-.1.09-.075.17-.04.17 0 .17.06.09.075 0 .09-.16 0Z');pen(c,'rgba(8,40,80,.75)',.05,F);hfill(c,lgr(c,0,-.08,0,.08,'#ffffff','#c4f2ff','#6accf4'),F)});
let lt=0,ph=0,k0=0,by=0,bv=0,sw=0,sv=0,tp=0;const dr=[];
const draw=(r,T)=>{const x=A.x,G=A.G,mv=A.V.mv,f=hside(),hx=Math.abs(G.hx),dt=clamp(T-lt,0,.05);lt=T;
 if(mv>.1)ph+=dt*1.95;else if(ph*2%1>.001)ph=Math.min(ph+dt*1.95,Math.ceil(ph*2)/2); // 멈추면 든 발을 마저 내려놓는다
 const n=Math.floor(ph*2+1e-6),u=n&1,s=clamp(ph*2-n,0,1),go=Math.max(mv,Math.sin(PI*s)),ln=go*hx,W=sm(ln*1.4),st=.56*ln,SW=Math.sin(ph*2*PI);
 const splash=(X,p)=>{for(let i=0;i<p;i++)if(dr.length<9){const e=i/(p-1)*2-1;dr.push([G.px+(X+e*.62)*12*f,G.py+13.5,e*f*26+((i*7+n*3)%5-2)*4,26+(i*5+n)%4*9,T,.8+(i*3+n)%3*.2])}};
 const fx=j=>(j?.32:-.32)*(1-.5*W)+(j===u?2*st*sm(s)-st:st-2*st*s);
 if(n!==k0){k0=n;splash(fx(u^1)+.45*W,4)}
 const id=mv<.1&&s<.01,tq=T%3.1,tap=id&&tq<.42?Math.sin(tq/.42*PI):0;if(id&&tq>=.42&&tq<.5&&T-tp>1){tp=T;splash(.8,3)} // 서 있으면 가끔 발끝으로 찰박
 const b=-.05-.4*Math.sin(PI*s)*go+(id?Math.sin(T*2.4)*.012:0);
 for(let i=0,d=dt/2;i<2;i++){bv+=((b*.8-by)*1500-bv*30)*d;by+=bv*d;sv+=((.2*ln+Math.sin(ph*4*PI)*.1*go+Math.sin(T*1.6)*.025-sw)*110-sv*7)*d;sw+=sv*d}
 x.fillStyle='rgba(0,0,0,.36)';x.beginPath();x.ellipse(-f*r*.16,r*1.2,r*1.12,r*.2,0,0,7);x.fill();
 x.save();x.scale(f,1);
 const at=(X,Y,a,p,sx)=>{x.save();x.translate(X*r,Y*r);x.rotate(a);if(sx)x.scale(sx,1);const q=p.b;x.drawImage(p,q[0]*r,q[1]*r,q[2]*r,q[3]*r);x.restore()};
 const rl=SW*.13*go+.06*ln,wx0=SW*.1*go,ex=.1+clamp(G.hx*f,-.2,1)*.1-.04,HY=b*1.08-.07,ey=G.hy*.1-.1,pq=id?(T%7.3-6.6)/.7:-1;
 for(let m=0;m<2;m++){
  at(-1.17+wx0,.2+by,sw+rl*.5,bag(m));at(-1.2+wx0*1.4,-.38+by,-sw*.3+rl,ball(m));
  for(const j of [1,0]){const w=j===u?s:0;at(fx(j),1.02-Math.sin(PI*w)*.5*go,(j?.24:-.24)*(1-W)+Math.sin(2*PI*w)*(w<.5?.7:.5)*go-(j?tap*.34:0),fin(m&&j&&W>.5?2:m),j?.76+.2*W:-.76+1.72*W)}
  at(wx0,b,rl*.6,body(m));at(.58+wx0,.44+b,-.42-.6*SW*go*(.4+.6*hx)+rl,arm(m));at(wx0*1.5,HY,rl,head(m))}
 x.save();x.translate(wx0*1.5*r,HY*r);x.rotate(rl);at(ex,ey,0,face(pq>0||G.hurtT>0?1:0));lumiEyes(r,ex*r,ey*r,'#0a1230',.17,.25,.36);x.restore();
 if(pq>0){x.globalAlpha=.9*(1-pq);x.fillStyle=LT;x.beginPath();for(const [X,Y,z] of [[0,0,.09],[.13,-.05,.12],[.27,.01,.08]])x.arc((1.02+pq*.4+X)*r,(.06-pq*.2+Y)*r,z*(.6+pq*.7)*r,0,7);x.fill();x.globalAlpha=1} // 휘, 숨비소리
 x.restore();
 // 물방울: 튄 자리(판 위 좌표)에 남아 포물선으로 떨어진다
 for(let i=dr.length;i-->0;){const p=dr[i],q=T-p[4],z=p[3]*q-150*q*q;if(q<0||z<-2){dr.splice(i,1);continue}const e=r*p[5];x.save();x.translate((p[0]-G.px+p[2]*q)*r/12,(p[1]-G.py-z)*r/12);x.rotate(Math.atan2(300*q-p[3],p[2]));x.drawImage(drop(),-e*.2,-e*.12,e*.4,e*.24);x.restore()}};
// 지나온 자리: 발을 디딘 곳마다 물자국이 번갈아 남았다가 줄어들며 마른다
const wet=()=>pic('W',[-.62,-.32,1.24,.64],c=>{fil(c,'rgba(96,196,246,.5)','M-.44.04Q-.44-.14-.2-.16-.02-.26.2-.17.36-.2.42-.02.46.14.2.17 0 .27-.18.18-.42.2-.44.04ZM.46-.16Q.5-.24.57-.19.6-.12.52-.1.46-.1.46-.16ZM-.58.16Q-.56.1-.5.13-.46.18-.52.21-.58.22-.58.16Z');pen(c,'rgba(232,251,255,.95)',.045,'M-.34-.01Q-.3-.1-.14-.11M-.04-.14L.02-.15');pen(c,'rgba(190,238,255,.6)',.035,'M.3.03Q.24.11.06.12')});
queueMicrotask(()=>{if(!A.G)return;const x=A.x;x.save();x.translate(-999,0);draw(12*A.RES,0);x.restore()}); // 시작을 누른 바로 뒤 미리 굽는다(첫 장이 안 멈칫하게)
return{draw,tail(X,Y,a,n,r,T){if(n%4)return;const x=A.x,z=r*(.62+.5*a)*(n%12?.85:1),d=n%8?1:-1;x.globalAlpha=Math.min(1,a*2);x.translate(X+d*r*.3,Y+r*(1.1+d*.12));x.scale(d,1);x.drawImage(wet(),-.62*z,-.32*z,1.24*z,.64*z)}}};
