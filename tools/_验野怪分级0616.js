const fs = require('fs');
const a = JSON.parse(fs.readFileSync('E:/安卓工程/_本轮修正_20261216/前/野怪分级.json', 'utf8'));
const b = JSON.parse(fs.readFileSync('E:/安卓工程/野怪分级.json', 'utf8'));
function tally(G) { const z = {}, j = {}; for (const m of Object.values(G.怪物)) { z[m.转数] = (z[m.转数] || 0) + 1; j[m.阶级] = (j[m.阶级] || 0) + 1; } return { z, j }; }
console.log('补丁前 文档统计:', JSON.stringify(a.统计.按转数), JSON.stringify(a.统计.按阶级));
console.log('补丁前 实数:', JSON.stringify(tally(a)));
console.log('补丁后 文档统计:', JSON.stringify(b.统计.按转数), JSON.stringify(b.统计.按阶级));
console.log('补丁后 实数:', JSON.stringify(tally(b)));
// 差异怪物：只应是 月兰花海 3 只的点位名 + 新增 野猪/野猪王；检查 转数/阶级 是否有意外变动
const diff = [];
for (const k of Object.keys(a.怪物)) {
  const x = a.怪物[k], y = b.怪物[k];
  for (const f of ['转数', '阶级', '显示名', 'HP', '攻', '减伤', '速', '兽王阶', '魂魄']) if (JSON.stringify(x[f]) !== JSON.stringify(y[f])) diff.push(k + '.' + f + ' ' + x[f] + '→' + y[f]);
  if (x.点位 !== y.点位) diff.push(k + '.点位 ' + x.点位 + '→' + y.点位);
}
console.log('\n怪物字段差异（除点位）：', diff.length ? diff.join('\n') : '无');
console.log('新增怪物:', Object.keys(b.怪物).filter(k => !a.怪物[k]));
console.log('新增点位:', Object.keys(b.点位).filter(k => !a.点位[k]));
console.log('\n月兰蝶等:', JSON.stringify(b.怪物['月兰蝶']), JSON.stringify(b.怪物['夜蛾']), JSON.stringify(b.怪物['月兰蝶后']));
console.log('点位 月兰花海:', JSON.stringify(b.点位['月兰花海']));