// v0.5.52 实测 HL003：七香酒虫×1 + 九颗不同兽王眼
const fs = require('fs');
const W = 'E:/安卓工程/';
const G = require(W + '自创蛊_算法.js');
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const rec = RT['配方']['HL003'];
const eyes = Object.keys(RT['材料']).filter(n => RT['材料'][n]['兽王眼'] === true);
console.log('兽王眼池 ' + eyes.length + ' 种');
const nine = eyes.slice(0, 9);
const used = [{ 名称: '七香酒虫', 数量: 1 }].concat(nine.map(n => ({ 名称: n, 数量: 1 })));
const d = G.refineDecision(rec, used, RT['材料'], RT['投料视图'], RT['原型'], null, { random: () => 0.5 });
console.log(JSON.stringify({ 路径: d['路径'], 可合炼: d['可合炼'], 成功率: d['成功率'], 份数: d['份数'], 缺口: d['固定路径缺口'], 说明: d['说明'] }, null, 1));
/* 只有八颗眼时应当报缺口 */
const eight = used.filter(x => x['名称'] !== nine[8]);
const d2 = G.refineDecision(rec, eight, RT['材料'], RT['投料视图'], RT['原型'], null, { random: () => 0.5 });
console.log('八颗眼 →', JSON.stringify({ 路径: d2['路径'], 缺口: d2['固定路径缺口'], 说明: d2['说明'] }));
/* 没有七香酒虫时 */
const noQi = used.filter(x => x['名称'] !== '七香酒虫');
const d3 = G.refineDecision(rec, noQi, RT['材料'], RT['投料视图'], RT['原型'], null, { random: () => 0.5 });
console.log('缺七香 →', JSON.stringify({ 路径: d3['路径'], 缺口: d3['固定路径缺口'], 说明: d3['说明'] }));