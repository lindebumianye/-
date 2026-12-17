const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const BLD = require('E:/安卓工程/建筑体系.js');
const P = E.WORLD.PLACES;
const rows = [];
for (const [n, v] of Object.entries(P)) {
  if (v.类别 !== '寨内建筑') continue;
  const b = BLD.find(n);
  rows.push({ 名称: n, 山寨: v.归属山寨, 状态: v.状态, 建筑键: b ? b.键 : '（无匹配）', 功能: b ? b.功能.map(x => x.id + '/' + x.t).join(' ') : '' });
}
console.table(rows);