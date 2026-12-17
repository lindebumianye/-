const fs = require('fs');
const path = 'E:/安卓工程/';
const rt = JSON.parse(fs.readFileSync(path + 'server/自创蛊_运行时.json', 'utf8'));
const GuCreate = require(path + '自创蛊_算法.js');
const mats = Object.assign({}, rt.材料);
const gus = Object.assign({}, rt.投料视图);
for (const n of Object.keys(rt.禁投视图 || {})) gus[n] = Object.assign({}, rt.禁投视图[n], { 可作材料: false });
const tp = rt.原型['风酒吼蛊'];

function run(third) {
  const rec = JSON.parse(JSON.stringify(rt.配方.HL134));
  if (third === null) {
    // 原配方
  } else {
    rec.输入材料 = ['瀑心水珠', '狮王心', third];
    rec.输入材料原文 = '瀑心水珠＋狮王心＋' + third;
    rec.新增材料 = [];
  }
  const used = [
    { 名称: '酒屁蛊', 数量: 1 }, { 名称: '三环风蛊', 数量: 1 },
    ...rec.输入材料.map(n => ({ 名称: n, 数量: 1 }))
  ];
  const d = GuCreate.refineDecision(rec, used, mats, gus, tp, null, { random: () => 0.5 });
  const v = d.自由路径 || {};
  return {
    第三料: third || '(原酸甜苦辣四味美酒（三转）)',
    路径: d.路径, 率: d.成功率, 匹配: v.匹配度, 有效: v.有效匹配度,
    基数匹配: d.基数匹配 || d.基数契合 || (d.说明 || '').match(/[0-9.]+/)?.[0],
    说明: d.说明, 缺口: d.缺口
  };
}

console.log('原配方:', JSON.stringify(run(null), null, 0));
// 候选：三转食道酒类/食材 + 所有 T3 食主元素材料
const cands = ['浊酒', '酒魂', '醉仙酿', '七味香粉', '辣味美酒', '酸味美酒', '甜味美酒', '苦味美酒'];
const allT3 = Object.keys(mats).filter(n => mats[n] && Number(mats[n].T) === 3 && !mats[n].仅名称 && (mats[n].主元素 === '食' || (mats[n].E && mats[n].E['食']))).filter(n => !cands.includes(n));
console.log('\nT3 食相关材料:', allT3.join('、'));
const out = [];
for (const c of [...new Set([...cands, ...allT3])]) {
  if (!mats[c]) { console.log('缺材料', c); continue; }
  const r = run(c);
  out.push({ 料: c, T: mats[c].T, F: mats[c].F, M: mats[c].M, R: mats[c].R, S: mats[c].S, 主: mats[c].主元素, 路径: r.路径, 率: r.率, 匹配: r.匹配 != null ? +Number(r.匹配).toFixed(4) : null, 有效: r.有效 != null ? +Number(r.有效).toFixed(4) : null, 说明: (r.说明 || '').slice(0, 120) });
}
out.sort((a, b) => (b.有效 || 0) - (a.有效 || 0));
for (const x of out) console.log(JSON.stringify(x));
// 打印风酒吼蛊与四味酒虫原型六维
for (const n of ['风酒吼蛊', '四味酒虫']) {
  const p = rt.原型[n];
  console.log('\n原型', n, 'T', p.T, 'E', JSON.stringify(p.E), 'F/M/R/S', p.F, p.M, p.R, p.S, '卡', p.产物类别, '必需', JSON.stringify(p.必需元素));
}