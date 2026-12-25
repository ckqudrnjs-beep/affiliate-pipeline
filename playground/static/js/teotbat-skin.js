/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 새 그림(FarmArt: teotbat-fa-*.js)을 틀(TBDraw·TBMap)에 끼우는 자리. 밭 배치는 FarmArt.LAYF 가 곧 지도다.
   ART 함수 이름·인자는 teotbat-draw.js 와 같다(같은 이름을 덮어쓴다). 장터 바탕은 아직 teotbat-draw.js 그대로 */
(function(){
'use strict';
const F=window.FarmArt,ART=window.TBDraw,MAP=window.TBMap,A=window.TBArt;if(!F||!ART||!MAP)return;
const {CAST,P:FP,Px,Goods,LAYF}=F,{ell,rect,rr,cap,PF}=F._,memo={},once=(k,f)=>memo[k]||(memo[k]=f());
F.GAME=1;                                                         // 허수아비·까치는 게임이 직접 그린다
// ───────── 셋째 고랑(12칸 뒤에 붙는 6칸) 자리. 열리면 냉이는 ng2 로 옮겨 난다
Object.assign(LAYF.pc,{bed2:{x:150,y:218,cols:2},ng2:[[534,264],[546,352],[534,384]]});
Object.assign(LAYF.phone,{bed2:{x:100,y:496,cols:3},ng2:[[300,520],[318,560],[60,540]]});
// ───────── 지도: 누르는 자리·서는 자리·못 지나가는 곳
function farm(name,kind,p){const L=LAYF[kind],[CW,CH]=F.CELL,[bx,by,bl,hz]=L.bridge,onBridge=(x,y)=>hz?x>=bx-6&&x<=bx+bl+6&&y>=by+3&&y<=by+34:x>=bx+5&&x<=bx+36&&y>=by-6&&y<=by+bl+8;
 return Object.assign({name,kind,W:L.W,H:L.H,L,focus:{x:L.W/2,y:L.H/2},beds:[{x:L.field[0],y:L.field[1],cols:4,n:12},{x:L.bed2.x,y:L.bed2.y,cols:L.bed2.cols,n:6}],cell:{w:CW,h:CH},
  naengi:L.ng.map(([x,y])=>({x,y:y-6})),naengi2:L.ng2.map(([x,y])=>({x,y:y-6})),obj:[],
  block(x,y){if(x<10||y<p.top||x>L.W-10||y>L.H-8)return true;if(onBridge(x,y))return false;if(L.stream(x,y)>-4)return true;return p.solid.some(([a,b,c,d])=>x>a&&x<c&&y>b&&y<d)||L.pines.some(([a,b])=>Math.abs(x-a)<8&&y>b-7&&y<b+3)||[L.plum,L.persim].some(([a,b])=>Math.abs(x-a)<9&&y>b-8&&y<b+3)||L.rocks.some(([a,b,w])=>Math.abs(x-a)<w/2&&y>b-7&&y<b+3)||(Math.abs(x-L.scare[0])<6&&Math.abs(y-L.scare[1]+1)<5)}},p.o)}
MAP.farmPc=farm('farm','pc',{top:130,solid:[[238,60,464,176],[200,120,226,168],[440,140,540,184],[184,176,238,199],[242,176,286,192],[640,90,782,180],[510,220,536,244],[512,246,544,266]],o:{house:{x:338,y:172,w:210,stack:[212,112]},lanes:[205],fence:[[286,392,196]],
 spot:{maru:{x:352,y:188},seat:{x:344,y:171},pump:{x:206,y:210},home:{x:392,y:204},sunja:{x:546,y:206},scare:{x:534,y:318},kid:{x:466,y:207},gift:{x:420,y:208},persimmon:{x:668,y:326},ball:{x:420,y:376},doorway:{x:344,y:160}},zone:{maru:[242,100,448,182],pump:[178,148,254,204],scare:[506,254,562,322],sunja:[518,140,574,212]}}});
MAP.farmPhone=farm('farmP','phone',{top:236,solid:[[116,170,342,284],[80,230,106,282],[330,250,424,300],[40,292,106,318],[126,284,172,300],[52,670,186,748],[330,354,356,372],[360,352,398,374]],o:{house:{x:216,y:280,w:210,stack:[92,226]},lanes:[790],fence:[[118,582,196]],
 spot:{maru:{x:230,y:298},seat:{x:222,y:279},pump:{x:62,y:330},home:{x:216,y:314},sunja:{x:300,y:318},scare:{x:380,y:452},kid:{x:250,y:322},gift:{x:250,y:322},persimmon:{x:258,y:756},ball:{x:236,y:508},doorway:{x:222,y:268}},zone:{maru:[116,210,328,290],pump:[34,266,110,324],scare:[352,388,410,456],sunja:[272,252,328,324]}}});
// ───────── 밭 장면 한 장: 바탕·개울·작물·냉이 + 게임이 넘긴 것(ents)을 발 높이 차례로
const SC={};const scene=k=>SC[k]||(SC[k]=F.field(k,null));
ART.farm={ready:(M,sp)=>scene(M.kind).has(sp),prep:(M,sp)=>scene(M.kind).prep(sp),
 draw(g,M,o){const w=o.w,h=o.h,m=g.getTransform();scene(M.kind).draw(g,o.t,w,h,Object.assign({noUI:1,people:[],cam:[m.e,m.f],me:null,sel:null},o));g.setTransform(m)}};
// ───────── 사람: 옛 이름 → 새 인물
// 이야기 인물은 장터 그림(FarmArt2)의 옷차림을 쓴다: 얼굴 그림(Portraits)과 같은 사람으로 보이게
if(window.FarmArt2)for(const k of ['halmae','manseok','mikyung','bonggu','jiyoung','junho','jeongho','uncle','jg1','jg2','sweet'])if(window.FarmArt2.CAST[k])CAST[k]=window.FarmArt2.CAST[k];
const NAME=Object.assign({kid:'doyun'},CAST.manseok?{boss:'manseok',mom:'jiyoung',hatgp:'g1',fish:'mikyung'}:null),who=k=>NAME[k]||(CAST[k]?k:'v1'),now=()=>performance.now()/1000;
ART.PH=50;ART.PW=40;
const blitF=(g,c,sh,x,y,ax,ay,fl,dy,sq)=>{x=Math.round(x);y=Math.round(y);if(sh){const a=g.globalAlpha;g.globalAlpha=a*.32;if(fl){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(sh,-ax,y);g.restore()}else g.drawImage(sh,x-ax,y);g.globalAlpha=a}
 if(fl){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(c,-ax,y-ay-(dy||0));g.restore()}else if(sq){const k=Math.round(sq*4);g.drawImage(c,0,0,c.width,c.height,x-ax-k/2,y-ay+k,c.width+k,c.height-k)}else g.drawImage(c,x-ax,y-ay-(dy||0))};
ART.who=function(g,k,x,y,dir,fr,pose,o){o=o||{};const n=who(k),t=now(),ph=(n.charCodeAt(0)*7+(n.charCodeAt(1)||0)*3)%11;let f;
 if(pose==='up'){const a=F.gest(n,'joy',1);f=a[Math.floor(t*6+ph)%a.length];blitF(g,f.c,o.noShadow?null:f.sh,x,y,24,PF,o.flip,f.dy);return}
 const w=F.walk4(n)[[0,2,1,1][dir||0]];f=fr>0?w.walk[Math.floor(t*11+ph)%6]:w.idle[(t+ph*.3)%2.4>1.25?1:0];blitF(g,f.c,o.noShadow?null:f.sh,x,y,24,PF,dir===3||o.flip,0,o.sq>0?o.sq*.5:0)};
// 주인공 일하는 동작: act = hoe·water·pull·sow, q = 0~1 진행, veg = 뽑는 것
Goods.yeolmu=Goods.yeolmu||Goods.radish;for(const c of ['sangchu','jjokpa','gamja'])if(!Goods[c])Goods[c]=()=>{const p=F.plant(c,3),s=new Px(30,30);for(let y=0;y<30;y++)for(let x=0;x<30;x++){const q=p.get(x+1,y+3+(c==='jjokpa'?1:0));if(q)s.set(x,y,q)}if(c!=='gamja'){s.part(rr(11,22,9,3,1),FP.straw,{r:1,base:.7});s.outline()}return s};
const veg=t=>Goods[t]?t:'spinach';
ART.meAct=function(g,x,y,act,q,left,t){const fr=F.hero(act,act==='pull'?veg(t):undefined),f=fr[Math.max(0,Math.min(fr.length-1,Math.floor(q*fr.length)))];blitF(g,f.c,f.sh,x,y,44,91,left,f.dy)};
ART.REACH=F.REACH;
ART.sitMe=function(g,x,y){const f=once('sit',()=>{const o=Object.assign({},CAST.me,{armL:[-8,8,-4,12],armR:[8,8,4,12],leg:4});return F.person(o,{crouch:2}).cv()});g.drawImage(f,Math.round(x)-24,Math.round(y)-PF)};
// 얼굴: 정면 머리만 잘라 네모에
const head=k=>once('hd'+k,()=>{const n=who(k),o=Object.assign({},CAST[n],{turn:0,armL:null,armR:null,extra:null,tray:null}),s=F.person(o),lg=(o.leg??9)+((o.leg??9)>6?2:0),y0=Math.max(0,PF-lg-(o.tor??14)+2-8-14),q=new Px(26,26);for(let y=0;y<26;y++)for(let x=0;x<26;x++){const c=s.get(11+x,y0+y);if(c)q.set(x,y,c)}return q.cv()});
ART.face=function(g,k,x,y,w){x=Math.round(x);y=Math.round(y);w=Math.round(w);const R=(c,a,b,d,e)=>{g.fillStyle=c;g.fillRect(a,b,d,e)};R('#3d2027',x,y,w,w);R('#b5e0ea',x+1,y+1,w-2,w-2);R('#dbe8f4',x+1,y+1,w-2,Math.round(w*.3));const h=head(k),s=Math.max(1,Math.floor(w/24)),c=Math.min(26,Math.floor((w-2)/s)),o=(26-c)>>1;g.drawImage(h,o,0,c,c,x+Math.round((w-c*s)/2),y+w-1-c*s,c*s,c*s)};
ART.faceS=(g,k,x,y)=>g.drawImage(head(k),Math.round(x),Math.round(y));
// ───────── 물건
const good=t=>once('gd'+t,()=>Goods[veg(t)]().cv()),B0=ART.bundle;
ART.bundle=function(g,t,x,y,k){const hb=!Goods[t]&&ART.herb&&ART.herb(t);if(hb){if(k===1)g.drawImage(hb,Math.round(x)-1,Math.round(y)-1,16,16);else g.drawImage(hb,Math.round(x)-2,Math.round(y)-3);return}if(!Goods[t]&&['dallae','bomdong','ssuk'].includes(t))t='naengi';if(k===1||!Goods[t])return B0(g,t,x,y,k);g.drawImage(good(t),Math.round(x)-1,Math.round(y)-1)};
// ───────── 판·칸: 크림 종이 + 나무 테두리(새 화면 틀 색)
const PAN={paper:['#a56a45','#f8ecd2','#fff7e2','#d9bd91'],wood:['#5c3330','#7f4b38','#a56a45','#5c3330'],dark:['#4866a4','#2b1b2c','#34467f','#2b1b2c'],green:['#1f5742','#4c9d52','#7fc161','#2f7a49'],red:['#8f2638','#df5043','#ffab7d','#bd343b'],dim:['#6d667a','#8d8592','#aaa2a8','#6d667a'],cream:['#fff7e2','#f3e4c6','#fff7e2','#dcc4a4']};
const box=(g,c,x,y,w,h,r)=>{g.fillStyle=c;for(let i=0;i<r;i++){const q=r-i-(i?0:0);g.fillRect(x+q,y+i,w-q*2,1);g.fillRect(x+q,y+h-1-i,w-q*2,1)}g.fillRect(x,y+r,w,h-r*2)};
ART.panel=function(g,x,y,w,h,st){const c=PAN[st]||PAN.paper;g.fillStyle='rgba(40,28,70,.34)';g.fillRect(x+2,y+h,w-4,2);box(g,'#3d2027',x,y,w,h,3);box(g,c[0],x+1,y+1,w-2,h-2,2);box(g,c[1],x+3,y+3,w-6,h-6,1);g.fillStyle=c[2];g.fillRect(x+4,y+3,w-8,1);g.fillStyle=c[3];g.fillRect(x+4,y+h-5,w-8,2)};
ART.slot=function(g,x,y,w,h,on){g.fillStyle='rgba(40,28,70,.34)';g.fillRect(x+2,y+h,w-4,2);box(g,on?'#8f2638':'#3d2027',x,y,w,h,3);box(g,on?'#d89833':'#dcc4a4',x+1,y+1,w-2,h-2,2);box(g,on?'#f3c24f':'#fff7e2',x+2,y+1,w-4,h-4,2)};
// 모서리 단추: 공책·소리·닫기
const I0=ART.icon,S0=ART.iconSize,UIC={note:'book',spk:'snd',x:'x'};
const face=k=>once('ub'+k,()=>{const b=F.UI.btn(k),s=new Px(17,17);const bg=b.get(3,20);for(let y=0;y<17;y++)for(let x=0;x<17;x++){const c=b.get(x+5,y+5);s.set(x,y,c)}return s.cv()});
ART.cornerIcon=(g,n,x,y,off)=>{x=Math.round(x);y=Math.round(y);g.drawImage(face(UIC[n]),x,y);if(off){g.fillStyle='#bd343b';for(let i=0;i<13;i++)g.fillRect(x+2+i,y+14-i,2,2)}};
// 도구 그림(27×27)
const ICN={can:'can',hoe:'hoe',seed:'seed',vinyl:'film'},tool=n=>once('ti'+n,()=>{const s=new Px(28,28);F.ICON[ICN[n]](s);return s.outline().cv()});
ART.icon=function(g,n,x,y,k){if(k===2&&ICN[n]){const [w,h]=S0(n,2);g.drawImage(tool(n),Math.round(x+(w-27)/2),Math.round(y+(h-27)/2));return}I0(g,n,x,y,k)};
ART.magpie=function(g,x,y,st,fl){const i=st==='fly0'?1:st==='fly1'?2:st==='sit1'?1:0,c=once('mag'+i,()=>Goods.magpie(i).cv()),wing=st==='fly0'||st==='fly1'?once('w'+i,()=>{const s=new Px(20,16);s.part(st==='fly0'?cap(15,14,5,2,3.4,1.2):cap(15,3,5,13,3.4,1.2),FP.navy,{r:2});return s.outline().cv()}):null;blitF(g,c,null,x,y+2,17,20,fl);if(wing)blitF(g,wing,null,x-2,y-(st==='fly0'?14:2),12,0,fl)};
ART.scare=function(g,x,y,o){const f=o.wob?(Math.sin(o.t*25)>0?1:0):Math.sin(o.t*1.7)>.2?1:0,c=once('sc'+f+o.hat,()=>{const s=F.scarecrow(f,o.hat);return {c:s.cv(),sh:F._.castShadow(s,60)}});blitF(g,c.c,c.sh,x,y,28,60,false)};
ART.fence=function(g,x,y,len,k){const c=once('fn'+len+k,()=>{const s=new Px(len+4,26),B={fpaint:[FP.sky,FP.white],fflower:[FP.wood,FP.straw]}[k]||[FP.wood,FP.straw];s.part(rect(0,11,len,3),B[0],{r:1,base:.55});s.part(rect(0,18,len,3),B[0],{r:1,base:.4});for(let i=0;i<len-6;i+=12)s.part((X,Y)=>X>=i+1&&X<i+8&&Y>=5+Math.abs(X-i-4)*.8&&Y<25,B[(i/12)%2&&k==='fpaint'?1:0],{r:1,k:1.6,base:.62});if(k==='fflower')for(let i=0;i<len/9;i++){const X=4+i*9,Y=7+(i*7)%9;s.part(ell(X,Y+2,4,2.6),FP.leaf,{r:1});s.part(ell(X+1,Y,2,2),i%2?FP.pink:FP.must,{r:1,base:.7})}return s.outline().cv()});g.globalAlpha*=.3;g.fillStyle='#2f2c66';g.fillRect(x+4,y,len,4);g.globalAlpha/=.3;g.drawImage(c,x,y-24)};
})();
