/* 复查岸线：导出指定区域 surface 网格（1=水，.=陆）及岸格四邻标记 */
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const R0 = +process.argv[2], R1 = +process.argv[3], C0 = +process.argv[4], C1 = +process.argv[5];
for (let r = R0; r <= R1; r++) {
  let line = `r${String(r).padStart(3)} `;
  for (let c = C0; c <= C1; c++) {
    const s = W.surfaceOf(r, c);
    if (s !== 1) { line += '.'; continue; }
    const N = W.surfaceOf(r-1,c)!==1, S = W.surfaceOf(r+1,c)!==1, E = W.surfaceOf(r,c+1)!==1, Wk = W.surfaceOf(r,c-1)!==1;
    line += (N?'N':(S?'S':(E?'E':(Wk?'W':'o'))));
  }
  console.log(line);
}
