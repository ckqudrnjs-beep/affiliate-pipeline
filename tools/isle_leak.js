// 판마다 남는 자료를 만든 자리별로 셈. node leak.js p|m mode rounds
const {chromium}=require('playwright');const mob=process.argv[2]==='m',mode=process.argv[3]||'ffa',R=+(process.argv[4]||3),EX=process.argv[5]||'';
(async()=>{const b=await chromium.launch();const c=await b.newContext(mob?{viewport:{width:640,height:300},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 15; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'}:{viewport:{width:640,height:360}});
const p=await c.newPage();p.on('pageerror',e=>console.log('PE',e.message.slice(0,200)));
await p.addInitScript(()=>{Error.stackTraceLimit=30;window.addEventListener('three-ready',()=>{const T=window.THREE;const L=window.__live=new Set(),K=new WeakMap();window.__K=K;
 const st=()=>new Error().stack.split('\n').slice(3).filter(l=>/\/duel-app\/(island|mods|gun)/.test(l)||/duel-app\/island/.test(l)).slice(0,5).map(l=>{const m=l.match(/at (\S+)? ?\(?.*\/([^\/?]+)[^:]*:(\d+):\d+/);return m?m[2].replace('island','i')+':'+m[3]:l}).join('<');
 const E=T.EventDispatcher.prototype,add=E.addEventListener,dis=E.dispatchEvent;
 E.addEventListener=function(t,f){if(t==='dispose'&&(this.isBufferGeometry||this.isTexture))L.add(this);return add.call(this,t,f)};
 E.dispatchEvent=function(e){if(e.type==='dispose')L.delete(this);return dis.call(this,e)};
 for(const C of [T.BufferGeometry,T.InstancedBufferGeometry]){const s=T.BufferGeometry.prototype.setAttribute;if(C===T.BufferGeometry)C.prototype.setAttribute=function(...a){if(!K.has(this))K.set(this,st());return s.apply(this,a)};}
 const d=Object.getOwnPropertyDescriptor(T.Texture.prototype,'needsUpdate');Object.defineProperty(T.Texture.prototype,'needsUpdate',{set(v){if(!K.has(this))K.set(this,st());d.set.call(this,v)},configurable:true});
}, {once:true,capture:true});});
await p.goto(`http://localhost:${process.env.PT||8868}/duel-app/island.html?seed=5&autostart=1&q=${mob?'auto':'high'}&mode=${mode}${EX}`,{timeout:180000});
await p.waitForFunction(()=>window.__isle&&__isle.state().ready,null,{timeout:400000});
await p.evaluate(()=>__isle.start());
const live=async n=>{const f=await p.evaluate(()=>{__isle.freeze(false);return __isle.frames()});await p.waitForFunction(k=>__isle.frames()>=k,f+n,{timeout:400000,polling:300});await p.evaluate(()=>__isle.freeze(true));};
const cnt=()=>p.evaluate(()=>{let g=0,t=0;const M={},px={};for(const o of __live){const k=(o.isTexture?'T ':'G ')+(__K.get(o)||o.type||'?')+(o.name?' '+o.name:'');M[k]=(M[k]||0)+1;if(o.isTexture){t++;const i=o.image||{};px[k]=(px[k]||0)+((i.width||0)*(i.height||0)*4/1e6);}else{g++;let n=0;for(const a in o.attributes)n+=(o.attributes[a].array||o.attributes[a].data.array).byteLength;px[k]=(px[k]||0)+n/1e6;}}return {g,t,M,px}});
await live(4);let A=null;
for(let r=0;r<R;r++){await p.evaluate(()=>{for(let i=0;i<60;i++)__isle.advance(2)});await live(3);const q=await cnt();console.log('판',r+1,'g',q.g,'t',q.t);if(r===1)A=q;if(r===R-1&&A){const D=[];for(const k in q.M){const d=q.M[k]-(A.M[k]||0);if(d>0)D.push([d,+(q.px[k]-(A.px[k]||0)).toFixed(2),k]);}D.sort((a,b)=>b[1]-a[1]);console.log('늘어난 자리 (개, MB)');D.slice(0,60).forEach(x=>console.log(x.join('  ')));}
 await p.evaluate(()=>__isle.restart());await live(3);}
await b.close();})().catch(e=>{console.log('ERR',e.message.slice(0,500));process.exit(1)});
