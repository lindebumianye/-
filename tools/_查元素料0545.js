const fs = require('fs');
const rd = f => JSON.parse(fs.readFileSync('E:/安卓工程/' + f, 'utf8').replace(/^\uFEFF/, ''));
const M = rd('server/自创蛊_运行时.json').材料;
const norm = e => String(e == null ? '' : e).replace(/道$/, '');
const want = process.argv[2] || '力';
const tier = Number(process.argv[3] || 4);
console.log('=== ' + want + ' @ ' + tier + ' 转 ===');
Object.values(M).forEach(m => {
  const e = 0; let v = 0;
  Object.keys(m.E || {}).forEach(k => { if (norm(k) === want) v += Number(m.E[k] || 0); });
  if (v >= 3 && Number(m.T) <= tier) console.log('  ' + m.名称 + ' T' + m.T + ' ' + JSON.stringify(m.E) + ' 可作材料=' + (m['可作材料'] !== false) + ' 仙材=' + !!m.仙材);
});
console.log('\n=== 全体 ' + want + ' 材料（不限转） ===');
const list = [];
Object.values(M).forEach(m => {
  let v = 0; Object.keys(m.E || {}).forEach(k => { if (norm(k) === want) v += Number(m.E[k] || 0); });
  if (v >= 3) list.push(m.T + '转 ' + m.名称 + '(' + v + ')');
});
console.log('  ' + list.join('、'));