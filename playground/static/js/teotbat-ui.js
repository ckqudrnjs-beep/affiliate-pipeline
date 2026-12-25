/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 화면 틀: 글꼴(Galmuri11)·판·단추·칸·해 막대·빈 칸 그림. 새 그림(FarmArt)의 점 크기와 색을 그대로 쓴다.
   teotbat.js 는 여기 것을 이름으로만 부른다: ART.FONT · ART.loadFont() · ART.fonts() · ART.drawText() · ART.emptyCell() · ART.emptyPage(). 없으면 옛 모양으로 돈다 */
(function(){'use strict';
const F=window.FarmArt,ART=window.TBDraw;if(!F||!ART||!F.UI)return;
const {P,C,Px,Goods,Items}=F,{ell,rr,rect,rot,poly,cap,or,flat,hx}=F._,me=document.currentScript&&document.currentScript.src;
// ───────── 글꼴: 점 12개짜리 글꼴이라 12의 배수(실제 화면 점)로 그리면 또렷하다
const url=me?me.replace(/js\/teotbat-ui\.js.*$/,'fonts/teotbat-galmuri11.woff2'):'/fonts/teotbat-galmuri11.woff2';
ART.FONT='"TB Galmuri11", Jua, "Noto Sans KR", sans-serif';
ART.loadFont=()=>{try{const f=new FontFace('TB Galmuri11','url("'+url+'")');document.fonts.add(f);return f.load().catch(()=>{})}catch(e){return Promise.resolve()}};ART.loadFont();
// 글자 크기(그림 점 단위). s = 화면 점/그림 점, c = CSS 1픽셀이 그림 몇 점, dpr = c*s
ART.fonts=function(s,c,phone,f){if(phone){f.s=13*c;f.m=16*c;f.l=20*c;f.d=16*c;return f}
 const d=c*s,snap=(want,min)=>{const px=want*s,m=min*d;for(const v of [12,16,24,36,48,60,72,96])if(v>=m-.5&&v>=px*.86)return v/s;return px/s};f.s=snap(7.4,13);f.m=Math.max(f.s,s===2?9:snap(7.6,13));f.l=snap(11.5,17);f.d=snap(12,16);return f};
const wd=new Map();
ART.drawText=function(g,t,s,font){const px=Math.round(t.size*s*4)/4,u=Math.max(1,Math.round(px/12)),o=t.o||{},k=px+t.str;g.font=px+'px '+font;g.textAlign='left';g.textBaseline='alphabetic';let w=0;if(t.al!=='left'){w=wd.get(k);if(w===undefined){if(wd.size>900)wd.clear();w=g.measureText(t.str).width;wd.set(k,w)}}
 const X=Math.round(t.x*s-(t.al==='center'?w/2:t.al==='right'?w:0)),Y=Math.round(t.y*s+px*.98);g.globalAlpha=o.a==null?1:o.a;if(o.b&&o.ol){g.fillStyle=o.ol;g.globalAlpha*=.6;g.fillText(t.str,X,Y+u);g.globalAlpha=o.a==null?1:o.a}else if(o.ol){g.fillStyle=o.ol;for(const [a,b] of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1],[0,2],[1,2],[-1,2]])g.fillText(t.str,X+a*u,Y+b*u)}g.fillStyle=t.col;g.fillText(t.str,X,Y)};
