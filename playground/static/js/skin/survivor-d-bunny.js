/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 생존자 캐릭터 '화관 토끼'(2027-04-05): 진달래·개나리·제비꽃 화관을 쓴 연갈색 토끼. 깡충 뛸 때마다 귀가 뒤로 젖혀졌다가 내려앉으며 앞으로 접힌다
(window.NRS=window.NRS||{})['survivor-d-bunny']=A=>{
const {mkc,hfill,lgr,rgr,lumiEyes,hside,hrand,clamp}=A,D='#3b1e14',LT='#fff5e4',PI=Math.PI,sm=t=>(t=clamp(t,0,1),t*t*(3-2*t));
// 몸 반지름 1 단위로 [왼, 위, 폭, 높이] 칸에 딱 맞게 한 번만 굽는다
const pic=(k,b,f)=>{k='bunny'+k;const S=A.SP;if(S[k])return S[k];const R=A.RES*15,v=mkc(b[2]*R,b[3]*R),c=v.getContext('2d');c.scale(R,R);c.translate(-b[0],-b[1]);c.lineJoin=c.lineCap='round';f(c);v.b=[b[0],b[1],v.width/R,v.height/R];return S[k]=v};
// 한 부위를 두 장으로: m 0 = 흰 테(모든 부위를 먼저), m 1 = 어두운 외곽선과 그림 → 겹친 곳에 흰 줄이 안 생긴다
const F=s=>{const L=[];s.replace(/([A-Z])([^A-Z]*)/g,(_,k,v)=>{const [f,n]={M:['moveTo',2],L:['lineTo',2],Q:['quadraticCurveTo',4],C:['bezierCurveTo',6],Z:['closePath',1]}[k];v=v.match(/-?\d*\.?\d+/g)||[0];for(let i=0;i<v.length;i+=n)L.push([f,v.slice(i,i+n)])});return g=>L.forEach(([f,v])=>g[f](...v))};
const line=(c,m,f)=>{c.strokeStyle=c.fillStyle=m?D:LT;c.lineWidth=m?.12:.25;c.beginPath();f(c);c.stroke();c.fill()};
const pen=(c,q,w,f)=>{c.strokeStyle=q;c.lineWidth=w;c.beginPath();f(c);c.stroke()};
const part=(id,b,f,paint)=>m=>pic(id+m,b,c=>{line(c,m,f);if(m)paint(c)});
const inside=(c,f,g)=>{c.save();c.beginPath();f(c);c.clip();g();c.restore()};
// 털 한 가닥: 양 끝이 뾰족한 휜 붓 자국
const tuft=(g,X,Y,a,l,w)=>{const s=Math.sin(a),k=Math.cos(a),P=(p,q)=>[X+k*p*l-s*q*w,Y+s*p*l+k*q*w];g.moveTo(...P(-.5,0));g.quadraticCurveTo(...P(0,-2.6),...P(.5,0));g.quadraticCurveTo(...P(0,-.4),...P(-.5,0))};
const furs=(c,n,seed,cols,at)=>{const r=hrand(seed,3),P=cols.map(()=>[]);for(let i=0;i<n;i++){const q=at(r,i/n);if(q)P[q.pop()].push(q)}cols.forEach((q,i)=>hfill(c,q,g=>{for(const h of P[i])tuft(g,...h)}))};
/* 꽃 셋: 진달래(물결진 다섯 갈래 + 긴 꽃술), 개나리(가는 네 갈래), 제비꽃(위 둘·옆 둘·넓은 아래 하나) */
const pet=(g,s,a,L)=>{const k=Math.cos(a),n=Math.sin(a),P=(x,y)=>[(x*k-y*n)*s,(x*n+y*k)*s];g.moveTo(0,0);for(const q of L)g.bezierCurveTo(...P(q[0],q[1]),...P(q[2],q[3]),...P(q[4],q[5]));g.closePath()};
const AZ=[[-.16,-.26,-.54,-.46,-.47,-.78],[-.42,-1.02,-.2,-1.06,-.08,-.95],[.04,-1.04,.3,-1.08,.44,-.86],[.58,-.6,.18,-.28,0,0]],FO=[[-.14,-.2,-.36,-.5,-.28,-.86],[-.22,-1.1,.02,-1.2,.12,-1.1],[.4,-.86,.3,-.3,0,0]],VU=[[-.3,-.2,-.56,-.86,-.1,-1],[.36,-1.02,.4,-.3,0,0]],VD=[[-.3,-.2,-.86,-.74,-.5,-1.06],[-.3,-1.26,-.1,-1.16,0,-1.08],[.1,-1.16,.3,-1.26,.5,-1.06],[.86,-.74,.3,-.2,0,0]];
const PT=[[0,1,2,3,4].map(i=>[i*1.2566+.1,AZ]),[0,1,2,3].map(i=>[.62+i*1.5708,FO]),[[-.36,VU],[.4,VU],[-1.72,VU],[1.72,VU],[3.14,VD]],[[0,[[-.42,-.3,-.4,-.9,0,-1.3],[.4,-.9,.42,-.3,0,0]]]]],shape=(c,k,s)=>{for(const [a,L] of PT[k])pet(c,s,a,L)};
const bloom=(c,k,s)=>{if(k===3){hfill(c,lgr(c,-s*.3,-s,s*.3,0,'#c2e884','#62b054','#2a7446'),g=>shape(g,3,s));pen(c,'rgba(236,255,204,.8)',.022,()=>{c.moveTo(0,-.04);c.lineTo(0,-s);for(const y of [.35,.62])for(const q of [-1,1]){c.moveTo(0,-s*y);c.lineTo(q*s*.22,-s*(y+.2))}});return}
 const q=[['#c4327f','#f283c0','#ffd3ea'],['#f0940a','#ffdf2a','#fff79c'],['#3f1a94','#7a48dc','#b9a0ff']][k];
 for(const [a,L] of PT[k]){c.fillStyle=rgr(c,0,0,s*.1,0,0,s*1.05,...q);c.strokeStyle=['#a02468','#b86404','#2d0f72'][k];c.lineWidth=.026;c.beginPath();pet(c,s,a,L);c.fill();c.stroke();const u=a-1.571,X=Math.cos(u)*s,Y=Math.sin(u)*s;pen(c,['rgba(255,244,251,.7)','rgba(255,255,226,.85)','rgba(214,198,255,.55)'][k],.02,()=>{c.moveTo(X*.34,Y*.34);c.quadraticCurveTo(X*.6-Y*.06,Y*.6+X*.06,X*.84,Y*.84)})}
 if(!k){hfill(c,'#a8246e',g=>{for(const [X,Y] of [[-.1,-.5],[.06,-.58],[.2,-.46],[-.02,-.36],[.14,-.32]]){g.moveTo(X*s+.014,Y*s);g.arc(X*s,Y*s,.014,0,7)}});for(let i=0;i<8;i++){const a=-1.15+(i-3.5)*.25,l=s*(.78+.16*(i%3)),X=Math.cos(a)*l,Y=Math.sin(a)*l;pen(c,'#ffe9f5',.024,()=>{c.moveTo(0,0);c.quadraticCurveTo(X*.25+.04,Y*.75,X,Y)});hfill(c,'#6a1a4a',g=>g.ellipse(X,Y,.03,.022,a,0,7))}}
 if(k===1){hfill(c,'#e07a06',g=>g.arc(0,0,s*.2,0,7));hfill(c,'#fff08a',g=>g.arc(-s*.05,-s*.06,s*.1,0,7))}
 if(k===2){hfill(c,'#faf6ff',g=>g.ellipse(0,s*.32,s*.24,s*.28,0,0,7));pen(c,'#36127e',.02,()=>{for(const X of [-.3,-.1,.1,.3]){c.moveTo(X*s*.4,s*.18);c.quadraticCurveTo(X*s,s*.5,X*s*1.5,s*.8)}});hfill(c,'#ffc22e',g=>g.arc(0,s*.05,s*.13,0,7))}};
// 화관: [꽃, 자리 t(-1~1), 위아래, 크기, 각도] 뒤에 있는 것부터
const CR=[[3,-1.0,-.03,.3,-1.3],[3,-.66,.14,.27,-2.7],[3,-.42,-.19,.3,-.3],[3,.02,.17,.24,2.8],[3,.5,-.2,.32,.3],[3,.74,.16,.28,2.3],[3,.96,.04,.27,1.95],[1,-.16,-.13,.23,.6],[2,-.98,.06,.19,-.35],[0,.98,.0,.2,.7],[0,-.44,-.02,.28,-.3],[1,-.74,.0,.27,.16],[2,-.08,.06,.25,-.1],[0,.3,-.02,.33,.12],[1,.72,.05,.25,.85]],CX=t=>.08+t*.92,CY=t=>-.67-.17*t*t;
const band=(c,q,w,f)=>pen(c,q,w,()=>{for(let i=0;i<=24;i++){const t=-1+i/12;c[i?'lineTo':'moveTo'](CX(t),CY(t)+f(i))}});
const each=(c,f)=>{for(const [k,t,o,s,a] of CR){c.save();c.translate(CX(t),CY(t)+o);c.rotate(a);f(k,s);c.restore()}};
const wreath=(c,m)=>{c.strokeStyle=c.fillStyle=m?D:LT;each(c,(k,s)=>{c.lineWidth=m?.1:.23;c.beginPath();shape(c,k,s);c.stroke();c.fill()})};
const crown=()=>pic('C',[-1.3,-1.42,2.78,1.34],c=>{wreath(c,1);band(c,'#6b4a2a',.07,i=>Math.sin(i*1.2)*.06);band(c,'#9a8a48',.05,i=>Math.sin(i*1.2+2)*.06);each(c,(k,s)=>bloom(c,k,s))});
/* 귀: 휜 정도 B 를 12장으로 나눠 굽는다. 뿌리가 (0,0), 위로 뻗음, B 가 크면 가운데서 접힌다 */
const earL=B=>{const n=14,L=1.5,P=[];let X=0,Y=0;for(let i=0;i<=n;i++){const t=i/n,a=B*2.3*sm((t-.24)/.5);P.push([X,Y,a,.285*Math.pow(Math.sin(PI*Math.min(1,.13+t*.87)),.62)*(1-.16*t)]);X+=Math.sin(a)*L/n;Y-=Math.cos(a)*L/n}return P};
const earP=(P,k,a,b)=>g=>{const Q=[];for(const s of [-1,1])for(let i=s<0?a:b;s<0?i<=b:i>=a;i-=s){const [X,Y,q,w]=P[i],v=w*k*s*(b<14?Math.min(1,(b-i+.35)/3):1);Q.push([X+Math.cos(q)*v,Y+Math.sin(q)*v])}const M=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];g.moveTo(...M(Q[0],Q[Q.length-1]));Q.forEach((p,i)=>g.quadraticCurveTo(...p,...M(p,Q[(i+1)%Q.length])));g.closePath()};
const ear=(m,B)=>{const i=Math.round(clamp((B+.7)/.17,0,11)),k='bunnye'+i+'_'+m;if(A.SP[k])return A.SP[k];const P=earL(i*.17-.7),F=earP(P,1,0,14),e=P[14],z=m?.08:.15,B4=(j,f)=>{const Q=P.flatMap(q=>[q[j]+f(q[2])*q[3],q[j]-f(q[2])*q[3]]);return[Math.min(...Q)-z,Math.max(...Q)+z]},[x0,x1]=B4(0,Math.cos),[y0,y1]=B4(1,Math.sin);return part('e'+i+'_',[x0,y0,x1-x0,y1-y0+.1],F,c=>{
 hfill(c,lgr(c,0,0,e[0],e[1],'#d9a268','#f0c792','#dda467','#8a4c26'),F);inside(c,F,()=>furs(c,64,31+i,['rgba(255,244,220,.7)','rgba(120,62,30,.4)'],(r,t)=>{const p=P[1+Math.floor(t*12)],s=r()<.5?-1:1,w=p[3]*(.66+r()*.3);return[p[0]+Math.cos(p[2])*w*s,p[1]+Math.sin(p[2])*w*s,p[2]-1.571+s*(.1+r()*.2),.2+r()*.08,.014,r()<(s>0?.3:.7)?0:1]}));
 const I=earP(P,.6,1,12);hfill(c,lgr(c,0,-.1,P[10][0],P[10][1],'#c25a68','#f3969d','#ffc9c0'),I);inside(c,I,()=>{pen(c,'rgba(146,44,58,.5)',.13,earP(P,.64,1,12));pen(c,'rgba(255,230,222,.65)',.06,()=>P.slice(3,11).forEach((p,j)=>c[j?'lineTo':'moveTo'](p[0]-Math.cos(p[2])*.04,p[1])))});
 furs(c,18,9,['#fff8ea','#efc994'],(r,t)=>[-.17+t*.35,-.14-r()*.12,-1.95+t*.8,.4+r()*.16,.024,r()<.65?0:1])})(m)};
