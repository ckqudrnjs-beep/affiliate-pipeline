/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 1장 「겨울 끝 텃밭」 — 위에서 본 한 화면 텃밭 + 3·8 오일장.
   기획: /mnt/project-files/5raksil-farm/기획-한장.md. 하루 3분, 1장 = 게임 안 8일(장날 2번), 실제 하루에 게임 3일까지, 안 와도 벌 없음.
   저장: 행동마다 localStorage(tb_save_v1, 판 번호 v), 하루 시작마다 백업(tb_bak_v1), 깨지면 백업으로. 5락실 프로필(nr_bonus.tb)에도 사본 → 복구 코드로 다른 기기에서 이어 함.
   디버그: 주소 끝 #teotbatdebug → window.__tb (bot, fast, poster, go, speed). */
(function(){
'use strict';
const A=window.TBArt,{P,PEOPLE,MAG,CROP,BUNDLE,ICON,TILE,SND,hash}=A;
const T=16,DAY=180,KEY='tb_save_v1',BAK='tb_bak_v1',MUTE='tb_mute',V=1,STEP=1/60;
const DEBUG=/teotbatdebug/.test(location.hash);
const KDAY=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const CR={spinach:{n:'시금치',d:0,pr:2},naengi:{n:'냉이',d:0,pr:2},yeolmu:{n:'열무',d:3,pr:3},sangchu:{n:'상추',d:3,pr:2},jjokpa:{n:'쪽파',d:4,pr:3},gamja:{n:'씨감자',d:99,pr:0}};
const SELL=['spinach','naengi','yeolmu','sangchu','jjokpa'],SEEDS=['yeolmu','sangchu','jjokpa'];
const DAYN=['','첫째 날','둘째 날','셋째 날','넷째 날','다섯째 날','여섯째 날','일곱째 날','여덟째 날'];
const MARKET=d=>d===3||d===8,FROST=d=>d===2||d===6;
const PLOT=i=>({x:2+i%4,y:3+(i>>2)}),NG=[{x:0,y:4},{x:1,y:5},{x:0,y:6}];
const JO=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-44032;return w+(c>=0&&c<11172&&c%28?a:b)};
// 장터 가게: 씨앗·비닐(쓸 것) + 꾸미기(겉모습만 — 좌판 천·허수아비 모자·울타리). 값은 동전 그림 개수로만 보여 준다(가격표 숫자 없음)
const SHOP=[
 {id:'jjokpa',k:'seed',n:'쪽파 씨',p:3,give:s=>{s.seeds.jjokpa+=4}},
 {id:'yeolmu',k:'seed',n:'열무 씨',p:2,give:s=>{s.seeds.yeolmu+=4}},
 {id:'sangchu',k:'seed',n:'상추 모종',p:2,give:s=>{s.seeds.sangchu+=2}},
 {id:'vinyl',k:'tool',n:'비닐 두 장',p:1,give:s=>{s.vinyl+=2}},
 {id:'cred',k:'cloth',n:'빨간 줄 좌판 천',p:5},{id:'cblue',k:'cloth',n:'파란 줄 좌판 천',p:8},{id:'cflower',k:'cloth',n:'꽃무늬 좌판 천',p:11},
 {id:'hknit',k:'hat',n:'허수아비 털모자',p:3},{id:'hred',k:'hat',n:'허수아비 빨간 모자',p:6},
 {id:'fpaint',k:'fence',n:'색칠한 울타리',p:9},{id:'fflower',k:'fence',n:'꽃 넝쿨 울타리',p:14}];

// ───────── 저장(기록 보호 최우선)
function fresh(){const plots=[];for(let i=0;i<12;i++)plots.push({s:0,c:'',g:0,w:0,q:3,fr:0,cv:0,h:0,th:0,tq:0});
 for(const i of [0,1,2,3])Object.assign(plots[i],{s:2,c:'spinach',g:1});
 return {v:V,n:0,t:Date.now(),day:1,f:0,scene:'field',en:24,can:5,plots,ng:[1,1,1],inv:{},seeds:{yeolmu:4,sangchu:4,jjokpa:0},vinyl:0,coins:0,own:{},eq:{cloth:'',hat:'',fence:''},
  ev:{},tut:0,rd:KDAY(),rmax:KDAY(),rc:1,today:[],px:64,py:44,mk:null,kidL:0,hatT:0}}
const prog=s=>s.day*1000+Math.min(999,s.n||0)+(s.scene==='end'?500:0);
// 장터 단계는 이 목록 하나로만(저장·검사·불러오기 모두 이것을 본다): 새 단계를 넣으면 여기에도 넣어야 저장이 안 깨진다
const MK_PH=['prep','sell','after','photo','shop'];
const SCENES=['field','dawn','market','night','rest','end','title'],isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),isN=x=>typeof x==='number'&&isFinite(x);
// 모양까지 깊게 본다: 깨진 저장을 불러와 매 프레임 오류 나는 일이 없게(깨졌으면 백업 → 프로필 사본 → 새 판)
function valid(o){try{if(!(isO(o)&&o.v===V&&Number.isInteger(o.day)&&o.day>=1&&o.day<=9&&Array.isArray(o.plots)&&o.plots.length===12))return false;
 if(!o.plots.every(p=>isO(p)&&isN(p.s)&&isN(p.g)&&typeof p.c==='string'))return false;
 if(!(isO(o.inv)&&isO(o.seeds)&&isO(o.eq)&&isO(o.ev)&&isO(o.own)&&isN(o.coins)&&o.coins>=0&&isN(o.en)&&isN(o.can)))return false;
 if(!Object.values(o.inv).every(a=>Array.isArray(a)&&a.length===4&&a.every(isN)))return false;
 if(typeof o.scene!=='string'||!SCENES.includes(o.scene))return false;
 if(o.scene==='market'&&!(isO(o.mk)&&MK_PH.includes(o.mk.ph)&&Array.isArray(o.mk.front)))return false;
 if(o.mk!=null&&!isO(o.mk))return false;if(o.night!=null&&!isO(o.night))return false;if(o.today!=null&&!Array.isArray(o.today))return false;
 return true}catch(e){return false}}
function parse(str){try{const o=JSON.parse(str);if(isO(o)&&isO(o.mk)&&o.mk.ph==='photo')o.mk.ph='shop';/* 사진 3초 사이에 닫힌 저장은 가게부터(동전·날 그대로) */return valid(o)?o:null}catch(e){return null}}
const lsg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lss=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
function profCopy(){try{const b=JSON.parse(lsg('nr_bonus')||'{}');return b&&b.tb&&typeof b.tb.s==='string'?parse(b.tb.s):null}catch(e){return null}}
// 이 기기 저장·하루 시작 백업·프로필 사본 중에서 고른다: 이 기기 것이 멀쩡하면 그것과 프로필 사본 중 더 진행한 쪽, 깨졌으면 백업과 프로필 사본 중 더 진행한 쪽
function loadSave(){const main=parse(lsg(KEY)),bak=parse(lsg(BAK)),pc=profCopy();let pick=main||bak,why=main?'':bak?'bak':'';
 if(pc&&(!pick||prog(pc)>prog(pick)||(prog(pc)===prog(pick)&&(pc.t||0)>(pick.t||0)+5000))){pick=pc;why='profile'}
 if(!main&&lsg(KEY))lss('tb_broken_'+Date.now().toString(36),lsg(KEY));   // 깨진 원본은 지우지 않고 따로 남김
 return {s:pick,why}}
let saveErr=0,lastT=0,stale=false;
// 다른 창(탭)이 이 창보다 앞선 기록을 써 두었으면 그 기록(아니면 null). 기록은 절대 뒤로 가지 않는다(BK 12/24)
function diskNewer(){const d=parse(lsg(KEY));return d&&d.t!==lastT&&S&&prog(d)>=prog(S)?d:null}
function goStale(){if(stale)return;stale=true;modal=null}
function save(){if(!S||S._title||stale)return;if(diskNewer()){goStale();return}S.t=Date.now();S.n=(S.n||0)+1;const str=JSON.stringify(S);if(lss(KEY,str))lastT=S.t;else saveErr++;}
// 다른 창에서 이어 하던 기록을 이 창으로 불러온다(제목 화면부터)
function resumeHere(){const r=loadSave();if(r.s){S=r.s}lastT=(parse(lsg(KEY))||{}).t||0;stale=false;modal=null;DLG.length=0;cust.length=0;S._scene=S.scene;S._title=1;S._has=true;S.scene='title';bgKey=''}
addEventListener('storage',e=>{if(!ov||!S||stale)return;if(e.key===KEY&&e.newValue){const d=parse(e.newValue);if(d&&d.t!==lastT&&prog(d)>(S._title?prog(Object.assign({},S,{scene:S._scene||S.scene})):prog(S))){if(S._title)resumeHere();else goStale()}}});
function backup(){if(S&&!stale){const b=parse(lsg(BAK));if(!b||prog(b)<=prog(S))lss(BAK,JSON.stringify(S))}}
// 5락실 프로필로 사본 보내기(nr_bonus.tb → 'bonus-save' → 복구 코드 서버). 하루가 바뀔 때·장 마칠 때·살 때·닫을 때만(서버 부담)
function mirror(){if(!S||S._title)return;try{const b=JSON.parse(lsg('nr_bonus')||'{}')||{};const str=JSON.stringify(S);if(str.length>6000)return;
 const old=b.tb;if(stale||(old&&old.s===str))return;if(old&&typeof old.p==='number'&&old.p>prog(S))return;   // 프로필 사본은 절대 줄이지 않는다
 b.tb={v:V,p:prog(S),t:S.t||Date.now(),s:str};lss('nr_bonus',JSON.stringify(b));dispatchEvent(new Event('bonus-save'))}catch(e){}}
const ownIt=id=>{if(S.own[id])return true;try{const it=SHOP.find(x=>x.id===id);return !!(it&&window.Bonus&&Bonus.state().own['g:teotbat:'+it.k+':'+id])}catch(e){return false}};
const inv=t=>{const a=S.inv[t]||[0,0,0,0];return a[1]+a[2]+a[3]};
function addInv(t,q){const a=S.inv[t]=S.inv[t]||[0,0,0,0];a[q]++}
function takeInv(t){const a=S.inv[t];if(!a)return 0;for(let q=3;q>=1;q--)if(a[q]>0){a[q]--;return q}return 0}
const stage=p=>{if(p.s!==2)return -1;const d=CR[p.c].d;if(p.g>=d)return 3;if(p.g<.3)return 0;return p.g<d*.5?1:2};
const mature=p=>p.s===2&&p.c!=='gamja'&&p.g>=CR[p.c].d;
const ngReady=k=>S.ng[k]<=S.day;

// ───────── 화면
let botDum=false,botMiss=0;let ov=null,cv,cx,lo,lx,L=null,S=null,running=false,raf=0,last=0,acc=0,bgC=null,bgKey='',hits=[],texts=[],fontOK=false,dpr=1,speed=1,shake=0,opts={};
const ptr={down:false,x:0,y:0,id:null,hold:null,dx:0,dy:0,moved:false};
const FX=[],POP=[],DLG=[];let modal=null,hint='',mg=null,ball=null,cust=[],keys={},plyr=null,botOn=false,botT=0,noCap=false,lastStep=0,clock=0,dc=0,arrowT=0,endC0=null;

function layout(){const w=innerWidth,h=innerHeight;dpr=Math.min(2,devicePixelRatio||1);const Wd=Math.round(w*dpr),Hd=Math.round(h*dpr);
 let best=null;for(let s=14;s>=1;s--){const W=Math.floor(Wd/s),H=Math.floor(Hd/s);const pOK=W>=128&&H>=128+104,lOK=W>=128+2*46&&H>=128;
  if(pOK||lOK){best={s,W,H,mode:pOK&&(!lOK||Hd>Wd)?'P':'L'};break}}
 if(!best)best={s:1,W:Wd,H:Hd,mode:Hd>Wd?'P':'L'};
 const b=best;b.Wd=Wd;b.Hd=Hd;b.offX=Math.floor((Wd-b.W*b.s)/2);b.offY=Math.floor((Hd-b.H*b.s)/2);
 if(b.mode==='P'){// 세로: 위 상태줄 · 텃밭 128x128 · 그 아래 들·개울·동네 길(그림) · 맨 아래 상태·씨앗 · 대사는 맨 아래 위로
  b.ox=Math.floor((b.W-128)/2);b.oy=24;const by=b.H-38;b.bar={x:1,y:1,w:b.W-2,h:22};b.stat={x:2,y:by,w:b.W-4,h:14};b.seeds={x:2,y:by+16,w:b.W-4,h:20,dir:'h'};b.hint={x:b.W/2,y:by-10,w:b.W-6};b.mid={y:b.oy+132};b.dlg={x:2,y:b.H-66,w:b.W-4,h:64}}
 else{b.ox=Math.floor((b.W-128)/2);b.oy=Math.floor((b.H-128)/2);const lw=b.ox-4,rx=b.ox+131,rw=b.W-rx-3;b.left={x:2,y:b.oy,w:lw,h:128};b.right={x:rx,y:b.oy,w:rw,h:128};
  b.bar={x:2,y:b.oy,w:lw,h:40};b.stat={x:2,y:b.oy+44,w:lw,h:60};b.seeds={x:rx+2,y:b.oy+19,w:rw-4,h:64,dir:'v'};b.hint={x:b.W/2,y:b.oy+128-8,w:150,over:1};b.dlg={x:b.ox-Math.min(4,b.ox-4),y:b.oy+128-47,w:128+2*Math.min(4,b.ox-4),h:46}/* 왼쪽 '오늘 할 일'을 가리지 않게 텃밭 폭 안에서, 대신 4줄 높이 */}
 L=b;cv.width=Wd;cv.height=Hd;cv.style.width=w+'px';cv.style.height=h+'px';lo.width=b.W;lo.height=b.H;lx.imageSmoothingEnabled=false;cx.imageSmoothingEnabled=false;bgKey=''}

// ── 글자: 픽셀 화면 위에 실제 해상도로 쓴다(한글이 깨지지 않게)
const FONT='Jua, "Noto Sans KR", sans-serif';
const fs=size=>Math.max(size,13*dpr/L.s);   // 휴대폰에서도 글자는 13css px 이상
function tx(str,x,y,size,col,al,o){texts.push({str:String(str),x,y,size:fs(size),col:col||P.ink,al:al||'left',o:o||{}})}
function tw(str,size){cx.font=(fs(size)*L.s)+'px '+FONT;return cx.measureText(str).width/L.s}
function wrap(str,size,maxW){const out=[];for(const para of String(str).split('\n')){let line='';for(const ch of para){const t=line+ch;if(tw(t,size)>maxW&&line){let k=line.lastIndexOf(' ');if(k>0&&line.length-k<8){out.push(line.slice(0,k));line=line.slice(k+1)+ch}else{out.push(line);line=ch}}else line=t}out.push(line)}return out}
function flushText(){const s=L.s;cx.textBaseline='top';for(const t of texts){cx.font=(t.o.bold?'':'')+(t.size*s)+'px '+FONT;cx.textAlign=t.al;const X=L.offX+t.x*s,Y=L.offY+t.y*s;cx.globalAlpha=t.o.a==null?1:t.o.a;
  if(t.o.ol){cx.lineJoin='round';cx.lineWidth=Math.max(2,s*(t.o.olw||1.1));cx.strokeStyle=t.o.ol;cx.strokeText(t.str,X,Y)}cx.fillStyle=t.col;cx.fillText(t.str,X,Y)}cx.globalAlpha=1;texts=[]}

// ── 픽셀 판·단추
function occlude(x,y,w,h){if(texts.length)texts=texts.filter(t=>{const cy=t.y+t.size/2;return !(t.x>=x&&t.x<=x+w&&cy>=y&&cy<=y+h)})}
function panel(x,y,w,h,st){x|=0;y|=0;w|=0;h|=0;occlude(x,y,w,h);const c=st==='wood'?[P.wood,P.woodL,P.straw]:st==='dark'?[P.ink,P.navy,P.roof]:st==='green'?[P.leafD,P.leaf,P.leafL]:st==='red'?[P.redD,P.red,P.orange]:st==='dim'?[P.soilD,P.roof,P.roofL]:[P.wood,P.wall,P.white];
 lx.fillStyle=P.ink;lx.fillRect(x+1,y,w-2,h);lx.fillRect(x,y+1,w,h-2);lx.fillStyle=c[0];lx.fillRect(x+1,y+1,w-2,h-2);lx.fillStyle=c[1];lx.fillRect(x+2,y+2,w-4,h-4);lx.fillStyle=c[2];lx.fillRect(x+2,y+2,w-4,1)}
function btn(x,y,w,h,label,fn,o){o=o||{};const hot=ptr.down&&!o.off&&ptr.x>=x&&ptr.x<x+w&&ptr.y>=y&&ptr.y<y+h;panel(x,y+(hot?1:0),w,h,o.off?'dim':o.st||'green');
 if(o.icon){const ic=o.icon;lx.drawImage(ic,(x+(label?4:(w-ic.width)/2))|0,(y+(h-ic.height)/2+(hot?1:0))|0)}
 if(label)tx(label,x+(o.icon?w/2+o.icon.width/2+1:w/2),y+(h-(o.size||6))/2+(hot?1:0)-.4,o.size||6,o.off?P.snowS:o.col||P.white,'center',{ol:o.off?null:P.ink});
 if(!o.off)hits.push({x,y,w,h,fn,id:o.id||label})}
function img(c,x,y,fl){if(!c)return;x=Math.round(x);y=Math.round(y);if(fl){lx.save();lx.translate(x+c.width,y);lx.scale(-1,1);lx.drawImage(c,0,0);lx.restore()}else lx.drawImage(c,x,y)}

// ───────── 배경(장면·날·꾸미기마다 한 번 그려 둠)
function sp(){return Math.min(1,Math.max(0,(S.day-1)/7))}
function vn(x,y,sc,seed){const fx=x/sc,fy=y/sc,ix=Math.floor(fx),iy=Math.floor(fy),tx3=fx-ix,ty3=fy-iy,sx=tx3*tx3*(3-2*tx3),sy=ty3*ty3*(3-2*ty3),a=hash(ix,iy,seed),b=hash(ix+1,iy,seed),c=hash(ix,iy+1,seed),d=hash(ix+1,iy+1,seed);return (a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy}
function ground(g,X,Y,seed,spr){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const wx=X+x,wy=Y+y,n=hash(wx,wy,seed),m=hash(wx>>2,wy>>2,seed+1);
 let c=m<spr*.95?(n>.82?P.grassL:P.grass):(n>.85?P.straw:P.dry);if(n<.07)c=m<spr?P.leafD:P.strawD;
 const sn=vn(wx,wy,11,seed+5)*.8+vn(wx,wy,4,seed+7)*.2,th=.34*(1-spr)*(1-spr);if(sn<th)c=sn<th-.05?(n>.7?P.snowS:P.snow):(n>.5?P.snowS:c);g.fillStyle=c;g.fillRect(wx,wy,1,1)}}
function renderBg(){const key=S.scene==='market'?'m'+S.eq.cloth+L.W+'x'+L.H:'f'+S.day+S.eq.fence+L.W+'x'+L.H;if(key===bgKey&&bgC)return;bgKey=key;
 bgC=bgC||document.createElement('canvas');bgC.width=L.W;bgC.height=L.H;const g=bgC.getContext('2d');g.imageSmoothingEnabled=false;
 g.save();g.translate(L.ox,L.oy);const x0=Math.floor(-L.ox/16)-1,x1=Math.ceil((L.W-L.ox)/16)+1,y0=Math.floor(-L.oy/16)-1,y1=Math.ceil((L.H-L.oy)/16)+1,s2=sp();
 if(key[0]==='m'){marketBg(g,x0,x1,y0,y1)}else{
 for(let ty=y0;ty<y1;ty++)for(let tx2=x0;tx2<x1;tx2++){const X=tx2*16,Y=ty*16;const inW=tx2>=0&&tx2<8&&ty>=0&&ty<8;
  if(!inW){outerTile(g,tx2,ty,X,Y,s2);continue}
  if(ty===7){roadTile(g,X,Y);continue}
  ground(g,X,Y,1,s2);
  if((tx2<=1&&ty>=3&&ty<=6)){// 들: 마른 풀 포기
   for(let k=0;k<4;k++){const hx=X+2+Math.floor(hash(tx2,ty,k+20)*12),hy=Y+3+Math.floor(hash(tx2,ty,k+30)*11);g.fillStyle=s2>.5?P.leaf:P.strawD;g.fillRect(hx,hy,1,3);g.fillRect(hx+2,hy+1,1,2);g.fillStyle=s2>.5?P.leafL:P.straw;g.fillRect(hx+1,hy-1,1,4)}}
  if(ty===6&&tx2>=2&&tx2<=6){g.fillStyle=P.soilL;g.fillRect(X,Y+5,16,6);g.fillStyle=P.soil;for(let i=0;i<16;i+=3)g.fillRect(X+i,Y+6+(i%2),1,1)}
  if(ty===2&&tx2>=1&&tx2<=4){g.fillStyle=P.soilL;g.fillRect(X,Y+2,16,10);g.fillStyle=P.soil;for(let i=0;i<16;i+=4)g.fillRect(X+i,Y+4+(i%3),2,1)}
 }
 // 밭 둘레 짚 테두리
 g.fillStyle=P.strawD;g.fillRect(31,47,66,1);g.fillRect(31,96,66,1);g.fillRect(31,47,1,50);g.fillRect(96,47,1,50);
 house(g);chimney(g);jars(g);fences(g);landmarks(g,s2);}
 g.restore()}
// 밭 바깥: 같은 무늬를 줄줄이 깔지 않고 자리마다 다른 것(대숲·들판·짚단·순자네 담·개울·전봇대·먼 밭)
function outerTile(g,tx2,ty2,X,Y,s2){
 if(ty2===7){roadTile(g,X,Y);return}
 if(ty2<0){ground(g,X,Y,9,s2*.7);if(hash(tx2,ty2,4)>.6)tree(g,X+8,Y+14,s2);return}
 if(ty2>7){// 텃밭 아래(휴대폰 세로에서 보이는 곳): 둑 → 개울 → 들 → 먼 밭
  if(ty2===8){ground(g,X,Y,21,s2);reeds(g,X,Y,tx2,s2);return}
  if(ty2===9){stream(g,X,Y,tx2,s2);return}
  if(ty2===10){ground(g,X,Y,23,s2);if(hash(tx2,10,5)>.55)naengiTuft(g,X+4+Math.floor(hash(tx2,10,6)*6),Y+6,s2);reeds(g,X,Y,tx2+7,s2);return}
  farField(g,tx2,ty2,X,Y,s2);return}
 if(tx2<0){// 왼쪽: 위는 대숲, 아래는 들판과 짚단
  ground(g,X,Y,3,s2);if(ty2<=3)bamboo(g,X,Y,tx2,ty2);else if(tx2===-1&&ty2===5)stack(g,X+8,Y+13);else if(hash(tx2,ty2,9)>.5)naengiTuft(g,X+6,Y+8,s2);return}
 // 오른쪽: 순자 할머니네(돌담·지붕 모서리·빨랫줄)
 ground(g,X,Y,5,s2*.9);if(tx2===8)stoneWall(g,X,Y,ty2);else if(ty2<=1)neighborRoof(g,X,Y,tx2,ty2);else if(tx2===9&&ty2===3)laundry(g,X,Y);else if(tx2===9&&ty2===5){g.fillStyle=P.ink;g.fillRect(X+3,Y+5,9,9);g.fillStyle=P.jar;g.fillRect(X+4,Y+6,7,7);g.fillStyle=P.woodL;g.fillRect(X+5,Y+7,2,2)}}
function shade(g,x,y,w,h,a){g.globalAlpha=a||.28;g.fillStyle=P.ink;g.fillRect(x,y,w,h);g.globalAlpha=1}
function tree(g,x,y,s2){shade(g,x-5,y,12,2,.25);g.fillStyle=P.ink;g.fillRect(x-1,y-8,3,9);g.fillStyle=P.wood;g.fillRect(x,y-8,1,8);
 const c=s2>.5?[P.leafD,P.leaf,P.leafL]:[P.soilD,P.wood,P.woodL];g.fillStyle=P.ink;g.fillRect(x-6,y-16,13,9);g.fillRect(x-5,y-17,11,11);g.fillStyle=c[0];g.fillRect(x-5,y-16,11,8);g.fillStyle=c[1];g.fillRect(x-4,y-16,8,5);g.fillStyle=c[2];g.fillRect(x-3,y-15,3,2)}
function bamboo(g,X,Y,tx2,ty2){for(let k=0;k<3;k++){const x=X+2+k*5+Math.floor(hash(tx2,ty2,k)*2);shade(g,x+1,Y+13,3,2,.2);g.fillStyle=P.ink;g.fillRect(x-1,Y,3,16);g.fillStyle=k%2?P.leaf:P.leafD;g.fillRect(x,Y,1,16);g.fillStyle=P.leafL;for(let j=(tx2+ty2+k)%3;j<16;j+=5)g.fillRect(x,Y+j,1,1);
  g.fillStyle=P.leafD;g.fillRect(x+1,Y+3+k*3,3,1);g.fillRect(x-3,Y+8+k,3,1);g.fillStyle=P.leaf;g.fillRect(x+2,Y+2+k*3,2,1)}}
function stack(g,x,y){shade(g,x-6,y,14,2,.3);g.fillStyle=P.ink;g.fillRect(x-6,y-11,13,12);g.fillRect(x-4,y-14,9,3);g.fillStyle=P.strawD;g.fillRect(x-5,y-10,11,10);g.fillStyle=P.straw;g.fillRect(x-3,y-13,7,10);g.fillStyle=P.wood;g.fillRect(x-5,y-5,11,1);for(let i=-4;i<5;i+=2){g.fillStyle=P.strawD;g.fillRect(x+i,y-12,1,3)}}
function naengiTuft(g,x,y,s2){g.fillStyle=P.ink;g.fillRect(x-1,y,5,3);g.fillStyle=s2>.3?P.leaf:P.leafD;g.fillRect(x,y,3,2);g.fillRect(x+1,y-1,1,1);if(s2>.5){g.fillStyle=P.white;g.fillRect(x+1,y-2,1,1)}}
function reeds(g,X,Y,tx2,s2){for(let k=0;k<3;k++){if(hash(tx2,k,31)<.45)continue;const x=X+2+Math.floor(hash(tx2,k,32)*12);g.fillStyle=s2>.5?P.leaf:P.strawD;g.fillRect(x,Y+9,1,5);g.fillRect(x+2,Y+10,1,4);g.fillStyle=s2>.5?P.leafL:P.straw;g.fillRect(x+1,Y+8,1,6)}}
function stream(g,X,Y,tx2,s2){ground(g,X,Y,25,s2);const ice=s2<.35;for(let y=4;y<13;y++)for(let x=0;x<16;x++){const n=hash(X+x,Y+y,41),edge=y===4||y===12;g.fillStyle=edge?P.ink:ice?(n>.8?P.white:n<.12?P.snowS:P.vinyl):(n>.86?P.vinyl:n<.15?P.navy:P.blue);g.fillRect(X+x,Y+y,1,1)}
 if(ice){g.fillStyle=P.snowS;g.fillRect(X+3,Y+7,4,1);g.fillRect(X+6,Y+8,1,2);g.fillRect(X+11,Y+10,3,1)}
 if(tx2===3){// 나무다리
  g.fillStyle=P.ink;g.fillRect(X-1,Y+2,18,13);for(let x=0;x<16;x+=3){g.fillStyle=(x/3)%2?P.wood:P.woodL;g.fillRect(X+x,Y+3,2,11)}g.fillStyle=P.ink;g.fillRect(X-1,Y+5,18,1);g.fillRect(X-1,Y+11,18,1);shade(g,X,Y+14,16,2,.3)}
 if(tx2===6){g.fillStyle=P.ink;g.fillRect(X+4,Y+6,5,4);g.fillStyle=P.roofL;g.fillRect(X+5,Y+6,3,3);g.fillStyle=P.snowS;g.fillRect(X+5,Y+6,2,1)}}
function farField(g,tx2,ty2,X,Y,s2){// 먼 이웃 밭: 세 칸씩 묶어 무늬를 바꾼다(밭고랑·보리·묵은 땅·비닐하우스)
 const blk=Math.floor((tx2+20)/3)+ty2*7,k=Math.floor(hash(blk,ty2,51)*4);
 if(k===0){g.drawImage(TILE.till,X,Y);if(s2<.3){g.globalAlpha=.55;g.fillStyle=P.snow;g.fillRect(X,Y+2,16,3);g.fillRect(X,Y+10,16,2);g.globalAlpha=1}}
 else if(k===1){ground(g,X,Y,27,Math.max(.6,s2));for(let x=1;x<16;x+=3){g.fillStyle=P.leafD;g.fillRect(X+x,Y+2,1,12);g.fillStyle=s2>.4?P.leafL:P.leaf;g.fillRect(X+x,Y+2+((x+ty2)%4),1,3)}}
 else if(k===2){ground(g,X,Y,29,s2*.6)}
 else{ground(g,X,Y,33,s2);g.fillStyle=P.ink;g.fillRect(X,Y+3,16,12);for(let x=0;x<16;x++){g.fillStyle=x%5===0?P.roofL:P.vinyl;g.fillRect(X+x,Y+4,1,10)}g.fillStyle=P.white;g.fillRect(X,Y+4,16,1);shade(g,X,Y+15,16,1,.3)}
 if(hash(tx2,ty2,53)>.86){g.fillStyle=P.strawD;g.fillRect(X,Y+15,16,1)}}
function stoneWall(g,X,Y,ty2){// 돌담: 둥근 돌을 엇갈려 쌓고 위에 기와
 for(let y=0;y<16;y+=4)for(let x=(y/4)%2?-2:0;x<8;x+=5){g.fillStyle=P.ink;g.fillRect(X+4+x,Y+y,5,4);g.fillStyle=hash(X+x,Y+y,61)>.5?P.roofL:P.snowS;g.fillRect(X+5+x,Y+y+1,3,2)}
 g.fillStyle=P.ink;g.fillRect(X+3,Y,1,16);g.fillStyle=P.roof;g.fillRect(X+4,Y,2,16);shade(g,X+12,Y,3,16,.22)}
function neighborRoof(g,X,Y,tx2,ty2){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const yy=Y+y,k=(X+x+Math.floor(yy/4)*2)%6;let c=P.roof;if(yy%4===0)c=P.ink;else if(k===0||yy%4===1)c=P.roofL;g.fillStyle=c;g.fillRect(X+x,yy,1,1)}if(ty2===1){g.fillStyle=P.ink;g.fillRect(X,Y+13,16,1);shade(g,X,Y+14,16,2,.3)}}
function laundry(g,X,Y){g.fillStyle=P.wood;g.fillRect(X+1,Y+2,1,13);g.fillRect(X+14,Y+2,1,13);g.fillStyle=P.ink;g.fillRect(X+1,Y+4,14,1);g.fillStyle=P.white;g.fillRect(X+3,Y+5,4,5);g.fillStyle=P.blue;g.fillRect(X+9,Y+5,3,4);g.fillStyle=P.red;g.fillRect(X+9,Y+8,3,1)}
function landmarks(g,s2){// 처마 그늘·장독 그림자·전봇대·밭 모서리 감나무 그늘
 shade(g,2,19,76,2,.3);shade(g,6,32,68,3,.18);shade(g,86,30,26,3,.25);
 // 전봇대(길가) + 전깃줄
 const pole=(x)=>{shade(g,x+1,126,7,2,.3);g.fillStyle=P.ink;g.fillRect(x-1,96,4,31);g.fillStyle=P.wood;g.fillRect(x,97,2,29);g.fillStyle=P.ink;g.fillRect(x-4,99,10,2);g.fillStyle=P.woodL;g.fillRect(x-3,99,8,1)};
 pole(130);pole(-10);g.fillStyle=P.ink;for(let x=131;x<200;x++)g.fillRect(x,100+Math.round(Math.sin((x-131)/69*Math.PI)*4),1,1);for(let x=-70;x<-9;x++)g.fillRect(x,100+Math.round(Math.sin((x+70)/61*Math.PI)*4),1,1)}
