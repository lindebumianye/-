// v0.5.48：材料名录（原著 / 自拟 + 依据）——可核对表，不改游戏数据
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));

const doc = rd('材料总表.json');
const M = doc.材料;
const doc85 = rd('材料图鉴.json').材料 || [];
const doc21 = (rd('新增材料图鉴.json').材料) || [];

const canon = new Map();
doc85.forEach(x => canon.set(x.名称, { 来源: '材料图鉴（求证：已核实）', 说明: x.作用说明 || '' }));
doc21.forEach(x => { if (!canon.has(x.名称)) canon.set(x.名称, { 来源: '新增材料图鉴（2t 材料表）', 说明: x.作用说明 || '' }); });

const strip = n => String(n).replace(/（[一二三四五]转）$/, '');
const CN = ['', '一', '二', '三', '四', '五'];

const rows = [];
Object.keys(M).sort().forEach(n => {
  const m = M[n];
  const T = Number(m.转数) || 1;
  const base = strip(n);
  let 出处 = '自拟', 依据 = '';
  const hit = canon.get(n) || canon.get(base);
  if (hit) {
    出处 = '原著';
    依据 = n === base ? hit.来源 : hit.来源 + '；' + CN[T] + '转档为同名多档';
    if (hit.说明) 依据 += '｜' + String(hit.说明).slice(0, 40);
  } else if (m.兽王眼) {
    出处 = '自拟'; 依据 = '首领专属：' + (m.点位 || '') + '·' + (m.首领 || '') + ' 的眼珠，按首领转数定档';
  } else {
    依据 = m.转数依据 || '自拟补充（按流派元素缺口补齐）';
  }
  rows.push({
    名称: n, 转数: T, 品相: m.品相 || '凡', 主元素: m.主元素 || '通用',
    分类: m.分类 || '其他', 出处, 依据, 获取: m.获取文案 || ''
  });
});

const by = { 原著: 0, 自拟: 0 };
rows.forEach(r => by[r.出处]++);
const tierOf = t => rows.filter(r => r.转数 === t);
const summary = {
  版本: 'v0.5.48',
  说明: '逐条标注：原著=能在原著/既有考据表里对上；自拟=为补体系缺口新造，可按需改名或改档',
  总数: rows.length,
  原著: by.原著, 自拟: by.自拟,
  按转数: [1, 2, 3, 4, 5].map(t => ({ 转: t, 条数: tierOf(t).length, 原著: tierOf(t).filter(r => r.出处 === '原著').length, 自拟: tierOf(t).filter(r => r.出处 === '自拟').length })),
  材料: rows
};
fs.writeFileSync(W + '材料名录.json', JSON.stringify(summary, null, 2), 'utf8');

/* Markdown 汇总：先总表，再按转数列自拟清单（便于快速复核） */
const L = [];
L.push('# 材料名录（v0.5.48）');
L.push('');
L.push('逐条标注出处，用于核对「原著有的材料贴合原著、原著没有的按需设定」。');
L.push('');
L.push('- 材料总数：**' + rows.length + '** 条');
L.push('- 原著可对：**' + by.原著 + '** 条');
L.push('- 自拟补位：**' + by.自拟 + '** 条（下面按转数全部列出，可直接圈改）');
L.push('');
L.push('| 转数 | 条数 | 原著 | 自拟 |');
L.push('|---|---|---|---|');
summary.按转数.forEach(x => L.push('| ' + CN[x.转] + '转 | ' + x.条数 + ' | ' + x.原著 + ' | ' + x.自拟 + ' |'));
L.push('');
L.push('## 自拟材料（按转数）');
[1, 2, 3, 4, 5].forEach(t => {
  const list = tierOf(t).filter(r => r.出处 === '自拟');
  L.push('');
  L.push('### ' + CN[t] + '转（' + list.length + ' 条）');
  L.push('');
  L.push(list.map(r => r.名称 + '｜' + r.主元素 + '｜' + r.品相).join('；'));
});
L.push('');
L.push('## 原著材料（按转数）');
[1, 2, 3, 4, 5].forEach(t => {
  const list = tierOf(t).filter(r => r.出处 === '原著');
  L.push('');
  L.push('### ' + CN[t] + '转（' + list.length + ' 条）');
  L.push('');
  L.push(list.map(r => r.名称).join('、'));
});
L.push('');
fs.writeFileSync(W + '材料名录.md', L.join('\n'), 'utf8');

console.log('材料名录：' + rows.length + ' 条 / 原著 ' + by.原著 + ' / 自拟 ' + by.自拟);
summary.按转数.forEach(x => console.log('  ' + CN[x.转] + '转 ' + x.条数 + '（原著 ' + x.原著 + ' / 自拟 ' + x.自拟 + '）'));
console.log('已写 材料名录.json + 材料名录.md');