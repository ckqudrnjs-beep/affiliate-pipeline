const fs=require('fs');const SEEDED="function seeded(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return function(){h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}}";
const load=(f,k)=>{const src=fs.readFileSync(f,'utf8').split('\n');const s=src.findIndex(l=>l.startsWith('const VX=')),e=src.findIndex(l=>l.startsWith('function ensure'));return new Function('KST',SEEDED+src.slice(s,e+1).join('\n')+';return {sim,B,ensure,DX}')(k)};
let tot=0,gain=0,lost={},L=0;const days=+process.argv[2],from=+process.argv[3];
for(let d=from;d<from+days;d++){const k=new Date(Date.UTC(2026,11,25+d)).toISOString().slice(0,10),a=load(process.env.OLD,k),b=load(process.env.NEW,k);
 for(const g of [a,b])while(g.B.length<1700){const n=g.B.length;g.ensure(1e9);if(g.B.length===n)break}
const cut=(()=>{const f=g=>g.B.map(b=>(b||[]).map(o=>[o.k,Math.round(o.x),o.y,o.w||0,o.h||0].join()).sort().join("/"));const p=f(a),q=f(b);for(let t=0;t<1500;t++)if(p[t]!==q[t])return t;return 1500})();console.log(k,"same course until",cut);
 // every standable surface height at each step: jump / walk-off, survive to landing?
 const go=(g,i,y,j)=>{const w={i,y,vy:0,g:true};let ok=g.sim(w,j,0),c=0;while(ok&&!w.g&&c++<400)ok=g.sim(w,false,0);return ok&&w.g};
 for(let i=Math.round(30/a.DX);i<(cut-12)/a.DX;i++){const x=i*a.DX,ys=new Set();for(const o of a.B[Math.floor(x)]||[])if(o.k===0)ys.add(o.y+o.h);
  for(const y of ys)for(const j of [true,false]){const A=go(a,i,y,j),B=go(b,i,y,j);tot++;if(!A&&B)gain++;if(A&&!B){L++;const key=Math.floor(x)+'@'+k+(j?'J':'W');lost[key]=(lost[key]||0)+1}}}}
console.log('days',from,days,'checks',tot,'newly survivable',gain,'newly deadly',L,Object.entries(lost).slice(0,8));
