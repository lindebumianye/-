const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
const idx = {}; cx.forEach(x => idx[x['名称']] = x);
const bad = [];
for (const nm in gu) {
  const x = idx[nm]; if (!x) continue;
  if (JSON.stringify(x['effects'] || []) !== JSON.stringify(gu[nm].effects || [])) bad.push(nm);
}
console.log('不一致 ' + bad.length + ' 条：' + bad.join('、'));
for (const nm of bad.slice(0, 6)) {
  console.log('\n【' + nm + '】');
  console.log('  图鉴: ' + JSON.stringify(idx[nm]['effects'] || []).slice(0, 300));
  console.log('  engine: ' + JSON.stringify(gu[nm].effects || []).slice(0, 300));
}