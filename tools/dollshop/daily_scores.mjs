import {runAll,med,avg,q,group} from './run.mjs';
const N=+process.argv[2]||40, mod=JSON.parse(process.argv[3]||'{}'), jobs=[];
const X={};
for(const k of['first','novice','mid','pro'])for(const g of[3,5,8,12,20])X[k+' '+g+'개씩']=[k,{greed:g}];
for(const g of[1,3,6,12,99]){X['안멈춤 달리기 '+g+'개씩']=['first',{noStop:1,runAll:1,_:1,greed:g}];X['안멈춤 걷기 '+g+'개씩']=['first',{noStop:1,walk:1,_:1,greed:g}];X['피해 달리기 '+g+'개씩']=['pro',{noStop:1,runAll:1,greed:g}];}
for(const k in X)for(let s=1;s<=N;s++)jobs.push({key:k,kind:X[k][0],n:0,seed:20270000+s*13,opt:X[k][1],mod,abs:1});
const R=await runAll(jobs),G=group(R,r=>r.key);
for(const k in X){const a=G[k];console.log(k.padEnd(22),'중앙',String(med(a.map(r=>r.score))).padStart(5),'평균',String(Math.round(avg(a.map(r=>r.score)))).padStart(5),'90%',String(q(a.map(r=>r.score),.9)).padStart(5),'최고',String(Math.max(...a.map(r=>r.score))).padStart(5),'들킴',avg(a.map(r=>r.caught)).toFixed(1),'3번끝',(avg(a.map(r=>+(r.caught>=3)))*100).toFixed(0)+'%','넣음',med(a.map(r=>r.deliv)),'얼음',avg(a.map(r=>r.perfect)).toFixed(1),'초',med(a.map(r=>r.t)).toFixed(0));}
