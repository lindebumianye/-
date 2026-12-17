const fs = require('fs');
const M = JSON.parse(fs.readFileSync('E:/安卓工程/材料总表.json', 'utf8')).材料;
const by = {};
for (const n of Object.keys(M)) {
  const m = M[n];
  const z = Number(m.转数) || 0;
  const el = m.主元素 || (Array.isArray(m.元素) ? m.元素[0] : '') || '无';
  by[z] = by[z] || {};
  (by[z][el] = by[z][el] || []).push(n + (m.兽王眼 ? '★' : ''));
}
for (const z of Object.keys(by).sort()) {
  console.log('=== ' + z + ' 转');
  for (const el of Object.keys(by[z])) {
    const arr = by[z][el];
    console.log('  [' + el + '] ' + arr.length + '：' + arr.slice(0, 26).join('、'));
  }
}