// 통통 네온런 점프 틈(초) 재기: node tools/tongtong_window/run.js playground/games/tongtong/game.js <일수> <거리m> <기준초>
// 날짜별 코스를 게임과 같은 코드로 만들어, 가운데 노리는 봇이 만나는 점프마다 "뛰어도 되는 시간 폭"을 잰다. cls.js 는 좁은 틈을 가시 개수별로 센다.
const mk=require('./h.js');const f=process.argv[2];const days=+process.argv[3]||1;const maxX=+process.argv[4]||1200;const thr=+process.argv[5]||0.15;
let all=[],tight=0,tot=0;
for(let d=0;d<days;d++){const dt=new Date(Date.UTC(2026,11,25+d)).toISOString().slice(0,10);
 const g=mk(dt);const r=g.walk(maxX);
 const bad=r.W.filter(w=>w.sec<thr);tot+=r.W.length;tight+=bad.length;
 if(days<=3||bad.length)console.log(dt,'dead',r.dead,'decisions',r.W.length,'min',Math.min(...r.W.map(w=>w.sec)).toFixed(3),'tight:',bad.map(w=>Math.round(w.x)+'m:'+w.sec.toFixed(3)).join(' '));
 all.push(...r.W);}
all.sort((a,b)=>a.sec-b.sec);console.log('total',tot,'tight<',thr,tight,'p1',all[Math.floor(all.length*0.01)].sec.toFixed(3),'p5',all[Math.floor(all.length*0.05)].sec.toFixed(3));
