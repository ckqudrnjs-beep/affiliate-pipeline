// 판마다 어려움 재기(처음·초보 봇만, 씨앗 많이): 통과%·별·들킴·초
import {runAll,med,avg,group} from './run.mjs';
const N=+process.argv[2]||40, ns=(process.argv[3]||'').split(',').filter(Boolean).map(Number);
const L=ns.length?ns:Array.from({length:40},(_,i)=>i+1);
const jobs=[];for(const k of['first','novice'])for(const n of L)for(let s=1;s<=N;s++)jobs.push({key:k,kind:k,opt:{maxT:200},n,seed:s*37+k.length,abs:1});
const R=await runAll(jobs),G=group(R,r=>r.key+'/'+r.n);
for(const n of L){const f=G['first/'+n],v=G['novice/'+n];const pc=a=>Math.round(avg(a.map(r=>r.win))*100);
 const hard=(avg(f.map(r=>r.caught))+avg(v.map(r=>r.caught)))/2+ (1-avg(f.map(r=>r.win)))*2;
 console.log(String(n).padStart(2),'first',String(pc(f)).padStart(3)+'%','별',avg(f.map(r=>r.stars)).toFixed(2),'들킴',avg(f.map(r=>r.caught)).toFixed(2),'초',med(f.map(r=>r.t)).toFixed(0).padStart(3),'| novice',String(pc(v)).padStart(3)+'%','별',avg(v.map(r=>r.stars)).toFixed(2),'들킴',avg(v.map(r=>r.caught)).toFixed(2),'| 어려움',hard.toFixed(2));}
