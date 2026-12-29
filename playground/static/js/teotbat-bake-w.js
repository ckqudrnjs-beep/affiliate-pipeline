/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 뒤에서 굽기(일꾼). 게임과 똑같은 그림 파일을 여기서 한 번 더 읽어, 무거운 굽기와 이야기 장소 그리기를 화면 멈춤 없이 한다. 그림이 바뀌어도 이 파일은 고칠 것이 없다 */
'use strict';
const base=self.location.href.replace(/teotbat-bake-w\.js.*$/,''),src=n=>base+'teotbat'+n+'.js';self.window=self;
const el=t=>{if(t==='canvas')return new OffscreenCanvas(300,150);return {style:{},setAttribute(){},appendChild(){}}};
self.document={createElement:el,currentScript:null,fonts:self.fonts||{add(){},load:()=>Promise.resolve()},addEventListener(){},head:{appendChild(s){if(!s.src)return;try{importScripts(s.src);if(s.onload)s.onload()}catch(e){if(s.onerror)s.onerror(e)}}}};
const load=n=>{self.document.currentScript={src:src(n)};importScripts(src(n))};
let F,A,ok=0,full=0;const CH=()=>({1:F&&F._.cache,2:self.FarmArt2&&self.FarmArt2._.cache,3:self.Portraits&&self.Portraits.memo,4:self.Portraits&&self.Portraits.bmemo}),seen={1:new Set(),2:new Set(),3:new Set(),4:new Set()};
const isC=v=>v instanceof OffscreenCanvas;
function ser(v,tr,d){if(v===null||typeof v!=='object'){if(typeof v==='function')throw 0;return v}if((d||0)>5)throw 0;
 if(isC(v)){if(v.width*v.height>4e6)throw 0;const x={},px=v.getContext('2d').getImageData(0,0,v.width,v.height).data.buffer;for(const k in v)if(typeof v[k]==='number'&&!['width','height'].includes(k)&&Object.prototype.hasOwnProperty.call(v,k))x[k]=v[k];tr.push(px);return {$c:[v.width,v.height,px,x]}}
 if(v.p instanceof Uint32Array&&typeof v.w==='number'){const p=v.p.slice().buffer,o=v.w*v.h>40000?null:v.o.slice().buffer;tr.push(p);if(o)tr.push(o);let top=null;if(typeof v.top==='function'){top=new Float64Array(v.w);for(let x=0;x<v.w;x++)top[x]=v.top(x)}return {$p:[v.w,v.h,p,o,top]}}
 if(ArrayBuffer.isView(v))return v.slice();if(Array.isArray(v))return v.map(x=>ser(x,tr,(d||0)+1));if(v instanceof Map||v instanceof Set)throw 0;const o={};for(const k in v)o[k]=ser(v[k],tr,(d||0)+1);return o}
// 새로 생긴 그림만 앞으로 보낸다
function ship(only){const all=CH();for(const ns of [1,2,3,4]){const c=all[ns];if(!c)continue;for(const k in c){if(seen[ns].has(k))continue;seen[ns].add(k);if(only&&!only(k,ns))continue;const tr=[];let v;try{v=ser(c[k],tr)}catch(e){continue}postMessage({k:'c',ns,key:k,v},tr)}}}
const ST=new Map(),FD={};
function stage(m){let s=ST.get(m.key);if(s){if(s.o)Object.assign(s.o,m.o);ST.delete(m.key);ST.set(m.key,s);return s}const o=Object.assign({},m.o);if(o.sn!=null)o.sil=o.sn?self.TBDraw.silhouette(o.sn):()=>{};s=A.SCREENS[m.id](m.kind,o);if(m.live)s.o=o;s.cv=new OffscreenCanvas(m.W,m.H);ST.set(m.key,s);if(ST.size>m.cap)ST.delete(ST.keys().next().value);return s}
function frame(m){self.innerWidth=m.iw;self.innerHeight=m.ih;self.TBHand=m.hd?{g:m.hd&1,m:m.hd&2}:null;const s=stage(m),c=s.cv;if(c.width!==m.W||c.height!==m.H){c.width=m.W;c.height=m.H}s.draw(c.getContext('2d'),m.t,m.W,m.H);const bmp=c.transferToImageBitmap();postMessage({k:'f',key:m.key,tt:m.tt,bmp,ppl:s.ppl,dim:[s.W,s.H,s.lowY]},[bmp])}
const sent={};
function field(m){const S=FD[m.kind]||(FD[m.kind]=F.field(m.kind,null)),{W,H}=S,c=FD.cv||(FD.cv=new OffscreenCanvas(W,H));if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 S.draw(c.getContext('2d'),0,W,H,{day:m.day,time:m.time,weather:m.weather,plots:m.plots,ng:m.ng,ngm:null,ents:[],noUI:1,cam:[0,0],lamp:null});ship((k,ns)=>ns===1);
 for(const lk in S.lights){const id=m.kind+lk;if(sent[id])continue;sent[id]=1;const M=S.lights[lk],T=M.tb.T,ti=[],tv=[];for(let i=0;i<T.length;i++)if(T[i]){ti.push(i);tv.push(T[i])}
  const tr=[],v={W:M.W,H:M.H,mood:M.mood,edge:M.edge,soft:M.soft,fires:M.fires,vk:M.vk,bk:M.bk,vw:M.vw,vh:M.vh,ox:M.ox,oy:M.oy};for(const k of ['f','V','A','A0','U']){v[k]=M[k].slice();tr.push(v[k].buffer)}v.out=M.im.data.slice();tr.push(v.out.buffer);v.flick=ser(M.flick,tr);
  postMessage({k:'L',key:id,v,ti:new Uint32Array(ti),tv:new Uint32Array(tv)},tr);delete S.lights[lk]}
 postMessage({k:'done',key:m.key})}
