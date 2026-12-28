import {play} from './bot_human.mjs';import {fork} from 'child_process';import {writeFileSync} from 'fs';import {CFG} from './sim.mjs';
// jobs: [{key,kind,n,seed,opt,mod,k}]
const C0={...CFG};
export async function runAll(jobs,W=4){const parts=Array.from({length:W},()=>[]);jobs.forEach((j,i)=>parts[i%W].push(j));
 const out=await Promise.all(parts.map(p=>new Promise((res)=>{const c=fork(new URL('./run.mjs',import.meta.url).pathname,['w']);c.on('message',m=>{res(m);c.kill();});c.send(p);})));return out.flat();}
if(process.argv[2]==='w'&&process.send){process.on('message',p=>{process.send(p.map(j=>{Object.assign(CFG,C0);for(const k in j.mod||{})CFG[k]=j.mod[k]*(k==='carryFree'||j.abs?1:C0[k]);const r=play(j.kind,j.n,j.seed,j.opt||{});return{key:j.key,n:j.n,kind:j.kind,...r};}));});}
export const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)*.5)]:null;},q=(a,p)=>{a=[...a].sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:null;},avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
export const group=(R,f)=>{const m={};for(const r of R)(m[f(r)]||(m[f(r)]=[])).push(r);return m;};