/* 머리: 이마는 좁고 볼에서 가장 넓은 달걀꼴, 볼 끝에 볼털 */
const HD=F('M.06-1.05C.5-1.05.82-.8.95-.38Q1.03-.14 1.04.02 1.05.1 1.11.15 1.05.19.98.19.98.27 1.01.32.92.35.84.33C.62.56.34.6.07.6-.22.6-.5.56-.72.33Q-.8.35-.89.32-.86.27-.86.19-.93.19-.99.15-.93.1-.92.02-.91-.14-.83-.38C-.7-.8-.38-1.05.06-1.05Z');
const head=m=>pic('H'+m,m?[-1.13,-1.2,2.4,1.94]:[-1.42,-1.52,3.02,2.28],c=>{line(c,m,HD);if(!m)return wreath(c,0);hfill(c,rgr(c,-.28,-.66,.05,.06,-.2,1.16,'#fff2d4','#f6d09a','#dfa667','#a9693a'),HD);inside(c,HD,()=>{
 furs(c,120,5,['rgba(255,249,232,.62)','rgba(142,80,38,.38)'],(r,t)=>{const s=t<.5?-1:1,v=(t%.5)*2,a=s<0?PI+.95-v*1.9:-.95+v*1.9,d=.5+Math.sqrt(r())*.46;return[.06+Math.cos(a)*d,-.2+Math.sin(a)*d*.86,(s<0?PI:0)+s*(.95-.5*v+(r()-.5)*.3),.17+r()*.1,.016,s<0?(r()<.62?0:1):r()<.62?1:0]});
 hfill(c,rgr(c,.1,.42,.05,.1,.36,.7,'rgba(255,250,236,1)','rgba(255,246,226,.8)','rgba(255,242,216,0)'),g=>g.ellipse(.1,.36,.7,.4,0,0,7));
 band(c,'rgba(96,44,20,.4)',.2,()=>.17);
 hfill(c,'rgba(110,48,30,.26)',g=>{g.arc(-.14,-.44,1.16,0,7);g.rect(1.5,-1.5,-3,3)});pen(c,'rgba(255,214,170,.5)',.06,()=>c.arc(.06,-.24,.93,.5,1.1))})});
