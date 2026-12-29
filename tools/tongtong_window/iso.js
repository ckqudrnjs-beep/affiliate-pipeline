// isolated N-spike window on flat ground, in seconds at 130 and 172 BPM
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8').split('\n');
const s=src.findIndex(l=>l.startsWith('const VX=')),e=src.findIndex(l=>l.startsWith('function ensure'));
const f=new Function('KST',src.slice(s,e+1).join('\n')+`
const out={};for(const [n,xs] of [['1',[50]],['2',[50,51]],['3',null]]){B.length=0;put(solid(0,-6,100,6));
 if(xs)xs.forEach(x=>put({k:1,x,y:0}));else{const o=[];PIECES.find(p=>p.d===3).f(50,o,()=>0,[]);o.forEach(put)}
 let c=0;for(let i=Math.round(40/DX);i<56/DX;i++){const w={i,y:0,vy:0,g:true};let alive=true;{const q={i:Math.round(40/DX),y:0,vy:0,g:true};while(q.i<i&&alive)alive=sim(q,false,0)}
  if(!alive)break;let ok=sim(w,true,0);while(ok&&!w.g)ok=sim(w,false,0);while(ok&&w.i*DX<58)ok=sim(w,false,0);if(ok)c++}
 out[n]=[130,172].map(b=>+(c*STEP/(b/120)).toFixed(3))}return out`);
console.log(process.argv[2].split('/').pop(),JSON.stringify(f('x')));
