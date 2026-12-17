const fs = require('fs');
const path = 'E:/安卓工程/';
const rt = JSON.parse(fs.readFileSync(path + 'server/自创蛊_运行时.json', 'utf8'));
const GuCreate = require(path + '自创蛊_算法.js');
const mats = Object.assign({}, rt.材料), gus = Object.assign({}, rt.投料视图);
for (const n of Object.keys(rt.禁投视图 || {})) gus[n] = Object.assign({}, rt.禁投视图[n], { 可作材料: false });
const tp = rt.原型['四味酒虫'];
function runHL001(order) {
  const rec = JSON.parse(JSON.stringify(rt.配方.HL001));
  rec.输入材料 = order;
  rec.输入材料原文 = order.join('＋');
  const used = [{ 名称: '酒虫', 数量: 2 }, ...order.map(n => ({ 名称: n, 数量: 1 }))];
  const d = GuCreate.refineDecision(rec, used, mats, gus, tp, null, { random: () => 0.5 });
  const v = d.自由路径 || {};
  return { 序: order.join('+'), 路径: d.路径, 率: +Number(d.成功率).toFixed(4), 匹配: v.匹配度 != null ? +Number(v.匹配度).toFixed(4) : null, 有效: v.有效匹配度 != null ? +Number(v.有效匹配度).toFixed(4) : null, 基数: d.基数匹配, 说明: d.说明, 缺口: d.缺口 };
}
const orders = [
  ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒'],
  ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒', '酸味美酒'],
  ['辣味美酒', '苦味美酒', '甜味美酒', '酸味美酒'],
];
for (const o of orders) console.log(JSON.stringify(runHL001(o)));
// 酒虫 1 只 + 四味？检查输入蛊数量；以及倒序
for (const q of [1, 2]) {
  const rec = JSON.parse(JSON.stringify(rt.配方.HL001));
  rec.输入材料 = orders[0];
  const used = [{ 名称: '酒虫', 数量: q }, ...orders[0].map(n => ({ 名称: n, 数量: 1 }))];
  const d = GuCreate.refineDecision(rec, used, mats, gus, tp, null, { random: () => 0.5 });
  console.log('酒虫x' + q, '→', d.路径, '率', d.成功率, d.说明, d.缺口 || '');
}
// 也看四种美酒本身的参数
for (const n of ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒']) console.log(n, JSON.stringify(mats[n]));
console.log('四味酒虫', JSON.stringify(tp).slice(0, 400));