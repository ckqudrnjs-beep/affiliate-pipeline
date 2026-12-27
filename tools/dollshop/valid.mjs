// 판 검사: 주인·로봇 길이 가구를 지나가지 않는지, 사탕·출발·문이 가구 밖이고 갈 수 있는지
import {LEVELS,DAILY,GRAPH} from './levels.mjs';
const segBox=(ax,az,bx,bz,b,m)=>{const dx=bx-ax,dz=bz-az;let t0=0,t1=1;for(const[p,d,lo,hi]of[[ax,dx,b[0]-b[2]/2-m,b[0]+b[2]/2+m],[az,dz,b[1]-b[3]/2-m,b[1]+b[3]/2+m]]){if(Math.abs(d)<1e-9){if(p<lo||p>hi)return false;continue;}let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return false;}return true;};
const inB=(x,z,b,m)=>Math.abs(x-b[0])<b[2]/2+m&&Math.abs(z-b[1])<b[3]/2+m;
let bad=0;const say=(n,m)=>{bad++;console.log('판 '+n+': '+m);};
for(const lv of [...LEVELS,DAILY]){const n=lv.n,[W,D]=lv.size,B=lv.b;
 const inRoom=(x,z,m)=>Math.abs(x)<=W/2-m&&Math.abs(z)<=D/2-m;
 for(const[gi,g]of(lv.g||[]).entries()){if(g.graph){for(const[a,b]of GRAPH.links){const A=GRAPH.nodes[a],C=GRAPH.nodes[b];for(const k of B)if(segBox(A[0],A[1],C[0],C[1],k,.3))say(n,'그래프 길 '+a+'-'+b+' 이 가구('+k[5]+' '+k[0]+','+k[1]+')를 지남');}continue;}
  const P=g.p,m=P.length;for(let i=0;i<(g.loop?m:m-1);i++){const A=P[i],C=P[(i+1)%m];for(const k of B)if(segBox(A[0],A[1],C[0],C[1],k,.3))say(n,'주인'+gi+' 길 '+i+' 이 가구('+k[5]+' '+k[0]+','+k[1]+')를 지남');}
  for(const q of P)if(!inRoom(q[0],q[1],.2))say(n,'주인'+gi+' 길 점이 방 밖 '+q);
  if(lv.start&&Math.hypot(P[0][0]-lv.start[0],P[0][1]-lv.start[1])<5)say(n,'주인'+gi+' 가 출발 자리에서 '+Math.hypot(P[0][0]-lv.start[0],P[0][1]-lv.start[1]).toFixed(1)+' m 에서 시작(5 m 넘게 띄우기: 12/28 비평 3라운드, 주인이 곰 위에 겹쳐 시작)');}
 if(lv.robo){const[A,C]=lv.robo;for(const k of B)if(segBox(A[0],A[1],C[0],C[1],k,.3))say(n,'로봇 길이 가구('+k[5]+' '+k[0]+','+k[1]+')를 지남');}
 // 격자로 갈 수 있는지
 const c=.25,nx=Math.ceil(W/c),nz=Math.ceil(D/c),ok=new Uint8Array(nx*nz);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=-W/2+(i+.5)*c,z=-D/2+(j+.5)*c;ok[i+j*nx]=inRoom(x,z,.32)&&!B.some(b=>inB(x,z,b,.33))?1:0;}
 const id=(x,z)=>Math.min(nx-1,Math.max(0,Math.floor((x+W/2)/c)))+Math.min(nz-1,Math.max(0,Math.floor((z+D/2)/c)))*nx;
 const seen=new Uint8Array(nx*nz),q=[id(lv.start[0],lv.start[1])];if(!ok[q[0]])say(n,'출발점이 막힘');seen[q[0]]=1;while(q.length){const u=q.pop(),ui=u%nx,uj=(u/nx)|0;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const vi=ui+di,vj=uj+dj;if(vi<0||vj<0||vi>=nx||vj>=nz)continue;const v=vi+vj*nx;if(ok[v]&&!seen[v]){seen[v]=1;q.push(v);}}}
 const reach=(x,z)=>{for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const v=id(x+a*c,z+b*c);if(seen[v])return true;}return false;};
 if(lv.door&&!reach(lv.door[0],lv.door[1]))say(n,'문에 갈 수 없음');
 for(const[i,[x,z]]of(lv.c||[]).entries()){if(B.some(b=>inB(x,z,b,.3)))say(n,'사탕'+i+' ('+x+','+z+') 가 가구 안');else if(!inRoom(x,z,.3))say(n,'사탕'+i+' ('+x+','+z+') 가 방 밖');else if(!reach(x,z))say(n,'사탕'+i+' 에 갈 수 없음');
  if(Math.hypot(x-lv.start[0],z-lv.start[1])<.9)say(n,'사탕'+i+' 가 출발점 위');}
 if(lv.c){const need=lv.need??Math.ceil(lv.c.length/2);if(need>lv.c.length)say(n,'need 가 사탕 수보다 큼');}
}
console.log(bad?'문제 '+bad+'건':'판 41개 문제 없음');
