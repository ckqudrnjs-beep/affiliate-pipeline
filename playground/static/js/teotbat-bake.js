/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 뒤에서 굽기(앞쪽). 무거운 그림은 일꾼(teotbat-bake-w.js)이 다른 칸에서 굽고, 여기서는 다 된 그림만 한 장에 몇 ms 씩 받아 놓는다.
   일꾼을 못 쓰는 기기에서는 TBBake.on 이 0 이고, 게임은 예전처럼 그 자리에서 굽는다(#tbnoworker 로 시험).
   frame(열쇠,이름,방향,값,초,W,H) 곳 한 장 받기(없으면 null 을 주고 부탁해 둔다) · field(…) 밭 하루 빛 하나 · warm([[이름,인자]…]) 사람·얼굴 · tick(ms) 받은 것 풀기 */
(function(){'use strict';
const me=(document.currentScript&&document.currentScript.src)||'',B=window.TBBake={on:0,dead:0,LT:{},n:{got:0,ms:0}},Q=[],FR=new Map(),FJ={};let w=null,v=null,up=0;   // w 곳·첫 화면을 그리는 일꾼, v 밭·사람·얼굴을 굽는 일꾼(서로 기다리지 않게 둘)
const cvOf=v=>{const [W,H,buf,x]=v,c=document.createElement('canvas');c.width=W;c.height=H;const px=new Uint32Array(buf);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf),W,H),0,0);if(W*H<=12000)c._px=px;if(x)Object.assign(c,x);return c};
const pxOf=(v,A)=>{const s=Object.create(A.Px.prototype);s.w=v[0];s.h=v[1];s.p=new Uint32Array(v[2]);s.o=v[3]?new Uint32Array(v[3]):s.p;if(v[4]){const T=v[4];s.top=x=>T[Math.max(0,Math.min(T.length-1,Math.round(x)))]}return s};
const rev=(v,A)=>{if(!v||typeof v!=='object'||ArrayBuffer.isView(v))return v;if(v.$c)return cvOf(v.$c);if(v.$p)return pxOf(v.$p,A);if(Array.isArray(v))return v.map(x=>rev(x,A));const o={};for(const k in v)o[k]=rev(v[k],A);return o};
const NS={1:()=>window.FarmArt,2:()=>window.FarmArt2,3:()=>window.Portraits,4:()=>window.Portraits},cacheOf=n=>{const A=NS[n]();return A&&(n===3?A.memo:n===4?A.bmemo:A._.cache)};
function die(){B.on=0;B.dead=1;for(const x of [w,v])if(x)try{x.terminate()}catch(e){}w=v=null;Q.length=0}
function got(e){const m=e.data;if(m.k==='ready'){if(++up===1)B.on=1;return}if(m.k==='die'){die();return}
 if(m.k==='f'){const q=FR.get(m.key);if(!q){if(m.bmp)m.bmp.close();return}q.busy=0;if(!m.bmp){q.bad=1;return}if(q.bmp)q.bmp.close();q.bmp=m.bmp;q.tt=m.tt;q.ppl=m.ppl;q.dim=m.dim;return}Q.push(m)}
if(typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&me&&!/tbnoworker/.test(location.hash))try{const mk=h=>{const x=new Worker(me.replace('teotbat-bake.js','teotbat-bake-w.js')+h);x.onmessage=got;x.onerror=e=>{if(e.preventDefault)e.preventDefault();die()};return x};w=mk('#f');v=mk('#b')}catch(e){die()}else B.dead=1;
B.tick=ms=>{const t0=performance.now();while(Q.length&&performance.now()-t0<ms){const m=Q.shift();B.n.got++;
  if(m.k==='c'){const c=cacheOf(m.ns);if(!c){if(Q.length<999)Q.push(m);break}if(!(m.key in c)){const v=c[m.key]=rev(m.v,m.ns>2?window.FarmArt2:NS[m.ns]());if(m.v&&m.v.$p&&/^K:/.test(m.key)){const q=v.cv();v.cv=()=>q}}}
  else if(m.k==='it'){if(IC)IC(m.id,rev(m.v))}else if(m.k==='L')B.LT[m.key]=m;else if(m.k==='wd'){const j=WJ.get(m.key);if(j)j.ok=1}else if(m.k==='done'){const j=FJ[m.key];if(j){j.ok=1;j.t1=performance.now();if(j.cb)j.cb()}}}
 B.n.ms=Math.max(B.n.ms,performance.now()-t0)};