function roadTile(g,X,Y){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const n=hash(X+x,Y+y,12);g.fillStyle=n>.9?P.soilL:n<.08?P.soilD:P.soil;g.fillRect(X+x,Y+y,1,1)}g.fillStyle=P.soilD;g.fillRect(X,Y+4,16,1);g.fillRect(X,Y+11,16,1);
 if(hash(X,Y,13)>.6){g.fillStyle=P.soilL;g.fillRect(X+3+Math.floor(hash(X,Y,14)*9),Y+7,2,1)}if(hash(X,Y,15)>.75){g.fillStyle=P.roofL;g.fillRect(X+Math.floor(hash(X,Y,16)*14),Y+13,1,1)}}
function house(g){// 기와지붕(처마 끝이 살짝 들림)·창호지 문·마루
 g.fillStyle=P.ink;g.fillRect(-2,-40,84,62);
 for(let y=-38;y<18;y++){for(let x=-1;x<81;x++){const row=Math.floor((y+40)/4),k=(x+row*2)%6;let c=P.roof;if((y+40)%4===0)c=P.ink;else if(k===0)c=P.roofL;else if(k===5)c=P.ink;else if((y+40)%4===1)c=P.roofL;g.fillStyle=c;g.fillRect(x,y,1,1)}}
 g.fillStyle=P.roofL;g.fillRect(-1,17,82,1);g.fillStyle=P.ink;g.fillRect(-3,18,86,1);g.fillRect(-4,15,3,3);g.fillRect(81,15,3,3);g.fillStyle=P.roof;g.fillRect(-3,15,2,2);g.fillRect(81,15,2,2);
 g.fillStyle=P.wall;g.fillRect(2,19,76,6);for(const px of [2,22,40,58,76]){g.fillStyle=P.wood;g.fillRect(px,19,2,6)}
 for(const [a,b] of [[4,22],[24,40],[42,58],[60,76]]){g.fillStyle=P.white;g.fillRect(a+1,19,b-a-2,5);g.fillStyle=P.woodL;for(let x=a+1;x<b-1;x+=3)g.fillRect(x,19,1,5);g.fillRect(a+1,21,b-a-2,1)}
 g.fillStyle=P.woodL;g.fillRect(6,25,68,7);g.fillStyle=P.wood;for(let x=6;x<74;x+=4)g.fillRect(x,25,1,7);g.fillRect(6,31,68,1);g.fillStyle=P.ink;g.fillRect(6,32,68,1);g.fillRect(8,33,2,2);g.fillRect(70,33,2,2);
 g.fillStyle=P.roofL;g.fillRect(33,33,14,3);g.fillStyle=P.snowS;g.fillRect(34,33,12,1);
 // 마루 위 할머니 흰 고무신
 g.fillStyle=P.white;g.fillRect(36,30,3,2);g.fillRect(40,30,3,2);g.fillStyle=P.ink;g.fillRect(36,32,7,1)}
function chimney(g){// 굴뚝(지붕 오른쪽): 아궁이 연기가 올라온다
 g.fillStyle=P.ink;g.fillRect(66,-4,10,14);g.fillStyle=P.soil;g.fillRect(67,-2,8,11);g.fillStyle=P.soilL;g.fillRect(67,-2,8,1);for(let y=1;y<9;y+=3){g.fillStyle=P.soilD;g.fillRect(67,y,8,1)}g.fillStyle=P.roof;g.fillRect(65,-5,12,2);g.fillStyle=P.ink;g.fillRect(65,-3,12,1);g.globalAlpha=.3;g.fillStyle=P.ink;g.fillRect(76,0,2,10);g.globalAlpha=1}
function jars(g){// 장독대
 g.fillStyle=P.ink;g.fillRect(85,7,26,24);g.fillStyle=P.roof;g.fillRect(86,8,24,22);g.fillStyle=P.roofL;for(let i=0;i<5;i++)g.fillRect(87+i*5,9+(i%2)*9,4,3);
 const jar=(x,y,r)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j*1.15);if(d<=r+.3){g.fillStyle=d>r-.8?P.ink:(i<-r/3&&j<0?P.woodL:P.jar);g.fillRect(x+i,y+j,1,1)}}g.fillStyle=P.ink;g.fillRect(x-r+2,y-r,2*r-3,2);g.fillStyle=P.soilD;g.fillRect(x-r+3,y-r,2*r-5,1)};
 jar(92,14,5);jar(104,14,5);jar(90,24,4);jar(100,24,4);jar(108,25,3);
 g.fillStyle=P.snow;g.fillRect(90,8,4,1);g.fillRect(102,8,3,1)}
function fences(g){const st=S.eq.fence,post=st==='fpaint'?P.blue:P.strawD,rail=st==='fpaint'?P.white:P.straw;
 // 오른쪽 울타리(순자 할머니네와 경계) + 아래 울타리(문 자리 비움)
 for(let y=48;y<110;y+=5){g.fillStyle=P.ink;g.fillRect(113,y-1,4,6);g.fillStyle=post;g.fillRect(114,y,2,5)}g.fillStyle=rail;g.fillRect(112,58,6,1);g.fillRect(112,84,6,1);
 for(let x=0;x<128;x+=5){if(x>=46&&x<82)continue;g.fillStyle=P.ink;g.fillRect(x-1,103,4,9);g.fillStyle=post;g.fillRect(x,104,2,7)}g.fillStyle=rail;g.fillRect(0,106,46,1);g.fillRect(82,106,46,1);
 if(st==='fflower'){for(let i=0;i<14;i++){const x=i<7?3+i*6:84+(i-7)*6;g.fillStyle=P.leaf;g.fillRect(x,105,3,1);g.fillStyle=i%2?P.red:P.white;g.fillRect(x+1,104,1,1)}for(let y=52;y<106;y+=9){g.fillStyle=P.leaf;g.fillRect(112,y,1,3);g.fillStyle=P.red;g.fillRect(112,y,1,1)}}
 // 순자 할머니네 마당 한 귀퉁이(작은 장독·빨랫줄)
 g.fillStyle=P.jar;g.fillRect(121,93,5,5);g.fillStyle=P.ink;g.fillRect(120,92,7,1);}
function stallGoods(g,X,k,y0){// 옆 좌판 물건: 생선·뻥튀기·귤·나물
 for(let i=0;i<5;i++){const x=X+4+i*5,y=y0||15;g.fillStyle=P.ink;
  if(k===0){g.fillRect(x-1,y+3,6,3);g.fillStyle=P.roofL;g.fillRect(x,y+4,4,1);g.fillStyle=P.white;g.fillRect(x,y+3,3,1);g.fillStyle=P.ink;g.fillRect(x,y+4,1,1)}
  else if(k===1){g.fillRect(x-1,y,5,6);g.fillStyle=P.white;g.fillRect(x,y+1,3,4);g.fillStyle=P.straw;g.fillRect(x+1,y+2,1,1)}
  else if(k===2){g.fillRect(x-1,y+2,5,4);g.fillStyle=P.orange;g.fillRect(x,y+3,3,2);g.fillStyle=P.coin;g.fillRect(x,y+3,1,1)}
  else{g.fillRect(x-1,y+2,5,4);g.fillStyle=i%2?P.leaf:P.leafD;g.fillRect(x,y+3,3,2);g.fillStyle=P.leafL;g.fillRect(x+1,y+2,1,1)}}}
function marketProps(g){// 장터 바닥: 돌길·우물·정자나무·그림 간판·리어카·광주리, 흙 얼룩
 for(let i=0;i<40;i++){const x=Math.floor(hash(i,3,71)*200)-40,y=Math.floor(hash(i,4,71)*200)-10,w=4+Math.floor(hash(i,5,71)*8);g.globalAlpha=.35;g.fillStyle=i%3?P.soilD:P.soilL;g.fillRect(x,y,w,2);g.fillRect(x+1,y+2,w-2,1);g.globalAlpha=1;if(i%4===0){g.fillStyle=P.strawD;g.fillRect(x+2,y-2,3,1)}}
 for(let x=-60;x<200;x+=6){const o=(Math.floor(x/6)%2)*3;for(const yy of [113,118]){g.fillStyle=P.ink;g.fillRect(x,yy+(yy===118?o%2:0),6,5);g.fillStyle=hash(x,yy,73)>.5?P.roofL:P.snowS;g.fillRect(x+1,yy+1+(yy===118?o%2:0),4,3);g.fillStyle=P.white;g.fillRect(x+1,yy+1+(yy===118?o%2:0),1,1)}}
 // 우물(왼쪽)
 shade(g,-4,111,18,3,.3);g.fillStyle=P.ink;g.fillRect(-4,99,17,13);for(let x=-3;x<12;x+=3){g.fillStyle=(x%2)?P.roofL:P.snowS;g.fillRect(x,100,2,11)}g.fillStyle=P.navy;g.fillRect(-1,101,9,4);g.fillStyle=P.blue;g.fillRect(0,102,3,1);
 g.fillStyle=P.ink;g.fillRect(-4,86,2,14);g.fillRect(11,86,2,14);g.fillRect(-4,85,17,2);g.fillStyle=P.wood;g.fillRect(-3,87,1,12);g.fillRect(12,87,1,12);g.fillRect(-3,86,15,1);g.fillStyle=P.ink;g.fillRect(4,87,1,6);g.fillStyle=P.woodL;g.fillRect(2,93,5,4);g.fillStyle=P.ink;g.fillRect(2,97,5,1);
 // 정자나무(오른쪽 아래)
 shade(g,108,123,24,3,.3);g.fillStyle=P.ink;g.fillRect(117,98,8,26);g.fillStyle=P.wood;g.fillRect(118,99,6,25);g.fillStyle=P.woodL;g.fillRect(119,100,1,22);
 for(const [cx,cy,r] of [[121,90,13],[110,94,8],[132,94,8],[121,80,8]])for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const d=Math.hypot(x,y*1.2);if(d<=r){const n=hash(cx+x,cy+y,75);g.fillStyle=d>r-1?P.ink:n>.75?P.leafL:n<.3?P.leafD:P.leaf;if(sp()<.35&&n>.6&&d<=r-1)g.fillStyle=P.wood;g.fillRect(cx+x,cy+y,1,1)}}
 // 그림 간판(글자 없이 채소 그림)
 shade(g,1,58,16,2,.3);g.fillStyle=P.ink;g.fillRect(0,40,17,14);g.fillStyle=P.woodL;g.fillRect(1,41,15,12);g.drawImage(BUNDLE.spinach,2,40);g.fillStyle=P.ink;g.fillRect(2,54,2,5);g.fillRect(13,54,2,5);
 // 아래쪽 멍석 줄: 할머니들이 펼쳐 놓은 광주리(휴대폰 세로 가운데 빈 흙 띠를 채움)
 if(L.mode==='P')for(let x=-56;x<200;x+=34){if(x>70&&x<126)continue;shade(g,x,142,30,3,.28);g.fillStyle=P.ink;g.fillRect(x,133,30,10);g.fillStyle=P.straw;g.fillRect(x+1,134,28,8);g.fillStyle=P.strawD;for(let k=0;k<28;k+=3)g.fillRect(x+1+k,134+(k%2),1,7);
  for(let j=0;j<2;j++){const bx=x+3+j*14,t=['naengi','spinach','yeolmu','sangchu'][(Math.abs(Math.floor(x/34))+j)%4];g.fillStyle=P.ink;g.fillRect(bx,136,11,6);g.fillStyle=P.woodL;g.fillRect(bx+1,137,9,4);g.drawImage(BUNDLE[t],bx-1,128,13,13)}}
 // 리어카·광주리(아래쪽, 휴대폰 세로에서 보임)
 shade(g,84,155,30,3,.3);g.fillStyle=P.ink;g.fillRect(84,140,28,13);g.fillStyle=P.wood;g.fillRect(85,141,26,11);g.fillStyle=P.woodL;g.fillRect(85,141,26,2);for(let i=0;i<4;i++)g.drawImage(BUNDLE[['yeolmu','sangchu','jjokpa','naengi'][i]],86+i*6,131);g.fillStyle=P.ink;g.fillRect(111,145,12,1);
 for(const wx of [90,106]){g.fillStyle=P.ink;g.fillRect(wx-3,150,7,7);g.fillStyle=P.roofL;g.fillRect(wx-2,151,5,5);g.fillStyle=P.ink;g.fillRect(wx,153,1,1)}
 for(const [bx,by] of [[8,140],[26,146]]){shade(g,bx,by+9,16,2,.3);g.drawImage(ICON.basket,bx,by);g.drawImage(BUNDLE.spinach,bx+1,by-6)}}
function marketBg(g,x0,x1,y0,y1){
 for(let ty=y0;ty<y1;ty++)for(let tx2=x0;tx2<x1;tx2++)roadTile(g,tx2*16,ty*16);
 // 뒤쪽 다른 좌판들(파랑·주황 천막) — 화면 폭 전체
 for(let x=Math.floor(-L.ox/36)*36-36;x<L.W-L.ox+36;x+=36){if(x+34>84&&x<130)continue;const c=(Math.abs(Math.floor(x/36))%2)?P.blue:P.orange,X=x;shade(g,X,16,33,3,.25);g.fillStyle=P.ink;g.fillRect(X-1,3,34,13);g.fillStyle=c;g.fillRect(X,4,32,10);g.fillStyle=P.white;for(let i=0;i<32;i+=8)g.fillRect(X+i,4,4,10);
  g.fillStyle=P.woodL;g.fillRect(X+2,18,28,6);g.fillStyle=P.ink;g.fillRect(X+2,24,28,1);stallGoods(g,X,Math.abs(Math.floor(x/36))%4)}
 // 아래쪽 좌판 줄(휴대폰 세로에서 보이는 곳)
 for(let x=Math.floor(-L.ox/36)*36-18;x<L.W-L.ox+36;x+=36){const X=x,c=(Math.abs(Math.floor(x/36))%2)?P.orange:P.leaf;g.fillStyle=P.ink;g.fillRect(X-1,168,34,13);g.fillStyle=c;g.fillRect(X,169,32,10);g.fillStyle=P.white;for(let i=0;i<32;i+=8)g.fillRect(X+i,169,4,10);shade(g,X,181,33,3,.25);g.fillStyle=P.woodL;g.fillRect(X+2,183,28,6);g.fillStyle=P.ink;g.fillRect(X+2,189,28,1);stallGoods(g,X,(Math.abs(Math.floor(x/36))+1)%4,180)}
 // 국밥집(오른쪽 위): 벽·미닫이문·큰 가마솥
 g.fillStyle=P.ink;g.fillRect(85,-8,46,38);for(let y=-7;y<0;y++){g.fillStyle=(y%2)?P.roof:P.roofL;g.fillRect(86,y,44,1)}g.fillStyle=P.wall;g.fillRect(86,0,44,29);g.fillStyle=P.wood;g.fillRect(86,0,44,2);g.fillStyle=P.woodL;g.fillRect(88,12,18,17);g.fillStyle=P.white;g.fillRect(89,13,7,15);g.fillRect(98,13,7,15);g.fillStyle=P.woodL;g.fillRect(89,20,7,1);g.fillRect(98,20,7,1);
 g.fillStyle=P.ink;g.fillRect(89,3,38,8);g.fillStyle=P.wood;g.fillRect(90,4,36,6);
 g.fillStyle=P.ink;g.fillRect(108,19,19,11);g.fillStyle=P.roof;g.fillRect(109,20,17,6);g.fillStyle=P.roofL;g.fillRect(110,20,15,1);g.fillStyle=P.orange;g.fillRect(112,27,11,2);g.fillStyle=P.red;g.fillRect(114,28,7,1);
 // 우리 좌판: 탁자 + 천막(꾸미기 색)
 const cl=S.eq.cloth,c1=cl==='cred'?P.red:cl==='cblue'?P.blue:cl==='cflower'?P.wall:P.wall,c2=cl==='cred'?P.white:cl==='cblue'?P.white:cl==='cflower'?P.wall:P.snowS;
 g.fillStyle=P.ink;g.fillRect(19,39,90,14);for(let x=20;x<108;x++){const k=Math.floor((x-20)/8)%2;g.fillStyle=k?c2:c1;g.fillRect(x,40,1,12)}
 if(cl==='cflower')for(let i=0;i<10;i++){g.fillStyle=i%2?P.red:P.purple;g.fillRect(24+i*9,43+(i%2)*4,2,2);g.fillStyle=P.leaf;g.fillRect(26+i*9,44+(i%2)*4,1,1)}
 for(let x=20;x<108;x+=4){g.fillStyle=P.ink;g.fillRect(x,52,3,2);g.fillStyle=(Math.floor((x-20)/8)%2)?c2:c1;g.fillRect(x,52,2,1)}
 shade(g,20,54,88,5,.22);g.fillStyle=P.wood;g.fillRect(22,52,2,28);g.fillRect(104,52,2,28);
 // 덤 단골 선물(겉모습): 밀짚모자·부채·손글씨 간판(글자 없이 크레용 그림)
 const gf=S.gift||{};if(gf.hat){g.fillStyle=P.ink;g.fillRect(16,57,15,3);g.fillRect(19,54,9,4);g.fillStyle=P.straw;g.fillRect(17,58,13,1);g.fillRect(20,55,7,3);g.fillStyle=P.red;g.fillRect(20,57,7,1)}
 if(gf.fan){g.fillStyle=P.ink;g.fillRect(99,55,13,7);g.fillRect(101,53,9,2);for(let i=0;i<11;i++){g.fillStyle=i%2?P.red:P.white;g.fillRect(100+i,56-(i>1&&i<9?1:0),1,5)}g.fillStyle=P.wood;g.fillRect(105,61,1,4)}
 if(gf.sign){g.fillStyle=P.ink;g.fillRect(48,28,32,12);g.fillStyle=P.wall;g.fillRect(49,29,30,10);g.drawImage(BUNDLE.sangchu,49,27,10,10);g.fillStyle=P.red;g.fillRect(62,31,2,2);g.fillRect(65,31,2,2);g.fillRect(62,33,5,2);g.fillRect(63,35,3,1);g.fillStyle=P.coin;g.fillRect(70,30,5,5);g.fillStyle=P.orange;g.fillRect(69,32,1,1);g.fillRect(75,32,1,1);g.fillRect(72,29,1,1);g.fillRect(72,35,1,1);g.fillStyle=P.wood;g.fillRect(52,40,1,0)}
 // 멍석(손님 서는 자리)
 g.fillStyle=P.ink;g.fillRect(14,94,100,16);for(let y=95;y<109;y++)for(let x=15;x<113;x++){g.fillStyle=(x+y)%4<2?P.straw:P.strawD;g.fillRect(x,y,1,1)}shade(g,19,82,90,3,.25);marketProps(g)
 g.fillStyle=P.ink;g.fillRect(19,69,90,13);g.fillStyle=P.woodL;g.fillRect(20,70,88,6);g.fillStyle=P.wood;g.fillRect(20,76,88,5);for(let x=20;x<108;x+=11)g.fillRect(x,70,1,6);g.fillStyle=P.ink;g.fillRect(24,82,2,8);g.fillRect(102,82,2,8)}

// ───────── 등장 물체 그리기
function drawPlots(){for(let i=0;i<12;i++){const p=S.plots[i],c=PLOT(i),X=L.ox+c.x*16,Y=L.oy+c.y*16;
 if(p.s===0)img(TILE.hard[Math.min(2,p.h)],X,Y);else img(p.s===2&&p.w?TILE.wet:TILE.till,X,Y)}}
function cropEnts(){for(let i=0;i<12;i++){const p=S.plots[i],c=PLOT(i),X=L.ox+c.x*16,Y=L.oy+c.y*16;
 if(p.s===2)ENT.push({y:Y+15,draw:()=>{const st=stage(p),md=p.fr?2:p.th&&!p.w?1:0,sh=ptr.hold&&ptr.hold.k==='plot'&&ptr.hold.i===i?ptr.hold:null;let ox2=0,oy2=0,sq=0;
  if(sh&&sh.t>0){const a=Math.min(1,sh.t/HOLD);ox2=Math.sin(clock*40)*a*1.5;sq=a}
  if(p.wig>0){ox2+=Math.sin(p.wig*30)*1.2;p.wig-=STEP}
  else if(!sh&&mature(p)&&p.c!=='gamja'){const ph=(clock*.45+i*.37)%1;if(ph<.16)ox2+=Math.round(Math.sin(ph/.16*Math.PI*3)*1)}// 다 큰 작물은 가끔 살랑: 눌러 보고 싶게
  const cimg=CROP[p.c+st+md+(p.q>=3?3:2)];if(cimg){if(sq>0){lx.drawImage(cimg,Math.round(X+ox2),Math.round(Y-sq*2),16,16+Math.round(sq*2))}else img(cimg,X+ox2,Y+oy2)}
  if(p.cv)img(TILE.cover,X,Y)}});
 if(p.pop>0)p.pop-=STEP}}
function drawNg(){for(let k=0;k<3;k++){const c=NG[k],X=L.ox+c.x*16,Y=L.oy+c.y*16,r=ngReady(k);const sh=ptr.hold&&ptr.hold.k==='ng'&&ptr.hold.i===k?ptr.hold:null,a=sh?Math.min(1,sh.t/HOLD):0;
 ENT.push({y:Y+15,draw:()=>img(CROP['naengi'+(r?3:1)+'0'+3],X+(a?Math.sin(clock*40)*a*1.5:0),Y-(a*2|0))})}}
const ENT=[];
function foot(x,y,w){w+=2;lx.globalAlpha=.38;lx.fillStyle=P.ink;lx.fillRect(Math.round(x-w/2),Math.round(y-1),w,2);lx.fillRect(Math.round(x-w/2)+1,Math.round(y-2),w-2,1);lx.globalAlpha=1}
function person(k,x,y,dir,fr,pose,flip){const m=PEOPLE[k];if(!m)return;const c=pose?m[pose]:m[(dir===3?2:dir)+''+fr];ENT.push({y,draw:()=>{foot(x,y,10);img(c,x-7,y-17,dir===3||flip)}})}
function drawScene(){ENT.length=0;const X=L.ox,Y=L.oy;
 if(S.scene!=='market'){cropEnts();drawNg();
  // 펌프(눌러서 물 받기)
  ENT.push({y:Y+46,draw:()=>{foot(X+9,Y+47,14);const pu=plyr&&plyr.pump>0?Math.sin(plyr.pump*18)>0:false;lx.fillStyle=P.ink;lx.fillRect(X+3,Y+30,7,17);lx.fillStyle=P.navy;lx.fillRect(X+4,Y+31,5,15);lx.fillStyle=P.roofL;lx.fillRect(X+5,Y+32,1,13);
   lx.fillStyle=P.ink;lx.fillRect(X+9,Y+34,5,3);lx.fillStyle=P.navy;lx.fillRect(X+9,Y+35,4,1);lx.fillStyle=P.ink;if(pu){lx.fillRect(X+2,Y+28,9,2)}else{lx.fillRect(X+1,Y+24,2,7);lx.fillRect(X+2,Y+29,6,2)}
   lx.fillStyle=P.ink;lx.fillRect(X+8,Y+41,9,6);lx.fillStyle=P.roofL;lx.fillRect(X+9,Y+42,7,4);lx.fillStyle=S.can<5?P.blue:P.vinyl;lx.fillRect(X+10,Y+43,5,2)}});
  // 감나무(까치밥 두 알)
  ENT.push({y:Y+46,draw:()=>{foot(X+118,Y+47,16);lx.fillStyle=P.ink;lx.fillRect(X+115,Y+26,5,21);lx.fillStyle=P.wood;lx.fillRect(X+116,Y+27,3,19);const br=[[117,27,-6,-8],[118,28,6,-9],[117,22,-8,-4],[119,24,7,-3],[117,30,-5,-2]];
   for(const [bx,by,dx,dy] of br){const n=Math.max(Math.abs(dx),Math.abs(dy));for(let i=0;i<=n;i++){const px=X+bx+Math.round(dx*i/n),py=Y+by+Math.round(dy*i/n);lx.fillStyle=P.ink;lx.fillRect(px-1,py,3,1);lx.fillStyle=P.wood;lx.fillRect(px,py,1,1)}}
   const sp2=sp();if(sp2>.6){lx.fillStyle=P.leafL;for(const [a,b] of [[111,19],[124,18],[109,26],[125,23]])lx.fillRect(X+a,Y+b,2,1)}
   for(const [a,b] of [[110,20],[124,21]]){lx.fillStyle=P.ink;lx.fillRect(X+a-1,Y+b-1,5,5);lx.fillStyle=P.orange;lx.fillRect(X+a,Y+b,3,3);lx.fillStyle=P.coin;lx.fillRect(X+a,Y+b,1,1)}}});
  // 허수아비(모자는 꾸미기)
  const scx=X+6*16+8,scy=Y+4*16+14;ENT.push({y:scy,draw:()=>{foot(scx,scy+1,10);const wob=(S.ev.scw||0)>0?Math.sin(clock*25)*1:0;lx.fillStyle=P.ink;lx.fillRect(scx-1,scy-18,3,19);lx.fillRect(scx-8,scy-13,17,3);lx.fillStyle=P.wood;lx.fillRect(scx,scy-17,1,18);lx.fillRect(scx-7,scy-12,15,1);
   lx.fillStyle=P.ink;lx.fillRect(scx-4,scy-12,9,8);lx.fillStyle=P.straw;lx.fillRect(scx-3,scy-11,7,6);lx.fillStyle=P.red;lx.fillRect(scx-3,scy-9,7,1);
   lx.fillStyle=P.ink;lx.fillRect(scx-3+wob,scy-19,7,6);lx.fillStyle=P.wall;lx.fillRect(scx-2+wob,scy-18,5,4);lx.fillStyle=P.ink;lx.fillRect(scx-1+wob,scy-17,1,1);lx.fillRect(scx+1+wob,scy-17,1,1);lx.fillRect(scx-1+wob,scy-15,3,1);
   if(!(mg&&mg.hat))drawHat(scx+wob+(S.ev['d5hat']==='lost'?2:0),scy-19,S.eq.hat,S.ev['d5hat']==='lost')}});
  // 순자 할머니(울타리 너머)
  if(npc.sunja)person('sunja',X+122,Y+64,0,Math.floor(clock*2)%2?0:0,null);
  if(npc.kid)person('kid',npc.kid.x,npc.kid.y,npc.kid.dir,npc.kid.fr||0,null);
  if(ball)ENT.push({y:ball.y+2,draw:()=>{const bx=Math.round(ball.x),by=Math.round(ball.y-ball.z);lx.fillStyle='rgba(42,28,22,.35)';lx.fillRect(Math.round(ball.x)-2,Math.round(ball.y)+1,5,1);lx.fillStyle=P.ink;lx.fillRect(bx-3,by-2,7,5);lx.fillRect(bx-2,by-3,5,7);lx.fillStyle=P.white;lx.fillRect(bx-2,by-2,5,5);lx.fillStyle=P.red;lx.fillRect(bx-2,by,5,1);lx.fillRect(bx,by-2,1,5)}});
 }else drawMarketEnts();
 for(const w of WALK)person(w.who,w.x,w.y,w.vx<0?3:2,Math.floor(w.t*6)%2?1:2,null);
 if(L.mode==='P'&&S.scene!=='market')belowLife();
 if(plyr)drawPlayer();
 if(mg)ENT.push({y:mg.y+20,draw:()=>{const fl=mg.st==='fly'||mg.st==='out'||mg.st==='in',im=fl?(Math.floor(clock*12)%2?MAG.fly0:MAG.fly1):(mg.st==='peck'&&Math.floor(clock*6)%2?MAG.sit1:MAG.sit0);img(im,mg.x-6,mg.y-9,mg.vx<0);
  if(mg.hat){drawHat(mg.x+(mg.vx<0?-4:4),mg.y-4,S.eq.hat,false)}}});
 ENT.sort((a,b)=>a.y-b.y);for(const e of ENT)e.draw()}
function drawHat(x,y,k,tilt){x=Math.round(x);y=Math.round(y);lx.fillStyle=P.ink;
 if(k==='hknit'){lx.fillRect(x-4,y-3,9,5);lx.fillStyle=P.red;lx.fillRect(x-3,y-2,7,3);lx.fillStyle=P.white;lx.fillRect(x-3,y,7,1);lx.fillRect(x,y-4,1,1)}
 else if(k==='hred'){lx.fillRect(x-4,y-3,8,4);lx.fillRect(x+3,y,4,2);lx.fillStyle=P.red;lx.fillRect(x-3,y-2,6,2);lx.fillStyle=P.redD;lx.fillRect(x+3,y,3,1)}
 else{lx.fillRect(x-6,y-1+(tilt?1:0),13,3);lx.fillRect(x-3,y-4,7,4);lx.fillStyle=P.straw;lx.fillRect(x-5,y+(tilt?1:0),11,1);lx.fillRect(x-2,y-3,5,3);lx.fillStyle=P.red;lx.fillRect(x-2,y-1,5,1)}}
function drawPlayer(){const p=plyr,mv=p.moving,fr=mv?(Math.floor(p.wt*7)%2?1:2):0;let pose=null;
 if(p.act>0&&(p.actK==='pull'||p.actK==='dig'||p.actK==='plant'))pose=p.dir===1?'crouchB':'crouch';
 const lean=p.act>0&&(p.actK==='pull'||p.actK==='dig')&&p.act<.24?Math.round(2*Math.sin(p.act/.24*Math.PI)):0;if(lean)pose=p.dir===0?'up':null;// 쑥 뽑을 때: 쪼그렸다가 뒤로 젖히기
 if(ptr.hold&&ptr.hold.arr)pose=p.dir===1?'crouchB':'crouch';
 if(S.scene==='night'||p.sit)pose='sit';
 const x=Math.round(p.x),y=Math.round(p.y)+(lean&&p.dir===1?lean:-lean);const m=PEOPLE.me;let c=pose?m[pose]:m[(p.dir===3?2:p.dir)+''+fr];
 ENT.push({y,draw:()=>{foot(x,y,10);
  const sq=p.sq>0?p.sq:0;if(sq>0){lx.save();if(p.dir===3){lx.translate(x+7,y-17+Math.round(sq*3));lx.scale(-1,1);lx.drawImage(c,0,0,14,18-Math.round(sq*3))}else lx.drawImage(c,x-7,y-17+Math.round(sq*3),14,18-Math.round(sq*3));lx.restore()}else img(c,x-7,y-17,p.dir===3);
  // 손에 든 도구(호미·물뿌리개)
  // 호미: 치켜들기(뒤로 높이) → 내려찍기(앞으로 낮게) → 따라 내려감, 세 장
  if(p.act>0&&p.actK==='hoe'){const f=p.dir===3?-1:1,ph=p.act>.26?0:p.act>.16?1:2,hx=[-4,3,1][ph]*f,hy=[26,12,15][ph];{const hc=ICON.hoe,sc=L.mode==='P'?1:2,X0=Math.round(x+(p.dir===3?-12:-1)+hx-(sc-1)*hc.width*.5),Y0=Math.round(y-hy-(sc-1)*hc.height*.55);if(sc===1)img(hc,X0,Y0,p.dir===3);else{lx.save();if(p.dir===3){lx.translate(X0+hc.width*sc,Y0);lx.scale(-1,1);lx.drawImage(hc,0,0,hc.width*sc,hc.height*sc)}else lx.drawImage(hc,X0,Y0,hc.width*sc,hc.height*sc);lx.restore()}}/* PC 큰 화면에선 괭이를 두 배로 */if(ph===1){lx.fillStyle=P.white;lx.fillRect(x+(p.dir===3?-10:8),y-14,1,4);lx.fillRect(x+(p.dir===3?-12:10),y-12,1,3)}}
  // 물뿌리개: 앞으로 기울였다 세웠다(두 장)
  if(p.act>0&&p.actK==='water'){const tilt=Math.floor(p.act*10)%2,f=p.dir===3?-1:1;img(ICON.can,x+(p.dir===3?-15:2)+tilt*f,y-15+tilt*2,p.dir===3);{const sx=x+(p.dir===3?-17:16),fl=Math.floor(clock*16)%3;lx.fillStyle=P.vinyl;for(let k=0;k<4;k++){lx.fillRect(sx+(k%2)*2*(p.dir===3?-1:1),y-11+((k*3+fl*2)%9),1,2)}lx.fillStyle=P.white;lx.fillRect(sx,y-11+fl,1,1)}/* 물줄기: 주둥이에서 방울이 계속 떨어짐 */}}})}

