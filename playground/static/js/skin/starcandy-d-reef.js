/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 '바다 친구들'(2027-08-09)
// 길: 한 글자가 한 좌표(앞 점에서 옮긴 만큼). | 다음 그림 / 조각 ; 관 굵기(비면 앞과 같이)
// 칠: 자리#색@멈춤. 빛: h볼록 s윤기 a그늘 l밝기 r되비침 n살결 b그림자 w테
(window.NRS=window.NRS||{})['starcandy-d-reef']=A=>{
const {COL,seeded,hx}=A,{PI:P,cos,sin,atan2,hypot,max,min,sqrt,abs}=Math,cl=x=>max(0,min(1,x)),V=[];// V 0·1 빛, 2~ 동물
let c,q,Z,K,B,wp,tw;// 그림판 난수 반지름 그늘 되비침 휘기 굵기
const E=(s,f)=>(s.split?s.split('|'):[s]).map(f),N=s=>(s.match(/-?[\d.]+/g)||[]).map(v=>v/100),
D=s=>{const p=[0,0];return s.map?s:[...s].map((h,i)=>{h=h.charCodeAt()-79;return p[i%2]+=h*abs(h)/2500}).slice(2)},
F=f=>{const [n,...k]=f.split('#'),a=N(n);if(!k[1])return f;const g=a[3]==null?c.createRadialGradient(a[0],a[1],0,...a):c.createLinearGradient(...a);k.map((v,i)=>{const [h,p]=v.split('@');g.addColorStop(p?p/100:i/(k.length-1),'#'+h)});return g},
at=(...v)=>A.at(c,...v),ov=(x,y,a,b,t,f)=>A.oval(c,x,y,a,b,t,F(f)),dot=(x,y,r,f)=>ov(x,y,r,r,0,f),
// 길 모으기, 각진 길(b)
jn=a=>{const p=new Path2D;p.b=a.flatMap(v=>(p.addPath(v),v.b));return p},
pg=b=>{const p=new Path2D;p.b=b;for(let i=0;i<b.length;)p.lineTo(b[i++],b[i++]);p.closePath();return p},
// 점을 지나는 길. o=1 열린 줄
S=(s,o)=>{if(s.addPath)return s;if(s.includes('/'))return jn(s.split('/').map(v=>S(v)));if(s.includes(';'))return tb(...s.split(';'));
 let a=D(s);if(wp)a=a.flatMap((v,i)=>i%2?[]:wp(v,a[i+1]));const p=new Path2D,n=a.length/2,X=i=>{i=o?max(0,min(n-1,i)):(i+n)%n;return [a[i*2],a[i*2+1]]};p.b=a;p.moveTo(...a);
 for(let i=0;i<n-(o||0);i++){const [u,v,w,z]=[-1,0,1,2].map(k=>X(i+k)),b=(p,a,b,k)=>p.map((v,j)=>v+(b[j]-a[j])/k);p.bezierCurveTo(...b(v,u,w,6),...b(w,v,z,-6),...w)}if(!o)p.closePath();return p},
ln=(s,w,k=K)=>{c.lineCap=c.lineJoin='round';c.lineWidth=w;c.strokeStyle=k;E(s,v=>c.stroke(S(v,1)))},
// 번진 칠
so=(s,f,b)=>{const t=c.getTransform();c.save();c.shadowColor=f;c.shadowBlur=b*Z;c.shadowOffsetX=4e3;t.e-=4e3;c.setTransform(t);c.fill(S(s));c.restore()},
// 고무막 부풀리기
inf=(M,w)=>{const J=M.length,U=new Float32Array(J),L=[],a=w+1>>1;let n=50,i;for(i=w;i<J-w;i++)if(M[i])L.push(i);if(w>20&&J>w*20){n=7;const m=new Uint8Array(a*(J/w+1>>1));for(i=0;i<m.length;i++)m[i]=M[(i/a|0)*2*w+i%a*2];const [v]=inf(m,a);for(i of L)U[i]=v[(i/w>>1)*a+(i%w>>1)]*4}
 for(;n-->0;)for(i of L)U[i]+=1.5*((U[i-1]+U[i+1]+U[i-w]+U[i+w])/4+1-U[i]);return [U,L]},
// 부푼 높이로 빛 얹기(e 돋을무늬)
lit=(p,m,e)=>{const o=c,s=c.canvas.width,t=c.getTransform();let i,l=s,u=s,r=0,d=0,x,y,z,G;
 p.b.map((v,i)=>{if(i%2){x=t.a*z+t.c*v+t.e;y=t.b*z+t.d*v+t.f;l=min(l,x);r=max(r,x);u=min(u,y);d=max(d,y)}z=v});
 x=s*.03+2;l=max(0,l-x);u=max(0,u-x);r=min(s,r+x)-l;d=min(s,d+x)-u;if(min(r,d)<4)return;
 const k=(e?1.5:1)*min(.5,100/max(r,d)),w=r*k|0,h=d*k|0,J=w*h,M=new Uint8Array(J),
 px=(i,f)=>{c=V[i]=V[i]||document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.resetTransform();c.clearRect(0,0,w,h);c.fillStyle='#888';if(i)c.fillRect(0,0,w,h);c.setTransform(t.a*k,t.b*k,t.c*k,t.d*k,(t.e-l)*k,(t.f-u)*k);c.lineWidth=2/k/hypot(t.a,t.b);f(p);const d=c.getImageData(0,0,w,h);c=o;return d},
 I=px(0,()=>{c.fill(p);c.stroke(p)}),O=I.data,C=hx(K),D=hx(B);
 for(i=0;i<J;i++)M[i]=O[i*4+3]>99;const [H,L]=inf(M,w);if(e)G=px(1,e).data;O.fill(0);
 for(i of L)H[i]=sqrt(H[i])*m.h+s*k*((G?(G[i*4]/136-1)*.03:0)+(m.n?(A.fbm((i%w/k+l)/s*14,(i/w/k+u)/s*14,2,3)-.5)*m.n*.1:0));
 for(i of L){let o=i*4,x=(H[i-1]-H[i+1])/2,y=(H[i-w]-H[i+w])/2,z=1/sqrt(x*x+y*y+1),u,v,g,a,j;x*=z;y*=z;a=z*.63-x*.45-y*.63;u=cl((.66-a)/1.15);u*=sqrt(sqrt(u))*m.a;v=max(0,x*.4+y*.72)*(1-z)*m.r;g=cl((a-.72)/.28);a=z*.905-x*.25-y*.342;g=1-(1-g*g*m.l)*(a>.9?1-min(1,a**70*m.s):1);a=1-(1-u)*(1-v)*(1-g);
  for(j=0;j<3;j++)O[o+j]=((C[j]*u*(1-v)+D[j]*v)*(1-g)+253*g)/a;O[o+3]=a*255}
 V[0].putImageData(I,0,0);c.save();c.clip(p);c.resetTransform();c.drawImage(V[0].canvas,0,0,w,h,l,u,w/k,h/k);c.restore()},
// 한 덩이. g 무늬
put=(s,f,o='',g,e)=>{const m={h:.7,s:.8,a:.8,l:.3,r:.55,n:0,b:.1,w:.007};o.replace(/(\D)([\d.]+)/g,(_,k,v)=>m[k]=v/100);E(s,v=>{const p=S(v);c.save();c.shadowColor='#0007';c.shadowBlur=m.b*Z;c.shadowOffsetY=m.b*Z*.3;c.fillStyle=F(f);c.fill(p);c.shadowColor='#0000';c.lineJoin='round';c.lineWidth=m.w*2;c.strokeStyle=K+'c0';c.stroke(p);c.fill(p);if(g){c.clip(p);g(p)}c.restore();lit(p,m,e)})},
// 관. p.m = [x,y,방향,반지름]들
tb=(s,w)=>{const a=D(s),M=a.length/2-1,m=[],L=[],R=[];w=tw=w?N(w):tw;for(let i=0;i<=M*18;i++){const u=min(i/18,M-.001),j=u|0,t=u-j,f=o=>{const [A,B,C,D]=[-1,0,1,2].map(k=>a[max(0,min(M,j+k))*2+o]);return B+((C-A)*t+(2*A-5*B+4*C-D)*t*t+(3*B-A-3*C+D)*t*t*t)/2};m.push([f(0),f(1),0,w[j]+(w[j+1]-w[j])*t])}
 m.map((v,i)=>{const [x,y,,r]=v,b=m[i+1]||v,d=m[i-1]||v,a=v[2]=atan2(b[1]-d[1],b[0]-d[0]),g=u=>[x+cos(u)*r,y+sin(u)*r];if(b==v||d==v)for(let j=0;j<17;j++)L.push(...g(a+(b==v?j-8:j+8)*P/16));else{L.push(...g(a-P/2));R.unshift(...g(a+P/2))}});const p=pg(L.concat(R));p.m=m;return p},
al=(p,f)=>p.m.map(([x,y,a,r],i)=>at(x,y,1,a,()=>f(r,i))),
// 지느러미: r=(x y 각 각 수)
fin=(s,f,r,o='')=>put(s,f,'h18s15a55b7'+o,()=>{const [x,y,a,b,n]=N(r);for(let i=0;i<=n;i+=.01){const t=a+(b-a)*i/n,u=cos(t),v=sin(t),k=(i/n-.5)*.18;for(const d of [0,1])ln([x+d*.01,y,x+u*.45-v*k+d*.01,y+v*.45+u*k,x+u*.9-v*k*3+d*.01,y+v*.9+u*k*3],.012-d*.005,d?'#fff6':K+70)}}),
eye=(x,y,r,k,o)=>at(x,y,r,0,()=>{dot(0,0,1.22,`0 0 122${K}@70${K}00`);dot(0,0,1,'0 0 100'+k+K);dot(0,0,o,'#001');c.beginPath();c.arc(0,0,1,P,0);c.quadraticCurveTo(0,-.75,-1,0);c.fillStyle='#0005';c.fill();dot(-.3,-.34,.2,'#fff')}),
orb=f=>at(0,0,1/Z,0,()=>A.orb(c,Z*.97,.34,f));
const U=[()=>{
 // 새우
 K='#3c478a';B='#dfe8ff';const w='-50-60 30 60#fff#fed@55#ebb',R='#d33';
 for(const [w,k] of [[.045,K+80],[.026,'#fff']])ln(')6MJ:9[7g>lEj[|(8TJ:cDj_hfei_',w,k);put('OEOOYeAa[a;4 4 3 1/=ENOVf>aZb;/6EJOHf>_Ub;/0EROCd>[Kb;',w,'b5');
 for(const a of [-2.35,-1.2,-1.95,-1.55])at(.1,.52,1,a,()=>put('EYOOB:V8^B^]VeBd','0-42 0 0#d33#d33@30#fff@42#eef','h45',()=>ln('OOOOO0',.015,K+60)));
 put('C4MJgVdc[gBf<b?[;24 25 22 19 15 11 8',w,'s100',p=>al(p,(r,i)=>i>28&&i%26==10&&ln([.02,-r*1.1,-.05,0,.02,r*1.1],.1,R)),p=>al(p,(r,i)=>i>28&&i%14==0&&ln([.05,-r,-.04,0,.03,r],.035,'#222')));
 put('#,?TLOdaaTa>g?gMaaGdAc:]8L<C@?A?89',w,'h62s100',()=>ln('>(LJAfSf^f',.12,R));
 at(-.56,-.27,1.4,0,()=>{dot(0,0,.075,'-2-3 9#347#112');dot(-.025,-.028,.022,'#fff')})
},()=>{
 // 소라게
 const k='#fb9#f85#b42',leg='-40 20 30 90'+k,claw=()=>{put('Y<OR_AY:A:LKCbEaEa','0-60 10-10#fed'+k,'b5');put('OhOT<CC:V8Z:^9RLYcVa]^]aIe','-20-50 20 20#fed'+k,'n5')};
 K='#7a2418';B='#c8f6ff';put('[tQKfYdaZa;7 7 5 2/bqLMiYe_]a;',leg);K='#1c4a78';
 at(.14,-.1,.94,.62,()=>{for(const [y,b,h,n] of [[.16,.62,.42,3],[-.24,.44,.24,2.5],[-.47,.29,.17,2],[-.62,.17,.11,1.5],[-.73,.08,.09,1]])at(0,y,1,0,()=>{c.scale(b*2,h*2);put('1,OJmCm[boCo.f-8C.','-50 0 50 0#fff#eff#bde','h85s90',()=>{for(let i=-n;i<=n;i++){const u=(i+.4+q()*.2)/n*1.5,x=sin(u);ln([sin(min(1.57,u+.18))*.4,-.6,x*.52+.03,-.2,x*.52+.02,.2,x*.45,.6],.4/n*cos(u*.9)+.01,'#4ae')}})})});
 at(-.27,.3,1,-.5,()=>{put('4CJMa9gDea]f>e8[7@','-30-30 30 30#fff#fed#dba','h60');ov(.04,-.01,.21,.2,0,'-2-4 30#523#854@50#dba')});
 K='#7a2418';put('6qJM7A9]Ab;7 7 5 2/7rJT8V<aGa;',leg);ln('4iJT<<8C<_|7iJT]9d@b]',.014,'#b42');
 put('1lORD<E=;4 3 3/8lJRT<T<;',leg);for(const x of [-.45,-.2]){dot(x,.01,.062,'#112');dot(x-.02,-.01,.02,'#fff')}
 put('.mSJX>aA_[XbGb>]<A','-40 20-10 60'+k,'h60n5');
 put('<rRJbYY];7 7 7',leg);at(.03,.7,.5,.62,claw);put('0rIJ?[Q];8 8 8',leg);at(-.42,.66,.7,-.62,claw)
},()=>{
 // 불가사리
 orb((x,y,z,d,Q)=>{const k=.9+.09*sin(y*13+x*4+A.fbm(x*3,y*3,1,2)*8)+.22*(A.fbm(x*22,y*22,4,2)-.5)-(x+y)*.12-.2*d*d;Q[0]=262*k;Q[1]=222*k;Q[2]=142*k});
 K='#8a4a08';B='#ffe9a0';const s=[],D=[.1,-.16,.14,-.1,.16],v=(i,r,o)=>{const a=i*P*.4-1.45+o+D[i]*r*r;return [cos(a)*r,sin(a)*r]},
 dots=f=>{q=seeded('st');for(let i=0;i<5;i++)for(let j=0;j<12;j++)for(const o of [0,-.62,.62,-1.15,1.15]){const r=.07+j*.062;dot(...v(i,r,(o*.15*(1.02-r)**1.1+(q()-.5)*.02)/r),(o?.0165:.026)*(1.25-r*.7)*(.75+q()*.5),f||(abs(o)>1?'#fd8':'#fec'))}};
 for(let i=0;i<5;i++)for(let j=-14;j<16;j++){const o=j*.0419;s.push(...v(i,.27+.55*(1+D[i]*.3)*(1-sqrt(o*o+.003)/.633)**1.55,o))}
 put(s,'-12-16 100#fd6#fa2@40#d71@75#b51','h90s90n3b16',()=>dots(),()=>dots('#fff'))
},()=>{
 // 흰동가리
 const T=(n,h,k)=>{K='#04553e';B='#b8ffe0';put(jn([...Array(n)].map((_,i)=>{const u=(i+.5+(q()-.5)*.6)/n*2-1,x=u*.88,t=1-h*(.7+q()*.45)*(1.05-u*u*.5),w=(q()-.5)*.3;tw=[.06,.05,.042,.052];return tb([x*.8,1.02,x*.9,.86,x-w*.6,(t+.95)/2,x+w*.5,t])})),`0 ${95-h*100} 0 100`+k)},
 M=(s,r)=>fin(s,'-20-50 30 50#fc5#f82#e51',r);
 T(6,.66,'#8eb#397@50#144');T(7,.56,'#dfd#6d9#297@50#154');K='#8a3408';B='#ffd9a0';
 at(0,-.1,1.02,.05,()=>{M('qAMMa>bA_^WdGe?]<@=@','40 0-50 50 9');M('44JJ[:bAbY[[_AaL_aWbAa0B','0 30-210-80 12');
  M('[hQT]db]aAW<E:','16 0 70 140 7');M('2jLTOd]baH]<X<','-20 20 120 200 5');
  put('%TIO]<c<h@hJh]db^XU_J_?[:a6^6T6@<=','-20-40 5 42#f93#f71@45#e61@80#d41','h75n.4',()=>{
   c.lineWidth=.026;c.strokeStyle='#310';c.fillStyle='#fff';E('0-GQOPYiTeEeCiMKbMKP^6X8J9C5LS|T-OQOPJh@e^eVjPJcQOOT5F8X8H7NR|o4PJOQJiVlPK_NSOQ3J4NS',s=>{c.stroke(s=S(s));c.fill(s)})});
  M('=XNM_EaFaTW[H^D]A[AE@CBB','-15 5-8 78 8');eye(-.52,-.08,.085,'#fa3#c51',.52);ln('%YLO[TZH',.012)});
 T(9,.3,'#efd#7ea#2a7@50#165')
},()=>{
 // 복어
 K='#7a2050';B='#ffe4f2';const f=(s,r)=>fin(s,'-20-40 40 50#fdc#fa8#e77',r),
 sp=(a,b)=>{for(let i=0;i<150;i++){const z=1-(i+.5)/75,r=sqrt(1-z*z),x=cos(i*2.4)*r,y=sin(i*2.4)*r;if(z>a&&z<=b&&(z<.4||hypot(x+.2,y+.05)>.62))at(.02+x*.54,.05+y*.54,1,atan2(y-z*.2,x-z*.15)+P/2,()=>{A.poly(c,[[-.024,0],[0,-.17*(1.02-z*.6)],[.024,0]],y<.1?'#ebc':'#fee');c.lineWidth=.008;c.strokeStyle=K+90;c.stroke()})}};
 f('oCJMe:cG[bTdHb:L:A','40 0-50 45 8');f('a-JQY:b?_[XcCc','20-30-160-50 6');f(',_TM<A<YFb]_dJ','-40 16 270 380 6');
 sp(-.25,.12);put('*ZMQ]5f7iBj]ff]iBj7f5[4B88','-10-53 6 63#e69#f8b@25#fbc@42#fee@54#fed','h95n1.2',()=>{for(let i=0;i<34;i++){const r=.2+sqrt(i/34)*.36,a=i*2.4;ov(cos(a)*r,-abs(sin(a))*r-.02,.03+q()*.03,.02+q()*.02,q(),'#a368')}});sp(.12,.93);
 for(const [x,y,r,s] of [[-.41,-.05,.115,.78],[.06,-.08,.15,1]])at(x,y,r*2,0,()=>{c.scale(s,1);put('(OFOe,p<qceq9q-b.<','0-50 0 50#f9b#fdd','h60b5w2');eye(0,0,.5,'#fd7#4a8',.5)});
 put('3dKKXD[J]WQZEZASEF','#fcc');put('4dQRTEZJYVTXDS|5eJSZSYKHVES','#ffe','h50b0');
 f('g[TQa?bW^aDb=]<C','26 16-50 60 7')
},()=>{
 // 해마
 const G=(s,f)=>{K='#04304a';B='#9fe0ff';put(s,f,'h60s30a60')};
 G('v~TcC3_4A4]7;6 7 6 5 1/p~RcY6A7[7EB;5 5 4 3 1/-~QcA4]5?4Y=;','50 0 60 100#4a8#156');G('?~QcX8E8W8C7;5 5 5 4 1','0 20 0 100#7d9#276');
 K='#8a4a06';B='#d8f0ff';const b='-45-60 35 50#fea#fc4@35#ea2@70#c71';
 at(0,.05,.95,0,()=>{fin('g9TKc?_aLdCa:ZB<','#fe99','14 0-70 55 9');
 const p=S('E*OMaJ^_JaAcDdSd[cXcCc<[>AJ=_C][H^BK;13 13.5 12.5 14.5 18.5 20 17 12.5 9.6 8 6.8 5.8 5 4.2 3.5 2.8 1.6'),I=(w,k,f=()=>0)=>al(p,(r,i)=>{if(i>24&&i%10==0){ln([.01,-r,-.012,-r*.3,-.012,r*.3,.01,r],w,k);f(r)}});
 put(p,b,'s100b14',()=>I(.012,'#a618'),()=>I(.02,'#222',r=>{for(const o of [-.86,-.42,.05,.5,.9])dot(-.03,r*o,.012+r*.05,'#fff')}));
 fin(']0QIaC]]K_?U@D','#feb9','8-35-60 70 6');
 put('B$MNFCXFXXUCYSVZXJJ]',b,'b5');
 put('%,SJNOVE]TbJbC_>bCbY^_Qb@_<[=F=B=K<TBP',b,'h72s100n1',()=>ln('%-UKZTYK',.01));eye(-.13,-.58,.072,'#fea#c82',.55)})
},()=>{
 // 문어
 K='#7a1c08';B='#ffc49a';let d=1;
 E('<YIO6H:<A9]<aYF_;11 10 8 6.4 4.8 3 1.4|dYROgCe<^:B:>WN_;|:aLJ5V8H<aUcaYV?;12 11 9 7 5 3 1.4|eaSJh[fEaaHc>XG?;|>cLO9c?e<a=BX>;13 12 10 7 5 1.6|bcLOddaeb^_?A@;|[dQR^gPfabaBE?;|DdMRAgYf?c<HS>;',(s,j)=>{const p=S(s);d=j==6?-1:-d;
  put(p,'-50-80 45 80#fa6#f73@35#d42@70#a31','n2',()=>al(p,(r,i)=>i%8==2&&ov((q()-.5)*.03,-d*r*.5,r*.3,r*.22,q(),'#fb85')));
  al(p,(r,i)=>{if(i>20&&i%6==2)for(const [a,k] of [[.42,K],[.3,'#fdc'],[.13,'#c74']])ov(0,d*r*.66,r*a,r*a*.85,0,k)})});
 put('?hQO<@D>Y<B<E7]8f>fQda]eFf@cYbEa<]','-10-50 95#fb7#f74@35#d42@75#a31','h80s100b16n2.5',()=>{for(let i=0;i<34;i++){const a=i*2.4,d=sqrt(i/34)*.4;ov(cos(a)*d*.9+.02,sin(a)*d-.44,.018+q()*.03,.014+q()*.022,q()*3,i%3?'#fc96':'#8214')}});
 for(const x of [-.215,.245])at(x,-.01,1,x/2,()=>{put('<VKPV?^C_O][T_B_<M','-4-6 20#fb7#e63#b31','s60');ov(0,.013,.1,.076,0,'0 1 10#fe9#fb2@50#a51@86'+K);ov(0,.018,.062,.022,0,'#100');ov(-.035,-.012,.022,.016,0,'#fff');ln('?OQOZD^M[Z',.018,'#b42')})
},()=>{
 // 해파리
 K='#5a3aa8';B='#ffd8ff';
 for(let i=0;i<26;i++){const u=(i+.5)/13-1,x=u*.58,w=(q()-.5)*.24,l=.34+q()*.5;ln([x,-.04+.06*sqrt(1-u*u),x*1.05+w*.4,l*.3+.1,x-w*.5,l*.65+.1,x+w,l+.12],.006+q()*.007,q()<.5?'#eefa':'#caf8')}
 // 입다리
 for(const [a,b,l,h] of [[-.16,.11,.74,0],[.17,.1,.66,2],[-.03,.12,.84,4],[.06,.09,.56,5.5]]){const e=(k,f,o)=>[...Array(35)].flatMap((_,i)=>{const u=abs(i-o)/34;return [a*(1+u*.5)+.07*sin(u*5+h)+b*(1-u*.92)*k*(.75+.4*sin(u*f+h*(1+k))),u*l+.05]});
  put([...e(-1,21,0),...e(1,19,34)],`0 0 0 ${l*100}#fefb#dcf8#c9f4`,'h50a40s60',()=>{for(const k of [-.6,-.2,.2,.6])ln(e(k,20,0),.008,k*k<.1?'#fff8':K+50)})}
 const p=D('(2JL_7e9k@l]ee_h');for(let i=0;i<17;i++){const u=1-i/8;p.push(u*.6,.1*sqrt(1-u*u)+(i%2?.035:-.02)-(u*u==1)*.06)}
 put(p,'-14-50 85#fffb#ecf9@30#b8e8@65#75da','h62a50s90r90',()=>{
  for(let i=-10;i<11;i++){const u=i/10;ln([u*.03,-.84,u*.34,-.68,u*.56,-.34,u*.6,.12],.007,i%2?'#fff5':'#fff3')}
  at(0,-.42,1,0,()=>{c.scale(1,.62);for(let i=0;i<4;i++)at(0,0,1,i*P/2+.12,()=>{const p=S('O@OO?AE=]@aM]^Ea');c.fillStyle='#f8d4';c.fill(p);c.lineWidth=.03;c.strokeStyle='#fce7';c.stroke(p)})});
  so('%bSL_9j]kUjHjA_e%c','#fefc',.035)})
},()=>{
 // 바다거북
 K='#2a3a1c';B='#ffd0f0';at(.05,.05,.95,-.5,()=>{
  put('72JL>>:B<[=eBfXeQS^@]=a?cQbV/g2TL_<]<a>^UTaEb>c>a<W/7oJJ<Y=aDa_[bBa=/foTTc[aaJa>W=@>>/CuMQ[c[</a3PKT<X>M>C>@BBJIYJZE[E^M_X_Ma','-70-70 70 70#eec#dd9#ab7','h55s60',()=>{
   c.lineJoin='round';c.lineWidth=.017;for(let i=0;i<520;i++)at((i%22+(i/22&1)/2+q()*.35)*.085-.92,(i/22|0)*.073-.86+q()*.03,.03+q()*.014,q()*6,()=>{A.poly(c,[0,1,2,3,4].map(j=>[cos(j*1.26)*1.2,sin(j*1.26)]),c.strokeStyle=['#573','#684','#784'][q()*3|0]);c.lineWidth=.5;c.stroke()});
   c.fillStyle='#eda';c.fill(S('D#M@ZRJ]H]G]CIGEYAXD'));ln('E#O@T^H]F[',.013,'#442');ln(']#QCFYYV|b#LUEYYY|c&OUCSEY|](QHT[ZX',.012,'#eeb')});
  at(.045,-.715,1,0,()=>{ov(0,0,.062,.056,0,'#dda');ov(0,0,.045,.041,0,'#100');dot(-.013,-.014,.011,'#fff')});
  // 등딱지
  const L=[],M=(k,w)=>{c.lineJoin='round';c.lineWidth=w;c.strokeStyle=k;for(const [p] of L)c.stroke(p);for(let i=0;i<26;i++){const a=i*P/13+.1;ln([sin(a)*.43,.08+cos(a)*.52,sin(a)*.5,.08+cos(a)*.6],w*.8,k)}};
  E('>0LGgO[cB]9QAA|?:QSeO^aB_7SB>|>]SJfQ[_Ba:J@>|@jOMdOY_C^<MC@|BrMJbOU^@Y@E|b0LIa]^_H]<]@?]@|l=RN[_QaCW:YD?]>|lbRLYYCbCX=VF@]?|hmOTVT>bCXIB[?',(v,i)=>{const p=D(v),y=[-.3,-.05,.18,.39,.54,-.22,.03,.26,.46][i],x=[.24,.28,.25,.17][i-5]||0;L.push([pg(p),x,y]);if(x)L.push([pg(p.map((v,i)=>i%2?v:-v)),-x,y])});
  put('O-OQ>T:]?aBfVf_fced^d@c9_8W8C8=<<B','-40-40 40 60#db6#a73#742','h60s45b18',()=>{for(const [p,x,y] of L){c.save();c.clip(p);at(x,y+.03,1,0,()=>{dot(0,0,.4,'0 0 24#fc6#d93@30#952@75#642');for(let i=0;i<17;i++)at(0,0,1,i*.37+q()*.2,()=>ln([0,0,.006,.1,(q()-.5)*.02,.17+q()*.07],.006+q()*.01,i%2?'#fd87':'#3207'))});c.restore()}M('#421',.013)},()=>M('#444',.02))})
},()=>{
 // 돌고래와 달
 orb((x,y,z,d,Q)=>{let k=1.04-.16*A.ss(.42,.66,A.fbm(x*1.35+3.1,y*1.35+7,z,3))+(A.fbm(x*5,y*5,z*5,2)-.5)*.1-.1*d*d;for(const [a,b,r] of [[-.52,-.26,.07],[.6,-.12,.05],[-.3,-.7,.05],[.28,.34,.08],[.6,-.5,.04]]){const u=(x-a)/r,v=(y-b)/r,h=hypot(u,v),s=A.ss(.7,1.3,h);if(h<3.4)k+=((u+v)*.12*h-.06)*(1-s)+.04*Math.exp(-16*(h-1.2)*(h-1.2))+s*.09*(1-h/3.4)*(.35+A.nz(u/h*2+9,v/h*2+a*9,2))}Q[0]=255*k;Q[1]=246*k;Q[2]=218*k});
 const D='#abd#68b@35#468@70#247',
 sea=(y,o,a,k)=>{const s=[];for(let x=-1.05;x<1.06;x+=.15)s.push(x,y+o*sin(x*4.2+a)+o*.45*sin(x*9.7+a*2)+(q()-.5)*.012);c.fillStyle=F(`0 ${y*100-5} 0 97`+k);c.fill(S([...s,1.1,1.1,-1.1,1.1]));ln(s,.02,'#effc');ln(s.map((v,i)=>i%2?v+.035+.01*sin(i*2):v+.05),.008,'#eff8')};
 sea(.6,.03,1,'#7bc#38a#158');
 K='#1c3050';B='#fff0c4';at(-.03,-.03,.95,-.02,()=>{
  put('Y0OI]<a=aAEaUb[b8U','5-70 30-35'+D,'h40s40');
  put('#_GSVD_E^FMQX?^=c>hBgUgacf^dY^_]_a>F@HDW@[=^W<]>YB@<<?:[8_7]:P<J=J','-15-46 8 24'+D,'h66s100b16',()=>{so('#a=PhJaJ^DaHhCh@hZch8_%_)C','#ccd',.07);so('#b=SiJcNdFgCfAcF?i(e,B','#fff',.045);so('0EIOa]^]YI??>A','#358a',.02);ln('#aIJ_I_K]GXC',.01)});
  so('-EUOYFZXEX','#234a',.02);ov(-.405,-.035,.021,.017,0,'#112');dot(-.412,-.041,.006,'#fff');
  put('4^JOEa]cba_YG<E:H<?E','-30 5 0 50#79c#469#246','h45s50b12')});
 for(let i=0;i<60;i++){const a=-.15-q()*2.7,d=.05+q()**1.6*.42,s=(.007+q()*q()*.024)*(1.3-d);at(.5+cos(a)*d*1.15,.66+sin(a)*d,s,a+1.57,()=>ov(0,0,1,1.1+q()*.8,0,'0-30 150#fff#dff#9cd'))}
 sea(.74,.026,3,'#8cd#39b#268')
},()=>{
 // 혹등고래. 곧은 몸을 wp 로 휜다
 K='#101c5e';B='#6a86ff';for(const x of [-.55,-.12,.2])so([x,-1.1,x+.12,-1.1,x-.1,1,x-.7,1],'#abf3',.08);
 const FN='@COMEcT_F^X]J^Z^Z_[AX=X:V<H9',
 whale=(X,Y,s,a,k,f,b=1)=>at(X,Y,s,a,()=>{
  const pl=(w,k)=>{const a=D('#^8O^JeOiajPhJ'),b=D('#a8P^_e^iWjGYD'),n=D('#X:M]DYYYAZ[Y@[ZZB1hY[[Z');for(let i=0;i<10;i++)ln(a.map((v,j)=>v+(b[j]-v)*(.1+i*.095)),w,k);for(let i=0;i<22;i+=2)dot(...wp(n[i],n[i+1]),.01,'#fff')};
  at(-.4,.16,.9,f+.8,()=>put(FN,'#35a','h40s10'));
  wp=(x,y)=>{const t=k*x;y*=b;return [sin(t)/k-y*sin(t),(1-cos(t))/k+y*cos(t)]};
  put('~DYM^A[=Z:YcJcE^]aXaFe?>A:@@','95-40 110 40#79e#45a#238','h30s30',()=>so('}@UObT[>Y?SfXeVeA<AA<T','#238',.05));
  put('#[7Q^@cCdEZE[M]FhCjJdX^E]EVSJZ]]d]bZ^W_X?X>W8Y6]5]4[4Y5F9@?@','-20-34 5 36#8ae#46c@30#349@62#237','h62s45b16n1.2',()=>{so('#a2JiEcPaX]^eZiJmAn?=i(f(M+?','#eef',.045);pl(.007,'#45a');for(let i=0;i<40;i++)dot(...wp(q()*1.6-.8,q()*.4-.24),.004+q()*.006,q()<.5?'#cdf5':'#1154');ln('#^5OfIcN^V[Y',.013)},()=>pl(.012,'#444'));
  const [x,y]=wp(-.475,.08),[u,v]=wp(-.295,.22);wp=0;at(x,y,1,k*-.47,()=>{ov(0,0,.017,.013,0,'#002');dot(-.005,-.004,.0045,'#fff')});
  at(u,v,1,f,()=>put(FN,'-10-5 12 60#46c#79d@40#eef','h42s40b12',()=>{for(let i=0;i<4;i++)ln([.05-i*.04,.02,.03-i*.035,.3,-.02-i*.012,.6],.006,'#3495')}))});
 whale(-.26,-.52,.26,.12,.7,-.75,1.15);whale(-.08,.08,.71,-.42,-.42,-.42)
}],
// 물빛(단계마다 셋)
W=t=>[0,3,6].map(i=>'#'+'9ad46a124cef3ad047feada4641cfe3b7043facc486138be15c1155bb067013b9e53a214f9dc3a504ffdfeaca598f42a103'.substr(t*9+i,3));
return {ball:1,fx:t=>COL[t],
bit(g,s,f){s*=.12+f.i%4*.13;A.oval(g,0,0,s*.85,s*1.1,0,f.c);A.dot(g,-s*.25,-s*.35,s*.3,'#fffc')},
// 구르는 층: 물과 방울
draw(g,t,r){c=g;q=seeded('ref'+t);Z=r;const [a,b,d]=W(t);at(0,0,r,0,()=>{dot(0,0,.97,'0 0 97'+a+a+'@20'+b+'@62'+d+'@92'+d);
 for(let i=0;i<6+t;i++){const a=q()*7,d=.5+q()*.36;at(cos(a)*d,sin(a)*d,.014+q()*q()*.05,0,()=>{dot(0,0,1,'-30-30 140#fff1#fff2@60#fffc');dot(-.35,-.4,.26,'#fffd')})}})},
// 바로 선 층: 동물과 유리
gloss(g,t,r){c=g;q=seeded('reg'+t);Z=r;const k=COL[t],[a,,d]=W(t);let o=V[t+2];if(!o||abs(o.width/r-2)>.5)o=V[t+2]=A.mk(r|0,x=>{c=x;at(0,0,r,0,()=>{dot(0,0,1,`-50-85 50 85#fff6#fff0@40${d}0@60${d}c`);dot(0,0,1,`-10-10 90${a}0${a}8@60${a}0`);U[t]();c.globalCompositeOperation='destination-in';dot(0,0,.965,'#000')})});
 c=g;c.drawImage(o,-r,-r,2*r,2*r);at(0,0,r,0,()=>{
 dot(0,0,.975,`0 0 97.5${k}00@80${k}60@89${k}d8@95${k}`);dot(0,0,.965,'-15-19 117#fff0#fff0@86#fff1@92#fff6@97#fff0');
 c.lineWidth=.022;c.beginPath();c.arc(0,0,.955,0,7);c.strokeStyle=F('-68-68 68 68#fff#fff4@30#fff0@60#fff7@85#fffc');c.stroke();
 c.rotate(-.78);c.beginPath();c.arc(0,0,.885,-P/2-.62,-P/2+.62);c.quadraticCurveTo(0,-.81,-.514,-.72);c.fillStyle=F('0-88.5 0-72#fffd#fff2');c.fill()})}}};