// ───────── 판: 나무 테 + 크림 종이. 단추는 둥근 모서리 + 아래 두께. 크기마다 한 번 그려 두고 쓴다
const LRU=new Map(),keep=(k,f)=>{let c=LRU.get(k);if(c){LRU.delete(k);LRU.set(k,c);return c}c=f();LRU.set(k,c);if(LRU.size>90)LRU.delete(LRU.keys().next().value);return c};
const shade=s=>F.drop(s.cv());
const KEY={green:[P.green,.42],red:[P.red,.46],cream:[P.cream,.74],wood:[P.wood,.5],dim:[P.stone,.5]};
function plate(w,h,st){const s=new Px(w,h);
 if(st==='paper'){const W=P.wood;s.part(rr(0,0,w,h,5),flat(W.l));s.part(rr(1,1,w-2,h-2,4),W,{r:1,k:1.4,base:.56,line:false,fn:(x,y)=>((y<4||y>h-5)?(x*7+(x>>4)*5)%23===0:(y*7+(y>>4)*3)%29===0)?-.16:0});s.part(rr(4,4,w-8,h-8,3),flat(C.paper),{line:false});
  s.each((x,y)=>{if(x<4||y<4||x>w-5||y>h-5)return;const e=Math.min(x-4,w-5-x),v=Math.min(y-4,h-5-y);if(e+v<2)return;if(y===4||x===4)return C.paper3;if(y>h-7)return C.paper2});
  if(w>150&&h>70)for(const [x,y] of [[2,2],[w-4,2],[2,h-4],[w-4,h-4]])s.box(x,y,2,2,P.must.c[2]);return shade(s)}
 if(st==='dark'){s.part(rr(0,0,w,h,5),flat(C.ink));s.part(rr(1,1,w-2,h-2,4),flat(P.wood.c[1]),{line:false});s.part(rr(2,2,w-4,h-4,3),flat(hx('#3b2738')),{line:false});s.each((x,y)=>y===2&&x>4&&x<w-5?hx('#5f5362'):undefined);return shade(s)}
 const [R,b]=KEY[st]||KEY.cream,q=Math.min(7,Math.max(3,Math.round(h/4))),th=h>18?3:2;s.part(rr(0,0,w,h,q),flat(st==='cream'?P.wood.l:R.l));s.part(rr(1,1,w-2,h-2,q-1),flat(st==='cream'?P.cream.c[0]:R.c[0]),{line:false});s.part(rr(1,1,w-2,h-1-th,q-1),R,{r:1,base:b,line:false});return shade(s)}