// ───────── 장터 물체
const MK={front:[{x:28,y:66},{x:84,y:66}],back:{x:42,y:54},coin:{x:12,y:66},counter:{x:68,y:107}};
function drawMarketEnts(){const X=L.ox,Y=L.oy,m=S.mk;if(!m)return;
 ENT.push({y:Y+68,draw:()=>{for(let k=0;k<2;k++){const f=MK.front[k],t=m.front[k];img(ICON.basket,X+f.x-1,Y+f.y+1);if(t&&inv(t)>0){const b=BUNDLE[t];img(b,X+f.x,Y+f.y-6);if(inv(t)>1)img(b,X+f.x+3,Y+f.y-8);const rv=(m.resv===t?1:0)+(m.cres&&m.cres.t===t?1:0);if(rv&&inv(t)<=rv){/* 맡아 둔 마지막 한 단: 빨간 끈 */const rx=X+f.x+2,ry=Y+f.y-1;lx.fillStyle=P.ink;lx.fillRect(rx-1,ry-1,10,4);lx.fillStyle=P.red;lx.fillRect(rx,ry,8,2);lx.fillRect(rx+3,ry+2,1,3);lx.fillRect(rx+5,ry+2,1,2)}}}
  img(ICON.basket,X+MK.back.x,Y+MK.back.y+3);const rest=SELL.filter(t=>inv(t)>0&&!m.front.includes(t));rest.slice(0,3).forEach((t,i)=>img(BUNDLE[t],X+MK.back.x+1+i*3,Y+MK.back.y-4-i));
  lx.fillStyle=P.ink;lx.fillRect(X+MK.coin.x-8,Y+MK.coin.y+16,20,9);lx.fillStyle=P.wood;lx.fillRect(X+MK.coin.x-7,Y+MK.coin.y+17,18,7);lx.fillStyle=P.woodL;lx.fillRect(X+MK.coin.x-7,Y+MK.coin.y+19,18,1);img(ICON.basket,X+MK.coin.x-6,Y+MK.coin.y+6);const nc=Math.min(15,S.coins);for(let i=0;i<nc;i++)img(ICON.coinS,X+MK.coin.x-5+(i%3)*4,Y+MK.coin.y+4-Math.floor(i/3)*2-(coinBump>0?1:0))}});
 for(const c of cust){if(c.box){const bx=Math.round(c.x-8),by=Math.round(c.y);ENT.push({y:c.y-.5,draw:()=>{lx.fillStyle=P.ink;lx.fillRect(bx,by-6,16,8);lx.fillStyle=P.woodL;lx.fillRect(bx+1,by-5,14,6);lx.fillStyle=P.wood;lx.fillRect(bx+1,by-2,14,1)}})}if(c.hatB){const hx=Math.round(c.x-6),hy=Math.round(c.y-26);ENT.push({y:c.y+.5,draw:()=>lx.drawImage(BUNDLE[c.hatB],hx,hy,12,12)})}}
 for(const c of cust)person(c.who,c.x+(c.shake>0?Math.sin(clock*50)*1:0),c.y-(c.box?7:0)-(c.hop>0?Math.round(Math.sin(c.hop*12)*2+2):0)-(c.shrug>0?1:0),c.dir,c.moving?(Math.floor(clock*7)%2?1:2):0,c.pose||null,c.flip);
 // 옆 좌판 장사꾼들(손짓·외침)
 for(const sl of sellers()){const up=Math.floor(clock*1.3+sl.x*.07)%4===0;person(sl.who,sl.x,sl.y,0,0,up?'up':null)}
 // 국밥집 사장은 가게 앞에서 국자질
 if(!cust.some(c=>c.who==='boss'))person('boss',X+118,Y+50,0,0,Math.floor(clock*1.5)%2&&m.ph==='sell'?'up':null);
 // 가마솥 김
 if(Math.random()<.25)FX.push({x:X+112+Math.random()*10,y:Y+19,vx:(Math.random()-.5)*4,vy:-10-Math.random()*6,life:1.4,max:1.4,c:P.white,s:1,g:0,k:'steam'})}

// ───────── 효과
function puff(x,y,n,cols,sp2,up){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(sp2||20)*(.4+Math.random());FX.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.6-(up||12),life:.5+Math.random()*.3,max:.8,c:cols[i%cols.length],s:Math.random()<.4?2:1,g:60})}}
function pop(x,y,str,col,size){if(POP.some(p=>p.str===str&&p.life>.5&&Math.abs(p.x-x)<20))return;for(let k=0;k<4&&POP.some(p=>p.life>.45&&Math.abs(p.x-x)<16&&Math.abs((p.y-(1-p.life/1.1)*14)-y)<10);k++)y-=12;/* 같은 자리 글자는 겹치지 않게 차례로 위로 */POP.push({x,y,str,col:col||P.white,life:1.1,size:size||6})}
function fly(img2,x,y,tx2,ty2,done){FX.push({k:'fly',img:img2,x,y,sx:x,sy:y,tx:tx2,ty:ty2,t:0,life:.6,max:.6,done})}
function drawFX(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.life-=dt;if(f.life<=0){FX.splice(i,1);if(f.done)f.done();continue}
 if(f.k==='press'){const a=f.life/f.max,early=f.max-f.life<.07;lx.globalAlpha=.38*a;lx.fillStyle=P.ink;lx.fillRect(f.x,f.y,16,2);lx.fillRect(f.x,f.y+2,16,14);lx.globalAlpha=early?1:.8*a;lx.fillStyle=early?P.white:P.coin;lx.fillRect(f.x,f.y+2,16,1);lx.fillRect(f.x,f.y+15,16,1);lx.fillRect(f.x,f.y+2,1,14);lx.fillRect(f.x+15,f.y+2,1,14);lx.globalAlpha=1;continue}
 if(f.k==='flash'){lx.fillStyle=P.white;lx.fillRect(f.x-1,f.y-1,18,2);lx.fillRect(f.x-1,f.y+15,18,2);lx.fillRect(f.x-1,f.y-1,2,18);lx.fillRect(f.x+15,f.y-1,2,18);continue}// 내려친 칸 테두리 한 번 흰 번쩍
 if(f.k==='dark'){lx.globalAlpha=(f.a||.35)*f.life/f.max;lx.fillStyle=P.wet;lx.fillRect(f.x,f.y,16,16);lx.globalAlpha=1;continue}
 if(f.k==='fly'){f.t+=dt/f.max;const t=Math.min(1,f.t),e=t*t*(3-2*t);const x=f.sx+(f.tx-f.sx)*e,y=f.sy+(f.ty-f.sy)*e-Math.sin(t*Math.PI)*18;if(Math.random()<.7)FX.push({x:x+(Math.random()-.5)*4,y:y+(Math.random()-.5)*4,vx:0,vy:4,life:.3,max:.3,c:f.img===ICON.coin?P.coin:P.leafL,s:1,g:0});const sq=1+Math.sin(t*Math.PI)*.25;lx.drawImage(f.img,Math.round(x-f.img.width/2/sq),Math.round(y-f.img.height*sq/2),Math.round(f.img.width/sq),Math.round(f.img.height*sq));continue}
 f.vy+=(f.g||0)*dt;f.x+=f.vx*dt+(f.k==='petal'?Math.sin(clock*3+f.y*.15)*14*dt:0);f.y+=f.vy*dt;lx.globalAlpha=f.k==='steam'?Math.min(.6,f.life/f.max):Math.min(1,f.life*3);if(f.img)img(f.img,f.x,f.y);else{lx.fillStyle=f.c;lx.fillRect(Math.round(f.x),Math.round(f.y),f.s,f.s)}lx.globalAlpha=1}
 for(let i=POP.length-1;i>=0;i--){const p=POP[i];p.life-=dt;if(p.life<=0){POP.splice(i,1);continue}const k=1-p.life/1.1,sc=k<.12?.6+k*3.5:1;const hw=p.str.length*p.size*.46+2,px2=Math.max(hw,Math.min(L.W-hw,p.x));tx(p.str,px2,p.y-k*14,p.size*sc,p.col,'center',{ol:P.ink,a:Math.min(1,p.life*2.5)})}}// 말풍선 글자가 화면 밖으로 안 나가게
function ambient(dt){// 햇살 먼지·눈송이·꽃잎(뒤쪽 날) + 굴뚝 연기
 if(S.scene!=='market'&&S.scene!=='end'&&Math.random()<dt*((S.f<.25||S.f>.65)?6:3))FX.push({x:L.ox+69+Math.random()*4,y:L.oy+1,vx:6+Math.random()*4,vy:-1.5-Math.random()*2,life:2.6,max:2.6,c:Math.random()<.5?P.snowS:P.roofL,s:2+Math.floor(Math.random()*3),g:-1,k:'steam'});
 if(S.scene!=='night'&&sp()>.6&&Math.random()<dt*3)FX.push({x:Math.random()*L.W,y:-2,vx:6+Math.random()*4,vy:8+Math.random()*4,life:7,max:7,c:Math.random()<.7?P.wall:P.white,s:Math.random()<.3?2:1,g:0,k:'petal'});
 const n=S.scene==='night'?0:sp()<.4?1:.5;if(Math.random()<dt*14*n){const sn=sp()<.45;FX.push({x:Math.random()*L.W,y:sn?-2:Math.random()*L.H,vx:sn?-3+Math.random()*2:2+Math.random()*3,vy:sn?7+Math.random()*5:-1-Math.random()*2,life:sn?6:3,max:sn?6:3,c:sn?P.snow:P.straw,s:1,g:0,k:'amb'})}}

// 휴대폰 세로 밭 아래(개울 건너 들): 눈사람(목도리 펄럭) · 벤치에 앉은 할아버지(가끔 손 흔듦, 입김) · 뛰노는 강아지
function belowLife(){const lim=L.stat.y-10,X=L.ox,Y=L.oy;
 const sy=Math.min(lim,Y+188),sx=X+104;if(sy>Y+170)ENT.push({y:sy,draw:()=>{lx.fillStyle='rgba(42,28,22,.25)';lx.fillRect(sx-6,sy,13,2);lx.fillStyle=P.ink;lx.fillRect(sx-6,sy-10,13,10);lx.fillRect(sx-4,sy-18,9,9);lx.fillStyle=P.white;lx.fillRect(sx-5,sy-9,11,8);lx.fillRect(sx-3,sy-17,7,7);lx.fillStyle=P.snowS;lx.fillRect(sx-5,sy-3,11,2);
  lx.fillStyle=P.ink;lx.fillRect(sx-2,sy-15,1,1);lx.fillRect(sx+2,sy-15,1,1);lx.fillRect(sx-1,sy-7,1,1);lx.fillRect(sx-1,sy-5,1,1);lx.fillStyle=P.orange;lx.fillRect(sx,sy-14,3,1);
  const fl=Math.floor(clock*4)%2;lx.fillStyle=P.red;lx.fillRect(sx-4,sy-11,9,2);lx.fillRect(sx+3,sy-10,2,3+fl);lx.fillRect(sx+5,sy-9+fl,1,2);lx.fillStyle=P.wood;lx.fillRect(sx-9,sy-9,4,1);lx.fillRect(sx+6,sy-10,4,1);lx.fillRect(sx-10,sy-10,1,1);lx.fillRect(sx+10,sy-11,1,1)}});
 const by=Math.min(lim,Y+184),bx=X+26;if(by>Y+170){person('g3',bx,by-1,0,0,null);const wave=Math.floor(clock/3)%4===0;ENT.push({y:by+1,draw:()=>{lx.fillStyle=P.ink;lx.fillRect(bx-12,by-6,25,4);lx.fillStyle=P.wood;lx.fillRect(bx-11,by-5,23,2);lx.fillStyle=P.soilD;lx.fillRect(bx-10,by-2,2,4);lx.fillRect(bx+8,by-2,2,4);
   if(wave){const u=Math.floor(clock*6)%2;lx.fillStyle=P.ink;lx.fillRect(bx+6,by-21-u,3,5);lx.fillStyle=P.skin;lx.fillRect(bx+7,by-20-u,1,3)}
   const b2=(clock*1.2)%2;if(b2<.6){lx.globalAlpha=.7-b2;lx.fillStyle=P.white;lx.fillRect(bx-6-Math.round(b2*6),by-19-Math.round(b2*5),2+Math.round(b2*3),2);lx.globalAlpha=1}}})}
 const dx=X+64+Math.round(Math.sin(clock*.7)*30),dy=Math.min(lim,Y+176)+Math.round(Math.abs(Math.sin(clock*6))*-2),dr=Math.cos(clock*.7)<0;if(dy>Y+166)ENT.push({y:dy,draw:()=>{const f=dr?-1:1,hx=dx+4*f;lx.fillStyle=P.ink;lx.fillRect(dx-4,dy-5,9,4);lx.fillRect(hx-2,dy-7,4,4);lx.fillStyle=P.straw;lx.fillRect(dx-3,dy-4,7,2);lx.fillRect(hx-1,dy-6,2,2);lx.fillStyle=P.ink;lx.fillRect(dx-3,dy-1,1,2);lx.fillRect(dx+3,dy-1,1,2);lx.fillRect(dx-5*f,dy-6+(Math.floor(clock*8)%2),1,2)}})}
// ───────── 지나가는 동네 사람(누르지 않음): 밭 앞 길·개울가, 장날엔 장터 곳곳
const WALK=[];let walkT=2;
function lanes(){const P2=L.mode==='P',mk=S.scene==='market';const a=mk?[L.oy+34,L.oy+119,L.oy+125]:[L.oy+121];if(P2){const lim=L.stat.y-8;for(const y of mk?[L.oy+146,L.oy+163,L.oy+198]:[L.oy+168,L.oy+186])if(y<lim)a.push(y)}return a}
function updWalkers(dt){const mk=S.scene==='market',on=mk||S.scene==='field'||S.scene==='dawn'||S.scene==='end',max=mk?(L.mode==='P'?10:8):(L.mode==='P'?4:2);
 for(let i=WALK.length-1;i>=0;i--){const w=WALK[i];w.t+=dt;w.x+=w.vx*dt;if(w.x<-30||w.x>L.W+30)WALK.splice(i,1)}
 if(!on){WALK.length=0;return}walkT-=dt;if(walkT<=0&&WALK.length<max){walkT=mk?.6+Math.random()*1.1:L.mode==='P'?2.5+Math.random()*3:5+Math.random()*7;const ln=lanes(),y=ln[Math.floor(Math.random()*ln.length)],r=Math.random()<.5,who=['v1','v2','v3','v4','v5','v6','v7','v8'][Math.floor(Math.random()*8)];
  WALK.push({who,x:r?-12:L.W+12,y:y+Math.floor(Math.random()*3),vx:(r?1:-1)*(16+Math.random()*10),t:Math.random()})}}
function seedWalkers(){WALK.length=0;if(S.scene!=='market')return;const ln=lanes();for(let i=0;i<(L.mode==='P'?9:7);i++){const r=i%2===0;WALK.push({who:'v'+(1+i%8),x:10+Math.random()*(L.W-20),y:ln[i%ln.length]+Math.floor(Math.random()*3),vx:(r?1:-1)*(16+Math.random()*10),t:Math.random()})}}

// ───────── 대화
// who: note(할머니 공책) phone(할머니 전화) news(아침 소식) sunja boss kid me
const WHO={note:'할머니 공책',phone:'할머니 전화',news:'아침 소식',sunja:'순자 할머니',boss:'국밥집 사장님',kid:'도윤',me:'나',mom:'도윤이 엄마'};
function say(who,lines,then){if(!DLG.length)dc=0;lines.forEach((t,i)=>DLG.push({who,t,then:i===lines.length-1?then:null}))}
function advance(){const d=DLG[0];if(!d)return;if(dc<d.t.length){dc=d.t.length;return}DLG.shift();dc=0;SND.sfx('ui');if(d.then)d.then()}
let dlgSh=0;
function drawDlg(dt){const d=DLG[0];if(!d)return;if(dlgSh>0)dlgSh-=dt;const b=dlgSh>0?Object.assign({},L.dlg,{x:L.dlg.x+Math.round(Math.sin(clock*70)*2)}):L.dlg;dc+=dt*38;if(Math.floor(dc)%3===0&&dc<d.t.length&&Math.random()<.5)SND.sfx('talk');
 const paper=d.who==='note'||d.who==='phone'||d.who==='news';panel(b.x,b.y,b.w,b.h,paper?'paper':'wood');
 let tx0=b.x+6;if(!paper&&PEOPLE[d.who==='mom'?'v1':d.who]){const pk=d.who==='mom'?'v1':d.who,im=PEOPLE[pk]['00'];lx.fillStyle=P.wall;lx.fillRect(b.x+4,b.y+4,22,24);lx.fillStyle=P.ink;lx.fillRect(b.x+4,b.y+27,22,1);lx.drawImage(im,0,0,14,10,b.x+5,b.y+6,21,15);lx.drawImage(im,0,10,14,8,b.x+5,b.y+21,21,6);tx0=b.x+30}
 else if(paper){img(d.who==='note'?ICON.note:d.who==='phone'?ICON.heart:ICON.sun,b.x+6,b.y+5);tx0=b.x+22}
 tx(WHO[d.who]||'',tx0,b.y+4,5,paper?P.redD:P.straw,'left',{ol:paper?null:P.ink});
 const shown=d.t.slice(0,Math.floor(dc)),lines=wrap(shown,6,b.x+b.w-tx0-6);lines.slice(0,4).forEach((ln,i)=>tx(ln,tx0,b.y+12+i*8,6,paper?P.ink:P.white,'left',{ol:paper?null:P.ink}));
 if(dc>=d.t.length&&Math.floor(clock*3)%2)img(ICON.arrow,b.x+b.w-12,b.y+b.h-10);
 hits.push({x:0,y:0,w:L.W,h:L.H,fn:advance,id:'dlg',all:1})}

// ───────── 인물 등장(울타리·길)
const npc={sunja:0,kid:null};
function sunjaShow(sec){npc.sunja=sec||9999}
function kidTo(x,y,then){const k=npc.kid=npc.kid||{x:L.ox-10,y:L.oy+120,dir:2};k.tx=x;k.ty=y;k.then=then}

// ───────── 하루 흐름
function hud(){}
function startDay(){S.f=0;S.en=24;S.today=[];npc.sunja=0;npc.kid=null;mg=null;ball=null;
 for(const p of S.plots){p.cv=0}
 S.scene=MARKET(S.day)?'dawn':'field';backup();save();mirror();bgKey='';
 dayIntro()}
function dayIntro(){const d=S.day;if(S.ev['in'+d])return;S.ev['in'+d]=1;
 if(d===1)say('note',['얘야, 할미가 허리를 좀 삐끗해서 읍내 삼촌네서 며칠 쉬기로 했다.','봄 장날까지만 밭 좀 봐 다오. 사흗날, 여드렛날이 장날이다.','저기 반짝이는 시금치부터 뽑아 봐라. 꾹 눌렀다가 놓으면 쑥 나온다.']);
 else if(d===2)say('note',['물은 하루 한 번이면 충분하다. 물뿌리개가 비면 펌프를 눌러라.','안 준 칸은 하루 쉬었다가 물 주면 다시 큰다. 걱정 마라.']);
 else if(MARKET(d))say('note',[d===3?'오늘은 장날! 다 큰 것을 뽑아 바구니에 담아 가자.':'마지막 장날이다. 다 큰 건 다 뽑아 가자. 쪽파도 오늘이면 될 거다.','준비되면 [장터로 가기]를 눌러요.']);
 else if(d===4)say('note',['장날 고생했다. 열무는 내일쯤 다 큰다.','남은 씨앗도 심어 두면 다음 장날에 팔 수 있다.']);
 else if(d===5)say('note',['볕이 좋다. 상추는 겉잎부터 뜯으면 또 자란다.']);
 else if(d===6)say('note',['오늘 밤이 마지막 추위란다. 어린 싹 잘 덮어 줘라.']);
 else if(d===7)say('note',['내일이 장날이다. 냉이는 들에서 캐 두면 국밥집에서 좋아한다.']);
 save()}
function endDayAsk(){if(modal)return;if(S.scene==='field'&&FROST(S.day)&&!S.ev[S.day+'f']){S.f=Math.max(S.f,.12);return}modal={k:'ask'};SND.sfx('ui')}
function endDay(){modal=null;const d=S.day,fr=FROST(d),mk=MARKET(d);let frosted=0,saved=0;
 for(const p of S.plots){if(p.s!==2)continue;const d2=CR[p.c].d;
  if(!mk){if(p.w){if(p.g<d2)p.g=Math.min(d2,p.g+.66)}else if(p.g<d2&&p.c!=='gamja'){p.th=1;if(!p.tq){p.tq=1;p.q=Math.max(1,p.q-1)}}}
  if(fr&&p.g<d2&&p.c!=='gamja'){if(p.cv){saved++}else{p.fr=1;p.q=Math.max(1,p.q-1);frosted++}}
  p.w=0;if(p.cv){p.cv=0;S.vinyl++}}
 S.night={fr,frosted,saved,tomorrow:tomorrow()};S.scene='night';S.f=1;try{if(window.nrPlay)nrPlay('teotbat',d)}catch(e){}
 if(d===1&&window.Bonus){try{Bonus.played('teotbat')}catch(e){}}
 if(d===8){S.scene='night';S.night.end=1}
 save();mirror();SND.bgm(!SND.muted,'night');if(fr)SND.sfx('frost')}
function tomorrow(){const out=[];for(const p of S.plots)if(p.s===2&&!mature(p)&&p.c!=='gamja'&&p.g+(MARKET(S.day+1)?0:1)>=CR[p.c].d-0.01&&!out.includes(p.c))out.push(p.c);return out}
// 실제 날짜: 지금까지 본 가장 늦은 날(rmax)보다 뒤일 때만 '새 날'. 기기 날짜를 앞뒤로 돌려도 하루 3일 제한이 풀리지 않게
// 기기 시계를 앞으로 돌렸다 되돌린 경우: rmax 가 오늘보다 미래면 오늘로 내려 둔다(되돌린 그날만 안 풀리고, 다음 실제 날엔 풀림 — 아무도 잠기지 않게)
// (하루 뒤로 돌렸다 되돌리는 꼼수는 여전히 막도록 이틀 이상 미래일 때만)
function clampReal(){const k=KDAY(),k1=new Date(Date.now()+33*3600e3).toISOString().slice(0,10);if(S.rmax&&S.rmax>k1)S.rmax=k;if(S.rd&&S.rd>k1)S.rd=k}
const newReal=()=>{clampReal();return KDAY()>(S.rmax||S.rd||'')};
function markReal(){clampReal();const k=KDAY();if(k>(S.rmax||S.rd||'')){S.rd=k;S.rmax=k;S.rc=0;return true}return false}
function capped(){return !noCap&&!newReal()&&S.rc>=3}
function nextDay(){if(S.night&&S.night.end){chapterEnd();return}
 if(capped()){S.scene='rest';save();mirror();SND.bgm(!SND.muted,'day');return}
 markReal();S.rc++;S.day++;S.night=null;startDay();SND.bgm(!SND.muted,'day')}
function chapterEnd(){DLG.length=0;S.scene='end';S.night=null;S.ev.endT=0;const i=S.plots.findIndex(p=>p.s<2);const k=i>=0?i:11;Object.assign(S.plots[k],{s:2,c:'gamja',g:.5,w:0,q:3,fr:0,th:0});
 S.ev.endShown=0;save();mirror();SND.bgm(!SND.muted,'day')}
// 실제 날이 바뀌면 아침 소식 하나
const NEWS={2:'할머니 전화: 잘 지내냐? 시금치 맛있게 됐더냐. 밥은 꼭 챙겨 먹어라.',3:'오늘은 장 서는 날! 읍내 사람들이 일찍부터 나온대요.',4:'할머니 전화: 순자가 장에서 네 얘기를 하더라. 할미 어깨가 으쓱했다.',5:'날씨: 오늘은 볕이 좋대요. 열무가 쑥쑥 크겠어요.',6:'날씨: 밤에 마지막 추위가 온대요. 비닐을 챙겨 두세요.',7:'할머니 전화: 허리가 많이 나았다. 내일 장날엔 순자랑 국밥 한 그릇 해라.',8:'오늘은 마지막 장날! 쪽파가 다 컸는지 들러 보고 가요.'};
function morning(){if(!markReal())return false;const nd=S.scene==='rest'||S.scene==='night'?S.day+1:S.day;
 if(S.scene==='end')return false;const msg=NEWS[nd];if(msg){say(msg.startsWith('할머니')?'phone':'news',[msg.replace(/^할머니 전화: |^날씨: /,'')]);if(msg.startsWith('날씨'))DLG[DLG.length-1].t='날씨 — '+DLG[DLG.length-1].t}
 if(S.scene==='rest'){S.scene='night'}save();return true}

// ───────── 행동
const HOLD=.42;
function walkTo(x,y,act){if(!plyr)return;
 // 붙어 있는 칸(두 칸 안)은 걷지 않고 바로 한다
 if(act&&(act.k==='plot'||act.k==='ng')&&Math.hypot(x-plyr.x,y-plyr.y)<=34){plyr.tx=null;plyr.next=null;plyr.moving=false;arrive(act);return}
 plyr.tx=x;plyr.ty=y;plyr.next=act||null}
function pressFx(tx2,ty2){const X=L.ox+tx2*16,Y=L.oy+ty2*16;FX.push({k:'press',x:X,y:Y,life:.22,max:.22});for(let i=0;i<2;i++)FX.push({x:X+4+Math.random()*8,y:Y+12,vx:(Math.random()-.5)*14,vy:-8-Math.random()*6,life:.35,max:.35,c:P.soilL,s:1,g:40});SND.sfx('step')}
function standFor(tx2,ty2){return {x:L.ox+tx2*16+8,y:L.oy+ty2*16+16+12}}
function busyBlocked(){return DLG.length||modal}
function tapWorld(wx,wy,down){if(busyBlocked())return;const sc=S.scene;
 if(sc==='market'){tapMarket(wx,wy);return}
 // 까치·공은 바로(손뼉/던지기)
 if(mg&&mg.st!=='out'&&Math.abs(wx-(mg.x-L.ox))<11&&Math.abs(wy-(mg.y-L.oy))<11){shoo();return}
 if(ball&&ball.rest&&Math.abs(wx-(ball.x-L.ox))<10&&Math.abs(wy-(ball.y-L.oy))<10){throwBall();return}
 if(npc.sunja&&wx>=112&&wy>=44&&wy<=70){talkSunja();return}
 if(sc==='night')return;const tx2=Math.floor(wx/16),ty2=Math.floor(wy/16);
 if(tx2<0||tx2>7||ty2<0||ty2>7)return;
 if(sc==='field'||sc==='dawn')pressFx(tx2,ty2);
 if(sc==='rest'||sc==='end'){if(tx2===6&&(ty2===4||ty2===3)){const st=standFor(6,4);walkTo(st.x-12,st.y,{k:'scare'})}else walkTo(L.ox+wx,L.oy+wy+4,null);return}
 // 마루(하루 마치기)
 if(ty2<=1&&tx2>=0&&tx2<=4&&wy>=18){const st=standFor(Math.max(1,Math.min(4,tx2)),1);walkTo(st.x,st.y+4,{k:'maru'});return}
 if(tx2===0&&ty2===2){walkTo(L.ox+22,L.oy+46,{k:'pump'});return}
 if(tx2===6&&(ty2===4||ty2===3)){const st=standFor(6,4);walkTo(st.x-12,st.y,{k:'scare'});return}
 const pi=S.plots.findIndex((p,i)=>{const c=PLOT(i);return c.x===tx2&&c.y===ty2});
 if(pi>=0){const p=S.plots[pi],st=standFor(tx2,ty2);if(mature(p)&&down){ptr.hold={k:'plot',i:pi,t:0,arr:false}}walkTo(st.x,st.y,{k:'plot',i:pi,hold:mature(p)});return}
 const ni=NG.findIndex(c=>c.x===tx2&&c.y===ty2);
 if(ni>=0){const st=standFor(tx2,ty2);if(ngReady(ni)&&down)ptr.hold={k:'ng',i:ni,t:0,arr:false};walkTo(st.x,st.y,{k:'ng',i:ni,hold:ngReady(ni)});return}
 walkTo(L.ox+wx,L.oy+wy+4,null)}
function arrive(a){const p=plyr;if(!a)return;
 if(a.k==='plot'){p.dir=1;const pl=S.plots[a.i];if(mature(pl)){if(!(ptr.hold&&ptr.hold.k==='plot'&&ptr.hold.i===a.i)){if(botOn||a.auto){doPull(a.i)}else{pl.wig=.35;pop(p.x,p.y-24,'조금 더 꾹~',P.straw,5);SND.sfx('shake')}}else ptr.hold.arr=true;return}plotAct(a.i);return}
 if(a.k==='ng'){p.dir=1;if(!ngReady(a.i)){pop(p.x,p.y-24,'냉이가 다시 올라오는 중',P.white,5);return}if(ptr.hold&&ptr.hold.k==='ng'&&ptr.hold.i===a.i){ptr.hold.arr=true;return}if(botOn||a.auto)doDig(a.i);else pop(p.x,p.y-24,'꾹 눌렀다가 떼요',P.straw,5);return}
 if(a.k==='pump'){p.dir=3;if(S.scene==='dawn'){pop(p.x,p.y-24,'오늘은 장날!',P.white,5);return}p.pump=.9;p.act=.9;p.actK='pump';[0,.3,.6].forEach(t=>setTimeout(()=>SND.sfx('pump'),t*1000));setTimeout(()=>{S.can=5;puff(L.ox+12,L.oy+43,10,[P.blue,P.vinyl,P.white],18,14);SND.sfx('water');pop(L.ox+14,L.oy+30,'물 가득!',P.vinyl,6);save()},800);return}
 if(a.k==='maru'){p.dir=1;if(S.scene==='dawn'){goMarket();return}endDayAsk();return}
 if(a.k==='scare'){p.dir=2;S.ev.scw=.6;SND.sfx('bounce');const lines=['허수아비: …(바람에 끄덕)','허수아비가 오늘도 밭을 지킨다.','까치는 이 허수아비를 전혀 안 무서워한다.'];pop(L.ox+104,L.oy+56,lines[S.day%3].length>12?'끄덕끄덕':'…',P.white,5);if(!S.ev['scl'+S.day]){S.ev['scl'+S.day]=1;say('me',[lines[S.day%3]])}}}
