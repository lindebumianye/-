const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json', 'utf8').replace(/^\uFEFF/, ''));
const bad = [];
for (const nm in doc['蛊虫']) {
  const g = doc['蛊虫'][nm];
  for (const e of (g.effects || [])) {
    if (e.type === 'buff' && /闪避/.test(String(e.stat)) && Number(e.delta) < 0 && String(e.target || '') !== 'self')
      bad.push(nm + ' (' + g['转数'] + '转) ' + e.stat + e.delta + ' → ' + e.raw);
    if (e.type === 'buff' && String(e.target) === 'self' && Number(e.delta) < 0 && /命中|闪避|速度/.test(String(e.stat)))
      bad.push('[负值打自己] ' + nm + ' ' + e.stat + e.delta);
    if (e.type === 'buff' && /enemy_all|ally_all/.test(String(e.target || '')))
      bad.push('[群体buff无效] ' + nm + ' target=' + e.target);
  }
}
console.log('有问题的 buff ' + bad.length + ' 条：');
bad.forEach(x => console.log('  ' + x));