ART.panel=function(g,x,y,w,h,st){x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);if(w<8||h<8)return;st=st||'paper';g.drawImage(keep([w,h,st].join(),()=>plate(w,h,st)),x,y)};
ART.slot=function(g,x,y,w,h,on){w=Math.round(w);h=Math.round(h);if(w<8||h<8)return;g.drawImage(keep(['sl',w,h,on?1:0].join(),()=>{const s=new Px(w,h);s.part(rr(0,0,w,h,6),flat(on?P.red.c[1]:P.wood.c[1]));s.part(rr(2,2,w-4,h-4,5),on?P.must:P.cream,{r:2,base:.76,k:-.6,line:false});return shade(s)}),Math.round(x),Math.round(y))};
// ───────── 해 막대: 하늘 띠(아침 분홍 → 낮 하늘 → 노을 → 밤) 위로 해가 간다
const SKY=['#ffc3cf','#ffe486','#b5e0ea','#7dbcd9','#7dbcd9','#b5e0ea','#ffab7d','#df5043','#8c4a7e','#34467f'].map(hx);
ART.sunBar=function(g,x,y,w,f,night,k){const s=11*k;x=Math.round(x);y=Math.round(y);w=Math.round(w);g.drawImage(keep('sky'+w,()=>{const q=new Px(w,9);q.part(rr(0,0,w,9,4),flat(P.wood.l));q.each((X,Y)=>{if(!rr(1,1,w-2,7,3)(X,Y))return;const u=(X-1)/(w-2)*SKY.length+((X+Y)%2?.22:-.22);return Y>6?undefined:SKY[Math.max(0,Math.min(SKY.length-1,Math.floor(u)))]});return q.cv()}),x,y+Math.round(s/2)-4);ART.icon(g,night?'moon':'sun',x+Math.round((w-s)*f),y,k)};
// ───────── 공책: 아직 못 채운 칸은 연필 밑그림(무엇이 올지 어렴풋이), 비어 있는 쪽은 작은 그림 한 장
const tint=(c,col)=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const g=o.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,o.width,o.height);return o};
// 연필 밑그림: 원래 그림의 밝고 어두움만 남겨 종이 빛으로 바꾼다
const sketch=(k,f)=>keep('sk'+k,()=>{const c=f().cv(),o=document.createElement('canvas');o.width=c.width;o.height=c.height;const g=o.getContext('2d');g.drawImage(c,0,0);const im=g.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4){if(d[i+3]<40)continue;const v=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255,q=v<.22?0:v<.42?1:v<.66?2:3,m=[[178,140,104],[208,178,138],[226,201,163],[242,224,193]][q];d[i]=m[0];d[i+1]=m[1];d[i+2]=m[2]}g.putImageData(im,0,0);return o});
const DR={맛:['dishA','bowl','basket','spinach','potato'],요리:['dishB','pot','dishA','bowl'],들풀:['naengi','radish','spinach'],장:['basket','bojagi']},MK={bowl:()=>Goods.jar(24,28),dishA:()=>F.dish('namul',.62),dishB:()=>F.dish('soup',.62),potato:()=>Items.potato(),pot:()=>Goods.jar(30,30),naengi:()=>Goods.naengi(),radish:()=>Goods.radish(),spinach:()=>Goods.spinach(),basket:()=>Goods.basket(34,14),bojagi:()=>Items.bojagi(0),note:()=>Items.note(),homi:()=>Items.homi(),sack:()=>Goods.sack('stone','soil')};
const draw=k=>{try{return sketch(k,MK[k])}catch(e){return null}};
ART.emptyCell=function(g,c,i,x,y,w,h){const L=DR[c&&c.kind]||['note','homi','sack'],s=draw(L[i%L.length])||draw('naengi');if(!s)return;const k=Math.min(1,(w-8)/s.width,(h-8)/s.height),a=Math.round(s.width*k),b=Math.round(s.height*k);g.drawImage(s,Math.round(x+(w-a)/2),Math.round(y+(h-b)/2),a,b)};
// 빈 쪽: 동네 = 마루에 놓인 방석과 신발 대신 이웃 얼굴 밑그림 줄, 오늘 말 = 빈 말풍선 둘
ART.emptyPage=function(g,kind,cx,y,w){if(kind==='town'){const L=['sunja','kid','boss','mom','fish'],gap=Math.min(56,Math.floor(w/L.length));L.forEach((n,i)=>{const c=keep('ef'+n,()=>{const q=document.createElement('canvas');q.width=48;q.height=60;const z=q.getContext('2d');ART.who(z,n,24,56,0,0,null,{noShadow:1});const o=document.createElement('canvas');o.width=48;o.height=60;const u=o.getContext('2d'),e=tint(q,'#c9a57c');for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]])u.drawImage(e,a,b);u.drawImage(tint(q,'#efdcb8'),0,0);return o});g.drawImage(c,Math.round(cx+(i-(L.length-1)/2)*gap-24),Math.round(y))});return 66}
 const b=keep('bub',()=>{const s=new Px(150,62);s.part(or(rr(4,2,74,30,9),poly([[18,28],[34,28],[14,42]])),P.cream,{r:1,base:.9});s.part(or(rr(70,24,74,28,9),poly([[116,48],[132,48],[138,60]])),P.green,{r:1,base:.9});for(let i=0;i<3;i++){s.part(ell(27+i*14,17,2.6,2.6),P.wood,{r:1,base:.7,line:false});s.part(ell(93+i*14,38,2.6,2.6),P.green,{r:1,base:.3,line:false})}return s.outline().cv()});g.globalAlpha=.75;g.drawImage(b,Math.round(cx-75),Math.round(y));g.globalAlpha=1;return 70};