/* 몸통: 솜꼬리, 솟은 등, 넓적다리, 크림색 가슴 털 */
const TL=g=>{for(let i=0;i<=11;i++){const a=i/11*6.2832,b=a-.2856,X=-.96,Y=-.08;if(i)g.quadraticCurveTo(X+Math.cos(b)*.47,Y+Math.sin(b)*.45,X+Math.cos(a)*.34,Y+Math.sin(a)*.33);else g.moveTo(X+.34,Y)}g.closePath()};
const BD=F('M.3-.5C-.3-.78-1.0-.46-1.02.1-1.02.5-.7.6-.3.58Q.3.62.54.42C.78.1.72-.34.3-.5Z');
const body=m=>pic('B'+m,[-1.56,-.82,2.52,1.58],c=>{line(c,m,TL);if(m){hfill(c,rgr(c,-1.08,-.24,.02,-.96,-.08,.44,'#ffffff','#fff6e6','#e6c49c'),TL);furs(c,40,23,['#ffffff','rgba(184,126,76,.5)'],(r,t)=>{const a=t*6.283,d=.08+r()*.26;return[-.96+Math.cos(a)*d,-.08+Math.sin(a)*d,a+.5,.15,.018,Math.sin(a+.7)<.1?0:1]})}line(c,m,BD);if(!m)return;hfill(c,rgr(c,-.5,-.4,.05,-.2,.06,1.05,'#fbe0b2','#e6b577','#c4854d','#8f5429'),BD);inside(c,BD,()=>{furs(c,64,17,['rgba(255,245,220,.62)','rgba(120,62,28,.4)'],(r,t)=>{const a=-3+t*2.2,d=.42+r()*.42;return[-.2+Math.cos(a)*d,.06+Math.sin(a)*d*.82,a-1.35+(r()-.5)*.25,.17+r()*.1,.016,r()<.66-t*.3?0:1]});
 hfill(c,lgr(c,0,-.3,0,.6,'#fffaf0','#ffeed2','#e6c092'),F('M.1-.6L-.04-.2.05-.18-.06.06.05.07-.02.32.12.3Q.3.7.8.4L.8-.6'));
 hfill(c,rgr(c,-.62,.0,.03,-.5,.2,.5,'#f7d29c','#dfa869','#b87842'),g=>g.ellipse(-.5,.24,.44,.4,-.2,0,7));pen(c,'rgba(84,38,16,.62)',.05,()=>c.ellipse(-.5,.24,.44,.4,-.2,-2.2,.9));furs(c,30,8,['rgba(255,245,220,.55)','rgba(120,62,28,.34)'],(r,t)=>[-.84+t*.62,-.02+r()*.5,1.2-t*.5+(r()-.5)*.3,.16+r()*.08,.015,r()<.8-t*.6?0:1])})});