function tired(){pop(plyr.x,plyr.y-24,'배고파…',P.white,6);if(!S.ev['tired'+S.day]){S.ev['tired'+S.day]=1;say('me',['배고파서 더는 못 하겠다. 마루에서 쉬면서 하루를 마치자.'])}}
function plotAct(i){const p=S.plots[i],c=PLOT(i),cx2=L.ox+c.x*16+8,cy2=L.oy+c.y*16+10,pl=plyr;
 if(S.scene==='dawn'){pop(cx2,cy2-10,'오늘은 장날이라 밭일은 쉬어요',P.white,5);return}
 if(p.s===0){if(S.en<=0){tired();return}S.en--;p.h++;pl.act=.36;pl.actK='hoe';const done2=p.h>=2;if(done2){p.s=1;p.h=0;if(S.tut===1){S.tut=2;S.tutI=i}}save();
  // 치켜드는 한 박자(약 0.1초) 뒤 내려찍기: 멈칫 + 쿵 + 흙 부스러지는 소리 + 화면이 그쪽으로 살짝
  setTimeout(()=>{pl.sq=.6;SND.sfx('thunk');SND.sfx('hoe');SND.sfx('crumble');shake=.18;impact(cx2,cy2,.06);puff(cx2,cy2,9,[P.soilL,P.soil,P.snowS],22,10);for(let k=0;k<12;k++)FX.push({x:cx2-4+Math.random()*8,y:cy2,vx:(Math.random()-.5)*70,vy:-38-Math.random()*30,life:.6,max:.6,c:k%3?P.soilD:P.soil,s:3,g:170});FX.push({k:'flash',x:L.ox+c.x*16,y:L.oy+c.y*16,life:.05,max:.05});FX.push({k:'dark',x:L.ox+c.x*16,y:L.oy+c.y*16,life:.3,max:.3});
   if(done2){pop(cx2,cy2-8,'부슬부슬!',P.straw,6);puff(cx2,cy2,14,[P.soilL,P.soilD],26,8)}else pop(cx2+10,cy2-24,'톡',P.white,12)},botOn?0:100);return}
 if(p.s===1){const t=S.sel&&S.seeds[S.sel]>0?S.sel:SEEDS.find(k=>S.seeds[k]>0);if(!t){pop(cx2,cy2-8,'씨앗이 없어요',P.white,5);if(!S.ev.noseed){S.ev.noseed=1;say('me',['씨앗을 다 심었다. 장날에 장터 가게에서 더 살 수 있겠다.'])}return}
  S.seeds[t]--;Object.assign(p,{s:2,c:t,g:0,w:0,q:3,fr:0,th:0,tq:0,cv:0});pl.act=.3;pl.actK='plant';SND.sfx('plant');puff(cx2,cy2+2,6,[P.soilL,P.leafL],12,6);pop(cx2,cy2-8,JO(CR[t].n,'을','를')+' 심었다',P.leafL,5);if(S.tut===2){S.tut=3;S.tutI=i}save();return}
 if(p.s===2){const fe=FROST(S.day)&&S.ev.vin&&S.ev[S.day+'f']&&!mature(p)&&p.c!=='gamja';
  if(fe&&!p.cv&&p.w){if(S.vinyl>0){S.vinyl--;p.cv=1;SND.sfx('plant');pop(cx2,cy2-8,'비닐 덮기',P.vinyl,5);puff(cx2,cy2,6,[P.white,P.vinyl],10,4);save()}else pop(cx2,cy2-8,'비닐이 없어요',P.white,5);return}
  if(fe&&p.cv){p.cv=0;S.vinyl++;pop(cx2,cy2-8,'비닐 걷기',P.white,5);save();return}
  if(p.c==='gamja'){pop(cx2,cy2-8,'씨감자 싹이 났다',P.leafL,5);return}
  if(!p.w){if(S.can<=0){pop(cx2,cy2-8,'물뿌리개가 비었어요',P.white,5);S.ev.pumpHint=1;if(!S.ev.canE){S.ev.canE=1;say('me',['물뿌리개가 비었다. 마당 펌프를 눌러 물을 받자.'])}return}
   S.can--;p.w=1;FX.push({k:'dark',x:L.ox+c.x*16,y:L.oy+c.y*16,life:.9,max:.9,a:.45});for(let k=0;k<10;k++){const sx=pl.x+(pl.dir===3?-12:10),sy=pl.y-14,tt=.35+k*.02;FX.push({x:sx,y:sy,vx:(cx2-4+Math.random()*8-sx)/tt,vy:(cy2-sy)/tt-60*tt/2-20,life:tt,max:tt,c:k%2?P.blue:P.vinyl,s:1,g:120})}const wasT=p.th||p.fr;p.th=0;p.fr=0;if(p.g<CR[p.c].d)p.g=Math.min(CR[p.c].d,p.g+.34);pl.act=.6;pl.actK='water';SND.sfx('water');impact(cx2,cy2,.02);
   for(let k=0;k<14;k++)FX.push({x:cx2-6+Math.random()*12,y:cy2-12-Math.random()*4,vx:(Math.random()-.5)*8,vy:20+Math.random()*25,life:.45,max:.45,c:k%3?P.blue:P.vinyl,s:1,g:80});
   pop(cx2,cy2-8,wasT?'살아났다!':'촉촉',P.vinyl,6);p.pop=.4;if(S.tut===3){S.tut=4}save();
   if(mature(p))pop(cx2,cy2-16,'다 컸다!',P.coin,6);return}
  const dl=CR[p.c].d-p.g;pop(cx2,cy2-8,fe?'비닐을 덮어 줄까요?':dl<=1?'내일이면 다 커요':'물 줬어요 · 내일 또 커요',P.white,5)}}
function doPull(i){const p=S.plots[i],c=PLOT(i),cx2=L.ox+c.x*16+8,cy2=L.oy+c.y*16+8;if(!mature(p))return;const t=p.c,q=p.q;
 addInv(t,q);S.today.push(t);
 if(t==='sangchu'&&(p.lc||0)<1){p.lc=(p.lc||0)+1;p.g=CR[t].d-1;p.w=0}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0,cv:0,lc:0});
 plyr.act=.42;plyr.actK='pull';plyr.sq=1;shake=.18;SND.sfx('pull');SND.sfx('crumble');impact(cx2,cy2,.06);puff(cx2,cy2+4,18,[P.soilL,P.soil,P.soilD,P.leafL],34,22);
 pop(cx2,cy2-12,'쑥!',P.coin,9);if(q>=3)setTimeout(()=>pop(cx2,cy2-22,'실하다!',P.leafL,5),180);
 fly(BUNDLE[t],cx2,cy2,basketPos().x,basketPos().y,()=>{SND.sfx('ui');basketBump=.25});
 if(S.tut===0){S.tut=1;S.tutI=4}
 if(t==='spinach'&&!S.ev.sunja1&&S.day===1&&countToday('spinach')>=3){S.ev.sunja1=1;setTimeout(()=>{sunjaShow(14);say('sunja',['어머, 시금치 벌써 땄네! 네 할머니가 겨우내 덮어 둔 거야.','나는 옆집 순자 할머니. 모르는 거 있으면 울타리 너머로 불러.'])},500)}
 save()}
function doDig(k){const c=NG[k],cx2=L.ox+c.x*16+8,cy2=L.oy+c.y*16+8;if(!ngReady(k))return;if(S.en<=0&&S.scene!=='dawn'){tired();return}if(S.scene!=='dawn')S.en--;
 S.ng[k]=S.day+2;addInv('naengi',3);S.today.push('naengi');plyr.act=.42;plyr.actK='dig';plyr.sq=1;shake=.14;SND.sfx('pull');SND.sfx('crumble');impact(cx2,cy2,.05);puff(cx2,cy2+4,14,[P.soilL,P.white,P.leaf],28,18);pop(cx2,cy2-12,'냉이 쑥!',P.coin,7);
 fly(BUNDLE.naengi,cx2,cy2,basketPos().x,basketPos().y,()=>{basketBump=.25});save()}
const countToday=t=>S.today.filter(x=>x===t).length;
let basketBump=0,coinBump=0,hitStop=0;const cam={x:0,y:0};
// 손맛(12/25 라운드 4: 입자만 더하지 말고 방법을 바꿈): 멈칫(hit-stop)·카메라 살짝 끌림
function impact(x,y,hs,k){hitStop=Math.max(hitStop,hs||.05);cam.x=Math.max(-2,Math.min(2,(x-plyr.x)*.12+(k||0)));cam.y=Math.max(-2,Math.min(2,(y-plyr.y)*.12+1))}
function basketPos(){return HP.basket||{x:L.stat.x+14,y:L.stat.y+20}}

// ───────── 까치·공·인물 사건(하루에 웃음 하나)
function magpieIn(target){const tx2=target.x,ty2=target.y;mg={st:'in',x:tx2+(tx2<L.ox+64?-90:90),y:ty2-50,tx:tx2,ty:ty2,vx:tx2<L.ox+64?1:-1,t:0,target,hat:false};SND.sfx('magpie')}
function shoo(){if(!mg)return;SND.sfx('shoo');SND.sfx('magpie');for(let i=0;i<6;i++)FX.push({img:ICON.feather,x:mg.x,y:mg.y-4,vx:(Math.random()-.5)*30,vy:-10-Math.random()*20,life:1,max:1,g:30});
 pop(mg.x,mg.y-14,mg.hat?'내 모자 내놔!':'훠이!',P.white,7);if(mg.hat){mg.hat=false;S.ev.d5hat='saved';S.ev.hatShoo=1}
 if(!S.ev.shoo1){S.ev.shoo1=1;setTimeout(()=>say('me',['감나무에 까치밥 남겨 뒀는데, 왜 자꾸 밭으로 오냐…']),400)}
 mg.st='out';mg.vx=mg.x<L.ox+64?-1:1;mg.t=0;save()}
function updMagpie(dt){if(!mg)return;mg.t+=dt;const m=mg;
 if(m.st==='in'){const dx=m.tx-m.x,dy=m.ty-m.y,d=Math.hypot(dx,dy);if(d<2){m.st='sit';m.t=0;SND.sfx('magpie')}else{m.x+=dx/d*Math.min(d,70*dt);m.y+=dy/d*Math.min(d,70*dt)}}
 else if(m.st==='sit'){if(m.t>1.2&&m.target.k!=='gift')m.st='peck';if(m.target.k==='gift'&&m.t>.8){m.st='out';m.vx=1;m.t=0;giftDrop()}}
 else if(m.st==='peck'){if(m.target.k==='hat'&&!m.hat&&m.t>1.2){m.hat=true;SND.sfx('magpie')}
  if(m.t>(m.target.k==='hat'?4.5:5.5)){// 놓쳤을 때: 벌은 아주 작게(상추 한 잎) + 웃음
   if(m.target.k==='plot'){const p=S.plots[m.target.i];if(p&&p.s===2&&p.c==='sangchu'&&mature(p)){p.q=Math.max(1,p.q-1);say('me',['까치가 상추 한 잎을 물고 갔다… 맛은 아나 보다.'])}else say('me',['까치가 지렁이만 쏙 빼 먹고 갔다. …고맙다고 해야 하나.'])}
   if(m.target.k==='hat'){S.ev.d5hat='lost';say('me',['까치가 허수아비 모자를 비뚤게 걸어 놓고 갔다. 오늘은 저 모양으로 서 있겠다.'])}
   m.st='out';m.vx=1;m.t=0;m.hat=false;save()}}
 else if(m.st==='out'){m.x+=m.vx*90*dt;m.y-=40*dt;if(m.t>2)mg=null}}
function giftDrop(){const x=L.ox+60,y=L.oy+40;for(let i=0;i<8;i++)FX.push({x,y,vx:(Math.random()-.5)*20,vy:-20-Math.random()*20,life:.6,max:.6,c:P.coin,s:1,g:70});pop(x,y-8,'반짝',P.coin,6);SND.sfx('coin');
 setTimeout(()=>say('me',['…단추? 까치가 반짝이는 단추를 떨어뜨리고 갔다.','까치밥 남겨 준 답례인가 보다. 공책에 붙여 두자.'],()=>{S.ev.button=1;save()}),500)}
function throwBall(){if(!ball)return;SND.sfx('bounce');pop(ball.x,ball.y-10,'휙!',P.white,7);ball.rest=false;ball.vx=-90;ball.vz=60;ball.out=1;
 kidTo(L.ox+60,L.oy+122,()=>{say('kid',['죄송해요! 공이 담 넘어갔어요…'],()=>say('me',['괜찮아. 다행히 싹은 안 밟았어.'],()=>say('kid',['저 도윤이에요! 할머니 밭 맨날 지나가요. 또 올게요!'],()=>{npc.kid.tx=L.ox+200;npc.kid.then=()=>{npc.kid=null};save()})))});S.ev.ball=1;save()}
function updBall(dt){if(!ball)return;const b=ball;if(!b.rest){b.vz-=160*dt;b.z+=b.vz*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.z<=0){b.z=0;if(Math.abs(b.vz)>25){b.vz=-b.vz*.45;SND.sfx('bounce');puff(b.x,b.y,4,[P.soilL],10,4)}else{b.vz=0;if(!b.out){b.vx*=.6;b.vy*=.6;if(Math.abs(b.vx)<4){b.rest=true;b.vx=b.vy=0}}}}
 if(b.out&&b.x<L.ox-30)ball=null}}
function updNpc(dt){if(npc.sunja&&npc.sunja<9000){npc.sunja-=dt;if(npc.sunja<=0&&!DLG.some(d=>d.who==='sunja'))npc.sunja=0;else if(npc.sunja<=0)npc.sunja=.5}
 const k=npc.kid;if(k&&k.tx!=null){const dx=k.tx-k.x,dy=k.ty-k.y,d=Math.hypot(dx,dy);if(d<1.5){k.x=k.tx;k.y=k.ty;k.moving=false;k.fr=0;k.dir=0;const f=k.then;k.then=null;k.tx=null;if(f)f()}else{k.moving=true;k.x+=dx/d*Math.min(d,45*dt);k.y+=dy/d*Math.min(d,45*dt);k.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?3:2):(dy<0?1:0);k.fr=Math.floor(clock*7)%2?1:2}}}
function talkSunja(){const d=S.day;const L2={1:'겨울 시금치는 추위를 견뎌서 달아. 네 할머니 비법이지.',2:'서리 오는 밤엔 어린 싹만 덮어 주면 돼. 다 큰 건 끄떡없어.',4:'국밥집 사장은 냉이 얘기만 나오면 눈이 반짝해.',5:'상추는 겉잎부터 뜯어야 또 나와.',6:'밤에 서리 온대. 비닐 꼭 챙겨.',7:'내일 장날이지? 나도 일찍 나갈게.'};say('sunja',[L2[d]||'오늘도 수고가 많네.']);sunjaShow(6)}
function events(){if(S.scene!=='field'||DLG.length||modal)return;const d=S.day,f=S.f,ev=S.ev,on=(id,at)=>{if(f>=at&&!ev[d+id]){ev[d+id]=1;save();return true}return false};
 const anyPlot=()=>{let best=-1;for(let i=0;i<12;i++){const p=S.plots[i];if(p.s===2&&p.c!=='spinach')best=i}if(best<0)best=S.plots.findIndex(p=>p.s===2);return best<0?5:best};
 const pp=i=>{const c=PLOT(i);return {x:L.ox+c.x*16+8,y:L.oy+c.y*16+6,k:'plot',i}};
 if(d===1&&on('m',.42))magpieIn(pp(anyPlot()));
 if(d===2&&on('m',.28)){magpieIn(pp(anyPlot()));setTimeout(()=>pop(L.ox+64,L.oy+30,'또 왔다!',P.white,6),300)}
 if(FROST(d)&&on('f',.12)){sunjaShow(16);const first=!ev.vin;say('sunja',d===2?['라디오에서 오늘 밤 서리 온대! 어린 싹엔 비닐 덮어 줘.']:['또 서리야. 이번이 마지막 추위래. 잘 덮어 줘.'],()=>{if(first){ev.vin=1;S.vinyl+=8;say('me',['창고에서 비닐 여덟 장을 꺼냈다. 물 준 어린 싹을 눌러 덮자.'])}save()})}
 if(d===4&&on('b',.33)){ball={x:L.ox-8,y:L.oy+118,z:6,vx:70,vy:-28,vz:70,rest:false};SND.sfx('bounce')}
 if(d===5&&on('m',.38)){mg=null;magpieIn({x:L.ox+6*16+8,y:L.oy+4*16-4,k:'hat'})}
 if(d===5&&on('z',.2)&&SEEDS.reduce((a,k)=>a+S.seeds[k],0)<4){sunjaShow(12);say('sunja',['장에서 열무 씨가 남았어. 빈 칸에 심어 봐. 사흘이면 장날 전에 딱 커.'],()=>{S.seeds.yeolmu+=4;pop(L.ox+118,L.oy+50,'열무 씨 받았다',P.leafL,6);SND.sfx('happy');save()})}
 if(d===5&&on('k',.62)){kidTo(L.ox+60,L.oy+122,()=>say('kid',['저기요! 학교에서 상추 키워 오래요. 근데 저희 집엔 흙이 없어서…'],()=>{if(S.seeds.sangchu>0||inv('sangchu')>0){if(S.seeds.sangchu>0)S.seeds.sangchu--;S.kidL=1;say('me',['그럼 이거 가져가. 상추 모종 한 포기.'],()=>say('kid',['우와! 매일 물 줄게요! 고맙습니다!'],()=>{npc.kid.tx=L.ox+200;npc.kid.then=()=>{npc.kid=null};save()}))}else{S.kidL=2;say('me',['지금은 모종이 없네. 다음 장날에 꼭 챙겨 줄게.'],()=>say('kid',['약속이에요!'],()=>{npc.kid.tx=L.ox+200;npc.kid.then=()=>{npc.kid=null};save()}))}}))}
 if(d===6&&on('m',.3)){magpieIn(pp(anyPlot()));setTimeout(()=>pop(L.ox+64,L.oy+30,'이번엔 친구까지?!',P.white,6),400);setTimeout(()=>{if(mg)pop(L.ox+110,L.oy+20,'깍깍',P.white,6)},900)}
 if(d===6&&S.kidL===1&&on('k',.18))kidTo(L.ox+60,L.oy+122,()=>say('kid',['제 상추 싹 났어요! 할머니 밭 거랑 똑같아요!'],()=>{npc.kid.tx=L.ox+200;npc.kid.then=()=>{npc.kid=null}}));
 if(d===7&&on('m',.4))magpieIn({x:L.ox+60,y:L.oy+40,k:'gift'});
 if(d===7&&on('s',.62)){sunjaShow(10);say('sunja',['내일 장날이다. 냉이 꼭 챙겨 와. 국밥집 사장이 눈 빠지게 기다려.'])}
 if(f>=1&&!ev[d+'sun']){ev[d+'sun']=1;say('me',['해가 졌다. 마루에 앉아 하루를 마치자.'],()=>endDay())}}

// ───────── 장터
function goMarket(){if(S.day===3){const tot=SELL.reduce((a,t)=>a+inv(t),0);for(let k=tot;k<Math.min(9,tot+2);k++)addInv('spinach',3)}// 첫 장 재고 바닥선 9단(1일차 수확 +1~2에 해당)
 S.scene='market';const m=S.mk={ph:'prep',front:[],t:0,inv0:JSON.stringify(S.inv),c0:S.coins,dum0:JSON.stringify(S.dum||{}),pk0:S.ev['pick'+S.day]||'',served:0,earned:0,q:[]};
 const have=SELL.filter(t=>inv(t)>0).sort((a,b)=>inv(b)-inv(a));m.front=have.slice(0,2);cust.length=0;bgKey='';if(plyr){plyr.x=L.ox+64;plyr.y=L.oy+62;plyr.dir=0;plyr.tx=null}seedWalkers();save();SND.bgm(!SND.muted,'market');
 if(!S.ev['mk'+S.day]){S.ev['mk'+S.day]=1;say('note',['앞줄 두 바구니는 손님이 바로 집어 가요. 많이 팔 것을 앞에 놓아요.','바구니를 눌러 앞줄을 바꾸고, 준비되면 [장 열기]!'])}}
function openMarket(){const m=S.mk;m.ph='sell';m.t=0;m.len=S.day===8?90:50;m.resv=null;m.magDone=S.day!==3&&S.day!==8;m.q=plan();m.groups={};m.pend=[];m.faces=[];m.dumW=[];m.clapW=[];m.st={sim:0,maxWait:0,served:0,left:0,dum:0,clap:0,groups:0,pick:'',ch:0,empty:0,mag:0,hint:0,so:0};m.cres=null;m.cdone={};m.prevN=0;
 // '누구 줄까' 몫 한 단은 장이 열릴 때부터 맡아 둔다(덤·실수로 먼저 다 나가도 누구 줄까는 꼭 온다). 사장님 냉이 이야기를 지키려고 냉이 말고 다른 것부터
 if(m.q.some(o=>o.pick)){const h=SELL.filter(t=>inv(t)>0&&t!=='naengi');m.resv=h.length?h.reduce((a,b)=>inv(b)<inv(a)?b:a):scarcest()}
 nextPair();
 SND.sfx('happy');save()}
// ── 장날 무리(12/25 장날 다시 기획): 한 명씩이 아니라 2~3명 무리가 한꺼번에 온다. 채소가 모자라게(찾는 양 = 재고 × 1.3)
const GRP3=[{id:'couple',who:['h1','h2'],gift:'hat',line:'산에 가기 전에 들렀어요!'},{id:'sisters',who:['s1','s2','s3'],gift:'cloth',line:'우리 셋이 장 보러 왔지~'},{id:'brothers',who:['b1','b2'],gift:'sign',line:'학원 가는 길이에요!'},{id:'grandpas',who:['g1','g2','g3'],gift:'fan',line:'경로당 점심거리 사러 왔네'}];
const GEN=[['v1','v4'],['v3','v8','v6'],['v2','v7'],['v5','v1','v8'],['v6','v3','v4'],['v7','v2']];
const PICK={3:{s:'sunja',n:'party',sn:'순자 할머니',nn:'잔칫집 아주머니',nl:'내일 손주 돌잔치예요! 이거 다 주세요!'},8:{s:'boss',n:'bride',sn:'국밥집 사장님',nn:'처음 온 새댁',nl:'이사 와서 처음 장 보러 왔어요. 이거 다 주세요!'}};
function scarcest(){const h=SELL.filter(t=>inv(t)>0);if(!h.length)return null;return h.reduce((a,b)=>inv(b)<inv(a)?b:a)}
// '누구 줄까' 몫으로 맡아 둔 한 단(m.resv)은 그 두 손님 말고는 못 산다
function avail(t,c){const m=S.mk;const cr=m&&m.cres;
 // 두 무리 마지막 한 단: 짝이 같이 줄 앞에 설 때까지는 아무도 못 받는다(둘이 함께 기다리는 순간을 꼭 만들기)
 if(c&&c.contest&&!(m.cdone||{})[c.contest]&&(!cr||cr.pid!==c.contest))return 0;/* 앞 짝이 고르는 중이면 차례를 기다림 */
 if(c&&c.contest&&cr&&cr.pid===c.contest&&cr.t===t){const pr=cust.find(x=>x!==c&&x.contest===c.contest&&x.st!=='leave'&&x.st!=='paid');if(pr?pr.st!=='ask'||pr.moving:m.q.some(o=>o.contest===c.contest))return 0}
 // 누구 줄까: 두 손님이 다 줄 앞에 설 때까지는 한 사람에게 먼저 못 준다(고르는 순간을 꼭 만들기)
 if(c&&c.pick&&m&&m.resv===t){const pr=cust.find(x=>x!==c&&x.pick&&x.gid===c.gid&&x.st!=='leave'&&x.st!=='paid');if(pr?pr.st!=='ask'||pr.moving:m.q.some(o=>o.pick&&o.gid===c.gid))return 0}
 return Math.max(0,inv(t)-(m&&m.resv===t&&!(c&&c.pick)?1:0)-(cr&&cr.t===t&&!(c&&c.contest===cr.pid)?1:0))}
// 8일째 두 무리 짝: 다음 짝 몫 한 단을 미리 맡아 둔다(가장 넉넉한 채소, 사장님 냉이 말고 먼저)
function nextPair(){const m=S.mk;if(!m||S.day!==8){if(m)m.cres=null;return}m.cdone=m.cdone||{};const pid=['c1','c2'].find(p=>!m.cdone[p]);if(!pid){m.cres=null;return}m.cres=null;const h=SELL.filter(t=>avail(t)>=1);if(!h.length){m.cdone[pid]=1;return}const mem=cust.find(x=>x.contest===pid&&x.st!=='leave'&&x.st!=='paid'&&inv(x.want)>0);if(mem){m.cres={pid,t:mem.want};cust.forEach(x=>{if(x.contest===pid&&x.st!=='paid')x.want=mem.want});return}const nn=h.filter(t=>t!=='naengi'),hh=nn.length?nn:h;m.cres={pid,t:hh.reduce((a,b)=>avail(b)>avail(a)?b:a)}}
function scarcestA(){const h=SELL.filter(t=>avail(t)>0);if(!h.length)return null;return h.reduce((a,b)=>avail(b)<avail(a)?b:a)}
const totA=()=>SELL.reduce((a,t)=>a+avail(t),0);
const pickPending=()=>{const m=S.mk;return !!m&&!m.st.pick&&(m.q.some(o=>o.pick)||cust.some(x=>x.pick&&x.st!=='leave'))};
function plan(){const d=S.day,q=[],stock={};SELL.forEach(t=>stock[t]=inv(t));
 const story=d===3?[{who:'sunja',want:stock.spinach>0?'spinach':'naengi',at:2,sp:'sunja3'},{who:'boss',want:'naengi',at:18,sp:'boss3'}]:[{who:'boss',want:'naengi',at:2,sp:'boss8'},{who:'kid',want:'sangchu',at:19,sp:'kid8'},{who:'sunja',want:stock.yeolmu>0?'yeolmu':stock.jjokpa>0?'jjokpa':'naengi',at:38,sp:'sunja8'}];
 story.forEach(c=>{if(stock[c.want]>0)stock[c.want]--;q.push(c)});
 const tot=SELL.reduce((a,t)=>a+stock[t],0),demand=Math.min(d===8?20:14,Math.round(tot*1.3));
 const sizes=d===8?[2,3,2,3,3,4,2]:[2,3,2,3,2,2],ats=d===8?[3,9,13,26,30,50,58]:[3,6,9,12,15,18];
 let total=sizes.reduce((a,b)=>a+b,0);/* 손님이 너무 많으면 뒤 무리부터 통째로 빼서 '무리' 모양(2~3명)은 지킨다. 찾는 양은 재고보다 늘 많게 */
 for(let i=sizes.length-1;i>=4&&total-sizes[i]>=Math.max(demand,4);i--){if(d===8&&i===5)continue;total-=sizes[i];sizes[i]=0}
 // 원하는 채소: 재고 비율대로(가장 큰 나머지), 날마다 같은 순서로 섞는다. 무리마다 1명은 나올 때 '가장 적게 남은 채소'로 바뀐다
 const wants=[];if(tot>0){const sh=SELL.map(t=>({t,v:total*stock[t]/tot}));sh.forEach(o=>{for(let k=0;k<Math.floor(o.v);k++)wants.push(o.t)});sh.sort((a,b)=>(b.v%1)-(a.v%1));let r=0;while(wants.length<total&&sh.length){wants.push(sh[r%sh.length].t);r++}
  for(let i=wants.length-1;i>0;i--){const j=Math.floor(hash(i,d,91)*(i+1));[wants[i],wants[j]]=[wants[j],wants[i]]}}
 let w=0;if(tot>0)sizes.forEach((n,g)=>{if(n<=0)return;const back=d===8&&g<4&&S.dum&&S.dum[GRP3[g].id]?GRP3[g]:null,named=d===3&&g<4?GRP3[g]:null,ppl=(back||named)?(back||named).who:GEN[g%GEN.length];
  // 8일 '두 무리 마지막 한 단': 무리 2·3, 4·5 의 마지막 사람이 같은 채소를 같이 기다린다(앞 무리 마지막 사람은 뒤 무리와 함께 도착)
  const pairA=d===8&&(g===1||g===3),pairB=d===8&&(g===2||g===4),pid=d===8?(g<=2?'c1':'c2'):'';
  for(let k=0;k<n;k++){const last=k===n-1&&n>=2&&(pairA||pairB);let at=ats[g]+k*.25;if(last&&pairB)at=ats[g]+k*.25+.2;if(last&&pairA)at=ats[g+1]+(sizes[g+1]-1)*.25+.5;// 앞 무리 마지막 사람은 뒤 무리 마지막 사람 바로 뒤에 와서 둘이 함께 기다린다
   q.push({who:ppl[k%ppl.length],want:wants[w++%wants.length]||SELL.find(t=>stock[t]>0),at,gid:d+'g'+g,gn:n,lead:k===0,gname:(back||named)?(back||named).id:'',regular:back?1:0,doyun:d===8&&g===5?1:0,contest:last?pid:''})}});
 // 마지막 한 단, 누구 줄까(장마다 1번): 이야기 손님과 처음 온 손님이 같은 채소를 동시에
 const pk=PICK[d];if(pk&&tot>0){const at=d===8?40:30;q.push({who:pk.s,want:'',at,gid:d+'pick',gn:2,pick:'s'},{who:pk.n,want:'',at:at+.3,gid:d+'pick',gn:2,pick:'n'})}
 if(d===3)q.push({who:'v2',want:'jjokpa',at:20,preview:1,gid:'pv',gn:1});// 까치는 시각이 아니라 첫 무리를 다 맞은 뒤(updMarket)
 if(d===8)q.push({ev:'doyun',at:48});
 return q.sort((a,b)=>a.at-b.at)}
function sellers(){const out=[],X=L.ox,x0=Math.floor(-L.ox/36)*36-36;let k=0;for(let x=x0;x<L.W-L.ox+36;x+=36){if(x+34>84&&x<130)continue;out.push({who:['v5','v6','v7','v8'][(Math.abs(Math.floor(x/36)))%4],x:X+x+30,y:L.oy+31});k++}if(L.mode==='P'){for(let x=Math.floor(-L.ox/36)*36-18;x<L.W-L.ox+36;x+=36)out.push({who:['v6','v8','v5','v7'][(Math.abs(Math.floor(x/36)))%4],x:X+x+16,y:L.oy+182})}return out}
function custSpawn(c){const m=S.mk;
 if(c.ev==='magpie'){magpieMarket();return}
 if(c.ev==='doyun'){const k={who:'kid',x:L.ox+MK.counter.x+34,y:L.oy+MK.counter.y-4,dir:0,st:'stay',moving:false,pose:'up',pat:99,want:'sangchu',box:1,tleft:9};cust.push(k);say('kid',['여기 할머니 맛 채소 있어요오! 우리 반 일등 상추!']);return}
 if(c.lead||c.pick==='s'){const want=c.pick?(m.resv&&inv(m.resv)>0?m.resv:scarcest()):null;if(c.lead){const sc=scarcestA();if(sc)c.want=sc}if(c.pick){if(!want)return;m.resv=want;m.q.forEach(o=>{if(o.gid===c.gid)o.want=want});c.want=want}}
 if(c.pick==='n'){const s=cust.find(o=>o.gid===c.gid);c.want=s?s.want:scarcest();if(!c.want)return}
 if(c.contest){m.cdone=m.cdone||{};if(m.cdone[c.contest])c.contest='';else if(m.cres&&m.cres.pid===c.contest){if(inv(m.cres.t)<=0){const h=SELL.filter(t=>inv(t)>0);if(h.length){const sib=cust.find(x=>x.contest===c.contest&&x!==c&&x.st!=='leave');m.cres.t=sib&&inv(sib.want)>0?sib.want:h.reduce((a,b)=>inv(b)>inv(a)?b:a)}}if(inv(m.cres.t)>0)c.want=m.cres.t;else c.contest=''}else if(!m.cres){const t=scarcestA();if(t){m.cres={pid:c.contest,t};c.want=t}else c.contest=''}else{const sib=cust.find(x=>x.contest===c.contest&&x!==c&&x.st!=='leave');const h=SELL.filter(t=>avail(t)>=1);if(sib&&inv(sib.want)>0)c.want=sib.want;else if(h.length)c.want=h.reduce((a,b)=>avail(b)>avail(a)?b:a);else c.contest=''}}/* 앞 짝이 아직 고르는 중이면 같은 채소를 바라고 기다림(nextPair 가 그 채소를 맡음) */
 if(c.gid&&!m.groups[c.gid]){m.groups[c.gid]={n:c.gn||1,served:0,gone:0,dum:0,name:c.gname||''};if(!c.preview&&!c.pick)m.st.groups++}
 const P0=c.sp?(c.sp==='sunja3'?99:14):c.pick?14:c.preview?99:c.regular?12:c.doyun?6:7;
 cust.push(Object.assign({x:L.ox-12-cust.length*3,y:L.oy+MK.counter.y,dir:2,moving:true,st:'walk',pat:P0,pat0:P0,flip:false},c));
 if(c.lead&&c.gname&&!c.regular&&S.day===3){const g=GRP3.find(o=>o.id===c.gname);if(g)setTimeout(()=>{const cu=cust.find(o=>o.gid===c.gid);if(cu)pop(cu.x+10,cu.y-40,g.line,P.white,5)},1200)}}
