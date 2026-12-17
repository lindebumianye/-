const fs = require('fs');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const d = JSON.parse(fs.readFileSync('E:/安卓工程/历练点怪物表.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('=== 历练点怪物表 结构 ===');
console.log('顶层键: ' + Object.keys(d).slice(0, 10).join(', '));
const first = Object.values(d)[0];
console.log('首条: ' + JSON.stringify(first).slice(0, 500));

console.log('\n=== 野猪王 CFG ===');
const i = en.indexOf('BOAR_KING:');
console.log(en.slice(Math.max(0, i - 200), i + 300));

console.log('\n=== CFG.BOAR ===');
const j = en.indexOf('BOAR:');
console.log(en.slice(Math.max(0, j - 100), j + 260));

console.log('\n=== 水蜗王 在怪物表里 ===');
const s = JSON.stringify(d);
const k = s.indexOf('水蜗');
console.log(k > 0 ? s.slice(Math.max(0, k - 300), k + 400) : '（未找到）');

console.log('\n=== 怪物表里带 首领/类型 字段的样例 ===');
const walk = (o, path) => {
  if (!o || typeof o !== 'object') return;
  if (o['名称'] && (o['类型'] || o['首领'] != null || o['档'])) {
    console.log('  ' + o['名称'] + ' | 类型=' + (o['类型'] || '—') + ' 首领=' + (o['首领'] != null ? o['首领'] : '—') + ' 档=' + (o['档'] || '—'));
  }
  for (const kk in o) walk(o[kk], path + '.' + kk);
};
let cnt = 0;
const oldLog = console.log;
console.log = (...a) => { if (cnt < 18) { oldLog(...a); cnt++; } };
walk(d, '');
console.log = oldLog;