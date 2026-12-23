// 처음 온 사람(기록 없음)이 첫 화면에서 방식·맵을 고르고 바로/조금 뒤 '시작'을 눌러도 판이 열리는지. autostart 주소로는 안 보이는 문제용(12/24)
//  node tools/isle_menu_start.js [p|m] [번호,번호…]   (PT=포트, 기본 8868)
const {chromium}=require('playwright');const mob=process.argv[2]==='m',pick=process.argv[3]&&process.argv[3].split(',').map(Number);
const C=[['혼자·섬',{}],['혼자·소금장터 바로',{map:'town',w:120}],['혼자·소금장터 1.5초 뒤',{map:'town',w:1500}],['결투1 마당 바로',{m:3,w:120}],['결투1 마당 0.5초 뒤',{m:3,w:500}],['결투1 마당 3초 뒤',{m:3,w:3000}],['결투1 옥상',{m:3,d:'roof',w:600}],['결투2 목욕탕',{m:4,d:'bath',w:600}],['결투 골랐다가 혼자로',{m:3,back:0,w:700}],['듀오·소금장터',{m:1,map:'town',w:600}],['4대4',{m:2,w:600}],['파일 못 받음 → 다시',{m:3,w:900,block:1}]];
(async()=>{const b=await chromium.launch();let bad=0;
for(let i=0;i<C.length;i++){if(pick&&!pick.includes(i))continue;const [n,o]=C[i];
const c=await b.newContext(mob?{viewport:{width:640,height:300},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 15; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'}:{viewport:{width:960,height:540}});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push('PE '+x.message.slice(0,140)));let blk=!!o.block;
if(blk)await p.route(/island-(town|arena)\.js/,r=>blk?r.abort():r.continue());
const T=Date.now();await p.goto(`http://localhost:${process.env.PT||8868}/duel-app/island.html`,{timeout:120000});await p.waitForSelector('#btn-start:not([disabled])',{timeout:200000});
await p.waitForFunction(()=>window.__isleCore&&(__isleCore.st()||__isleCore.dev().lean),null,{timeout:120000,polling:200}).catch(()=>{});
const J=(f,a)=>p.evaluate(f,a);
if(o.m!=null)await J(k=>document.querySelectorAll('#mode-seg button')[k].click(),o.m);
const cyc=(id,v)=>J(async([id,v,key])=>{const B=document.getElementById(id);for(let k=0;k<8&&localStorage.getItem(key)!==v;k++){B.click();await new Promise(r=>setTimeout(r,30));}},[id,v,id==='map-btn'?'isleMap':'isleDuelMap']);
if(o.map)await cyc('map-btn',o.map);if(o.d)await cyc('dmap-btn',o.d);
if(o.back!=null){await p.waitForTimeout(500);await J(k=>document.querySelectorAll('#mode-seg button')[k].click(),o.back);}
await p.waitForTimeout(o.w||300);await J(()=>{document.getElementById('btn-start').click()});
if(o.block){await p.waitForFunction(()=>!document.getElementById('start').classList.contains('hidden'),null,{timeout:60000,polling:200}).then(()=>console.log('   첫 화면으로 돌아옴:',1)).catch(()=>e.push('갇힘'));blk=false;await p.waitForTimeout(300);await J(()=>{document.getElementById('btn-start').click()});}
const ok=await p.waitForFunction(()=>{const s=window.__isleCore&&__isleCore.st();return s&&document.getElementById('start').classList.contains('hidden')&&(s.time>0.3||(s.duel&&s.duel.rt+(3-s.duel.t)>0.2))},null,{timeout:150000,polling:300}).then(()=>1,()=>0);
const s=await J(()=>{const s=__isleCore.st();return s?[s.mode,s.map||s._dmap||'섬'].join(' '):'판 없음'});if(!ok||e.length&&!o.block)bad++;
console.log(ok&&(o.block||!e.length)?'OK  ':'실패',n,'→',s,((Date.now()-T)/1000|0)+'초',e.slice(0,3).join(' | '));await c.close();}
console.log('실패 수',bad);await b.close();})();
