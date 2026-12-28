import { newGame, step, lit, blocked, CFG } from './sim.mjs';
const dt = 1/60;
export const SK = {
  first:{grab:.8,d:.35,j:.12,lapse:.28,lapT:[.3,.8],pad:.12,rp:.3,run:.5,avoid:0,ahead:0,warn:0,greedD:4,err:.25},
  novice:{grab:.93,d:.28,j:.08,lapse:.15,lapT:[.25,.6],pad:.25,rp:.6,run:.3,avoid:3,ahead:0,warn:0,greedD:5,err:.15},
  mid:{grab:1,watch:1,d:.22,j:.05,lapse:.07,lapT:[.2,.5],pad:.38,rp:1,run:1,avoid:6,ahead:1,warn:1,greedD:6,err:.08},
  pro:{grab:1,watch:1,d:.15,j:.03,lapse:.02,lapT:[.15,.3],pad:.5,rp:1.2,run:1,avoid:10,ahead:1,warn:1,greedD:8,err:.04},
};
function mkGrid(g){const c=.5,nx=Math.ceil((g.x1-g.x0)/c),nz=Math.ceil((g.z1-g.z0)/c),ok=new Uint8Array(nx*nz);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=g.x0+(i+.5)*c,z=g.z0+(j+.5)*c;ok[i+j*nx]=g.blocks.some(b=>Math.abs(x-b.x)<b.w/2+.34&&Math.abs(z-b.z)<b.d/2+.34)?0:1;}
 return{c,nx,nz,ok,cost:new Float32Array(nx*nz),dist:new Float32Array(nx*nz),prev:new Int32Array(nx*nz)};}
const NB=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41],[1,-1,1.41],[-1,1,1.41],[-1,-1,1.41]];
function near(G,g,x,z){let i=Math.max(0,Math.min(G.nx-1,Math.floor((x-g.x0)/G.c))),j=Math.max(0,Math.min(G.nz-1,Math.floor((z-g.z0)/G.c)));let u=i+j*G.nx;if(G.ok[u])return u;let b=u,bd=1e9;for(let a=-3;a<=3;a++)for(let e=-3;e<=3;e++){const p=i+a,q=j+e;if(p<0||q<0||p>=G.nx||q>=G.nz)continue;const v=p+q*G.nx;if(!G.ok[v])continue;const X=g.x0+(p+.5)*G.c-x,Z=g.z0+(q+.5)*G.c-z,d=X*X+Z*Z;if(d<bd){bd=d;b=v;}}return b;}
function plan(g,G,Ls,ax,az,bx,bz,w){ // 목표에서 거꾸로 다익스트라(양동이 큐)
 const {nx,nz,ok,cost,dist,prev,c}=G; cost.fill(0); if(w)for(const L of Ls){if(!L.on)continue;const R=L.range+.6,i0=Math.max(0,Math.floor((L.x-R-g.x0)/c)),i1=Math.min(nx-1,Math.ceil((L.x+R-g.x0)/c)),j0=Math.max(0,Math.floor((L.z-R-g.z0)/c)),j1=Math.min(nz-1,Math.ceil((L.z+R-g.z0)/c));const LL={...L,range:R,half:L.half+.15};for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const u=i+j*nx;if(ok[u]&&!cost[u]&&lit(g,LL,g.x0+(i+.5)*c,g.z0+(j+.5)*c))cost[u]=w;}}
 dist.fill(1e9);prev.fill(-1);const s=near(G,g,ax,az),t=near(G,g,bx,bz);dist[t]=0;prev[t]=t;const B=[[t]];let k=0;
 for(;k<B.length;k++){const q=B[k];if(!q)continue;for(let h=0;h<q.length;h++){const u=q[h];if(Math.floor(dist[u]*2)!==k)continue;if(u===s){k=1e9;break;}const ui=u%nx,uj=(u/nx)|0;for(const[di,dj,l]of NB){const vi=ui+di,vj=uj+dj;if(vi<0||vj<0||vi>=nx||vj>=nz)continue;const v=vi+vj*nx;if(!ok[v]||di&&dj&&(!ok[ui+di+uj*nx]||!ok[ui+(uj+dj)*nx]))continue;const nd=dist[u]+l*(1+cost[v]);if(nd<dist[v]-1e-4){dist[v]=nd;prev[v]=u;const b=Math.floor(nd*2);(B[b]||(B[b]=[])).push(v);}}}if(k>=1e9)break;}
 if(prev[s]<0||s===t)return[bx-ax,bz-az];let u=s;for(let q=0;q<2&&u!==t;q++)u=prev[u];return[g.x0+(u%nx+.5)*c-ax,g.z0+(((u/nx)|0)+.5)*c-az];}
