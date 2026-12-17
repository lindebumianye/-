const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD;
const names = W.SURFACE_NAMES;
const want = {10:'花海', 11:'树林', 3:'岩石', 5:'夯土', 14:'青山'};
const hits = {};
for (let r=0;r<W.rows;r++) for (let c=0;c<W.cols;c++){
  const s=W.surfaceOf(r,c);
  if(want[s] && !hits[s]){ hits[s]=[r,c,W.grid[r][c]]; }
}
for (const k in hits) console.log(want[k], '->', hits[k]);
// 花海/树林周围 7×7 构成
for (const s of [10,11,3]){
  const [r,c]=hits[s];
  const cnt={};
  for(let dr=-7;dr<=7;dr++)for(let dc=-7;dc<=7;dc++){
    const rr=r+dr,cc=c+dc; if(rr<0||cc<0||rr>=W.rows||cc>=W.cols)continue;
    const x=W.surfaceOf(rr,cc); cnt[names[x]]=(cnt[names[x]]||0)+1;
  }
  console.log(want[s], `r${r}c${c}`, JSON.stringify(cnt));
}
