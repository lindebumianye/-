const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD;
const names = W.SURFACE_NAMES;
// 找 surface 3 岩石 最密集的 21×21 中心，surface 11 树林最密集中心
function densest(target){
  let best=[0,0,0];
  for(let r=10;r<W.rows-10;r+=8)for(let c=10;c<W.cols-10;c+=8){
    let n=0;
    for(let dr=-10;dr<=10;dr++)for(let dc=-10;dc<=10;dc++){
      if(W.surfaceOf(r+dr,c+dc)===target)n++;
    }
    if(n>best[2])best=[r,c,n];
  }
  return best;
}
for(const s of [3,11,10]){
  const [r,c,n]=densest(s);
  const cnt={};
  for(let dr=-7;dr<=7;dr++)for(let dc=-7;dc<=7;dc++){
    const x=W.surfaceOf(r+dr,c+dc); cnt[names[x]]=(cnt[names[x]]||0)+1;
  }
  console.log(names[s],`r${r}c${c}`,JSON.stringify(cnt));
}
