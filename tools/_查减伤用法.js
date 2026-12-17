const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json', 'utf8').replace(/^\uFEFF/, ''));
let n = 0; const list = [];
for (const nm in doc['蛊虫']) {
  for (const e of (doc['蛊虫'][nm].effects || [])) {
    if (e.type === 'shield' && e['减伤']) { n++; list.push(nm + ' (' + doc['蛊虫'][nm]['转数'] + '转) 减伤 ' + e['减伤']); }
  }
}
console.log('shield 带减伤 的蛊 ' + n + ' 条：');
list.forEach(x => console.log('  ' + x));
// 顺带统计所有 effects 里带"减伤"的其他类型
let n2 = 0;
for (const nm in doc['蛊虫']) for (const e of (doc['蛊虫'][nm].effects || [])) if (e.type === 'damage_reduce') n2++;
console.log('\n走 damage_reduce 的 ' + n2 + ' 条');