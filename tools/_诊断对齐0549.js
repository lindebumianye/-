// 诊断：这几条为什么没对齐
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const M = rt.材料, P = rt.原型, F = rt.配方;
const pool = Object.assign({}, M, P);
['HL016', 'HL010', 'HL034', 'HL012', 'HL003', 'HL009'].forEach(id => {
  const r = F[id]; if (!r) return console.log(id + ' 不存在');
  const items = [];
  (r['输入蛊虫解析'] || []).forEach(x => items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }));
  (r['输入材料'] || []).forEach(n => items.push({ 名称: n, 数量: 1 }));
  const tp = P[r['输出蛊虫']];
  const V = A.calcPoolVector(items, pool, {});
  if (!V) return console.log(id + ' 投料不可计');
  const gate = A.elementGate(V, tp, {});
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  console.log(id + ' ' + r['配方名'] + ' 目标' + r['输出蛊虫'] + ' T' + tp.T + ' V.T=' + V.T +
    ' 闸门=' + gate['通过'] + ' 缺=' + JSON.stringify(gate['缺失元素']) + ' eff=' + A.effectiveMatch(raw, gate, {}).toFixed(3) +
    ' 投料=' + items.map(i => i['名称'] + '×' + i['数量']).join('＋'));
});