const FT=F('M-.35.1C-.46-.1-.28-.25-.06-.2Q.1-.14.25-.17.41-.21.43-.1.56-.09.54.03.57.18.4.19.1.23-.2.2-.33.2-.35.1Z'),TO=F('M.43-.1Q.36-.09.28-.05M.54.03Q.45.03.34.05');
const foot=(m,k)=>pic('F'+m*k+m,[-.57,-.4,1.3,.77],c=>{line(c,m,FT);if(!m)return;hfill(c,lgr(c,-.4,.12,.36,-.06,'#c58549','#ecbf84','#fff3dc'),FT);furs(c,15,6,['rgba(255,245,220,.6)','rgba(110,54,24,.5)'],(r,t)=>[-.34+t*.46,-.13+r()*.26,.1+r()*.4,.17,.015,r()<.5?0:1]);pen(c,'rgba(84,40,18,.8)',.04,TO);if(k==1){c.globalCompositeOperation='destination-out';hfill(c,rgr(c,-.2,-.24,.06,-.2,-.24,.3,'#000','rgba(0,0,0,0)'),g=>g.rect(-.57,-.4,1,.6))}if(k>1)hfill(c,lgr(c,0,-.1,0,.14,'#ffb3b4','#e8707f'),g=>{for(const q of [[0,.02,.2,.09],[.34,-.11,.05,.034],[.445,-.03,.05,.036],[.43,.1,.055,.04]]){g.moveTo(q[0]+q[2],q[1]);g.ellipse(...q,0,0,7)}})});
const PW=F('M-.11-.34C-.12-.06-.2.05-.19.17Q-.18.3-.065.27 0 .32.065.27.18.3.19.16C.2.05.12-.06.11-.34Z');
const paws=m=>pic('P'+m,[-.56,-.55,1.12,1.03],c=>{for(const X of [-.19,.18]){c.save();c.translate(X,X>0?-.03:0);line(c,m,PW);if(m){hfill(c,lgr(c,-.1,-.24,.04,.28,'#f0c78e','#ffe6c0','#fffaf0'),PW);pen(c,'rgba(84,40,18,.75)',.036,F('M-.065.27L-.06.17M.065.27L.06.17'))}c.restore()}if(m){c.globalCompositeOperation='destination-out';hfill(c,lgr(c,0,-.4,0,.02,'#000','#000','rgba(0,0,0,0)'),g=>g.rect(-.6,-.6,1.2,.7))}});
/* 얼굴: 눈가 밝은 털·주둥이·코·앞니·수염·볼 */
const face=()=>pic('V',[-1.2,-.46,2.4,1.08],c=>{for(const s of [-1,1]){hfill(c,rgr(c,s*.42,-.06,.1,s*.42,-.06,.36,'rgba(255,248,230,.95)','rgba(255,242,216,.6)','rgba(255,238,208,0)'),g=>g.ellipse(s*.42,-.06,.32,.36,0,0,7));hfill(c,'rgba(255,104,112,.5)',g=>g.ellipse(s*.72,.17,.14,.085,0,0,7))}
 for(const s of [-1,1]){const W=g=>{for(const [y,e] of [[.25,.14],[.33,.36]]){g.moveTo(s*.4,y);g.quadraticCurveTo(s*.76,(y+e)/2-.05,s*1.14,e)}};pen(c,'rgba(120,66,34,.5)',.04,W);pen(c,'#fffaf0',.026,W)}
 c.fillStyle='#fffef8';c.strokeStyle=D;c.lineWidth=.036;c.beginPath();for(const X of [-.12,.005]){c.moveTo(X,.34);c.lineTo(X+.005,.53);c.quadraticCurveTo(X+.057,.56,X+.11,.53);c.lineTo(X+.115,.34)}c.fill();c.stroke();
 hfill(c,lgr(c,0,.1,0,.46,'#ffffff','#fff2da'),g=>{g.ellipse(-.15,.27,.2,.15,.12,0,7);g.closePath();g.moveTo(.35,.27);g.ellipse(.15,.27,.2,.15,-.12,0,7)});
 pen(c,'rgba(84,38,18,.9)',.05,()=>{c.moveTo(0,.18);c.lineTo(0,.31);c.moveTo(-.22,.34);c.quadraticCurveTo(-.09,.43,0,.31);c.quadraticCurveTo(.09,.43,.22,.34)});
 hfill(c,D,F('M-.16.08Q0-.01.16.08.12.22 0 .26-.12.22-.16.08'));hfill(c,lgr(c,0,.04,0,.23,'#ff9fae','#d94a6a'),F('M-.125.09Q0 .02.125.09.09.19 0 .225-.09.19-.125.09'));hfill(c,'rgba(255,236,240,.95)',g=>g.ellipse(-.03,.095,.045,.02,0,0,7))});
