// 列出缺原型的蛊（按转数），以及非缺原型的失败明细
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const CRAFT = rd('server/自创蛊_运行时.json');
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const PROTOS = CRAFT.原型;
const miss = {}, have = {};
CX.forEach(g => {
  const T = Number(g.转数) || 1, n = String(g.名称).trim();
  (PROTOS[n] ? have : miss)[T] = (PROTOS[n] ? have : miss)[T] || [];
  (PROTOS[n] ? have : miss)[T].push(n);
});
console.log('=== 缺原型 ===');
Object.keys(miss).sort((a, b) => a - b).forEach(t => console.log(t + '转 ' + miss[t].length + '：' + miss[t].join('、')));
console.log('\n=== 有原型数 ===');
Object.keys(have).sort((a, b) => a - b).forEach(t => console.log(t + '转 ' + have[t].length));
// 抽样看一个缺原型的图鉴条目长什么样
const s = CX.find(g => String(g.名称).trim() === '书虫');
console.log('\n书虫图鉴条目：' + JSON.stringify(s).slice(0, 700));