// 농사·설정 쪽: 아래 귀퉁이에 밑그림 몇 점과 공책 줄
ART.pageArt=function(g,tab,x,y,w,bot){if(tab==='book'||tab==='town'||tab==='log')return;g.fillStyle='#ecd9b4';for(let Y=Math.round(y+17);Y<bot-6;Y+=18)if(tab!=='set'||Y>y+130)g.fillRect(Math.round(x),Y,Math.round(w),1);if(tab==='log')return;const L=tab==='farm'?['homi','spinach','radish','sack']:['note','bojagi'];let X=x+w-6;for(const k of L){const s=draw(k);if(!s)continue;X-=s.width+8;if(X<x+w*.25)break;g.drawImage(s,Math.round(X),Math.round(bot-s.height-10))}};
// ───────── 큰 인물 대화: 허리까지 그린 사람이 글 상자 뒤에 선다(FarmArt.Win.talk 와 같은 자리). 큰 그림이 없는 사람은 null → 옛 창
const MD=['normal','smile','sad','laugh','wow','teary','hold','gruff','wait','near','glad','shy'],bs={k:'',at:0};let prepK='';const asked={},late={};
ART.talk={
 has:w=>{const Q=window.Portraits;try{return !!(Q&&Q.bustAt&&(Q.bustIs?Q.bustIs(w):Q.bust(w,'normal')))}catch(e){return false}},
 // 곧 말할 사람을 조금씩 미리 구워 둔다(한 장면에 한 바퀴)
 prep(list){const Q=window.Portraits;if(!Q||!Q.bustPrep||!list.length)return;const k=list.map(a=>a.join('.')).join();if(k===prepK)return;const B=window.TBBake;if(B&&B.on){prepK=k;const l=[];for(const [w,f] of list){const m=MD[f]||'normal';if(asked[w+m])continue;asked[w+m]=1;for(const op of [{},{talk:1},{talk:2},{blink:1},{talk:1,blink:1},{talk:2,blink:1}])l.push(['bust',w,m,op])}if(l.length)B.warm(l,4);return}try{if(Q.bustPrep(list.map(([w,f])=>[w,MD[f]||'normal']),3))prepK=k}catch(e){prepK=k}},
 // x,y 는 상자의 왼쪽 위. right 면 오른쪽에 선다. 이름표를 놓을 x 를 돌려준다
 draw(g,w,f,t,x,y,bw,o){let m=MD[f]||'normal';const Q=window.Portraits,B=window.TBBake;if(B&&B.on&&Q.bustHas&&!Q.bustHas(w,m)){const q=late[w+m]||(late[w+m]=performance.now());if(performance.now()-q<2500){const n=MD.find(z=>Q.bustHas(w,z));if(!n)return Math.round(o.right?x+bw-178:x-6);m=n}}/* 아직 안 온 표정은 있는 표정으로 잠깐 */const k=w+m;if(bs.k!==k||t<bs.at){bs.k=k;bs.at=t}const b=window.Portraits.bustAt(w,m,t,{talking:o.talking,since:o.calm?9:t-bs.at}),W=b.c.width,X=Math.round(o.right?x+bw-W+6:x-6);if(o.a)g.globalAlpha=o.a;g.drawImage(b.c,0,0,W,172,X,Math.round(y+4-170+(o.calm?0:b.dy)),W,172);g.globalAlpha=1;return X},
 // 다음 표시: 새싹
 next(g,x,y){g.drawImage(keep('sprout',()=>{const s=new Px(15,13);s.part(cap(7,6,7,11,.9,.9),P.leaf,{r:1});s.part(rot(4,4.4,3.8,2.1,.5),P.leaf,{r:1,base:.7});s.part(rot(10.4,4,3.8,2.1,-.5),P.lime,{r:1,base:.7});return s.outline().cv()}),Math.round(x),Math.round(y))}};
// 네모 얼굴 칸(32점부터): 큰 인물과 같은 얼굴을 줄여 넣는다. 처음 나오는 얼굴은 한 번에 하나씩 굽고, 그동안은 옛 작은 얼굴
{const old=ART.face,TO={g1:'hatgp',b1:'doyun',popper:'bonggu'},M={};let last=0;ART.face=function(g,k,x,y,w,md0){const md=md0||'normal';w=Math.round(w);const Q=window.Portraits,p=TO[k]||k;if(w<32||!Q||!(Q.WHO[p]||Q.ALIAS[p]))return old(g,k,x,y,w);const id=p+w+md;let c=M[id];if(!c){const n=performance.now();if(!md0&&n-last<30)return old(g,k,x,y,w);try{const t=Q.tile(p,md,false);c=document.createElement('canvas');c.width=c.height=w;const z=c.getContext('2d');z.fillStyle='#3d2027';z.fillRect(0,0,w,w);z.imageSmoothingQuality='high';z.drawImage(t,14,10,76,76,1,1,w-2,w-2);M[id]=c}catch(e){return old(g,k,x,y,w)}last=performance.now()}g.drawImage(c,Math.round(x),Math.round(y))}}
// 첫 화면 글 받침
ART.strip=(g,x,y,w,h)=>{g.globalAlpha=.86;ART.panel(g,x,y,w,h,'dark');g.globalAlpha=1};
})();