function updMarket(dt){const m=S.mk;if(!m||m.ph!=='sell'||DLG.length||modal)return;m.t+=dt;
 for(let i=m.pend.length-1;i>=0;i--){const p=m.pend[i];p.t-=dt;if(p.t<=0){m.pend.splice(i,1);p.fn()}}
 if(m.press)m.press.t+=dt;
 while(m.q.length&&m.q[0].at<=m.t)custSpawn(m.q.shift());
 updMag(dt);
 // 줄: 앞 네 사람은 좌판 앞에 나란히(무리 3명 + 앞 무리 남은 1명), 나머지는 뒤에 선다
 let slot=0;for(const c of cust){if(c.shrug>0)c.shrug-=dt;if(c.shake>0)c.shake-=dt;if(c.hop>0)c.hop-=dt;if(c.st==='leave'){c.x+=40*dt;c.dir=2;c.moving=true;continue}
  if(c.box){c.tleft-=dt;if(c.tleft<=0){c.st='leave';c.box=0;c.pose=null}continue}
  if(c.st==='stay'||c.st==='paid')continue;
  const tx2=L.ox+MK.counter.x-(slot<4?slot*20:62+(slot-3)*12);const front=slot<4;slot++;
  if(c.st==='wait'){continue}
  if(Math.abs(c.x-tx2)>1){c.x+=Math.sign(tx2-c.x)*Math.min(Math.abs(tx2-c.x),46*dt);c.moving=true;c.dir=2}
  else{c.moving=false;c.dir=1;if(front){if(c.st==='walk'){c.st='ask';c.askT=0;
     if(c.regular&&c.lead){const g=GRP3.find(o=>o.gid===c.gname||o.id===c.gname);giftFrom(c,g)}
     if(c.pick==='n')pop(c.x,c.y-40,PICK[S.day].nl,P.white,5);
     if(c.sp==='sunja3')m.st.hint=1;
     // 8일째: 순자 할머니가 다시 와서 덤 한 번 더(되는 만큼 있을 때만 손 안내)
     if(c.sp==='sunja8'&&!S.ev.dum8){S.ev.dum8=1;m.st.hint=1;const ok=avail(c.want,c)>=2;if(ok)m.dumHint=1;say('sunja',ok?['나 또 왔다~ 오늘도 꾹 눌러서 한 줌 얹어 줄 거지?']:['나 또 왔다~ 한 단만 주면 돼.'])}if(c.sp==='sunja3'&&!S.ev.dumTut){S.ev.dumTut=1;m.dumHint=1;say('sunja',['시금치 한 단 줄래?','네 할머니는 늘 한 줌 더 얹었어. 바구니를 꾹 누르고 있다가 건네 봐.'])}}
   if(c.st==='ask'){c.askT+=dt;
    if(c.preview){if(c.askT>1.2&&!c.said){c.said=1;c.hop=.5;pop(c.x,c.y-34,'쪽파는 다음 장에 있어요?',P.white,5);setTimeout(()=>{c.st='leave'},1400)}continue}
    if(!(c.contest&&!(m.cdone||{})[c.contest])&&!DLG.length&&!modal)c.pat-=dt;/* 말풍선·고르기 창이 떠 있는 동안은 아무도 조급해하지 않는다 *//* 두 무리 짝 손님은 고를 때까지 기다려 준다 */if(c.pat<=0&&c.saidNo){c.st='leave';c.hop=.3;m.st.so=(m.st.so||0)+1;const g=m.groups[c.gid];if(g)g.gone++;continue}// 다 팔려서 가는 건 웃으며 간다(놓친 손님 아님)
    if(c.pat<=0){c.st='leave';c.shrug=.6;pop(c.x,c.y-30,'…',P.white,6);m.st.left++;if(c.pick&&!cust.some(x=>x!==c&&x.pick&&x.st==='ask'))m.resv=null;if(c.contest&&m.cres&&m.cres.pid===c.contest){(m.cdone=m.cdone||{})[c.contest]=1;nextPair()}const g=m.groups[c.gid];if(g)g.gone++}// 오래 기다리면 어깨 한번 으쓱하고 간다(벌 글자 없음)
    if(c.pat>0&&c.want&&avail(c.want,c)===0&&!c.saidNo&&c.who!=='boss'&&!c.pick&&!(c.contest&&!(m.cdone||{})[c.contest])){c.saidNo=1;c.pat=Math.min(c.pat,2.2);pop(c.x,c.y-50,inv(c.want)>0?'아, 그건 맡아 둔 거구나~':JO(CR[c.want].n,'은','는')+' 다음 장에 살게요',P.white,inv(c.want)>0?7:6)}}}}}
 for(let i=cust.length-1;i>=0;i--)if(cust[i].x>L.ox+170)cust.splice(i,1);
 // 까치: 첫 무리를 다 맞은 뒤(또는 22초) 맡아 둔 것 말고 두 단 이상 남았을 때 꼭 한 번
 if(!m.magDone&&!DLG.length&&(Object.values(m.groups).some(g=>g.n>=2&&g.served+g.gone>=g.n)||m.t>22)&&totA()>=2){m.magDone=1;m.pend.push({t:1,fn:magpieMarket})}
 if(!m.magDone&&totA()<2&&m.t>4)m.magDone=1;
 // 다 팔리면 빈 장 없이: 아직 안 온 손님은 오지 않고, 남은 손님이 인사하고 가면 장이 끝난다
 if(SELL.reduce((a,t)=>a+inv(t),0)===0&&m.q.length&&!pickPending())m.q.length=0;
 if(m.t>3&&!cust.some(c=>c.st==='ask'||c.st==='walk'||c.st==='wait'||c.st==='stay')){m.st.empty+=dt;m.er=(m.er||0)+dt;
  // 좌판 앞이 1초 남짓 비면 다음 손님을 바로 부른다(남은 차례는 그대로, 시간만 당김)
  if(m.er>1.2&&m.q.length&&m.q[0].at>m.t+.1){const dd=m.q[0].at-m.t;m.q.forEach(o=>o.at-=dd);m.er=0}}else m.er=0;// 좌판 앞에 아무도 없는 시간(비평용)
 // 동시에 두 명 이상 기다리는 순간 세기(비평용)
 const n=cust.filter(c=>(c.st==='ask'||c.st==='walk'||c.st==='wait')&&c.x>L.ox-4&&c.want).length;if(n>=2&&n>(m.prevN||0))m.st.sim++;/* 말풍선이 하나 더 떠서 2개 이상이 된 순간마다 셈(보이는 대로) */m.prevN=n;m.st.maxWait=Math.max(m.st.maxWait,n);
 if((m.t>m.len||(!m.q.length&&!cust.some(c=>c.st!=='leave')&&!m.mag))&&!DLG.length){m.ph='after';afterMarket()}}
function counterCust(){return cust.find(c=>c.st==='ask'&&!c.moving&&!c.preview)}
const asking=()=>cust.filter(c=>c.st==='ask'&&!c.moving&&!c.preview);
// 덤 단골 선물(정해진 꾸미기 1개): 부부 → 밀짚모자, 세 자매 → 꽃무늬 보자기, 형제 → 손글씨 간판, 할아버지들 → 부채
const GIFTN={hat:'밀짚모자',cloth:'꽃무늬 보자기',sign:'손글씨 간판',fan:'부채'};
function giftFrom(c,g){if(!g||(S.gift&&S.gift[g.gift]))return;S.gift=S.gift||{};S.gift[g.gift]=1;if(g.gift==='cloth'){S.own.cflower=1;S.eq.cloth='cflower'}bgKey='';
 c.hop=.6;say(c.who,['지난번 덤 고마워요! 이거 받아요.']);puff(c.x,c.y-24,12,[P.red,P.coin,P.white],18,12);setTimeout(()=>pop(L.ox+64,L.oy+52,GIFTN[g.gift]+' 선물!',P.coin,6),700);SND.sfx('happy');save()}
// 장터 까치(3일 약 30초): 냉이 한 단을 물고 감 → 누르면 지나가던 할아버지 모자 위에 '척'
function magpieMarket(){const m=S.mk;const t=avail('naengi')>0?'naengi':scarcestA();if(!t)return;m.st.mag=1;const b=MK.front[m.front.indexOf(t)]||MK.back;m.mag={st:'in',x:L.ox+150,y:L.oy+20,tx:L.ox+b.x+8,ty:L.oy+b.y-4,t:0,want:t};SND.sfx('magpie')}
function updMag(dt){const m=S.mk,g=m&&m.mag;if(!g)return;g.t+=dt;
 if(g.st==='in'){g.x+=(g.tx-g.x)*Math.min(1,dt*3);g.y+=(g.ty-g.y)*Math.min(1,dt*3);if(Math.hypot(g.tx-g.x,g.ty-g.y)<2){if(avail(g.want)<=0){g.st='out';return}takeInv(g.want);g.st='hold';g.t=0;pop(g.x,g.y-10,'깍!',P.white,6);
   cust.push({who:'g3',x:L.ox-10,y:L.oy+MK.counter.y+14,dir:2,st:'stay',moving:true,pat:99,want:'',walker:1})}}
 else if(g.st==='hold'){g.x+=(L.ox+70-g.x)*dt*1.2;g.y+=(L.oy+70-g.y)*dt*1.2;const gp=cust.find(c=>c.walker);if(gp&&gp.x<L.ox+60){gp.x+=24*dt;gp.moving=true}if(g.t>3.5)dropMag()}
 else if(g.st==='drop'){g.t2-=dt;if(g.t2<=0){g.st='out';g.t=0}}
 else if(g.st==='out'){g.x+=90*dt;g.y-=40*dt;if(g.t>2)m.mag=null}}
function dropMag(){const m=S.mk,g=m.mag;if(!g||g.st!=='hold')return;g.st='drop';g.t2=.6;const gp=cust.find(c=>c.walker);SND.sfx('shake');
 if(gp){fly(BUNDLE[g.want],g.x,g.y,gp.x,gp.y-20,()=>{gp.hatB=g.want;gp.hop=.5;SND.sfx('happy');gp.moving=false;say('g3',S.day===8?['또 내 모자 위야? 허허, 그 까치 단골이네.','이번 '+CR[g.want].n+'도 내가 사지!']:['하늘에서 '+JO(CR[g.want].n,'이','가')+' 오네… 이거 내가 사지!'],()=>{const val=CR[g.want].pr;for(let i=0;i<val;i++)setTimeout(()=>fly(ICON.coin,gp.x,gp.y-14,L.ox+MK.coin.x,L.oy+MK.coin.y,()=>{S.coins++;m.earned++;SND.sfx('coin');coinBump=.18;save()}),200+i*120);m.faces.push('g3');gp.st='leave';gp.walker=0;save()})})}}
function tapMarket(wx,wy,down){const m=S.mk;if(!m)return;
 const hitF=k=>{const f=MK.front[k];return wx>=f.x-3&&wx<f.x+18&&wy>=f.y-10&&wy<f.y+14},hitB=wx>=MK.back.x-3&&wx<MK.back.x+19&&wy>=MK.back.y-8&&wy<MK.back.y+16;
 if(m.ph==='prep'){for(let k=0;k<2;k++)if(hitF(k)){modal={k:'pick',slot:k};SND.sfx('ui');return}return}
 if(m.ph!=='sell')return;
 if(m.mag&&m.mag.st==='hold'&&Math.abs(wx-(m.mag.x-L.ox))<14&&Math.abs(wy-(m.mag.y-L.oy))<14){dropMag();return}
 for(let k=0;k<2;k++)if(hitF(k)){if(!asking().length){if(S.day!==3){modal={k:'pick',slot:k};SND.sfx('ui')}return}// 손님이 없을 때 앞줄 바구니 = 앞줄 바꾸기
  m.press={k,t:0};return}// 누르기 시작: 떼면 건넴, 0.4초 넘게 꾹 = 덤
 if(hitB){modal={k:'back'};SND.sfx('ui')}}
function marketRelease(){const m=S.mk;if(!m||!m.press)return;const p=m.press;m.press=null;if(m.ph!=='sell')return;give(m.front[p.k],MK.front[p.k],{dum:p.t>=.4})}
function give(t,from,o){o=o||{};const m=S.mk,as=asking();if(!t||inv(t)===0){SND.sfx('nope');return}if(!as.length){pop(L.ox+64,L.oy+92,'손님을 기다려요',P.white,5);return}
 const cand=as.filter(x=>x.want===t&&avail(t,x)>0);if(!cand.length&&as.some(x=>x.want===t&&(x.contest||x.pick))){const w2=as.find(x=>x.want===t&&(x.contest||x.pick));pop(w2.x,w2.y-50,'이건 맡아 둔 거예요~',P.coin,7);return}if(!cand.length){SND.sfx('nope');const f=as[0];pop(f.x,f.y-34,JO(CR[t].n,'은','는')+' 말고~',P.white,5);f.shake=.4;return}
 // 마지막 한 단: 이야기 손님과 처음 온 손님이 둘 다 이걸 원하면 누구 줄지 고른다
 const pa=cand.find(x=>x.pick==='s'),pb=cand.find(x=>x.pick==='n');if(pa&&pb&&!o.to){modal={k:'who',t,from,dum:o.dum,a:pa,b:pb};SND.sfx('ui');return}
 const c=o.to||cand[0];
 if(from&&from.x===MK.back.x&&from.y===MK.back.y&&!o.now){c.st='wait';plyr&&(plyr.dir=1);m.pend.push({t:.8,fn:()=>{if(plyr)plyr.dir=0;if(inv(t)>0){c.st='ask';give(t,from,Object.assign({},o,{now:1,to:c}))}else c.st='ask'}});return}// 뒤 바구니: 몸 돌려 뒤지는 0.8초
 const pickWait=pickPending()&&!c.pick,totInv=SELL.reduce((a2,x)=>a2+inv(x),0);const dum=o.dum&&avail(t,c)>=2&&totInv-2>=(pickWait?1:0);if(o.dum&&!dum)setTimeout(()=>pop(c.x,c.y-44,'괜찮아요~',P.white,5),120);// 마지막 한 단 몫은 덤으로 쓰지 않는다
 const q=takeInv(t);if(dum)takeInv(t);const val=CR[t].pr+(q>=3?1:0);c.hop=.5;
 m.faces.push(c.who);if(dum){m.dumW.push(c.who);m.st.dum++;const g=m.groups[c.gid];if(g){g.dum=1;if(g.name&&S.day===3){S.dum=S.dum||{};S.dum[g.name]=1}}m.dumHint=0;
  setTimeout(()=>{pop(c.x,c.y-44,'아이고, 손도 크네!',P.coin,6);puff(c.x,c.y-30,10,[P.red,P.white],14,12)},150)}
 const fx=L.ox+(from?from.x+7:64),fy=L.oy+(from?from.y:70);fly(BUNDLE[t],fx,fy,c.x,c.y-12,()=>{SND.sfx('happy')});if(dum)setTimeout(()=>fly(BUNDLE[t],fx,fy,c.x+2,c.y-14,()=>SND.sfx('happy')),140);
 c.st='paid';m.served++;m.st.served++;
 // 두 무리 마지막 한 단: 준 쪽 무리는 박수, 다른 쪽은 다른 채소로 바꿔 산다(실패 아님)
 if(c.contest&&m.cres&&m.cres.pid===c.contest&&m.cres.t===t){const pid=c.contest,o2=cust.find(x=>x!==c&&x.contest===pid&&x.st!=='leave'&&x.st!=='paid');(m.cdone=m.cdone||{})[pid]=1;nextPair();
  if(o2){if(o2.st==='ask')m.st.ch++;o2.contest='';const g2=m.groups[o2.gid];if(g2)g2.sw=1;const alt=SELL.filter(v=>v!==t&&avail(v,o2)>0).sort((a,b)=>avail(b,o2)-avail(a,o2))[0];
   if(alt){o2.want=alt;o2.switched=1;o2.pat=Math.max(o2.pat,6);o2.hop=.5;setTimeout(()=>pop(o2.x,o2.y+(L.mode==='P'?14:-40),'그럼 '+JO(CR[alt].n,'으로','로')+' 할게요~',P.white,5),300)}else{o2.saidNo=1;o2.pat=Math.min(o2.pat,2);setTimeout(()=>pop(o2.x,o2.y-40,'다음 장에 또 올게요~',P.white,5),300)}}}
 // 마지막 한 단이 남으면 그때 '누구 줄까' 두 손님이 온다(정한 시각보다 먼저)
 if(SELL.reduce((a,x)=>a+inv(x),0)<=2&&m.q.some(o=>o.pick)){if(!m.resv)m.resv=scarcest();m.q.forEach(o=>{if(o.pick)o.at=Math.min(o.at,m.t+1.2+(o.pick==='n'?.3:0))});m.q.sort((a,b)=>a.at-b.at)}
 for(let i=0;i<val;i++)setTimeout(()=>{fly(ICON.coin,c.x,c.y-14,L.ox+MK.coin.x,L.oy+MK.coin.y,()=>{S.coins++;m.earned++;SND.sfx('coin');basketBump=.2;coinBump=.18;puff(L.ox+MK.coin.x,L.oy+MK.coin.y+2,3,[P.coin,P.white],10,8);save()})},250+i*120);
 const lines={spinach:'시금치 달다~',naengi:'냉이 향 좋네!',yeolmu:'열무김치 담가야지',sangchu:'상추 싱싱하다!',jjokpa:'쪽파 파전 해야겠다'};if(!dum)pop(c.x,c.y-28,q>=3?'실하네!':lines[t],P.coin,5);
 if(c.regular&&c.lead===false)pop(c.x,c.y-40,'또 왔어요!',P.white,5);
 // 무리 전원에게 다 건네면 '한 번에 다 샀다!' — 박수·동전 1닢 더·장 사진에 웃는 얼굴
 const g=m.groups[c.gid];if(g&&!c.pick&&!c.sp){g.served++;(g.ws=g.ws||[]).push(c.who);if(g.served>=g.n&&!g.gone&&!g.sw&&g.n>=2){g.ws.forEach(w=>m.clapW.push(w));m.st.clap++;cust.filter(x=>x.gid===c.gid).forEach(x=>x.hop=.8);setTimeout(()=>{pop(c.x,c.y-52,'한 번에 다 샀다!',P.coin,6);puff(c.x,c.y-30,14,[P.coin,P.white,P.red],20,14);SND.sfx('happy');fly(ICON.coin,c.x,c.y-14,L.ox+MK.coin.x,L.oy+MK.coin.y,()=>{S.coins++;m.earned++;SND.sfx('coin');coinBump=.18;save()})},450)}}
 const sp2=c.sp;c.st='leave';c.pose=null;
 if(c.pick){const other=cust.find(x=>x.gid===c.gid&&x!==c&&x.st==='ask');const pk=PICK[S.day];S.ev['pick'+S.day]=c.pick==='s'?'story':'new';m.st.pick=S.ev['pick'+S.day];m.resv=null;
  if(other){other.st='stay';other.hop=.4;m.st.ch++}
  const done=()=>{if(other){other.st='leave'}save()};
  if(c.pick==='s')say(pk.s,S.day===3?['그래, 고맙다.','네 할머니랑 새벽마다 이 길로 장 보러 다녔지. 보따리 이고, 수다 떨면서.']:['역시! 이걸로 된장국 한 솥 끓인다.','다 끓으면 너도 한 그릇 먹고 가. 꼭이다!'],()=>{if(other)pop(other.x,other.y-34,'괜찮아요, 다음 장에 또 올게요!',P.white,5);done()});
  else say(pk.s,['잘했다. 처음 온 사람 먼저 챙겨야 또 온다.'],()=>say(pk.n,S.day===3?['고마워요! 돌잔치 떡 나오면 꼭 한 접시 갖다줄게요!']:['고맙습니다! 집에 가서 쪽지라도 써 둘게요.'],done))}
 if(sp2==='sunja3'){c.st='stay';say('sunja',dum?['(한 줌 더 얹은 걸 보고 웃는다)','…네 할머니 손이네. 그 사람도 꼭 이렇게 줬어.']:['(시금치 한 잎을 씹어 본다)','…네 할머니 맛이다.','그 사람, 장에 나오면 꼭 시금치부터 팔았지. 나는 그 옆에서 냉이 팔고.'],()=>{c.st='leave';S.ev.taste=1;save()})}
 if(sp2==='boss3'||sp2==='boss8'){c.pose='up';c.st='stay';say('boss',sp2==='boss3'?['냉이! 냉이 있었어?! 이거지!! 이 향이야!','오늘 국밥집 냉이된장국 개시다! 고마워!']:['왔다 왔어, 냉이! 기다렸다고!','잠깐만 있어 봐. 오늘은 내가 한 그릇 쏜다!'],()=>{c.st='leave';c.pose=null;if(sp2==='boss8')S.ev.treat=1;save()})}
 if(sp2==='kid8'){c.st='stay';say('kid',S.kidL===2?['약속한 상추! 엄마가 사 오래요. 학교 숙제는 제가 다시 해 볼게요!']:['엄마 심부름이에요! 제 상추는 벌써 손바닥만 해요!'],()=>{c.st='leave';save()})}
 if(sp2==='sunja8'){c.st='stay';say('sunja',(dum?['(얹어 준 한 줌을 보고 웃는다) 그래, 이 손이야.']:[]).concat(['네 할머니한테 전화해야겠다. 이 맛 그대로라고.']),()=>{c.st='leave';save()})}
 save()}
function bossMiss(){const m=S.mk;if(!m||S.ev['bm'+S.day])return;S.ev['bm'+S.day]=1;say('boss',['냉이… 없어…?','(털썩) …다음 장엔 꼭… 꼭 부탁해…'],()=>say('me',['다음 장 냉이, 꼭 맡아 둘게요!']))}
function afterMarket(){const m=S.mk;cust.length=0;m.press=null;
 // 오늘 장 사진: 건넨 얼굴, 덤 받은 사람은 손 흔듦, '한 번에 다 샀다' 무리는 박수. 공책에 붙고 1장 끝에 두 장 나란히
 S.photo=S.photo||{};const fa=[];(m.faces||[]).forEach(w=>{if(!fa.includes(w))fa.push(w)});S.photo[S.day]={f:fa.slice(0,12),w:[...new Set(m.dumW||[])],c:[...new Set(m.clapW||[])],pk:S.ev['pick'+S.day]||''};
 if(m.st){m.st.photo=S.photo&&S.photo[S.day]?1:0;m.st.empty=Math.round(m.st.empty*10)/10;m.st.len=Math.round(m.t);const st=Object.assign({day:S.day},m.st);(window.__tbStats=window.__tbStats||[]).push(st);try{console.log('[teotbat-market]',JSON.stringify(st))}catch(e){}}
 const go=()=>{m.ph='photo';m.pt=3;m.phB=0;SND.sfx('happy');save()};// 가게 전에 '오늘 장 사진'을 2초 남짓 보여 준다
 const left=SELL.reduce((a,t)=>a+inv(t),0);
 if(S.day===8&&S.ev.treat){say('boss',['자, 냉이된장국 한 그릇! 뜨거우니까 후후 불어 먹어.'],()=>{S.ev.bowl=1;say('me',['(후루룩) …봄 맛이다.'],()=>{S.ev.bowl=0;shareScene(go)})})}
 else if(S.day===8)shareScene(go)
 else{const end=()=>say('me',[m.earned>0?'장 보러 온 사람들 덕에 바구니가 가벼워졌다. 동전 바구니는 묵직하다.':'오늘은 조용한 장이었다. 다음 장엔 바구니를 더 채워 오자.'],go);
  if(left){cust.push({who:'sunja',x:L.ox+40,y:L.oy+102,dir:0,st:'stay',moving:false,pat:99,want:'spinach'});say('sunja',['남은 건 내가 경로당 가져갈게. 어르신들 저녁 반찬 하면 딱이다.'],()=>{flyBundles(99,L.ox+40,L.oy+86);setTimeout(()=>{cust.length=0;save();end()},600)})}else end()}}
// 마지막 장 뒤: 남은 채소는 사람에게 건넨다(순자 할머니·도윤·할머니께 상자)
function flyBundles(n,tx2,ty2){const b=MK.back;let k=0;for(const t of SELL){while(inv(t)>0&&k<n){takeInv(t);const d=k*140;setTimeout(()=>{fly(BUNDLE[t],L.ox+b.x+8,L.oy+b.y,tx2,ty2,()=>{SND.sfx('happy');puff(tx2,ty2,5,[P.coin,P.white],12,6)})},d);k++}}return k}
function shareScene(done){const n=SELL.reduce((a,t)=>a+inv(t),0);if(!n){done();return}
 if(S.ev.shared){/* 이미 나눈 날(다시 연 장 등): 남은 건 말없이 사라지지 않고 순자 할머니가 경로당으로 */cust.length=0;cust.push({who:'sunja',x:L.ox+40,y:L.oy+102,dir:0,st:'stay',moving:false,pat:99,want:'spinach'});say('sunja',['남은 건 내가 경로당 가져갈게. 어르신들 봄 반찬 하면 딱이다.'],()=>{flyBundles(99,L.ox+40,L.oy+86);setTimeout(()=>{cust.length=0;save();done()},600)});return}
 cust.length=0;cust.push({who:'sunja',x:L.ox+40,y:L.oy+102,dir:0,st:'stay',moving:false,pat:99,want:'spinach'},{who:'kid',x:L.ox+92,y:L.oy+102,dir:0,st:'stay',moving:false,pat:99,want:'sangchu'});
 const a=Math.max(1,Math.ceil(n/3)),b=Math.max(0,Math.min(n-a,Math.ceil(n/3)));
 say('me',['장을 접고 보니 바구니에 채소가 좀 남았다.','남은 건 팔지 말고… 고마운 사람들한테 건네자.'],()=>{flyBundles(a,L.ox+40,L.oy+86);
  say('sunja',['어머, 나 주는 거야? 네 할머니도 장 끝나면 꼭 이렇게 싸 줬어.'],()=>{if(b)flyBundles(b,L.ox+92,L.oy+86);
   say('kid',['우와! 엄마가 좋아하겠다! 다음엔 제 상추 갖다 드릴게요!'],()=>{const r=flyBundles(99,L.ox+64,L.oy+60);
    say('me',[r?'나머지는 상자에 담아 할머니께 부치자. 「할머니, 제가 키웠어요.」':'할머니께는 전화로 자랑해야지.'],()=>{S.ev.shared={s:a,k:b,g:r};cust.length=0;save();done()})})})})}
function shopBuy(it){if(it.k==='seed'||it.k==='tool'){if(S.coins<it.p){SND.sfx('nope');return}S.coins-=it.p;it.give(S);SND.sfx('coin');pop(L.W/2,L.H/2-20,it.n+' 샀다',P.coin,6);save();mirror();return}
 if(ownIt(it.id)){S.eq[it.k]=S.eq[it.k]===it.id?'':it.id;bgKey='';SND.sfx('ui');save();return}
 if(S.coins<it.p){SND.sfx('nope');return}S.coins-=it.p;S.own[it.id]=1;S.eq[it.k]=it.id;bgKey='';SND.sfx('happy');pop(L.W/2,L.H/2-20,it.n+'!',P.coin,6);save();mirror()}
function endMarket(){modal=null;S.mk=null;cust.length=0;S.scene='field';bgKey='';if(plyr){plyr.x=L.ox+48;plyr.y=L.oy+44;plyr.dir=0}endDay()}

// ───────── 업데이트
function update(dt){clock+=dt;if(stale)return;if(shake>0)shake-=dt;cam.x*=.86;cam.y*=.86;if(basketBump>0)basketBump-=dt;if(coinBump>0)coinBump-=dt;if(S.ev.scw>0)S.ev.scw-=dt;
 const paused=DLG.length||modal;
 if(plyr)updPlayer(dt,paused);
 updNpc(dt);updBall(dt);updMagpie(dt);updWalkers(dt);
 if(!paused&&S.scene==='field'){S.f+=dt/DAY;if(S.f>1)S.f=1}
 if(S.scene==='field')events();
 if(S.scene==='field'&&S.day===1&&S.tut>=4&&!S.ev.tipDone&&!paused)S.ev.tipT=(S.ev.tipT||0)+dt;
 if(S.scene==='market'){if(S.mk&&S.mk.ph==='photo'&&!DLG.length){S.mk.pt-=dt;if(S.mk.pt<=0){S.mk.ph='shop';modal={k:'shop',t0:clock};save()}}updMarket(dt);const m=S.mk;if(m&&m.ph==='sell'){const c=counterCust();if(c&&c.who==='boss'&&c.want==='naengi'&&avail('naengi',c)===0&&!S.ev['bm'+S.day]){bossMiss();c.st='leave'}}}
 if(ptr.hold){const h=ptr.hold;if(h.arr){h.t+=dt;if(Math.floor(h.t*12)!==Math.floor((h.t-dt)*12))SND.sfx('shake');if(h.t>=HOLD&&!h.ready){h.ready=true;pop(plyr.x,plyr.y-26,'놓아요!',P.coin,5)}}}
 if(botOn)bot(dt);
 if(Math.floor(clock*2)!==Math.floor((clock-dt)*2)&&S.scene==='field')saveTick()}
let lastAuto=0;function saveTick(){if(!document.hidden&&Date.now()-lastAuto>8000){lastAuto=Date.now();save()}}
function updPlayer(dt,paused){const p=plyr;if(p.act>0)p.act-=dt;if(p.sq>0)p.sq-=dt*4;if(p.pump>0)p.pump-=dt;
 let kx=0,ky=0;if(!paused){if(keys.ArrowLeft||keys.KeyA)kx--;if(keys.ArrowRight||keys.KeyD)kx++;if(keys.ArrowUp||keys.KeyW)ky--;if(keys.ArrowDown||keys.KeyS)ky++}
 if(kx||ky){p.tx=null;p.next=null;const sp2=93;p.x+=kx*sp2*dt;p.y+=ky*sp2*dt;p.dir=Math.abs(kx)>=Math.abs(ky)?(kx<0?3:2):(ky<0?1:0);p.moving=true;p.wt+=dt}
 else if(p.tx!=null&&!paused){const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),sp2=botOn?140:117;if(d<1.2){p.x=p.tx;p.y=p.ty;p.tx=null;p.moving=false;const a=p.next;p.next=null;arrive(a)}else{p.x+=dx/d*Math.min(d,sp2*dt);p.y+=dy/d*Math.min(d,sp2*dt);p.moving=true;p.wt+=dt;p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?3:2):(dy<0?1:0)}}
 else p.moving=false;
 if(p.moving&&clock-lastStep>.28){lastStep=clock;SND.sfx('step')}
 p.x=Math.max(L.ox+6,Math.min(L.ox+122,p.x));p.y=Math.max(L.oy+36,Math.min(L.oy+126,p.y))}

