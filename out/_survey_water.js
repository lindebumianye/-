/* 水系普查：surface=1 的格按名称分组，统计格数、包围盒、邻陆格数 */
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const groups = {};
let total = 0;
for (let r = 0; r < W.grid.length; r++) for (let c = 0; c < W.grid[r].length; c++) {
  if (W.surfaceOf(r, c) !== 1) continue;
  const t = W.grid[r][c] || '（无名水）';
  const g = groups[t] || (groups[t] = { n: 0, r0: 1e9, r1: -1, c0: 1e9, c1: -1, shore: 0 });
  g.n++; total++;
  g.r0 = Math.min(g.r0, r); g.r1 = Math.max(g.r1, r); g.c0 = Math.min(g.c0, c); g.c1 = Math.max(g.c1, c);
  // 4 邻是否有陆
  let land = false;
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    const rr = r+dr, cc = c+dc;
    if (rr<0||cc<0||rr>=W.grid.length||cc>=W.grid[rr].length) { land = true; continue; }
    if (W.surfaceOf(rr,cc) !== 1) land = true;
  }
  if (land) g.shore++;
}
const rows = Object.entries(groups).map(([k, g]) => ({
  name: k, n: g.n, shore: g.shore,
  box: `r${g.r0}-${g.r1} c${g.c0}-${g.c1} (${g.r1-g.r0+1}×${g.c1-g.c0+1})`
})).sort((a, b) => b.n - a.n);
for (const x of rows) console.log(`${x.name}\t格数${x.n}\t岸格${x.shore}\t${x.box}`);
console.log('总水格', total);
