const fs=require('fs');
const src=fs.readFileSync(process.argv[2],'utf8').split('\n');
const s=src.findIndex(l=>l.startsWith('const VX='));const e=src.findIndex(l=>l.startsWith('function ensure'));
const body=src.slice(s,e+1).join('\n');
const SEEDED="function seeded(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return function(){h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}}";
const extra=`
function land(w){let ok=true,c=0;while(ok&&!w.g&&c++<400)ok=sim(w,false,0);return ok&&w.g}
function safe(w){return solve([w],w.i*DX+30,0,false).length>0}
function must(w){const w2=clone(w);sim(w2,false,0);return !(land(w2)&&safe(w2))}
function canJ(w){const w2=clone(w);if(!sim(w2,true,0))return false;return land(w2)&&safe(w2)}
// 가운데 노리는 봇: 결정마다 창(초) 기록
function walk(maxX){const s={i:0,y:0,vy:0,g:true};const W=[];let plan=-1,skip=0;
 while(s.i*DX<maxX){ensure(s.i*DX+90);let j=false;
  if(s.g&&plan<0&&skip--<=0){const w=clone(s),ws=[];let last=-1;
   for(let k=0;k<100;k++){if(k>0){if(!sim(w,false,0)||!w.g)break}ws.push(clone(w));if(must(w)){last=k;break}}
   if(last<0)skip=Math.max(0,ws.length-55);
   else{let f=last;while(f>0&&canJ(ws[f-1]))f--;const x=ws[last].i*DX;W.push({x,sec:(last-f+1)*STEP/kAt(x)});plan=s.i+Math.round((f+last)/2)}}
  if(s.g&&plan>=0&&s.i>=plan){j=true;plan=-1;skip=0}
  if(!sim(s,j,0))return {dead:Math.floor(s.i*DX),W}}
 return {dead:null,W}}
return {walk,B};`;
module.exports=(KST)=>new Function('KST',SEEDED+body+extra)(KST);