const WINK=/^(gph|nbk|nbp|dpic|dood|crz|cel|gt9|jg9|ln9|tp9|pcl9|hg9|pst9|dc9|dcp|rd9|rdp|rdb|tpb9)/;   // 글자가 든 것은 앞에서 굽는다(일꾼은 글꼴이 다를 수 있다)
const J=[];let run=0,GC=null;const ch=new MessageChannel();ch.port1.onmessage=()=>{run=0;step()};const go=()=>{if(!run){run=1;ch.port2.postMessage(0)}};
function step(){if(!ok||!J.length)return;let i=J.findIndex(m=>m.k==='f'&&!m.low&&(full||F.SCREENS[m.id]));if(i<0)i=J.findIndex(m=>m.now);if(i<0)i=J.findIndex(m=>m.k!=='one'&&m.k!=='f');if(i<0)i=J.findIndex(m=>m.k==='one');if(i<0)i=J.findIndex(m=>m.k==='f'&&(full||F.SCREENS[m.id]));if(i<0)return;const m=J.splice(i,1)[0];
 try{if(m.k==='f')frame(m);else if(m.k==='places'){for(const n of ['-mkskin','-place','-play'])load(n);self.TBDraw.loadPlaces();A=self.FarmArt3;self.TBPlay.prep('',0,{},{});full=1}else if(m.k==='fg'){const S=seen[1],C=F._.cache;for(const k in C)S.add(k);const [f,...a]=m.a;if(!F[f])return go();if(f==='popCrew')a[0]=GC||(GC=new OffscreenCanvas(8,8).getContext('2d'));F[f](...a);ship((k,ns)=>ns===1)}else if(m.k==='win'){const A=self.FarmArt3,f=A.Win[m.name];if(f)f(new OffscreenCanvas(m.W,m.H).getContext('2d'),99,m.W,m.H,m.o);ship((k,ns)=>ns===1&&WINK.test(k));postMessage({k:'wd',key:m.key})}else if(m.k==='field')field(m);else if(m.it){const c=self.TBDraw.itemC(m.it),tr=[];if(c)postMessage({k:'it',id:m.it,v:ser(c,tr)},tr)}else if(m.k==='one'){const N=m.ns===2?self.FarmArt2:m.ns>2?self.Portraits:F;if(N[m.f]){N[m.f](...m.a);if(m.f==='actorG'){const g=N[m.f](...m.a);while(!g.next().done);}ship()}}
  else if(m.k==='keep'){const S=FD[m.kind];if(S){S.keep(m.days);for(const s of [seen[1]])for(const k of [...s])if(/^K:/.test(k)&&!m.days.includes(parseInt(k.slice(2))))s.delete(k);for(const k in sent)if(k.startsWith(m.kind)&&!m.days.includes(parseInt(k.slice(m.kind.length))))delete sent[k]}}
 }catch(e){(self.ERR=self.ERR||[]).length<9&&self.ERR.push(m.k+' '+(m.f||'')+(m.a||'')+' '+(e&&e.stack||e));if(m.k==='f')postMessage({k:'f',key:m.key,bmp:null});else if(m.k==='win')postMessage({k:'wd',key:m.key});else if(m.k==='field')postMessage({k:'die',why:String(e&&e.message)})}
 if(J.length)go()}
onmessage=e=>{const m=e.data;if(m.k==='hurry'){const i=J.findIndex(q=>q.k==='field'&&q.key===m.key);if(i>0)J.unshift(...J.splice(i,1));return}if(m.k==='items'){for(const id of m.l)J.push({k:'one',it:id})}else if(m.k==='figs'){for(const a of m.l)J.push({k:'fg',a})}else if(m.k==='drop'){ST.delete(m.key);return}if(m.k==='warm'){const l=m.l.map(([f,...a])=>({k:'one',f,a,ns:m.ns}));if(m.ns===4||m.now)for(const j of l)j.now=1;if(m.ns===4||m.now)J.unshift(...l);else J.push(...l)}else if(m.k==='f'){const i=J.findIndex(q=>q.k==='f'&&q.key===m.key);if(i>=0)J[i]=m;else J.push(m)}else J.push(m);go()};
try{const c=new OffscreenCanvas(4,4);if(!c.getContext('2d')||!c.transferToImageBitmap)throw new Error('canvas');
 for(const n of ['-art','-draw','-map','-fa-season','-fa-art','-fa-people','-fa-light','-fa-field','-fa-mk','-fa-face','-fa-items','-fa-ui','-fa-screens','-fa-talk','-skin'])if(!(n==='-fa-face'&&/#f/.test(self.location.hash)))load(n);
 F=self.FarmArt;A=F;ok=1;if(/#f/.test(self.location.hash))J.push({k:'places'});else full=1;postMessage({k:'ready'});go();
}catch(e){postMessage({k:'die',why:String(e&&e.message)})}