/* 뛰는 단계 u: 0~.74 공중, 나머지는 바닥에 눌림. 귀·화관·꼬리는 용수철로 늦게 따라온다 */
let lt=0,u=0,ea=0,ev=0,eb=0,bv=0,cr=0,cv=0;
const draw=(r,T)=>{const x=A.x,G=A.G,mv=A.V.mv,f=hside(),hx=Math.abs(G.hx),dt=clamp(T-lt,0,.05);lt=T;
 if(mv>.08||u>0){u+=dt*3.3;if(u>=1)u=mv>.08?u-1:0}
 const air=u>0&&u<.74,q=u/.74,h=air?4*q*(1-q):0,vy=air?1-2*q:u?-Math.cos(PI*(u-.74)/.26):0,sq=u>=.74?Math.sin(PI*(u-.74)/.26):0,go=Math.max(mv,h);
 const ta=air?-(.62+.5*vy)*go:-.1*mv+.3*sq,tb=air?.5+.62*vy:.1-.75*sq; // 귀가 갈 곳: 오를 땐 뒤로, 내려앉으면 앞으로
 for(let i=0,d=dt/2;i<2;i++){ev+=((ta-ea)*210-ev*15)*d;ea+=ev*d;bv+=((tb*go-eb)*170-bv*13)*d;eb+=bv*d;cv+=((-sq*.09+h*.05-cr)*300-cv*16)*d;cr+=cv*d}
 const tw=mv<.1&&T%2.9<.24?Math.sin((T%2.9)/.24*PI):0,br=1+Math.sin(T*2.6)*.018*(1-go),ln=go*(.45+.55*hx),pit=-vy*.26*ln;
 x.fillStyle='rgba(0,0,0,.34)';x.beginPath();x.ellipse(0,r*1.18,r*(.86-h*.24),r*(.2-h*.05),0,0,7);x.fill();
 x.save();x.translate(0,r*1.08-h*.52*r);x.scale(f*(1+.1*sq*go-.05*Math.abs(vy)*go),(1-.14*sq*go+.07*Math.abs(vy)*go)*br);x.translate(0,-r*1.08);x.rotate(pit);
 const at=(X,Y,a,p,sx)=>{x.save();x.translate(X*r,Y*r);x.rotate(a);if(sx)x.scale(sx,1);const b=p.b;x.drawImage(p,b[0]*r,b[1]*r,b[2]*r,b[3]*r);x.restore()};
 const ex=clamp(G.hx*f,-.2,1)*.24,ey=G.hy*.13,k=u?sm((vy+.55)/1.3):0,hX=.12*ln; // k 1 = 막 차고 오름, 0 = 내려앉음
 const fX=(.08-.6*k)*ln,fY=-.2*ln*k,fA=(1.75*k-.22)*ln,pX=(.5-.06*k-.2*sq)*ln,pY=-(.02+.34*k)*ln,pA=-(.3+1.1*k)*ln;
 for(let m=0;m<2;m++){
  at(.0-.24*ln,.54-.22*ln,.1*ln,body(m),1+.06*ln);
  at(-.46+fX,1.04+fY,fA,foot(m,k>.3?2:ln<.3));
  at(.42+fX*1.15-.3*ln*k,1.08+fY*.8,fA*.92,foot(m,k>.3?2:0));
  at(.16+pX,.78+pY,pA,paws(m));
  at(-.3+hX,-.86+cr,-.2+ea*.95,ear(m,-eb*.9-.02));at(.42+hX,-.86+cr*.8,.24+ea+tw*.3,ear(m,(go<.24?.78*(1-go*4):0)-eb*.9+tw*.2));
  at(hX,0,0,head(m))}
 at(ex*.12+hX,cr*.8,0,crown());
 const sn=mv<.1&&T%1.7<.7?Math.sin(T*26)*.018:0;at(ex+hX,ey+sn,0,face()); // 가만히 서면 코를 벌름벌름
 lumiEyes(r,(ex+hX)*r,ey*r,'#26100a',.17,.25,.4);x.restore()};
