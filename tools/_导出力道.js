const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const fs = require('fs');
const obj = loadGu('E:/安卓工程/engine.js');
const doc = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const cx = {}; doc['蛊虫'].forEach(x => cx[x['名称']] = x);

const rows = [];
for (const nm in obj) {
  const g = obj[nm]; if (!g || typeof g !== 'object') continue;
  const c = cx[nm];
  if (!c || c['流派'] !== '力道') continue;
  rows.push({ nm, z: g['转数'], zy: g['真元'], cd: g['冷却'], fx: (g.effects || []).map(e => e.type + (e.stat ? ':' + e.stat + (e.delta > 0 ? '+' : '') + e.delta : '') + (e.value ? ':' + e.value : '')).join(' '), d: String(c['机制陈述'] || '').slice(0, 70) });
}
rows.sort((a, b) => a.z - b.z || a.nm.localeCompare(b.nm, 'zh'));
console.log('力道战斗蛊 ' + rows.length + ' 条\n');
for (const r of rows) {
  console.log(r.nm.padEnd(9) + ' ' + r.z + '转 zy=' + String(r.zy).padStart(5) + ' cd=' + String(r.cd).padStart(2) + ' | ' + r.fx.padEnd(46) + ' | ' + r.d);
}
// 力道里非战斗的图鉴条目
const onlyCx = doc['蛊虫'].filter(x => x['流派'] === '力道' && !obj[x['名称']]);
console.log('\n只在图鉴、不在战斗表的力道蛊 ' + onlyCx.length + ' 条：');
onlyCx.forEach(x => console.log('  ' + x['名称'] + ' ' + x['转数'] + '转'));