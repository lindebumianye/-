const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
const idx = {}; cx.forEach(x => idx[x['名称']] = x);
const LIST = ['狼图蛊', '净水蛊', '酒阵蛊', '血芳蛊', '泽魂蛊', '冰炭栅蛊', '蓄力蛊', '风酒吼蛊', '星泽魂蛊', '醉月蛊', '炎瞳蛊'];
for (const nm of LIST) {
  const g = gu[nm], x = idx[nm];
  console.log('\n【' + nm + '】' + (g ? g['转数'] + '转 ' + g['流派'] : '?') + (g ? '' : '（engine 无）'));
  console.log('  描述: ' + String((g && g['机制陈述']) || (x && x['描述']) || '').slice(0, 200));
  console.log('  effects: ' + JSON.stringify((g && g.effects) || (x && x['effects']) || []));
}