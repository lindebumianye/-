const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD;
const names = W.SURFACE_NAMES;
for (const [r,c] of [[120,120],[115,115],[125,125],[110,120],[130,120]]) {
  const s = W.surfaceOf(r,c);
  console.log(`r${r} c${c} surf=${s}(${names[s]}) grid=${W.grid[r][c]}`);
}
// 暗土(7) 出现的地名分布
const place = {};
for (let r=0;r<W.rows;r++) for (let c=0;c<W.cols;c++){
  if (W.surfaceOf(r,c)!==7) continue;
  const g = W.grid[r][c];
  place[g]=(place[g]||0)+1;
}
console.log('暗土地名:', JSON.stringify(place, null, 0));
