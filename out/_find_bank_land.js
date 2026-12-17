/* 找紧邻三条干流的陆地格坐标 */
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const main = ['赤龙江', '碧龙江', '黄龙江'];
const found = {};
for (let r = 0; r < W.grid.length; r++) for (let c = 0; c < W.grid[r].length; c++) {
  if (W.surfaceOf(r, c) === 1) continue;
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    const rr = r+dr, cc = c+dc;
    if (rr<0||cc<0||rr>=W.grid.length||cc>=W.grid[rr].length) continue;
    if (W.surfaceOf(rr,cc)!==1) continue;
    const wn = W.grid[rr][cc] || '';
    const hit = main.find(x => wn.startsWith(x));
    if (hit) {
      (found[hit] = found[hit] || []).push([r, c, W.grid[r][c] || '']);
    }
  }
}
for (const k of main) {
  const arr = found[k] || [];
  console.log(k, '邻陆地格', arr.length, '样例', arr.slice(0, 6));
}
