// 결투장 봇 움직임: node tools/isle_duel_ways.js <저장소 폴더> <square|roof|bath> <duel1|duel2> <판수> — 2초 넘게 제자리 비율·길 쓰임·멈칫 자리
const [,,DIR,map,mode,N]=process.argv;global.window=global;for(const f of ['island-sim.js'])require(DIR+'/playground/static/duel-app/'+f);const S=global.ISLE_SIM;
let tot=0,idle=0,idleHunt=0,totHunt=0,jam=0;const spots={},cross={},occ={},dur=[],reason={},win=[0,0,0],sideWin=[0,0];let rounds=0,seeT=[],first=[];
const lane=(z)=>map==='bath'?(z<-11.8?'북':z<9.5?'가운데':'남'):map==='roof'?(z<-4.3?'북':z<=4.3?'가운데':'남'):(z<-23?'북':z<-7?'가운데':'남');
for(let g=0;g<+N;g++){const st=S.createMatch(g*7919+5,{mode,dmap:map});const p=st.fighters[0];const ai=S._newAI(S.rng(g+9));p.ai=ai;
 // 0번도 봇: 결투 준비 값
 let H=st.fighters.map(()=>[]),lr=0,X=st.fighters.map(()=>null),seen=false,n=0;p.isBot=true;
 while(!st.over&&n<60*900){S.step(st,1/60);n++;st.events.length=0;const d=st.duel;
  if(d.round!==lr){lr=d.round;H=st.fighters.map(()=>[]);X=st.fighters.map(f=>f.x);seen=false}
  if(d.stage==='end'&&!d._c){d._c=1;rounds++;const r=d.rounds[d.rounds.length-1];dur.push(r.dur);reason[r.reason]=(reason[r.reason]||0)+1;if(r.winSide>=0)sideWin[r.winSide]++;}
  if(d.stage!=='end')d._c=0;
  if(d.stage!=='fight')continue;
  if(!seen&&st.fighters.some(f=>f.alive&&f.ai&&f.ai.target!=null)){seen=true;first.push(d.rt)}
  st.fighters.forEach((f,i)=>{if(!f.alive)return;const x0=X[i];if(x0!=null&&x0*f.x<0){const k=lane(f.z);if(d.rt<25)cross[k]=(cross[k]||0)+1}X[i]=f.x;
   if(n%12)return;const k=Math.round(f.x/3)+','+Math.round(f.z/3);occ[k]=(occ[k]||0)+1;const h=H[i];h.push([f.x,f.z]);if(h.length>10)h.shift();
   const hunt=f.ai.state!=='fight';tot++;if(hunt)totHunt++;if(h.length===10){let m=0;for(const q of h)m=Math.max(m,Math.hypot(q[0]-f.x,q[1]-f.z));if(m<0.6){idle++;if(hunt){idleHunt++;const s=Math.round(f.x)+','+Math.round(f.z);spots[s]=(spots[s]||0)+1}}}
  });}
 }
const O=Object.values(occ),sum=O.reduce((a,b)=>a+b,0);let ent=0;for(const v of O)ent-=v/sum*Math.log2(v/sum);const cs=Object.values(cross).reduce((a,b)=>a+b,0)||1;dur.sort((a,b)=>a-b);first.sort((a,b)=>a-b);
const mid=map==='square'?-15:0,ctr=Object.entries(occ).reduce((a,[k,v])=>{const [x,z]=k.split(',').map(c=>c*3);return a+(Math.hypot(x,z-mid)<9?v:0)},0)/sum;
console.log(map,mode,'라운드',rounds,'| 2초 제자리 전체',(idle/tot*100).toFixed(2)+'%','찾는 중',(idleHunt/totHunt*100).toFixed(2)+'%','| 가로지른 길',Object.entries(cross).map(([k,v])=>k+(v/cs*100|0)+'%').join(' '),'('+cs+')','| 밟은 칸',O.length,'고르기',ent.toFixed(2),'가운데9m',(ctr*100|0)+'%','| 라운드 길이 중앙',dur[dur.length>>1],'첫 만남',first[first.length>>1]?.toFixed(1),JSON.stringify(reason),'편 승',sideWin.join(':'));
console.log('  멈칫 자리',Object.entries(spots).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>k+'×'+v).join('  '));
