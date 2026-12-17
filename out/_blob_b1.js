const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const names = ['毒水瀑布','碧口','深水','碧湾','江湾','深潭','黄口','黄湾','深淤','江口','黄龙江支流'];
const g = W.grid;
function blob(name){
  const set = new Set([name, name + '·深处']);
  let r0=1e9,r1=-1,c0=1e9,c1=-1,n=0,deep=0; let cr=0,cc=0;
  for(let r=0;r<g.length;r++){const row=g[r]; for(let c=0;c<row.length;c++){const t=row[c]; if(set.has(t)){n++; if(t!==name)deep++; if(r<r0)r0=r; if(r>r1)r1=r; if(c<c0)c0=c; if(c>c1)c1=c; cr+=r; cc+=c;}}}
  if(!n) return null;
  return {name,r0,c0,w:c1-c0+1,h:r1-r0+1,n,deep,cen:[Math.round(cr/n),Math.round(cc/n)]};
}
for(const n of names){
  const b = blob(n);
  console.log(JSON.stringify(b));
}
// print shape map for two
function shape(name){
  const set = new Set([name, name+'·深处']);
  const b = blob(name); let out = '\n'+name+' bbox r'+b.r0+'..'+(b.r0+b.h-1)+' c'+b.c0+'..'+(b.c0+b.w-1)+'\n';
  for(let r=b.r0;r<b.r0+b.h;r++){ let s=''; for(let c=b.c0;c<b.c0+b.w;c++){ const t=g[r][c]; s+= t===name?'#':(t===name+'·深处'?'+':'.'); } out+=s+'\n'; }
  return out;
}
console.log(shape('毒水瀑布'));
console.log(shape('碧口'));