// 그림(그래픽 카드 그리기)만 뺀 진짜 화면 코드를 가짜 시계로 빨리 돌려, 메뉴 → 판 → '다시 하기'를 이어서. 사람 입력은 키·마우스 이벤트로.
// PT=<포트> node tools/isle_long_play.js <판수> <seed> ; 판마다 한 줄(새 번역·가장 긴 장·모양/그림/재질 수·힙·타이머·듣기·소리판·거절·안 넘어간 장)
// ONLY=<MODES 번호> 같은 방식만 '다시 하기'로 이어서 · LEAK=1 앞의 같은 판보다 늘어난 모양·그림을 만든 자리까지 · DRAW=1 진짜로 그리기 · EV=1 모든 장을 그림(기본 12장에 한 장)
// 서버: cd playground/static && python3 -m http.server <포트>
const {chromium}=require('playwright');const R=+process.argv[2]||5,SEED=+(process.argv[3]||1),PT=process.env.PT||8868,HZ=+process.env.HZ||60,DRAW=process.env.DRAW==='1',ONLY=process.env.ONLY;
const MODES=[[0,''],[0,'town'],[3,'bath'],[1,''],[4,'roof'],[2,''],[3,'square'],[1,'town'],[4,'bath'],[2,'town'],[3,'roof'],[4,'square']];
(async()=>{const b=await chromium.launch({args:['--js-flags=--expose-gc','--enable-precise-memory-info','--autoplay-policy=no-user-gesture-required']});
const p=await (await b.newContext({viewport:{width:480,height:270}})).newPage();p.setDefaultTimeout(200000);
const errs={};const E1=(k,x)=>{if(!errs[k]){errs[k]=0;console.log('!! '+k+'\n   '+(x||''))}errs[k]++};
p.on('pageerror',e=>E1('PE '+e.message.slice(0,160),(e.stack||'').split('\n').slice(1,5).map(s=>s.trim().replace(/http.*duel-app\//,'').replace(/\?v=[^:]*/,'')).join(' < ')));p.on('console',m=>{const t=m.text();if((m.type()==='error'||m.type()==='warning'||/lost|restart/i.test(t))&&!/404|GPU stall|ReadPixels|willReadFrequently/.test(t))E1('C '+t.slice(0,200))});
await p.route(/\/api\//,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
await p.addInitScript(({DRAW})=>{
 Error.stackTraceLimit=40;Object.defineProperty(navigator,'webdriver',{get:()=>false});Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>12});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});
 // 마우스 잠금 흉내
 let lk=null;Object.defineProperty(document,'pointerLockElement',{get:()=>lk,configurable:true});const ch=()=>document.dispatchEvent(new Event('pointerlockchange'));
 Element.prototype.requestPointerLock=function(){lk=this;Promise.resolve().then(ch);return Promise.resolve()};Document.prototype.exitPointerLock=function(){if(lk){lk=null;Promise.resolve().then(ch)}};Element.prototype.requestFullscreen=()=>Promise.resolve();document.hasFocus=()=>true;
 const C=window.__C={link:0,linkAt:[],tm:0,iv:0,ev:0,evT:{},an:0,anEnd:0,anMax:0,ctx:0,rej:0,raf:0};
 addEventListener('unhandledrejection',e=>{C.rej++;console.warn('REJ '+(e.reason&&(e.reason.stack||e.reason.message)||e.reason))});
 // 가짜 시계
 const rp=performance.now.bind(performance),rd=Date.now,rR=requestAnimationFrame.bind(window),rC=cancelAnimationFrame.bind(window),rT=setTimeout.bind(window),rCT=clearTimeout.bind(window),rI=setInterval.bind(window),rCI=clearInterval.bind(window);
 let off=0,vt=null,id=1e6;const T=new Map(),Q=new Map();const now=()=>vt!=null?vt:rp()+off;const d0=rd()-rp();
 performance.now=now;Date.now=()=>Math.floor(d0+now());window.__rp=rp;
 const map=new Map();
 window.setTimeout=(f,ms,...a)=>{C.tm++;const i=++id;T.set(i,{f,a,at:now()+(+ms||0)});if(vt==null)arm(i);return i};
 const arm=i=>{const t=T.get(i);if(t)t.r=rT(()=>{if(!T.has(i))return;if(vt!=null)return;fire(i)},Math.max(0,t.at-now()))};
 const fire=i=>{const t=T.get(i);if(!t)return;if(t.iv!=null){t.at=now()+t.iv;if(vt==null)arm(i)}else T.delete(i);if(typeof t.f==='function')t.f(...t.a)};
 window.clearTimeout=window.clearInterval=i=>{const t=T.get(i);if(t){rCT(t.r);T.delete(i)}else{rCT(i);rCI(i)}};
 window.setInterval=(f,ms,...a)=>{const i=++id;T.set(i,{f,a,at:now()+Math.max(4,+ms||0),iv:Math.max(4,+ms||0)});if(vt==null)arm(i);return i};
 window.requestAnimationFrame=f=>{const i=++id;Q.set(i,f);if(vt==null)rR(()=>{if(!Q.has(i)||vt!=null)return;Q.delete(i);f(now())});return i};window.cancelAnimationFrame=i=>{Q.delete(i)};
 const S=window.__S={live:()=>({T:[...T.values()].filter(t=>t.iv==null).length,I:[...T.values()].filter(t=>t.iv!=null).length,Q:Q.size}),
  on(){vt=now();},off(){off=vt-rp();vt=null;for(const i of T.keys())arm(i);for(const [i,f] of Q)rR(()=>{if(!Q.has(i)||vt!=null)return;Q.delete(i);f(now())})},
  tick(ms){vt+=ms;for(const [i,t] of [...T])if(t.at<=vt)try{fire(i)}catch(e){rT(()=>{throw e},0)}const L=[...Q];Q.clear();for(const [i,f] of L)try{f(vt)}catch(e){C.fe=(C.fe||0)+1;C.feRow=(C.feRow||0)+1;C.feMax=Math.max(C.feMax||0,C.feRow);rT(()=>{throw e},0);return}C.feRow=0},rT,rp};
 // 그리기 빼기·셈
 const G=WebGL2RenderingContext.prototype;for(const X of [WebGLRenderingContext.prototype,G]){const g=X.getParameter;X.getParameter=function(k){if(k===37446)return 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)';if(k===37445)return 'Google Inc. (NVIDIA)';return g.call(this,k)}}
 window.__draws=0;for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const o=G[n];G[n]=function(...a){__draws++;if(DRAW)return o.apply(this,a)}}
 {const o=G.linkProgram;G.linkProgram=function(...a){C.link++;return o.apply(this,a)}}
 const AP=BaseAudioContext.prototype;for(const n of ['createBufferSource','createOscillator','createGain','createBiquadFilter','createStereoPanner'])if(AP[n]){const o=AP[n];AP[n]=function(){C.an++;return o.call(this)}}
 const AC=AudioContext;window.AudioContext=class extends AC{constructor(...a){super(...a);C.ctx++}};
 const AE=EventTarget.prototype.addEventListener,RE=EventTarget.prototype.removeEventListener;EventTarget.prototype.addEventListener=function(t,...a){if(this===window||this===document){C.ev++;C.evT[t]=(C.evT[t]||0)+1}return AE.call(this,t,...a)};EventTarget.prototype.removeEventListener=function(t,...a){if(this===window||this===document){C.ev--;C.evT[t]--}return RE.call(this,t,...a)};
},{DRAW});
if(process.env.LEAK){await p.addInitScript(()=>{window.addEventListener('three-ready',()=>{const T=window.THREE;const L=window.__live=new Set(),K=new WeakMap();window.__K=K;
 const st=()=>new Error().stack.split('\n').slice(3).filter(l=>/duel-app\//.test(l)&&!/three/.test(l)).slice(0,4).map(l=>{const m=l.match(/([^\/?]+)\?[^:]*:(\d+):\d+/);return m?m[1].replace('island','i').replace('.js','')+':'+m[2]:l.slice(-50)}).join('<');
 const E=T.EventDispatcher.prototype,add=E.addEventListener,dis=E.dispatchEvent;
 E.addEventListener=function(t,f){if(t==='dispose'&&(this.isBufferGeometry||this.isTexture))L.add(this);return add.call(this,t,f)};
 E.dispatchEvent=function(e){if(e.type==='dispose')L.delete(this);return dis.call(this,e)};
 const s=T.BufferGeometry.prototype.setAttribute;T.BufferGeometry.prototype.setAttribute=function(...a){if(!K.has(this))K.set(this,st());return s.apply(this,a)};
 const d=Object.getOwnPropertyDescriptor(T.Texture.prototype,'needsUpdate');Object.defineProperty(T.Texture.prototype,'needsUpdate',{set(v){if(!K.has(this))K.set(this,st());d.set.call(this,v)},configurable:true});
},{once:true,capture:true})});
}
await p.goto(`http://localhost:${PT}/duel-app/island.html?q=high&rz=0`,{timeout:120000});await p.waitForSelector('#btn-start:not([disabled])',{timeout:200000});
const J=(f,a)=>p.evaluate(f,a);let T0=Date.now();console.log('기기',JSON.stringify(await J(()=>__isleCore.dev())));
for(let r=0;r<R;r++){const [m,mp]=MODES[ONLY!=null?+ONLY:(r+SEED*5)%MODES.length];
 // 첫 화면(또는 결과 → 첫 화면으로 / 다시 하기)
 const again=r>0&&await J(()=>!document.getElementById('result').classList.contains('hidden'));
 const same=ONLY!=null&&r>0;
 if(again&&same)await J(()=>document.getElementById('btn-again').click());
 else{ if(again){await J(()=>document.getElementById('btn-exit').click());await p.waitForFunction(()=>!document.getElementById('start').classList.contains('hidden'),null,{timeout:60000,polling:100})}
  await J(async({m,mp})=>{document.querySelectorAll('#mode-seg button')[m].click();const cyc=async(id,v,key)=>{const B=document.getElementById(id);if(!B)return;for(let k=0;k<8&&(localStorage.getItem(key)||'')!==v;k++){B.click();await new Promise(r=>setTimeout(r,20))}};if(m>=3)await cyc('dmap-btn',mp,'isleDuelMap');else await cyc('map-btn',mp,'isleMap')},{m,mp}).catch(e=>console.log('메뉴',e.message.slice(0,200)));
  await p.waitForTimeout(300);await J(()=>document.getElementById('btn-start').click());}
 const ok=await p.waitForFunction(()=>{const s=window.__isleCore&&__isleCore.st();return s&&!s.over&&document.getElementById('start').classList.contains('hidden')&&document.getElementById('result').classList.contains('hidden')&&document.getElementById('loading-go').classList.contains('hidden')&&s.time>0.2},null,{timeout:180000,polling:100}).then(()=>1,()=>0);
 if(!ok){console.log('판 안 열림',m,mp,await J(()=>JSON.stringify([__isle.state(),document.getElementById('loading-go').className])));break}
 const res=await J(async({seed,HZ,m,EV})=>{const C=__C,V=__S;let q=seed*7919+13;const R=()=>{q=(q*1664525+1013904223)%4294967296;return q/4294967296};
  const cv=document.getElementById('c'),K=(t,code)=>window.dispatchEvent(new KeyboardEvent(t,{code,key:code,bubbles:true})),M=(t,b)=>cv.dispatchEvent(new MouseEvent(t,{button:b,bubbles:true}));
  if(document.pointerLockElement!==cv)M('mousedown',0),M('mouseup',0);
  const rr=__isle._dbg().renderer;if(!rr.__o){rr.__o=rr.render;rr.__k=0;rr.render=function(s,c){if(!C.inM||(window.__fr%EV)===0)return rr.__o.call(rr,s,c)}}const st=__isleCore.st(),pl=__isleCore.player(),Si=window.ISLE_SIM;C.link0=C.link;C.linkAt.length=0;C.inM=1;const an0=C.an,fe0=C.fe||0,t0=V.rp();const held={};let mx=0,mxAt=0,mxI='',n=0,stuck=0,lastT=-1,stuckMax=0,long=0;const HK=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','KeyE','KeyQ','KeyZ','AltLeft','KeyX'],TK=['Space','KeyR','Digit1','Digit2','KeyH','KeyM','KeyC','KeyF','KeyV','KeyE','KeyF','KeyT','Enter'];
  const life=st.duel?1e9:60+R()*220;V.on();let cookKey=null;const D=1000/HZ;
  const limit=60*(st.duel?700:520);let extra=0;
  while(n<limit*HZ/60){
   if(!document.getElementById('result').classList.contains('hidden')&&++extra>40)break;
   if(!document.pointerLockElement&&__isleCore.st().time>0&&pl.alive&&!st.over&&n%30===0)M('mousedown',0),M('mouseup',0);
   if(R()<.12){const k=HK[R()*HK.length|0];held[k]=!held[k];K(held[k]?'keydown':'keyup',k)}
   if(!held.KeyW&&R()<.05){held.KeyW=true;K('keydown','KeyW')}
   if(R()<.05&&document.getElementById('result').classList.contains('hidden')){const k=TK[R()*TK.length|0];if(k!=='KeyM'||R()<.2){K('keydown',k);K('keyup',k)}}
   if(cookKey){if(R()<.04){K('keyup',cookKey);cookKey=null}}else if(R()<.008){cookKey=['Digit3','Digit4','KeyG'][R()*3|0];K('keydown',cookKey)}
   if(R()<.05){M(R()<.6?'mousedown':'mouseup',0)}if(R()<.03)M(R()<.5?'mousedown':'mouseup',2);if(R()<.01)cv.dispatchEvent(new WheelEvent('wheel',{deltaY:R()<.5?100:-100,bubbles:true}));
   if(R()<.25)cv.dispatchEvent(new MouseEvent('mousemove',{movementX:(R()*2-1)*(R()<.05?1500:60),movementY:(R()*2-1)*(R()<.05?400:20),bubbles:true}));
   if(n%6===0&&pl.alive&&R()<.75){let bd=70,bo=null;for(const o of st.fighters)if(o!==pl&&o.alive&&o.team!==pl.team){const d=Math.hypot(o.x-pl.x,o.z-pl.z);if(d<bd&&Si.canSee(st,pl,o)){bd=d;bo=o}}if(bo){const dx=bo.x-pl.x,dz=bo.z-pl.z;__isle.look(Math.atan2(-dx,-dz)+(R()-.5)*.05,Math.atan2(bo.y+1.2-Si.eyeOf(pl),bd)+(R()-.5)*.04);if(R()<.6)M('mousedown',0)}}
   if(pl.alive&&R()<.01){pl.frags=2;pl.smokes=2;if(R()<.3&&!st.duel){const w=Si.GUN_IDS[R()*Si.GUN_IDS.length|0];__isle.give(w,R()*4|0)}}
   if(!st.duel&&pl.alive&&pl.veh<0&&st.vehicles.length&&R()<.0015){__isle.toVehicle(R()*st.vehicles.length|0,R()<.3?1:0)}
   if(pl.veh>=0&&R()<.002)__isle.exitVehicle();
   if(pl.alive&&pl.hp<50&&st.time<life&&!st.duel)pl.hp=100;
   window.__fr=n;const a=V.rp(),l0=C.link;V.tick(D);if(C.link>l0&&C.linkAt.length<9){const P=__isle._dbg().renderer.info.programs;C.linkAt.push(st.time.toFixed(0)+'초 '+P.slice(-(C.link-l0)).map(p=>p.name+' '+String(p.cacheKey).slice(0,60)+'…'+String(p.cacheKey).slice(-60)).join(' & '))}const d=V.rp()-a;if(d>mx){mx=d;mxAt=st.time;mxI=C.link-C.link0}if(d>50)long++;
   if(st.time===lastT&&!st.over&&!st.paused){if(++stuck>stuckMax)stuckMax=stuck}else stuck=0;lastT=st.time;
   n++;if(n%30===0)await new Promise(r=>V.rT(r,0));}
  for(const k in held)if(held[k])K('keyup',k);M('mouseup',0);M('mouseup',2);if(cookKey)K('keyup',cookKey);
  C.inM=0;V.off();await new Promise(r=>V.rT(r,200));for(let i=0;i<3;i++)window.gc&&gc();const I=__isle._dbg().renderer.info,L=V.live();let ob=0;__isle.scene().traverse(()=>ob++);
  const o={판:st.mode+'/'+(st.duel?st.duel.map:st.map||'섬')+(st.rule?'/'+st.rule:''),날씨:__isle.variant(),시간:st.time|0,끝:st.over,장:n,새번역:C.link-C.link0,번역자리:C.linkAt.slice(0,4),최장ms:+mx.toFixed(0),언제:+mxAt.toFixed(0),번역수때:mxI,긴장50:long,멈춤장:stuckMax,오류장:(C.fe||0)-fe0,연속오류:C.feMax||0,geo:I.memory.geometries,tex:I.memory.textures,prog:I.programs.length,obj:ob,heap:+(performance.memory.usedJSHeapSize/1e6).toFixed(0),타이머:L.T,반복:L.I,듣기:C.ev,소리노드:C.an-an0,소리판:C.ctx,거절:C.rej,dom:document.getElementsByTagName('*').length,초:+((V.rp()-t0)/1000).toFixed(0)};C.feMax=0;return o},{seed:SEED*1000+r,HZ,m,EV:+process.env.EV||12}).catch(e=>({ERR:e.message.slice(0,300)}));
 console.log((r+1)+' '+((Date.now()-T0)/1000|0)+'s '+JSON.stringify(res));if(res.ERR)break;
 if(process.env.LEAK){const M=await J(()=>{const M={};for(const o of __live){const k=(o.isTexture?'T ':'G ')+(__K.get(o)||o.type||'?');M[k]=(M[k]||0)+1}return M});global.H=global.H||{};const key=m+'/'+mp;if(H[key]){const D=[];for(const k in M){const d=M[k]-(H[key][k]||0);if(d>0)D.push([d,M[k],k])}D.sort((a,b)=>b[0]-a[0]);console.log('  늘어난 자리(앞 같은 판보다)',D.slice(0,14).map(x=>x.join(' ')).join(' ; '))}H[key]=M}
 await p.waitForFunction(()=>!document.getElementById('result').classList.contains('hidden'),null,{timeout:20000}).catch(()=>console.log('결과 화면 안 뜸'));
}
console.log('오류 모음',JSON.stringify(errs,null,1));console.log('듣기',JSON.stringify(await J(()=>__C.evT)));await b.close()})().catch(e=>{console.log('X',e.stack.slice(0,600));process.exit(1)});
