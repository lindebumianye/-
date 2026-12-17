const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const SURF = ['草','水','竹','岩','山体','夯土','石地','暗土','墙','竹深','花','林','花深','林深','青山','木地'];
const r0c = {r0:1e9,r1:-1,c0:1e9,c1:-1};
let n=0; const surf={}; const names={};
for(let r=0;r<W.grid.length;r++) for(let c=0;c<W.grid[r].length;c++){
  const t=W.grid[r][c];
  if(typeof t==='string' && t.indexOf('青茅山')===0){
    n++;
    if(r<r0c.r0)r0c.r0=r; if(r>r0c.r1)r0c.r1=r; if(c<r0c.c0)r0c.c0=c; if(c>r0c.c1)r0c.c1=c;
    names[t]=(names[t]||0)+1;
    const s=W.surfaceOf(r,c);
    const key=(s===undefined?'?':SURF[s]||s);
    surf[key]=(surf[key]||0)+1;
  }
}
console.log('格数',n,'包围盒',r0c,'尺寸',(r0c.r1-r0c.r0+1)+'x'+(r0c.c1-r0c.c0+1));
console.log('地表',surf);
console.log('格名',names);
