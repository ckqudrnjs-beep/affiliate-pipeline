/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 새 그림(FarmArt: teotbat-fa-*.js)을 틀(TBDraw·TBMap)에 끼우는 자리. 밭 배치는 FarmArt.LAYF 가 곧 지도다.
   ART 함수 이름·인자는 teotbat-draw.js 와 같다(같은 이름을 덮어쓴다). 장터 바탕은 아직 teotbat-draw.js 그대로 */
(function(){
'use strict';
const F=window.FarmArt,ART=window.TBDraw,MAP=window.TBMap,A=window.TBArt;if(!F||!ART||!MAP)return;
const {CAST,P:FP,Px,Goods,LAYF}=F,{ell,rect,rr,cap,PF}=F._,memo={},once=(k,f)=>memo[k]||(memo[k]=f());
F.GAME=1;F.NOUI=1;                                                // 허수아비·까치는 게임이 직접 그리고, 그림 속 단추도 게임 것을 쓴다
// ───────── 지도: 누르는 자리·서는 자리·못 지나가는 곳. 셋째 고랑(12칸 뒤 6칸)은 LAYF.ext
function farm(name,kind,p){const L=LAYF[kind],[CW,CH]=F.CELLS[kind],[bx,by,bl,hz]=L.bridge,onBridge=(x,y)=>hz?x>=bx-6&&x<=bx+bl+6&&y>=by+3&&y<=by+34:x>=bx+5&&x<=bx+36&&y>=by-6&&y<=by+bl+8,ng=L.ng.map(([x,y])=>({x,y:y-6})),ph=kind==='phone';
 return Object.assign({name,kind,W:L.W,H:L.H,L,focus:{x:L.W/2,y:(L.base||L.H)/2},beds:[{x:L.field[0],y:L.field[1],cols:4,n:12},{x:L.ext[0],y:L.ext[1],cols:L.ext[2],n:6}],cell:{w:CW,h:CH},
  naengi:ng,naengi2:ng,obj:[],
  block(x,y){if(x<10||y<p.top||x>L.W-10||y>L.H-8)return true;if(onBridge(x,y))return false;if(L.stream(x,y)>-4)return true;return p.solid.some(([a,b,c,d])=>x>a&&x<c&&y>b&&y<d)||L.pines.some(([a,b])=>Math.abs(x-a)<8&&y>b-7&&y<b+3)||[L.plum,L.persim].some(([a,b])=>Math.abs(x-a)<9&&y>b-8&&y<b+3)||L.rocks.some(([a,b,w])=>Math.abs(x-a)<w/2&&y>b-7&&y<b+3)||(Math.abs(x-L.scare[0])<6&&Math.abs(y-L.scare[1]+1)<5)}},p.o)}
MAP.farmPc=farm('farm','pc',{top:130,solid:[[238,60,464,176],[200,120,226,168],[440,140,540,184],[184,176,238,199],[242,176,286,192],[640,90,782,180],[534,150,586,172]],o:{house:{x:338,y:172,w:210,stack:[212,112]},lanes:[205],fence:[[262,392,196]],
 spot:{maru:{x:352,y:188},seat:{x:344,y:171},pump:{x:206,y:210},home:{x:392,y:204},sunja:{x:546,y:206},scare:{x:704,y:216},kid:{x:466,y:207},gift:{x:420,y:208},persimmon:{x:706,y:326},ball:{x:420,y:376},doorway:{x:344,y:160}},zone:{maru:[242,100,448,182],pump:[178,148,254,204],scare:[676,152,732,222],sunja:[518,140,574,212]}}});
MAP.farmPhone=farm('farmP','phone',{top:236,solid:[[128,170,354,284],[92,230,118,282],[336,250,430,300],[40,292,106,318],[138,284,184,300],[8,386,48,440]],o:{house:{x:228,y:280,w:210,stack:[104,226]},lanes:[322],fence:[[74,672,184]],
 spot:{maru:{x:242,y:298},seat:{x:234,y:279},pump:{x:62,y:332},home:{x:228,y:314},sunja:{x:312,y:318},scare:{x:350,y:640},kid:{x:262,y:322},gift:{x:262,y:322},persimmon:{x:414,y:718},ball:{x:338,y:580},doorway:{x:234,y:268}},zone:{maru:[128,210,340,290],pump:[34,266,110,326],scare:[322,576,380,646],sunja:[284,252,340,324]}}});
// ───────── 밭 장면 한 장. 해(o.f 0~1)와 장면 이름으로 빛을 고른다: 새벽·아침 → 낮 → 노을 → 밤, 비 오는 날은 비. 세상 전체를 한 장에 그려 두고 보이는 곳만 옮긴다
const SC={},scene=k=>SC[k]||(SC[k]=F.field(k,null));let wc=null,wg=null,old=null,og=null,lk='',mixT=-9,sun=[.95,.36],sa=.34;
const wx=d=>{const s=window.SEASON.at(d).weather;return s==='rain'?'rain':null},timeAt=(sc,f)=>sc==='night'?'night':sc==='end'?'dusk':sc==='dawn'?'night':f<.13?'morning':f<.7?'day':'dusk';
const plan=d=>window.SEASON.at(d).market||[3,8,13,18,23].includes(d)?[['night',null],['dusk',null]]:d===19?[['day','fog'],['day',null],['dusk',null],['night',null]]:wx(d)?[['day',wx(d)],['night',null]]:[['morning',null],['day',null],['dusk',null],['night',null]];let jobs=[],jt=0;
// 일꾼이 굽는 길: 하루에 쓰는 빛을 모두 부탁해 두고, 다 온 것부터 한 장에 하나씩 짜 맞춘다
const bk=()=>window.TBBake&&TBBake.on?TBBake:null,all=d=>window.SEASON.at(d).market?[['night',null]]:d===19?[['morning','fog'],['day','fog'],['day',null],['dusk',null],['night',null]]:[['morning',wx(d)],['day',wx(d)],['dusk',wx(d)],['night',null]],lkOf=(day,t,w,n)=>day+(w&&t!=='night'?w:t)+t+(n>12);let pl=[],ng=[1,1,1],cur=null,todo=[];
const askF=(b,k,day,t,w)=>{const key=k+lkOf(day,t,w,pl.length);return b.field(key,{kind:k,day,time:t,weather:w,plots:pl,ng},()=>todo.push([k,day,t,w]))},have=(b,k,day,t,w)=>{const lk=lkOf(day,t,w,pl.length);return !!(scene(k).lights[lk]||b.LT[k+lk])};
const work=()=>{jt=0;const j=jobs.shift();if(!j)return;scene(j[0]).prep(j[1],j[2],j[3]);if(jobs.length)jt=setTimeout(work,220)};
ART.farm={lit:1,ready:()=>true,work(){const j=todo.shift();if(j)scene(j[0]).prep(j[1],j[2],j[3]);return !!j},
 prep(M,sp,day,plots){day=day||1;const k=M.kind,b=bk();if(plots)pl=plots.map(p=>Object.assign({},p));if(b){for(const [t,w] of all(day))askF(b,k,day,t,w);return}scene(k);if(!wc)scene(k).prep(day,...plan(day)[0]);jobs=plan(day).map(([t,w])=>[k,day,t,w]);if(!jt)jt=setTimeout(work,400)},
 draw(g,M,o){const m=g.getTransform(),W=M.W,H=M.H;if(o.scene==='title'){const ok=titleArt(g,o,M.kind);g.setTransform(m);return ok}
  const day=o.day||1,b=bk();if(b&&wait('w4me',['walk4','me']))return false;let time=timeAt(o.scene,o.f||0),w=time==='night'?(o.scene==='dawn'?wx(day):null):wx(day)||(day===19&&o.scene==='field'&&(o.f||0)<.36?'fog':null);pl=o.plots;ng=o.ng;
  if(b&&!have(b,M.kind,day,time,w)){const j=askF(b,M.kind,day,time,w),late=!j||j.ok&&b.idle()||performance.now()-(j.t2||(j.t2=performance.now(),b.hurry(M.kind+lkOf(day,time,w,pl.length)),performance.now()))>(cur&&cur[0]===M.kind&&cur[1]===day&&(cur[2]==='night')===(time==='night')?60000:25000);/* 같은 날 옛 빛이 있으면 더 기다린다 */if(!late){if(cur&&cur[0]===M.kind&&cur[1]===day&&have(b,...cur)&&(cur[2]==='night')===(time==='night')){time=cur[2];w=cur[3]}else return false}}
  let bud=0;if(b){const S=scene(M.kind),lk=lkOf(day,time,w,pl.length);if(!wc||S.warmed!==lk){// 새 빛: 짜 맞추기 → 빛판 → 물들이기를 여러 장에 나눠 한다. 그동안은 옛 빛(같은 날)이나 어두운 화면
    if(!S.made[day+(time!=='night'&&w||time)]){todo=todo.filter(j=>!(j[1]===day&&j[2]===time&&j[3]===w));S.prep(day,time,w);if(!alt())return false}else if(!S.lights[lk]){const l=F.lightFrom(M.kind+lk);if(!l)S.warmed=lk;/* 일꾼 것이 없으면 여기서 굽는다 */else{S.lights[lk]=l;if(!alt())return false}}else bud=1}}
  function alt(){if(cur&&cur[0]===M.kind&&cur[1]===day&&(cur[2]==='night')===(time==='night')&&scene(M.kind).lights[lkOf(day,cur[2],cur[3],pl.length)]){time=cur[2];w=cur[3];return true}return false}
  const was=cur;cur=[M.kind,day,time,w];const mood=w||time;if(!wc||wc.width!==W||wc.height!==H){wc=F._.mk(W,H);wg=wc.getContext('2d',{willReadFrequently:true});old=F._.mk(W,H);og=old.getContext('2d');lk=''}
  const key=M.kind+day+mood+(time==='night'?'n':'');if(key!==lk){if(lk.startsWith(M.kind+day)){og.globalCompositeOperation='copy';og.drawImage(wc,0,0);mixT=o.t}else mixT=-9;lk=key;scene(M.kind).keep([day,day+1]);if(b){b.keep(M.kind,[day,day+1]);const r=new RegExp('^(pc|phone)('+day+'|'+(day+1)+')[a-z]');b.forget(k=>!r.test(k))}}
  sun=F.SUN[mood]||F.SUN.day;sa=mood==='day'||mood==='morning'?.34:.22;const sw=o.swap,ents=o.ents.map(e=>({y:e.y,draw:q=>{const a=sw(q);try{e.draw()}finally{sw(a)}}}));
  const L0=bud?scene(M.kind).lights[lkOf(day,time,w,pl.length)]:null;if(L0){L0.due=performance.now()+9;L0.miss=0}
  scene(M.kind).draw(wg,o.t,W,H,{day,time,weather:w,plots:o.plots,ng:o.ng,ngp:o.ngp,ngm:o.ngm,ents,noUI:1,cam:[0,0],view:[-m.e,-m.f,o.w,o.h],lamp:time==='night'&&o.lamp||null,glow:o.glow});
  if(L0){L0.due=0;if(L0.miss&&(L0.tries=(L0.tries||0)+1)<60){cur=was;if(was)scene(M.kind).warmed='';return was&&was[0]===M.kind&&was[1]===day?!!(g.drawImage(old,0,0),1):false}scene(M.kind).warmed=lkOf(day,time,w,pl.length)}
  const X=Math.max(0,-m.e),Y=Math.max(0,-m.f),w2=Math.min(W-X,o.w+4),h2=Math.min(H-Y,o.h+4);g.drawImage(wc,X,Y,w2,h2,X,Y,w2,h2);const q=(o.t-mixT)/1.6;if(q>=0&&q<1){g.globalAlpha=1-q;g.drawImage(old,X,Y,w2,h2,X,Y,w2,h2);g.globalAlpha=1}return true}};
// ───────── 첫 화면 그림(초당 12장이면 넉넉하다)
ART.titleReady=(w,h,kind)=>{const b=bk();if(!b)return true;return titleArt(null,{w,h,t:0},kind)!==false&&LG(kind==='phone')};
const LG=ph=>{const b=bk();return !b||(ph?['할머니','텃밭']:['할머니 텃밭']).every(l=>F._.cache['lg'+l])};
// 자주 나오는 사람·손동작·얼굴을 일꾼에게 차례로 부탁한다
ART.warmLogo=ph=>{const b=bk();if(b)b.warm((ph?['할머니','텃밭']:['할머니 텃밭']).map(l=>['logo',l]))};
ART.warmAll=list=>{const b=bk();if(!b)return false;const s=[...new Set(list.map(who))];b.warm([['walk4','me'],...['hoe','water','sow'].map(a=>['hero',a]),...['spinach','naengi','radish','sangchu','jjokpa'].map(v=>['hero','pull',v]),...s.map(n=>['walk4',n]),...s.map(n=>['gest',n,'joy',1])]);b.warm(['sunja','me','manseok','mikyung','bonggu','jiyoung','junho','doyun','jeongho','halmae'].flatMap(w=>['normal','smile','sad'].flatMap(m=>[['tile',w,m,false],['tile',w,m,true]])).concat(Object.keys(window.Portraits.WHO).map(w=>['tile',w,'normal',false])),3);return true};
let tc=null,tk='';function titleArt(g,o,kind){const b=bk();if(b){const [sw,sh]=kind==='phone'?[440,940]:[800,450],q=Math.max(1,o.w/sw,o.h/sh),bm=b.frame('title'+kind,'title',kind,{},o.t,Math.ceil(o.w/q),Math.ceil(o.h/q));if(!b.bad('title'+kind)){if(!bm)return false;if(g){g.setTransform(1,0,0,1,0,0);g.drawImage(bm,0,0,bm.width,bm.height,0,0,o.w,o.h)}return true}if(!g)return true}const s=once('title'+kind,()=>F.SCREENS.title(kind,{})),q=Math.max(1,o.w/s.W,o.h/s.H),W=Math.ceil(o.w/q),H=Math.ceil(o.h/q),k=kind+W+'x'+H+Math.floor(o.t*12);if(!tc)tc=document.createElement('canvas');
 if(k!==tk){tk=k;if(tc.width!==W||tc.height!==H){tc.width=W;tc.height=H}s.draw(tc.getContext('2d'),o.t,W,H)}g.setTransform(1,0,0,1,0,0);g.drawImage(tc,0,0,W,H,0,0,o.w,o.h);return true}
ART.titleLogo=function(g,w,h,phone){const L=phone?['할머니','텃밭']:['할머니 텃밭'];L.forEach((l,i)=>{const c=once('lg'+l,()=>F.logo(l).cv());g.drawImage(c,Math.round(phone?w/2-c.width/2+(i?34:-20):w*.6-c.width/2),(phone?Math.round(h*.07):10)+i*70)});return phone?Math.round(h*.07)+150:88};
// ───────── 사람: 옛 이름 → 새 인물
// 이야기 인물은 장터 그림(FarmArt2)의 옷차림을 쓴다: 얼굴 그림(Portraits)과 같은 사람으로 보이게
if(window.FarmArt2)for(const k of ['halmae','manseok','mikyung','bonggu','jiyoung','junho','jeongho','uncle','jg1','jg2','sweet','yawn','scarf','unclehat'])if(window.FarmArt2.CAST[k])CAST[k]=window.FarmArt2.CAST[k];
const NAME=Object.assign({kid:'doyun'},CAST.manseok?{boss:'manseok',mom:'jiyoung',hatgp:'g1',fish:'mikyung'}:null),who=k=>NAME[k]||(CAST[k]?k:'v1'),now=()=>performance.now()/1000;
ART.PH=50;ART.PW=40;
const lay=(g,c,x,y,ax,ay,fl)=>{const a=g.globalAlpha,d=F.dark(g.g);g.globalAlpha=a*sa;if(fl){d.save();d.translate(x,0);d.scale(-1,1);F.lay(d,c,-ax,y,ay,[-sun[0],sun[1]]);d.restore()}else F.lay(d,c,x-ax,y,ay,sun);g.globalAlpha=a};
// 그늘에 선 사람 얼굴이 퍼렇게 묻히지 않게: 가슴께 빛을 재서 모자란 만큼만 밝힌다(밤은 그대로)
const up=(g,x,y,n)=>{if(!g.M)return;const b=g.M.mood==='night'?0:n||0;g.up=g.M.mood==='night'?0:Math.max(b,Math.min(4,Math.ceil(5.4-Math.min(g.lv(x,y-10),g.lv(x,y-26),g.lv(x,y-40)))))};
const blitF=(g,c,sh,x,y,ax,ay,fl,dy,sq)=>{x=Math.round(x);y=Math.round(y);if(sh&&g.M)lay(g,c,x,y,ax,ay,fl);else if(sh){const a=g.globalAlpha;g.globalAlpha=a*.32;if(fl){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(sh,-ax,y);g.restore()}else g.drawImage(sh,x-ax,y);g.globalAlpha=a}
 if(fl){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(c,-ax,y-ay-(dy||0));g.restore()}else if(sq){const k=Math.round(sq*4);g.drawImage(c,0,0,c.width,c.height,x-ax-k/2,y-ay+k,c.width+k,c.height-k)}else g.drawImage(c,x-ax,y-ay-(dy||0))};
// 아직 안 온 사람은 일꾼에게 먼저 부탁하고 그동안(길어야 4초) 그리지 않는다: 여기서 구우면 화면이 멈춘다
const WT={},wait=(key,job)=>{const b=bk();if(!b||F._.cache[key])return false;const n=now();if(!WT[key]){WT[key]=n;b.first(job)}return n-WT[key]<4};
ART.who=function(g,k,x,y,dir,fr,pose,o){o=o||{};const n=who(k),t=now(),ph=(n.charCodeAt(0)*7+(n.charCodeAt(1)||0)*3)%11;let f;if(pose==='up'&&wait('g'+n+'joy1',['gest',n,'joy',1]))pose=null;if(pose!=='up'&&wait('w4'+n,['walk4',n]))return;
 if(pose==='up'){const a=F.gest(n,'joy',1);f=a[Math.floor(t*6+ph)%a.length];up(g,x,y);blitF(g,f.c,o.noShadow?null:f.sh,x,y,24,PF,o.flip,f.dy);if(g.M)g.up=0;return}
 const w=F.walk4(n)[[0,2,1,1][dir||0]];f=fr>0?w.walk[Math.floor(t*11+ph)%6]:w.idle[(t+ph*.3)%2.4>1.25?1:0];const me=n==='me'&&g.M;up(g,x,y);if(me)foot(g,x,y);blitF(g,me?F.rim(f.c):f.c,o.noShadow?null:f.sh,x,y,24,PF,dir===3||o.flip,0,o.sq>0?o.sq*.5:0);if(g.M)g.up=0};
// 주인공 발밑 짙은 그늘 + 한 단계 밝게(밭의 빛 안에서만)
function foot(g,x,y){const a=g.globalAlpha;g.globalAlpha=a*.6;g.g.drawImage(F.foot(),Math.round(x)-13,Math.round(y)-5);g.globalAlpha=a;up(g,x,y,1)}
// 주인공 일하는 동작: act = hoe·water·pull·sow, q = 0~1 진행, veg = 뽑는 것
Goods.yeolmu=Goods.yeolmu||Goods.radish;for(const c of ['sangchu','jjokpa','gamja'])if(!Goods[c])Goods[c]=()=>{const p=F.plant(c,3),s=new Px(30,30);for(let y=0;y<30;y++)for(let x=0;x<30;x++){const q=p.get(x+1,y+3+(c==='jjokpa'?1:0));if(q)s.set(x,y,q)}if(c!=='gamja'){s.part(rr(11,22,9,3,1),FP.straw,{r:1,base:.7});s.outline()}return s};
const veg=t=>Goods[t]?t:'spinach';
ART.meAct=function(g,x,y,act,q,left,t){const fr=F.hero(act,act==='pull'?veg(t):undefined),f=fr[Math.max(0,Math.min(fr.length-1,Math.floor(q*fr.length)))];if(g.M)foot(g,x,y);blitF(g,g.M?F.rim(f.c):f.c,f.sh,x,y,44,91,left,f.dy);if(g.M)g.up=0};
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
ART.scare=function(g,x,y,o){const f=o.wob?(Math.sin(o.t*25)>0?1:0):Math.sin(o.t*1.7)>.2?1:0,c=once('sc'+f+o.hat,()=>{const s=F.scarecrow(f,o.hat);return {c:s.cv(),sh:F._.castShadow(s,60)}});up(g,x,y);blitF(g,c.c,c.sh,x,y,28,60,false);if(g.M)g.up=0};
ART.fence=function(g,x,y,len,k){const c=once('fn'+len+k,()=>{const s=new Px(len+4,26),B={fpaint:[FP.sky,FP.white],fflower:[FP.wood,FP.straw]}[k]||[FP.wood,FP.straw];s.part(rect(0,11,len,3),B[0],{r:1,base:.55});s.part(rect(0,18,len,3),B[0],{r:1,base:.4});for(let i=0;i<len-6;i+=12)s.part((X,Y)=>X>=i+1&&X<i+8&&Y>=5+Math.abs(X-i-4)*.8&&Y<25,B[(i/12)%2&&k==='fpaint'?1:0],{r:1,k:1.6,base:.62});if(k==='fflower')for(let i=0;i<len/9;i++){const X=4+i*9,Y=7+(i*7)%9;s.part(ell(X,Y+2,4,2.6),FP.leaf,{r:1});s.part(ell(X+1,Y,2,2),i%2?FP.pink:FP.must,{r:1,base:.7})}return s.outline().cv()});g.globalAlpha*=.3;g.fillStyle='#2f2c66';g.fillRect(x+4,y,len,4);g.globalAlpha/=.3;g.drawImage(c,x,y-24)};
})();
