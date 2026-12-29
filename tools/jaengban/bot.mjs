// 사람 흉내 + 길 고르기. hard: 어려운 선(섬 안쪽·덤·발판·진창+부스터)을 쓰는 비율이자 뜀틀 착지 톡을 노리는 비율(ha). 뜀틀은 누구나 넘는다(hr 로 바꿀 수 있음). 톡을 노리다 실패하면 early(0.6) 확률로 공중에서 미리 눌러 쿵
import {LV as L0,seeded} from './bot_base.mjs';
export const LV={처음:{...L0.처음,hard:0,land:.05,see:.55},초보:{...L0.초보,mg:3.4,oe:.22,mq:2.6,hard:.25,land:.2,see:.8},중수:{...L0.중수,mg:4,oe:.12,mq:3,hard:.8,land:.6,see:.95},고수:{...L0.고수,mg:5.5,oe:.03,mq:4,hard:1,land:.92,see:1}};
export function human(S,T,L,rnd){
 const H=[],ks={v:0};let want=false,goal=1,l=0,r=0,dirKey=0,relT=9,tapT=-1,skip=null,now=0,hold=0,wob=0,wobT=0,n=Math.round(L.dl*60),landT=-1,cur=0,lpad=-1,padT=0,erl=0,hb=null,lw=0,rjf=0;const gs=()=>{let a=0;for(let i=0;i<6;i++)a+=rnd();return(a-3)/.707},pick={};
 const ch=(k,p)=>pick[k]??(pick[k]=rnd()<p);
 return R=>{
  const k=R.karts[0],dt=1/60;now+=dt;H.push({s:k.s,d:k.d,x:k.x,z:k.z,mh:k.mh,w:k.w,v:k.v,th:Math.abs(k.th),pk:k.peak,dr:k.drift,b:k.boost});if(H.length>n+1)H.shift();const o=H[0];
  if((wobT-=dt)<0){wobT=.5+rnd()*.8;wob=gs()*L.noise}
  const lag=L.dl*.88,s=o.s+o.v*lag,mh=o.mh+o.w*lag*.8,x=o.x+Math.sin(o.mh)*o.v*lag,z=o.z+Math.cos(o.mh)*o.v*lag;
  const look=8+o.v*.38,kk=T.k[T.at(s+look)],k2=T.k[T.at(s+look*1.9)],HW=T.wAt(s+look);
  const cl=Math.min(HW*L.line,HW-(L.mg||2.9));let off=kk?Math.sign(kk)*cl:k2?-Math.sign(k2)*HW*L.line*.5:0;const S0=((s%T.L)+T.L)%T.L,lap=k.lap;
  // 덤·발판: 어려운 선을 쓰는 사람만 노린다
  let best=1e9;for(const c of [...T.coin,...T.patch.filter(p=>p.k==='pad').map(p=>({s:p.s0+2,d:(p.d0+p.d1)/2,e:p.e,pad:p}))]){if(!S.live(R,c))continue;const g=c.s-S0;if(g<4||g>38||g>best)continue;if(!ch((c.pad?'p':'c')+c.s+'/'+c.d+'/'+lap,c.pad?(L.hp??L.hard):(L.hc??L.hard)))continue;best=g;off=c.d}
  for(const r of T.ramp){const g=r.s0-S0;if(g>-2&&g<30&&best>40&&ch('r'+r.s0+'/'+lap,(L.hr??1)))off=(r.d0+r.d1)/2}
  const dodge=(a,b,c0,m,side)=>{if(a>S0+34||b<S0+2)return;if(Math.abs(off-c0)<m){let sd=side||Math.sign(k.d-c0||1);if(Math.abs(k.d-c0)>.5&&a<S0+10)sd=Math.sign(k.d-c0);if(Math.abs(c0+sd*m)>HW-.8)sd=-sd;off=c0+sd*m}};
  for(const p of T.patch)if(S.SURF[p.k].v<1&&p.k!=='soft'&&S.live(R,p)){if(p.k==='gap'){const q=T.ramp.find(r=>r.s0<p.s0&&r.s0>p.s0-14);if(q&&S0<p.s1&&S0>q.s0-32){if(ch('r'+q.s0+'/'+lap,(L.hr??1))){best=0;off=(p.d0+p.d1)/2}else dodge(p.s0-11,p.s1,(p.d0+p.d1)/2,(p.d1-p.d0)/2+1.8)}continue}const ok=(o.b>.25||T.patch.some(q=>q.k==="pad"&&q.s1<p.s0&&q.s1>p.s0-9&&q.s0>S0-6))&&(L.hm??L.hard)>.5;if(!ok&&ch('m'+p.s0+'/'+lap,L.see))dodge(p.s0,p.s1,(p.d0+p.d1)/2,(p.d1-p.d0)/2+1)}
  let ins=0,wide=0;for(const p of T.isl){const c0=(p.d0+p.d1)/2,inn=Math.sign(T.k[T.at((p.s0+p.s1)/2)]||1),h=ch('i'+p.s0+'/'+lap,L.hi??L.hard);if(p.go){let hh=h;if(hh&&p.sf&&p.s0<S0+(p.ga||36)){const key="g"+p.s0+"/"+lap;if(pick[key]===undefined)pick[key]=o.b>.25||rnd()>L.see;hh=pick[key]} // 푹신한 틈(sf)은 부스터가 있을 때만 들어간다(못 알아보면 그냥 들어간다)
   if(p.s0<S0+(hh?p.ga||36:p.oa||36)&&p.s1>S0+2){const hf=(p.d1-p.d0)/2;if(hh){off=c0+p.go*(hf+p.gw/2);ins=1}else if(p.out){const e=c0+p.out*(hf+(L.om??p.om??2.2));if((off-e)*p.out<0)off=e;if(p.s0<S0+20)ins=1;if(p.s0>S0+4&&kk&&Math.sign(kk)===-p.out&&ch("w"+p.s0+"/"+lap,L.nd??1))wide=1}else{const sd=-p.go;if(!(R.sd0===p.s0))R.sd0=p.s0,R.sdv=Math.sign(k.d||rnd()-.5);if(R.sdv===Math.sign(c0))off=c0+sd*(hf+3)}}continue}if(p.out){let hh=h;if(hh&&p.sf&&p.s0<S0+(p.ga||36)){const key="g"+(p.gid??p.s0)+"/"+lap;if(pick[key]===undefined)pick[key]=o.b>.25||rnd()>L.see;hh=pick[key]}if(!hh&&p.s0<S0+36&&p.s1>S0+2){const e=c0+p.out*((p.d1-p.d0)/2+2.2);if((off-e)*p.out<0)off=e;if(p.s0<S0+20)ins=1}continue}if(p.in){if(p.s0<S0+36&&p.s1>S0+2){const e=c0-p.in*((p.d1-p.d0)/2+(L.mq||2.4)*.75);if((off-e)*p.in>0)off=e}continue}if(p.s0<S0+36&&p.s1>S0+2){const sd=h?inn:-inn;const wIn=HW-Math.abs(c0+sd*(p.d1-p.d0)/2);if(h&&wIn<7)ins=1;if(ins||(sd>0?off<c0+2:off>c0-2))off=c0+sd*((p.d1-p.d0)/2+(h?Math.min(3,wIn/2):3))}}
  for(const q of T.obs)if(S.live(R,q)&&!(R.down[q.i]>R.t)&&ch('o'+q.s+'/'+lap,L.see))dodge(q.s,q.s+1,q.d,q.r+1.6);
  for(const m of T.mov){if(!S.live(R,m)||!ch('v'+m.s+'/'+lap,L.see))continue;const tt=R.t+Math.max(0,m.s-S0)/Math.max(12,o.v)*(L.hard>.5?1:.4),q=T.movAt(m,tt);dodge(q.s,q.s+1.5,q.d,m.r+2)}
  const MQ=ins?1.7:(L.mq||2.4);cur+=(Math.max(-HW+MQ,Math.min(HW-MQ,off))-cur)*Math.min(1,dt*5);
  const p=T.pt(s+look,cur);let e=S.wrap(Math.atan2(p.x-x,p.z-z)-mh)+wob;
  const near=T.angle(s+1.5,19),rest=T.angle(s,9);
  if(R.go){if(!want){if(!wide&&Math.abs(near)>.5&&Math.abs(T.angle(s+1,7))>.08&&e*Math.sign(near)>-.12){if(skip===null)skip=rnd()>L.drift;if(!skip&&relT>.25){want=true;hold=0;goal=L.tgt+gs()*L.sd;dirKey=Math.sign(near)}}else if(Math.abs(near)<.2)skip=null}
   else{hold+=dt;const q=o.pk+(H.length>6?(o.pk-H[0].pk):0)+(o.pk>.62?.3:.75)*lag*(L.sd<.1?1:.6);if((hold>.22&&q>=goal)||(Math.abs(rest)<.12&&hold>.3)||(rest*dirKey<-.1)||(e*dirKey<-(L.oe??.35)&&hold>.25)){want=false;relT=0;tapT=rnd()<L.tap&&(!L.smart||Math.abs(T.angle(s+3,24))<L.smart)?.1+rnd()*.08+L.sd*.5:-1}}}
  relT+=dt;let th=want?.1:.055+L.noise*.4;if(want&&hold<.12){l=dirKey>0;r=dirKey<0}else{l=e>th;r=e<-th}
  let dr=want;if(tapT>0&&!want){if(relT<tapT+.07)l=r=0;if(relT>tapT&&relT<tapT+.07)dr=true}
  if((k.y>.5||(L.nat&&!k.rj&&k.y>.1))&&k.air>.3&&landT<0&&!want){if(k.rj){const at=rnd()<(L.ha??L.hard);landT=!at?0:rnd()<L.land?1:rnd()<(L.early??.6)?2:0;if(landT===2)erl=5}else landT=rnd()<L.land?1:0}
  if(k.y>0&&k.rj){if(dr&&!k.was&&!erl){if(hb===null)hb=rnd()<(L.aw??.5+.5*L.land);if(hb)dr=false}}else hb=null; // 뜀틀로 뜬 동안 굽잇길 드리프트를 미리 누르느냐(쿵) 참느냐
  if(erl>0){erl--;dr=true}if(landT===1&&(L.nat&&!k.rj?(()=>{let a=T.yAt(k.s)+k.y,vy=k.vy;for(let i=1;i<40;i++){vy-=19/60;a+=vy/60;if(a<=T.yAt(k.s+k.v*i/60))return i/60}return 1})()<.1:(k.vy<0&&k.y<Math.max(.12,-k.vy*.1)))){dr=true}if(k.y>0)rjf=k.rj;if(k.y<=0&&landT>=0&&k.air===0){if(landT===0&&rjf)lw=16;landT=landT===1?-2:-1}if(lw>0){lw--;if(!k.was)dr=false} // 톡을 안 노리면 닿은 뒤 0.27초는 드리프트를 안 누른다(어쩌다 얻는 부스터 없음)
  if(landT<-1){dr=true;landT-=1;if(landT<-5)landT=-1}
  if(k.pad>=0&&lpad<0&&!want&&rnd()<L.land)padT=5+Math.round(rnd()*4);lpad=k.pad;if(padT>0){padT--;if(padT<5&&!want){dr=true;l=r=0}}
  if(R.go&&R.t<.12+(1-L.dash)*.5&&R.t>(1-L.dash)*.3)dr=true;
  const st=S.keySteer(ks,l,r,dt);return{steer:S.clamp(st,-1,1),dir:l&&!r?1:r&&!l?-1:0,drift:dr,brake:false}}}
