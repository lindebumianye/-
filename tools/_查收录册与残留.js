const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const battle = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json', 'utf8').replace(/^\uFEFF/, ''));
for (const n of ['狼烟蛊', '横冲蛊', '直装蛊']) {
  console.log(n + '  engine: 转=' + gu[n]['转数'] + ' 册=' + gu[n]['收录册'] + ' 流派=' + gu[n]['流派']);
  console.log('        battle: 转=' + battle['蛊虫'][n]['转数'] + ' 册=' + battle['蛊虫'][n]['收录册']);
  const old = String(gu[n]['机制原文'] || '');
  console.log('        机制原文含旧值: ' + (/9,500|2,850|150点|100点/.test(old) ? '是' : '否'));
}
// 检查 4 转还有哪些 2850 同模板残留
let same = 0;
for (const n in gu) {
  const g = gu[n]; if (!g || typeof g !== 'object') continue;
  const fx = g.effects || [];
  if (fx.length === 2 && fx[0].type === 'damage' && fx[0].value === 2850 && fx[1].type === 'buff' && fx[1].stat === '力量') {
    same++; console.log('  仍同模板: ' + n + ' ' + JSON.stringify(fx.map(e => e.raw)));
  }
}
console.log('\n2850+力量20% 同模板还剩 ' + same + ' 条');