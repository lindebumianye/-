// 固定配方「基数六维」体检：按配方输入算投料向量与目标的匹配度
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const mats = rt.材料, protos = rt.原型, R = rt.配方;
const c = {};

const rows = [];
Object.keys(R).forEach(id => {
  const r = R[id];
  const items = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(n => items.push({ 名称: n, 数量: 1 }));
  (r['输入类别'] || []).forEach(cc => {
    const pool = Object.keys(mats).filter(n => mats[n][cc['类别']] === true);
    items.push({ 名称: pool[0], 数量: parseInt(cc['数量'] || 1, 10) });
  });
  const tp = protos[r['输出蛊虫']];
  const miss = items.filter(it => !mats[it['名称']] && !protos[it['名称']]).map(it => it['名称']);
  if (!tp) { rows.push({ id, 名: r['配方名'], 目标: r['输出蛊虫'], 状态: '无原型', 匹配: null, 成功率: r['成功率'] }); return; }
  if (miss.length) { rows.push({ id, 名: r['配方名'], 目标: r['输出蛊虫'], 状态: '输入缺：' + miss.join('、'), 匹配: null, 成功率: r['成功率'] }); return; }
  const pool = Object.assign({}, mats, protos);
  const V = A.calcPoolVector(items, pool, c);
  if (!V) { rows.push({ id, 名: r['配方名'], 目标: r['输出蛊虫'], 状态: '投料不可计', 匹配: null, 成功率: r['成功率'] }); return; }
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  const gate = A.elementGate(V, tp, c);
  const eff = A.effectiveMatch(raw, gate, c);
  rows.push({ id, 名: r['配方名'], 目标: r['输出蛊虫'], 状态: 'ok', 匹配: Math.round(eff * 1000) / 1000, 原始: Math.round(raw * 1000) / 1000, 闸门: gate['通过'], 成功率: r['成功率'], 份数: items.reduce((s, x) => s + x['数量'], 0), 输入: items.map(i => i['名称'] + '×' + i['数量']).join('＋') });
});

const ok = rows.filter(r => r.状态 === 'ok');
const buckets = { '>=0.85': 0, '0.70~0.85': 0, '0.60~0.70': 0, '<0.60': 0 };
ok.forEach(r => { const e = r.匹配; if (e >= 0.85) buckets['>=0.85']++; else if (e >= 0.7) buckets['0.70~0.85']++; else if (e >= 0.6) buckets['0.60~0.70']++; else buckets['<0.60']++; });
console.log('配方 ' + rows.length + ' 条，可算 ' + ok.length + ' 条；匹配度分布 ' + JSON.stringify(buckets));
console.log('成功率分布：>=0.90 ' + ok.filter(r => r.成功率 >= 0.9).length + ' / 0.80~0.90 ' + ok.filter(r => r.成功率 >= 0.8 && r.成功率 < 0.9).length + ' / <0.80 ' + ok.filter(r => r.成功率 < 0.8).length);
console.log('\n--- 匹配度 >=0.85 且成功率 <0.90（可直接提档的） ---');
ok.filter(r => r.匹配 >= 0.85 && r.成功率 < 0.9).sort((a, b) => b.匹配 - a.匹配).forEach(r => console.log(r.id + ' ' + r.名 + ' 匹配' + r.匹配 + ' 成功' + r.成功率 + ' | ' + r.输入));
console.log('\n--- 匹配度 0.70~0.85（半配，需调料）前 25 ---');
ok.filter(r => r.匹配 >= 0.7 && r.匹配 < 0.85).slice(0, 25).forEach(r => console.log(r.id + ' ' + r.名 + ' 匹配' + r.匹配 + ' | ' + r.输入));
console.log('\n--- 匹配度 <0.70 前 20 ---');
ok.filter(r => r.匹配 < 0.7).slice(0, 20).forEach(r => console.log(r.id + ' ' + r.名 + ' 匹配' + r.匹配 + ' | ' + r.输入));
console.log('\n--- 非 ok ---');
rows.filter(r => r.状态 !== 'ok').forEach(r => console.log(r.id + ' ' + r.名 + ' → ' + r.状态));
fs.writeFileSync(W + 'tools/_配方基数体检0549.json', JSON.stringify(rows, null, 1), 'utf8');