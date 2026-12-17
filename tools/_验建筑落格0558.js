const E = require('E:/安卓工程/engine.js');
const G = E.WORLD.grid;
const tests = [
  ['东坡养鱼鳞盘', 291, 149, 100, 138],
  ['熊家聚材坊', 321, 163, 6, 12],
  ['熊家酒场', 323, 163, 8, 12],
  ['白家聚材坊', 293, 149, 102, 138],
  ['醉肆', 289, 149, 98, 138]
];
for (const [n, r, c, gr, gc] of tests) {
  console.log(n, '| PLACES格', JSON.stringify(G[r] && G[r][c]), '| 区域格位', JSON.stringify(G[gr] && G[gc]));
}
// 全局搜索该地块名出现次数与坐标
for (const [n] of tests) {
  const hits = [];
  for (let r = 0; r < G.length; r++) {
    const row = G[r] || [];
    for (let c = 0; c < row.length; c++) if (row[c] === n) hits.push(r + ',' + c);
  }
  console.log(n, '地图格命中', hits.length, hits.slice(0, 4).join(' '));
}
// 寨墙范围
const V = E.WORLD.PLACES['白家寨'];
console.log('白家寨', JSON.stringify({ r: V && V.r, c: V && V.c }));