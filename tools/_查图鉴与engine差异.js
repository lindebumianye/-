const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
const diff = [];
for (const x of cx) {
  const g = gu[x['名称']]; if (!g) continue;
  const a = JSON.stringify(x['effects'] || []), b = JSON.stringify(g.effects || []);
  if (a !== b) diff.push({ nm: x['名称'], 图鉴: x['effects'] || [], engine: g.effects || [] });
}
console.log('差异 ' + diff.length + ' 条');
// 按「图鉴为空 / 图鉴非空」分类
const empty = diff.filter(d => !d.图鉴.length), nonEmpty = diff.filter(d => d.图鉴.length);
console.log('  图鉴 effects 为空 → ' + empty.length + ' 条');
console.log('  图鉴 effects 非空但不一致 → ' + nonEmpty.length + ' 条');
for (const d of nonEmpty.slice(0, 6)) {
  console.log('\n【' + d.nm + '】');
  console.log('  图鉴: ' + JSON.stringify(d.图鉴).slice(0, 220));
  console.log('  engine: ' + JSON.stringify(d.engine).slice(0, 220));
}