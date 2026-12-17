const fs = require('fs');
const W = 'E:/安卓工程/';
const A = require(W + '自创蛊_算法.js');
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = RT['材料'], GUS = RT['投料视图'], P = RT['原型'], R = RT['配方']['HL020'];
const POOL = Object.assign({}, MATS, GUS);
function test(swaps) {
  const it = [];
  (R['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) it.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (R['输入材料'] || []).forEach(m => it.push({ 名称: m, 数量: 1 }));
  for (const [f, t] of swaps) { const i = it.findIndex(x => x['名称'] === f); if (i >= 0) it[i] = { 名称: t, 数量: 1 }; else return '缺 ' + f; }
  const V = A.calcPoolVector(it, POOL), tp = P[R['输出蛊虫']];
  const P2 = Object.assign({}, tp, { T: V.T, 主元素值: V['主元素值'] });
  const raw = 1 - A.vectorDistance(V, P2) / A.D_MAX, gate = A.elementGate(V, P2);
  return { 换: swaps, 份数: it.length, 主: V['主元素'] + '@' + V['主元素值'], E: V.E, 匹配: +raw.toFixed(3), 污染: gate['污染度'], 有效: +A.effectiveMatch(raw, gate).toFixed(3) };
}
[
  [['魂核', '炎核'], ['上古魂晶', '火晶核']],
  [['魂核', '炎核（三转）'], ['上古魂晶', '火晶核']],
  [['魂核', '焰心核'], ['上古魂晶', '火晶核']],
  [['魂核', '炎核'], ['上古魂晶', '火炭石']]
].forEach(s => console.log(JSON.stringify(test(s))));
console.log('鬼焱蛊原型 F/M/R/S=' + [P['鬼焱蛊'].F, P['鬼焱蛊'].M, P['鬼焱蛊'].R, P['鬼焱蛊'].S].join('/') + ' T' + P['鬼焱蛊'].T + ' 主' + P['鬼焱蛊']['主元素'] + '@' + P['鬼焱蛊']['主元素值']);