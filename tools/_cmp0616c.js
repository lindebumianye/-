// 0616c：查备份 server_index.js 中关键标记
const fs = require('fs');
const B = fs.readFileSync('E:/安卓工程/_定版备份_v0.5.58_20261216/server_index.js', 'utf8');
const A = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
console.log('A', A.length, 'B', B.length);
for (const k of ['benming', 'craftPool', 'settleCraftJobs', 'settleRefineJobs', "case 'gu_craft'", "case 'refine_start'", "case 'equip_set'", 'craftCheckItems', 'craftDeduct', '禁投', '本命蛊']) {
  const ca = A.split(k).length - 1, cb = B.split(k).length - 1;
  console.log(JSON.stringify(k), 'A=' + ca, 'B=' + cb);
  if (cb > 0 && cb <= 6) {
    let i = -1; while ((i = B.indexOf(k, i + 1)) >= 0) console.log('   B@' + i + ': ' + JSON.stringify(B.slice(Math.max(0, i - 60), i + 80)));
  }
}