// ───────── 그리기
function render(dt){lx.fillStyle=P.ink;lx.fillRect(0,0,L.W,L.H);hits=[];
 if(S.scene==='title'){renderBg();lx.drawImage(bgC,0,0);drawPlots();drawScene();tint(.25,'#1d2747');drawFX(dt);titleUI();return}
 renderBg();const sh=shake>0?Math.round((Math.random()-.5)*2):0;lx.save();lx.translate(sh+Math.round(cam.x),Math.round(cam.y));lx.drawImage(bgC,0,0);
 if(S.scene!=='market'){drawPlots();hintsWorld()}
 drawScene();ambient(dt);drawFX(dt);
 // 시간 빛깔(아침 금빛 → 한낮 그대로 → 저녁 주황 → 해 질 녘 보라 → 밤 남색)
 grade();
 if(S.scene==='market'){signText();if(S.mk&&S.mk.ph==='sell')marketWorldUI()}
 if(S.ev.bowl)gukbap();
 lx.restore();
 if(S.scene!=='end')vignette();
 hudUI();
 if(S.scene==='night')nightUI();else if(S.scene==='rest')restUI();else if(S.scene==='end')endUI();
 else if(S.scene==='dawn')dawnUI();else if(S.scene==='market')marketUI();
 if(modal)modalUI();
 drawDlg(dt);if(stale)staleUI()}
// 다른 창에서 더 앞선 기록을 쓰는 중: 이 창은 저장을 멈추고 부드럽게 알린다(기록이 뒤로 가지 않게)
function staleUI(){texts.length=0;hits=[];tint(.93,P.ink);const W2=Math.min(L.W-8,150),H2=46,x=Math.round((L.W-W2)/2),y=Math.round((L.H-H2)/2);panel(x,y,W2,H2,'paper');img(ICON.note,x+5,y+5);
 tx('다른 창에서 이어 하고 있어요',x+22,y+7,6,P.redD);tx('기록은 그대로 지켜져요',x+22,y+17,5,P.soil);btn(x+(W2-84)/2,y+H2-17,84,14,'여기서 이어 하기',()=>{SND.sfx('ui');resumeHere()},{st:'green',id:'resume'});endButtons()}
function grade(){const sc=S.scene,f=S.f||0;
 if(sc==='field'){if(f<.26)tint((.26-f)/.26*.2,P.coin);if(f>.55)tint(Math.min(.36,(f-.55)*1.1),P.orange);if(f>.82)tint(Math.min(.16,(f-.82)*.9),P.purple)}
 else if(sc==='market')tint(.06,P.coin);
 else if(sc==='dawn'){tint(.16,P.purple);tint(.07,P.coin)}
 else if(sc==='night'||sc==='rest')tint(sc==='night'?.55:.2,'#1d2747')}
// 가장자리를 살짝 어둡게(팔레트 잉크색, 한 번 만들어 두고 씀)
let vigC=null,vigK='';function vignette(){const k=L.W+'x'+L.H;if(vigK!==k){vigK=k;vigC=document.createElement('canvas');vigC.width=L.W;vigC.height=L.H;const g=vigC.getContext('2d'),r=Math.hypot(L.W,L.H)/2,gr=g.createRadialGradient(L.W/2,L.H/2,r*.38,L.W/2,L.H/2,r);gr.addColorStop(0,'rgba(42,28,22,0)');gr.addColorStop(1,'rgba(42,28,22,0.5)');g.fillStyle=gr;g.fillRect(0,0,L.W,L.H)}
 lx.globalAlpha=S.scene==='night'?1:.8;lx.drawImage(vigC,0,0);lx.globalAlpha=1}
function tint(a,c){lx.globalAlpha=a;lx.fillStyle=c;lx.fillRect(0,0,L.W,L.H);lx.globalAlpha=1}
function hintsWorld(){if(S.scene==='night'||S.scene==='end')return;const bob=Math.round(Math.sin(clock*5)*1.5);
 const mark=(tx2,ty2)=>{const X=L.ox+tx2*16,Y=L.oy+ty2*16;lx.globalAlpha=.55+.35*Math.sin(clock*6);lx.fillStyle=P.coin;lx.fillRect(X,Y,16,1);lx.fillRect(X,Y+15,16,1);lx.fillRect(X,Y,1,16);lx.fillRect(X+15,Y,1,16);lx.globalAlpha=1;img(ICON.arrow,X+4,Y-9+bob)};
 if(S.scene==='field'&&S.tut<4){const i=S.tut===0?0:S.tutI;const c=i!=null?PLOT(i):null;if(S.tut===0&&!mature(S.plots[0])){const j=S.plots.findIndex(mature);if(j>=0){const c2=PLOT(j);mark(c2.x,c2.y)}}else if(c)mark(c.x,c.y)}
 else if(S.ev.pumpHint&&S.can===0)mark(0,2);
 // 반짝이: 다 큰 작물·냉이, 물 필요한 칸엔 물방울
 for(let i=0;i<12;i++){const p=S.plots[i],c=PLOT(i),X=L.ox+c.x*16,Y=L.oy+c.y*16;if(mature(p)&&Math.floor(clock*4+i)%5===0){lx.fillStyle=P.white;lx.fillRect(X+3+(i*5)%9,Y+2,1,1);lx.fillRect(X+2+(i*5)%9,Y+3,3,0)}
  if(S.scene==='field'&&p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja')img(ICON.drop,X+11,Y-4+bob);
  if(S.scene==='field'&&FROST(S.day)&&S.ev[S.day+'f']&&p.s===2&&!mature(p)&&!p.cv&&p.c!=='gamja'&&Math.floor(clock*2)%2){lx.fillStyle=P.white;lx.fillRect(X+1,Y+1,2,1);lx.fillRect(X+13,Y+1,2,1)}}
 for(let k=0;k<3;k++)if(ngReady(k)&&Math.floor(clock*4+k*2)%6===0){const c=NG[k];lx.fillStyle=P.white;lx.fillRect(L.ox+c.x*16+12,L.oy+c.y*16+5,1,1)}}
function calendar(x,y,cw){for(let d=1;d<=8;d++){const X=x+(d-1)*cw,mk=MARKET(d),now=d===S.day,done=d<S.day||(d===S.day&&(S.scene==='night'||S.scene==='rest'));lx.fillStyle=P.ink;lx.fillRect(X,y,cw-1,7);lx.fillStyle=now?P.coin:mk?P.red:P.wall;lx.fillRect(X+1,y+1,cw-3,5);if(done){lx.fillStyle=now?P.strawD:P.redD;lx.fillRect(X+2,y+3,cw-5,1)}if(mk&&!now){lx.fillStyle=P.white;lx.fillRect(X+(cw>>1)-1,y+2,1,1)}}}
function sunBar(x,y,w){if(S.scene==='market'&&S.mk){const m=S.mk,f=m.ph==='prep'?0:m.ph==='sell'?Math.min(1,m.t/80):1;lx.fillStyle=P.ink;lx.fillRect(x,y+3,w,3);lx.fillStyle=P.orange;lx.fillRect(x+1,y+4,Math.round((w-2)*f),1);img(ICON.sun,x+Math.round((w-11)*f),y-1);return}lx.fillStyle=P.ink;lx.fillRect(x,y+3,w,3);lx.fillStyle=S.f>.72?P.orange:P.sky||P.vinyl;lx.fillRect(x+1,y+4,Math.round((w-2)*Math.min(1,S.f)),1);const night=S.scene==='night'||S.scene==='rest';img(night?ICON.moon:ICON.sun,x+Math.round((w-11)*Math.min(1,night?1:S.f)),y-1)}
function coinsRow(x,y,w,n){const per=Math.max(3,Math.floor(w/6));const show=Math.min(n,per*3);for(let i=0;i<show;i++)img(ICON.coinS,x+(i%per)*6,y-Math.floor(i/per)*3);if(n>show){lx.fillStyle=P.coin;lx.fillRect(x+per*6-2,y-8,3,1)}}
const HP={};   // 상태 그림 위치(첫날 손가락 안내용)
function toMarket(){const d=[3,8].find(x=>x>=S.day);return d==null?-1:d-S.day}
const KN=['','하루','이틀','사흘','나흘','닷새','엿새','이레'];
function marketLine(){const n=toMarket();return n===0?'오늘 장날':n===1?'내일 장날':n===2?'모레 장날':n>0?'장날까지 '+(KN[n]||'며칠'):'봄이 온다'}// 숫자 글자 없이
function bowlMeter(x,y){img(ICON.bowlE,x,y);const h=Math.ceil(4*Math.max(0,S.en)/24);if(h>0){lx.fillStyle=P.ink;lx.fillRect(x+3,y+5-h-1,8,1);lx.fillStyle=P.white;lx.fillRect(x+3,y+5-h,8,h);lx.fillStyle=P.snowS;lx.fillRect(x+9,y+5-h,2,h)}if(S.en<=4&&Math.floor(clock*3)%2){lx.fillStyle=P.red;lx.fillRect(x+6,y-2,2,2)}HP.bowl={x:x+7,y}}
function canMeter(x,y,big){img(S.can>0?ICON.can:ICON.canE,x,y);for(let k=0;k<5;k++){lx.fillStyle=P.ink;lx.fillRect(x+15+k*3,y+(big?4:6),3,5);lx.fillStyle=k<S.can?P.blue:P.snowS;lx.fillRect(x+16+k*3,y+(big?5:7),1,3)}HP.can={x:x+7,y}}
function coinPile(x,y,w,n){// 동전은 숫자 없이 그림 개수로: 다섯 개씩 쌓은 더미
 const cols=Math.max(1,Math.floor(w/7)),show=Math.min(n,cols*5);for(let i=0;i<show;i++){const c=Math.floor(i/5),r=i%5;img(ICON.coinS,x+c*7,y-r*2)}if(n>show){lx.fillStyle=P.coin;lx.fillRect(x+cols*7-1,y-10,2,1);lx.fillRect(x+cols*7-1,y-8,2,1)}HP.coin={x:x+3,y:y-4}}
function basketArt(x,y){// 바구니 안에 실제 채소 묶음 그림을 쌓는다
 const bp={x:x+8,y};const ks=SELL.filter(t=>inv(t)>0);let k=0;for(const t of ks){const n=Math.min(2,inv(t));for(let j=0;j<n&&k<6;j++,k++)img(BUNDLE[t],x-1+(k%3)*5,y-9-Math.floor(k/3)*4-(basketBump>0?2:0))}
 img(ICON.basket,x,y-(basketBump>0?2:0));HP.basket={x:x+8,y:y-4};return bp}
function todo(){const dots=n=>' '+'●'.repeat(Math.min(5,n));if(S.scene==='night'||S.scene==='rest')return [[ICON.moon,'푹 쉬어요']];const out=[],F=S.plots;const young=F.filter(p=>p.s===2&&!mature(p)&&p.c!=='gamja');
 if(S.scene==='dawn')return [[ICON.basket,'다 큰 것 뽑기'],[ICON.arrow,'장터로 가기']];
 if(FROST(S.day)&&S.ev[S.day+'f']&&S.vinyl>0){const n=young.filter(p=>p.w&&!p.cv).length;if(n)out.push([ICON.vinyl,'비닐 덮기'+dots(n)])}
 const m=F.filter(mature).length;if(m)out.push([ICON.hand,'뽑기'+dots(m)]);
 const w=young.filter(p=>!p.w).length;if(w)out.push([ICON.drop,'물 주기'+dots(w)]);
 const t=F.filter(p=>p.s===1).length;if(t&&SEEDS.some(k=>S.seeds[k]>0))out.push([ICON.seed,'심기'+dots(t)]);
 if([0,1,2].some(ngReady))out.push([BUNDLE.naengi,'냉이 캐기']);
 if(F.some(p=>p.s===0)&&S.en>3)out.push([ICON.hoe,'흙 고르기']);
 out.push([ICON.moon,'마루에서 쉬기']);return out.slice(0,3)}
function hudUI(){const sc=S.scene;if(sc==='title')return;const B=L.bar,st=L.stat,P2=L.mode==='P';if(sc==='end'&&!S.ev.endShown)return endButtons();
 // 위: 며칠째 · 장날까지 · 해(하루 남은 시간)
 if(P2){panel(B.x,B.y,B.w,B.h,'wood');tx(DAYN[S.day],B.x+4,B.y+3.5,6,P.white,'left',{ol:P.ink});tx(marketLine(),B.x+B.w-50,B.y+3.5,5,MARKET(S.day)?P.coin:P.straw,'right',{ol:P.ink});sunBar(B.x+4,B.y+12,B.w-8);HP.sun={x:B.x+4+Math.round((B.w-19)*Math.min(1,S.f))+5,y:B.y+12}}
 else{panel(B.x,B.y,B.w,B.h+4,'wood');tx(DAYN[S.day],B.x+B.w/2,B.y+4,6,P.white,'center',{ol:P.ink});tx(marketLine(),B.x+B.w/2,B.y+14,5,MARKET(S.day)?P.coin:P.straw,'center',{ol:P.ink});sunBar(B.x+4,B.y+28,B.w-8);HP.sun={x:B.x+4+Math.round((B.w-19)*Math.min(1,S.f))+5,y:B.y+28}}
 // 단추: 닫기·소리·공책
 const bx=P2?B.x+B.w-14:L.right.x+L.right.w-14,by=P2?B.y+1:L.right.y;
 btn(bx,by,14,13,'',close,{icon:ICON.x,st:'red',id:'x'});btn(bx-15,by,14,13,'',toggleMute,{icon:SND.muted?ICON.spkX:ICON.spk,st:'wood',id:'mute'});HP.note={x:bx-23,y:by+6};btn(bx-30,by,14,13,'',()=>{modal={k:'note'};SND.sfx('ui')},{icon:ICON.note,st:'wood',id:'note'});
 if(sc==='market'||sc==='end'){statusMarket();if(!P2&&sc==='market')facesPanel();return}
 if(P2){panel(st.x,st.y,st.w,st.h,'paper');bowlMeter(st.x+3,st.y+2);canMeter(st.x+20,st.y+1);basketArt(st.x+60,st.y+2);coinPile(st.x+80,st.y+8,Math.min(36,st.w-120),S.coins);miniNext(st.x+st.w-38,st.y+1)}
 else{panel(st.x,st.y,st.w,st.h+20,'paper');bowlMeter(st.x+3,st.y+3);canMeter(st.x+18,st.y+2,1);basketArt(st.x+3,st.y+21);coinPile(st.x+24,st.y+28,st.w-28,S.coins);
  lx.fillStyle=P.snowS;lx.fillRect(st.x+4,st.y+36,st.w-8,1);tx('오늘 할 일',st.x+4,st.y+38,5,P.redD);
  todo().forEach(([ic,t],i)=>{const Y=st.y+47+i*10;lx.drawImage(ic,st.x+3,Y,9,9*ic.height/ic.width|0);tx(t,st.x+14,Y+1,5,P.ink)});
  // 오른쪽: 씨앗·비닐 판 + 공책 다음 장(내일)
  const R2=L.right;panel(R2.x,R2.y+16,R2.w,R2.h-16,'paper');nextPage(R2.x+2,R2.y+86,R2.w-4);
  // 씨앗 판 아래 빈칸: 오늘 하늘 한 줄(그림 + 짧은 말, 숫자 없음)
  if(S.scene==='field'){const n=SEEDS.filter(k=>S.seeds[k]>0||k===S.sel).length+(S.vinyl>0?1:0),y0=R2.y+19+22*n+1;if(R2.y+84-y0>=14){const v=sp(),cx3=R2.x+R2.w/2;
   lx.fillStyle=P.snowS;lx.fillRect(R2.x+4,y0,R2.w-8,1);const sy=y0+3,sx=R2.x+6,bob=Math.round(Math.sin(clock*2));
   if(v<.4){lx.fillStyle=P.white;for(const [a,b] of [[0,0],[6,3],[2,7],[9,8]])lx.fillRect(sx+a,sy+b+((Math.floor(clock*2)+a)%2),2,2)}else{img(ICON.sun,sx,sy+bob-2)}
   tx(v<.4?'눈이 남았어요':v<.7?'눈이 녹아요':'봄바람 솔솔',sx+13,sy+1,4.6,P.soil);if(R2.y+84-y0>=24){const t=CR[(S.plots.find(p=>p.s===2)||{}).c];tx(t?t.n+' 쑥쑥':'밭을 일궈요',sx+13,sy+10,4.6,P.leafD)}}}}
 seedBar();
 // 도움말 한 줄
 const h=hintText();if(h&&!DLG.length&&!modal){const Hh=L.hint;if(Hh.over){const w=Math.min(L.W-8,tw(h,5)+10);panel(Hh.x-w/2,Hh.y-3,w,10,'dark');tx(h,Hh.x,Hh.y-1.2,5,P.white,'center')}else tx(h,Hh.x,Hh.y,5,P.white,'center',{ol:P.ink})}
 tips()}
function miniNext(x,y){// 휴대폰 상태줄 오른쪽: '내일' 작은 그림
 lx.fillStyle=P.snowS;lx.fillRect(x-3,y+1,1,11);tx('내일',x,y+3.4,4.4,P.redD);const t=tomorrow();
 if(S.day>=8)return;if(MARKET(S.day+1)){lx.drawImage(ICON.basket,x+16,y+2,16,12);return}const list=t.length?t:['naengi'];list.slice(0,2).forEach((c,i)=>lx.drawImage(BUNDLE[c],x+14+i*10,y,12,12))}
function nextPage(x,y,w){if(S.scene!=='field'&&S.scene!=='night'&&S.scene!=='rest')return;if(S.night&&S.night.end)return;// 공책 다음 장이 반쯤 보인다: 내일 무엇이 크는지
 const h=38;lx.fillStyle=P.ink;lx.fillRect(x+1,y,w-2,h);lx.fillStyle=P.wall;lx.fillRect(x+2,y+1,w-4,h-1);lx.fillStyle=P.redD;lx.fillRect(x+2,y+1,2,h-1);lx.fillStyle=P.snowS;for(let yy=y+12;yy<y+h;yy+=6)lx.fillRect(x+6,yy,w-10,1);
 lx.fillStyle=P.white;lx.fillRect(x+w-7,y+1,5,5);lx.fillStyle=P.snowS;lx.fillRect(x+w-7,y+5,4,1);lx.fillRect(x+w-3,y+1,1,4);
 tx('내일',x+7,y+2,5,P.redD);const t=tomorrow();
 if(S.day>=8)tx('봄',x+7,y+12,5,P.soil);else if(MARKET(S.day+1)){img(ICON.basket,x+7,y+15);tx('장날',x+25,y+16,5,P.red)}
 else if(t.length){t.slice(0,3).forEach((c,i)=>img(BUNDLE[c],x+6+i*13,y+12));tx('다 커요',x+7,y+27,4.6,P.soil)}
 else{img(BUNDLE.naengi,x+6,y+13);tx('물 주면 쑥쑥',x+7,y+27,4.6,P.soil)}}
const TIPS=[['bowl','밥그릇 — 오늘 기운. 흙 고를 때 줄어요'],['can','물뿌리개 — 비면 펌프로'],['basket','바구니 — 딴 채소가 모여요'],['sun','해 — 끝까지 가면 하루 끝']];
function tips(){if(S.day!==1||S.ev.tipDone||S.tut<4||S.scene!=='field'||DLG.length||modal)return;const i=Math.floor((S.ev.tipT||0)/3.2);if(i>=TIPS.length){S.ev.tipDone=1;save();return}
 const [k,t]=TIPS[i],p=HP[k];if(!p)return;const bob=Math.round(Math.sin(clock*7)*1.5),up=p.y>L.H/2;const hx=p.x-4,hy=up?p.y-12+bob:p.y+12+bob;
 lx.save();if(!up){lx.translate(hx,hy+10);lx.scale(1,-1);lx.drawImage(ICON.hand,0,0);lx.restore()}else{lx.drawImage(ICON.hand,hx,hy);lx.restore()}
 const w=Math.min(L.W-6,tw(t,5)+10),bx=Math.max(3,Math.min(L.W-w-3,p.x-w/2)),by=up?hy-13:hy+12;panel(bx,by,w,11,'dark');tx(t,bx+w/2,by+2.4,5,P.white,'center')}
function seedBar(){const b=L.seeds,list=SEEDS.filter(k=>S.seeds[k]>0||k===S.sel);if(S.scene!=='field')return;const n=list.length+(S.vinyl>0?1:0);if(!n)return;
 const sz=b.dir==='h'?18:Math.min(20,Math.floor(b.h/Math.max(1,n))-2);let i=0;
 if(!S.sel||!S.seeds[S.sel])S.sel=list.find(k=>S.seeds[k]>0)||'';
 for(const k of list){const X=b.dir==='h'?b.x+i*(sz+3):b.x+(b.w-sz-2)/2,Y=b.dir==='h'?b.y:b.y+i*(sz+3);const on=S.sel===k;panel(X,Y,sz+2,sz,on?'green':'paper');img(ICON.seed,X+1,Y+2);lx.drawImage(BUNDLE[k],X+sz-10,Y+sz-12,10,10);
  const c=Math.min(8,S.seeds[k]);for(let d=0;d<c;d++){lx.fillStyle=on?P.white:P.soil;lx.fillRect(X+3+d*2,Y+sz-3,1,1)}hits.push({x:X,y:Y,w:sz+2,h:sz,fn:()=>{S.sel=k;SND.sfx('ui');pop(X+sz/2,Y-2,JO(CR[k].n+(k==='sangchu'?' 모종':' 씨'),'을','를')+' 골랐어요',P.white,5)},id:'seed-'+k});i++}
 if(S.vinyl>0){const X=b.dir==='h'?b.x+i*(sz+3):b.x+(b.w-sz-2)/2,Y=b.dir==='h'?b.y:b.y+i*(sz+3);panel(X,Y,sz+2,sz,'paper');img(ICON.vinyl,X+3,Y+3);for(let d=0;d<Math.min(8,S.vinyl);d++){lx.fillStyle=P.blue;lx.fillRect(X+3+d*2,Y+sz-3,1,1)}}
 if(b.dir==='h'){const X=b.x+b.w-30;}}
function hintText(){if(S.scene==='dawn')return '다 큰 것을 뽑고 [장터로 가기]';if(S.scene!=='field')return '';
 if(S.tut===0)return '반짝이는 시금치를 꾹 눌렀다가 떼요';if(S.tut===1)return '반짝이는 칸을 눌러 흙을 골라요(세 번)';if(S.tut===2)return '고른 흙을 누르면 씨를 심어요';if(S.tut===3)return '심은 칸을 한 번 더 누르면 물을 줘요';
 if(FROST(S.day)&&S.ev[S.day+'f']&&S.plots.some(p=>p.s===2&&!mature(p)&&!p.cv&&p.c!=='gamja')&&S.vinyl>0)return '서리 예보! 어린 싹을 눌러 비닐을 덮어요';
 if(mg&&mg.st!=='out')return '까치를 눌러 쫓아요';if(ball&&ball.rest)return '공을 눌러 던져 줘요';
 if(S.plots.some(mature))return '다 큰 작물은 꾹 눌렀다가 떼면 쑥!';if(S.can===0&&S.plots.some(p=>p.s===2&&!p.w&&!mature(p)))return '펌프를 눌러 물을 받아요';
 if(S.plots.some(p=>p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja'))return '물방울 칸에 물을 줘요';if(S.plots.some(p=>p.s===1)&&SEEDS.some(k=>S.seeds[k]>0))return '고른 흙에 씨를 심어요';
 if(S.en>3&&S.plots.some(p=>p.s===0))return '굳은 흙을 골라 둘 수 있어요';return '마루를 누르면 하루를 마쳐요'}
function facesPanel(){// 오늘 온 손님: 건넨 사람 얼굴이 하나씩 찍힌다
 const R2=L.right,m=S.mk||{},f=m.faces||[],cols=Math.max(1,Math.floor((R2.w-6)/16)),rows0=Math.max(1,Math.min(Math.floor((R2.h-49)/15),Math.ceil(f.length/cols)));panel(R2.x,R2.y+34,R2.w,Math.min(R2.h-34,17+rows0*15),'paper');tx('오늘 온 손님',R2.x+4,R2.y+38,5,P.redD);if(!f.length)tx('곧 와요',R2.x+4,R2.y+49,4.6,P.soilL);
 const rows=rows0,n=f.length;for(let i=0;i<Math.min(n,cols*rows);i++){const X=R2.x+4+(i%cols)*16,Y=R2.y+47+Math.floor(i/cols)*15;lx.fillStyle=P.snowS;lx.fillRect(X,Y,14,13);lx.fillStyle=P.wall;lx.fillRect(X+1,Y+1,12,11);
  if(f[i]){const im=PEOPLE[f[i]]&&PEOPLE[f[i]]['00'];if(im)lx.drawImage(im,0,0,14,11,X,Y+1,14,11)}}
 if(f.length>cols*rows){lx.fillStyle=P.coin;lx.fillRect(R2.x+R2.w-8,R2.y+R2.h-8,3,3)}}
function statusMarket(){const st=L.stat,P2=L.mode==='P';if(P2){panel(st.x,st.y,st.w,st.h,'paper');basketArt(st.x+4,st.y+2);coinPile(st.x+26,st.y+8,Math.min(st.w-30,60),S.coins);
  // 휴대폰: 동전 옆 빈 띠에 오늘 건넨 얼굴을 작게(뒤에서부터 들어갈 만큼)
  const piles=Math.min(Math.floor(Math.min(st.w-30,60)/7),Math.ceil(S.coins/5)),fx=st.x+26+piles*7+6,fw=st.x+st.w-3-fx,f=((S.mk||{}).faces||[]).filter((w,i,a)=>a.indexOf(w)===i),k=Math.max(0,Math.floor(fw/11));f.slice(-k).forEach((w,i)=>{const im=PEOPLE[w]&&PEOPLE[w]['00'];if(im)lx.drawImage(im,0,0,14,11,fx+i*11,st.y+2,11,9)});return}
 if(S.mk&&S.mk.ph==='photo')return;// 장 사진 동안 왼쪽 판은 숨긴다
 // PC: 내용 높이만큼만(빈 크림 칸 없이) — 바구니 그림 옆에 남은 채소 묶음, 그 아래 동전
 panel(st.x,st.y,st.w,44,'paper');tx('바구니',st.x+4,st.y+3,5,P.redD);basketArt(st.x+4,st.y+26);
 const ks=SELL.filter(t=>inv(t)>0),per=Math.max(1,Math.floor((st.w-30)/15));
 if(!ks.length)tx('다 건넸어요',st.x+24,st.y+14,4,P.soilL);ks.slice(0,per).forEach((t,i)=>{const X=st.x+26+i*15,Y=st.y+11;lx.drawImage(BUNDLE[t],X,Y,12,12);for(let d=0;d<Math.min(5,inv(t));d++){lx.fillStyle=P.leafD;lx.fillRect(X+1+d*2,Y+13,1,2)}});
 coinPile(st.x+26,st.y+35,st.w-30,S.coins)}// 동전은 바구니 옆·묶음 바로 아래(따로 칸 없이)
function signText(){tx('국밥',L.ox+108,L.oy+3.6,5.2,P.white,'center',{ol:P.ink})}
function marketWorldUI(){const m=S.mk,X=L.ox,Y=L.oy;const c=counterCust();
 // 줄 선 손님 머리 위 말풍선: 찾는 채소 그림(값·숫자 없음). 테두리 색 = 기다린 정도(초록→노랑→주황). 같은 무리는 말풍선 아래 같은 색 끈
 const as=cust.filter(c=>(c.st==='ask'||c.st==='walk'||c.st==='wait')&&c.x>X-4&&c.want);as.slice(0,6).forEach(cu=>{const pat=cu.st==='ask'?Math.max(0,cu.pat/(cu.pat0||9)):1,bob=Math.round(Math.sin(clock*4+cu.x*.3)*1),big=cu.pick==='n',bw=big?24:18,bx=Math.round(cu.x-bw/2),by=Math.round(cu.y-36+bob-(cu.hop>0?2:0));
  const edge=cu.contest&&m.cres&&cu.contest===m.cres.pid&&cu.st==='ask'?P.coin:cu.st!=='ask'?P.snowS:cu.preview?P.blue:pat>.5?P.leaf:pat>.25?P.coin:P.orange;lx.fillStyle=P.ink;lx.fillRect(bx+1,by,bw-2,15);lx.fillRect(bx,by+1,bw,13);lx.fillStyle=edge;lx.fillRect(bx+1,by+1,bw-2,13);lx.fillStyle=P.white;lx.fillRect(bx+2,by+2,bw-4,11);
  lx.fillStyle=P.ink;lx.fillRect(Math.round(cu.x)-2,by+15,4,1);lx.fillRect(Math.round(cu.x)-1,by+16,2,2);lx.fillStyle=P.white;lx.fillRect(Math.round(cu.x)-1,by+14,2,2);
  if(big){lx.drawImage(BUNDLE[cu.want],bx+2,by+2,12,12);lx.drawImage(BUNDLE[cu.want],bx+8,by+1,12,12);lx.drawImage(BUNDLE[cu.want],bx+5,by+3,12,12)}else lx.drawImage(BUNDLE[cu.want],bx+3,by+2,12,12);
  if(cu.preview)tx('?',bx+bw-4,by+2,6,P.blue,'center',{ol:P.white});
  if(cu.regular)img(ICON.heart,bx+bw-5,by-4);if(cu.st==='wait'){lx.fillStyle=P.soil;for(let k=0;k<3;k++)if(Math.floor(clock*6)%3>=k)lx.fillRect(bx+4+k*4,by+16,2,2)}
  if(cu.st==='ask'&&pat<.25&&Math.floor(clock*4)%2){lx.fillStyle=P.white;lx.fillRect(bx-3,by+3,2,1);lx.fillRect(bx-3,by+6,2,1)}});
 // 두 무리 마지막 한 단: 같은 채소를 기다리는 두 사람 말풍선 위를 금빛 끈으로 잇고 가운데 한 단 그림
 {const cs=cust.filter(c=>c.contest&&m.cres&&c.contest===m.cres.pid&&c.st==='ask'&&!c.moving);if(cs.length===2){const xa=Math.round(Math.min(cs[0].x,cs[1].x)),xb=Math.round(Math.max(cs[0].x,cs[1].x)),yy=Math.round(cs[0].y-40);lx.fillStyle=P.ink;lx.fillRect(xa-1,yy-1,xb-xa+3,5);lx.fillRect(xa-1,yy-1,4,8);lx.fillRect(xb-2,yy-1,4,8);lx.fillStyle=P.coin;lx.fillRect(xa,yy,xb-xa+1,3);lx.fillRect(xa,yy,2,6);lx.fillRect(xb-1,yy,2,6);lx.fillStyle=P.straw;lx.fillRect(xa+2,yy,xb-xa-3,1);const mx=Math.round((xa+xb)/2),bb=Math.round(Math.abs(Math.sin(clock*5))*4);lx.fillStyle=P.ink;lx.fillRect(mx-8,yy-15-bb,16,15);lx.fillStyle=P.coin;lx.fillRect(mx-7,yy-14-bb,14,13);lx.drawImage(BUNDLE[m.cres.t],mx-6,yy-14-bb,12,12)}}
 // 노란 화살표는 첫 장날 처음 두 손님에게만(그다음은 말풍선을 보고 고른다)
 if(S.day===3&&m.served<2&&c&&!m.dumHint){const f=m.front.indexOf(c.want);if(f>=0&&inv(c.want)>0&&Math.floor(clock*4)%2){const b=MK.front[f];img(ICON.arrow,X+b.x+3,Y+b.y-18)}}
 // 덤 알려 주기(순자 할머니가 한 번): 꾹 누르는 손 + 차오르는 고리
 if(m.dumHint&&c&&(c.sp==='sunja3'||c.sp==='sunja8')){const f=Math.max(0,m.front.indexOf(c.want)),b=MK.front[f],ph=(clock%1.4)/1.4;img(ICON.hand,X+b.x+4,Y+b.y-14+(ph<.3?0:2));ring(X+b.x+8,Y+b.y+2,10,Math.min(1,ph/.8),P.coin)}
 // 누르는 중: 0.4초 넘으면 고리가 다 차고 하트 = 덤
 if(m.press){const b=MK.front[m.press.k],r=Math.min(1,m.press.t/.4);ring(X+b.x+8,Y+b.y+2,10,r,r>=1?P.red:P.coin);if(r>=1)img(ICON.heart,X+b.x+4,Y+b.y-16)}
 // 장터 까치
 const g=m.mag;if(g){const fr=Math.floor(clock*8)%2?MAG.fly0:MAG.fly1;img(g.st==='drop'||g.st==='out'?fr:fr,g.x-6,g.y-5,g.st==='out'||g.x<g.tx?false:true);if(g.st==='hold'){lx.drawImage(BUNDLE[g.want],Math.round(g.x-5),Math.round(g.y+3),10,10);if(Math.floor(clock*3)%2){lx.fillStyle=P.white;lx.fillRect(Math.round(g.x)-9,Math.round(g.y)-8,18,1)}}}}
function ring(cx2,cy2,r,f,col){for(let a=0;a<48*f;a++){const t=-Math.PI/2+a/48*Math.PI*2;lx.fillStyle=P.ink;lx.fillRect(Math.round(cx2+Math.cos(t)*(r+1)),Math.round(cy2+Math.sin(t)*(r+1)),1,1);lx.fillStyle=col;lx.fillRect(Math.round(cx2+Math.cos(t)*r),Math.round(cy2+Math.sin(t)*r),1,1)}}
function gukbap(){// 냉이된장국 한 그릇: 둥근 뚝배기(갈색 테) · 된장 국물 · 초록 냉이 · 두부 · 김 두 줄이 흔들리며 올라감(두 배 크기, 검은 상자 없음)
 const X=Math.round(L.W/2),Y=Math.round(L.H/2-6);panel(X-46,Y-40,92,72,'paper');tx('냉이된장국',X,Y-37,5.5,P.redD,'center');
 const ell=(cx,cy,rx,ry,col)=>{lx.fillStyle=col;for(let j=-ry;j<=ry;j++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(j*j)/(ry*ry))));if(w>0)lx.fillRect(cx-w,cy+j,w*2+1,1)}};
 ell(X,Y+22,23,3,P.snowS);                                   // 그림자
 ell(X,Y+9,21,13,P.ink);ell(X,Y+8,20,12,P.jar);ell(X-11,Y+11,3,5,P.wood);lx.fillStyle=P.ink;lx.fillRect(X-19,Y+12,39,1);   // 깊은 몸통(뚝배기) + 반사 + 허리 줄
 lx.fillStyle=P.ink;lx.fillRect(X-27,Y+1,6,4);lx.fillRect(X+22,Y+1,6,4);lx.fillStyle=P.jar;lx.fillRect(X-26,Y+2,4,2);lx.fillRect(X+23,Y+2,4,2);   // 손잡이
 ell(X,Y,22,7,P.ink);ell(X,Y,21,6,P.jar);ell(X,Y,18,5,P.ink);ell(X,Y,17,4,P.strawD);ell(X+2,Y-1,10,2,P.straw);lx.fillStyle=P.wood;lx.fillRect(X-15,Y-5,9,1);/* 두꺼운 테 */   // 테 · 국물
 lx.fillStyle=P.leaf;for(const [a,b] of [[-12,-1],[-7,2],[-2,-2],[5,1],[10,-2],[13,1],[-10,2]])lx.fillRect(X+a,Y+b,3,1);lx.fillStyle=P.leafD;for(const [a,b] of [[-11,0],[-1,-1],[11,-1],[6,2]])lx.fillRect(X+a,Y+b,2,1);
 lx.fillStyle=P.white;for(const [a,b] of [[-5,-1],[2,1],[8,-2]])lx.fillRect(X+a,Y+b,3,2);lx.fillStyle=P.snowS;for(const [a,b] of [[-5,1],[2,3],[8,0]])lx.fillRect(X+a,Y+b,3,1);
 for(const k of [0,1])for(let i=0;i<10;i++){const sx=X-7+k*14+Math.round(Math.sin(clock*4+i*.7+k*2)*2),sy=Y-8-i*2-Math.round((clock*6)%2);lx.globalAlpha=Math.max(0,.85-i*.08);lx.fillStyle=P.white;lx.fillRect(sx,sy,2,2);lx.globalAlpha=1}}
