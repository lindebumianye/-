const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const obj = loadGu('E:/安卓工程/engine.js');
const bad = [];
for (const nm in obj) {
  const o = obj[nm]; if (!o || typeof o !== 'object') continue;
  const zy = Number(o['真元']), cd = Number(o['冷却']);
  const issues = [];
  if (!(zy > 0)) issues.push('真元=' + o['真元']);
  if (!(cd > 0)) issues.push('冷却=' + o['冷却']);
  if (issues.length) bad.push(nm + ' (' + o['转数'] + '转) ' + issues.join(' '));
}
console.log('异常条目 ' + bad.length + ' 条：');
bad.forEach(x => console.log('  ' + x));