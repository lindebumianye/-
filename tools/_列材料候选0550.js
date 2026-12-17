const fs = require('fs');
const W = 'E:/安卓工程/';
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const M = RT['材料'];
const rows = Object.keys(M).map(k => Object.assign({ 名称: k }, M[k]));
console.log('材料条数 ' + rows.length);
const want = ['变化', '刀', '剑', '水', '月', '魂', '力', '土', '火', '阵', '风', '星'];
for (const el of want) {
  const hit = rows.filter(x => Object.keys(x.E || {}).some(k => k.replace(/道$/, '') === el))
    .sort((a, b) => (a.T || 0) - (b.T || 0));
  console.log('=== ' + el + '（' + hit.length + '）：' + hit.slice(0, 30).map(x => x['名称'] + ' T' + x.T + ' ' + JSON.stringify(x.E)).join(' | '));
}