const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const out = [];
for (let r = 0; r < W.grid.length; r++) for (let c = 0; c < W.grid[r].length; c++) {
  if (W.surfaceOf(r, c) === 1 && (W.grid[r][c] || '').startsWith('黄龙江支流')) {
    out.push([r, c, W.grid[r][c]]);
  }
}
console.log('支流格数', out.length);
console.log('样例', out.slice(0, 10));
// 邻陆坐标
const land = [];
for (const [r, c] of out) {
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    const rr=r+dr, cc=c+dc;
    if (rr<0||cc<0||rr>=W.grid.length||cc>=W.grid[rr].length) continue;
    if (W.surfaceOf(rr,cc)!==1) land.push([rr,cc]);
  }
}
console.log('邻陆样例', land.slice(0, 8));
