const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const codex = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const battle = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json', 'utf8').replace(/^\uFEFF/, ''));
const cx = {}; codex['蛊虫'].forEach(x => cx[x['名称']] = x);

for (const n of ['狼烟蛊', '横冲蛊']) {
  console.log('===== ' + n + ' =====');
  console.log('[engine] ' + JSON.stringify(gu[n], null, 1));
  console.log('[battle] ' + JSON.stringify(battle['蛊虫'][n], null, 1));
  const c = cx[n];
  if (c) console.log('[codex] 转数=' + c['转数'] + ' 册=' + c['收录册'] + ' 流派=' + c['流派'] + ' 真元=' + c['真元'] + '\n  keys=' + Object.keys(c).join(','));
}

console.log('\n===== 5 转治疗类蛊（找治疗量基准）=====');
for (const n in gu) {
  const g = gu[n]; if (!g || typeof g !== 'object') continue;
  const fx = g.effects || [];
  if (fx.some(e => ['heal', 'heal_pct', 'regen'].includes(e.type))) {
    console.log(n.padEnd(10) + ' ' + g['转数'] + '转 zy=' + String(g['真元']).padStart(6) + ' 持续=' + g['持续'] + ' ' + JSON.stringify(fx.filter(e => ['heal', 'heal_pct', 'regen'].includes(e.type))));
  }
}