function dawnUI(){if(L.mode!=='P'){// PC 오른쪽: 장날 아침 — 오늘 들고 갈 바구니와 지난 장에 온 얼굴(빈 크림 칸 없이)
  const R2=L.right,y0=R2.y+19,ks=SELL.filter(t=>inv(t)>0),cols=Math.max(1,Math.floor((R2.w-6)/15));panel(R2.x,y0,R2.w,78,'paper');tx('오늘 들고 갈 것',R2.x+4,y0+3,5,P.redD);
  if(!ks.length)tx('다 큰 것을 뽑아요',R2.x+4,y0+14,4,P.soilL);ks.slice(0,cols*2).forEach((t,i)=>{const X=R2.x+4+(i%cols)*15,Y=y0+12+Math.floor(i/cols)*17;lx.drawImage(BUNDLE[t],X,Y,12,12);for(let d=0;d<Math.min(5,inv(t));d++){lx.fillStyle=P.leafD;lx.fillRect(X+1+d*2,Y+13,1,2)}});
  const prev=S.photo&&S.photo[S.day-5],fa=prev?(prev.f||[]):[],fc=Math.max(1,Math.floor((R2.w-6)/16));tx(fa.length?'지난 장 손님':'오늘 올 손님',R2.x+4,y0+46,5,P.redD);
  for(let i=0;i<fc*2;i++){const X=R2.x+4+(i%fc)*16,Y=y0+55+Math.floor(i/fc)*0;if(i>=fc)break;lx.fillStyle=P.snowS;lx.fillRect(X,Y,14,13);lx.fillStyle=P.wall;lx.fillRect(X+1,Y+1,12,11);const w=fa[i];const im=w&&PEOPLE[w]&&PEOPLE[w]['00'];if(im)lx.drawImage(im,0,0,14,11,X,Y+1,14,11);else{tx('?',X+7,Y+3,5,P.soilL,'center')}}}
 const bw=L.mode==='P'?80:Math.min(60,L.right.w-2),b=L.mode==='P'?{x:L.W/2-40,y:L.mid.y+6}:{x:L.right.x+(L.right.w-bw)/2,y:L.oy+100};btn(b.x,b.y,bw,16,'장터로 가기',()=>{SND.sfx('ui');goMarket()},{st:'red',size:6,id:'gomarket'})}
function marketUI(){const m=S.mk;if(!m)return;
 if(m.ph==='photo'&&S.photo&&S.photo[S.day]&&!DLG.length){const ph=S.photo[S.day],T=3-m.pt,pk=PICK[S.day]||{},pw=ph.pk==='story'?pk.s:ph.pk==='new'?pk.n:'',feat=[];
  // 오늘의 주인공 둘(덤 받은 손님 · 누구 줄까에서 고른 손님)을 두 배로 가운데, 아래에 오늘 온 얼굴 줄 — 얼굴 수만큼만 넓게
  (ph.w||[]).slice(0,1).concat(pw?[pw]:[]).forEach(w=>{if(w&&PEOPLE[w]&&!feat.includes(w))feat.push(w)});(ph.w||[]).concat(ph.c||[]).forEach(w=>{if(feat.length<2&&w&&PEOPLE[w]&&!feat.includes(w))feat.push(w)});if(!feat.length&&ph.f&&ph.f[0]&&PEOPLE[ph.f[0]])feat.push(ph.f[0]);
  const nf=Math.min((ph.f||[]).length,12),sw=Math.max(40,nf*9+8),W2=Math.min(L.W-8,Math.max(sw+12,feat.length*36+28,80)),H2=82,cx2=L.W/2,cy0=(L.mode==='P'?L.mid.y-20:L.oy+38)+H2/2;
  if(m.pt<.45){const k=1-m.pt/.45,e=k*k,tg=HP.note||{x:L.W-20,y:8},sc=1-e*.88,w=W2*sc,h=H2*sc,X=Math.round(cx2+(tg.x-cx2)*e-w/2),Y=Math.round(cy0+(tg.y-cy0)*e-h/2);lx.fillStyle=P.ink;lx.fillRect(X-1,Y-1,w+2,h+2);lx.fillStyle=P.white;lx.fillRect(X,Y,w,h);lx.fillStyle=P.straw;lx.fillRect(X+2,Y+2,Math.max(1,w-4),Math.max(1,h-6));const fi=feat[0]&&PEOPLE[feat[0]]['00'],fs2=Math.max(4,Math.round(28*sc));if(fi)lx.drawImage(fi,0,0,14,13,Math.round(X+w/2-fs2/2),Math.round(Y+h*.25),fs2,Math.round(fs2*13/14));return}// 공책으로 쏙
  const k=Math.min(1,T/.25),x=Math.round(cx2-W2/2),y=Math.round(cy0-H2/2+(1-k)*8);panel(x,y,W2,H2,'paper');tx('오늘 장 사진',x+W2/2,y+4,5.5,P.redD,'center');
  const fx0=Math.round(cx2-(feat.length*36-8)/2);feat.forEach((w,i)=>{const im=PEOPLE[w]['00'],X=fx0+i*36,hop=T>.3&&T<1.1?Math.round(Math.abs(Math.sin((T-.3)*9+i))*3):0,Y=y+16-hop;lx.fillStyle=P.ink;lx.fillRect(X-1,y+15,30,30);lx.fillStyle=P.straw;lx.fillRect(X,y+16,28,28);lx.fillStyle=P.orange;lx.fillRect(X,y+16,28,3);if(im)lx.drawImage(im,0,0,14,13,X,Y+2,28,26);img(ICON.heart,X+20,y+11-(Math.floor(clock*3+i)%2))});
  if(!m.phB&&T>.3){m.phB=1;puff(cx2,y+30,18,[P.red,P.coin,P.white,P.orange],30,18);SND.sfx('happy')}
  photoArt(cx2-sw/2,y+52,ph,sw);return}const P2=L.mode==='P';const area=P2?{x:4,y:L.mid.y,w:L.W-8}:{x:L.right.x,y:L.oy+18,w:L.right.w};
 const card=(h)=>{if(!P2)panel(area.x-1,area.y-3,area.w+2,h,'dark');else{const w=Math.min(area.w,110);panel(area.x+(area.w-w)/2,area.y-3,w,h,'dark')}};
 if(m.ph==='prep'){card(42);tx('앞줄 바구니',area.x+area.w/2,area.y,5,P.white,'center',{ol:P.ink});tx(m.front.map(t=>t?CR[t].n:'빈칸').join(' · '),area.x+area.w/2,area.y+8,5,P.coin,'center',{ol:P.ink});btn(area.x+(area.w-Math.min(60,area.w-2))/2,area.y+20,Math.min(60,area.w-2),16,'장 열기',openMarket,{st:'red',id:'open'})}
 else if(m.ph==='sell'){if(P2){area.y=L.seeds.y+4}card(21);// 휴대폰 세로: 장 보는 동안 안내 카드는 맨 아래(씨앗 줄 자리)로 — 가운데 멍석 줄을 가리지 않게
 tx(m.served?'판 묶음 '+'●'.repeat(Math.min(10,m.served)):'손님이 와요',area.x+area.w/2,area.y,5,P.white,'center',{ol:P.ink});tx('꾹 누르면 덤',area.x+area.w/2,area.y+9,5,P.straw,'center',{ol:P.ink})}}
// 장 사진 한 장(픽셀 그림, 숫자 없음): 건넨 얼굴들, 덤 받은 사람은 손 흔듦, 한 번에 다 산 무리는 반짝
function flowerStamp(cx2,cy2){lx.fillStyle=P.red;for(const [a,b] of [[0,-3],[3,0],[0,3],[-3,0]])lx.fillRect(cx2+a-1,cy2+b-1,3,3);lx.fillStyle=P.coin;lx.fillRect(cx2-1,cy2-1,3,3)}
function photoArt(x,y,ph,w){x=Math.round(x);y=Math.round(y);const h=24;lx.fillStyle=P.ink;lx.fillRect(x-1,y-1,w+2,h+2);lx.fillStyle=P.white;lx.fillRect(x,y,w,h);lx.fillStyle=P.straw;lx.fillRect(x+2,y+2,w-4,h-6);lx.fillStyle=P.orange;lx.fillRect(x+2,y+2,w-4,3);for(let i=0;i<w-4;i+=4){lx.fillStyle=(i/4)%2?P.white:P.orange;lx.fillRect(x+2+i,y+2,2,3)}
 const f=(ph&&ph.f)||[],n=Math.min(f.length,Math.max(1,Math.floor((w-6)/9)));if(!f.length){img(ICON.basket,x+w/2-8,y+6);return}
 for(let i=0;i<n;i++){const who=f[i],im=PEOPLE[who]&&PEOPLE[who]['00'],X=x+3+i*9,Y=y+6;if(im)lx.drawImage(im,0,0,14,13,X-2,Y,14,13);
  if(ph.w&&ph.w.includes(who)){const up=Math.floor(clock*3+i)%2;lx.fillStyle=P.ink;lx.fillRect(X+9,Y+2-up,3,4);lx.fillStyle=P.skin;lx.fillRect(X+10,Y+3-up,1,2)}
  if(ph.c&&ph.c.includes(who)&&Math.floor(clock*4+i)%3===0){lx.fillStyle=P.coin;lx.fillRect(X+4,Y-1,1,1);lx.fillRect(X+1,Y+1,1,1)}}}
function nightUI(){const n=S.night||{};const cap0=capped()&&!n.end;const cnt={};(S.today||[]).forEach(t=>cnt[t]=(cnt[t]||0)+1);const ks=Object.keys(cnt);const fl=!!(n.fr&&(n.frosted||n.saved));const ph=MARKET(S.day)&&S.photo&&S.photo[S.day];const ly=ph?54:ks.length?50:40;const H2=Math.min(L.H-8,ly+(fl?10:0)+(cap0?38:24)+4),W2=Math.min(L.W-8,150),x=(L.W-W2)/2,y=L.mode==='P'?L.oy+10:(L.H-H2)/2;
 // 별
 for(let i=0;i<30;i++){const sx=Math.floor(hash(i,1,3)*L.W),sy=Math.floor(hash(i,2,3)*L.oy+hash(i,5,2)*40);if(Math.floor(clock*2+i)%7){lx.fillStyle=P.white;lx.fillRect(sx,sy,1,1)}}
 if(n.fr&&Math.random()<.5)FX.push({x:Math.random()*L.W,y:-2,vx:-2,vy:10,life:6,max:6,c:P.snow,s:1,g:0,k:'amb'});
 if(DLG.length){if(n.end&&DLG[0].who==='phone')endArt(false);return}
 panel(x,y,W2,H2,'paper');img(ICON.note,x+5,y+5);tx(DAYN[S.day]+' · 할머니 공책',x+21,y+6,6,P.redD);
 if(ph){tx('오늘 장 사진',x+6,y+19,5,P.soil);photoArt(x+6,y+27,ph,Math.min(W2-40,110))}else{tx('오늘 바구니',x+6,y+20,5,P.soil);ks.forEach((t,i)=>{const X=x+6+i*24;img(BUNDLE[t],X,y+28);for(let d=0;d<Math.min(6,cnt[t]);d++){lx.fillStyle=P.leaf;lx.fillRect(X+15,y+40-d*2,2,1)}});if(!ks.length)tx(MARKET(S.day)?'장터에서 다 건넸어요':'(오늘은 쉬엄쉬엄)',x+6,y+30,5,P.soilL)}
 img(ICON.stamp,x+W2-26,y+18);if(ph&&ph.pk==='story')img(ICON.heart,x+W2-20,y+24);else if(ph&&ph.pk==='new')flowerStamp(x+W2-16,y+28);else tx('잘했다',x+W2-16,y+25.5,4.2,P.red,'center');
 let line=n.end?'마지막 장날까지 다 해냈다.':n.tomorrow&&n.tomorrow.length?'내일은 '+JO(n.tomorrow.map(t=>CR[t].n).join('·'),'이','가')+' 다 커요':MARKET(S.day+1)?'내일은 장날! 다 큰 걸 챙겨 가요':'내일은 냉이가 다시 올라와요';
 tx(line,x+6,y+ly,6,P.ink);
 if(fl)tx(n.frosted?'서리 맞은 칸이 있어요 — 물 주면 살아나요':'비닐 덕에 서리를 피했어요',x+6,y+ly+10,5,n.frosted?P.blue:P.leafD);
 if(S.ev.button)img(ICON.coin,x+W2-14,y+36);
 const cap=capped()&&!n.end;
 if(cap){tx('오늘은 여기까지, 내일 또 보자 — 할미가',x+W2/2,y+H2-30,5,P.redD,'center');btn(x+(W2-80)/2,y+H2-20,80,15,'텃밭 둘러보기',()=>{nextDay()},{st:'wood',id:'next'})}
 else btn(x+(W2-80)/2,y+H2-20,80,15,n.end?'할머니 전화 받기':'다음 날 아침',()=>{SND.sfx('ui');if(n.end){say('phone',['순자가 그러더라. 내 맛이랑 똑같다고.','허리는 많이 나았다. 봄 오면 같이 감자 심자.','…네가 해낼 줄 알았다.'],()=>nextDay())}else nextDay()},{st:'green',id:'next'})}
function restUI(){if(DLG.length)return;const W2=Math.min(L.W-8,140),x=(L.W-W2)/2,y=L.mode==='P'?L.mid.y:L.oy+4;panel(x,y,W2,30,'paper');tx('오늘은 여기까지, 내일 또 보자.',x+W2/2,y+5,6,P.redD,'center');tx('작물은 시들지 않고 기다려요. 텃밭은 둘러봐도 돼요.',x+W2/2,y+16,4.6,P.soil,'center')}
function endButtons(){const bx=L.W-16,by=2;btn(bx,by,14,13,'',close,{icon:ICON.x,st:'red',id:'x'});btn(bx-15,by,14,13,'',toggleMute,{icon:SND.muted?ICON.spkX:ICON.spk,st:'wood',id:'mute'})}
function endUI(){if(DLG.length)return;
 if(S.ev.endShown){const W2=Math.min(L.W-8,120),x=(L.W-W2)/2,y=L.mode==='P'?L.mid.y:L.oy+2;panel(x,y,W2,16,'paper');tx('첫째 이야기 끝 · 다음 이야기는 곧 열려요',x+W2/2,y+4.5,5,P.redD,'center');return}
 // 1장 끝 한 장면(화면 전체): 해 질 녘 마루에 앉은 나 + 할머니 전화 + 도장이 하나씩 찍히는 공책 + 씨감자 싹
 if(endC0==null||clock<endC0)endC0=clock-(S.ev.endT||0);S.ev.endT=clock-endC0;/* 화면 그리는 빠르기와 상관없이 같은 시각에(PC·폰 같이) */const r=endArt(true);
 const n8=Math.max(0,Math.min(8,Math.floor((S.ev.endT-.5)/.15)));if(n8>(S.ev.endN||0)){S.ev.endN=n8;SND.sfx(n8===8?'happy':'plant');shake=.06}
 const cw=Math.min(16,Math.floor((L.W-16)/8)),sx0=Math.round((L.W-cw*8)/2),ny=r.y+r.h+4;
 for(let d=1;d<=8;d++){const X=sx0+(d-1)*cw;lx.fillStyle=P.ink;lx.fillRect(X,ny,cw-2,cw-2);lx.fillStyle=P.wall;lx.fillRect(X+1,ny+1,cw-4,cw-4);if(d>n8)continue;
  const fresh=d===n8&&(S.ev.endT-.5)/.15-n8<.6,c=X+(cw-2)/2,rr=(cw-6)/2+(fresh?1:0);for(let a=0;a<40;a++){const t=a/40*Math.PI*2;lx.fillStyle=MARKET(d)?P.red:P.redD;for(const q of [rr,rr-1])lx.fillRect(Math.round(c+Math.cos(t)*q-.5),Math.round(ny+(cw-2)/2+Math.sin(t)*q-.5),1,1)}if(MARKET(d)){lx.fillStyle=P.red;lx.fillRect(Math.round(c-1),Math.round(ny+(cw-2)/2-1),2,2)}}
 const sh=S.ev.shared,phs=[3,8].map(d=>S.photo&&S.photo[d]).filter(Boolean);let ty=ny+cw+1;
 if(phs.length){const pw=Math.min(76,Math.floor((L.W-20)/2)),gap=6,x0=Math.round((L.W-(pw*phs.length+gap*(phs.length-1)))/2);phs.forEach((ph,i)=>photoArt(x0+i*(pw+gap),ty+1,ph,pw));ty+=28}
 tx('씨감자 싹이 올라왔어요. 다음 이야기 「감자 심는 봄」은 곧!',L.W/2,ty,5,P.white,'center',{ol:P.ink});
 tx(sh&&sh.g?'할머니께 상자도 부쳤어요 · 동전과 꾸미기는 그대로':'모은 동전과 꾸미기는 그대로 남아요.',L.W/2,ty+8,5,P.straw,'center',{ol:P.ink});
 if(n8>=8)btn(Math.round(L.W/2-40),Math.min(L.H-17,ty+18),80,14,'텃밭 둘러보기',()=>{S.ev.endShown=1;save()},{st:'green',id:'endok'});if(!S.ev.endSaid){S.ev.endSaid=1}
 endButtons()}
// 해 질 녘 마루 그림(전화 받는 동안·1장 끝): 화면 전체를 노을빛으로 덮고 정수 배율로 크게
let ecv=null;
function endArt(title){texts.length=0;// 노을 하늘(앞서 쌓인 HUD 글자는 지운다): 위는 밤빛·별, 가운데 노을, 아래는 어스름 땅. 색 띠 사이는 2px 바둑 무늬로 섞는다
 const bands=[P.ink,P.navy,P.navy,P.purple,P.redD,P.orange,P.straw];/* 불길처럼 보이지 않게: 빨강·노랑 줄이고 부드러운 노을 */const sky=Math.floor(L.H*.62),bh=sky/bands.length;for(let i=0;i<bands.length;i++){lx.fillStyle=bands[i];lx.fillRect(0,Math.floor(bh*i),L.W,Math.ceil(bh)+1)}
 for(let i=1;i<bands.length;i++){const yb=Math.floor(bh*i);for(let x=0;x<L.W;x+=2){const c=(x/2)%2;lx.fillStyle=bands[i];if(c===0)lx.fillRect(x,yb-2,2,2);lx.fillStyle=bands[i-1];if(c===1)lx.fillRect(x,yb,2,2)}}
 lx.fillStyle=P.soil;lx.fillRect(0,sky,L.W,L.H-sky);lx.fillStyle=P.ink;lx.globalAlpha=.35;lx.fillRect(0,sky,L.W,L.H-sky);lx.globalAlpha=1;lx.fillStyle=P.soilL;for(let i=0;i<L.W;i+=7)lx.fillRect(i+(i*13)%5,sky+3+(i*7)%(Math.max(4,L.H-sky-4)),2,1);
 for(let i=0;i<18;i++){const sx=(i*53)%L.W,sy=(i*29)%Math.max(8,Math.floor(sky*.3));if((Math.floor(clock*1.5)+i)%5)lx.fillStyle=P.white,lx.fillRect(sx,sy,1,1)}
 // 장면 크기: 높이에 맞춘 정수 배율, 폭은 화면의 약 70%까지 마당을 더 넓게 잘라 보여 준다
 const ch=32,room=L.H-(title?66+(S.photo?28:0):60);let k=Math.max(1,Math.min(Math.floor((L.W-8)/72),Math.floor(room/ch)));const cw=Math.max(72,Math.min(128,Math.floor(L.W*.72/k))),dx=Math.floor((cw-72)/2);
 ecv=ecv||document.createElement('canvas');ecv.width=cw;ecv.height=ch;const e=ecv.getContext('2d');e.imageSmoothingEnabled=false;e.clearRect(0,0,cw,ch);e.drawImage(bgC,Math.max(0,L.ox+4-dx),L.oy+4,cw,ch,0,0,cw,ch);e.globalAlpha=.3;e.fillStyle=P.orange;e.fillRect(0,0,cw,ch);e.globalAlpha=1;
 // 마루 끝에 걸터앉은 나: 엉덩이는 마루 위, 정강이·신발은 마루 앞으로 내려온다
 const im=PEOPLE.me.sit,px=29+dx,py=5,cut=15;e.drawImage(im,0,0,im.width,cut,px,py,im.width,cut);e.fillStyle=P.woodL;e.fillRect(8+dx,py+cut,52,1);e.fillStyle=P.ink;e.fillRect(8+dx,py+cut+1,52,1);e.globalAlpha=.25;e.fillRect(px,py+cut+2,im.width,4);e.globalAlpha=1;
 const lx2=px+Math.floor(im.width/2)-4,ly2=py+cut+1;e.fillStyle=P.ink;e.fillRect(lx2,ly2,3,4);e.fillRect(lx2+5,ly2,3,4);e.fillStyle=P.navy;e.fillRect(lx2+1,ly2,1,3);e.fillRect(lx2+6,ly2,1,3);e.fillStyle=P.ink;e.fillRect(lx2-1,ly2+3,4,2);e.fillRect(lx2+5,ly2+3,4,2);
 if(S.ev.pick3==='new'&&PEOPLE.party){e.drawImage(PEOPLE.party['00'],10+dx,8);e.fillStyle=P.ink;e.fillRect(18+dx,17,8,3);e.fillStyle=P.white;e.fillRect(19+dx,17,6,2);e.fillStyle=P.red;e.fillRect(20+dx,16,1,1);e.fillStyle=P.wall;e.fillRect(22+dx,16,2,1)}
 if(S.ev.pick8==='new'&&PEOPLE.bride){const bx=S.ev.pick3==='new'?-2:10;e.drawImage(PEOPLE.bride['00'],bx+dx+(S.ev.pick3==='new'?0:0),8);e.fillStyle=P.ink;e.fillRect(bx+dx+11,15,5,4);e.fillStyle=P.white;e.fillRect(bx+dx+12,16,3,2)}
 e.fillStyle=P.ink;e.fillRect(41+dx,1,13,11);e.fillStyle=P.white;e.fillRect(42+dx,2,11,9);e.drawImage(ICON.heart,43+dx,3);if(Math.floor(clock*3)%2){e.fillStyle=P.white;e.fillRect(56+dx,3,1,3);e.fillRect(58+dx,2,1,5)}
 const W2=cw*k,H2=ch*k,x=Math.round((L.W-W2)/2);
 const blk=H2+(title?14+4+16+30+(S.photo?28:0):8),y=Math.max(title?14:8,Math.round((L.H-blk)/2)+(title?14:0));
 if(title)tx('첫째 이야기 끝 · 겨울 끝 텃밭',L.W/2,y-11,7,P.coin,'center',{ol:P.ink,olw:1.4});
 lx.drawImage(ecv,0,0,cw,ch,x,y,W2,H2);
 // 씨감자 싹 확대 창
 const g=Math.min(28,Math.round(H2*.6)),gx=x+W2-g-3,gy=y+H2-g-3;lx.fillStyle=P.ink;lx.fillRect(gx-1,gy-1,g+2,g+2);lx.fillStyle=P.soil;lx.fillRect(gx,gy,g,g);lx.fillStyle=P.soilL;for(let i=0;i<g;i+=4)lx.fillRect(gx+i,gy+g-8+(i%3),2,1);const sp3=CROP['gamja'+(Math.floor(clock*2)%2?'1':'2')+'03'];if(sp3)lx.drawImage(sp3,gx-2,gy-4,g+4,g+4);
 return {x,y,w:W2,h:H2}}
function modalUI(){const m=modal;
 if(m.k==='ask'){const W2=110,x=(L.W-W2)/2,y=L.mode==='P'?L.mid.y:L.oy+40;panel(x,y,W2,42,'paper');tx('오늘 일을 마칠까요?',x+W2/2,y+6,6,P.ink,'center');btn(x+6,y+22,46,15,'마치기',endDay,{st:'green',id:'yes'});btn(x+W2-52,y+22,46,15,'더 하기',()=>{modal=null},{st:'wood',id:'no'});return}
 if(m.k==='note'){const W2=Math.min(L.W-6,150),H2=Math.min(L.H-6,120),x=(L.W-W2)/2,y=(L.H-H2)/2;panel(x,y,W2,H2,'paper');tx('할머니 공책',x+8,y+5,6,P.redD);
  const lines=['겨울 시금치: 할미가 심어 둔 것, 바로 뽑으면 된다.','냉이: 들에서 캔다. 캔 자리는 이틀 뒤 또 난다.','열무 사흘 · 상추 사흘(겉잎은 또 뜯는다) · 쪽파 나흘','물 준 날만 큰다. 하루 안 줘도 안 죽는다.','장날은 사흗날·여드렛날. 앞줄 바구니가 잘 나간다.','하루에 사흘치까지만. 무리하지 마라.'];
  lines.forEach((t,i)=>wrap(t,5,W2-14).forEach((ln,j)=>{}));let yy=y+16;for(const t of lines){for(const ln of wrap(t,5,W2-14)){tx(ln,x+8,yy,5,P.ink);yy+=7}yy+=1}
  if(S.ev.button){img(ICON.coin,x+W2-16,y+5)}btn(x+(W2-50)/2,y+H2-18,50,14,'닫기',()=>{modal=null},{st:'wood',id:'close'});return}
 if(m.k==='who'){const pk=PICK[S.day]||{sn:'',nn:''},W2=Math.min(L.W-8,150),H2=L.mode==='P'?72:62,ph2=L.mode==='P',bh=ph2?38:30,fs=ph2?6:4.6,x=Math.round((L.W-W2)/2),y=L.mode==='P'?L.mid.y-10:L.oy+30;panel(x,y,W2,H2,'paper');tx(S.day===8?'두 분 중 누구 줄까?':(inv(m.t)<=1?'마지막 한 단, 누구 줄까?':'이 한 단, 누구 줄까?'),x+W2/2,y+4,ph2?7:6,P.redD,'center');lx.drawImage(BUNDLE[m.t],x+W2/2-6,y+14,12,12);
  [[m.a,pk.sn],[m.b,pk.nn]].forEach(([cu,nm],i)=>{const X=x+6+i*(W2/2),w=W2/2-12;panel(X,y+28,w,bh,'wood');const im=PEOPLE[cu.who]&&PEOPLE[cu.who]['00'];if(im)lx.drawImage(im,0,0,14,12,X+3,y+31+(ph2?4:0),14,12);{const two=nm.length>5&&nm.includes(' '),sp=nm.indexOf(' '),lh=ph2?7:5.5;/* 긴 이름은 두 줄로 */if(two){tx(nm.slice(0,sp),X+19,y+31,fs,P.white,'left',{ol:P.ink});tx(nm.slice(sp+1),X+19,y+31+lh,fs,P.white,'left',{ol:P.ink})}else tx(nm,X+19,y+32,fs,P.white,'left',{ol:P.ink});tx('주기',X+19,y+32+(two?(ph2?20:13):(ph2?17:11)),fs,P.coin,'left',{ol:P.ink})}hits.push({x:X,y:y+28,w,h:bh,fn:()=>{const mm=modal;if(!mm||mm.k!=='who')return;modal=null;give(mm.t,mm.from,{dum:mm.dum,to:cu})},id:'who'+i})});return}
 if(m.k==='pick'||m.k==='back'){const have=SELL.filter(t=>inv(t)>0&&(m.k==='pick'||!S.mk.front.includes(t)));const W2=Math.max(80,have.length*22+12),x=(L.W-W2)/2,y=L.oy+20;panel(x,y,W2,46,'paper');tx(m.k==='pick'?'앞줄에 놓을 것':'뒤 바구니에서 꺼내기',x+W2/2,y+4,5,P.ink,'center');
  if(!have.length)tx('남은 게 없어요',x+W2/2,y+18,5,P.soil,'center');
  have.forEach((t,i)=>{const X=x+6+i*22,Y=y+14;panel(X,Y,20,18,'wood');img(BUNDLE[t],X+3,Y+2);for(let d=0;d<Math.min(6,inv(t));d++){lx.fillStyle=P.white;lx.fillRect(X+3+d*2,Y+15,1,1)}hits.push({x:X,y:Y,w:20,h:18,fn:()=>{if(m.k==='pick'){const o=S.mk.front;const j=o.indexOf(t);if(j>=0&&j!==m.slot)o[j]=o[m.slot];o[m.slot]=t;modal=null;SND.sfx('ui');save()}else{modal=null;give(t,{x:MK.back.x,y:MK.back.y})}},id:'pick-'+t})});
  btn(x+W2-16,y+2,14,11,'',()=>{modal=null},{icon:ICON.x,st:'red',id:'pickx'});return}
 if(m.k==='shop'){const W2=Math.min(L.W-6,200),H2=Math.min(L.H-6,L.mode==='P'?230:128),x=(L.W-W2)/2,y=(L.H-H2)/2;panel(x,y,W2,H2,'paper');tx('장터 가게',x+8,y+5,6,P.redD);img(ICON.coin,x+W2-60,y+4);coinsRow(x+W2-48,y+10,44,S.coins);
  const cols=Math.max(2,Math.floor((W2-8)/48)),cw=Math.floor((W2-8)/cols),ch=L.mode==='P'?29:26;SHOP.forEach((it,i)=>{const X=x+4+(i%cols)*cw,Y=y+18+Math.floor(i/cols)*(ch+2);if(Y+ch>y+H2-18)return;const own=it.k!=='seed'&&it.k!=='tool'&&ownIt(it.id),eq=own&&S.eq[it.k]===it.id,can=S.coins>=it.p;
   panel(X,Y,cw-2,ch,eq?'green':own?'wood':can?'paper':'dim');shopIcon(it,X+3,Y+3);const nl=wrap(it.n,4.4,cw-24);nl.slice(0,2).forEach((ln,j)=>tx(ln,X+22,Y+3+j*6,4.4,eq||own?P.white:can?P.ink:P.snowS,'left',{ol:eq||own?P.ink:null}));
   if(own)tx(eq?'입는 중':'눌러서 입기',X+22,Y+ch-8,4.2,P.coin,'left',{ol:P.ink});else{const per=Math.max(3,Math.floor((cw-28)/5));for(let k=0;k<it.p;k++)img(ICON.coinS,X+22+(k%per)*5,Y+ch-8-Math.floor(k/per)*3)}
   hits.push({x:X,y:Y,w:cw-2,h:ch,fn:()=>shopBuy(it),id:'shop-'+it.id})});
  btn(x+(W2-70)/2,y+H2-17,70,14,'장 마치기',endMarket,{st:'red',id:'shopdone'});return}}
