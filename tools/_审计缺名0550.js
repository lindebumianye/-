// 审计：可合炼配方里引用了不存在的蛊 / 材料
const fs = require('fs');
const W = 'E:/安卓工程/';
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = RT['材料'], GUS = RT['投料视图'], RECS = RT['配方'], PROTOS = RT['原型'];
const bad = [];
for (const id of Object.keys(RECS).sort()) {
  const r = RECS[id];
  const missGu = (r['输入蛊虫解析'] || []).filter(x => !x['泛称'] && !GUS[x.n]).map(x => x.n);
  const missMat = (r['输入材料'] || []).filter(m => !MATS[m]).map(m => m);
  if (missGu.length || missMat.length) bad.push({ id, 名: r['配方名'], 可合炼: !!r['可合炼'], 缺蛊: missGu, 缺料: missMat });
}
console.log('引用缺失的配方 ' + bad.length + ' 条');
bad.forEach(b => console.log(JSON.stringify(b)));
console.log('--- 原型里是否有这些名字 ---');
['黑豕蛊', '青丝蛊', '黑鬃蛊', '青鬃蛊'].forEach(n => console.log(n + '：原型=' + !!PROTOS[n] + ' 投料视图=' + !!GUS[n] + ' 图鉴? ' + (PROTOS[n] ? PROTOS[n]['T'] + '转' : '无')));