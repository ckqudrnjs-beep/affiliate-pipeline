// 새 판이 멈춘 채 남거나 끝나도 결과가 안 나오는지(12/25). 서버: cd playground/static && python3 -m http.server <포트>
//  PT=<포트> node tools/isle_stall_check.js 2 400 1       4대4 결과가 뜨고 0.4초 만에 '다시 하기' → 둘째 판이 끝나면 결과창이 떠야 함(고치기 전: 결과창 false 로 영영 멈춤)
//  PT=<포트> node tools/isle_stall_check.js 0 3000 5 180   '다시 하기'를 다섯 번 연달아 → 둘째 판 시간이 가야 함(고치기 전: t 0, paused true)
//  값: <방식 번호> <누르기까지 ms> <누르는 수> <사이 ms>
const {chromium}=require('playwright');const M=+process.argv[2],W=+process.argv[3],K=+process.argv[4]||1,GAP=+process.argv[5]||200,PT=process.env.PT||8868;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await(await b.newContext({viewport:{width:320,height:180}})).newPage();p.setDefaultTimeout(200000);
p.on('pageerror',e=>console.log('PE',e.message.slice(0,120)));await p.route(/\/api\//,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
await p.addInitScript(()=>{let lk=null;Object.defineProperty(document,'pointerLockElement',{get:()=>lk,configurable:true});const ch=()=>document.dispatchEvent(new Event('pointerlockchange'));Element.prototype.requestPointerLock=function(){lk=this;Promise.resolve().then(ch);return Promise.resolve()};Document.prototype.exitPointerLock=function(){if(lk){lk=null;Promise.resolve().then(ch)}};Element.prototype.requestFullscreen=()=>Promise.resolve();document.hasFocus=()=>true;});
await p.goto(`http://localhost:${PT}/duel-app/island.html?q=low&rz=0`);await p.waitForSelector('#btn-start:not([disabled])');
const J=(f,a)=>p.evaluate(f,a),vis=id=>J(i=>!document.getElementById(i).classList.contains('hidden'),id);
await J(m=>document.querySelectorAll('#mode-seg button')[m].click(),M);await p.waitForTimeout(800);await J(()=>document.getElementById('btn-start').click());
const live=()=>p.waitForFunction(()=>{const s=__isleCore.st();return s&&!s.over&&s.time>1&&document.getElementById('start').classList.contains('hidden')},null,{polling:100});await live();
const kill=who=>J(who=>{const S=ISLE_SIM,st=__isleCore.st(),me=__isleCore.player();for(const f of st.fighters)if((who==='me'&&f===me)||(who==='mates'&&f!==me&&f.team===me.team)||(who==='foes'&&f.team!==me.team)){for(let k=0;k<3&&f.alive;k++){f.armor=0;S.applyDamage(st,null,f,9999,{zone:true})}}},who);
console.log('1판',JSON.stringify(await J(()=>({mode:__isleCore.st().mode,t:__isleCore.st().time|0}))));
await kill('me');await p.waitForTimeout(6000);
if(await J(()=>!!__isleCore.st().duel))await J(()=>{const D=__isleCore.st().duel;D.score[__isleCore.player().team]=3});
await kill('foes');await p.waitForFunction(()=>!document.getElementById('result').classList.contains('hidden'),null,{polling:20});
await p.waitForTimeout(W);const old=await J(()=>{window.__old=__isleCore.st();return 1});
for(let k=0;k<K;k++){await J(()=>document.getElementById('btn-again').click());if(k<K-1)await p.waitForTimeout(GAP)}
await p.waitForFunction(()=>__isleCore.st()&&__isleCore.st()!==__old&&document.getElementById('loading-go').classList.contains('hidden'),null,{polling:100});
await p.waitForTimeout(6000);const s=()=>J(()=>({t:+__isleCore.st().time.toFixed(1),paused:!!__isleCore.st().paused,over:__isleCore.st().over,결과창:!document.getElementById('result').classList.contains('hidden'),마우스잠김:!!document.pointerLockElement}));
const a=await s();await p.waitForTimeout(5000);const c=await s();console.log('2판',JSON.stringify(a),JSON.stringify(c));
await J(()=>{const D=__isleCore.st().duel;if(D)D.score[0]=D.score[1]=3});await kill('me');await kill('mates');await p.waitForTimeout(7000);if(!await J(()=>__isleCore.st().over))await kill('foes');await p.waitForTimeout(12000);console.log('2판 끝낸 뒤 15초',JSON.stringify(await s()));
await b.close()})().catch(e=>{console.log('X',e.message.slice(0,400));process.exit(1)});
