// 原型转数对齐图鉴（8 条不一致，含用户点名过的棕熊本力蛊）
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const rt = rd('server/自创蛊_运行时.json');
const arr = rd('修订图鉴数据.json').蛊虫;
const codex = {}; arr.forEach(x => codex[x.名称] = x.转数);
const CN = '一二三四五六七八九十';
const P = rt.原型;
const log = [];
Object.keys(P).forEach(n => {
  if (!codex[n]) return;
  const a = Number(P[n].T), b = Number(codex[n]);
  if (a === b) return;
  P[n].T = b;
  P[n]['转数原文'] = CN[b - 1] + '转';
  log.push(n + ' 原型 T' + a + ' → T' + b + '（图鉴' + b + '转）');
});
fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(rt, null, 1), 'utf8');
console.log('对齐 ' + log.length + ' 条：'); log.forEach(x => console.log('  ' + x));