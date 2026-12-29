const mk=require('./h.js');const days=+process.argv[3],maxX=+process.argv[4],thr=+process.argv[5];const cnt={};let tot=0;
for(let d=0;d<days;d++){const dt=new Date(Date.UTC(2026,11,25+d)).toISOString().slice(0,10);const g=mk(dt);const r=g.walk(maxX);tot+=r.W.length;
 for(const w of r.W){if(w.sec>=thr)continue;let lab='other';const xs=[];for(let t=Math.floor(w.x);t<w.x+4;t++)for(const o of g.B[t]||[]){if(o.k===1&&o.x>=w.x-0.5)xs.push(o.x)}
  const sp=[...new Set(xs)];if(sp.length){lab='spike'+sp.length}else{for(let t=Math.floor(w.x);t<w.x+3;t++)for(const o of g.B[t]||[])if(o.k===0&&o.y>=0)lab='block';}
  cnt[lab]=(cnt[lab]||0)+1}}
console.log(process.argv[2].slice(-10),'decisions',tot,JSON.stringify(cnt));
