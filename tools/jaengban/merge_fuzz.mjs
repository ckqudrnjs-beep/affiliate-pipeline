// 맵 기록 합치기 비교: 서버(profile.js)·사이트(build.py)·게임(keep.js)이 같은 답을 내나. 저장소 맨 위에서 node tools/jaengban/merge_fuzz.mjs
import { execFileSync } from 'node:child_process';
const R=new URL('../../playground/',import.meta.url).href;const m=await import(R+'functions/api/profile.js'),k=await import(R+'static/jaengban-app/keep.js');
globalThis.window=globalThis;const st={};globalThis.localStorage={getItem:x=>x in st?st[x]:null,setItem(x,v){st[x]=String(v)},removeItem(x){delete st[x]}};
globalThis.addEventListener=()=>{};globalThis.dispatchEvent=()=>{};globalThis.document={addEventListener(){},getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[]};globalThis.location={pathname:'/'};
(0,eval)(execFileSync('python3',['-c','import sys;sys.path.insert(0,sys.argv[1]);import build;sys.stdout.write(build.PROFILE_JS)',new URL('../../playground',import.meta.url).pathname],{encoding:'utf8',maxBuffer:1e8}));const P=globalThis.Profile;
let s=12345;const r=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff,ri=n=>Math.floor(r()*n),r4=v=>Math.round(v*1e4)/1e4;
const ids=['jang','ice','roof','dark','gyul','sea','box','eight','fire','jar'];
const good=()=>{const c={},dy={};for(const i of ids)if(r()<.6){const n=1+ri(200);c[i]=r()<.9?[n,r4(50+r()*40),r4(20),r4(20.5),r4(21)]:[n,0]}for(let d=0;d<50;d++)if(r()<.5)dy[20780+d]=[ids[(20780+d)%10],r4(55+r()*20)];const x={v:1,c,top:ri(6)-1,dash:ri(2)};if(Object.keys(dy).length){x.dy=dy;x.st=ri(80)}return m.cleanJb(x)};
const cn=x=>{if(!x||typeof x!=='object'||Array.isArray(x))return JSON.stringify(x);return '{'+Object.keys(x).sort().map(q=>q+':'+cn(x[q])).join()+'}'};
let bad={sv:0,comm:0,assoc:0,idem:0,worse:0,game:0},ex={};const note=(q,...a)=>{bad[q]++;ex[q]??=a.map(cn)};
const fold=(a,b)=>{const D={c:{},last:0,dash:0,top:-1,dy:{},st:0};for(const i of ids)D.c[i]={n:0,rec:0,laps:[]};k.pull(D,a);k.pull(D,b);return m.cleanJb(k.pack(D))};
for(let i=0;i<3000;i++){const a=good(),b=good(),c=good();const S=m.mergeJb(a,b),J=P.mergeJb(a,b);if(cn(S)!==cn(J))note('sv',a,b,S,J);if(cn(S)!==cn(m.mergeJb(b,a)))note('comm',a,b,S,m.mergeJb(b,a));
 if(cn(m.mergeJb(S,c))!==cn(m.mergeJb(a,m.mergeJb(b,c))))note('assoc',m.mergeJb(S,c),m.mergeJb(a,m.mergeJb(b,c)));if(cn(m.mergeJb(S,a))!==cn(S))note('idem',S);
 if(a&&b)for(const x of[a,b])for(const id in x.c){const q=S.c[id];if(q[0]<x.c[id][0]||(x.c[id][1]&&q[1]>x.c[id][1]))note('worse',a,b,S)}
 const G=fold(a,b);if(cn(G)!==cn(S))note('game',a,b,G,S)}