// 지나온 자리: 화관에서 떨어진 꽃잎이 팔랑이며 내려앉는다
const petal=k=>pic('p'+k,[-.42,-.42,.84,.84],c=>{const q=[['#f27fc0','#ffd0e8'],['#ffd21f','#fff6a8'],['#ffa6d6','#ffe6f3'],['#8a5ae6','#cdb8ff']][k],F=g=>A.PETAL(g,.31);pen(c,D,.1,F);hfill(c,q[0],F);pen(c,q[1],.05,()=>{c.moveTo(0,.18);c.lineTo(0,-.12)})});
queueMicrotask(()=>{if(!A.G)return;const x=A.x;x.save();x.translate(-999,0);draw(12*A.RES,0);x.restore()}); // 시작을 누른 바로 뒤 미리 굽는다(첫 장이 안 멈칫하게)
return{draw,tail(X,Y,a,n,r,T){if(n%2)return;const x=A.x,h=Math.abs(Math.sin(n*12.9898)*43758.5453)%1,p=petal((n>>1)%4),z=r*(.8+.34*h);x.globalAlpha=Math.min(1,a*2.2);x.translate(X+(h-.5)*r*1.2,Y+r*(.95-a*1.3+h*.35));x.rotate(h*6+T*(h-.5)*5);x.scale(z,z*(.42+.58*Math.abs(Math.sin(T*2.6+n))));x.drawImage(p,-.42,-.42,.84,.84)}}};