function shopIcon(it,x,y){if(it.k==='seed'){img(ICON.seed,x,y);lx.drawImage(BUNDLE[it.id],x+6,y+8,10,10)}else if(it.k==='tool')img(ICON.vinyl,x,y+3);
 else if(it.k==='cloth'){const c1=it.id==='cred'?P.red:it.id==='cblue'?P.blue:P.wall;lx.fillStyle=P.ink;lx.fillRect(x,y+2,16,10);for(let i=0;i<14;i++){lx.fillStyle=Math.floor(i/3)%2?P.white:c1;lx.fillRect(x+1+i,y+3,1,8)}if(it.id==='cflower'){lx.fillStyle=P.red;lx.fillRect(x+4,y+5,2,2);lx.fillStyle=P.purple;lx.fillRect(x+10,y+7,2,2)}}
 else if(it.k==='hat')drawHat(x+8,y+9,it.id,false);
 else if(it.k==='fence'){const post=it.id==='fpaint'?P.blue:P.strawD;for(let i=0;i<4;i++){lx.fillStyle=P.ink;lx.fillRect(x+i*4,y+3,3,12);lx.fillStyle=post;lx.fillRect(x+1+i*4,y+4,1,10)}lx.fillStyle=it.id==='fpaint'?P.white:P.straw;lx.fillRect(x,y+7,16,1);if(it.id==='fflower'){lx.fillStyle=P.red;lx.fillRect(x+2,y+6,1,1);lx.fillRect(x+9,y+6,1,1);lx.fillStyle=P.leaf;lx.fillRect(x+3,y+7,2,1)}}}
function titleUI(){const W2=Math.min(L.W-8,170),x=(L.W-W2)/2,y=L.mode==='P'?L.oy+28:L.oy+14;
 tx('할머니 텃밭',L.W/2,y,L.mode==='P'?16:18,P.coin,'center',{ol:P.ink,olw:1.8});tx('봄 장날까지만 밭 좀 봐 다오',L.W/2,y+(L.mode==='P'?20:22),6,P.white,'center',{ol:P.ink});
 const has=!!(S&&S._has);const by=L.mode==='P'?L.mid.y+4:L.oy+90;btn(L.W/2-42,by,84,18,has?'이어 하기':'시작하기',startGame,{st:'red',size:7,id:'start'});
 if(has)tx(DAYN[S.day]+' · 기록이 이 기기'+(opts.restored==='profile'?'(프로필에서 되살림)':'')+'에 있어요',L.W/2,by+22,5,P.white,'center',{ol:P.ink});
 else tx('첫째 이야기 · 겨울 끝 텃밭',L.W/2,by+22,5,P.white,'center',{ol:P.ink});
 tx('PC: 마우스 · 방향키+스페이스  |  휴대폰: 누르기',L.W/2,L.mode==='P'?L.H-10:Math.min(L.H-8,by+33),4.6,P.snowS,'center',{ol:P.ink});
 btn(L.W-16,2,14,13,'',close,{icon:ICON.x,st:'red',id:'x'});btn(L.W-31,2,14,13,'',toggleMute,{icon:SND.muted?ICON.spkX:ICON.spk,st:'wood',id:'mute'})}

// ───────── 시작·닫기
let G0=null;
function startGame(){if(diskNewer())resumeHere();SND.resume();SND.sfx('happy');const had=S._has;delete S._has;delete S._title;S.scene=S._scene||S.scene;delete S._scene;if(S.scene==='title')S.scene='field';
 const rx=+S.px,ry=+S.py,okp=rx>=6&&rx<=122&&ry>=36&&ry<=126;plyr={x:L.ox+(okp?rx:64),y:L.oy+(okp?ry:44),tx:null,dir:0,wt:0,act:0,sq:0,pump:0,moving:false};if(!lsg(BAK))backup();
 if(S.scene==='market'&&S.mk){const ph=S.mk.ph;
  if(ph==='after'||ph==='shop'||ph==='photo'){// 장을 다 판 뒤(가게)에 닫았으면 되돌리지 않고 가게부터 다시 연다(산 물건·동전 그대로)
   if(plyr){plyr.x=L.ox+64;plyr.y=L.oy+62;plyr.dir=0}cust.length=0;S.mk.ph='shop';modal={k:'shop'}}
  else{// 파는 도중에 닫았으면 장 시작 때 바구니로 돌려 처음부터(이때는 아직 아무것도 못 샀다)
   try{S.inv=JSON.parse(S.mk.inv0);S.coins=S.mk.c0;if(S.mk.dum0!=null)S.dum=JSON.parse(S.mk.dum0);if(S.mk.pk0!=null){if(S.mk.pk0)S.ev['pick'+S.day]=S.mk.pk0;else delete S.ev['pick'+S.day]}}catch(e){}S.mk.earned=0;S.mk.served=0;goMarketRestore(ph)}}// 장 도중 새로고침: 바구니·동전과 함께 그 판의 덤 기록·누구 줄까·판 수도 장 시작으로
 const mn=morning();
 if(!had||S.n<=1){S.rd=S.rd||KDAY();dayIntro()}
 SND.bgm(!SND.muted,S.scene==='night'?'night':S.scene==='market'?'market':'day');
 if(S.scene==='night'&&mn&&S.rc===0){}save()}
function goMarketRestore(){if(plyr){plyr.x=L.ox+64;plyr.y=L.oy+62;plyr.dir=0}S.scene='market';seedWalkers();S.mk.ph='prep';S.mk.t=0;cust.length=0;S.mk.front=SELL.filter(t=>inv(t)>0).sort((a,b)=>inv(b)-inv(a)).slice(0,2)}
function toggleMute(){SND.resume();SND.setMute(!SND.muted);lss(MUTE,SND.muted?'1':'0');if(!SND.muted)SND.bgm(true,SND.mode);else SND.bgm(false);SND.sfx('ui')}
function storePos(){if(S&&plyr&&L){S.px=plyr.x-L.ox;S.py=plyr.y-L.oy}}
function close(){if(!ov)return;storePos();if(S&&!S._title)save();mirror();running=false;cancelAnimationFrame(raf);SND.bgm(false);try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}
 ov.remove();ov=null;document.documentElement.style.overflow='';if(opts.onExit)opts.onExit({day:S&&S.day})}
function loop(t){if(!running)return;raf=requestAnimationFrame(loop);const now=t/1000;let dt=Math.min(.1,now-(last||now));last=now;acc+=dt*speed;let n=0;while(acc>=STEP&&n<240){if(hitStop>0){hitStop-=STEP;acc-=STEP;n++;continue}if(S.scene!=='title')update(STEP);else clock+=STEP;acc-=STEP;n++}
 cx.fillStyle=P.ink;cx.fillRect(0,0,L.Wd,L.Hd);render(dt*speed);cx.drawImage(lo,0,0,L.W,L.H,L.offX,L.offY,L.W*L.s,L.H*L.s);flushText()}
function toInt(e){const r=cv.getBoundingClientRect();return {x:((e.clientX-r.left)*dpr-L.offX)/L.s,y:((e.clientY-r.top)*dpr-L.offY)/L.s}}
function onDown(e){SND.resume();e.preventDefault();const q=toInt(e);ptr.down=true;ptr.dc=clock;if(clock-(ptr.ld??-9)>.5)ptr.s0=clock;ptr.ld=clock;/* 연타 묶음이 시작된 때 */ptr.x=q.x;ptr.y=q.y;ptr.sx=q.x;ptr.sy=q.y;ptr.id=e.pointerId;ptr.hit=findHit(q.x,q.y);
 if(!ptr.hit&&S.scene!=='title'&&!DLG.length&&!modal)tapWorld(q.x-L.ox,q.y-L.oy,true);
 // 이야기 중 밭·장터를 눌러도 반응: 이야기 상자가 살짝 흔들리고 손을 떼면 다음 말로(누른 채 기다려도 막힌 느낌 없게)
 if(DLG.length&&ptr.hit&&ptr.hit.id==='dlg'){const b=L.dlg;if(b&&!(q.x>=b.x&&q.x<b.x+b.w&&q.y>=b.y&&q.y<b.y+b.h)){dlgSh=.22;SND.sfx('shake')}}}
function onMove(e){if(!ptr.down)return;const q=toInt(e);ptr.x=q.x;ptr.y=q.y}
function onUp(e){if(!ptr.down)return;const q=toInt(e);ptr.down=false;
 // 장 끝 대사를 빠르게 넘기던 손가락이 가게 물건을 사 버리지 않게: 가게가 뜬 뒤 0.6초, 그리고 대사 때부터 이어진 연타는 한 번 멈출(0.5초) 때까지 무시
 if(modal&&modal.k==='shop'&&modal.t0!=null&&(clock-modal.t0<.6||(ptr.s0??0)<modal.t0)){releaseHold();return}if(S&&S.mk&&S.mk.press){marketRelease();return}const h=findHit(q.x,q.y);if(h&&(h===ptr.hit||h.all||(ptr.hit&&h.id===ptr.hit.id)))h.fn();releaseHold()}
function findHit(x,y){for(const h of hits)if((h.id==='x'||h.id==='mute')&&x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return h;for(let i=hits.length-1;i>=0;i--){const h=hits[i];if(x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return h}return null}
function releaseHold(){const h=ptr.hold;if(!h)return;ptr.hold=null;if(!h.arr){// 걸어가는 중에 손을 뗐으면, 도착해서 '꾹' 안내
  if(plyr.next&&(plyr.next.k==='plot'||plyr.next.k==='ng'))plyr.next.auto=false;return}
 if(h.t>=HOLD){if(h.k==='plot')doPull(h.i);else doDig(h.i)}else{if(h.k==='plot')S.plots[h.i].wig=.35;pop(plyr.x,plyr.y-24,'조금 더 꾹~',P.straw,5);SND.sfx('shake')}}
// 키보드: 방향키·WASD 이동, 스페이스/E 앞 칸 행동(다 큰 것은 누르고 있다가 떼기), 1~3 씨앗, Enter 대화 넘기기, M 소리, N 공책, Esc 닫기
function facing(){const p=plyr;const fx=p.x+(p.dir===2?10:p.dir===3?-10:0),fy=p.y-6+(p.dir===0?12:p.dir===1?-8:0);return {x:fx-L.ox,y:fy-L.oy}}
function onKey(e,down){if(!ov)return;const k=e.code;if(down&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(k))e.preventDefault();if(stale){if(down&&(k==='Enter'||k==='Space'))resumeHere();return}keys[k]=down;
 if(!down){if(S&&S.mk&&S.mk.press&&(k==='Space'||k==='KeyE'||k==='Digit1'||k==='Digit2')){marketRelease();return}if((k==='Space'||k==='KeyE')&&ptr.hold)releaseHold();return}
 if(e.repeat)return;SND.resume();
 if(k==='Escape'){if(modal)modal=null;else close();return}
 if(k==='KeyM')return toggleMute();
 if(S.scene==='title'){if(k==='Enter'||k==='Space')startGame();return}
 if(DLG.length&&(k==='Enter'||k==='Space'||k==='KeyE')){advance();return}
 if(k==='KeyN'){modal=modal&&modal.k==='note'?null:{k:'note'};return}
 if(modal){if(modal.k==='shop'&&modal.t0!=null&&clock-modal.t0<.6)return;if(k==='Enter'){const h=hits.find(x=>['yes','close','shopdone','next','endok'].includes(x.id));if(h)h.fn()}return}
 if(k==='Enter'){const h=hits.find(x=>['next','gomarket','open','endok'].includes(x.id));if(h){h.fn();return}}
 if(S.scene==='market'&&S.mk&&S.mk.ph==='sell'&&(k==='Digit1'||k==='Digit2'||k==='Digit3')){if(k==='Digit3')modal={k:'back'};else{const j=+k.slice(5)-1;if(!asking().length){if(S.day!==3)modal={k:'pick',slot:j}}else S.mk.press={k:j,t:0}}return}
 if(k==='Digit1'||k==='Digit2'||k==='Digit3'){const t=SEEDS[+k.slice(5)-1];if(S.seeds[t]>0){S.sel=t;SND.sfx('ui')}return}
 if(k==='Space'||k==='KeyE'){const f=facing();if(S.scene==='market'){tapMarket(f.x,f.y);return}
  const tx2=Math.floor(f.x/16),ty2=Math.floor(f.y/16),pi=S.plots.findIndex((p,i)=>{const c=PLOT(i);return c.x===tx2&&c.y===ty2}),ni=NG.findIndex(c=>c.x===tx2&&c.y===ty2);
  if(pi>=0&&mature(S.plots[pi])){ptr.hold={k:'plot',i:pi,t:0,arr:true};return}if(ni>=0&&ngReady(ni)){ptr.hold={k:'ng',i:ni,t:0,arr:true};return}
  if(pi>=0){plotAct(pi);return}tapWorld(f.x,f.y,false)}}

function boot(o){opts=o||{};if(!G0){A.build();G0=1}SND.muted=lsg(MUTE)==='1';return {open}}
async function open(){if(ov)return;ov=document.createElement('div');ov.id='tb-ov';ov.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#2a1c16;touch-action:none;user-select:none;-webkit-user-select:none';
 cv=document.createElement('canvas');cv.style.cssText='position:absolute;left:0;top:0;display:block;touch-action:none';cv.setAttribute('aria-label','할머니 텃밭 게임 화면');ov.appendChild(cv);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 cx=cv.getContext('2d');lo=document.createElement('canvas');lx=lo.getContext('2d');
 if(matchMedia('(pointer: coarse)').matches){try{if(ov.requestFullscreen)ov.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(ov.webkitRequestFullscreen)ov.webkitRequestFullscreen()}catch(e){}}
 layout();
 try{await Promise.race([document.fonts.load('20px Jua'),new Promise(r=>setTimeout(r,1500))])}catch(e){}
 if(!S){const r=loadSave();lastT=(parse(lsg(KEY))||{}).t||0;if(r.s){S=r.s;S._has=true;opts.restored=r.why}else S=fresh();S._scene=S.scene;S._title=1;S.scene='title'}
 else{S._scene=S.scene;S._title=1;S._has=true;S.scene='title'}
 cv.addEventListener('pointerdown',onDown);addEventListener('pointermove',onMove);addEventListener('pointerup',onUp);addEventListener('pointercancel',onUp);
 running=true;last=0;raf=requestAnimationFrame(loop);
 if(DEBUG)expose()}
addEventListener('resize',()=>{if(ov){storePos();const ox=L.ox,oy=L.oy;layout();if(plyr){plyr.x+=L.ox-ox;plyr.y+=L.oy-oy;if(plyr.tx!=null){plyr.tx+=L.ox-ox;plyr.ty+=L.oy-oy}}cust.forEach(c=>{c.x+=L.ox-ox;c.y+=L.oy-oy});if(npc.kid){npc.kid.x+=L.ox-ox;npc.kid.y+=L.oy-oy;if(npc.kid.tx!=null){npc.kid.tx+=L.ox-ox;npc.kid.ty+=L.oy-oy}}mg=null}});
addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ov&&S&&!S._title){storePos();save();mirror()}});
addEventListener('pagehide',()=>{if(ov&&S&&!S._title){storePos();save();mirror()}});

// ───────── 디버그(비평·시험용): #teotbatdebug
// 사람처럼 장 보기(비평용): 손님이 말풍선을 띄우면 0.7초 뒤 맞는 바구니를 누른다. 앞줄에 없으면 뒤 바구니. 이름 있는 무리 첫 손님에겐 덤
let botHuman=false,botSlow=false,botPend=null;
function botMarket(dt){const m=S.mk;if(!m||m.ph!=='sell'||DLG.length)return false;if(modal){if(modal.k==='who'){const mm=modal;modal=null;give(mm.t,mm.from,{dum:false,to:S.day===3?mm.a:mm.b})}else if(modal.k==='back'&&botPend&&botPend.back){const t=botPend.c.want;modal=null;botPend=null;give(t,MK.back)}else if(modal.k==='pick')modal=null;return true}
 if(m.mag&&m.mag.st==='hold'&&m.mag.t>1.2){dropMag();return true}
 if(botPend){botPend.t-=dt;if(botPend.t>0)return true;const c=botPend.c;if(c.st!=='ask'||avail(c.want,c)<=0){botPend=null;return true}const f=m.front.indexOf(c.want);
  if(f>=0){const dum=botDum||!!(c.gname&&c.lead&&S.day===3&&inv(c.want)>=3)||c.sp==='sunja3'||c.sp==='sunja8';botPend=null;
   // 실수 섞기(시험용): 가끔 다른 채소를 먼저 건넨다
   if(botMiss>0&&Math.random()<.35){const w=m.front.find(t=>t&&t!==c.want&&inv(t)>0);if(w){botMiss--;give(w,MK.front[m.front.indexOf(w)],{dum});botPend={t:.5,c};return true}}
   give(c.want,MK.front[f],{dum});return true}botPend.back=1;modal={k:'back'};return true}
 const ok=asking().filter(x=>x.want&&avail(x.want,x)>0);const c=ok.length>1&&Math.random()<.3?ok[1]:ok[0];if(c)botPend={t:botSlow?1.2+Math.random()*1.3:.7+Math.random()*.8,c};return true}// 사람처럼: 0.7~1.5초, 30%는 맨 앞 아닌 손님 먼저
function bot(dt){if(botHuman&&S.scene==='market'&&S.mk&&S.mk.ph==='sell'&&!DLG.length){botMarket(dt);return}botT-=dt;if(botT>0)return;botT=.22;
 if(DLG.length){advance();return}
 if(modal){if(modal.k==='who'){const mm=modal;modal=null;give(mm.t,mm.from,{to:mm.a});return}if(modal.k==='ask')endDay();else if(modal.k==='shop'){const it=SHOP.find(x=>x.id==='jjokpa');if(S.day===3&&S.coins>=3&&S.seeds.jjokpa<4){shopBuy(it);return}const c=SHOP.find(x=>x.k!=='seed'&&x.k!=='tool'&&!ownIt(x.id)&&S.coins>=x.p+2);if(c){shopBuy(c);return}endMarket()}else modal=null;return}
 const sc=S.scene;
 if(sc==='night'){const n=S.night||{};if(n.end){say('phone',['…'],()=>nextDay())}else{noCap=true;nextDay()}return}
 if(sc==='rest'){noCap=true;S.scene='night';return}
 if(sc==='end'){S.ev.endShown=1;botOn=false;return}
 if(sc==='market'){const m=S.mk;if(m.ph==='prep'){openMarket();return}if(m.ph==='sell'){const c=counterCust();if(c&&inv(c.want)>0){const f=m.front.indexOf(c.want);give(c.want,f>=0?MK.front[f]:{x:MK.back.x,y:MK.back.y})}}return}
 if(plyr.tx!=null||ptr.hold)return;
 if(mg&&mg.st!=='out'){shoo();return}if(ball&&ball.rest){throwBall();return}
 const go=(i,k)=>{const c=k==='ng'?NG[i]:PLOT(i),st=standFor(c.x,c.y);walkTo(st.x,st.y,{k:k||'plot',i,auto:true})};
 const mi=S.plots.findIndex(mature);if(mi>=0)return go(mi);
 const ni=[0,1,2].find(ngReady);if(ni!=null&&(S.en>0||sc==='dawn'))return go(ni,'ng');
 if(sc==='dawn'){goMarket();return}
 if(FROST(S.day)&&S.ev[S.day+'f']&&S.vinyl>0){const ci=S.plots.findIndex(p=>p.s===2&&!mature(p)&&!p.cv&&p.w&&p.c!=='gamja');if(ci>=0)return go(ci)}
 const needW=S.plots.findIndex(p=>p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja');if(needW>=0){if(S.can<=0){walkTo(L.ox+22,L.oy+46,{k:'pump'});return}return go(needW)}
 const ti=S.plots.findIndex(p=>p.s===1);if(ti>=0&&SEEDS.some(k=>S.seeds[k]>0))return go(ti);
 const hi=S.plots.findIndex(p=>p.s===0);if(hi>=0&&S.en>4)return go(hi);
 if(FROST(S.day)&&!S.ev[S.day+'f']){return}
 endDayAsk()}
function simDay(){// fast(): 그날 할 일을 바로 끝낸 것으로(물·심기·뽑기·냉이·장 팔기)
 const d=S.day;S.ev['in'+d]=1;
 if(MARKET(d)){for(let i=0;i<12;i++){const p=S.plots[i];if(mature(p)){addInv(p.c,p.q);if(p.c==='sangchu'){p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0})}}
  for(const t of SELL){while(inv(t)>0){const q=takeInv(t);S.coins+=CR[t].pr+(q>=3?1:0)}}if(d===3&&S.coins>=3){S.coins-=3;S.seeds.jjokpa+=4}if(d===3)S.ev.taste=1;if(d===8){S.ev.treat=1;S.ev.shared={s:0,k:0,g:0}}
  const c=SHOP.find(x=>x.k==='cloth'&&!S.own[x.id]&&S.coins>=x.p);if(c){S.coins-=c.p;S.own[c.id]=1;S.eq.cloth=c.id}S.mk=null;S.scene='field';endDay();return}
 if(d===5&&SEEDS.reduce((a,k)=>a+S.seeds[k],0)<4){S.seeds.yeolmu+=4;S.ev['5z']=1}
 for(let i=0;i<12;i++){const p=S.plots[i];if(mature(p)){addInv(p.c,p.q);S.today.push(p.c);if(p.c==='sangchu'&&(p.lc||0)<1){p.lc=(p.lc||0)+1;p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0,lc:0})}}
 for(let k=0;k<3;k++)if(ngReady(k)){S.ng[k]=d+2;addInv('naengi',3);S.today.push('naengi')}
 let hoes=2;for(const p of S.plots){if(p.s===0&&hoes>0){p.s=1;hoes--}}
 for(const p of S.plots){if(p.s===1){const t=SEEDS.find(k=>S.seeds[k]>0);if(t){S.seeds[t]--;Object.assign(p,{s:2,c:t,g:0,w:0,q:3,fr:0,th:0,tq:0})}}}
 for(const p of S.plots){if(p.s===2&&!mature(p)&&p.c!=='gamja'){p.w=1;p.th=0;p.fr=0;p.g=Math.min(CR[p.c].d,p.g+.34);if(FROST(d)){p.cv=1}}}
 if(FROST(d)&&!S.ev.vin){S.ev.vin=1;S.vinyl+=8}if(d===4)S.ev.ball=1;if(d===5){S.kidL=1;if(S.seeds.sangchu>0)S.seeds.sangchu--}if(d===7)S.ev.button=1;S.tut=4;S.ev.sunja1=1;
 for(const k of ['m','f','b','k','s','sun'])S.ev[d+k]=1;endDay()}
// 비평용: 빨리 감은 날의 마음 장면 대사(그날 실제로 나오는 말 그대로)
const TALK={1:[['sunja',['어머, 시금치 벌써 땄네! 네 할머니가 겨우내 덮어 둔 거야.','나는 옆집 순자 할머니. 모르는 거 있으면 울타리 너머로 불러.']]],
 2:[['sunja',['라디오에서 오늘 밤 서리 온대! 어린 싹엔 비닐 덮어 줘.']]],
 3:[['sunja',['(시금치 한 잎을 씹어 본다)','…네 할머니 맛이다.','그 사람, 장에 나오면 꼭 시금치부터 팔았지. 나는 그 옆에서 냉이 팔고.']]],
 4:[['kid',['죄송해요! 공이 담 넘어갔어요…','저 도윤이에요! 할머니 밭 맨날 지나가요. 또 올게요!']]],
 5:[['kid',['저기요! 학교에서 상추 키워 오래요. 근데 저희 집엔 흙이 없어서…']],['me',['그럼 이거 가져가. 상추 모종 한 포기.']]],
 6:[['kid',['제 상추 싹 났어요! 할머니 밭 거랑 똑같아요!']]],
 7:[['me',['…단추? 까치가 반짝이는 단추를 떨어뜨리고 갔다.','까치밥 남겨 준 답례인가 보다. 공책에 붙여 두자.']]],
 8:[['boss',['자, 냉이된장국 한 그릇! 뜨거우니까 후후 불어 먹어.']],['me',['(후루룩) …봄 맛이다.']],['sunja',['어머, 나 주는 거야? 네 할머니도 장 끝나면 꼭 이렇게 싸 줬어.']],['phone',['순자가 그러더라. 내 맛이랑 똑같다고.','허리는 많이 나았다. 봄 오면 같이 감자 심자.','…네가 해낼 줄 알았다.']]]};
function expose(){window.__tb={G:()=>S,ready:()=>!!(S&&running&&L),L:()=>L,
 start(){if(S&&S.scene==='title')startGame()},bot(on,o){botOn=on!==false;botHuman=!!(o&&o.human);botSlow=!!(o&&o.slow);botDum=!!(o&&o.dum);botMiss=o&&o.miss?o.miss:0;noCap=noCap||botOn;if(S&&S.scene==='title')startGame()},speed(k){speed=k||1},nocap(v){noCap=v!==false},
 fast(n,o){if(S.scene==='title')startGame();noCap=true;DLG.length=0;modal=null;let last=0;for(let k=0;k<(n||1);k++){if(S.scene==='end')break;last=S.day;if(S.scene!=='night'&&S.scene!=='rest')simDay();DLG.length=0;nextDay();DLG.length=0}save();bgKey='';
  if(o&&o.talk&&TALK[last]){for(const [w,l] of TALK[last])say(w,l);if(last===1||last===2||last===7)sunjaShow(12)}},
 time(f){S.f=f},say:()=>DLG.map(d=>d.t),clearDlg(){DLG.length=0;modal=null},modal:()=>modal,
 hold(i){const p=S.plots[i];if(!p)return;const c=PLOT(i),st=standFor(c.x,c.y);plyr.x=st.x;plyr.y=st.y;plyr.dir=1;ptr.hold={k:'plot',i,t:.3,arr:true}},
 set(o){Object.assign(S,o);bgKey=''},market(o){if(S.scene==='title')startGame();DLG.length=0;if(!(o&&o.raw)){for(let k=0;k<3;k++)if(ngReady(k)){S.ng[k]=S.day+2;addInv('naengi',3)}for(const p of S.plots)if(mature(p)&&p.c!=='gamja'){addInv(p.c,p.q);if(p.c==='sangchu'){p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0})}}goMarket();DLG.length=0},// 실제 판처럼 새벽에 다 큰 것·냉이를 챙겨서 간다({raw:1}이면 그대로)
 open:openMarket,cust:()=>cust,give:(t,to)=>give(t,null,to?{to}:undefined),get stats(){return window.__tbStats||[]},live:()=>S.mk&&S.mk.st,
 poster(){if(S.scene==='title')startGame();DLG.length=0;modal=null;noCap=true;const pl=S.plots;
  Object.assign(S,{day:5,f:.3,scene:'field',tut:4,en:17,can:3,coins:9,vinyl:4,eq:{cloth:'',hat:'hknit',fence:'fflower'},own:{hknit:1,fflower:1}});S.ev.in5=1;S.ev['5m']=1;S.ev['5k']=1;
  const set=(i,c,g,w)=>Object.assign(pl[i],{s:2,c,g,w:w?1:0,q:3,fr:0,th:0,cv:0});set(0,'yeolmu',3,0);set(1,'yeolmu',3,0);set(2,'sangchu',3,0);set(3,'sangchu',2.4,1);set(4,'jjokpa',1.4,1);set(5,'jjokpa',1.3,1);set(6,'yeolmu',3,0);Object.assign(pl[7],{s:1});set(8,'sangchu',1,0);Object.assign(pl[9],{s:0,h:1});Object.assign(pl[10],{s:0,h:0});set(11,'jjokpa',.5,1);
  S.inv={spinach:[0,0,1,3],naengi:[0,0,0,2]};bgKey='';sunjaShow(9999);const c=PLOT(1),st=standFor(c.x,c.y);plyr.x=st.x;plyr.y=st.y;plyr.dir=1;ptr.hold={k:'plot',i:1,t:.36,arr:true};
  magpieIn({x:L.ox+112,y:L.oy+22,k:'gift'});mg.st='sit';mg.x=L.ox+112;mg.y=L.oy+22;mg.t=-999;mg.target={k:'none'};setInterval(()=>{if(ptr.hold)ptr.hold.t=.36;puff(st.x,st.y-14,3,[P.soilL,P.soil],16,10)},300)}}}

window.TeotbatGame={boot,_test:{fresh,valid,parse,prog,loadSave,save,mirror,capped,markReal,newReal,set:o=>{S=o},get:()=>S,lastT:v=>{if(v!==undefined)lastT=v;return lastT},stale:()=>stale}};
})();
