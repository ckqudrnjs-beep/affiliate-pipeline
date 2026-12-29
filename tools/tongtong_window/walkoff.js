// 블록에서 걸어 내려온 뒤(점프 안 함) 땅에서 다시 뛰어 살 수 있는 틈을 잰다.
// 쓰기: node walkoff.js <game.js> <시작 날짜 YYYY-MM-DD> <며칠> [끝 m]
const fs=require('fs');const SEEDED="function seeded(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return function(){h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}}";
const src=fs.readFileSync(process.argv[2],'utf8').split('\n'),s0=src.findIndex(l=>l.startsWith('const VX=')),e0=src.findIndex(l=>l.startsWith('function ensure'));
const day0=Date.parse(process.argv[3]+'T00:00:00Z'),N=+process.argv[4],END=+(process.argv[5]||1500),S={};
for(let d=0;d<N;d++){const k=new Date(day0+d*864e5).toISOString().slice(0,10),g=new Function('KST',SEEDED+src.slice(s0,e0+1).join('\n')+';return{sim,B,ensure,DX,kAt,clone}')(k);
 for(let q=0;q<400&&g.B.length<END+60;q++)g.ensure(END+60);
 const seen=new Set();for(let t=24;t<END;t++)for(const o of g.B[t]||[]){if(o.k!==0||o.y+o.h<1||seen.has(o))continue;seen.add(o);
  const top=o.y+o.h,w={i:Math.round((o.x+o.w-0.2)/g.DX),y:top,vy:0,g:true};let ok=true,off=false,c=0;
  while(ok&&c++<200){ok=g.sim(w,false,0);if(!w.g)off=true;else if(off)break}
  if(!ok||!w.g||w.y>0.01||w.pad)continue; // 가시·구덩이로 바로 떨어지면 눈에 보이는 위험이라 뺌
  // 가만히 달리면 부딪히는 곳까지, 매 순간 뛰어 보기
  let n=0,r=0;const v=g.clone(w);while(r++<120){const j=g.clone(v);let a=g.sim(j,true,0),z=0;while(a&&!j.g&&z++<400)a=g.sim(j,false,0);if(a)n++;if(!g.sim(v,false,0))break}
  if(r>=120)continue; // 앞이 비어 있음
  const ms=n/120/g.kAt(o.x)*1000,H=S[top]||(S[top]={n:0,dead:0,tight:0,min:1e9,ex:[]});H.n++;if(n===0){H.dead++;H.ex.push(k+' '+(o.x+o.w)+'m')}else if(ms<100)H.tight++;H.min=Math.min(H.min,ms)}}
for(const h in S)console.log(`높이 ${h}: 내려오는 자리 ${S[h].n}, 무조건 죽음 ${S[h].dead}, 틈 0.1초 미만 ${S[h].tight}, 가장 좁은 틈 ${S[h].min.toFixed(0)}ms`,S[h].ex.slice(0,4).join(', '));
