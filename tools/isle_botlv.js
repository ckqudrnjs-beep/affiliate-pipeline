// 에잇섬 봇 단계 세기 재기: node tools/isle_botlv.js <방식> <단계 0|1|2> <판수> [seed0] → 사람 대역 셋(서툰·보통·잘하는)의 승률·순위·처치
//  사람 자리(0번)는 봇 생각으로 움직이지만 판에서는 '사람'으로 다뤄짐(봇의 조준 흔들림·피해 배율·첫 교전 봐주기가 사람에게 하는 그대로). 진짜 사람이 아니라 단계끼리 견주는 자
const D=require('path').resolve(__dirname,'..')+'/playground/static/duel-app/';global.window=global;
for(const f of ['island-town.js','island-arena.js','island-tide.js','island-sim.js'])try{require(D+f)}catch(e){if(f.includes('sim'))throw e}
const S=global.ISLE_SIM,[,,mode='ffa',lv='1',N='12',s0='1',who='']=process.argv;
const WHO={서툰:{skill:.42,react:.95,novice:1},보통:{skill:.95,react:.5},잘하는:{skill:1.9,react:.26}},DM=mode==='tide4'?['dune','cliff','yard']:['roof','bath','square'];
for(const w of Object.keys(WHO)){if(who&&w!==who)continue;let win=0,pl=0,k=0,t=0,dm=0,top=0,n=0;
 for(let g=0;g<+N;g++){const sd=(+s0*7919+g*104729+17)>>>0,o={botsOn:true,mode};if(S.isDuelMode(mode))o.dmap=DM[g%3];else if(g%3===2)o.map='town';
  const st=S.createMatch(sd,o);if(+lv!==1)st.lv=+lv;if(+lv===0&&!st.duel)st.easy=1;
  const p=st.fighters[0],ai=Object.assign(S._newAI(S.rng(sd+5)),WHO[w]);let i=0;const max=60*900;
  while(!st.over&&i<max){if(p.alive){p.ai=ai;p.isBot=true;try{S._botThink(st,p,1/60)}finally{p.isBot=false;p.ai=null}}else if(!st.teamMode&&!st.duel)break;
   S.step(st,1/60);st.events.length=0;i++;}
  const W=st.over&&(st.teamMode||st.duel?st.winTeam===p.team:st.winner===0),P=st.duel?(W?1:2):st.teamMode?(W?1:st.teamPlace[p.team]||2):W?1:p.placement||st.aliveCount;
  win+=W;pl+=P;top+=P<=3;k+=p.kills;dm+=p.dmgDone;t+=p.alive?st.time:p.deathT||st.time;n++}
 console.log(JSON.stringify({mode,lv:+lv,who:w,n,win:Math.round(win/n*100),place:+(pl/n).toFixed(1),top3:Math.round(top/n*100),kills:+(k/n).toFixed(1),dmg:Math.round(dm/n),sec:Math.round(t/n)}))}