B.CAP=innerWidth<700||innerHeight<500?8:10;
B.frame=(key,id,kind,o,t,W,H,rate,low)=>{if(!w)return null;let q=FR.get(key);if(!q){q={tt:-1,busy:0,bmp:null,t0:performance.now()};FR.set(key,q);if(FR.size>B.CAP){const k=FR.keys().next().value,z=FR.get(k);FR.delete(k);if(z.bmp)z.bmp.close();w.postMessage({k:'drop',key:k})}}else if(FR.size>1){FR.delete(key);FR.set(key,q)}
 if(q.bad||low&&(q.bmp||q.busy))return q.bmp||null;const hd=low?0:window.TBHand?(window.TBHand.g?1:0)+(window.TBHand.m?2:0):0,tt=Math.floor(t*(rate||12))+hd*1e6;/* hd: 요리 놀이의 손 자세(쥐기·무치기). 바뀌면 새 장을 부탁한다 */if((!q.busy||q.low&&!low)&&(q.tt!==tt||q.W!==W||q.H!==H)){q.busy=1;q.low=low;if(!low&&!q.bmp)q.t0=performance.now();q.W=W;q.H=H;w.postMessage({k:'f',hd,cap:B.CAP,low,key,live:id==='alley'?1:0,id,kind,o,t,tt,W,H,iw:innerWidth,ih:innerHeight})}return q.bmp};
B.bad=key=>{const q=FR.get(key);return !w||!!(q&&(q.bad||!q.bmp&&performance.now()-q.t0>30000))};
// 밭: key = 방향+날+빛. 다 되면 LT[key] 에 빛판이, FarmArt._.cache 에 큰 그림들이 들어와 있다
B.ppl=key=>{const q=FR.get(key);return q&&q.bmp&&q.ppl&&q.dim?{ppl:q.ppl,W:q.dim[0],H:q.dim[1],lowY:q.dim[2]}:null};
B.peek=key=>{const q=FR.get(key);return q&&q.bmp||null};
B.field=(key,job,cb)=>{let j=FJ[key];if(j){if(cb)if(j.ok)cb();else j.cb=cb;return j}if(!v)return null;j=FJ[key]={t0:performance.now(),ok:0,cb};v.postMessage(Object.assign({k:'field',key},job));return j};
B.hurry=key=>{if(v)v.postMessage({k:'hurry',key})};B.fieldState=key=>FJ[key]||null;B.forget=f=>{for(const k in FJ)if(f(k)){delete FJ[k];delete B.LT[k]}};
B.keep=(kind,days)=>{if(v)v.postMessage({k:'keep',kind,days})};
// 큰 종이 창(공책·장 사진·새끼줄…)에 들어갈 그림을 일꾼이 먼저 굽는다. 다 오면 ok. o 는 글과 숫자만(함수·그림 넣지 않기)
const WJ=new Map();B.win=(name,o,W,H)=>{const key=name+W+'x'+H+JSON.stringify(o);let j=WJ.get(key);if(!j&&w){j={ok:0,t0:performance.now()};WJ.set(key,j);if(WJ.size>60)WJ.delete(WJ.keys().next().value);w.postMessage({k:'win',now:1,key,name,o,W,H})}return j||{ok:1,t0:0}};
let IC=null;B.items=(l,f)=>{IC=f;if(w)w.postMessage({k:'items',l})};
// 큰 그림 파일(곳)에 있는 사람은 그 파일을 읽은 쪽(w)만 구울 수 있다
const FAR=/^(twiglady|grinder)$/;
B.warm=(l,ns)=>{if(v)v.postMessage({k:'warm',l,ns:ns||1})};B.first=j=>{if(FAR.test(j[1]))B.figs([j]);else if(v)v.postMessage({k:'warm',l:[j],ns:1,now:1})};B.figs=l=>{if(w)w.postMessage({k:'figs',l})};B.idle=()=>!Q.length;
})();
