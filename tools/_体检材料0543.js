// v0.5.43 数据体检：材料档位 / 获取途径 / 商铺覆盖 / 运行时一致性
const fs = require('fs');
const M = JSON.parse(fs.readFileSync('E:/安卓工程/材料总表.json', 'utf8')).材料;
const RT = JSON.parse(fs.readFileSync('E:/安卓工程/server/自创蛊_运行时.json', 'utf8')).材料;
const ks = Object.keys(M);
let bad = 0, noSrc = [], unk = [], diffT = [], noRT = [];
ks.forEach(n => {
  const m = M[n];
  if (!m.获取文案 || /未知|占位/.test(m.获取文案)) unk.push(n);
  if (!m.商铺 || !(Number(m.商铺.买价) > 0)) noSrc.push(n);
  const r = RT[n];
  if (!r) { noRT.push(n); return; }
  if (Number(r.T) !== Number(m.转数)) diffT.push(n + ' ' + r.T + '≠' + m.转数);
  if (r.获取方式 !== m.获取文案) bad++;
});
const byT = {};
Object.values(M).forEach(m => byT[m.转数] = (byT[m.转数] || 0) + 1);
const fam = ks.filter(n => /（[二三四五]转）$/.test(n));
console.log('材料 ' + ks.length + ' 条 / 转分布 ' + JSON.stringify(byT));
console.log('多档变体 ' + fam.length + ' 条，例：' + fam.slice(0, 6).join('、'));
console.log('无商铺 ' + noSrc.length + (noSrc.length ? '：' + noSrc.slice(0, 8).join('、') : ''));
console.log('含未知/占位 ' + unk.length + (unk.length ? '：' + unk.slice(0, 8).join('、') : ''));
console.log('运行时缺条 ' + noRT.length + (noRT.length ? '：' + noRT.slice(0, 6).join('、') : ''));
console.log('转数不一致 ' + diffT.length + (diffT.length ? '：' + diffT.slice(0, 6).join('、') : ''));
console.log('获取方式未同步 ' + bad + ' 条');
console.log('月兰花瓣 T' + M['月兰花瓣'].转数 + ' / 玉石 T' + M['玉石'].转数);
['月兰花瓣', '月兰花瓣（二转）', '月兰花瓣（三转）', '玉石（二转）'].forEach(n => console.log('  ' + n + ' → ' + M[n].获取文案));