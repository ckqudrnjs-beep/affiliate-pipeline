// 에잇섬 판 계산만 많이 돌리기: node tools/isle_sim_soak.js <seed0> <판수> <기록.json> [한 판 seed] [조합 번호] — 판 계산만, 사람 입력은 무작위(혼돈)·봇 대역·안 죽는 사람. 가장 긴 걸음·예외·NaN·늘어나는 배열·안 끝나는 판
const D=require('path').resolve(__dirname,'..')+'/playground/static/duel-app/';global.window=global;const fs=require('fs');
for(const f of ['island-town.js','island-arena.js','island-sim.js'])try{require(D+f)}catch(e){if(f.includes('sim'))throw e}
const S=global.ISLE_SIM,{performance:P}=require('perf_hooks');
const s0=+process.argv[2],N=+process.argv[3],LOG=process.argv[4],one=process.argv[5];
const COMBO=[];for(const mode of ['ffa','duo','squad4'])for(const map of ['','town'])for(const rule of ['','tide','snipe'])COMBO.push({mode,map,rule});
for(const mode of ['duel1','duel2'])for(const dmap of ['square','roof','bath'])for(const k of [0,1])COMBO.push({mode,dmap});
const agg={},errs={},sizes={},slow=[];let nan=0,noend=0,games=0,steps=0;
function walk(o,p,d,seen,num){if(!o||typeof o!=='object'||d>5||seen.has(o))return;seen.add(o);
 if(Array.isArray(o)||o instanceof Map||o instanceof Set){const n=o.size??o.length;if(n>8&&!(sizes[p]>=n))sizes[p]=n;if(Array.isArray(o))for(let i=0;i<Math.min(o.length,64);i++)walk(o[i],p+'[]',d+1,seen,num);return}
 for(const k in o){if(k==='world'||k[0]==='_'&&d>1)continue;const v=o[k];if(typeof v==='number'){if(Number.isNaN(v)||(!isFinite(v)))num[p+'.'+k]=v}else walk(v,p+'.'+k,d+1,seen,num)}}
const nums={};
for(let g=0;g<N;g++){const sd=one?+one:(s0*100003+g*7919+11)>>>0,c=COMBO[one?+process.argv[6]:(s0*7+g)%COMBO.length];let q=sd*31+17;const R=()=>{q=(q*1664525+1013904223)%4294967296;return q/4294967296};
 const role=['chaos','bot','immortal','chaos','mix'][g%5],easy=R()<.25,touch=R()<.4;let st,phase='만들기',n=0;
 const key=c.mode+'/'+(c.dmap||c.map||'섬')+(c.rule?'/'+c.rule:'');fs.writeFileSync(LOG+'.cur',JSON.stringify({sd,combo:COMBO.indexOf(c),key,role,g}));
 const A=agg[key]||(agg[key]={n:0,mx:0,mk:0,mean:0,end:0,secs:0});
 try{let t=P.now();st=S.createMatch(sd,{botsOn:true,...c,touch:[touch?1:0],loadout:[['rifle.pistol','shotgun.revolver','sniper.pistol','smg.revolver'][R()*4|0]]});A.mk=Math.max(A.mk,P.now()-t);if(easy)st.easy=true;
  const p=st.fighters[0],ai=S._newAI(S.rng(sd+5));let I=S.blankInput(),next=0,mx=0,at=0,sum=0;const max=60*(c.dmap?900:700);phase='걸음';
  while(!st.over&&n<max){
   if(role==='bot'||(role==='mix'&&R()<.985)){if(p.alive){p.ai=ai;p.isBot=true;try{S._botThink(st,p,1/60)}finally{p.isBot=false;p.ai=null}}}
   else{if(n>=next){next=n+2+(R()*40|0);I=S.blankInput();I.mx=R()*2-1;I.mz=R()<.6?1:R()*2-1;I.yaw=(R()*2-1)*(R()<.02?1e4:7);I.pitch=(R()*2-1)*1.55;for(const k of ['fire','ads','jump','crouch','sprint','walk','reload','use','heal','throw','smoke','revive','enter','hand'])I[k]=R()<({enter:.15,throw:.15,smoke:.12,hand:.04,use:.4,fire:.4}[k]||.25);I.lean=R()<.3?(R()<.5?-1:1):0;I.cook=R()<.3?R()*6:0;I.slot=R()<.3?(R()*6|0):-1;
     if(!c.dmap&&p.alive&&p.veh<0&&R()<.02){const v=st.vehicles.length?st.vehicles[R()*st.vehicles.length|0]:null,o=v&&R()<.7?v:st.pickups[R()*st.pickups.length|0];if(o){p.x=o.x+R()*3-1.5;p.z=o.z+R()*3-1.5;p.y=(S.groundAt(st.world,p.x,p.z,(o.y||0)+3)||0)+(R()<.1?6:0)}}
     if(R()<.3){p.frags=3;p.smokes=3}}
    Object.assign(p.input,I)}
   if(role==='immortal'&&p.alive&&p.hp<60&&st.time<260)p.hp=100;
   t=P.now();S.step(st,1/60);const d=P.now()-t;sum+=d;
   if(n>30&&d>mx){mx=d;at=n/60}
   if(d>40)slow.push([d|0,key,sd,COMBO.indexOf(c),role,(n/60).toFixed(1)]);
   if(role!=='bot')for(const k of ['jump','use','reload','heal','throw','smoke','enter'])if(R()<.8)I[k]=false;
   n++;if(n%7===0){if(!(sizes['.events']>=st.events.length))sizes['.events']=st.events.length;st.events.length=0}
   if(n%120===0)for(const f of st.fighters)if(!isFinite(f.x+f.y+f.z+f.hp+f.vx+f.vy+f.vz+f.yaw)||Math.abs(f.y)>400||Math.abs(f.x)>1000){nan++;slow.push([9999,'NaN '+key,sd,COMBO.indexOf(c),role,(n/60).toFixed(1),f.id])}
   if(n%1200===0)walk(st,'',0,new Set(),nums)}
  if(st._botErr){const k='봇 판단 오류';errs[k]=errs[k]||[0,sd,COMBO.indexOf(c),role,n];errs[k][0]+=st._botErr}
  phase='끝뒤';const over=st.over;for(let k=0;k<120;k++)S.step(st,1/60);
  A.n++;A.mean+=sum/n;A.secs+=n/60;if(mx>A.mx){A.mx=mx;A.at=[sd,at.toFixed(1),role]}if(over)A.end++;else{noend++;slow.push([8888,'안끝남 '+key,sd,COMBO.indexOf(c),role,(n/60)|0])}
  games++;steps+=n;
 }catch(e){const k=phase+' '+e.stack.split('\n').slice(0,4).join(' | ').replace(/\/tmp\/[^ ]*\//g,'').slice(0,300);errs[k]=errs[k]||[0,sd,COMBO.indexOf(c),role,n];errs[k][0]++}
 if(g%20===19||g===N-1){slow.sort((a,b)=>b[0]-a[0]);slow.length=Math.min(slow.length,40);const o={games,steps,nan,noend,errs,slow,nums,sizes,agg:Object.fromEntries(Object.entries(agg).map(([k,a])=>[k,{판:a.n,끝남:a.end,최장ms:+a.mx.toFixed(1),자리:a.at,평균ms:+(a.mean/a.n).toFixed(3),만들기ms:a.mk|0,평균초:(a.secs/a.n)|0}]))};fs.writeFileSync(LOG,JSON.stringify(o,null,1))}
}