// opt: kind, S(over), greed(오늘의 가게 한 번에), noStop, walk, noGuard, allin(초), camp(반경), goalHalf, pol(한 판 모드에서 언제 나갈지), look(욕심 사탕 앞에서 주인이 이 거리 안에 보이면 기다림)
export function play(kind,n,seed,opt={}){
 const g=opt.g0||newGame(n,seed),S={...SK[kind],...opt.S},G=mkGrid(g);let rs=(seed*7919+n*104729+kind.length*31+17)>>>0;const r=()=>{rs=(rs+0x6D2B79F5)|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 if(opt.noGuard){g.guards=[];g.cams=[];g.robo=null;g.lv={...g.lv,roboAt:0};}
 const hist=[];let lastGrab=-9,evi=0;const whys=[],trace=[];let hold=0,think=0,cmd={x:0,z:0},tgt=null,tT=0,delay=S.d,frozen=0,wasD=false,idle=0,maxIdle=0,run1=0,firstCaught=null,firstStar=null,carryAtCaught=[],litMove=0,lit0=0;const drops=[];let runNow=r()<S.run;
 const maxT=opt.maxT||180;
 if(opt.g0&&!opt.noStop&&!opt.noGrab&&g.guards.some(q=>q.mode==='look')&&r()<S.grab){hold=S.watch?5:1+r()*.8;think=.25+r()*.1;} /* 문이 열린 순간부터 이어서 할 때: 방금 집은 소리에 주인이 돌아보는 중이면 처음부터 손을 뗀 채로 시작(이게 없으면 이어 하기만 주인 앞에서 움직여 별 3개 확률이 낮게 나옴) */
 while(!g.over&&g.t<maxT){if(opt.stopOpen&&g.open)return g;
  const p=g.p; hist.push(g.guards.map(q=>({...q.L,w:q.mode==='warn'})).concat(g.cams.map(c=>({...c.L})),g.robo&&g.robo.on?[{...g.robo.L}]:[]));if(hist.length>90)hist.shift();
  think-=dt;tT-=dt;
  if(think<=0&&p.held<=0){think=.1;
   const Ls=hist[Math.max(0,hist.length-1-Math.round(delay*60))];
   const dg=(x,z,pad,rp)=>Ls.some(L=>lit(g,{...L,range:L.range+rp,half:L.half+pad},x,z)||S.warn&&L.w&&lit(g,{...L,dir:L.dir+Math.PI,half:.7},x,z));
   // 목표
   const greed=g.daily?(opt.greed??S.greedD):99, q70=Math.max(g.need+1,Math.ceil(g.total*.7)),need=g.door?(opt.pol==='door'?g.need:opt.pol==='one'?(g.lives<(opt.L0||3)?g.need:Math.min(g.total,opt.c0+1)):opt.pol==='adapt'?(g.lives===3?g.total:g.lives===2?q70:g.need):opt.pol==='70'?(g.items.length+p.carry>=q70?q70:g.need):opt.pol==='all'?g.total:(g.lives===1||opt.goalHalf?g.need:g.total)):0; // pol: door 문이 열리면 나감 · 70 별 둘에서 나감 · all 끝까지 전부 · (없으면) 전부를 노리다 마지막 목숨에는 문이 열리면 나감
   const back=g.daily&&(opt.allin?g.t>opt.allin:p.carry>=greed||p.carry>0&&g.t>(opt.lastT??(88-Math.hypot(p.x-g.box.x,p.z-g.box.z)*1.4/3.2)));
   if(g.door&&(p.carry>=need||!g.items.length)){tgt=g.door;}
   else if(back)tgt=g.box;
   else if(!tgt||tgt===g.door||tgt===g.box||!g.items.includes(tgt)||tT<=0){let bd=1e9;tgt=null;for(const it of g.items){if(opt.camp&&Math.hypot(it.x-g.box.x,it.z-g.box.z)>opt.camp)continue;const d=Math.hypot(it.x-p.x,it.z-p.z)+(S.avoid&&dg(it.x,it.z,.1,0)?5:0);if(d<bd){bd=d;tgt=it;}}tT=4;if(!tgt)tgt=g.box&&p.carry?g.box:null;}
   const inD=!opt.noStop&&dg(p.x,p.z,frozen>4?.05:S.pad,frozen>4?.1:S.rp);
   if(inD&&!wasD){delay=Math.max(.1,S.d+(r()*2-1)*S.j+(r()<S.lapse?S.lapT[0]+r()*(S.lapT[1]-S.lapT[0]):0));} if(!inD)delay=Math.max(.1,S.d+(r()*2-1)*S.j); wasD=inD;
   const danger=p.carry>CFG.carryFree&&S.avoid>=6&&g.sus>.45; // 많이 이고 멈춰 있으면 의심이 차니 빠져나감
   const looking=g.guards.some(q=>q.mode==='look'&&(q.lag>0||Math.hypot(q.x-p.x,q.z-p.z)<CFG.lookRange&&!blocked(g,q.x,q.z,p.x,p.z))); if(hold>0&&S.watch&&hold<4.2&&!looking)hold=0; // 주인이 나를 볼 수 있는 동안은 가만히
   if(hold>0){cmd={x:0,z:0};}
   else if(inD&&!danger){cmd={x:0,z:0};frozen+=.1;}
   else if(opt.look&&tgt&&tgt!==g.door&&p.carry>=g.need&&Math.hypot(tgt.x-p.x,tgt.z-p.z)<1.7&&(opt.w=(opt.wt===tgt?opt.w:0)+.1,opt.wt=tgt,opt.w<7)&&g.guards.some(q=>Math.hypot(q.x-tgt.x,q.z-tgt.z)<opt.look&&!blocked(g,q.x,q.z,tgt.x,tgt.z))){cmd={x:0,z:0};}
   else if(tgt){let[dx,dz]=plan(g,G,Ls,p.x,p.z,tgt.x,tgt.z,opt.noStop?(opt._?0:kind==='first'?0:12):S.avoid);const m=Math.hypot(dx,dz)||1;dx/=m;dz/=m;
     if(S.ahead&&!opt.noStop&&!danger&&frozen<4&&dg(p.x+dx*.9,p.z+dz*.9,S.pad*.6,.3)&&!dg(p.x,p.z,.05,.1)){cmd={x:0,z:0};frozen+=.1;}
     else{const e=(r()*2-1)*S.err,c=Math.cos(e),s=Math.sin(e);if(r()<.05)runNow=r()<S.run;cmd={x:dx*c-dz*s,z:dx*s+dz*c,run:opt.walk?false:opt.runAll?true:runNow};frozen=0;}}
   else {cmd={x:0,z:0};}
  }
  const L0=g.lives,c0=p.carry,s0=g.stats.delivered,k0=g.stats.caught,snap=opt.why?{sus:+g.sus.toFixed(2),pend:+p.pend.toFixed(2),entry:p.entry,litT:+p.litT.toFixed(2),v:+p.v.toFixed(1),run:p.run,cmd:(cmd.x||cmd.z)?1:0,hold:hold>0?1:0,by:p.litBy,modes:g.guards.map(q=>q.mode+(q.shine?'*':'')+(q.lag>0?'?':'')).join(','),carry:p.carry,sinceGrab:+(g.t-lastGrab).toFixed(1),still:p.still,wob:+p.wob.toFixed(3)}:null; hold-=dt; step(g,cmd,dt); if(p.carry>c0)lastGrab=g.t; if(snap&&g.stats.caught>k0)whys.push(snap); if(opt.trace){for(;evi<g.ev.length;evi++){const e=g.ev[evi];if(['hear','track','hmm','caught','candy','spotted','seen','phew','open','door'].includes(e.k))trace.push(g.t.toFixed(2)+' '+e.k+' p=('+p.x.toFixed(1)+','+p.z.toFixed(1)+') sus='+g.sus.toFixed(2)+' eff='+g.eff.toFixed(2)+' G0=('+g.guards[0].x.toFixed(1)+','+g.guards[0].z.toFixed(1)+') '+g.guards[0].mode+(g.guards[0].shine?'*':'')+' lit='+p.litBy);}}
  if(p.carry>c0&&!opt.noStop&&!opt.noGrab&&g.guards.some(q=>q.mode==='look')&&r()<S.grab){hold=S.watch?5:1+r()*.8;cmd={x:0,z:0};think=Math.max(think,.25+r()*.1);} // 바스락: 손을 뗌(반응 시간 뒤부터는 지켜봄)
  if(g.lives<L0){if(firstCaught==null)firstCaught=g.t;carryAtCaught.push(c0);tgt=null;frozen=0;}
  if(g.stats.delivered>s0)drops.push(g.stats.delivered-s0);
  if(firstStar==null&&(g.stats.perfect>0))firstStar=g.t;
  if(p.held<=0&&p.v<.1){idle+=dt;run1+=dt;maxIdle=Math.max(maxIdle,run1);}else run1=0;
  if(p.litBy&&!p.still)litMove+=dt;if(p.litBy)lit0+=dt;
 }
 const win=g.daily?1:(g.win?1:0);
 return{win,stars:g.daily?0:(g.stars||0),t:g.t,caught:g.stats.caught,firstCaught,firstPerfect:firstStar,idle:idle/g.t,maxIdle,perfect:g.stats.perfect,freeze:g.stats.freeze,combo:g.stats.maxCombo,score:g.score,deliv:g.stats.delivered,big:g.stats.bigDrop,drops,carryAtCaught,to:!g.over,why:g.why,left:p0(g),whys,trace,evs:g.ev.reduce((a,e)=>{a[e.k]=(a[e.k]||0)+1;if(e.k==='phew')a.phewAdd=(a.phewAdd||0)+e.add;if(e.k==='caught')(a.cn=a.cn||[]).push(e.n);return a;},{}),late:g.stats.late};
}
const p0=g=>g.p.carry;
