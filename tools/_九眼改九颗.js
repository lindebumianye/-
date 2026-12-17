// v0.5.51：九眼酒虫 = 任意九颗兽王眼（九种兽王之眼），不再搭七香酒虫
const fs = require('fs');
const W = 'E:/安卓工程/';
const F = W + 'server/自创蛊_运行时.json';
const RT = JSON.parse(fs.readFileSync(F, 'utf8'));
const r = RT['配方']['HL003'];
r['输入蛊虫原文'] = '—（九种兽王眼为全部投料）';
r['输入蛊虫解析'] = [];
r['输入材料原文'] = '任意九颗兽王眼×9（九眼即以九种兽王之眼为料）';
r['输入材料'] = [];
r['新增材料'] = [];
r['输入类别'] = [{ 类别: '兽王眼', 数量: 9 }];
r['成功率'] = 0.9;
r['备注'] = (r['备注'] ? r['备注'].replace(/｜v0\.5\.50：[^｜]*/g, '') + ' ｜ ' : '') +
  'v0.5.51：按用户口径改回「任意九颗兽王眼」，玉盘上限同步提到 9 份；不搭七香酒虫（九眼的名字即来自九种兽王之眼）';
r['备注'] = r['备注'].replace(/v0\.5\.49：[^｜]*｜?\s*/g, '');
fs.writeFileSync(F, JSON.stringify(RT, null, 1), 'utf8');
const A = require(W + '自创蛊_算法.js');
const MATS = RT['材料'], GUS = RT['投料视图'];
const EYES = Object.keys(MATS).filter(k => MATS[k] && MATS[k]['兽王眼'] === true).slice(0, 9);
const items = EYES.map(e => ({ 名称: e, 数量: 1 }));
const d = A.refineDecision(r, items, MATS, GUS, RT['原型']['九眼酒虫'], null, { random: () => 0.5 });
console.log('九眼酒虫实炼：' + d['路径'] + ' 成功率 ' + d['成功率'] + ' 份数 ' + items.length + ' 缺口 ' + JSON.stringify(d['固定路径缺口']));
console.log('九颗试投：' + EYES.join('、'));