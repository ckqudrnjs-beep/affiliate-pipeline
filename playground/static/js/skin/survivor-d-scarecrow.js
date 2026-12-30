/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 생존자 '허수아비 루미'(2027-09-20): 밀짚모자, 쪽빛 저고리, 가로 막대에 꿴 두 팔. 말뚝 하나로 콩콩 뛰면 팔이 시소처럼 기울고 모자 위 참새가 파닥인다
(window.NRS=window.NRS||{})['survivor-d-scarecrow']=A=>{
const {mkc,hrand,hexA,mixH,clamp}=A,{sin,cos,abs,max,min,exp,PI}=Math,TU=PI*2,D='#25160f',LT='#fff7e2',K=a=>`rgba(100,56,14,${a})`,W=a=>`rgba(255,247,208,${a})`,N=a=>`rgba(14,20,62,${a})`,V=a=>`rgba(200,218,255,${a})`;
// 부위마다 한 번만 굽는다. c 붓, m 0 = 흰 테(모든 부위 먼저), 1 = 외곽선과 그림
let c,m=2;const pic=(k,b,f)=>{k='scarecrow'+k+m;const S=A.SP;if(S[k])return S[k];const R=A.RES*15,v=mkc(b[2]*R,b[3]*R);c=v.getContext('2d');c.scale(R,R);c.translate(-b[0],-b[1]);c.lineJoin=c.lineCap='round';f();v.b=[b[0],b[1],v.width/R,v.height/R];return S[k]=v};
// 길을 짧은 글로: M 옮김 L 곧은 줄 Q·C 휜 줄 Z 닫기
const F=s=>{if(!s.big)return s;const L=[];s.replace(/([A-Z])([^A-Z]*)/g,(_,k,v)=>{const [f,n]={M:['moveTo',2],L:['lineTo',2],Q:['quadraticCurveTo',4],C:['bezierCurveTo',6],Z:['closePath',1]}[k];v=v.match(/-?\d*\.?\d+/g)||[0];for(let i=0;i<v.length;i+=n)L.push([f,v.slice(i,i+n)])});return g=>L.forEach(([f,v])=>g[f](...v))};
const lg=(...a)=>A.lgr(c,...a),rg=(...a)=>A.rgr(c,...a),fil=(q,f)=>A.hfill(c,q,F(f)),pen=(q,w,f)=>{c.strokeStyle=q;c.lineWidth=w;c.beginPath();F(f)(c);c.stroke()},el=(q,X,Y,a,b=a)=>fil(q,g=>g.ellipse(X,Y,a,b,0,0,7)),cut=(f,g)=>{c.save();c.beginPath();F(f)(c);c.clip();g();c.restore()},at=(X,Y,a,f,s=1)=>{c.save();c.translate(X,Y);c.rotate(a);c.scale(s,1);f(s);c.restore()},two=f=>[-1,1].forEach(s=>at(0,0,0,f,s)),line=f=>{pen(c.fillStyle=m?D:LT,m?.12:.25,f);c.fill()};
const SW=['#fff1b8','#f3cf74','#d9a141','#a96f26','#744717'],IN=['#b8d0ff','#5c8cfa','#2f5fd6','#1c3788'],CU=['#ff9a86','#e8493c','#9c1f2a'],PM=['#ffc08c','#ee8340','#b2491c'],PL=['#e0b27c','#9c6a3e','#54311a'];
/* 짚 한 가닥 = [X, Y, 각도, 길이, 휨, 굵기, 끝 굵기, 밝기] */
const blade=([X,Y,a,l,k,w,e])=>g=>{const u=cos(a),v=sin(a),q=(p,s)=>[X+u*p-v*s,Y+v*p+u*s];g.moveTo(...q(0,-w));g.quadraticCurveTo(...q(l*.55,-w*1.1),...q(l,k-e));g.lineTo(...q(l,k+e));g.quadraticCurveTo(...q(l*.55,w*1.1),...q(0,w));g.closePath()},all=Q=>g=>Q.forEach(q=>blade(q)(g));
const TF=F('M-.05-.17Q.14-.2.31-.31L.28-.21Q.42-.25.56-.23L.43-.14Q.58-.1.7-.01L.47-.03Q.56.06.61.18L.43.09Q.45.2.42.33L.31.18Q.26.26.17.31L.14.2Q.04.2-.05.18Z'),tuft=(X,Y,a,z,k)=>at(X,Y,a,()=>{c.scale(z,k*z);line(TF);if(m){fil(lg(0,0,.62,0,SW[2],SW[1],SW[0]),TF);pen(K(.8),.024,'M.02-.1Q.2-.13.33-.19M.04-.03Q.26-.05.45-.03M.03.05Q.22.05.4.1M.03.12L.26.18');pen(W(.8),.02,'M.1-.07L.4-.15M.1.02L.5.03M.1.09L.36.17')}});

// 기운 자리: 천 조각과 한 땀씩 놓은 실
const patch=(X,Y,a,w,h,Q,th)=>at(X,Y,a,()=>{const B=F(`M${-w} ${-h}Q0 ${-h*1.12} ${w*.96} ${-h*.94} ${w*1.06} 0 ${w} ${h}Q${w*.1} ${h*.94} ${-w*1.03} ${h*1.04} ${-w*.95} 0 ${-w} ${-h}Z`);pen(N(.6),.05,B);fil(lg(-w,-h,w,h,...Q),B);pen(th,.026,g=>{for(let i=0;i<4;i++)for(const s of [-1,1]){const t=-.72+i*.48;g.moveTo(w*t,s*h*.76);g.lineTo(w*t+.02,s*(h+.045));g.moveTo(s*w*.76,h*t);g.lineTo(s*(w+.045),h*t+.02)}})});
/* 두 팔: 막대에 꿴 소매(둥근 배래)와 끝동, 삐져나온 짚. b = 소매 자락(-1 떠오름 ~ 1 처짐) */
const arms=b=>pic('A'+b,[-2.05,-.5,4.1,1.3],()=>{const d=b*.1,BAR='M-1.86-.08L1.82-.065 1.84.075-1.88.06Z';
 line(BAR);if(m){fil(lg(0,-.08,0,.08,...PL),BAR);two(()=>el('#ecc896',1.85,0,.035,.055))}
 two(s=>tuft(1.24,.05,.04+b*.14,.74,s));
 two(s=>{const SL=F(`M.1-.22Q.72-.27 1.24-.2L1.28 ${.2+d*.5}C1.16 ${.33+d} 1 ${.41+d} .8 ${.39+d} .6 ${.37+d} .5 .3 .1.34Z`),CF=F(`M1.12-.235Q1.24-.24 1.35-.2L1.39 ${.2+d*.5}Q1.3 ${.3+d*.7} 1.18 ${.37+d*.8}Z`);
  line(SL);line(CF);if(!m)return;fil(lg(.62,-.26,.66,.42+d,...IN),SL);
  cut(SL,()=>{for(const [x,k,q] of [[.52,.12,0],[1.02,-.1,0],[1.09,-.12,1]])pen(q?V(.4):N(.42),q?.04:.07,`M${x} -.1Q${x+k*.2} ${.1+d*.4} ${x+k} ${.42+d}`);
   fil(lg(.2,0,.62,0,N(.75),N(0)),'M0-.4L.8-.4.8 1 0 1Z');pen(V(.8),.045,'M.62-.205Q.9-.23 1.08-.195');if(s<0)patch(.83,.09+d*.4,-.12,.2,.17,PM,LT)});
  fil(lg(1.2,-.24,1.26,.4+d,...CU),CF);pen(W(.9),.03,`M1.17-.18L1.22 ${.27+d*.7}`)})});

/* 말뚝: 끝을 깎은 통나무 */
const pole=()=>pic('P',[-.32,.34,.64,1.1],()=>{const B='M-.13.5L.13.5 .125 1.06Q.07 1.18.01 1.26-.06 1.17-.13 1.06Z';line(B);if(!m)return;fil(lg(-.12,0,.12,0,...PL),B);fil('#f3d3a4','M-.12 1.08Q0 1.02.12 1.07.06 1.17.01 1.24-.055 1.16-.12 1.08Z');pen(K(.8),.024,'M-.045.7L-.05.98M.04.8L.035 1.02')});

/* 몸통: 우임으로 여민 저고리, 흰 동정, 올이 풀린 밑단 */
const JK=F('M-.36.2C-.52.24-.55.4-.52.54Q-.54.74-.64.88L-.46.87-.34.99-.16.89.03 1 .19.89.35.98.46.86.64.89Q.54.74.52.54C.55.4.52.24.36.2Z');
const body=()=>pic('B',[-.86,0,1.72,1.18],()=>{line(JK);
if(m){fil(rg(-.26,.42,.05,-.04,.6,.8,...IN),JK);cut(JK,()=>{pen(N(.5),.06,'M-.38.7Q-.38.84-.45.92M.38.72Q.36.86.44.94M.12.8L.15.98M-.18.78L-.2.96');
pen(IN[3],.27,'M.38.16Q.24.56-.2.94');pen(LT,.13,'M-.36.18Q-.2.46.02.58');pen(IN[2],.1,'M.44.24Q.3.62-.14 1');pen(N(.7),.12,'M.28.2Q.14.52-.26.78');pen(LT,.13,'M.31.18Q.17.48-.24.74');pen(V(.7),.045,'M-.44.42Q-.45.56-.48.7')})}});

/* 옷고름: 매듭과 두 가닥 */
const bow=()=>pic('G',[-.44,-.32,.9,.96],()=>{const Q=['M0-.03Q.12.09.14.22L.26.18Q.21.05.1-.05Z','M-.03 0Q-.13.15-.13.3L.02.31Q.05.15.07 0Z','M-.02-.03Q-.18-.16-.24-.03-.2.09-.02.04 .03.1.12.05.17-.02.07-.08 0-.1-.02-.03Z'];Q.map(line);if(m){for(const f of Q){pen(D,.06,f);fil(lg(-.16,-.1,.2,.36,...CU),f)}pen(W(.75),.02,'M-.05.08Q-.08.17-.07.25M-.17-.035Q-.12-.07-.06-.035M.12.04Q.16.1.18.16')}});
/* 머리: 모자 그늘 아래 빛나는 루미 얼굴, 짚 머리카락 */
const HD=F('M0-1.24C.56-1.24.88-.86.88-.38.88.14.52.42 0 .42-.52.42-.88.14-.88-.38-.88-.86-.56-1.24 0-1.24Z');
const head=()=>pic('H'+A.SKC[1],[-1.62,-1.44,3.24,2.04],()=>{for(const s of [-1,1])tuft(s*.78,-.76,1.571-s*.5,1.05,s);line(HD);if(!m)return;const [a,b,d]=A.SKC,q=mixH(d,'#04102a',.5);fil(rg(-.2,-.42,.03,.02,-.2,.98,'#ffffff',mixH(a,b,.14),mixH(a,b,.45),mixH(a,b,.9),mixH(b,d,.45)),HD);
  cut(HD,()=>{fil(rg(.02,-1.36,.6,.02,-1.36,1.02,hexA(q,.95),hexA(q,.6),hexA(q,0)),g=>g.rect(-1,-1.4,2,1.2));fil(hexA(q,.34),g=>{g.arc(-.08,-.52,.98,0,7);g.rect(1.4,-1.5,-2.8,2.4)});pen(hexA(mixH(a,'#ffffff',.4),.5),.05,g=>g.arc(0,-.42,.78,.55,1.3))})});
/* 표정: 실로 꿰맨 웃음. k 1 = 맞았을 때 삐뚤빼뚤 */
const face=k=>pic('V'+k,[-.76,-.08,1.52,.62],()=>{two(()=>el(rg(.56,.13,.01,.56,.13,.17,'rgba(255,104,104,.9)','rgba(255,120,116,.7)','rgba(255,130,120,0)'),.56,.13,.17,.12));
 const M=k?'M-.24.32Q-.12.2 0 .3.12.4.24.28':'M-.24.215Q-.01.41.25.2';pen('rgba(255,255,255,.5)',.1,M);pen(D,.062,M);pen(D,.042,g=>{for(const x of [-.23,-.12,0,.12,.23]){const y=k?.3+.05*sin(x*13):.31-x*x*1.6;g.moveTo(x-.012,y-.07);g.lineTo(x+.012,y+.07)}})});
/* 밀짚모자: 땋은 밀짚을 빙빙 둘러 꿰맨 챙과 정수리. 챙은 처지고 말리고 한 군데 찢어졌다 */
const EY=(a,t)=>-1+sin(a)*.31*t+(.085*sin(2*a+.75)+.03*sin(3*a+.4))*t*t,E=t=>a=>[cos(a)*1.46*t,EY(a,t)],arc=(f,n,a0,a1,o=0)=>g=>{for(let i=0;i<=n;i++){const [X,Y]=f(a0+(a1-a0)*i/n);g[i?'lineTo':'moveTo'](X,Y+o)}},BR=(t,o)=>g=>{arc(a=>E(t*(1-(t>.8?.2*exp(-(((a-.72)/.085)**2)):0)))(a),54,0,TU,o)(g);g.closePath()};
const CR=F('M-.74-1.02C-.8-1.44-.62-1.76-.16-1.82.1-1.79.26-1.85.46-1.75.76-1.6.82-1.36.76-1.02.58-.82-.58-.8-.74-1.02Z'),BD='M-.78-1.24C-.5-1.03.5-1.02.8-1.23L.78-1.02C.52-.8-.54-.8-.76-1.03Z',r0=hrand(17,3),FRY=[[-.3,-1.76,-2,.2,.05,.024,.004,.8],[-.08,-1.82,-1.4,.15,-.04,.022,.006,.9],[.42,-1.74,-1.1,.2,.06,.024,.004,.6]];for(let i=0;i<34;i++){const a=i/34*TU+r0()*.16;FRY.push([cos(a)*1.42,EY(a,1),Math.atan2(sin(a)*.34,cos(a))+(r0()-.5)*1.4,.06+r0()*r0()*.2,(r0()-.5)*.06,.02,.004,.3+r0()*.7])}
// 벼 이삭: 줄기 끝에서 잔가지 셋이 늘어지고 낟알이 어긋나게 달린다
const G=[],RI=[[1.02,-1.76,.1,6],[1.2,-1.79,.05,7],[1.36,-1.74,.2,7]].map(([X,Y,a,n])=>{const Q=[[X,Y]];for(let i=0;i<n;i++){const s=i%2?1:-1;X+=cos(a)*.088;Y+=sin(a)*.088;a+=.27;Q.push([X,Y]);G.push([X-sin(a)*s*.042,Y+cos(a)*s*.042,a+s*.4])}return Q}),EAR=g=>{g.moveTo(.56,-1.1);g.bezierCurveTo(.72,-1.62,1,-1.86,1.36,-1.74);for(const q of RI){g.moveTo(...q[0]);q.forEach(p=>g.lineTo(...p))}},gr=([X,Y,a])=>g=>{g.moveTo(X+cos(a)*.08,Y+sin(a)*.08);g.ellipse(X,Y,.08,.04,a,0,7)};
const hat=()=>pic('K',[-1.84,-2.16,3.8,1.72],()=>{const q=m?D:LT;pen(q,m?.1:.23,EAR);pen(q,m?.09:.22,g=>G.forEach(p=>gr(p)(g)));if(m){pen('#98a03c',.045,EAR);for(const q of G)fil(lg(q[0]-.05,q[1]-.07,q[0]+.05,q[1]+.07,'#fff4b8','#f5c552','#b0741e'),gr(q))}
 line(BR(1));line(all(FRY));line(CR);if(!m)return;
 const r=hrand(23,9),tick=(f0,f1,n,a1)=>{for(const [q,o] of [[K(.5),0],[W(.55),.5]])pen(q,.018,g=>{for(let i=0;i<n;i++){const a=a1*(i+o+r()*.3)/n;g.moveTo(...f0(a));g.lineTo(...f1(a+.05))}})};for(const q of FRY)fil(SW[q[7]<.6?2:1],blade(q));
 fil(lg(-1.2,-1.4,1,-.6,...SW.slice(0,4)),BR(1));cut(BR(1),()=>{const T=[.54,.64,.73,.82,.9,1];for(let i=0;i<5;i++){tick(E(T[i]),E(T[i+1]),44+i*6,TU);pen(K(.58),.026,BR(T[i]));pen(W(.5),.016,BR(T[i],-.022))}
  el(K(.5),.16,-.95,.96,.2);pen(W(.85),.034,arc(E(.965),16,2.1,3.3))});
 fil(rg(-.32,-1.56,.05,-.05,-1.32,1,'#fff6c8',...SW.slice(1)),CR);cut(CR,()=>{const E=j=>a=>{const k=max(.02,1-(j/7.6)**2.2)**.5;return[.01+cos(a)*.78*k,-1.06-j*.112+sin(a)*.2*k]};
  for(let j=0;j<7;j++){tick(E(j),E(j+1),27-j*2,PI);pen(K(.7),.026,arc(E(j),18,0,PI));pen(W(.5),.016,arc(E(j),18,0,PI,.024))}fil(lg(.3,0,.84,0,K(0),K(.6)),g=>g.rect(.2,-1.9,.8,1.2))});
 pen(D,.07,BD);fil(lg(-.8,0,.8,0,...IN),BD);cut(BD,()=>{pen(N(.55),.03,'M-.56-1.2Q-.48-1.02-.5-.84M-.5-1.16Q-.2-1.02-.1-.84M.3-1.1Q.26-.94.36-.8M.62-1.2Q.56-1.02.6-.8');pen(V(.55),.045,'M-.74-1.13Q-.68-1.02-.6-.96M-.4-1.06Q-.2-.98.06-.98')})});
/* 참새: 밤색 정수리, 흰 뺨에 검은 점, 검은 턱. k 0 앉음, 1 날개 위, 2 날개 아래, 3 콕 쪼기 */
const SB=F('M-.5.06L-.26-.02Q-.14-.2.02-.24.03-.41.2-.42.36-.42.38-.26L.48-.2.375-.16Q.38 0 .26.13.1.26-.08.22-.2.19-.27.12L-.5.16Z'),WG=[['M.1-.14Q-.08-.2-.2-.04-.3.04-.42.08-.2.18-.02.12.12.06.1-.14Z','M-.12-.1Q-.06.02.02.08','M-.04.02L-.34.08M-.02.07L-.26.12M-.08-.06L-.28.03'],['M.12-.1Q.06-.36-.08-.5-.22-.66-.42-.7-.36-.6-.4-.55-.32-.5-.36-.42-.26-.38-.28-.28-.18-.24-.18-.1-.04.02.12-.1Z','M-.02-.3Q-.12-.2-.2-.2','M0-.2L-.32-.62M-.06-.16L-.32-.48M-.1-.12L-.26-.34'],['M.12-.1Q.1.14-.02.3-.12.44-.3.5-.28.4-.32.36-.24.3-.3.24-.2.2-.24.1-.18.06-.18-.06-.02-.2.12-.1Z','M0 .14Q-.1.1-.2.1','M0 .02L-.24.42M-.06 0L-.26.3M-.1-.02L-.22.16']];
const bird=k=>pic('S'+k,[-.76,-.98,1.48,1.7],()=>{if(k>2)c.rotate(.62);const Q=WG[k%3],wg=()=>{line(Q[0]);if(m){fil(lg(.1,-.1,-.34,k===1?-.6:.3,'#b87443','#7d4626','#3f2314'),Q[0]);cut(Q[0],()=>{pen('#f6e6c8',.032,Q[1]);pen(D,.018,Q[2])})}};
 if(k%3)at(.1,-.02,.14,wg);else pen(m?D:LT,m?.05:.16,'M0 .2L-.01.33M.1.19L.12.33');line(SB);if(m){
  fil(lg(-.1,-.4,.1,.24,'#a8683a','#e9d3b2','#fff6e6','#cdb594'),SB);cut(SB,()=>{fil(lg(-.4,-.1,0,.1,'#5a3119','#a8683a'),'M-.6-.1L-.1-.3Q.06-.2-.02-.02-.2.1-.6.2Z');
   fil('#fffaf0','M.06-.24Q.06-.1.2-.1.36-.12.38-.26.3-.32.06-.24Z');fil(lg(0,-.44,0,-.26,'#b8683a','#7a3c1c'),'M-.02-.2Q-.02-.46.2-.46.4-.44.4-.3.3-.27.2-.29.1-.29.04-.2Z');fil(D,'M.3-.24Q.36-.2.38-.12.32-.06.26-.08.24-.14.3-.24Z');el(D,.13,-.17,.042,.036)});
  fil(D,'M.36-.27L.49-.205.37-.165Z');el('#120a08',.27,-.265,.038);el(LT,.258,-.278,.014)}wg()});
const bit=k=>pic('b'+k,[-.34,-.16,.68,.32],()=>{const B=blade([[-.2,.02,0,.38,-.06,.03,.02],[-.16,-.03,0,.32,.1,.028,.006],[-.13,0,0,.25,.05,.03,.024]][k]);pen(D,.09,B);fil(lg(-.2,0,.2,0,SW[2],SW[1],SW[0]),B)});
/* 움직임: 말뚝 하나로 콩콩. 내려찍을 때마다 막대가 번갈아 기울고, 소매·모자·참새는 용수철로 늦게 따라온다 */
let lt=0,u=0,sd=1,ho=0,hz=0,ln=0;const Z={},ch=[],sp=(k,to,a,b,dt)=>{const q=Z[k]=Z[k]||[0,0];for(let i=0,d=dt/2;i<2;i++){q[1]+=((to-q[0])*a-q[1]*b)*d;q[0]+=q[1]*d}return q[0]},kick=(k,v)=>{if(Z[k])Z[k][1]+=v};
const draw=(r,T)=>{const x=A.x,G=A.G,mv=A.V.mv,f=A.hside(),dt=clamp(T-lt,0,.05),GY=1.24;lt=T;
 const bits=(X,Y,n,v)=>{for(let i=0;i<n&&ch.length<14;i++){const h=abs(sin(T*91+i*37.7));ch.push([G.px+X*12,G.py+Y*12,Math.sign(X)*(14+h*26),v+h*26,T,h*6,(h-.5)*14])}},pt=(X,Y,a,p,s=1)=>{const b=p.b;x.save();x.translate(X*r,Y*r);x.rotate(a);x.scale(s*r,r);x.drawImage(p,...b);x.restore()};
 if(mv>.08||u>0){u+=dt*3.05;if(u>=1){u=mv>.08?u-1:0;sd=-sd}}
 const air=u>0&&u<.7,q=u/.7,h=air?4*q*(1-q):0,vy=air?1-2*q:0,k=u>=.7?sin(PI*(u-.7)/.3):0,go=max(mv,h),wd=(sin(T*1.7)*.6+sin(T*2.9+1)*.4)*(1-go),hurt=G.inv>0&&G.inv<.56,fr=hurt||G.mode==='dying';
 if(u>=.7&&!ho){ho=1;kick('t',sd*3.4*go);bits(sd*1.6,.5,1,16)}else if(u<.7)ho=0;
 if(hurt&&!hz){hz=1;kick('t',5);kick('h',-3);for(const s of [-1.7,1.7])bits(s,.3,3,46)}else if(!hurt)hz=0;
 const ta=sp('t',sd*.05*go*air+wd*.03,150,8.5,dt),by=sp('b',k*.12*go,420,20,dt),sl=sp('s',vy*go*(vy>0?.9:1.15)+k*.9*go+wd*.25,200,13,dt),hy=sp('h',min(0,vy)*.12*go+k*.05*go,330,17,dt),sy=sp('y',fr?-.62:min(0,vy)*.3*go-h*.08,190,13,dt);ln+=(G.hx*.15*mv-ln)*8*dt;
 // 튀어나온 짚 부스러기: 판 위 자리에 남아 팔랑이며 떨어진다(몸 뒤)
 for(let i=ch.length;i-->0;){const p=ch[i],t=T-p[4],z=p[3]*t-120*t*t;if(t<0||z<-11)ch.splice(i,1);else pt((p[0]-G.px+p[2]*t)/12,(p[1]-G.py-z)/12,p[5]+p[6]*t,bit(i%3))}
 x.fillStyle='rgba(0,0,0,.36)';x.beginPath();x.ellipse(0,r*GY,r*(.6-h*.2),r*(.16-h*.05),0,0,7);x.fill();
 x.save();x.translate(0,(GY-h*.44*go)*r);x.rotate(ln*(1-.9*k)+wd*.02-ln*vy*.4);x.translate(0,-GY*r);
 const ex=clamp(G.hx,-1,1)*.15,ey=G.hy*.07-.17,tl=ta*.5,HY=by*1.1-.28,ha=tl*1.05+ex*.05,idle=mv<.1&&u===0,tq=T%5.3,fl=idle&&tq>4.6?sin((tq-4.6)/.7*PI):0,pk=idle&&T%3.7>2.9&&T%3.7<3.35&&sin(T*24)>0; // fl 파닥, pk 콕콕
 for(m=0;m<2;m++){pt(0,.15+by,ta,arms(clamp(Math.round(sl*2),-2,2)/2));pt(0,0,0,pole());pt(0,by-.19,tl*.5,body());pt(-.19,.39+by,-ta*1.3+sl*.12,bow());pt(0,HY,tl*.7,head());pt(ex*.12,HY+hy,ha,hat());
  pt(.02+ex*.3+sin(ha)*1.95,-2.08+HY+hy+sy-fl*.26,tl,bird(fr||fl>0||sy<-.1?(sin(T*(fr?52:40))>0?1:2):pk?3:0),idle&&T%6.1>3.4?-f:f)}
 pt(ex,ey+HY,tl*.7,face(+hurt));x.rotate(tl*.7);A.lumiEyes(r,ex*r,(ey+HY)*r,'#0b1526',.17,.25,.36);x.restore()};
const hole=()=>pic('O',[-.24,-.14,.48,.28],()=>{el(W(.35),.015,.02,.17,.085);el('rgba(0,0,0,.62)',0,0,.15,.07)});
queueMicrotask(()=>{if(!A.G)return;const x=A.x;x.save();x.translate(-999,0);draw(12*A.RES,0);x.restore()}); // 시작 직후 미리 굽는다
// 지나온 자리: 말뚝 구멍과 흘린 짚
return{draw,tail(X,Y,a,n,r,T){const [u,v]=A.W2S(A.G.px,A.G.py);if(n%3===1||abs(X-u)+abs(Y-v)<r)return;const x=A.x,h=abs(sin(n*12.9898)*43758.5453)%1,o=n%3===2,b=o?hole():bit(n%2+1),q=a>.86?(a-.86)*5:0;x.globalAlpha=min(1,a*2);x.translate(o?X:X+(h-.5)*r*1.9,Y+r*(o?1.22:1.1+h*.2-q));if(!o)x.rotate(h*6+q*4);x.scale(r,r);x.drawImage(b,...b.b)}}};