export function race(S,T,L,seed,o={}){
 const rnd=seeded(seed),R=S.newRace(T,seeded(5)),b=(o.bot||human)(S,T,L,rnd),c={wall:0,boost:0,sup:0,best:0,tap:0,dash:0,draft:0,slip:0,pad:0,land:0,coin:0,hz:0,vis:[]};R.tower=true;
 for(let i=0;i<60*180;i++){if(i===60)R.go=true;S.step(R,b(R),1/60);for(const e of R.ev){if((e.e==='smash'||e.e==='crash')&&e.k&&!e.k.me)c.aih=(c.aih||0)+1;if(e.k!==R.karts[0])continue;if(e.e==='wall'){c.wall++;o.walls&&(o.walls[Math.floor(e.k.s/20)*20]=(o.walls[Math.floor(e.k.s/20)*20]||0)+1)}if(e.e==='boost'){c.boost++;if(e.sup)c.sup++;if(e.best)c.best++;if(e.by)c[e.by]++}if(e.e==='smash'||e.e==='crash')c.hz++}R.ev.length=0;if(R.karts[0].fin)break}
 const k=R.karts[0];return{t:k.fin||999,laps:k.laps,spill:k.spilled,airs:k.airs,coins:k.coins,rank:R.karts.filter(q=>q.fin&&q.fin<k.fin).length+1,ai:S.results(R).filter(r=>!r.me).map(r=>r.time).sort((a,b)=>a-b),...c}}