console.log('정상 3000쌍',bad);for(const q in ex)console.log(q,ex[q].map(x=>x.slice(0,700)).join('\n  '));
// 이상한 값: 사이트/서버/게임이 던지지 않고, 서버를 거치면 같은 답인가
const J=[null,undefined,1,'x',[],{},NaN,-1,0,1e9,'60',[1],['jang',60],{a:1},true,Infinity,60.5,-5];const j=()=>J[ri(J.length)];
const odd=()=>{const c={},dy={};for(const i of [...ids,'__x','UP','toolongname','constructor'])if(r()<.4)c[i]=r()<.4?j():[r()<.6?ri(9):j(),r()<.6?r4(50+r()*40):j(),r()<.5?20:j()];for(let d=0;d<6;d++)dy[r()<.7?20800+ri(20):['x','9999','100000','__proto__'][ri(4)]]=r()<.5?[ids[ri(10)],60+r()]:j();return r()<.1?j():{v:1,c:r()<.9?c:j(),top:r()<.5?ri(5):j(),dash:j(),dy:r()<.8?dy:j(),st:r()<.5?ri(50):j()}};
let thr={sv:0,site:0,game:0},diff=0,dx=[],poison=0;for(let i=0;i<5000;i++){const a=odd(),b=odd(),g=good();let S,T;try{S=m.mergeJb(a,b)}catch(e){thr.sv++}try{T=P.mergeJb(a,b)}catch(e){thr.site++;ex.thr??=[e.stack.slice(0,200),cn(a),cn(b)]}
 let c1;try{c1=m.cleanJb(T)}catch(e){}if(cn(c1)!==cn(S)){diff++;if(dx.length<3)dx.push([a,b,S,c1].map(cn).join('\n   '))}
 // 좋은 기록 g + 깨진 이 기기 a: 사이트 합치기 뒤 g의 기록이 살아 있나
 if(g){const M=m.cleanJb(P.mergeJb(a,g)),M2=m.cleanJb(P.mergeJb(g,a));for(const id in g.c)if(g.c[id][1])for(const x of[M,M2])if(!x||!x.c[id]||!x.c[id][1]||x.c[id][1]>g.c[id][1]){poison++;ex.poison??=[a,g,M,M2].map(cn);}}
 try{const D={c:{},last:0,dash:0,top:-1,dy:{},st:0};for(const i of ids)D.c[i]={n:0,rec:0,laps:[]};k.pull(D,a);k.pack(D)}catch(e){thr.game++;ex.g??=[e.message,cn(a)]}}
console.log('이상한 5000쌍 던짐',thr,'다름',diff,'좋은 기록이 깨진 값에 밀림',poison);console.log(dx.join('\n---\n').slice(0,2500));for(const q of['thr','poison','g'])if(ex[q])console.log(q,ex[q].map(x=>String(x).slice(0,900)).join('\n  '));
// 크기
const full={v:1,c:Object.fromEntries(ids.map(i=>[i,[123,65.1234,21.1234,21.1234,21.1234]])),top:4,dash:1,dy:Object.fromEntries(Array.from({length:40},(_,d)=>[20800+d,[ids[(20800+d)%10],65.1234]])),st:40};console.log('jb 최대 크기',JSON.stringify(full).length);
const own=Object.fromEntries(Array.from({length:306},(_,i)=>['a:item'+String(i).padStart(4,'0'),1]));const plots=Array.from({length:18},()=>({s:1,c:'a'}));const tbs=n=>{const o={v:2,day:9,plots,inv:{},coins:3,scene:'field',pick:{},rel:{},cook:{},seat:{},memo:[],due:[],gid:'g1',pad:''};o.pad='x'.repeat(Math.max(0,n-JSON.stringify(o).length));return {v:2,p:9001,t:1,s:JSON.stringify(o)}};
for(const n of[2000,3000,4000,6000]){const b={coins:5,own,tb:tbs(n)},A=m.clean(b),B=m.clean({...b,jb:full});console.log('가진 것',Object.keys(own).length,'텃밭',n,'| jb 없이 크기',JSON.stringify(A).length,'tb',!!A.tb,'| jb 함께 tb',!!(B&&B.tb),'jb',!!(B&&B.jb),B&&JSON.stringify(B).length)}
