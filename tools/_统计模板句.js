// 统计全库仍为模板句的战斗蛊，按流派分组
const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const doc = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const cx = {}; doc['蛊虫'].forEach(x => cx[x['名称']] = x);

const TPL = /^(对敌方(单体|全体)?造成|造成)\s*[\d,]+\s*点伤害/;
const groups = {};
let total = 0;
for (const nm in gu) {
  const g = gu[nm]; if (!g || typeof g !== 'object') continue;
  const c = cx[nm]; if (!c) continue;
  const d = String(c['机制陈述'] || '');
  if (!TPL.test(d)) continue;
  total++;
  const k = c['流派'] || '未知';
  (groups[k] = groups[k] || []).push(nm + '(' + g['转数'] + ')');
}
console.log('模板句共 ' + total + ' 条，分布：');
Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length).forEach(k => {
  console.log('  ' + k.padEnd(6) + String(groups[k].length).padStart(4) + ' 条');
});
console.log('\n各流派明细：');
Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length).forEach(k => {
  console.log('【' + k + '】' + groups[k].join('、'));
});